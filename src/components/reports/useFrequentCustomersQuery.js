// src/components/reports/useFrequentCustomersQuery.js
import { useQuery } from '@tanstack/react-query';
import { format, startOfWeek, endOfWeek } from 'date-fns';
import { supabase } from '../../lib/supabaseClient';

export function useFrequentCustomersQuery({
                                              isDemo,
                                              frequentMonth,
                                              frequentPage,
                                              frequentSortCol,
                                              frequentSortDesc,
                                              debouncedCustomerSearch,
                                              pageSize = 10
                                          }) {
    return useQuery({
        queryKey: [
            'frequent-customers',
            isDemo,
            frequentMonth,
            frequentPage,
            frequentSortCol,
            frequentSortDesc,
            debouncedCustomerSearch
        ],
        queryFn: async () => {
            if (!frequentMonth) return { customers: [], totalPages: 0, totalCount: 0 };

            const [year, month] = frequentMonth.split('-');
            const lastDay = new Date(Number(year), Number(month), 0).getDate();
            const paddedMonth = String(month).padStart(2, '0');
            const paddedLastDay = String(lastDay).padStart(2, '0');

            const startDate = new Date(`${year}-${paddedMonth}-01T00:00:00+08:00`).toISOString();
            const endDate = new Date(
                `${year}-${paddedMonth}-${paddedLastDay}T23:59:59.999+08:00`
            ).toISOString();

            const weekStartStr = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
            const weekEndStr = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
            const weekStartIso = new Date(`${weekStartStr}T00:00:00+08:00`).toISOString();
            const weekEndIso = new Date(`${weekEndStr}T23:59:59.999+08:00`).toISOString();

            const from = (frequentPage - 1) * pageSize;
            const to = from + pageSize - 1;

            if (isDemo) {
                let mockCustomers = [
                    { customername: 'Demo Customer A', monthly_order_count: 12, weekly_order_count: 3 },
                    { customername: 'Demo Customer B', monthly_order_count: 8, weekly_order_count: 1 },
                    { customername: 'Demo Customer C', monthly_order_count: 5, weekly_order_count: 0 }
                ];

                if (debouncedCustomerSearch) {
                    mockCustomers = mockCustomers.filter((c) =>
                        c.customername
                            .toLowerCase()
                            .includes(debouncedCustomerSearch.toLowerCase())
                    );
                }

                mockCustomers.sort((a, b) => {
                    const valA =
                        frequentSortCol === 'monthly' ? a.monthly_order_count : a.weekly_order_count;
                    const valB =
                        frequentSortCol === 'monthly' ? b.monthly_order_count : b.weekly_order_count;
                    return frequentSortDesc ? valB - valA : valA - valB;
                });

                return {
                    customers: mockCustomers.slice(from, to + 1),
                    totalPages: Math.ceil(mockCustomers.length / pageSize),
                    totalCount: mockCustomers.length
                };
            }

            const { data, error, count } = await supabase
                .rpc(
                    'get_frequent_customers',
                    {
                        month_start: startDate,
                        month_end: endDate,
                        week_start: weekStartIso,
                        week_end: weekEndIso,
                        sort_column: frequentSortCol,
                        sort_desc: frequentSortDesc,
                        search_term: debouncedCustomerSearch || ''
                    },
                    { count: 'exact' }
                )
                .range(from, to);

            if (error) {
                console.error('Error fetching frequent customers:', error);
                throw error;
            }

            return {
                customers: data || [],
                totalPages: Math.ceil((count || 0) / pageSize),
                totalCount: count || 0
            };
        },
        staleTime: 1000 * 60 * 5
    });
}