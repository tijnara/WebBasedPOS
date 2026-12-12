// src/hooks/useMonthlyComparison.js
import { useMemo } from 'react';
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

/**
 * Computes exact current & previous month boundaries in Asia/Manila (+08:00)
 * without browser-timezone Date shifts.
 */
function resolveManilaMonthWindow(selectedMonthStr) {
    let year;
    let month;

    if (selectedMonthStr && /^\d{4}-\d{2}$/.test(String(selectedMonthStr).trim())) {
        const [y, m] = String(selectedMonthStr).trim().split('-').map(Number);
        year = y;
        month = m;
    } else {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
        }).formatToParts(new Date());
        year = Number(parts.find((p) => p.type === 'year')?.value || new Date().getUTCFullYear());
        month = Number(parts.find((p) => p.type === 'month')?.value || new Date().getUTCMonth() + 1);
    }

    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;

    const curLastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const prevLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

    const curYm = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    const prevYm = `${String(prevYear).padStart(4, '0')}-${String(prevMonth).padStart(2, '0')}`;

    const curMidMonth = new Date(`${curYm}-15T12:00:00+08:00`);
    const prevMidMonth = new Date(`${prevYm}-15T12:00:00+08:00`);

    const formatLong = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'long',
        year: 'numeric',
    });
    const formatShort = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        year: 'numeric',
    });

    return {
        curStartIso: new Date(`${curYm}-01T00:00:00.000+08:00`).toISOString(),
        curEndIso: new Date(
            `${curYm}-${String(curLastDay).padStart(2, '0')}T23:59:59.999+08:00`
        ).toISOString(),
        prevStartIso: new Date(`${prevYm}-01T00:00:00.000+08:00`).toISOString(),
        prevEndIso: new Date(
            `${prevYm}-${String(prevLastDay).padStart(2, '0')}T23:59:59.999+08:00`
        ).toISOString(),
        curName: formatLong.format(curMidMonth),
        curShortName: formatShort.format(curMidMonth),
        prevName: formatLong.format(prevMidMonth),
        prevShortName: formatShort.format(prevMidMonth),
    };
}

function sumActiveSalesRows(rows) {
    return (rows || []).reduce((acc, s) => {
        const status = String(s?.status || '').trim().toLowerCase();
        if (EXCLUDED_SALE_STATUSES.has(status)) return acc;
        return acc + (Number(s?.totalamount) || 0);
    }, 0);
}

export function useMonthlyComparison(selectedMonthStr, storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    const { data: monthlyComparisonData, isLoading } = useQuery({
        queryKey: [
            'monthly-performance-comparison',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            selectedMonthStr || 'current',
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const win = resolveManilaMonthWindow(selectedMonthStr);

            if (isDemo) {
                const curGross = 68400;
                const curExp = 18900;
                const curNet = curGross - curExp;
                const prevGross = 61200;
                const prevExp = 17600;
                const prevNet = prevGross - prevExp;

                return {
                    currentMonth: {
                        name: win.curName,
                        shortName: win.curShortName,
                        gross: curGross,
                        expenses: curExp,
                        net: curNet,
                        margin: ((curNet / curGross) * 100).toFixed(1),
                    },
                    prevMonth: {
                        name: win.prevName,
                        shortName: win.prevShortName,
                        gross: prevGross,
                        expenses: prevExp,
                        net: prevNet,
                        margin: ((prevNet / prevGross) * 100).toFixed(1),
                    },
                };
            }

            if (!targetStoreId) return null;

            const [curSalesRes, prevSalesRes, curExpensesRes, prevExpensesRes] =
                await Promise.all([
                    supabase
                        .from('sales')
                        .select('totalamount, status')
                        .eq('store_id', targetStoreId)
                        .gte('saletimestamp', win.curStartIso)
                        .lte('saletimestamp', win.curEndIso),
                    supabase
                        .from('sales')
                        .select('totalamount, status')
                        .eq('store_id', targetStoreId)
                        .gte('saletimestamp', win.prevStartIso)
                        .lte('saletimestamp', win.prevEndIso),
                    supabase
                        .from('expenses')
                        .select('amount')
                        .eq('store_id', targetStoreId)
                        .gte('expense_date', win.curStartIso)
                        .lte('expense_date', win.curEndIso),
                    supabase
                        .from('expenses')
                        .select('amount')
                        .eq('store_id', targetStoreId)
                        .gte('expense_date', win.prevStartIso)
                        .lte('expense_date', win.prevEndIso),
                ]);

            if (curSalesRes.error) throw curSalesRes.error;
            if (prevSalesRes.error) throw prevSalesRes.error;
            if (curExpensesRes.error) throw curExpensesRes.error;
            if (prevExpensesRes.error) throw prevExpensesRes.error;

            const curGross = sumActiveSalesRows(curSalesRes.data);
            const prevGross = sumActiveSalesRows(prevSalesRes.data);
            const curExp = (curExpensesRes.data || []).reduce(
                (acc, e) => acc + (Number(e.amount) || 0),
                0
            );
            const prevExp = (prevExpensesRes.data || []).reduce(
                (acc, e) => acc + (Number(e.amount) || 0),
                0
            );

            const curNet = curGross - curExp;
            const prevNet = prevGross - prevExp;

            return {
                currentMonth: {
                    name: win.curName,
                    shortName: win.curShortName,
                    gross: curGross,
                    expenses: curExp,
                    net: curNet,
                    margin: curGross > 0 ? ((curNet / curGross) * 100).toFixed(1) : '0.0',
                },
                prevMonth: {
                    name: win.prevName,
                    shortName: win.prevShortName,
                    gross: prevGross,
                    expenses: prevExp,
                    net: prevNet,
                    margin: prevGross > 0 ? ((prevNet / prevGross) * 100).toFixed(1) : '0.0',
                },
            };
        },
        staleTime: 1000 * 60 * 5,
    });

    const momNetGrowth = useMemo(() => {
        if (!monthlyComparisonData) return null;
        const cur = monthlyComparisonData.currentMonth.net;
        const prev = monthlyComparisonData.prevMonth.net;
        if (prev === 0) return cur > 0 ? 100 : 0;
        return (((cur - prev) / Math.abs(prev)) * 100).toFixed(1);
    }, [monthlyComparisonData]);

    return { monthlyComparisonData, momNetGrowth, isLoading };
}