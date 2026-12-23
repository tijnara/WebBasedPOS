// src/components/reports/reportFormatters.js
import { format } from 'date-fns';
import currency from 'currency.js';

export const DEMO_STORE_ID = 900001;
export const APPLE_GREEN_HEX = '#6abf45';

export function formatReportCurrency(amount) {
    return currency(amount, { symbol: '₱', precision: 2 }).format();
}

export function getManilaYmd(dateObj = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(dateObj);
    } catch {
        return format(dateObj, 'yyyy-MM-dd');
    }
}