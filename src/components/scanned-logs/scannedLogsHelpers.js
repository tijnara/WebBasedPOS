// src/components/scanned-logs/scannedLogsHelpers.js
import { format } from 'date-fns';
import currency from 'currency.js';

export const DEMO_STORE_ID = 900001;
export const MANILA_TIME_ZONE = 'Asia/Manila';
export const MONTHS_PER_PAGE = 2;

const manilaDateFormatter =
    typeof Intl !== 'undefined'
        ? new Intl.DateTimeFormat('en-CA', {
            timeZone: MANILA_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        })
        : null;

export const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

export function createThrottledSetter(setter, delay = 150) {
    let lastCall = 0;
    let timerId = null;
    let latestValue = '';

    const schedule = (val) => {
        latestValue = val;
        const now = Date.now();
        const remaining = delay - (now - lastCall);

        if (remaining <= 0) {
            if (timerId) {
                clearTimeout(timerId);
                timerId = null;
            }
            lastCall = now;
            setter(latestValue);
        } else if (!timerId) {
            timerId = setTimeout(() => {
                lastCall = Date.now();
                timerId = null;
                setter(latestValue);
            }, remaining);
        }
    };

    schedule.cancel = () => {
        if (timerId) {
            clearTimeout(timerId);
            timerId = null;
        }
    };

    return schedule;
}

export function toManilaDateStr(rawDate) {
    if (!rawDate) return null;
    const str = String(rawDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return null;

    if (manilaDateFormatter) {
        return manilaDateFormatter.format(parsed);
    }
    return format(parsed, 'yyyy-MM-dd');
}

export function getMondaySundayBounds(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    const dayOfWeek = utcDate.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;

    const mondayUtc = new Date(Date.UTC(y, m - 1, d - daysSinceMonday));
    const sundayUtc = new Date(Date.UTC(y, m - 1, d - daysSinceMonday + 6));

    return {
        weekStartStr: mondayUtc.toISOString().slice(0, 10),
        weekEndStr: sundayUtc.toISOString().slice(0, 10),
    };
}

export function getManilaWeekMeta(rawDeliveryDate, currentWeekStartStr, lastWeekStartStr) {
    const dateStr = toManilaDateStr(rawDeliveryDate);
    if (!dateStr) {
        return {
            key: 'unknown',
            weekStartStr: '',
            weekEndStr: '',
            label: 'Unknown Delivery Date',
            relativeTag: null,
        };
    }

    const { weekStartStr, weekEndStr } = getMondaySundayBounds(dateStr);
    const startObj = new Date(`${weekStartStr}T12:00:00+08:00`);
    const endObj = new Date(`${weekEndStr}T12:00:00+08:00`);

    const sameYear = weekStartStr.slice(0, 4) === weekEndStr.slice(0, 4);
    const label = sameYear
        ? `${format(startObj, 'MMM d')} – ${format(endObj, 'MMM d, yyyy')}`
        : `${format(startObj, 'MMM d, yyyy')} – ${format(endObj, 'MMM d, yyyy')}`;

    let relativeTag = null;
    if (weekStartStr === currentWeekStartStr) {
        relativeTag = 'This Week';
    } else if (weekStartStr === lastWeekStartStr) {
        relativeTag = 'Last Week';
    }

    return {
        key: `${weekStartStr}_${weekEndStr}`,
        weekStartStr,
        weekEndStr,
        label,
        relativeTag,
    };
}

export function getManilaMonthMeta(weekStartStr, fallbackDateStr) {
    const sourceDate = weekStartStr || fallbackDateStr;
    if (!sourceDate || !/^\d{4}-\d{2}-\d{2}$/.test(sourceDate)) {
        return {
            monthKey: 'unknown',
            monthLabel: 'Unknown Month',
        };
    }

    const monthKey = sourceDate.slice(0, 7);
    const monthDateObj = new Date(`${monthKey}-01T12:00:00+08:00`);
    return {
        monthKey,
        monthLabel: format(monthDateObj, 'MMMM yyyy'),
    };
}

export function buildPageWindow(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];
    const windowStart = Math.max(2, currentPage - 1);
    const windowEnd = Math.min(totalPages - 1, currentPage + 1);

    if (windowStart > 2) pages.push('ellipsis-left');
    for (let p = windowStart; p <= windowEnd; p += 1) pages.push(p);
    if (windowEnd < totalPages - 1) pages.push('ellipsis-right');

    pages.push(totalPages);
    return pages;
}