// src/pages/owner/add-store.js
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
    Building2,
    CheckCircle2,
    XCircle,
    LogOut,
    ShieldCheck,
    Upload,
    RotateCcw,
    Clock,
    Copy,
    Check,
    Eye,
    EyeOff,
    Sparkles,
    Search,
    MapPin,
    Globe,
    ArrowLeft,
    KeyRound,
    Store,
    LayoutGrid,
    Lock,
    SlidersHorizontal,
    X,
    ExternalLink,
    Users,
    Package,
    Receipt,
    UserCheck,
    Calendar,
    Palette
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import {
    useStores,
    useCreateStore,
    useToggleStoreStatus,
    useUpdateStoreAllowedPages,
    useStoreOperationalCounts,
    STORE_PAGE_CATALOG,
    STORE_PAGE_PRESETS,
    ALL_STORE_PAGE_PATHS,
} from '../../hooks/useStores';

export function isSystemOwner(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin);
    return Number(u.store_id) === 1 && isAdminFlag;
}

const ACCENT_PRESETS = [
    { label: 'Lime', hex: '#6abf45' },
    { label: 'Emerald', hex: '#10b981' },
    { label: 'Teal', hex: '#0d9488' },
    { label: 'Sky', hex: '#0284c7' },
    { label: 'Blue', hex: '#2563eb' },
    { label: 'Amber', hex: '#f59e0b' },
];

const DAYS_OF_WEEK = [
    { key: 'mon', label: 'Monday', short: 'Mon' },
    { key: 'tue', label: 'Tuesday', short: 'Tue' },
    { key: 'wed', label: 'Wednesday', short: 'Wed' },
    { key: 'thu', label: 'Thursday', short: 'Thu' },
    { key: 'fri', label: 'Friday', short: 'Fri' },
    { key: 'sat', label: 'Saturday', short: 'Sat' },
    { key: 'sun', label: 'Sunday', short: 'Sun' },
];

