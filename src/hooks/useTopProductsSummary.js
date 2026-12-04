// src/hooks/useTopProductsSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_TOP_PRODUCTS = [
    { product_id: 'mock-p-1', name: 'Mock Alkaline (5 Gal)', total_quantity: 42, total_revenue: 56868.22 },
    { product_id: 'mock-p-2', name: 'Mock Purified (5 Gal)', total_quantity: 35, total_revenue: 27112.40 },
    { product_id: 'mock-p-3', name: 'Mock Mineral (1L)', total_quantity: 20, total_revenue: 25125.32 },
];

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useTopProductsSummary(limit = 5, storeId = undefined) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['top-products-summary', targetStoreId ?? 'unresolved', isDemo, limit],
        enabled: Boolean(isDemo) || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return MOCK_TOP_PRODUCTS.slice(0, limit);
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase.rpc('get_top_products', {
                limit_val: limit,
                p_store_id: targetStoreId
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