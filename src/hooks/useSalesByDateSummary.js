// src/hooks/useSalesByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function useSalesByDateSummary() {
  const isDemo = useStore((s) => Boolean(s.user?.isDemo));

  return useQuery({
    queryKey: ['sales-by-date-summary', isDemo],
    queryFn: async () => {
      if (isDemo) return [];
      const { data, error } = await supabase.rpc('get_sales_by_date_summary');
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}