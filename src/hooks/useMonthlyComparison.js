// src/hooks/useMonthlyComparison.js
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 1000;

async function sumSalesRangeBatched(startIso, endIso) {
    let from = 0;
    let hasMore = true;
    let total = 0;

    while (hasMore) {
        const { data, error } = await supabase
            .from('sales')
            .select('totalamount, status')
            .gte('saletimestamp', startIso)
            .lte('saletimestamp', endIso)
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            data.forEach((s) => {
                if (String(s.status || '').toLowerCase() === 'voided') return;
                total += Number(s.totalamount) || 0;
            });
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return total;
}

async function sumExpensesRangeBatched(startIso, endIso) {
    let from = 0;
    let hasMore = true;
    let total = 0;

    while (hasMore) {
        const { data, error } = await supabase
            .from('expenses')
            .select('amount')
            .gte('expense_date', startIso)
            .lte('expense_date', endIso)
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            data.forEach((e) => {
                total += Number(e.amount) || 0;
            });
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return total;
}

export function useMonthlyComparison(selectedMonthStr) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    const { data: monthlyComparisonData, isLoading } = useQuery({
        queryKey: ['monthly-performance-comparison', isDemo, selectedMonthStr],
        queryFn: async () => {
            const baseDate = selectedMonthStr
                ? new Date(`${selectedMonthStr}-01T12:00:00+08:00`)
                : new Date();

            const curStart = format(startOfMonth(baseDate), 'yyyy-MM-dd');
            const curEnd = format(endOfMonth(baseDate), 'yyyy-MM-dd');
            const prevMonthDate = subMonths(baseDate, 1);
            const prevStart = format(startOfMonth(prevMonthDate), 'yyyy-MM-dd');
            const prevEnd = format(endOfMonth(prevMonthDate), 'yyyy-MM-dd');

            if (isDemo) {
                const curGross = 48500;
                const curExp = 16200;
                const prevGross = 42100;
                const prevExp = 15400;
                return {
                    currentMonth: {
                        name: format(baseDate, 'MMMM yyyy'),
                        shortName: format(baseDate, 'MMM yyyy'),
                        gross: curGross,
                        expenses: curExp,
                        net: curGross - curExp,
                        margin: (((curGross - curExp) / curGross) * 100).toFixed(1),
                    },
                    prevMonth: {
                        name: format(prevMonthDate, 'MMMM yyyy'),
                        shortName: format(prevMonthDate, 'MMM yyyy'),
                        gross: prevGross,
                        expenses: prevExp,
                        net: prevGross - prevExp,
                        margin: (((prevGross - prevExp) / prevGross) * 100).toFixed(1),
                    },
                };
            }

            const curStartIso = new Date(`${curStart}T00:00:00.000+08:00`).toISOString();
            const curEndIso = new Date(`${curEnd}T23:59:59.999+08:00`).toISOString();
            const prevStartIso = new Date(`${prevStart}T00:00:00.000+08:00`).toISOString();
            const prevEndIso = new Date(`${prevEnd}T23:59:59.999+08:00`).toISOString();

            const [curGross, prevGross, curExp, prevExp] = await Promise.all([
                sumSalesRangeBatched(curStartIso, curEndIso),
                sumSalesRangeBatched(prevStartIso, prevEndIso),
                sumExpensesRangeBatched(curStartIso, curEndIso),
                sumExpensesRangeBatched(prevStartIso, prevEndIso),
            ]);

            const curNet = curGross - curExp;
            const prevNet = prevGross - prevExp;

            return {
                currentMonth: {
                    name: format(baseDate, 'MMMM yyyy'),
                    shortName: format(baseDate, 'MMM yyyy'),
                    gross: curGross,
                    expenses: curExp,
                    net: curNet,
                    margin: curGross > 0 ? ((curNet / curGross) * 100).toFixed(1) : '0.0',
                },
                prevMonth: {
                    name: format(prevMonthDate, 'MMMM yyyy'),
                    shortName: format(prevMonthDate, 'MMM yyyy'),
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