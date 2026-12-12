// src/hooks/useSalesByDateSummary.js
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

function getSyntheticSalesByDateSummary() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const now = Date.now();
  const dailyTotals = [3400, 2950, 3120, 2780, 3300, 3600, 2900];

  return dailyTotals.map((total, idx) => {
    const saleDate = fmt.format(new Date(now - idx * 86400000));
    return {
      sale_date: saleDate,
      date: saleDate,
      total_sales: total,
      total_revenue: total,
      order_count: Math.round(total / 120),
    };
  });
}

export function useSalesByDateSummary(storeId = undefined) {
  const user = useStore((s) => s.user);
  const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
  const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

  return useQuery({
    queryKey: [
      'sales-by-date-summary',
      isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
      isDemo,
    ],
    enabled: isDemo || targetStoreId !== null,
    queryFn: async () => {
      if (isDemo) return getSyntheticSalesByDateSummary();
      if (!targetStoreId) return [];

      const { data, error } = await supabase.rpc('get_sales_by_date_summary', {
        p_store_id: targetStoreId,
      });
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3,
  });
}