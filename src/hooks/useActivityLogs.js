// src/hooks/useActivityLogs.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

function getSyntheticDemoLogs() {
    const now = Date.now();
    return [
        {
            id: 9901,
            store_id: DEMO_STORE_ID,
            user_id: 9401,
            user_name: 'Demo Admin (Sandbox)',
            user_role: 'Admin',
            action: 'INFO',
            entity_type: 'DEMO_SANDBOX',
            description: 'Interactive Demo Sandbox initialized with synthetic data (read-only).',
            created_at: new Date(now - 5 * 60 * 1000).toISOString(),
            users: { color: '#6ABF45' },
        },
        {
            id: 9902,
            store_id: DEMO_STORE_ID,
            user_id: 9401,
            user_name: 'Demo Admin (Sandbox)',
            user_role: 'Admin',
            action: 'CREATE',
            entity_type: 'SALE',
            description: 'Sample POS transaction for Greenleaf Bakery (Demo) (₱300.00)',
            created_at: new Date(now - 22 * 60 * 1000).toISOString(),
            users: { color: '#6ABF45' },
        },
        {
            id: 9903,
            store_id: DEMO_STORE_ID,
            user_id: 9402,
            user_name: 'Sample Delivery Rider (Demo)',
            user_role: 'Staff',
            action: 'APPROVE_UTANG',
            entity_type: 'CUSTOMER_CREDIT',
            description: 'Sample ₱250.00 utang entry for Sunrise Eatery (Demo)',
            created_at: new Date(now - 145 * 60 * 1000).toISOString(),
            users: { color: '#06B6D4' },
        },
    ];
}

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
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

function escapePostgrestLike(raw) {
    return String(raw || '').replace(/[%_\\"]/g, '\\$&');
}

export const logActivity = async ({
                                      user,
                                      action,
                                      entity_type,
                                      description,
                                      created_at,
                                      store_id,
                                  }) => {
    const activeSessionUser = useStore.getState()?.user;
    if (
        !user ||
        user.isDemo ||
        activeSessionUser?.isDemo ||
        Number(user.store_id) === DEMO_STORE_ID ||
        Number(activeSessionUser?.store_id) === DEMO_STORE_ID ||
        Number(store_id) === DEMO_STORE_ID
    ) {
        return;
    }

    const resolvedStoreId = resolveStoreId(store_id, user.store_id, false);
    if (!resolvedStoreId) return;

    const resolvedName = user.name || user.username || user.email || 'Staff User';
    const isAdminUser = Boolean(
        user.isAdmin ||
        user.isadmin ||
        user.is_admin ||
        String(user.role?.name || user.role || '')
            .toLowerCase()
            .includes('admin')
    );
    const resolvedRole = user.role?.name || user.role || (isAdminUser ? 'Admin' : 'Staff');
    const numericUserId =
        typeof user.id === 'number'
            ? user.id
            : /^\d+$/.test(String(user.id || ''))
                ? Number(user.id)
                : null;

    try {
        const payload = {
            store_id: resolvedStoreId,
            user_id: numericUserId,
            user_name: resolvedName,
            user_role: resolvedRole,
            action,
            entity_type,
            description,
            ...(created_at ? { created_at } : {}),
        };

        const { error } = await supabase.from('activity_logs').insert([payload]);
        if (error) throw error;
    } catch (error) {
        console.error('Failed to log activity:', error?.message || error);
    }
};

export const useActivityLogs = ({
                                    page = 1,
                                    pageSize = 20,
                                    searchTerm = '',
                                    filterAction = 'ALL',
                                    filterType = 'ALL',
                                    storeId = undefined,
                                } = {}) => {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            'activity-logs',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            page,
            pageSize,
            searchTerm,
            filterAction,
            filterType,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const term = searchTerm.trim().toLowerCase();

            if (isDemo) {
                let logs = getSyntheticDemoLogs();

                if (filterAction !== 'ALL') {
                    if (filterAction === 'SCAN') {
                        logs = logs.filter((l) =>
                            ['SCAN', 'DELIVERY_LOG_SCAN'].includes(l.action)
                        );
                    } else if (filterAction === 'DELETE') {
                        logs = logs.filter((l) =>
                            ['DELETE', 'DELETE_SALE', 'DELETE_SCANNED_LOG'].includes(l.action)
                        );
                    } else if (filterAction === 'UPDATE') {
                        logs = logs.filter((l) =>
                            ['UPDATE', 'UPDATE_SALE', 'SETTLE_SALE'].includes(l.action)
                        );
                    } else {
                        logs = logs.filter((l) => l.action === filterAction);
                    }
                }

                if (filterType !== 'ALL') {
                    logs = logs.filter((l) => l.entity_type === filterType);
                }

                if (term) {
                    logs = logs.filter(
                        (l) =>
                            String(l.description || '').toLowerCase().includes(term) ||
                            String(l.user_name || '').toLowerCase().includes(term)
                    );
                }

                const totalCount = logs.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
                const startIdx = (page - 1) * pageSize;
                return {
                    logs: logs.slice(startIdx, startIdx + pageSize),
                    totalPages,
                    totalCount,
                };
            }

            if (!targetStoreId) {
                return { logs: [], totalPages: 1, totalCount: 0 };
            }

            const startIndex = (page - 1) * pageSize;
            const endIndex = startIndex + pageSize - 1;

            let query = supabase
                .from('activity_logs')
                .select('*', { count: 'exact' })
                .eq('store_id', targetStoreId)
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

            if (term) {
                const safeTerm = escapePostgrestLike(term);
                query = query.or(
                    `description.ilike."%${safeTerm}%",user_name.ilike."%${safeTerm}%"`
                );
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
                        .eq('store_id', targetStoreId)
                        .in('id', uniqueUserIds);

                    enrichedLogs = enrichedLogs.map((log) => {
                        const matchedUser = usersData?.find((u) => u.id === log.user_id);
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