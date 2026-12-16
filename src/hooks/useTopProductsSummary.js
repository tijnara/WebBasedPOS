// src/hooks/useTopProductsSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_TOP_PRODUCTS = [
    { product_id: 'mock-p-1', name: 'Purified Water Refill (20L)', total_quantity: 1420, total_revenue: 35500.0 },
    { product_id: 'mock-p-2', name: 'Alkaline Mineral Refill (20L)', total_quantity: 640, total_revenue: 19200.0 },
    { product_id: 'mock-p-3', name: 'Purified Tube Ice (5kg)', total_quantity: 385, total_revenue: 7700.0 },
];

export function useTopProductsSummary(limit = 5) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['top-products-summary', isDemo, limit],
        queryFn: async () => {
            if (isDemo) {
                return MOCK_TOP_PRODUCTS.slice(0, limit);
            }

            const { data, error } = await supabase.rpc('get_top_products', { limit_val: limit });

            if (error) {
                console.error('Error fetching top products:', error);
                throw error;
            }

            return data || [];
        },
        staleTime: 1000 * 60 * 5,
    });
}