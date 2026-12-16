// src/hooks/useTopCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_TOP_CUSTOMERS = [
    { name: 'Aling Rosa Eatery', total_revenue: 18450.0, order_count: 42 },
    { name: 'Laois Sunrise Bakery', total_revenue: 15200.0, order_count: 34 },
    { name: 'Walk-in Refill Customers', total_revenue: 12940.5, order_count: 98 },
    { name: 'Ramon & Tessa Clinic', total_revenue: 9680.0, order_count: 24 },
    { name: 'Bombay Store', total_revenue: 8450.0, order_count: 21 },
    { name: 'Marco Villanueva', total_revenue: 6720.0, order_count: 19 },
    { name: 'Clarissa Mendoza', total_revenue: 5310.0, order_count: 15 },
    { name: 'Brgy. Laois Barangay Hall', total_revenue: 4800.0, order_count: 12 },
    { name: 'Jimmy Dela Cruz', total_revenue: 3650.0, order_count: 11 },
    { name: 'Elena Soriano', total_revenue: 2940.0, order_count: 9 },
];

export function useTopCustomers({ limit = 10 } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['topCustomers', isDemo, limit],
        queryFn: async () => {
            if (isDemo) {
                return MOCK_TOP_CUSTOMERS.slice(0, limit).map((c) => ({
                    ...c,
                    name: c.name,
                    total_revenue: c.total_revenue,
                    order_count: c.order_count,
                }));
            }

            const { data, error } = await supabase.rpc('get_top_customers', { limit_val: limit });

            if (error) {
                console.error('Error fetching top customers:', error);
                throw error;
            }

            return data || [];
        },
        staleTime: 1000 * 60 * 60,
    });
}