const TIME_OPTIONS = (() => {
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

const GROUPED_STORE_PAGES = (() => {
    const map = new Map();
    for (const item of STORE_PAGE_CATALOG) {
        if (!map.has(item.group)) map.set(item.group, []);
        map.get(item.group).push(item);
    }
    return Array.from(map.entries()).map(([group, pages]) => ({ group, pages }));
})();

function formatManilaDateTime(iso) {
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

function sanitizeSlug(raw) {
    return String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function generateStrongPassword(length = 12) {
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

function createDefaultSchedule() {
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

function getDaySlotLabel(dayCfg) {
    if (!dayCfg || !dayCfg.isOpen) return 'Closed';
    if (dayCfg.is24Hours) return 'Open 24 hours';
    return `${dayCfg.openTime} – ${dayCfg.closeTime}`;
}

function formatScheduleToText(schedule) {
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

const INITIAL_FORM = {
    storeName: '',
    slug: '',
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    phone: '',
    logoUrl: '',
    brandColor: '#6abf45',
    businessHours: formatScheduleToText(createDefaultSchedule()),
    physicalAddress: '',
    heroTitle: '',
    heroSubtitle: '',
    heroTagline: '',
    facebookLink: '',
    aboutContent: '',
    allowedPages: [...ALL_STORE_PAGE_PATHS],
};

function resizeImageToSquareLogo(file, size = 512) {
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

function AllowedPagesSelector({ selectedPaths = [], onChange }) {
    const selectedSet = useMemo(() => {
        const set = new Set(selectedPaths);
        set.add('/pos');
        return set;
    }, [selectedPaths]);

    const handleTogglePath = (path, required) => {
        if (required) return;
        const next = new Set(selectedSet);
        if (next.has(path)) {
            next.delete(path);
        } else {
            next.add(path);
        }
        next.add('/pos');
        onChange(Array.from(next));
    };

    const handleToggleGroup = (groupPages) => {
        const toggleable = groupPages.filter((p) => !p.required);
        const allSelected = toggleable.every((p) => selectedSet.has(p.path));
        const next = new Set(selectedSet);

        if (allSelected) {
            toggleable.forEach((p) => next.delete(p.path));
        } else {
            toggleable.forEach((p) => next.add(p.path));
        }
        next.add('/pos');
        onChange(Array.from(next));
    };

    const applyPreset = (presetPaths) => {
        const next = new Set(presetPaths);
        next.add('/pos');
        onChange(Array.from(next));
    };

    const activePresetKey = useMemo(() => {
        for (const [key, preset] of Object.entries(STORE_PAGE_PRESETS)) {
            if (
                preset.paths.length === selectedSet.size &&
                preset.paths.every((p) => selectedSet.has(p))
            ) {
                return key;
            }
        }
        return null;
    }, [selectedSet]);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.entries(STORE_PAGE_PRESETS).map(([key, preset]) => {
                    const isCurrent = activePresetKey === key;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => applyPreset(preset.paths)}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                isCurrent
                                    ? 'bg-lime-500/15 border-lime-400/60 text-white shadow-sm'
                                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-white">{preset.label}</span>
                                <span
                                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                                        isCurrent
                                            ? 'bg-lime-400 text-slate-950'
                                            : 'bg-slate-800 text-slate-400'
                                    }`}
                                >
                                    {preset.paths.length} pages
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                {preset.description}
                            </p>
                        </button>
                    );
                })}
            </div>

            <div className="space-y-3">
                {GROUPED_STORE_PAGES.map(({ group, pages }) => {
                    const toggleable = pages.filter((p) => !p.required);
                    const allChecked =
                        toggleable.length > 0 && toggleable.every((p) => selectedSet.has(p.path));

                    return (
                        <div
                            key={group}
                            className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-2.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    {group}
                                </span>
                                {toggleable.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleGroup(pages)}
                                        className="text-[11px] font-bold text-lime-400 hover:text-lime-300 cursor-pointer"
                                    >
                                        {allChecked ? 'Deselect Group' : 'Select Group'}
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {pages.map((page) => {
                                    const checked = selectedSet.has(page.path);
                                    return (
                                        <label
                                            key={page.path}
                                            onClick={() => handleTogglePath(page.path, page.required)}
                                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-all select-none ${
                                                page.required
                                                    ? 'bg-lime-500/10 border-lime-500/30 text-lime-300 cursor-not-allowed'
                                                    : checked
                                                        ? 'bg-slate-900 border-lime-500/40 text-white cursor-pointer hover:border-lime-400'
                                                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400 cursor-pointer hover:border-slate-700 hover:text-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                    className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                                        checked
                                                            ? 'bg-lime-500 border-lime-400 text-slate-950'
                                                            : 'bg-slate-950 border-slate-700 text-transparent'
                                                    }`}
                                                >
                                                    <Check className="w-3 h-3 stroke-[3]" />
                                                </span>
                                                <div className="min-w-0">
                                                    <span className="font-bold block truncate">{page.label}</span>
                                                    <span className="text-[10px] font-mono text-slate-500 block truncate">
                                                        {page.path}
                                                    </span>
                                                </div>
                                            </div>

                                            {page.required && (
                                                <span
                                                    title="Required default workspace"
                                                    className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-lime-500/20 text-lime-300 shrink-0"
                                                >
                                                    <Lock className="w-2.5 h-2.5" /> Core
                                                </span>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/**
 * Full-height Tabbed Store Inspection Modal rendered via Portal so parent flex containers
 * can never collapse its scrollable body.
 */
function StoreFullDetailsModal({
                                   store,
                                   onClose,
                                   onEditPages,
                                   onToggleStatus,
                                   isTogglingStatus,
                                   onCopyStoreUrl,
                               }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [revealOwnerPass, setRevealOwnerPass] = useState(false);
    const [copiedField, setCopiedField] = useState(null);
    const [logoErr, setLogoErr] = useState(false);

    const { data: counts, isLoading: countsLoading } = useStoreOperationalCounts(store?.id);

    useEffect(() => {
        setActiveTab('overview');
        setRevealOwnerPass(false);
        setLogoErr(false);
    }, [store?.id]);

    // Lock background page scroll & bind Escape key while modal is open
    useEffect(() => {
        if (!store || typeof document === 'undefined') return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [store, onClose]);

    if (!store || typeof document === 'undefined') return null;

    const isOwnerRoot = Number(store.id) === 1;
    const settings = store.settings || {};
    const owner = store.owner || null;
    const staffUsers = Array.isArray(store.users) ? store.users : [];
    const ownerPassword = owner?.password_plain || owner?.password || '';
    const brandColor = store.brand_color || owner?.color || '#6abf45';

    const storefrontUrl =
        store.slug && typeof window !== 'undefined'
            ? `${window.location.origin}/?store=${encodeURIComponent(store.slug)}`
            : null;

    const allowedSet = (() => {
        if (isOwnerRoot || !Array.isArray(store.allowed_pages)) {
            return new Set(ALL_STORE_PAGE_PATHS.map((p) => p.toLowerCase()));
        }
        const s = new Set(store.allowed_pages.map((p) => String(p || '').toLowerCase()));
        s.add('/pos');
        return s;
    })();

    const copyValue = (key, text) => {
        if (!text) return;
        navigator.clipboard.writeText(String(text));
        setCopiedField(key);
        setTimeout(() => setCopiedField(null), 1800);
    };

    const DetailField = ({ label, value, mono = false, copyKey = null, href = null }) => (
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {label}
            </span>
            <div className="flex items-center justify-between gap-2 min-w-0">
                {href && value ? (
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-lime-400 hover:underline truncate inline-flex items-center gap-1.5"
                    >
                        <span className="truncate">{value}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                ) : (
                    <span
                        className={`text-sm font-semibold truncate ${
                            value ? 'text-white' : 'text-slate-500 italic'
                        } ${mono ? 'font-mono text-[13px]' : ''}`}
                        title={value || undefined}
                    >
                        {value || 'Not configured'}
                    </span>
                )}

                {copyKey && value && (
                    <button
                        type="button"
                        onClick={() => copyValue(copyKey, value)}
                        title="Copy to clipboard"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 shrink-0 cursor-pointer transition-colors"
                    >
                        {copiedField === copyKey ? (
                            <Check className="w-3.5 h-3.5 text-lime-400" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                )}
            </div>
        </div>
    );

    const MODAL_TABS = [
        { id: 'overview', label: 'Overview & Login', icon: KeyRound },
        { id: 'branding', label: 'Branding & Hours', icon: Palette },
        { id: 'staff', label: `Staff (${staffUsers.length})`, icon: Users },
        {
            id: 'modules',
            label: `Pages (${allowedSet.size}/${ALL_STORE_PAGE_PATHS.length})`,
            icon: LayoutGrid,
        },
    ];

    return createPortal(
        <div
            className="fixed inset-0 z-[200] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={`${store.name} Full Details`}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-5xl h-[90dvh] sm:h-[86dvh] max-h-[820px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
            >
                {/* 1. Pinned Top Identity Header */}
                <div className="px-5 sm:px-6 pt-4 pb-3.5 bg-slate-950/90 border-b border-slate-800/90 shrink-0 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div
                                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-900 border-2 flex items-center justify-center overflow-hidden shrink-0 shadow-lg"
                                style={{ borderColor: `${brandColor}77` }}
                            >
                                {store.logo_url && !logoErr ? (
                                    <img
                                        src={store.logo_url}
                                        alt={store.name}
                                        onError={() => setLogoErr(true)}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-lg font-black" style={{ color: brandColor }}>
                                        {(store.name?.[0] || 'S').toUpperCase()}
                                    </span>
                                )}
                            </div>

                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400">
                                        Store #{store.id}
                                    </span>
                                    <h3 className="text-lg sm:text-xl font-black text-white truncate">
                                        {store.name}
                                    </h3>
                                    {store.is_active ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-400 bg-lime-500/15 border border-lime-500/30 px-2.5 py-0.5 rounded-full">
                                            <CheckCircle2 className="w-3 h-3" /> Active
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 rounded-full">
                                            <XCircle className="w-3 h-3" /> Suspended
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 flex-wrap">
                                    {store.slug ? (
                                        <span className="font-mono text-lime-300/90">
                                            /?store={store.slug}
                                        </span>
                                    ) : (
                                        <span className="italic text-slate-500">
                                            No public slug configured
                                        </span>
                                    )}
                                    {store.created_at && (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                            <Calendar className="w-3 h-3 text-slate-500" />
                                            Created {formatManilaDateTime(store.created_at)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                            {store.slug && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => onCopyStoreUrl(store.slug)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 border border-slate-800 transition-colors cursor-pointer"
                                    >
                                        <Copy className="w-3.5 h-3.5 text-lime-400" />
                                        <span>Copy URL</span>
                                    </button>
                                    {storefrontUrl && (
                                        <a
                                            href={storefrontUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lime-500/15 hover:bg-lime-500/25 text-xs font-bold text-lime-400 border border-lime-500/30 transition-colors"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            <span className="hidden sm:inline">Open Storefront</span>
                                        </a>
                                    )}
                                </>
                            )}

                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close modal"
                                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Compact KPI Bar + Section Tabs */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                        {/* Segmented Navigation Tabs */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {MODAL_TABS.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                                            isActive
                                                ? 'bg-lime-500 text-slate-950 border-lime-400 shadow-sm font-black'
                                                : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Quick Operational Stat Pills */}
                        <div className="hidden xl:flex items-center gap-2 text-[11px] font-bold text-slate-300 shrink-0">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">
                                <strong className="text-white">{staffUsers.length}</strong> Users
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">
                                <strong className="text-sky-400">
                                    {countsLoading ? '…' : counts?.products ?? 0}
                                </strong>{' '}
                                Products
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">
                                <strong className="text-emerald-400">
                                    {countsLoading ? '…' : counts?.customers ?? 0}
                                </strong>{' '}
                                Customers
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">
                                <strong className="text-amber-400">
                                    {countsLoading ? '…' : counts?.sales ?? 0}
                                </strong>{' '}
                                Sales
                            </span>
                        </div>
                    </div>
                </div>

                {/* 2. Spacious Scrollable Content Body with Custom Dark Scrollbar */}
                <div className="owner-modal-scroll flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-900">
                    {/* TAB 1: OVERVIEW & OWNER CREDENTIALS */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            {/* 4 Metric Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Users &amp; Staff
                                        </span>
                                        <span className="text-2xl font-black text-white mt-0.5 block">
                                            {staffUsers.length}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-lime-500/10 border border-lime-500/20 flex items-center justify-center">
                                        <Users className="w-5 h-5 text-lime-400" />
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Products
                                        </span>
                                        <span className="text-2xl font-black text-white mt-0.5 block">
                                            {countsLoading ? '…' : counts?.products ?? 0}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                                        <Package className="w-5 h-5 text-sky-400" />
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Customers
                                        </span>
                                        <span className="text-2xl font-black text-white mt-0.5 block">
                                            {countsLoading ? '…' : counts?.customers ?? 0}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                                        <UserCheck className="w-5 h-5 text-emerald-400" />
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Recorded Sales
                                        </span>
                                        <span className="text-2xl font-black text-white mt-0.5 block">
                                            {countsLoading ? '…' : counts?.sales ?? 0}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                                        <Receipt className="w-5 h-5 text-amber-400" />
                                    </div>
                                </div>
                            </div>

                            {/* Primary Store Owner Account Details */}
                            <div className="space-y-3">
                                <h4 className="text-xs font-black uppercase tracking-wider text-lime-400 flex items-center gap-2">
                                    <KeyRound className="w-3.5 h-3.5" />
                                    <span>Primary Store Owner Credentials</span>
                                </h4>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    <DetailField
                                        label="Owner Full Name"
                                        value={owner?.name}
                                        copyKey="owner-name"
                                    />
                                    <DetailField
                                        label="Owner Login Email"
                                        value={owner?.email || settings?.email}
                                        mono
                                        copyKey="owner-email"
                                    />

                                    {/* Password Reveal Card */}
                                    <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5 min-w-0">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Owner Login Password
                                        </span>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[13px] font-mono font-semibold text-white truncate">
                                                {ownerPassword
                                                    ? revealOwnerPass
                                                        ? ownerPassword
                                                        : '••••••••••••'
                                                    : 'Not stored'}
                                            </span>
                                            {ownerPassword && (
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => setRevealOwnerPass((v) => !v)}
                                                        title={
                                                            revealOwnerPass
                                                                ? 'Hide password'
                                                                : 'Reveal password'
                                                        }
                                                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                                                    >
                                                        {revealOwnerPass ? (
                                                            <EyeOff className="w-3.5 h-3.5" />
                                                        ) : (
                                                            <Eye className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            copyValue('owner-pass', ownerPassword)
                                                        }
                                                        title="Copy password"
                                                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                                                    >
                                                        {copiedField === 'owner-pass' ? (
                                                            <Check className="w-3.5 h-3.5 text-lime-400" />
                                                        ) : (
                                                            <Copy className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <DetailField
                                        label="Contact Phone Number"
                                        value={owner?.phone || settings?.contact_number}
                                        copyKey="owner-phone"
                                    />

                                    <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Owner Brand Accent
                                        </span>
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                className="w-5 h-5 rounded-full border border-white/25 shrink-0 shadow-xs"
                                                style={{ backgroundColor: brandColor }}
                                            />
                                            <span className="text-[13px] font-mono font-semibold text-white">
                                                {brandColor}
                                            </span>
                                        </div>
                                    </div>

                                    <DetailField
                                        label="Account Registered (Manila)"
                                        value={formatManilaDateTime(
                                            owner?.dateadded || store.created_at
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Quick Storefront Summary Card */}
                            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1 min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                        Address &amp; Operating Schedule
                                    </span>
                                    <p className="text-sm font-bold text-white truncate">
                                        {settings.physical_address || 'No physical address set'}
                                    </p>
                                    <p className="text-xs font-mono text-slate-400 truncate">
                                        {settings.business_hours || 'Standard operating hours'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('branding')}
                                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 shrink-0 cursor-pointer"
                                >
                                    View Full Branding →
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: STOREFRONT BRANDING & OPERATING HOURS */}
                    {activeTab === 'branding' && (
                        <div className="space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <DetailField
                                    label="Public Business Name"
                                    value={settings.business_name || store.name}
                                />
                                <DetailField
                                    label="Storefront URL Slug"
                                    value={store.slug ? `/?store=${store.slug}` : null}
                                    mono
                                    copyKey="slug-copy"
                                />
                                <DetailField
                                    label="Hero Tagline Badge"
                                    value={settings.hero_tagline}
                                />
                                <DetailField
                                    label="Landing Hero Title"
                                    value={settings.hero_title}
                                />
                                <DetailField
                                    label="Physical Station Address"
                                    value={settings.physical_address}
                                    copyKey="addr-copy"
                                />
                                <DetailField
                                    label="Facebook / Social Link"
                                    value={settings.facebook_link}
                                    href={settings.facebook_link || null}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-lime-400 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>Operating Hours</span>
                                    </span>
                                    <p className="text-xs sm:text-sm font-mono text-slate-200 leading-relaxed">
                                        {settings.business_hours || 'Not configured'}
                                    </p>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-lime-400 block">
                                        Hero Subtitle / About Summary
                                    </span>
                                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                                        {settings.about_content ||
                                            settings.hero_subtitle ||
                                            'No station summary configured.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: STAFF & USER ACCOUNTS */}
                    {activeTab === 'staff' && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black uppercase tracking-wider text-lime-400">
                                    Registered Store Accounts ({staffUsers.length})
                                </h4>
                            </div>

                            {staffUsers.length === 0 ? (
                                <div className="p-8 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-sm text-slate-400">
                                    No user accounts are registered under this store yet.
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950/70">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs sm:text-sm">
                                            <thead className="bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                            <tr>
                                                <th className="px-4 py-3">User</th>
                                                <th className="px-4 py-3">Email &amp; Phone</th>
                                                <th className="px-4 py-3">Role</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3">Date Added</th>
                                            </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-800/80">
                                            {staffUsers.map((u) => {
                                                const isUserAdmin = Boolean(
                                                    u.isadmin || u.isAdmin || u.is_admin
                                                );
                                                return (
                                                    <tr
                                                        key={u.id}
                                                        className="hover:bg-slate-900/60 transition-colors"
                                                    >
                                                        <td className="px-4 py-3 font-bold text-white">
                                                            <div className="flex items-center gap-2.5">
                                                                    <span
                                                                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-slate-950 shrink-0"
                                                                        style={{
                                                                            backgroundColor:
                                                                                u.color || brandColor,
                                                                        }}
                                                                    >
                                                                        {(u.name?.[0] || 'U').toUpperCase()}
                                                                    </span>
                                                                <span>{u.name || `User #${u.id}`}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 font-mono text-xs text-slate-300">
                                                            <div>{u.email || '—'}</div>
                                                            {u.phone && (
                                                                <div className="text-[11px] text-slate-500">
                                                                    {u.phone}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                                <span
                                                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                                                        isUserAdmin
                                                                            ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                                                            : 'bg-slate-800 text-slate-300 border-slate-700'
                                                                    }`}
                                                                >
                                                                    {isUserAdmin ? 'Owner / Admin' : 'Staff'}
                                                                </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-xs font-bold">
                                                            {u.is_approved === false ? (
                                                                <span className="text-amber-400">
                                                                        Pending Approval
                                                                    </span>
                                                            ) : (
                                                                <span className="text-emerald-400">
                                                                        Approved
                                                                    </span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-xs text-slate-400">
                                                            {formatManilaDateTime(u.dateadded)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 4: ALLOWED PAGES & MODULES */}
                    {activeTab === 'modules' && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h4 className="text-xs font-black uppercase tracking-wider text-lime-400">
                                        Enabled Workspace Modules ({allowedSet.size} of{' '}
                                        {ALL_STORE_PAGE_PATHS.length})
                                    </h4>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Unchecked modules are hidden from the store&apos;s sidebar, mobile tab bar, and direct URLs.
                                    </p>
                                </div>

                                {!isOwnerRoot && (
                                    <button
                                        type="button"
                                        onClick={() => onEditPages(store)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-xs font-black text-slate-950 cursor-pointer transition-colors"
                                    >
                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                        <span>Customize Allowed Pages</span>
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {GROUPED_STORE_PAGES.map(({ group, pages }) => (
                                    <div
                                        key={group}
                                        className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2.5"
                                    >
                                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                                            {group}
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {pages.map((p) => {
                                                const enabled = allowedSet.has(p.path.toLowerCase());
                                                return (
                                                    <span
                                                        key={p.path}
                                                        title={p.path}
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${
                                                            enabled
                                                                ? 'bg-lime-500/12 text-lime-300 border-lime-500/30'
                                                                : 'bg-slate-900/60 text-slate-500 border-slate-800 line-through'
                                                        }`}
                                                    >
                                                        {enabled ? (
                                                            <Check className="w-3 h-3 text-lime-400" />
                                                        ) : (
                                                            <Lock className="w-3 h-3 text-slate-600" />
                                                        )}
                                                        <span>{p.label}</span>
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. Pinned Bottom Action Footer */}
                <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <span className="text-xs text-slate-400">
                        Last settings update:{' '}
                        <strong className="text-slate-200">
                            {formatManilaDateTime(settings.updated_at || store.created_at)}
                        </strong>
                    </span>

                    <div className="flex items-center gap-2 ml-auto">
                        {!isOwnerRoot && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => onEditPages(store)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 cursor-pointer transition-colors"
                                >
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                    <span>Edit Pages</span>
                                </button>

                                <button
                                    type="button"
                                    disabled={isTogglingStatus}
                                    onClick={() =>
                                        onToggleStatus({
                                            id: store.id,
                                            is_active: !store.is_active,
                                        })
                                    }
                                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                                        store.is_active
                                            ? 'border-rose-900/60 bg-rose-950/40 hover:bg-rose-950/70 text-rose-300'
                                            : 'border-lime-500/30 bg-lime-500/15 hover:bg-lime-500/25 text-lime-400'
                                    }`}
                                >
                                    {store.is_active ? 'Suspend Store' : 'Activate Store'}
                                </button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700 cursor-pointer transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}

export default function SystemOwnerAddStorePage() {
    const router = useRouter();
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const addToast = useStore((s) => s.addToast);

    const fileInputRef = useRef(null);
    const [authorized, setAuthorized] = useState(false);
    const [headerLogoError, setHeaderLogoError] = useState(false);
    const [previewError, setPreviewError] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');

    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [copiedPassword, setCopiedPassword] = useState(false);
    const [copiedStoreSlug, setCopiedStoreSlug] = useState(null);

    const [storeSearch, setStoreSearch] = useState('');
    const [storeStatusFilter, setStoreStatusFilter] = useState('all');

    const [selectedStoreId, setSelectedStoreId] = useState(null);
    const [editingStore, setEditingStore] = useState(null);
    const [editingAllowedPages, setEditingAllowedPages] = useState([]);

    useEffect(() => {
        if (!user) {
            router.replace('/');
            return;
        }
        if (!isSystemOwner(user)) {
            router.replace('/pos');
            return;
        }
        setAuthorized(true);
    }, [user, router]);

    // Lock body scroll when Edit Pages modal is open
    useEffect(() => {
        if (!editingStore || typeof document === 'undefined') return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [editingStore]);

    const { data: stores = [], isLoading } = useStores();
    const createStore = useCreateStore();
    const toggleStatus = useToggleStoreStatus();
    const updateAllowedPages = useUpdateStoreAllowedPages();

    const [schedule, setSchedule] = useState(() => createDefaultSchedule());
    const [form, setForm] = useState(INITIAL_FORM);

    useEffect(() => {
        setPreviewError(false);
    }, [form.logoUrl]);

    const selectedStore = useMemo(
        () => stores.find((s) => Number(s.id) === Number(selectedStoreId)) || null,
        [stores, selectedStoreId]
    );

    const storeMetrics = useMemo(() => {
        const total = stores.length;
        const active = stores.filter((s) => s.is_active).length;
        const inactive = Math.max(0, total - active);
        return { total, active, inactive };
    }, [stores]);

    const filteredStores = useMemo(() => {
        const q = storeSearch.trim().toLowerCase();
        return stores.filter((s) => {
            const matchesStatus =
                storeStatusFilter === 'all'
                    ? true
                    : storeStatusFilter === 'active'
                        ? Boolean(s.is_active)
                        : !s.is_active;
            const matchesQuery =
                !q ||
                String(s.name || '').toLowerCase().includes(q) ||
                String(s.slug || '').toLowerCase().includes(q) ||
                String(s.owner?.name || '').toLowerCase().includes(q) ||
                String(s.owner?.email || '').toLowerCase().includes(q) ||
                String(s.id || '').includes(q);
            return matchesStatus && matchesQuery;
        });
    }, [stores, storeSearch, storeStatusFilter]);

    const updateSchedule = (updater) => {
        setSchedule((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            const formatted = formatScheduleToText(next);
            setForm((f) => ({ ...f, businessHours: formatted }));
            return next;
        });
    };

    const handleDayFieldChange = (dayKey, patch) => {
        updateSchedule((prev) => ({
            ...prev,
            [dayKey]: {
                ...prev[dayKey],
                ...patch,
            },
        }));
    };

    const handleCopyDayToAll = (sourceKey) => {
        updateSchedule((prev) => {
            const source = prev[sourceKey];
            const updated = { ...prev };
            for (const d of DAYS_OF_WEEK) {
                updated[d.key] = { ...source };
            }
            return updated;
        });
    };

    const handleApplyMonToSat = () => {
        updateSchedule((prev) => {
            const base = prev.mon || {
                isOpen: true,
                is24Hours: false,
                openTime: '08:00 AM',
                closeTime: '06:00 PM',
            };
            const updated = { ...prev };
            ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].forEach((k) => {
                updated[k] = { ...base, isOpen: true };
            });
            updated.sun = { ...updated.sun, isOpen: false, is24Hours: false };
            return updated;
        });
    };

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        setForm((prev) => ({
            ...prev,
            storeName,
            slug: slugManuallyEdited ? prev.slug : sanitizeSlug(storeName),
        }));
    };

    const handleSlugChange = (e) => {
        const rawVal = e.target.value;
        setSlugManuallyEdited(Boolean(rawVal.trim()));
        setForm((prev) => ({ ...prev, slug: sanitizeSlug(rawVal) }));
    };

    const handleGeneratePassword = () => {
        const pwd = generateStrongPassword(12);
        setForm((prev) => ({ ...prev, adminPassword: pwd }));
        setShowPassword(true);
    };

    const handleCopyPassword = () => {
        if (!form.adminPassword) return;
        navigator.clipboard.writeText(form.adminPassword);
        setCopiedPassword(true);
        setTimeout(() => setCopiedPassword(false), 2000);
    };

    const handleCopyStoreUrl = (slug) => {
        if (!slug || typeof window === 'undefined') return;
        const url = `${window.location.origin}/?store=${encodeURIComponent(slug)}`;
        navigator.clipboard.writeText(url);
        setCopiedStoreSlug(slug);
        addToast?.({
            title: 'Store URL Copied',
            description: url,
            variant: 'success',
        });
        setTimeout(() => setCopiedStoreSlug(null), 2000);
    };

    const handleResetForm = () => {
        const resetSchedule = createDefaultSchedule();
        setSchedule(resetSchedule);
        setForm({
            ...INITIAL_FORM,
            businessHours: formatScheduleToText(resetSchedule),
            allowedPages: [...ALL_STORE_PAGE_PATHS],
        });
        setSlugManuallyEdited(false);
        setUploadStatus('');
        setShowPassword(false);
    };

    const handleLogoFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadStatus('');
        try {
            const resizedDataUrl = await resizeImageToSquareLogo(file, 512);
            setForm((prev) => ({ ...prev, logoUrl: resizedDataUrl }));
            setPreviewError(false);
            setUploadStatus(`Auto-sized "${file.name}" to 512×512 PNG`);
        } catch (err) {
            setUploadStatus(err.message || 'Could not process image.');
        } finally {
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...form,
                slug: sanitizeSlug(form.slug || form.storeName),
                businessHours: formatScheduleToText(schedule),
                allowedPages: form.allowedPages,
            };
            await createStore.mutateAsync(payload);
            handleResetForm();
        } catch {
            // Toast already handled by useCreateStore
        }
    };

    const openEditPermissionsModal = (storeRow) => {
        setSelectedStoreId(null);
        setEditingStore(storeRow);
        const initialPages = Array.isArray(storeRow.allowed_pages)
            ? storeRow.allowed_pages
            : ALL_STORE_PAGE_PATHS;
        setEditingAllowedPages(initialPages);
    };

    const handleSaveStorePermissions = async () => {
        if (!editingStore) return;
        try {
            await updateAllowedPages.mutateAsync({
                id: editingStore.id,
                storeName: editingStore.name,
                allowedPages: editingAllowedPages,
            });
            setEditingStore(null);
        } catch {
            // Toast handled in mutation
        }
    };

    const handleOwnerLogout = async () => {
        try {
            if (logout) await logout();
        } finally {
            router.replace('/');
        }
    };

    if (!authorized) {
        return null;
    }

    const activePreviewSrc = form.logoUrl?.trim() || '/logo-square.png';
    const safeBrandColor = /^#[0-9A-Fa-f]{6}$/.test(form.brandColor) ? form.brandColor : '#6abf45';
    const previewStoreName = form.storeName.trim() || 'Your New Store';
    const previewHeroTitle = form.heroTitle.trim() || `${previewStoreName} Management System`;
    const previewTagline = form.heroTagline.trim() || 'Always Fresh, Cold & Pure';
    const previewAbout =
        form.aboutContent.trim() ||
        'Commercial purified drinking water, container sanitization, and reliable doorstep delivery.';

    const inputClass =
        'w-full h-10 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all';

    return (
        <div className="owner-console-page min-h-screen bg-slate-950 text-slate-100">
            <style jsx global>{`
                body:has(.owner-console-page),
                .app:has(.owner-console-page) {
                    background-color: #020617 !important;
                }
                .app:has(.owner-console-page) > footer {
                    background-color: rgba(15, 23, 42, 0.92) !important;
                    border-color: rgba(30, 41, 59, 0.9) !important;
                    color: #94a3b8 !important;
                }
                .app:has(.owner-console-page) > footer span {
                    color: inherit;
                }
                .owner-modal-scroll {
                    scrollbar-width: thin;
                    scrollbar-color: #334155 #0f172a;
                }
                .owner-modal-scroll::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                .owner-modal-scroll::-webkit-scrollbar-track {
                    background: #0f172a;
                }
                .owner-modal-scroll::-webkit-scrollbar-thumb {
                    background: #334155;
                    border-radius: 9999px;
                }
                .owner-modal-scroll::-webkit-scrollbar-thumb:hover {
                    background: #475569;
                }
            `}</style>

            {/* Sticky Console Top Navigation */}
            <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        {headerLogoError ? (
                            <div className="w-10 h-10 rounded-xl bg-lime-500 text-slate-950 font-black flex items-center justify-center text-base shrink-0">
                                G
                            </div>
                        ) : (
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                onError={() => setHeaderLogoError(true)}
                                className="w-10 h-10 rounded-xl object-contain bg-slate-900 border border-slate-800 p-1.5 shrink-0"
                            />
                        )}

                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                                    Good<span className="text-lime-400">Ledger</span> Owner Console
                                </h1>
                                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime-500/15 text-lime-400 border border-lime-500/30">
                                    <ShieldCheck className="w-3 h-3" /> System Owner
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                                Signed in as{' '}
                                <span className="text-slate-200 font-semibold">
                                    {user?.name || user?.email}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Workspace</span>
                        </Link>

                        <button
                            type="button"
                            onClick={handleOwnerLogout}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-rose-950/70 text-slate-200 hover:text-rose-300 border border-slate-800 hover:border-rose-900/60 transition-colors cursor-pointer"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 pb-16">
                {/* Tenant KPI Strip */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Total Tenants
                            </span>
                            <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
                                {storeMetrics.total}
                            </span>
                        </div>
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center shrink-0">
                            <Store className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                    </div>

                    <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Active Stores
                            </span>
                            <span className="text-xl sm:text-2xl font-black text-lime-400 mt-0.5 block">
                                {storeMetrics.active}
                            </span>
                        </div>
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-lime-500/15 text-lime-400 border border-lime-500/20 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                    </div>

                    <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Suspended
                            </span>
                            <span className="text-xl sm:text-2xl font-black text-slate-300 mt-0.5 block">
                                {storeMetrics.inactive}
                            </span>
                        </div>
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                            <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                    </div>
                </div>

                {/* Main 2-Column Provisioning Grid */}
                <form
                    onSubmit={handleSubmit}
                    autoComplete="off"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                    {/* LEFT COLUMN */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* STEP 1: Store & Owner Credentials */}
                        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
                            <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-4">
                                <div className="flex items-center gap-3">
                                    <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                                        1
                                    </span>
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-white">
                                            Store Identity &amp; Owner Credentials
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Creates the isolated store workspace and its primary administrator login.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Store / Business Name <span className="text-rose-400">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        autoComplete="off"
                                        placeholder="e.g. Antipolo Pure Water"
                                        value={form.storeName}
                                        onChange={handleNameChange}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-bold text-slate-300">
                                            Store Slug <span className="text-rose-400">*</span>
                                        </label>
                                        {slugManuallyEdited && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSlugManuallyEdited(false);
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        slug: sanitizeSlug(prev.storeName),
                                                    }));
                                                }}
                                                className="text-[10px] font-bold text-lime-400 hover:underline cursor-pointer"
                                            >
                                                Auto-sync from name
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center h-10 rounded-xl bg-slate-950/80 border border-slate-800 focus-within:border-lime-400 focus-within:ring-2 focus-within:ring-lime-400/15 overflow-hidden transition-all">
                                        <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500 select-none shrink-0">
                                            /?store=
                                        </span>
                                        <input
                                            type="text"
                                            required
                                            autoComplete="off"
                                            placeholder="antipolo-pure-water"
                                            value={form.slug}
                                            onChange={handleSlugChange}
                                            className="w-full h-full pr-3 bg-transparent text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Store Owner Full Name <span className="text-rose-400">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        autoComplete="off"
                                        placeholder="e.g. Carlo Mendoza"
                                        value={form.adminName}
                                        onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Contact Number
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="e.g. 0917 555 0199"
                                        value={form.phone}
                                        onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Owner Login Email <span className="text-rose-400">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        autoComplete="new-email"
                                        placeholder="newowner@store.com"
                                        value={form.adminEmail}
                                        onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-bold text-slate-300">
                                            Initial Password <span className="text-rose-400">*</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleGeneratePassword}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-400 hover:text-lime-300 cursor-pointer"
                                        >
                                            <KeyRound className="w-3 h-3" />
                                            <span>Generate Strong</span>
                                        </button>
                                    </div>
                                    <div className="relative flex items-center">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            autoComplete="new-password"
                                            placeholder="Set initial password"
                                            value={form.adminPassword}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, adminPassword: e.target.value }))
                                            }
                                            className={`${inputClass} pr-16 font-mono`}
                                        />
                                        <div className="absolute right-2 flex items-center gap-0.5">
                                            {form.adminPassword && (
                                                <button
                                                    type="button"
                                                    onClick={handleCopyPassword}
                                                    title="Copy password"
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                                >
                                                    {copiedPassword ? (
                                                        <Check className="w-3.5 h-3.5 text-lime-400" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((s) => !s)}
                                                title={showPassword ? 'Hide password' : 'Show password'}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Eye className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* STEP 2: Storefront Branding & Public Details */}
                        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
                            <div className="flex items-center gap-3 border-b border-slate-800/90 pb-4">
                                <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                                    2
                                </span>
                                <div>
                                    <h2 className="text-sm sm:text-base font-bold text-white">
                                        Storefront Branding &amp; Landing Details
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Customize the store logo, accent palette, hero copy, and station address.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                <div className="md:col-span-7 space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-300">
                                        Store Logo (Auto-Crops to 512×512 or Paste URL)
                                    </label>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                                            {previewError ? (
                                                <span className="text-sm font-black text-lime-400">
                                                    {(form.storeName?.[0] || 'G').toUpperCase()}
                                                </span>
                                            ) : (
                                                <img
                                                    src={activePreviewSrc}
                                                    alt="Logo Preview"
                                                    onError={() => setPreviewError(true)}
                                                    className="w-8 h-8 object-contain block"
                                                />
                                            )}
                                        </div>

                                        <input
                                            type="text"
                                            autoComplete="off"
                                            placeholder="Paste logo URL or upload..."
                                            value={
                                                form.logoUrl.startsWith('data:image/')
                                                    ? 'Uploaded square logo (512×512 PNG)'
                                                    : form.logoUrl
                                            }
                                            readOnly={form.logoUrl.startsWith('data:image/')}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                                            }
                                            className={`${inputClass} flex-1 min-w-0`}
                                        />

                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoFileChange}
                                            className="hidden"
                                        />

                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                                        >
                                            <Upload className="w-3.5 h-3.5" />
                                            <span>Upload</span>
                                        </button>

                                        {form.logoUrl && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm((prev) => ({ ...prev, logoUrl: '' }));
                                                    setUploadStatus('');
                                                }}
                                                title="Reset Logo"
                                                className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {uploadStatus && (
                                        <p className="text-[11px] font-medium text-lime-400">{uploadStatus}</p>
                                    )}
                                </div>

                                <div className="md:col-span-5 space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-300">
                                        Owner Accent Color
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={safeBrandColor}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                                            }
                                            className="h-10 w-11 rounded-xl bg-slate-950 border border-slate-800 p-1 cursor-pointer shrink-0"
                                        />
                                        <input
                                            type="text"
                                            value={form.brandColor}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                                            }
                                            className={`${inputClass} font-mono`}
                                        />
                                    </div>
                                    <div className="flex items-center gap-1.5 pt-1">
                                        {ACCENT_PRESETS.map((preset) => (
                                            <button
                                                key={preset.hex}
                                                type="button"
                                                title={preset.label}
                                                onClick={() =>
                                                    setForm((prev) => ({ ...prev, brandColor: preset.hex }))
                                                }
                                                style={{ backgroundColor: preset.hex }}
                                                className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                                                    form.brandColor.toLowerCase() === preset.hex.toLowerCase()
                                                        ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                                                        : 'opacity-75 hover:opacity-100'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Hero Tagline
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="e.g. Always Fresh, Cold & Pure"
                                        value={form.heroTagline}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, heroTagline: e.target.value }))
                                        }
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Hero Title
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="Defaults to Store Name Management System"
                                        value={form.heroTitle}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, heroTitle: e.target.value }))
                                        }
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Physical Address
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="e.g. Antipolo City, Rizal"
                                        value={form.physicalAddress}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, physicalAddress: e.target.value }))
                                        }
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Facebook Page URL
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="https://facebook.com/..."
                                        value={form.facebookLink}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, facebookLink: e.target.value }))
                                        }
                                        className={inputClass}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Hero Subtitle / About Summary
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder="Short description shown on the store's landing and about page..."
                                        value={form.aboutContent}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                aboutContent: e.target.value,
                                                heroSubtitle: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* STEP 3: Operating Hours */}
                        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                                <div className="flex items-center gap-3">
                                    <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                                        3
                                    </span>
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-white">
                                            Operating Hours
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Displayed on the store&apos;s public landing page and contact card.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={handleApplyMonToSat}
                                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                                    >
                                        Mon–Sat Standard
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleCopyDayToAll('mon')}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 transition-colors cursor-pointer"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copy Mon to All</span>
                                    </button>
                                </div>
                            </div>

                            <div className="divide-y divide-slate-800/70">
                                {DAYS_OF_WEEK.map((day) => {
                                    const cfg = schedule[day.key];
                                    return (
                                        <div
                                            key={day.key}
                                            className="py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs"
                                        >
                                            <div className="w-28 font-bold text-slate-200 shrink-0">
                                                {day.label}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDayFieldChange(day.key, {
                                                        isOpen: !cfg.isOpen,
                                                        ...(cfg.isOpen ? { is24Hours: false } : {}),
                                                    })
                                                }
                                                className={`w-20 py-1 rounded-lg font-bold text-[11px] border transition-colors shrink-0 cursor-pointer text-center ${
                                                    cfg.isOpen
                                                        ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                                        : 'bg-slate-800/90 text-slate-400 border-slate-700'
                                                }`}
                                            >
                                                {cfg.isOpen ? 'Open' : 'Closed'}
                                            </button>

                                            <div className="flex items-center gap-2 flex-wrap flex-1">
                                                {!cfg.isOpen ? (
                                                    <span className="text-slate-500 italic">Closed all day</span>
                                                ) : cfg.is24Hours ? (
                                                    <span className="text-lime-400 font-semibold">Open 24 hours</span>
                                                ) : (
                                                    <>
                                                        <select
                                                            aria-label={`${day.label} opening time`}
                                                            value={cfg.openTime}
                                                            onChange={(e) =>
                                                                handleDayFieldChange(day.key, {
                                                                    openTime: e.target.value,
                                                                })
                                                            }
                                                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
                                                        >
                                                            {TIME_OPTIONS.map((t) => (
                                                                <option key={`open-${day.key}-${t}`} value={t}>
                                                                    {t}
                                                                </option>
                                                            ))}
                                                        </select>

                                                        <span className="text-slate-500">to</span>

                                                        <select
                                                            aria-label={`${day.label} closing time`}
                                                            value={cfg.closeTime}
                                                            onChange={(e) =>
                                                                handleDayFieldChange(day.key, {
                                                                    closeTime: e.target.value,
                                                                })
                                                            }
                                                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
                                                        >
                                                            {TIME_OPTIONS.map((t) => (
                                                                <option key={`close-${day.key}-${t}`} value={t}>
                                                                    {t}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}
                                            </div>

                                            {cfg.isOpen && (
                                                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 shrink-0 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(cfg.is24Hours)}
                                                        onChange={(e) =>
                                                            handleDayFieldChange(day.key, {
                                                                is24Hours: e.target.checked,
                                                            })
                                                        }
                                                        className="rounded border-slate-600 bg-slate-950 text-lime-500 focus:ring-lime-400"
                                                    />
                                                    <span>24 hrs</span>
                                                </label>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 text-[11px] text-slate-400 flex items-start gap-2">
                                <Clock className="w-3.5 h-3.5 text-lime-400 shrink-0 mt-0.5" />
                                <div>
                                    <span className="font-bold text-slate-300">Formatted schedule: </span>
                                    <span className="font-mono text-slate-200">{form.businessHours}</span>
                                </div>
                            </div>
                        </section>

                        {/* STEP 4: Allowed Workspace Pages & Modules */}
                        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                                <div className="flex items-center gap-3">
                                    <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                                        4
                                    </span>
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                                            <span>Allowed Pages &amp; Module Access</span>
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Choose which GoodLedger pages this store owner and their staff can see and open.
                                        </p>
                                    </div>
                                </div>

                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-500/15 border border-lime-500/30 text-lime-400 text-xs font-extrabold">
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                    <span>
                                        {form.allowedPages.length} / {ALL_STORE_PAGE_PATHS.length} pages enabled
                                    </span>
                                </span>
                            </div>

                            <AllowedPagesSelector
                                selectedPaths={form.allowedPages}
                                onChange={(nextPaths) =>
                                    setForm((prev) => ({ ...prev, allowedPages: nextPaths }))
                                }
                            />
                        </section>
                    </div>

                    {/* RIGHT COLUMN: Sticky Live Storefront Preview & Submit Card */}
                    <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
                            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                                    <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                                    <span>Live Storefront Preview</span>
                                </div>
                                <span className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                                    {form.slug ? `/?store=${form.slug}` : '/?store=slug'}
                                </span>
                            </div>

                            <div className="p-5 space-y-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-12 h-12 rounded-2xl bg-slate-900 border flex items-center justify-center overflow-hidden shrink-0 shadow-md"
                                        style={{ borderColor: `${safeBrandColor}55` }}
                                    >
                                        {previewError ? (
                                            <span
                                                className="text-base font-black"
                                                style={{ color: safeBrandColor }}
                                            >
                                                {(previewStoreName[0] || 'G').toUpperCase()}
                                            </span>
                                        ) : (
                                            <img
                                                src={activePreviewSrc}
                                                alt="Store Logo"
                                                onError={() => setPreviewError(true)}
                                                className="w-9 h-9 object-contain"
                                            />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <span
                                            className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1"
                                            style={{
                                                backgroundColor: `${safeBrandColor}22`,
                                                color: safeBrandColor,
                                            }}
                                        >
                                            {previewTagline}
                                        </span>
                                        <h3 className="text-sm font-black text-white truncate">
                                            {previewStoreName}
                                        </h3>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-1">
                                    <h4 className="text-base font-black text-white leading-snug">
                                        {previewHeroTitle}
                                    </h4>
                                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                                        {previewAbout}
                                    </p>
                                </div>

                                <div className="pt-2 space-y-1.5 text-[11px] text-slate-400 border-t border-slate-800/80">
                                    {form.physicalAddress && (
                                        <div className="flex items-center gap-1.5 truncate">
                                            <MapPin
                                                className="w-3.5 h-3.5 shrink-0"
                                                style={{ color: safeBrandColor }}
                                            />
                                            <span className="truncate">{form.physicalAddress}</span>
                                        </div>
                                    )}
                                    <div className="flex items-start gap-1.5">
                                        <Clock
                                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                            style={{ color: safeBrandColor }}
                                        />
                                        <span className="line-clamp-2">{form.businessHours}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <LayoutGrid
                                            className="w-3.5 h-3.5 shrink-0"
                                            style={{ color: safeBrandColor }}
                                        />
                                        <span>
                                            {form.allowedPages.length} of {ALL_STORE_PAGE_PATHS.length} workspace modules enabled
                                        </span>
                                    </div>
                                </div>

                                <div className="pt-1">
                                    <div
                                        className="w-full py-2 rounded-xl text-center text-xs font-black text-slate-950 shadow-md select-none"
                                        style={{ backgroundColor: safeBrandColor }}
                                    >
                                        Order Water Delivery
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-2.5">
                                <button
                                    type="submit"
                                    disabled={createStore.isPending}
                                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-lime-500/10 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    <Building2 className="w-4 h-4" />
                                    <span>
                                        {createStore.isPending
                                            ? 'Provisioning Store...'
                                            : 'Create Store & Owner'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleResetForm}
                                    disabled={createStore.isPending}
                                    className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700/80 transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset Form</span>
                                </button>
                            </div>
                        </div>
                    </aside>
                </form>

                {/* Registered Stores Directory */}
                <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
                    <div className="p-4 sm:px-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-white">
                                Registered Stores Directory ({filteredStores.length})
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Click any store row to inspect its full details, credentials, staff, and enabled modules.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="relative flex-1 sm:w-56">
                                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={storeSearch}
                                    onChange={(e) => setStoreSearch(e.target.value)}
                                    placeholder="Search store, owner, or slug..."
                                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'active', label: 'Active' },
                                    { id: 'inactive', label: 'Inactive' },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setStoreStatusFilter(tab.id)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                            storeStatusFilter === tab.id
                                                ? 'bg-slate-800 text-white'
                                                : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="p-8 text-center text-sm text-slate-400">Loading stores...</div>
                    ) : filteredStores.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-400">
                            No stores match your current search or status filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                <tr>
                                    <th className="px-5 py-3">ID</th>
                                    <th className="px-5 py-3">Store &amp; Owner</th>
                                    <th className="px-5 py-3">Storefront Slug</th>
                                    <th className="px-5 py-3">Allowed Pages</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                {filteredStores.map((s) => {
                                    const isOwnerRoot = Number(s.id) === 1;
                                    const pageCount = Array.isArray(s.allowed_pages)
                                        ? s.allowed_pages.length
                                        : ALL_STORE_PAGE_PATHS.length;

                                    return (
                                        <tr
                                            key={s.id}
                                            onClick={() => setSelectedStoreId(s.id)}
                                            title="Click to inspect full store details"
                                            className="group hover:bg-slate-800/50 transition-colors cursor-pointer"
                                        >
                                            <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                                                #{s.id}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-black text-lime-400 shrink-0 overflow-hidden"
                                                        style={
                                                            s.brand_color
                                                                ? { borderColor: `${s.brand_color}55` }
                                                                : undefined
                                                        }
                                                    >
                                                        {s.logo_url ? (
                                                            <img
                                                                src={s.logo_url}
                                                                alt={s.name}
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {
                                                                    e.currentTarget.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            (s.name?.[0] || 'S').toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-white group-hover:text-lime-400 transition-colors truncate">
                                                            {s.name}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 truncate">
                                                            {s.owner?.name || 'No owner'}{' '}
                                                            {s.owner?.email ? `• ${s.owner.email}` : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                {s.slug ? (
                                                    <div className="inline-flex items-center gap-1.5">
                                                            <span className="font-mono text-xs text-slate-300 bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                                                                {s.slug}
                                                            </span>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCopyStoreUrl(s.slug);
                                                            }}
                                                            title="Copy storefront link"
                                                            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                                        >
                                                            {copiedStoreSlug === s.slug ? (
                                                                <Check className="w-3.5 h-3.5 text-lime-400" />
                                                            ) : (
                                                                <Globe className="w-3.5 h-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-500">—</span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                {isOwnerRoot ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-lime-300 bg-lime-500/10 border border-lime-500/20 px-2.5 py-0.5 rounded-full">
                                                            All Modules (Root)
                                                        </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg">
                                                            <LayoutGrid className="w-3.5 h-3.5 text-lime-400" />
                                                            <span>
                                                                {pageCount} / {ALL_STORE_PAGE_PATHS.length} pages
                                                            </span>
                                                        </span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                {s.is_active ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-lime-400 bg-lime-500/15 border border-lime-500/25 px-2.5 py-0.5 rounded-full">
                                                            <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                        </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2.5 py-0.5 rounded-full">
                                                            <XCircle className="w-3.5 h-3.5" /> Inactive
                                                        </span>
                                                )}
                                            </td>
                                            <td
                                                className="px-5 py-3.5 text-right"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="inline-flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedStoreId(s.id)}
                                                        className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                                                        title="View full store details"
                                                    >
                                                        <Eye className="w-3.5 h-3.5 text-lime-400" />
                                                        <span className="hidden xl:inline">Details</span>
                                                    </button>

                                                    {isOwnerRoot ? (
                                                        <span className="text-xs text-slate-500 font-semibold pl-1">
                                                                System Owner Store
                                                            </span>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditPermissionsModal(s)}
                                                                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-lime-400 transition-colors cursor-pointer"
                                                            >
                                                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                                                <span>Edit Pages</span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={toggleStatus.isPending}
                                                                onClick={() =>
                                                                    toggleStatus.mutate({
                                                                        id: s.id,
                                                                        is_active: !s.is_active,
                                                                    })
                                                                }
                                                                className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                                                    s.is_active
                                                                        ? 'border-slate-700 bg-slate-800/80 hover:bg-rose-950/60 hover:border-rose-800/60 text-slate-200 hover:text-rose-300'
                                                                        : 'border-lime-500/30 bg-lime-500/15 hover:bg-lime-500/25 text-lime-400'
                                                                }`}
                                                            >
                                                                {s.is_active ? 'Suspend' : 'Activate'}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            {/* MODAL 1: Full Store Details Inspection (Portal) */}
            {selectedStore && (
                <StoreFullDetailsModal
                    store={selectedStore}
                    onClose={() => setSelectedStoreId(null)}
                    onEditPages={(s) => openEditPermissionsModal(s)}
                    onToggleStatus={(vars) => toggleStatus.mutate(vars)}
                    isTogglingStatus={toggleStatus.isPending}
                    onCopyStoreUrl={handleCopyStoreUrl}
                />
            )}

            {/* MODAL 2: Edit Allowed Pages for Existing Store (Portal) */}
            {editingStore &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[210] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
                        onClick={() => setEditingStore(null)}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label={`Edit Page Access for ${editingStore.name}`}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-4xl h-[88dvh] max-h-[800px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
                        >
                            <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 bg-slate-950/90">
                                <div>
                                    <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                                        <SlidersHorizontal className="w-4 h-4 text-lime-400" />
                                        <span>Page Access — {editingStore.name}</span>
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Toggle which workspace pages are visible and accessible for Store #{editingStore.id}.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setEditingStore(null)}
                                    className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="owner-modal-scroll p-5 sm:p-6 overflow-y-auto flex-1 min-h-0 bg-slate-900">
                                <AllowedPagesSelector
                                    selectedPaths={editingAllowedPages}
                                    onChange={setEditingAllowedPages}
                                />
                            </div>

                            <div className="px-5 sm:px-6 py-4 border-t border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3 shrink-0">
                                <span className="text-xs font-bold text-slate-300">
                                    {editingAllowedPages.length} of {ALL_STORE_PAGE_PATHS.length} pages selected
                                </span>
                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setEditingStore(null)}
                                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        disabled={updateAllowedPages.isPending}
                                        onClick={handleSaveStorePermissions}
                                        className="px-5 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                                    >
                                        {updateAllowedPages.isPending ? 'Saving...' : 'Save Page Access'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}