// src/hooks/useInactiveCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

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

function getSyntheticInactiveCustomers(daysThreshold = 14) {
    const now = Date.now();
    const candidates = [
        {
            id: 9381,
            name: 'Orchard Lane Bakery (Demo)',
            phone: '0900-000-0301',
            daysAgo: 18,
        },
        {
            id: 9382,
            name: 'Vista Heights Annex (Demo)',
            phone: '0900-000-0302',
            daysAgo: null,
        },
        {
            id: 9383,
            name: 'Bayside Printing Press (Demo)',
            phone: '0900-000-0303',
            daysAgo: 27,
        },
        {
            id: 9384,
            name: 'Northgate Hardware (Demo)',
            phone: '0900-000-0304',
            daysAgo: 35,
        },
        {
            id: 9385,
            name: 'Meadowbrook Clinic (Demo)',
            phone: '0900-000-0305',
            daysAgo: null,
        },
        {
            id: 9386,
            name: 'Seabreeze Fitness Gym (Demo)',
            phone: '0900-000-0306',
            daysAgo: 48,
        },
    ];

    const safeThreshold = Math.max(1, Number(daysThreshold) || 14);

    return candidates
        .filter((c) => c.daysAgo === null || c.daysAgo >= safeThreshold)
        .map(({ daysAgo, ...rest }) => ({
            ...rest,
            last_order_date:
                daysAgo === null ? null : new Date(now - daysAgo * 86400000).toISOString(),
        }));
}

export function useInactiveCustomers(
    days_inactive = 14,
    { page = 1, itemsPerPage = 5, storeId = undefined } = {}
) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            'inactive-customers',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            days_inactive,
            isDemo,
            page,
            itemsPerPage,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;

            if (isDemo) {
                const sorted = getSyntheticInactiveCustomers(days_inactive).sort((a, b) => {
                    const da = a.last_order_date ? new Date(a.last_order_date) : new Date(0);
                    const db = b.last_order_date ? new Date(b.last_order_date) : new Date(0);
                    return db - da;
                });
                const slice = sorted.slice(startIndex, endIndex + 1);
                const hasMore = slice.length > itemsPerPage;
                const pageData = slice.slice(0, itemsPerPage);
                return { customers: pageData, hasMore };
            }

            if (!targetStoreId) return { customers: [], hasMore: false };

            const { data, error } = await supabase
                .rpc('get_inactive_customers', {
                    days_inactive,
                    p_store_id: targetStoreId,
                })
                .range(startIndex, endIndex);

            if (error) throw error;
            const list = data || [];
            const hasMore = list.length > itemsPerPage;
            const pageData = hasMore ? list.slice(0, itemsPerPage) : list;
            return { customers: pageData, hasMore };
        },
        placeholderData: (prev) => prev,
        staleTime: 1000 * 60 * 10,
    });
}