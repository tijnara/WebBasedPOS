// src/hooks/useWeeklyComparison.js
import { useQuery } from '@tanstack/react-query';
import { subWeeks, format } from 'date-fns';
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

export function useWeeklyComparison(dateFromStr, dateToStr) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['weekly-performance-comparison', isDemo, dateFromStr, dateToStr],
        queryFn: async () => {
            if (!dateFromStr || !dateToStr) return null;

            const curStart = new Date(`${dateFromStr}T00:00:00.000+08:00`);
            const curEnd = new Date(`${dateToStr}T23:59:59.999+08:00`);

            const prevStartDate = subWeeks(curStart, 1);
            const prevEndDate = subWeeks(curEnd, 1);

            const prevStart = format(prevStartDate, 'yyyy-MM-dd');
            const prevEnd = format(prevEndDate, 'yyyy-MM-dd');

            if (isDemo) {
                const prevGross = 9850;
                const prevExp = 3420;
                const prevNet = prevGross - prevExp;
                return {
                    name: `${format(prevStartDate, 'MMM d')} - ${format(prevEndDate, 'MMM d')}`,
                    gross: prevGross,
                    expenses: prevExp,
                    net: prevNet,
                    margin: (((prevNet) / prevGross) * 100).toFixed(1),
                };
            }

            const prevStartIso = new Date(`${prevStart}T00:00:00.000+08:00`).toISOString();
            const prevEndIso = new Date(`${prevEnd}T23:59:59.999+08:00`).toISOString();

            const [prevGross, prevExp] = await Promise.all([
                sumSalesRangeBatched(prevStartIso, prevEndIso),
                sumExpensesRangeBatched(prevStartIso, prevEndIso),
            ]);

            const prevNet = prevGross - prevExp;

            return {
                name: `${format(prevStartDate, 'MMM d')} - ${format(prevEndDate, 'MMM d')}`,
                gross: prevGross,
                expenses: prevExp,
                net: prevNet,
                margin: prevGross > 0 ? ((prevNet / prevGross) * 100).toFixed(1) : '0.0',
            };
        },
        staleTime: 1000 * 60 * 5,
    });
}