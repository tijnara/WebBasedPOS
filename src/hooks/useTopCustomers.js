// src/hooks/useTopCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_TOP_CUSTOMERS = [
    { name: 'Demo Customer A', total_revenue: 1500.50, order_count: 15 },
    { name: 'Demo Customer B', total_revenue: 1250.00, order_count: 12 },
    { name: 'Demo Walk-in', total_revenue: 980.25, order_count: 50 },
    { name: 'Demo Customer C', total_revenue: 750.75, order_count: 8 },
    { name: 'Demo Customer D', total_revenue: 500.00, order_count: 5 },
    { name: 'Demo Customer E', total_revenue: 450.50, order_count: 6 },
    { name: 'Demo Customer F', total_revenue: 300.00, order_count: 4 },
    { name: 'Demo Customer G', total_revenue: 250.25, order_count: 3 },
    { name: 'Demo Customer H', total_revenue: 150.00, order_count: 2 },
    { name: 'Demo Customer I', total_revenue: 75.50, order_count: 1 },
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

export function useTopCustomers({ limit = 10, storeId = undefined } = {}) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['topCustomers', targetStoreId ?? 'unresolved', isDemo, limit],
        enabled: Boolean(isDemo) || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return MOCK_TOP_CUSTOMERS.slice(0, limit).map(c => ({
                    ...c,
                    name: c.name,
                    total_revenue: c.total_revenue,
                    order_count: c.order_count,
                }));
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase.rpc('get_top_customers', {
                limit_val: limit,
                p_store_id: targetStoreId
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