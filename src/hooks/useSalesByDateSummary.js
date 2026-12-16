// src/hooks/useSalesByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

function buildDemoSalesByDateSummary() {
  const now = new Date();
  return [
    { date: format(now, 'yyyy-MM-dd'), total_revenue: 3160.46, order_count: 18 },
    { date: format(subDays(now, 1), 'yyyy-MM-dd'), total_revenue: 2896.5, order_count: 15 },
    { date: format(subDays(now, 2), 'yyyy-MM-dd'), total_revenue: 2150.0, order_count: 11 },
    { date: format(subDays(now, 3), 'yyyy-MM-dd'), total_revenue: 2420.0, order_count: 13 },
    { date: format(subDays(now, 4), 'yyyy-MM-dd'), total_revenue: 2690.0, order_count: 14 },
    { date: format(subDays(now, 5), 'yyyy-MM-dd'), total_revenue: 2103.04, order_count: 12 }
  ];
}

export function useSalesByDateSummary() {
  const isDemo = useStore((s) => Boolean(s.user?.isDemo));

  return useQuery({
    queryKey: ['sales-by-date-summary', isDemo],
    queryFn: async () => {
      if (isDemo) return buildDemoSalesByDateSummary();
      const { data, error } = await supabase.rpc('get_sales_by_date_summary');
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}