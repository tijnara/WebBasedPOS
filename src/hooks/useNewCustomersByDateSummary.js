// src/hooks/useNewCustomersByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

function resolveStoreId(override, userStoreId) {
  if (override === null) return null;
  if (override === undefined || override === '') {
    const parsed = Number(userStoreId);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }
  const parsed = Number(override);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useNewCustomersByDateSummary(storeId = undefined) {
  const isDemo = useStore(s => s.user?.isDemo);
  const userStoreId = useStore(s => s.user?.store_id);
  const targetStoreId = resolveStoreId(storeId, userStoreId);

  return useQuery({
    queryKey: ['new-customers-by-date-summary', targetStoreId ?? 'unresolved', isDemo],
    enabled: !isDemo && targetStoreId !== null,
    queryFn: async () => {
      if (!targetStoreId) return [];
      const { data, error } = await supabase.rpc('get_new_customers_by_date_summary', {
        p_store_id: targetStoreId
      });
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}