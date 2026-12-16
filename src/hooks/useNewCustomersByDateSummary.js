// src/hooks/useNewCustomersByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

function buildDemoNewCustomersSummary() {
  const now = new Date();
  return [
    { date: format(now, 'yyyy-MM-dd'), count: 3 },
    { date: format(subDays(now, 1), 'yyyy-MM-dd'), count: 2 },
    { date: format(subDays(now, 2), 'yyyy-MM-dd'), count: 4 },
    { date: format(subDays(now, 3), 'yyyy-MM-dd'), count: 2 },
    { date: format(subDays(now, 5), 'yyyy-MM-dd'), count: 3 }
  ];
}

export function useNewCustomersByDateSummary() {
  const isDemo = useStore((s) => Boolean(s.user?.isDemo));

  return useQuery({
    queryKey: ['new-customers-by-date-summary', isDemo],
    queryFn: async () => {
      if (isDemo) return buildDemoNewCustomersSummary();
      const { data, error } = await supabase.rpc('get_new_customers_by_date_summary');
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}