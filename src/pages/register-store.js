// src/pages/register-store.js
import React, { useState, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import {
    Building2,
    Clock,
    ShieldCheck,
    Copy,
    Check,
    Palette,
    Sun,
    Moon,
    Mail,
    Home
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from '../hooks/useActivityLogs';
import {
    FREE_TIER_ALLOWED_PATHS,
    FREE_TIER_DAILY_SCAN_LIMIT,
} from '../hooks/useStores';

const BRAND_PRESETS = [
    { name: 'GoodLedger Green', hex: '#6abf45' },
    { name: 'Aqua Cyan', hex: '#06b6d4' },
    { name: 'Ocean Blue', hex: '#3b82f6' },
    { name: 'Emerald', hex: '#10b981' },
    { name: 'Amber Gold', hex: '#f59e0b' },
    { name: 'Royal Indigo', hex: '#6366f1' },
];

function sanitizeSlug(raw) {
    return String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function getManilaIsoNow() {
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

async function seedStoreBusinessSettings({ storeId, businessName, email, phone, brandColor }) {
    const candidates = [
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
            brand_color: brandColor,
        },
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
        },
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
        },
        {
            store_id: storeId,
            business_name: businessName,
        },
    ];

    for (const candidate of candidates) {
        const { error } = await supabase
            .from('business_settings')
            .insert([candidate]);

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

export default function RegisterStorePage() {
    const addToast = useStore((s) => s.addToast);
    const darkMode = useStore((s) => s.darkMode);
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);

    const [form, setForm] = useState({
        storeName: '',
        slug: '',
        adminName: '',
        email: '',
        password: '',
        phone: '',
        brandColor: '#6abf45',
    });
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [createdStore, setCreatedStore] = useState(null);
    const [copiedLink, setCopiedLink] = useState(false);

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        setForm((prev) => ({
            ...prev,
            storeName,
            slug: slugManuallyEdited ? prev.slug : sanitizeSlug(storeName),
        }));
    };

    const handleSlugChange = (e) => {
        setSlugManuallyEdited(true);
        setForm((prev) => ({ ...prev, slug: e.target.value }));
    };

    const previewSlug = useMemo(
        () => sanitizeSlug(form.slug) || 'your-station-slug',
        [form.slug]
    );

    const tenantLoginUrl = useMemo(() => {
        const slug = createdStore?.store?.slug || previewSlug;
        if (typeof window === 'undefined') return `/?store=${encodeURIComponent(slug)}`;
        return `${window.location.origin}/?store=${encodeURIComponent(slug)}`;
    }, [createdStore?.store?.slug, previewSlug]);

    const handleCopyTenantUrl = async () => {
        try {
            await navigator.clipboard.writeText(tenantLoginUrl);
            setCopiedLink(true);
            addToast?.({
                title: 'Store Link Copied',
                description: 'Bookmark this link—it will unlock once approved (less than 24 hours).',
                variant: 'success',
            });
            setTimeout(() => setCopiedLink(false), 2200);
        } catch {
            // Ignore clipboard permission errors
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        const cleanName = form.storeName.trim();
        const cleanSlug = sanitizeSlug(form.slug);
        const cleanEmail = form.email.trim().toLowerCase();
        const cleanAdminName = form.adminName.trim();
        const cleanPhone = form.phone.trim() || null;
        const cleanColor = /^#[0-9A-Fa-f]{6}$/.test(form.brandColor)
            ? form.brandColor.toUpperCase()
            : '#6ABF45';

        if (!cleanName || !cleanSlug || !cleanAdminName || !cleanEmail || !form.password) {
            setErrorMsg('Please fill out all required fields.');
            return;
        }

        if (form.password.length < 6) {
            setErrorMsg('Password must be at least 6 characters long.');
            return;
        }

        setSubmitting(true);
        let insertedStoreId = null;

        try {
            // 1. Check duplicate slug or email
            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').ilike('email', cleanEmail).maybeSingle(),
            ]);

            if (slugCheck.data) {
                throw new Error(`The store URL slug "${cleanSlug}" is already taken. Please choose another.`);
            }
            if (emailCheck.data) {
                throw new Error(`The email "${cleanEmail}" is already registered. Sign in instead or use another email.`);
            }

            // 2. Insert store in PENDING (is_active: false) state on Free Tier until System Owner activates
            let newStore = null;
            const { data: fullStore, error: storeErr } = await supabase
                .from('stores')
                .insert([{
                    name: cleanName,
                    slug: cleanSlug,
                    is_active: false,
                    subscription_tier: 'free',
                    daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: FREE_TIER_ALLOWED_PATHS,
                }])
                .select()
                .single();

            if (storeErr) {
                const { data: pagesStore, error: pagesErr } = await supabase
                    .from('stores')
                    .insert([{
                        name: cleanName,
                        slug: cleanSlug,
                        is_active: false,
                        allowed_pages: FREE_TIER_ALLOWED_PATHS,
                    }])
                    .select()
                    .single();

                if (pagesErr) {
                    const { data: fallbackStore, error: fallbackErr } = await supabase
                        .from('stores')
                        .insert([{
                            name: cleanName,
                            slug: cleanSlug,
                            is_active: false,
                        }])
                        .select()
                        .single();
                    if (fallbackErr) throw fallbackErr;
                    newStore = fallbackStore;
                } else {
                    newStore = pagesStore;
                }
            } else {
                newStore = fullStore;
            }

            insertedStoreId = newStore.id;

            // 3. Seed business_settings row for the new store
            await seedStoreBusinessSettings({
                storeId: newStore.id,
                businessName: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                brandColor: cleanColor,
            });

            // 4. Create Store Admin user in UNAPPROVED state until System Owner activates the store
            const { data: newAdmin, error: userErr } = await supabase
                .from('users')
                .insert([{
                    store_id: newStore.id,
                    name: cleanAdminName,
                    email: cleanEmail,
                    password: form.password,
                    phone: cleanPhone,
                    isadmin: true,
                    is_approved: false,
                    category_id: 1,
                    color: cleanColor,
                    dateadded: getManilaIsoNow(),
                }])
                .select('id, store_id, name, email, phone, isadmin, is_approved, color')
                .single();

            if (userErr) throw userErr;

            const safeAdmin = { ...newAdmin, isAdmin: true, isDemo: false };
            delete safeAdmin.password;

            await logActivity({
                user: { ...safeAdmin, store_id: 1 },
                action: 'CREATE',
                entity_type: 'STORE_REGISTRATION',
                description: `New FREE tier store "${cleanName}" (#${newStore.id}, slug: ${cleanSlug}, owner: ${cleanEmail}) registered and pending System Owner activation (< 24h approval)`,
            });

            try {
                await supabase.from('admin_notifications').insert([{
                    target_store_id: 1,
                    type: 'STORE_REGISTRATION',
                    title: `New Store Pending Activation: ${cleanName}`,
                    message: `${cleanAdminName} (${cleanEmail}) registered "${cleanName}" (/${cleanSlug}) on Free Tier and is pending activation (< 24h approval).`,
                    metadata: {
                        store_id: newStore.id,
                        slug: cleanSlug,
                        owner_name: cleanAdminName,
                        owner_email: cleanEmail,
                        subscription_tier: 'free',
                    },
                    is_read: false,
                }]);
            } catch {
                // Optional table; ignore if not yet created
            }

            const loginLink =
                typeof window !== 'undefined'
                    ? `${window.location.origin}/?store=${encodeURIComponent(cleanSlug)}`
                    : `/?store=${encodeURIComponent(cleanSlug)}`;

            // Send confirmation email stating that approval takes less than 24 hours
            fetch('/api/store-lifecycle-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'REGISTRATION_RECEIVED',
                    ownerEmail: cleanEmail,
                    ownerName: cleanAdminName,
                    storeName: cleanName,
                    storeId: newStore.id,
                    slug: cleanSlug,
                    loginUrl: loginLink,
                }),
            })
                .then(async (res) => {
                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        console.warn('Registration email notice:', data?.message || res.statusText);
                    }
                })
                .catch((err) => {
                    console.warn('Registration email request failed:', err?.message || err);
                });

            setCreatedStore({ store: newStore, admin: safeAdmin });
            addToast?.({
                title: 'Registration Submitted',
                description: `${cleanName} is pending activation — approval takes less than 24 hours.`,
                variant: 'info',
            });
        } catch (err) {
            if (insertedStoreId) {
                await supabase.from('business_settings').delete().eq('store_id', insertedStoreId);
                await supabase.from('stores').delete().eq('id', insertedStoreId);
            }
            setErrorMsg(err.message || 'Could not complete store registration.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#f2f7ef] dark:bg-[#07090e] text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 pb-14 transition-colors duration-300">
            <Head>
                <title>Register Store | GoodLedger</title>
            </Head>

            {/* Ambient Spatial Bokeh Orbs */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <div
                    style={{
                        background: `radial-gradient(circle, ${form.brandColor}38 0%, transparent 68%)`,
                    }}
                    className="absolute -top-28 -left-20 w-[30rem] h-[30rem] rounded-full blur-3xl opacity-80 dark:opacity-55 transition-colors duration-500"
                />
                <div
                    style={{
                        background: `radial-gradient(circle, ${form.brandColor}28 0%, transparent 70%)`,
                    }}
                    className="absolute -bottom-28 -right-20 w-[30rem] h-[30rem] rounded-full blur-3xl opacity-75 dark:opacity-45 transition-colors duration-500"
                />
            </div>

            <div className="relative z-10 w-full max-w-xl my-auto rounded-[28px] bg-white/80 dark:bg-[#121621]/84 backdrop-blur-2xl border border-white/95 dark:border-white/[0.095] p-6 sm:p-8 shadow-[0_24px_56px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_28px_64px_-14px_rgba(0,0,0,0.78)] space-y-6">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/75 dark:border-white/[0.08] pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/[0.07] border border-slate-200/80 dark:border-white/15 p-1.5 shrink-0 flex items-center justify-center shadow-2xs">
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger Logo"
                                className="w-full h-full object-contain rounded-md"
                            />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                                Good
                                <span style={{ color: form.brandColor }}>Ledger</span> Store Setup
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                Reserve your Free Tier workspace — approval takes less than 24 hours.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={toggleDarkMode}
                            aria-label="Toggle theme"
                            className="w-8 h-8 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                            {darkMode ? (
                                <Sun className="w-3.5 h-3.5 text-amber-400" />
                            ) : (
                                <Moon className="w-3.5 h-3.5" />
                            )}
                        </button>

                        <Link
                            href="/"
                            className="px-3 py-1.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>

                {createdStore ? (
                    <div className="rounded-2xl bg-amber-500/[0.07] dark:bg-amber-500/[0.08] border border-amber-500/35 p-5 sm:p-6 space-y-5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2.5 font-extrabold text-base text-slate-900 dark:text-white">
                                <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                                <span>Pending Owner Approval</span>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                                Approval &lt; 24 Hours
                            </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            <strong className="text-slate-900 dark:text-white">
                                {createdStore.store.name}
                            </strong>{' '}
                            has been reserved on the <strong className="text-slate-900 dark:text-white">Free Tier</strong> (1 scan/day, {FREE_TIER_ALLOWED_PATHS.length} core pages) under Reference ID{' '}
                            <span className="font-mono font-black text-slate-900 dark:text-white">
                                #{createdStore.store.id}
                            </span>
                            . We&apos;ve sent a confirmation email to <strong className="text-slate-900 dark:text-white">{createdStore.admin.email}</strong>—approval takes <strong className="text-slate-900 dark:text-white">less than 24 hours</strong>.
                        </p>

                        <div className="text-xs text-slate-500 dark:text-slate-400 bg-white/75 dark:bg-[#0b0e16]/75 rounded-xl p-3.5 space-y-1.5 border border-slate-200/75 dark:border-white/[0.07]">
                            <div className="flex items-center justify-between gap-2">
                                <span>Store Reference ID:</span>
                                <span className="font-mono font-black text-slate-900 dark:text-white">
                                    #{createdStore.store.id}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span>Owner Login Email:</span>
                                <span className="text-slate-800 dark:text-slate-200 font-bold truncate">
                                    {createdStore.admin.email}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span>Estimated Approval Time:</span>
                                <span className="text-amber-600 dark:text-amber-400 font-extrabold">
                                    Less than 24 hours
                                </span>
                            </div>
                        </div>

                        <div className="rounded-xl bg-white/80 dark:bg-[#0b0e16]/80 border border-slate-200/80 dark:border-white/[0.08] p-3.5 space-y-2">
                            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Reserved Store Login Link (Save for Once Approved)
                            </span>
                            <div className="flex items-center gap-2">
                                <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                                    {tenantLoginUrl}
                                </code>
                                <button
                                    type="button"
                                    onClick={handleCopyTenantUrl}
                                    className="h-9 px-3 rounded-lg bg-slate-900/5 dark:bg-white/[0.08] hover:bg-slate-900/10 dark:hover:bg-white/[0.14] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                                >
                                    {copiedLink ? (
                                        <>
                                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                                            <span>Copied</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" />
                                            <span>Copy</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                            <Link
                                href="/contact"
                                style={{
                                    backgroundColor: form.brandColor,
                                    boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                                }}
                                className="flex-1 py-2.5 px-4 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                            >
                                <Mail className="w-4 h-4" />
                                <span>Request Activation</span>
                            </Link>

                            <Link
                                href="/"
                                className="py-2.5 px-4 rounded-xl bg-white/80 dark:bg-white/[0.06] hover:bg-white dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
                            >
                                <Home className="w-3.5 h-3.5" />
                                <span>Return Home</span>
                            </Link>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {errorMsg && (
                            <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-semibold">
                                {errorMsg}
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Store / Business Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. ClearSpring Water Hub"
                                    value={form.storeName}
                                    onChange={handleNameChange}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Store URL Slug <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. clearspring-water-hub"
                                    value={form.slug}
                                    onChange={handleSlugChange}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45]"
                                />
                                <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400 font-mono truncate">
                                    Login URL: /?store={previewSlug}
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Owner / Admin Full Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Maria Santos"
                                    value={form.adminName}
                                    onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Phone Number
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. 0917 123 4567"
                                    value={form.phone}
                                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Admin Email (Login) <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    required
                                    placeholder="owner@business.com"
                                    value={form.email}
                                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Password <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    placeholder="At least 6 characters"
                                    value={form.password}
                                    onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                                />
                            </div>
                        </div>

                        <div className="pt-1">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                                <Palette className="w-3.5 h-3.5 text-slate-400" />
                                <span>Workstation Brand Accent Color</span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                {BRAND_PRESETS.map((preset) => {
                                    const active =
                                        form.brandColor.toLowerCase() === preset.hex.toLowerCase();
                                    return (
                                        <button
                                            key={preset.hex}
                                            type="button"
                                            title={preset.name}
                                            onClick={() =>
                                                setForm((prev) => ({ ...prev, brandColor: preset.hex }))
                                            }
                                            style={{ backgroundColor: preset.hex }}
                                            className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                                                active
                                                    ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#121621]'
                                                    : 'opacity-80 hover:opacity-100'
                                            }`}
                                        />
                                    );
                                })}

                                <label
                                    title="Custom Hex Color"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 cursor-pointer ml-1"
                                >
                                    <input
                                        type="color"
                                        value={form.brandColor}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                                        }
                                        className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                                    />
                                    <span>{form.brandColor.toUpperCase()}</span>
                                </label>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                            <ShieldCheck
                                className="w-4 h-4 shrink-0"
                                style={{ color: form.brandColor }}
                            />
                            <span>Free Tier ({FREE_TIER_DAILY_SCAN_LIMIT} scan/day • {FREE_TIER_ALLOWED_PATHS.length} pages). Approval takes less than 24 hours.</span>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            style={{
                                backgroundColor: form.brandColor,
                                boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                            }}
                            className="w-full py-3 px-4 rounded-xl disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 transition-all cursor-pointer"
                        >
                            <Building2 className="w-4 h-4" />
                            <span>{submitting ? 'Submitting Store Application...' : 'Submit Free Tier Store'}</span>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}