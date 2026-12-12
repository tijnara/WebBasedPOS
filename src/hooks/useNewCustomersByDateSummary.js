// src/hooks/useNewCustomersByDateSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

function resolveStoreId(override, userStoreId, isDemo = false) {
  if (isDemo) return DEMO_STORE_ID;
  if (override === null) return null;
  if (override !== undefined && override !== '') {
    const parsedOverride = Number(override);
    return Number.isFinite(parsedOverride) &&
    parsedOverride > 0 &&
    parsedOverride !== DEMO_STORE_ID
        ? parsedOverride
        : null;
  }
  const parsedUser = Number(userStoreId);
  return Number.isFinite(parsedUser) &&
  parsedUser > 0 &&
  parsedUser !== DEMO_STORE_ID
      ? parsedUser
      : null;
}

function getSyntheticCustomerSummary() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const now = Date.now();

  return [
    { registration_date: fmt.format(new Date(now - 6 * 86400000)), new_customers_count: 1 },
    { registration_date: fmt.format(new Date(now - 12 * 86400000)), new_customers_count: 1 },
    { registration_date: fmt.format(new Date(now - 18 * 86400000)), new_customers_count: 1 },
  ];
}

export function useNewCustomersByDateSummary(storeId = undefined) {
  const isDemo = Boolean(useStore((s) => s.user?.isDemo));
  const userStoreId = useStore((s) => s.user?.store_id);
  const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

  return useQuery({
    queryKey: [
      'new-customers-by-date-summary',
      isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
      isDemo,
    ],
    enabled: isDemo || targetStoreId !== null,
    queryFn: async () => {
      if (isDemo) return getSyntheticCustomerSummary();
      if (!targetStoreId) return [];

      const { data, error } = await supabase.rpc(
          'get_new_customers_by_date_summary',
          {
            p_store_id: targetStoreId,
          }
      );
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}