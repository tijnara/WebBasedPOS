// src/hooks/useTopCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

const SYNTHETIC_TOP_CUSTOMERS = [
    { name: 'Greenleaf Bakery (Demo)', total_revenue: 3600.0, order_count: 14 },
    { name: 'Sunrise Eatery (Demo)', total_revenue: 2750.0, order_count: 11 },
    { name: 'Walk-in Customers (Demo)', total_revenue: 1920.0, order_count: 48 },
    { name: 'Casa Verde Residences (Demo)', total_revenue: 1500.0, order_count: 8 },
    { name: 'Southside Dental Clinic (Demo)', total_revenue: 1080.0, order_count: 6 },
    { name: 'Harbor View Cafe (Demo)', total_revenue: 960.0, order_count: 5 },
    { name: 'Maple Street Mini-Mart (Demo)', total_revenue: 720.0, order_count: 4 },
    { name: 'Bluewave Laundry Shop (Demo)', total_revenue: 560.0, order_count: 3 },
];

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

export function useTopCustomers({ limit = 10, storeId = undefined } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'topCustomers',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            limit,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return SYNTHETIC_TOP_CUSTOMERS.slice(0, limit).map((c) => ({ ...c }));
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase.rpc('get_top_customers', {
                limit_val: limit,
                p_store_id: targetStoreId,
            });

            if (error) {
                console.error('Error fetching top customers:', error);
                throw error;
            }

            return data || [];
        },
        staleTime: 1000 * 60 * 60,
    });
}