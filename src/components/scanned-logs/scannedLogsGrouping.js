// src/components/scanned-logs/scannedLogsGrouping.js
import { format } from 'date-fns';
import currency from 'currency.js';

export const MANILA_TIME_ZONE = 'Asia/Manila';
export const MONTHS_PER_PAGE = 2;

const manilaDateFormatter =
    typeof Intl !== 'undefined'
        ? new Intl.DateTimeFormat('en-CA', {
            timeZone: MANILA_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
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
        weekEndStr: sundayUtc.toISOString().slice(0, 10)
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
            relativeTag: null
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
        relativeTag
    };
}

export function getManilaMonthMeta(weekStartStr, fallbackDateStr) {
    const sourceDate = weekStartStr || fallbackDateStr;
    if (!sourceDate || !/^\d{4}-\d{2}-\d{2}$/.test(sourceDate)) {
        return {
            monthKey: 'unknown',
            monthLabel: 'Unknown Month'
        };
    }

    const monthKey = sourceDate.slice(0, 7);
    const monthDateObj = new Date(`${monthKey}-01T12:00:00+08:00`);
    return {
        monthKey,
        monthLabel: format(monthDateObj, 'MMMM yyyy')
    };
}

export function buildPageWindow(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];
    const windowStart = Math.max(2, currentPage - 1);
    const windowEnd = Math.min(totalPages - 1, currentPage + 1);

    if (windowStart > 2) {
        pages.push('ellipsis-left');
    }

    for (let p = windowStart; p <= windowEnd; p += 1) {
        pages.push(p);
    }

    if (windowEnd < totalPages - 1) {
        pages.push('ellipsis-right');
    }

    pages.push(totalPages);
    return pages;
}

export function groupLogsByMonthAndWeek(logs) {
    const todayManilaStr = toManilaDateStr(new Date()) || format(new Date(), 'yyyy-MM-dd');
    const currentMonthKey = todayManilaStr.slice(0, 7);

    if (!Array.isArray(logs) || logs.length === 0) {
        return {
            totalArchivedSales: 0,
            monthlyGroups: [],
            activeManilaMonthKey: currentMonthKey
        };
    }

    const { weekStartStr: currentWeekStartStr } = getMondaySundayBounds(todayManilaStr);
    const [cy, cm, cd] = currentWeekStartStr.split('-').map(Number);
    const lastWeekStartStr = new Date(Date.UTC(cy, cm - 1, cd - 7))
        .toISOString()
        .slice(0, 10);

    let totalSales = 0;
    const groupsMap = new Map();

    for (let i = 0; i < logs.length; i += 1) {
        const log = logs[i];
        const amt = Number(log.total_amount) || 0;
        totalSales += amt;

        const meta = getManilaWeekMeta(
            log.delivery_date,
            currentWeekStartStr,
            lastWeekStartStr
        );

        let group = groupsMap.get(meta.key);
        if (!group) {
            group = {
                ...meta,
                items: [],
                totalAmount: 0
            };
            groupsMap.set(meta.key, group);
        }

        group.items.push(log);
        group.totalAmount += amt;
    }

    const sortedWeeks = Array.from(groupsMap.values()).sort((a, b) => {
        if (a.key === 'unknown') return 1;
        if (b.key === 'unknown') return -1;
        return b.weekStartStr.localeCompare(a.weekStartStr);
    });

    const monthsMap = new Map();

    for (let i = 0; i < sortedWeeks.length; i += 1) {
        const weekGroup = sortedWeeks[i];
        weekGroup.items.sort((a, b) => {
            const dateA = toManilaDateStr(a.delivery_date) || '';
            const dateB = toManilaDateStr(b.delivery_date) || '';
            if (dateB !== dateA) return dateB.localeCompare(dateA);
            return Number(b.id || 0) - Number(a.id || 0);
        });

        const firstLogDate = weekGroup.items[0]?.delivery_date
            ? toManilaDateStr(weekGroup.items[0].delivery_date)
            : null;
        const { monthKey, monthLabel } = getManilaMonthMeta(
            weekGroup.weekStartStr,
            firstLogDate
        );

        let monthEntry = monthsMap.get(monthKey);
        if (!monthEntry) {
            const isPastMonth = monthKey !== 'unknown' && monthKey < currentMonthKey;
            const isCurrentMonth = monthKey === currentMonthKey;
            monthEntry = {
                monthKey,
                monthLabel,
                isPastMonth,
                isCurrentMonth,
                weeks: [],
                totalSheets: 0,
                totalAmount: 0
            };
            monthsMap.set(monthKey, monthEntry);
        }

        monthEntry.weeks.push(weekGroup);
        monthEntry.totalSheets += weekGroup.items.length;
        monthEntry.totalAmount += weekGroup.totalAmount;
    }

    const sortedMonths = Array.from(monthsMap.values()).sort((a, b) => {
        if (a.monthKey === 'unknown') return 1;
        if (b.monthKey === 'unknown') return -1;
        return b.monthKey.localeCompare(a.monthKey);
    });

    return {
        totalArchivedSales: totalSales,
        monthlyGroups: sortedMonths,
        activeManilaMonthKey: currentMonthKey
    };
}

export function parseExtractedSnapshot(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}