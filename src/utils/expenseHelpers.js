// src/utils/expenseHelpers.js
import currency from 'currency.js';
import { Utensils, Car, ShoppingBag, Zap } from 'lucide-react';
import { getManilaNowParts } from '../hooks/useAutoSyncExpenses';

const MANILA_TIME_ZONE = 'Asia/Manila';

const MANILA_LONG_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
    timeZone: MANILA_TIME_ZONE,
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
});

const MANILA_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
    timeZone: MANILA_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
});

export const CATEGORY_STYLES = {
    Food: { icon: Utensils, colorClass: 'bg-orange-100 text-orange-600' },
    Transport: { icon: Car, colorClass: 'bg-blue-100 text-blue-600' },
    Shopping: { icon: ShoppingBag, colorClass: 'bg-pink-100 text-pink-600' },
    Bills: { icon: Zap, colorClass: 'bg-emerald-100 text-emerald-600' },
};

export const capitalizeWords = (str = '') =>
    String(str)
        .toLowerCase()
        .split(' ')
        .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
        .join(' ');

export const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

const parseExpenseTimestamp = (rawVal) => {
    if (rawVal instanceof Date) {
        return Number.isNaN(rawVal.getTime()) ? null : rawVal;
    }

    const str = String(rawVal || '').trim();
    if (!str) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const d = new Date(`${str}T12:00:00+08:00`);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    // Normalize Postgres timestamps like "2026-12-18 00:00:00+00" -> "2026-12-18T00:00:00+00:00"
    const normalized = str
        .replace(' ', 'T')
        .replace(/([+-]\d{2})$/, '$1:00')
        .replace(/([+-]\d{2})(\d{2})$/, '$1:$2');

    const d = new Date(normalized);
    return Number.isNaN(d.getTime()) ? null : d;
};

export const normalizeManilaDate = (rawVal) => parseExpenseTimestamp(rawVal);

export const formatManilaDateLong = (rawVal) => {
    if (!rawVal) return '—';
    const d = normalizeManilaDate(rawVal);
    if (!d) return String(rawVal);
    return MANILA_LONG_DATE_FORMATTER.format(d);
};

export const formatManilaTime = (rawVal) => {
    if (!rawVal) return '—';
    const d = parseExpenseTimestamp(rawVal);
    if (!d) return '—';
    return MANILA_TIME_FORMATTER.format(d);
};

export const buildManilaISOString = (dateStr) => {
    const manilaNow = getManilaNowParts(new Date());
    return `${dateStr}T${manilaNow.hour}:${manilaNow.minute}:${manilaNow.second}+08:00`;
};

export const getManilaWeekBounds = (dateObj = new Date()) => {
    const manila = getManilaNowParts(dateObj);
    const daysSinceMonday = (manila.dayOfWeek + 6) % 7;
    const mondayUtc = new Date(
        Date.UTC(manila.year, manila.month - 1, manila.day - daysSinceMonday)
    );
    const sundayUtc = new Date(
        Date.UTC(manila.year, manila.month - 1, manila.day - daysSinceMonday + 6)
    );
    return {
        todayStr: manila.dateStr,
        weekStartStr: mondayUtc.toISOString().slice(0, 10),
        weekEndStr: sundayUtc.toISOString().slice(0, 10),
    };
};

export const isExcludedMaintenanceCategory = (catName) =>
    String(catName || '').trim().toLowerCase() === 'maintenance';

// Only auto-sync weekly recurring categories once their scheduled weekday in the current Manila week has arrived
export const isRecurringCategoryDue = (cat, weekStartStr, todayStr) => {
    if (!cat || !weekStartStr || !todayStr) return false;
    if (cat.is_recurring_daily) return true;
    if (!cat.is_recurring) return false;

    const rawDay = Number(cat.recurring_day ?? 1);
    const normalizedDay = Number.isFinite(rawDay) ? ((rawDay % 7) + 7) % 7 : 1;
    const offsetFromMonday = normalizedDay === 0 ? 6 : normalizedDay - 1;

    const [y, m, d] = weekStartStr.split('-').map(Number);
    if (!y || !m || !d) return false;
    const scheduledUtc = new Date(Date.UTC(y, m - 1, d + offsetFromMonday));
    const scheduledDateStr = scheduledUtc.toISOString().slice(0, 10);

    return scheduledDateStr <= todayStr;
};

export const groupExpensesByMode = (expenses = [], groupBy = 'date') => {
    if (groupBy === 'none') return { 'All Expenses': expenses };
    const sorted = [...expenses].sort((a, b) => {
        const da = parseExpenseTimestamp(a?.expense_date)?.getTime() ?? 0;
        const db = parseExpenseTimestamp(b?.expense_date)?.getTime() ?? 0;
        return db - da;
    });

    if (groupBy === 'category') {
        return sorted.reduce((acc, exp) => {
            const key = String(exp?.category || 'Uncategorized').trim() || 'Uncategorized';
            if (!acc[key]) acc[key] = [];
            acc[key].push(exp);
            return acc;
        }, {});
    }

    if (groupBy === 'date') {
        return sorted.reduce((acc, exp) => {
            const d = normalizeManilaDate(exp?.expense_date);
            const key = !d
                ? String(exp?.expense_date || '')
                : MANILA_LONG_DATE_FORMATTER.format(d);
            if (!acc[key]) acc[key] = [];
            acc[key].push(exp);
            return acc;
        }, {});
    }

    return {};
};