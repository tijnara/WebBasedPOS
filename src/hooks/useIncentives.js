// src/hooks/useIncentives.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override !== null && override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function toManilaBoundaryIso(rawDate, endOfDay = false) {
    if (!rawDate) return null;
    if (rawDate instanceof Date) return rawDate.toISOString();
    const clean = String(rawDate).trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        const suffix = endOfDay ? 'T23:59:59.999+08:00' : 'T00:00:00+08:00';
        return new Date(`${clean}${suffix}`).toISOString();
    }
    const parsed = new Date(rawDate);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function getSyntheticDemoIncentives() {
    const now = Date.now();
    return [
        {
            id: 9881,
            store_id: DEMO_STORE_ID,
            employee_id: 9402,
            employee_name: 'Sample Delivery Rider (Demo)',
            amount: 350,
            containers_delivered: 115,
            reason: 'Weekly 100+ Jug Delivery Target Bonus (Demo)',
            payout_date: new Date(now - 2 * 86400000).toISOString(),
            created_at: new Date(now - 2 * 86400000).toISOString(),
        },
        {
            id: 9882,
            store_id: DEMO_STORE_ID,
            employee_id: 9401,
            employee_name: 'Demo Station Cashier (Demo)',
            amount: 200,
            containers_delivered: null,
            reason: 'Zero Drawer Variance Attendance Bonus (Demo)',
            payout_date: new Date(now - 9 * 86400000).toISOString(),
            created_at: new Date(now - 9 * 86400000).toISOString(),
        },
    ];
}

export function useIncentives({
                                  startDate,
                                  endDate,
                                  page = 1,
                                  pageSize = 10,
                                  storeId = null,
                              } = {}) {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const startIso = toManilaBoundaryIso(startDate, false);
    const endIso = toManilaBoundaryIso(endDate, true);

    const { data, isLoading } = useQuery({
        queryKey: [
            'incentives-history',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            startIso,
            endIso,
            page,
            pageSize,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                let list = getSyntheticDemoIncentives();
                if (startIso) {
                    const minMs = new Date(startIso).getTime();
                    list = list.filter((item) => new Date(item.payout_date).getTime() >= minMs);
                }
                if (endIso) {
                    const maxMs = new Date(endIso).getTime();
                    list = list.filter((item) => new Date(item.payout_date).getTime() <= maxMs);
                }
                const from = (page - 1) * pageSize;
                return {
                    history: list.slice(from, from + pageSize),
                    totalCount: list.length,
                };
            }

            if (!targetStoreId) {
                return { history: [], totalCount: 0 };
            }

            let query = supabase
                .from('incentives')
                .select('*', { count: 'exact' })
                .eq('store_id', targetStoreId);

            if (startIso) {
                query = query.gte('payout_date', startIso);
            }
            if (endIso) {
                query = query.lte('payout_date', endIso);
            }

            const from = (page - 1) * pageSize;
            const to = from + pageSize - 1;

            const { data: rows, error, count } = await query
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) throw error;
            return { history: rows || [], totalCount: count || 0 };
        },
    });

    const createIncentive = useMutation({
        mutationFn: async (payload) => {
            const currentUser = useStore.getState().user || user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(currentUser)
            ) {
                throw new Error(
                    'Only store administrators can record incentives (disabled in Demo Mode).'
                );
            }

            const resolvedStoreId = resolveStoreId(undefined, currentUser?.store_id, false);
            if (!resolvedStoreId) {
                throw new Error('A valid store_id is required to record an incentive.');
            }

            const { id: _ignoredId, store_id: _ignoredStoreId, ...cleanPayload } =
            payload || {};

            const normalizedPayoutDate = cleanPayload.payout_date
                ? toManilaBoundaryIso(cleanPayload.payout_date, false) ||
                cleanPayload.payout_date
                : new Date().toISOString();

            const insertRow = {
                ...cleanPayload,
                payout_date: normalizedPayoutDate,
                store_id: resolvedStoreId,
                created_by: toNumericUserId(currentUser?.id),
            };

            const { error } = await supabase.from('incentives').insert([insertRow]);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: resolvedStoreId },
                action: 'CREATE',
                entity_type: 'INCENTIVE',
                description: `Recorded incentive payout${cleanPayload.amount ? ` of ₱${cleanPayload.amount}` : ''}${cleanPayload.employee_name ? ` for ${cleanPayload.employee_name}` : ''}`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['incentives-history'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });

    return {
        history: data?.history || [],
        totalCount: data?.totalCount || 0,
        isLoading,
        createIncentive,
    };
}