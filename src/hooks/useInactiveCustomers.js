// src/hooks/useInactiveCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_INACTIVE_CUSTOMERS = [
    { id: 'mock-c-98', name: 'Aling Nena Sari-Sari Store', phone: '0918 902 3341', last_order_date: '2026-11-12T10:00:00+08:00', previous_7_days_total: 420.0 },
    { id: 'mock-c-99', name: 'Tita Lorna Boarding House', phone: '0920 612 4478', last_order_date: '2026-11-08T14:30:00+08:00', previous_7_days_total: 650.0 },
    { id: 'mock-c-100', name: 'Cesar & Sons Auto Supply', phone: '0916 509 7731', last_order_date: '2026-11-03T09:15:00+08:00', previous_7_days_total: 350.0 },
    { id: 'mock-c-101', name: 'Purok 7 Household Account', phone: '0998 441 9082', last_order_date: null, previous_7_days_total: 0 },
    { id: 'mock-c-102', name: 'Brgy. Dulacac Supply', phone: '0917 773 1290', last_order_date: '2026-10-24T11:45:00+08:00', previous_7_days_total: 540.0 },
    { id: 'mock-c-103', name: 'Ramon & Tessa Annex', phone: '0927 311 5904', last_order_date: '2026-10-15T16:00:00+08:00', previous_7_days_total: 275.0 },
];

export function useInactiveCustomers(days_inactive = 14, { page = 1, itemsPerPage = 5 } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['inactive-customers', days_inactive, isDemo, page, itemsPerPage],
        queryFn: async () => {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;

            if (isDemo) {
                await new Promise((resolve) => setTimeout(resolve, 200));
                const sorted = [...MOCK_INACTIVE_CUSTOMERS].sort((a, b) => {
                    const da = a.last_order_date ? new Date(a.last_order_date) : new Date(0);
                    const db = b.last_order_date ? new Date(b.last_order_date) : new Date(0);
                    return db - da;
                });
                const slice = sorted.slice(startIndex, endIndex + 1);
                const hasMore = slice.length > itemsPerPage;
                const pageData = slice.slice(0, itemsPerPage);
                return { customers: pageData, hasMore };
            }

            const { data, error } = await supabase
                .rpc('get_inactive_customers', { days_inactive })
                .range(startIndex, endIndex);

            if (error) throw error;
            const list = data || [];
            const hasMore = list.length > itemsPerPage;
            const pageData = hasMore ? list.slice(0, itemsPerPage) : list;
            return { customers: pageData, hasMore };
        },
        placeholderData: (previousData) => previousData,
        staleTime: 1000 * 60 * 10,
    });
}