// src/hooks/useMonthlyGrowth.js
import { useMemo } from 'react';
import { useSalesSummary } from './useSalesSummary';

function extractManilaYearMonth(dateInput) {
    const target = dateInput instanceof Date && !Number.isNaN(dateInput.getTime())
        ? dateInput
        : new Date();

    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
        }).formatToParts(target);
        const year = Number(parts.find((p) => p.type === 'year')?.value || target.getUTCFullYear());
        const month = Number(parts.find((p) => p.type === 'month')?.value || target.getUTCMonth() + 1);
        return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    } catch {
        return target.toISOString().slice(0, 7);
    }
}

export function useMonthlyGrowth(date = null, storeId = undefined) {
    const manilaYearMonth = extractManilaYearMonth(date);

    const { thisMonthStart, thisMonthEnd, lastMonthStart, lastMonthEnd } = useMemo(() => {
        const [year, month] = manilaYearMonth.split('-').map(Number);
        const prevYear = month === 1 ? year - 1 : year;
        const prevMonth = month === 1 ? 12 : month - 1;

        const thisLastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const prevLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

        const thisYm = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
        const prevYm = `${String(prevYear).padStart(4, '0')}-${String(prevMonth).padStart(2, '0')}`;

        return {
            thisMonthStart: new Date(`${thisYm}-01T00:00:00.000+08:00`),
            thisMonthEnd: new Date(
                `${thisYm}-${String(thisLastDay).padStart(2, '0')}T23:59:59.999+08:00`
            ),
            lastMonthStart: new Date(`${prevYm}-01T00:00:00.000+08:00`),
            lastMonthEnd: new Date(
                `${prevYm}-${String(prevLastDay).padStart(2, '0')}T23:59:59.999+08:00`
            ),
        };
    }, [manilaYearMonth]);

    const { data: thisMonthData, isLoading: isThisMonthLoading } = useSalesSummary({
        startDate: thisMonthStart,
        endDate: thisMonthEnd,
        storeId,
    });

    const { data: lastMonthData, isLoading: isLastMonthLoading } = useSalesSummary({
        startDate: lastMonthStart,
        endDate: lastMonthEnd,
        storeId,
    });

    const monthlyGrowth = useMemo(() => {
        const thisMonthSales = thisMonthData?.totalRevenue || 0;
        const lastMonthSales = lastMonthData?.totalRevenue || 0;
        const thisMonthGallons = thisMonthData?.totalGallons || 0;
        const lastMonthGallons = lastMonthData?.totalGallons || 0;

        const salesGrowth =
            lastMonthSales > 0
                ? parseFloat(
                    (((thisMonthSales - lastMonthSales) / lastMonthSales) * 100).toFixed(2)
                )
                : thisMonthSales > 0
                    ? 100
                    : 0;

        const gallonsGrowth =
            lastMonthGallons > 0
                ? parseFloat(
                    (
                        ((thisMonthGallons - lastMonthGallons) / lastMonthGallons) *
                        100
                    ).toFixed(2)
                )
                : thisMonthGallons > 0
                    ? 100
                    : 0;

        return {
            thisMonthSales,
            lastMonthSales,
            salesGrowth,
            thisMonthGallons,
            lastMonthGallons,
            gallonsGrowth,
            thisMonthStart,
            thisMonthEnd,
            lastMonthStart,
            lastMonthEnd,
        };
    }, [
        thisMonthData,
        lastMonthData,
        thisMonthStart,
        thisMonthEnd,
        lastMonthStart,
        lastMonthEnd,
    ]);

    return {
        data: monthlyGrowth,
        isLoading: isThisMonthLoading || isLastMonthLoading,
    };
}