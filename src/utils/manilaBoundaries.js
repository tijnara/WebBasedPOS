// src/utils/manilaBoundaries.js
import { formatInTimeZone, toDate } from 'date-fns-tz';

export const MANILA_TIME_ZONE = 'Asia/Manila';

export function isValidDateStr(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(value || '').trim().slice(0, 10));
}

export function getManilaDateStr(dateObj = new Date()) {
    try {
        return formatInTimeZone(dateObj, MANILA_TIME_ZONE, 'yyyy-MM-dd');
    } catch {
        return new Date(dateObj).toISOString().slice(0, 10);
    }
}

export function addDaysToDateStr(dateStr, deltaDays) {
    const clean = isValidDateStr(dateStr) ? String(dateStr).slice(0, 10) : getManilaDateStr();
    const [y, m, d] = clean.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d + Number(deltaDays || 0)));
    return utcDate.toISOString().slice(0, 10);
}

export function getManilaDayBoundsIso(dateStr) {
    const startStr = isValidDateStr(dateStr) ? String(dateStr).slice(0, 10) : getManilaDateStr();
    const nextStr = addDaysToDateStr(startStr, 1);
    return {
        startIso: toDate(`${startStr}T00:00:00`, { timeZone: MANILA_TIME_ZONE }).toISOString(),
        endExclusiveIso: toDate(`${nextStr}T00:00:00`, { timeZone: MANILA_TIME_ZONE }).toISOString(),
    };
}

export function getManilaMonthBoundsIso(yearMonthStr) {
    const match = String(yearMonthStr || '').trim().match(/^(\d{4})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const startStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextMonthUtc = new Date(Date.UTC(year, month, 1));
    const endStr = `${nextMonthUtc.toISOString().slice(0, 7)}-01`;
    return {
        startIso: toDate(`${startStr}T00:00:00`, { timeZone: MANILA_TIME_ZONE }).toISOString(),
        endExclusiveIso: toDate(`${endStr}T00:00:00`, { timeZone: MANILA_TIME_ZONE }).toISOString(),
    };
}

export function getManilaCutoffWindow(dateStr) {
    const clean = isValidDateStr(dateStr) ? String(dateStr).slice(0, 10) : getManilaDateStr();
    const [year, month, day] = clean.split('-').map(Number);
    const mm = String(month).padStart(2, '0');
    const lastDay = String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0');

    if (day <= 15) {
        return {
            year,
            month,
            day,
            label: '1-15',
            startStr: `${year}-${mm}-01`,
            endStr: `${year}-${mm}-15`,
            ordinal: year * 24 + month * 2 - 1,
        };
    }

    return {
        year,
        month,
        day,
        label: '16-30',
        startStr: `${year}-${mm}-16`,
        endStr: `${year}-${mm}-${lastDay}`,
        ordinal: year * 24 + month * 2,
    };
}

export function formatManilaTimestamp(rawVal, pattern = 'MMM dd, yyyy h:mm a') {
    if (!rawVal) return 'N/A';
    try {
        const parsed =
            rawVal instanceof Date
                ? rawVal
                : isValidDateStr(rawVal)
                    ? toDate(`${String(rawVal).slice(0, 10)}T12:00:00`, { timeZone: MANILA_TIME_ZONE })
                    : toDate(rawVal, { timeZone: MANILA_TIME_ZONE });
        if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) return 'N/A';
        return formatInTimeZone(parsed, MANILA_TIME_ZONE, pattern);
    } catch {
        return 'N/A';
    }
}