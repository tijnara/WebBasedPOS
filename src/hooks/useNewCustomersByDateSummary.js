// src/hooks/useNewCustomersByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function useNewCustomersByDateSummary() {
  const isDemo = useStore((s) => Boolean(s.user?.isDemo));

  return useQuery({
    queryKey: ['new-customers-by-date-summary', isDemo],
    queryFn: async () => {
      if (isDemo) return [];
      const { data, error } = await supabase.rpc('get_new_customers_by_date_summary');
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}