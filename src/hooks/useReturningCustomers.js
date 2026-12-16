// src/hooks/useReturningCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { subWeeks, isValid } from 'date-fns';

const PAGE_SIZE = 1000;

const toManilaIso = (val, isEnd = false) => {
    if (!val) return null;
    let ymd = '';

    if (typeof val === 'string') {
        const trimmed = val.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            ymd = trimmed;
        } else {
            const d = new Date(trimmed);
            if (!isValid(d)) return null;
            ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(d);
        }
    } else if (val instanceof Date) {
        if (!isValid(val)) return null;
        ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(val);
    } else {
        return null;
    }

    const time = isEnd ? '23:59:59.999+08:00' : '00:00:00.000+08:00';
    return new Date(`${ymd}T${time}`).toISOString();
};

const normalizeName = (name) =>
    String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .trim();

async function fetchCompletedSalesInWindow(sinceIso, untilIso) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('sales')
            .select('customername, saletimestamp, totalamount')
            .gte('saletimestamp', sinceIso)
            .lte('saletimestamp', untilIso)
            .eq('status', 'Completed')
            .range(from, from + PAGE_SIZE - 1);

        if (error) {
            console.error('Supabase Error in Returning Customers:', error.message);
            throw error;
        }

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export function useReturningCustomers(startDate, endDate) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    const currentStartIso = toManilaIso(startDate, false);
    const queryEndIso = toManilaIso(endDate, true);

    const priorStartObj = currentStartIso
        ? subWeeks(new Date(currentStartIso), 2)
        : null;
    const twoWeeksBeforeStartIso = priorStartObj
        ? toManilaIso(priorStartObj, false)
        : null;

    return useQuery({
        queryKey: ['returning-customers', isDemo, twoWeeksBeforeStartIso, currentStartIso, queryEndIso],
        enabled: Boolean(twoWeeksBeforeStartIso && currentStartIso && queryEndIso),
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        customerName: 'Aling Rosa Eatery',
                        currentTotal: 450,
                        lastOrderDate: currentStartIso,
                        missedPeriodStart: twoWeeksBeforeStartIso,
                        missedPeriodEnd: currentStartIso
                    },
                    {
                        customerName: 'Marco Villanueva',
                        currentTotal: 240,
                        lastOrderDate: currentStartIso,
                        missedPeriodStart: twoWeeksBeforeStartIso,
                        missedPeriodEnd: currentStartIso
                    },
                    {
                        customerName: 'Clarissa Mendoza',
                        currentTotal: 520,
                        lastOrderDate: currentStartIso,
                        missedPeriodStart: twoWeeksBeforeStartIso,
                        missedPeriodEnd: currentStartIso
                    }
                ];
            }

            const recentSales = await fetchCompletedSalesInWindow(
                twoWeeksBeforeStartIso,
                queryEndIso
            );

            const currentPeriodStartMs = new Date(currentStartIso).getTime();
            const customerStats = {};

            (recentSales || []).forEach((sale) => {
                const rawName = String(sale.customername || '').trim();
                const normKey = normalizeName(rawName);
                if (!normKey || normKey === 'walkin' || normKey === 'walkincustomer') return;

                if (!customerStats[normKey]) {
                    customerStats[normKey] = {
                        customerName: rawName,
                        orderedCurrent: false,
                        orderedPrevious: false,
                        currentTotal: 0,
                        lastOrderDate: null
                    };
                }

                const saleDate = new Date(sale.saletimestamp);
                const saleMs = saleDate.getTime();
                if (Number.isNaN(saleMs)) return;

                if (saleMs >= currentPeriodStartMs) {
                    customerStats[normKey].orderedCurrent = true;
                    customerStats[normKey].currentTotal += Number(sale.totalamount) || 0;

                    if (
                        !customerStats[normKey].lastOrderDate ||
                        saleMs > new Date(customerStats[normKey].lastOrderDate).getTime()
                    ) {
                        customerStats[normKey].lastOrderDate = saleDate.toISOString();
                    }
                } else {
                    customerStats[normKey].orderedPrevious = true;
                }
            });

            return Object.values(customerStats)
                .filter((stats) => stats.orderedCurrent && !stats.orderedPrevious)
                .map((stats) => ({
                    customerName: stats.customerName,
                    currentTotal: stats.currentTotal,
                    lastOrderDate: stats.lastOrderDate,
                    missedPeriodStart: twoWeeksBeforeStartIso,
                    missedPeriodEnd: currentStartIso
                }));
        }
    });
}