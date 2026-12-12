// src/hooks/useTopProductsSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

const SYNTHETIC_TOP_PRODUCTS = [
    {
        product_id: 9201,
        name: 'Refill-Walk-in(20)',
        total_quantity: 520,
        total_revenue: 10400.0,
    },
    {
        product_id: 9202,
        name: 'Refill(25)',
        total_quantity: 380,
        total_revenue: 9500.0,
    },
    {
        product_id: 9203,
        name: 'Refill(30)',
        total_quantity: 240,
        total_revenue: 7200.0,
    },
    {
        product_id: 9204,
        name: 'Ice Tubes',
        total_quantity: 95,
        total_revenue: 1900.0,
    },
    {
        product_id: 9205,
        name: 'Pet Bottles',
        total_quantity: 80,
        total_revenue: 800.0,
    },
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

export function useTopProductsSummary(limit = 5, storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'top-products-summary',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            limit,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return SYNTHETIC_TOP_PRODUCTS.slice(0, limit).map((p) => ({ ...p }));
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase.rpc('get_top_products', {
                limit_val: limit,
                p_store_id: targetStoreId,
            });

            if (error) {
                console.error('Error fetching top products:', error);
                throw error;
            }

            return data || [];
        },
        staleTime: 1000 * 60 * 5,
    });
}