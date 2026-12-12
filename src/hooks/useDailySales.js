// src/hooks/useDailySales.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

function getManilaDateStr(offsetDays = 0) {
    const target = new Date(Date.now() + offsetDays * 86400000);
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(target);
}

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

function sumActiveSales(rows) {
    return (rows || []).reduce((sum, s) => {
        const status = String(s?.status || '').trim().toLowerCase();
        if (EXCLUDED_SALE_STATUSES.has(status)) return sum;
        return sum + (parseFloat(s?.totalamount) || 0);
    }, 0);
}

export function useDailySales(storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            'daily-sales',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return { todaySales: 3400.0, yesterdaySales: 2950.0 };
            }

            if (!targetStoreId) {
                return { todaySales: 0, yesterdaySales: 0 };
            }

            const todayStr = getManilaDateStr(0);
            const yesterdayStr = getManilaDateStr(-1);

            const todayStart = new Date(`${todayStr}T00:00:00+08:00`).toISOString();
            const todayEnd = new Date(`${todayStr}T23:59:59.999+08:00`).toISOString();
            const yesterdayStart = new Date(`${yesterdayStr}T00:00:00+08:00`).toISOString();
            const yesterdayEnd = new Date(`${yesterdayStr}T23:59:59.999+08:00`).toISOString();

            const [todayRes, yesterdayRes] = await Promise.all([
                supabase
                    .from('sales')
                    .select('totalamount, status')
                    .eq('store_id', targetStoreId)
                    .gte('saletimestamp', todayStart)
                    .lte('saletimestamp', todayEnd),
                supabase
                    .from('sales')
                    .select('totalamount, status')
                    .eq('store_id', targetStoreId)
                    .gte('saletimestamp', yesterdayStart)
                    .lte('saletimestamp', yesterdayEnd),
            ]);

            if (todayRes.error) throw todayRes.error;
            if (yesterdayRes.error) throw yesterdayRes.error;

            return {
                todaySales: sumActiveSales(todayRes.data),
                yesterdaySales: sumActiveSales(yesterdayRes.data),
            };
        },
        staleTime: 1000 * 60 * 2,
    });
}