// src/hooks/useScannedLogs.js
import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const PAGE_SIZE = 1000;
const BASE_QUERY_KEY = 'scanned-sales-logs';
const DEMO_STORE_ID = 900001;

let storeIdColumnSupported = true;

function resolveValidStoreId(userObj) {
    if (!userObj || userObj.isDemo) return null;
    const parsed = Number(userObj.store_id);
    return Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID
        ? parsed
        : null;
}

function normalizeSnapshotItems(rawSnapshot) {
    if (Array.isArray(rawSnapshot)) return rawSnapshot;
    if (typeof rawSnapshot === 'string' && rawSnapshot.trim()) {
        try {
            const parsed = JSON.parse(rawSnapshot);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}

function enrichScannedLogRow(log) {
    const itemsSnapshot = normalizeSnapshotItems(log.items_snapshot);
    const searchableText = [
        log.scanned_by_name,
        log.delivery_date,
        ...itemsSnapshot.flatMap((item) => [
            item?.customer_name || item?.customer || item?.name,
            item?.product_name || item?.item_name || item?.product,
            item?.payment_method,
            item?.payment_method === 'Credit' ? 'utang' : 'cash',
        ]),
    ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

    return {
        ...log,
        items_count: Number(log.items_count) || itemsSnapshot.length,
        items_snapshot: itemsSnapshot,
        _searchIndex: searchableText,
    };
}

function getSyntheticDemoScannedLogs() {
    const todayYmd = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());

    const rawDemoRow = {
        id: 9911,
        store_id: DEMO_STORE_ID,
        delivery_date: todayYmd,
        scanned_by_name: 'Demo Admin (Sandbox)',
        image_url: '/logo-square.png',
        total_amount: 550,
        items_count: 2,
        created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        items_snapshot: [
            {
                customer_name: 'Greenleaf Bakery (Demo)',
                product_name: 'Refill(30)',
                quantity: 10,
                price: 30,
                subtotal: 300,
                payment_method: 'Cash',
            },
            {
                customer_name: 'Sunrise Eatery (Demo)',
                product_name: 'Refill(25)',
                quantity: 10,
                price: 25,
                subtotal: 250,
                payment_method: 'Credit',
            },
        ],
    };

    return [enrichScannedLogRow(rawDemoRow)];
}

async function fetchAllScannedLogs({ storeId, startDate, endDate }) {
    if (!storeId) return [];

    // If legacy schema lacks store_id, strictly block non-root stores from reading Store #1's logs
    if (!storeIdColumnSupported && storeId !== 1) {
        return [];
    }

    let from = 0;
    let hasMore = true;
    const rows = [];

    const cleanStart = typeof startDate === 'string' ? startDate.trim() : '';
    const cleanEnd = typeof endDate === 'string' ? endDate.trim() : '';

    while (hasMore) {
        let query = supabase
            .from('scanned_sales_logs')
            .select('*')
            .order('delivery_date', { ascending: false })
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

        if (storeIdColumnSupported) {
            query = query.eq('store_id', storeId);
        }
        if (cleanStart) {
            query = query.gte('delivery_date', cleanStart);
        }
        if (cleanEnd) {
            query = query.lte('delivery_date', cleanEnd);
        }

        const { data, error } = await query;

        if (error) {
            const missingStoreCol =
                storeIdColumnSupported &&
                (error.code === '42703' ||
                    error.code === 'PGRST204' ||
                    String(error.message || '').includes('store_id'));

            if (missingStoreCol) {
                storeIdColumnSupported = false;
                if (storeId !== 1) return [];
                continue;
            }
            throw error;
        }

        if (data && data.length > 0) {
            for (let i = 0; i < data.length; i += 1) {
                rows.push(enrichScannedLogRow(data[i]));
            }
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export function useScannedLogs({ startDate, endDate, searchTerm = '' } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const storeId = resolveValidStoreId(user);
    const normalizedSearch = String(searchTerm || '').trim().toLowerCase();

    return useQuery({
        queryKey: [
            BASE_QUERY_KEY,
            isDemo ? 'demo-sandbox' : (storeId ?? 'unresolved'),
            isDemo,
            startDate || '',
            endDate || '',
        ],
        enabled: isDemo || storeId !== null,
        queryFn: async () => {
            if (isDemo) {
                let demoLogs = getSyntheticDemoScannedLogs();
                const cleanStart = typeof startDate === 'string' ? startDate.trim() : '';
                const cleanEnd = typeof endDate === 'string' ? endDate.trim() : '';
                if (cleanStart) {
                    demoLogs = demoLogs.filter((l) => l.delivery_date >= cleanStart);
                }
                if (cleanEnd) {
                    demoLogs = demoLogs.filter((l) => l.delivery_date <= cleanEnd);
                }
                return demoLogs;
            }
            if (!storeId) return [];

            return fetchAllScannedLogs({
                storeId,
                startDate,
                endDate,
            });
        },
        select: (rows) => {
            if (!normalizedSearch) return rows;
            return rows.filter((log) => log._searchIndex.includes(normalizedSearch));
        },
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60 * 2,
        gcTime: 1000 * 60 * 10,
    });
}

export function useDeleteScannedLog() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (log) => {
            const currentUser = useStore.getState()?.user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID
            ) {
                throw new Error(
                    'Demo Mode is read-only. Scanned logs cannot be deleted.'
                );
            }
            if (!isSameStoreAdmin(currentUser)) {
                throw new Error(
                    'Only store administrators can delete scanned delivery logs.'
                );
            }

            const storeId = resolveValidStoreId(currentUser);
            if (!storeId || !log?.id) {
                throw new Error('Valid store session and scanned log ID are required.');
            }

            if (!storeIdColumnSupported && storeId !== 1) {
                throw new Error('Cannot verify store ownership on legacy scanned logs.');
            }

            let deleteQuery = supabase
                .from('scanned_sales_logs')
                .delete()
                .eq('id', log.id);

            if (storeIdColumnSupported) {
                deleteQuery = deleteQuery.eq('store_id', storeId);
            }

            const { data: deletedRow, error } = await deleteQuery
                .select('id, image_url')
                .maybeSingle();

            if (error) throw error;
            if (!deletedRow) {
                throw new Error('Scanned log record not found in your store.');
            }

            const imgUrl = deletedRow.image_url || log.image_url;
            if (imgUrl && imgUrl.includes('/scanned-sheets/')) {
                const pathPart = imgUrl.split('/scanned-sheets/')[1]?.split('?')[0];
                if (pathPart) {
                    const { error: storageError } = await supabase.storage
                        .from('scanned-sheets')
                        .remove([decodeURIComponent(pathPart)]);
                    if (storageError) {
                        console.warn(
                            'Scanned sheet storage cleanup warning:',
                            storageError.message
                        );
                    }
                }
            }

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'DELETE_SCANNED_LOG',
                entity_type: 'SCANNED_LOG',
                description: `Deleted scanned sheet #${log.id} (${log.delivery_date})`,
            });

            return log.id;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: [BASE_QUERY_KEY] });
            queryClient.invalidateQueries({ queryKey: ['scanned-logs'] });
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            useStore.getState().addToast({
                title: 'Scan Record Deleted',
                description: 'The saved scan image has been removed.',
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                useStore.getState().addToast({
                    title: 'Deletion Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}