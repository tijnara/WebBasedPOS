// src/hooks/useActivityLogs.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_ACTIVITY_LOGS = [
    {
        id: 'demo-log-1',
        user_id: 'demo-user',
        user_name: 'Demo User',
        user_role: 'Admin',
        action: 'CREATE',
        entity_type: 'SALE',
        description: '[Demo] Sample POS order recorded for walk-in refill.',
        created_at: '2026-12-14T10:15:00+08:00',
        users: { color: '#8DB600' },
    },
    {
        id: 'demo-log-2',
        user_id: 'demo-user',
        user_name: 'Demo User',
        user_role: 'Admin',
        action: 'UPDATE',
        entity_type: 'DEBT',
        description: '[Demo] Sample debt schedule preview in read-only demo mode.',
        created_at: '2026-12-14T09:00:00+08:00',
        users: { color: '#0284c7' },
    },
];

function normalizeUserId(rawId) {
    if (rawId === null || rawId === undefined || rawId === '') return null;
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    const str = String(rawId).trim();
    if (/^\d+$/.test(str)) return Number(str);
    return str;
}

export const logActivity = async ({ user, action, entity_type, description, created_at }) => {
    if (!user || Boolean(user.isDemo)) return;

    const resolvedName = user.name || user.username || user.email || 'Staff User';
    const isAdminUser = Boolean(
        user.isAdmin ||
        user.isadmin ||
        user.is_admin ||
        String(user.role?.name || user.role || '').toLowerCase().includes('admin')
    );
    const resolvedRole = user.role?.name || user.role || (isAdminUser ? 'Admin' : 'Staff');
    const normalizedUserId = normalizeUserId(user.id);

    try {
        const basePayload = {
            user_id: normalizedUserId,
            user_name: resolvedName,
            user_role: resolvedRole,
            action: String(action || 'UPDATE').trim().toUpperCase(),
            entity_type: String(entity_type || 'SYSTEM').trim().toUpperCase(),
            description: String(description || '').trim(),
            ...(created_at ? { created_at } : {}),
        };

        let { error } = await supabase.from('activity_logs').insert([basePayload]);

        // Retry with user_id: null if a non-numeric/UUID ID fails an integer column check
        if (error && normalizedUserId !== null && typeof normalizedUserId === 'string') {
            const retry = await supabase
                .from('activity_logs')
                .insert([{ ...basePayload, user_id: null }]);
            error = retry.error;
        }

        if (error) throw error;
    } catch (error) {
        console.error('Failed to log activity:', error.message);
    }
};

export const useActivityLogs = ({
                                    page = 1,
                                    pageSize = 20,
                                    searchTerm = '',
                                    filterAction = 'ALL',
                                    filterType = 'ALL',
                                    isDemo: isDemoOverride,
                                } = {}) => {
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(isDemoOverride ?? storeIsDemo);

    return useQuery({
        queryKey: [
            'activity-logs',
            isDemo,
            Boolean(currentUser),
            page,
            pageSize,
            searchTerm,
            filterAction,
            filterType,
        ],
        queryFn: async () => {
            if (isDemo) {
                const q = searchTerm.toLowerCase().trim();
                const filtered = DEMO_ACTIVITY_LOGS.filter((item) => {
                    const matchAction =
                        filterAction === 'ALL' || item.action === filterAction;
                    const matchType =
                        filterType === 'ALL' || item.entity_type === filterType;
                    const matchSearch =
                        !q ||
                        item.description?.toLowerCase().includes(q) ||
                        item.user_name?.toLowerCase().includes(q);
                    return matchAction && matchType && matchSearch;
                });

                return {
                    logs: filtered,
                    totalPages: 1,
                    totalCount: filtered.length,
                };
            }

            if (!currentUser) {
                return { logs: [], totalPages: 1, totalCount: 0 };
            }

            const startIndex = (page - 1) * pageSize;
            const endIndex = startIndex + pageSize - 1;

            let query = supabase
                .from('activity_logs')
                .select('*', { count: 'exact' })
                .order('created_at', { ascending: false })
                .range(startIndex, endIndex);

            if (filterAction !== 'ALL') {
                if (filterAction === 'SCAN') {
                    query = query.in('action', ['SCAN', 'DELIVERY_LOG_SCAN']);
                } else if (filterAction === 'DELETE') {
                    query = query.in('action', ['DELETE', 'DELETE_SALE', 'DELETE_SCANNED_LOG']);
                } else if (filterAction === 'UPDATE') {
                    query = query.in('action', ['UPDATE', 'UPDATE_SALE', 'SETTLE_SALE']);
                } else {
                    query = query.eq('action', filterAction);
                }
            }

            if (filterType !== 'ALL') {
                query = query.eq('entity_type', filterType);
            }

            if (searchTerm) {
                const term = searchTerm.trim().replace(/[%_\\]/g, '\\$&');
                if (term) {
                    query = query.or(`description.ilike.%${term}%,user_name.ilike.%${term}%`);
                }
            }

            const { data: logsData, error, count } = await query;
            if (error) throw error;

            let enrichedLogs = logsData || [];

            if (enrichedLogs.length > 0) {
                const uniqueUserIds = [
                    ...new Set(enrichedLogs.map((log) => log.user_id).filter(Boolean)),
                ];

                if (uniqueUserIds.length > 0) {
                    const { data: usersData } = await supabase
                        .from('users')
                        .select('id, color')
                        .in('id', uniqueUserIds);

                    enrichedLogs = enrichedLogs.map((log) => {
                        const matchedUser = usersData?.find((u) => String(u.id) === String(log.user_id));
                        return {
                            ...log,
                            users: { color: matchedUser?.color || '#9CA3AF' },
                        };
                    });
                }
            }

            const totalCount = count || 0;
            const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

            return { logs: enrichedLogs, totalPages, totalCount };
        },
    });
};