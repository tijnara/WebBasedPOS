// src/components/owner/ownerUtils.js
import { STORE_PAGE_CATALOG, ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';

export function isSystemOwner(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin);
    return Number(u.store_id) === 1 && isAdminFlag;
}

export const OWNER_INPUT_CLASS =
    'w-full h-10 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all';

export const ACCENT_PRESETS = [
    { label: 'Lime', hex: '#6abf45' },
    { label: 'Emerald', hex: '#10b981' },
    { label: 'Teal', hex: '#0d9488' },
    { label: 'Sky', hex: '#0284c7' },
    { label: 'Blue', hex: '#2563eb' },
    { label: 'Amber', hex: '#f59e0b' },
];

export const DAYS_OF_WEEK = [
    { key: 'mon', label: 'Monday', short: 'Mon' },
    { key: 'tue', label: 'Tuesday', short: 'Tue' },
    { key: 'wed', label: 'Wednesday', short: 'Wed' },
    { key: 'thu', label: 'Thursday', short: 'Thu' },
    { key: 'fri', label: 'Friday', short: 'Fri' },
    { key: 'sat', label: 'Saturday', short: 'Sat' },
    { key: 'sun', label: 'Sunday', short: 'Sun' },
];

export const TIME_OPTIONS = (() => {
    const slots = [];
    for (let mins = 0; mins < 24 * 60; mins += 30) {
        const h24 = Math.floor(mins / 60);
        const m = mins % 60;
        const period = h24 >= 12 ? 'PM' : 'AM';
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        const label = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
        slots.push(label);
    }
    return slots;
})();

export const GROUPED_STORE_PAGES = (() => {
    const map = new Map();
    for (const item of STORE_PAGE_CATALOG) {
        if (!map.has(item.group)) map.set(item.group, []);
        map.get(item.group).push(item);
    }
    return Array.from(map.entries()).map(([group, pages]) => ({ group, pages }));
})();

export function formatManilaDateTime(iso) {
    if (!iso) return '—';
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        }).format(d);
    } catch {
        return '—';
    }
}

export function sanitizeSlug(raw) {
    return String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

export function generateStrongPassword(length = 12) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
        const arr = new Uint32Array(length);
        window.crypto.getRandomValues(arr);
        return Array.from(arr, (n) => chars[n % chars.length]).join('');
    }
    let out = '';
    for (let i = 0; i < length; i += 1) {
        out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
}

export function createDefaultSchedule() {
    return {
        mon: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        tue: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        wed: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        thu: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        fri: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        sat: { isOpen: true, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
        sun: { isOpen: false, is24Hours: false, openTime: '08:00 AM', closeTime: '06:00 PM' },
    };
}

export function getDaySlotLabel(dayCfg) {
    if (!dayCfg || !dayCfg.isOpen) return 'Closed';
    if (dayCfg.is24Hours) return 'Open 24 hours';
    return `${dayCfg.openTime} – ${dayCfg.closeTime}`;
}

export function formatScheduleToText(schedule) {
    const groups = [];

    for (const day of DAYS_OF_WEEK) {
        const slot = getDaySlotLabel(schedule?.[day.key]);
        const prev = groups[groups.length - 1];

        if (prev && prev.slot === slot) {
            prev.endShort = day.short;
            prev.count += 1;
        } else {
            groups.push({
                startShort: day.short,
                endShort: day.short,
                count: 1,
                slot,
            });
        }
    }

    return groups
        .map((g) => {
            const dayRange = g.count === 1 ? g.startShort : `${g.startShort} - ${g.endShort}`;
            return `${dayRange}: ${g.slot}`;
        })
        .join('; ');
}

export function createInitialStoreForm() {
    const defaultSchedule = createDefaultSchedule();
    return {
        storeName: '',
        slug: '',
        adminName: '',
        adminEmail: '',
        adminPassword: '',
        phone: '',
        logoUrl: '',
        brandColor: '#6abf45',
        businessHours: formatScheduleToText(defaultSchedule),
        physicalAddress: '',
        heroTitle: '',
        heroSubtitle: '',
        heroTagline: '',
        facebookLink: '',
        aboutContent: '',
        allowedPages: [...ALL_STORE_PAGE_PATHS],
    };
}

export function resizeImageToSquareLogo(file, size = 512) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
            reject(new Error('Please select a valid image file (PNG, JPG, WEBP).'));
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    throw new Error('Could not initialize image canvas.');
                }

                ctx.clearRect(0, 0, size, size);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';

                const srcW = img.naturalWidth || img.width;
                const srcH = img.naturalHeight || img.height;
                const cropSide = Math.min(srcW, srcH);
                const sx = (srcW - cropSide) / 2;
                const sy = (srcH - cropSide) / 2;

                ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

                const dataUrl = canvas.toDataURL('image/png', 0.92);
                URL.revokeObjectURL(objectUrl);
                resolve(dataUrl);
            } catch (err) {
                URL.revokeObjectURL(objectUrl);
                reject(err);
            }
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Failed to load the selected image file.'));
        };

        img.src = objectUrl;
    });
}