// src/hooks/useDailySales.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { getDemoSessionSales } from '../utils/demoSessionBuffer';

const PAGE_SIZE = 1000;

function getManilaDayBounds(offsetDays = 0) {
    const base = new Date();
    base.setUTCDate(base.getUTCDate() + offsetDays);
    const manilaYmd = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
    }).format(base);

    return {
        manilaYmd,
        startIso: new Date(`${manilaYmd}T00:00:00.000+08:00`).toISOString(),
        endIso: new Date(`${manilaYmd}T23:59:59.999+08:00`).toISOString(),
    };
}

async function sumSalesForDay(startIso, endIso) {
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
                total += parseFloat(s.totalamount || 0) || 0;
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

export function useDailySales() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['daily-sales', isDemo],
        queryFn: async () => {
            if (isDemo) {
                const todayBounds = getManilaDayBounds(0);
                const extraToday = getDemoSessionSales().reduce((sum, s) => {
                    const ts = s.saleTimestamp || s.saletimestamp;
                    const dayKey = ts
                        ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(
                            new Date(ts)
                        )
                        : todayBounds.manilaYmd;
                    if (dayKey === todayBounds.manilaYmd && String(s.status || '').toLowerCase() !== 'voided') {
                        return sum + (Number(s.totalAmount ?? s.totalamount) || 0);
                    }
                    return sum;
                }, 0);

                return {
                    todaySales: Number((3160.46 + extraToday).toFixed(2)),
                    yesterdaySales: 2896.5
                };
            }

            const todayBounds = getManilaDayBounds(0);
            const yesterdayBounds = getManilaDayBounds(-1);

            const [todaySales, yesterdaySales] = await Promise.all([
                sumSalesForDay(todayBounds.startIso, todayBounds.endIso),
                sumSalesForDay(yesterdayBounds.startIso, yesterdayBounds.endIso),
            ]);

            return { todaySales, yesterdaySales };
        },
        staleTime: 1000 * 60 * 2,
    });
}