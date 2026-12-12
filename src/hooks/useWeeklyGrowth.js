// src/hooks/useWeeklyGrowth.js
import { useMemo } from 'react';
import { useSalesSummary } from './useSalesSummary';

function extractManilaYmd(dateInput) {
    const target =
        dateInput instanceof Date && !Number.isNaN(dateInput.getTime())
            ? dateInput
            : new Date();

    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(target);
    } catch {
        return target.toISOString().slice(0, 10);
    }
}

export function useWeeklyGrowth(date = null, storeId = undefined) {
    const manilaYmd = extractManilaYmd(date);

    const { thisWeekStart, thisWeekEnd, lastWeekStart, lastWeekEnd } = useMemo(() => {
        const [year, month, day] = manilaYmd.split('-').map(Number);
        const anchorUtc = new Date(Date.UTC(year, month - 1, day));
        const dow = anchorUtc.getUTCDay(); // 0 = Sun, 1 = Mon
        const offsetToMonday = dow === 0 ? -6 : 1 - dow;

        const thisMondayYmd = new Date(
            Date.UTC(year, month - 1, day + offsetToMonday)
        )
            .toISOString()
            .slice(0, 10);
        const thisSundayYmd = new Date(
            Date.UTC(year, month - 1, day + offsetToMonday + 6)
        )
            .toISOString()
            .slice(0, 10);

        const lastMondayYmd = new Date(
            Date.UTC(year, month - 1, day + offsetToMonday - 7)
        )
            .toISOString()
            .slice(0, 10);
        const lastSundayYmd = new Date(
            Date.UTC(year, month - 1, day + offsetToMonday - 1)
        )
            .toISOString()
            .slice(0, 10);

        return {
            thisWeekStart: new Date(`${thisMondayYmd}T00:00:00.000+08:00`),
            thisWeekEnd: new Date(`${thisSundayYmd}T23:59:59.999+08:00`),
            lastWeekStart: new Date(`${lastMondayYmd}T00:00:00.000+08:00`),
            lastWeekEnd: new Date(`${lastSundayYmd}T23:59:59.999+08:00`),
        };
    }, [manilaYmd]);

    const { data: thisWeekData, isLoading: isThisWeekLoading } = useSalesSummary({
        startDate: thisWeekStart,
        endDate: thisWeekEnd,
        storeId,
    });

    const { data: lastWeekData, isLoading: isLastWeekLoading } = useSalesSummary({
        startDate: lastWeekStart,
        endDate: lastWeekEnd,
        storeId,
    });

    const weeklyGrowth = useMemo(() => {
        const thisWeekSales = thisWeekData?.totalRevenue || 0;
        const lastWeekSales = lastWeekData?.totalRevenue || 0;
        const thisWeekGallons = thisWeekData?.totalGallons || 0;
        const lastWeekGallons = lastWeekData?.totalGallons || 0;

        const salesGrowth =
            lastWeekSales > 0
                ? parseFloat(
                    (((thisWeekSales - lastWeekSales) / lastWeekSales) * 100).toFixed(
                        2
                    )
                )
                : thisWeekSales > 0
                    ? 100
                    : 0;

        const gallonsGrowth =
            lastWeekGallons > 0
                ? parseFloat(
                    (
                        ((thisWeekGallons - lastWeekGallons) / lastWeekGallons) *
                        100
                    ).toFixed(2)
                )
                : thisWeekGallons > 0
                    ? 100
                    : 0;

        return {
            thisWeekSales,
            lastWeekSales,
            salesGrowth,
            thisWeekGallons,
            lastWeekGallons,
            gallonsGrowth,
            thisWeekStart,
            thisWeekEnd,
            lastWeekStart,
            lastWeekEnd,
        };
    }, [
        thisWeekData,
        lastWeekData,
        thisWeekStart,
        thisWeekEnd,
        lastWeekStart,
        lastWeekEnd,
    ]);

    return {
        data: weeklyGrowth,
        isLoading: isThisWeekLoading || isLastWeekLoading,
    };
}