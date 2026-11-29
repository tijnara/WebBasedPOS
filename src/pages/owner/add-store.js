// src/pages/owner/add-store.js
import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/router';
import {
    Building2,
    UserPlus,
    CheckCircle2,
    XCircle,
    LogOut,
    ShieldCheck,
    Palette,
    Upload,
    RotateCcw,
    Clock,
    Copy
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useStores, useCreateStore, useToggleStoreStatus } from '../../hooks/useStores';

export function isSystemOwner(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin);
    return Number(u.store_id) === 1 && isAdminFlag;
}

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
            const dayRange =
                g.count === 1 ? g.startShort : `${g.startShort} - ${g.endShort}`;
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

export default function SystemOwnerAddStorePage() {
    const router = useRouter();
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);

    const fileInputRef = useRef(null);
    const [authorized, setAuthorized] = useState(false);
    const [headerLogoError, setHeaderLogoError] = useState(false);
    const [previewError, setPreviewError] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');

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

    const { data: stores = [], isLoading } = useStores();
    const createStore = useCreateStore();
    const toggleStatus = useToggleStoreStatus();

    const [schedule, setSchedule] = useState(() => createDefaultSchedule());
    const [form, setForm] = useState(INITIAL_FORM);

    useEffect(() => {
        setPreviewError(false);
    }, [form.logoUrl]);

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
            return updated;
        });
    };

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        const autoSlug = storeName
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        setForm((prev) => ({ ...prev, storeName, slug: autoSlug }));
    };

    const handleLogoFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadStatus('');
        try {
            const resizedDataUrl = await resizeImageToSquareLogo(file, 512);
            setForm((prev) => ({ ...prev, logoUrl: resizedDataUrl }));
            setPreviewError(false);
            setUploadStatus(`Auto-sized "${file.name}" to 512×512 logo`);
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
                businessHours: formatScheduleToText(schedule),
            };
            await createStore.mutateAsync(payload);
            const resetSchedule = createDefaultSchedule();
            setSchedule(resetSchedule);
            setForm({
                ...INITIAL_FORM,
                businessHours: formatScheduleToText(resetSchedule),
            });
            setUploadStatus('');
        } catch {
            // Toast already handled by useCreateStore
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

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Clean Top Bar for System Owner Only */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        {headerLogoError ? (
                            <div className="w-10 h-10 rounded-xl bg-lime-500 text-slate-950 font-black flex items-center justify-center text-base shrink-0">
                                G
                            </div>
                        ) : (
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                onError={() => setHeaderLogoError(true)}
                                className="w-10 h-10 rounded-xl object-contain bg-slate-800 p-1 shrink-0"
                            />
                        )}
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight">
                                    Good<span className="text-lime-400">Ledger</span> Owner Console
                                </h1>
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-lime-500/15 text-lime-400 border border-lime-500/30">
                                    <ShieldCheck className="w-3 h-3" /> System Owner Only
                                </span>
                            </div>
                            <p className="text-xs text-slate-400">
                                Signed in as <span className="text-slate-200 font-semibold">{user?.name || user?.email}</span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleOwnerLogout}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-rose-950/60 text-slate-200 hover:text-rose-300 border border-slate-700 transition-colors cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>

                {/* Add New Store Owner & Frontend Branding Form */}
                <form
                    onSubmit={handleSubmit}
                    autoComplete="off"
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 shadow-xl"
                >
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                        <UserPlus className="w-5 h-5 text-lime-400" />
                        <h2 className="text-base font-bold text-white">Add New Store, Owner &amp; Frontend Branding</h2>
                    </div>

                    {/* Store & Owner Credentials */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Store / Business Name *
                            </label>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                placeholder="e.g. Antipolo Pure Water"
                                value={form.storeName}
                                onChange={handleNameChange}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Store Slug *
                            </label>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                placeholder="e.g. antipolo-pure-water"
                                value={form.slug}
                                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:border-lime-400"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Store Owner Name *
                            </label>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                placeholder="e.g. Carlo Mendoza"
                                value={form.adminName}
                                onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Store Owner Email (Login) *
                            </label>
                            <input
                                type="email"
                                required
                                autoComplete="new-email"
                                placeholder="newowner@store.com"
                                value={form.adminEmail}
                                onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Store Owner Password *
                            </label>
                            <input
                                type="password"
                                required
                                autoComplete="new-password"
                                placeholder="Set initial password"
                                value={form.adminPassword}
                                onChange={(e) => setForm((prev) => ({ ...prev, adminPassword: e.target.value }))}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                                Contact Number
                            </label>
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="e.g. 0917 555 0199"
                                value={form.phone}
                                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                            />
                        </div>
                    </div>

                    {/* Frontend Branding & Landing Page Settings */}
                    <div className="border-t border-slate-800 pt-4 space-y-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                            <Palette className="w-4 h-4 text-lime-400" />
                            <span>Frontend Branding &amp; Storefront Details</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="sm:col-span-2 lg:col-span-2">
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Store Logo (Upload &amp; Auto-Size or URL)
                                </label>
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                                        {previewError ? (
                                            <span className="text-sm font-black text-lime-400">
                                                {(form.storeName?.[0] || 'G').toUpperCase()}
                                            </span>
                                        ) : (
                                            <img
                                                src={activePreviewSrc}
                                                alt="Logo Preview"
                                                onError={() => setPreviewError(true)}
                                                className="w-9 h-9 object-contain block"
                                            />
                                        )}
                                    </div>

                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="Paste URL or upload an image to auto-size..."
                                        value={form.logoUrl.startsWith('data:image/') ? 'Uploaded logo (auto-sized 512×512)' : form.logoUrl}
                                        readOnly={form.logoUrl.startsWith('data:image/')}
                                        onChange={(e) => setForm((prev) => ({ ...prev, logoUrl: e.target.value }))}
                                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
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
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                                    >
                                        <Upload className="w-3.5 h-3.5" />
                                        Upload
                                    </button>

                                    {form.logoUrl && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm((prev) => ({ ...prev, logoUrl: '' }));
                                                setUploadStatus('');
                                            }}
                                            title="Reset Logo"
                                            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                                {uploadStatus && (
                                    <p className="mt-1 text-[11px] font-medium text-lime-400">
                                        {uploadStatus}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Owner Accent Color
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={form.brandColor}
                                        onChange={(e) => setForm((prev) => ({ ...prev, brandColor: e.target.value }))}
                                        className="h-10 w-12 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={form.brandColor}
                                        onChange={(e) => setForm((prev) => ({ ...prev, brandColor: e.target.value }))}
                                        className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Hero Tagline
                                </label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="e.g. Always Fresh, Cold & Pure"
                                    value={form.heroTagline}
                                    onChange={(e) => setForm((prev) => ({ ...prev, heroTagline: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Hero Title
                                </label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Defaults to Store Name Management System"
                                    value={form.heroTitle}
                                    onChange={(e) => setForm((prev) => ({ ...prev, heroTitle: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Physical Address
                                </label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="e.g. Antipolo City, Rizal"
                                    value={form.physicalAddress}
                                    onChange={(e) => setForm((prev) => ({ ...prev, physicalAddress: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Facebook Page URL
                                </label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="https://facebook.com/..."
                                    value={form.facebookLink}
                                    onChange={(e) => setForm((prev) => ({ ...prev, facebookLink: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            {/* Google Business Profile-Style Operating Hours */}
                            <div className="sm:col-span-2 lg:col-span-3 bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-lime-400" />
                                        <span className="text-xs font-bold text-slate-200">
                                            Operating Hours (Google Business Style)
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            onClick={handleApplyMonToSat}
                                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 border border-slate-700 cursor-pointer"
                                        >
                                            Mon–Sat Standard
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyDayToAll('mon')}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-lime-400 border border-slate-700 cursor-pointer"
                                        >
                                            <Copy className="w-3 h-3" />
                                            Copy Mon to All Days
                                        </button>
                                    </div>
                                </div>

                                <div className="divide-y divide-slate-800/80">
                                    {DAYS_OF_WEEK.map((day) => {
                                        const cfg = schedule[day.key];
                                        return (
                                            <div
                                                key={day.key}
                                                className="py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="w-24 font-bold text-slate-200 shrink-0">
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
                                                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border transition-colors shrink-0 cursor-pointer ${
                                                        cfg.isOpen
                                                            ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                                            : 'bg-slate-800 text-slate-400 border-slate-700'
                                                    }`}
                                                >
                                                    {cfg.isOpen ? 'Open' : 'Closed'}
                                                </button>

                                                <div className="flex items-center gap-2 flex-wrap flex-1">
                                                    {!cfg.isOpen ? (
                                                        <span className="text-slate-500 italic">Closed</span>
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
                                                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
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
                                                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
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
                                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 shrink-0 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(cfg.is24Hours)}
                                                            onChange={(e) =>
                                                                handleDayFieldChange(day.key, {
                                                                    is24Hours: e.target.checked,
                                                                })
                                                            }
                                                            className="rounded border-slate-600 bg-slate-800 text-lime-500 focus:ring-lime-400"
                                                        />
                                                        <span>24h</span>
                                                    </label>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                                    <span className="font-bold text-slate-300">Saved summary: </span>
                                    <span className="font-mono text-slate-200">{form.businessHours}</span>
                                </div>
                            </div>

                            <div className="sm:col-span-2 lg:col-span-3">
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Hero Subtitle / About Summary
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="Short description shown on the store's landing or about page..."
                                    value={form.aboutContent}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            aboutContent: e.target.value,
                                            heroSubtitle: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={createStore.isPending}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-slate-950 font-black text-sm transition-colors cursor-pointer"
                        >
                            <Building2 className="w-4 h-4" />
                            {createStore.isPending ? 'Creating Store Owner...' : 'Create Store & Owner'}
                        </button>
                    </div>
                </form>

                {/* Registered Stores List */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    <div className="px-5 py-4 border-b border-slate-800">
                        <h2 className="text-sm font-bold text-white">
                            Registered Stores ({stores.length})
                        </h2>
                    </div>

                    {isLoading ? (
                        <div className="p-6 text-sm text-slate-400">Loading stores...</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-800/70 text-xs uppercase text-slate-400">
                                <tr>
                                    <th className="px-5 py-3">ID</th>
                                    <th className="px-5 py-3">Store Name</th>
                                    <th className="px-5 py-3">Slug</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Control</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                {stores.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-800/40">
                                        <td className="px-5 py-3 font-mono text-xs text-slate-400">#{s.id}</td>
                                        <td className="px-5 py-3 font-bold text-white">{s.name}</td>
                                        <td className="px-5 py-3 font-mono text-xs text-slate-300">{s.slug || '—'}</td>
                                        <td className="px-5 py-3">
                                            {s.is_active ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-lime-400 bg-lime-500/15 px-2.5 py-0.5 rounded-full">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                    </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/15 px-2.5 py-0.5 rounded-full">
                                                        <XCircle className="w-3.5 h-3.5" /> Inactive
                                                    </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            {Number(s.id) === 1 ? (
                                                <span className="text-xs text-slate-500 font-semibold">System Owner Store</span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus.mutate({ id: s.id, is_active: !s.is_active })}
                                                    className="text-xs font-bold px-3 py-1 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer"
                                                >
                                                    {s.is_active ? 'Disable' : 'Enable'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}