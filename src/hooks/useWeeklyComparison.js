// src/hooks/useWeeklyComparison.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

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

function extractManilaYmd(val) {
    if (!val) return null;
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
        return val.trim();
    }
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(d);
}

function shiftYmdByDays(ymd, deltaDays) {
    const [y, m, d] = String(ymd).split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

function formatManilaMonthDay(ymd) {
    const noonManila = new Date(`${ymd}T12:00:00+08:00`);
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
    }).format(noonManila);
}

export function useWeeklyComparison(dateFromStr, dateToStr, storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const curFromYmd = extractManilaYmd(dateFromStr);
    const curToYmd = extractManilaYmd(dateToStr);

    return useQuery({
        queryKey: [
            'weekly-performance-comparison',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            curFromYmd,
            curToYmd,
        ],
        enabled:
            Boolean(curFromYmd) &&
            Boolean(curToYmd) &&
            (isDemo || targetStoreId !== null),
        queryFn: async () => {
            if (!curFromYmd || !curToYmd) return null;

            // Pure Manila YMD calendar math avoids browser-timezone date shifts
            const prevStartYmd = shiftYmdByDays(curFromYmd, -7);
            const prevEndYmd = shiftYmdByDays(curToYmd, -7);
            const periodLabel = `${formatManilaMonthDay(prevStartYmd)} - ${formatManilaMonthDay(prevEndYmd)}`;

            if (isDemo) {
                const prevGross = 15800;
                const prevExp = 4250;
                const prevNet = prevGross - prevExp;
                return {
                    name: periodLabel,
                    gross: prevGross,
                    expenses: prevExp,
                    net: prevNet,
                    margin: ((prevNet / prevGross) * 100).toFixed(1),
                };
            }

            if (!targetStoreId) return null;

            const prevStartIso = new Date(
                `${prevStartYmd}T00:00:00.000+08:00`
            ).toISOString();
            const prevEndIso = new Date(
                `${prevEndYmd}T23:59:59.999+08:00`
            ).toISOString();

            const [salesRes, expensesRes] = await Promise.all([
                supabase
                    .from('sales')
                    .select('totalamount, status')
                    .eq('store_id', targetStoreId)
                    .gte('saletimestamp', prevStartIso)
                    .lte('saletimestamp', prevEndIso),
                supabase
                    .from('expenses')
                    .select('amount')
                    .eq('store_id', targetStoreId)
                    .gte('expense_date', prevStartIso)
                    .lte('expense_date', prevEndIso),
            ]);

            if (salesRes.error) throw salesRes.error;
            if (expensesRes.error) throw expensesRes.error;

            const prevGross = (salesRes.data || []).reduce((acc, s) => {
                const status = String(s?.status || '').trim().toLowerCase();
                if (EXCLUDED_SALE_STATUSES.has(status)) return acc;
                return acc + (Number(s?.totalamount) || 0);
            }, 0);

            const prevExp = (expensesRes.data || []).reduce(
                (acc, e) => acc + (Number(e?.amount) || 0),
                0
            );
            const prevNet = prevGross - prevExp;

            return {
                name: periodLabel,
                gross: prevGross,
                expenses: prevExp,
                net: prevNet,
                margin:
                    prevGross > 0 ? ((prevNet / prevGross) * 100).toFixed(1) : '0.0',
            };
        },
        staleTime: 1000 * 60 * 5,
    });
}