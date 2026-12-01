// src/components/owner/StoreFullDetailsModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    CheckCircle2,
    XCircle,
    Clock,
    Copy,
    Check,
    Eye,
    EyeOff,
    KeyRound,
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
    Palette,
} from 'lucide-react';
import {
    useStoreOperationalCounts,
    ALL_STORE_PAGE_PATHS,
} from '../../hooks/useStores';
import { GROUPED_STORE_PAGES, formatManilaDateTime } from './ownerUtils';

function DetailField({ label, value, mono = false, copyKey = null, href = null, copiedField, onCopy }) {
    return (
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
                        onClick={() => onCopy(copyKey, value)}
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
}

export default function StoreFullDetailsModal({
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

                    {/* Section Tabs + Stat Pills */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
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

                {/* 2. Scrollable Content Body */}
                <div className="owner-modal-scroll flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-900">
                    {/* TAB 1: OVERVIEW & LOGIN */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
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
                                        copiedField={copiedField}
                                        onCopy={copyValue}
                                    />
                                    <DetailField
                                        label="Owner Login Email"
                                        value={owner?.email || settings?.email}
                                        mono
                                        copyKey="owner-email"
                                        copiedField={copiedField}
                                        onCopy={copyValue}
                                    />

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
                                        copiedField={copiedField}
                                        onCopy={copyValue}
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
                                        copiedField={copiedField}
                                        onCopy={copyValue}
                                    />
                                </div>
                            </div>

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

                    {/* TAB 2: BRANDING & HOURS */}
                    {activeTab === 'branding' && (
                        <div className="space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <DetailField
                                    label="Public Business Name"
                                    value={settings.business_name || store.name}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
                                <DetailField
                                    label="Storefront URL Slug"
                                    value={store.slug ? `/?store=${store.slug}` : null}
                                    mono
                                    copyKey="slug-copy"
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
                                <DetailField
                                    label="Hero Tagline Badge"
                                    value={settings.hero_tagline}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
                                <DetailField
                                    label="Landing Hero Title"
                                    value={settings.hero_title}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
                                <DetailField
                                    label="Physical Station Address"
                                    value={settings.physical_address}
                                    copyKey="addr-copy"
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
                                <DetailField
                                    label="Facebook / Social Link"
                                    value={settings.facebook_link}
                                    href={settings.facebook_link || null}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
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

                    {/* TAB 3: STAFF ROSTER */}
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

                    {/* TAB 4: ALLOWED PAGES */}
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