// src/components/register-store/registerStoreHelpers.js
import { supabase } from '../../lib/supabaseClient';

export const DEMO_STORE_ID = 900001;

export const BRAND_PRESETS = [
    { name: 'GoodLedger Green', hex: '#6abf45' },
    { name: 'Aqua Cyan', hex: '#06b6d4' },
    { name: 'Ocean Blue', hex: '#3b82f6' },
    { name: 'Emerald', hex: '#10b981' },
    { name: 'Amber Gold', hex: '#f59e0b' },
    { name: 'Royal Indigo', hex: '#6366f1' },
];

export const MOCK_SCAN_ROWS = [
    { customer: 'Danny Store (Mock)', qty: '12 × ₱20', tag: 'Paid' },
    { customer: 'Ramos Eatery (Mock)', qty: '15 × ₱20', tag: 'Utang' },
    { customer: 'Myra Home (Mock)', qty: '8 × ₱25', tag: 'Paid' },
];

export const MOCK_POS_HOTKEYS = [
    { key: '1', label: 'Round 20L' },
    { key: '2', label: 'Slim 20L' },
    { key: '3', label: 'Delivery' },
    { key: 'F2', label: 'Utang' },
];

export const MOCK_LAB_TELEMETRY = {
    tdsReading: '002 PPM • 21-Stage',
    payrollLabel: 'Rider Per-Jug Payroll',
    payrollStatus: 'Auto',
};

export function sanitizeSlug(raw) {
    return String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

export function getManilaIsoNow() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).formatToParts(new Date());
        const get = (t) => parts.find((p) => p.type === t)?.value || '00';
        return new Date(
            `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
        ).toISOString();
    } catch {
        return new Date().toISOString();
    }
}

export async function seedStoreBusinessSettings({
                                                    storeId,
                                                    businessName,
                                                    email,
                                                    phone,
                                                    brandColor,
                                                }) {
    const numericStoreId = Number(storeId);
    if (!Number.isFinite(numericStoreId) || numericStoreId <= 0 || numericStoreId === DEMO_STORE_ID) {
        return;
    }

    const candidates = [
        {
            store_id: numericStoreId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
            brand_color: brandColor,
        },
        {
            store_id: numericStoreId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
        },
        {
            store_id: numericStoreId,
            business_name: businessName,
            email,
            contact_number: phone,
        },
        {
            store_id: numericStoreId,
            business_name: businessName,
        },
    ];

    for (const candidate of candidates) {
        const { error } = await supabase.from('business_settings').insert([candidate]);
        if (!error) return;

        const msg = String(error.message || '');
        const isSchemaMismatch =
            error.code === 'PGRST204' ||
            msg.includes('schema cache') ||
            msg.includes('does not exist');

        if (!isSchemaMismatch) {
            console.warn('business_settings setup warning:', error.message);
            return;
        }
    }
}