// src/pages/owner/add-store.js
import React, { useEffect, useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
    CheckCircle2,
    XCircle,
    LogOut,
    ShieldCheck,
    ArrowLeft,
    Store,
    LayoutGrid,
    Copy,
    Check,
    Sparkles,
    Building2,
    Clock,
    Palette,
    KeyRound,
    AlertTriangle,
    Mail,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import {
    useStores,
    useCreateStore,
    useUpdateStoreDetails,
    useCreateStoreStaffAccount,
    useUpdateStoreStaffAccount,
    useToggleStoreStatus,
    useUpdateStoreAllowedPages,
    useDeleteStores,
    ALL_STORE_PAGE_PATHS,
} from '../../hooks/useStores';
import {
    DAYS_OF_WEEK,
    INITIAL_FORM,
    APPLE_GREEN_HEX,
    sanitizeSlug,
    generateStrongPassword,
    createDefaultSchedule,
    formatScheduleToText,
    resizeImageToSquareLogo,
} from '../../components/owner/ownerStoreUtils';
import StoreIdentitySection from '../../components/owner/StoreIdentitySection';
import StoreBrandingSection from '../../components/owner/StoreBrandingSection';
import OperatingHoursSection from '../../components/owner/OperatingHoursSection';
import AllowedPagesSelector from '../../components/owner/AllowedPagesSelector';
import LiveStorefrontPreview from '../../components/owner/LiveStorefrontPreview';
import OwnerEmailsSection from '../../components/owner/OwnerEmailsSection';
import RegisteredStoresDirectory from '../../components/owner/RegisteredStoresDirectory';
import StoreFullDetailsModal from '../../components/owner/StoreFullDetailsModal';
import EditStorePagesModal from '../../components/owner/EditStorePagesModal';

const APPLE_GREEN_RGB = '106, 191, 69';

function hexToRgb(hex, fallback = APPLE_GREEN_RGB) {
    const clean = String(hex || '').trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    return `${r}, ${g}, ${b}`;
}

export function isSystemOwner(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin);
    return Number(u.store_id) === 1 && isAdminFlag;
}

function OwnerConsoleHeader({ user, logoError, onLogoError, onLogout }) {
    return (
        <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    {logoError ? (
                        <div
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                            className="w-10 h-10 rounded-xl text-slate-950 font-black flex items-center justify-center text-base shrink-0 shadow-md"
                        >
                            G
                        </div>
                    ) : (
                        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 p-1.5 flex items-center justify-center shrink-0">
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                onError={onLogoError}
                                className="w-full h-full object-contain"
                            />
                        </div>
                    )}

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                                Good
                                <span style={{ color: 'var(--store-accent, #6abf45)' }}>
                                    Ledger
                                </span>{' '}
                                Owner Console
                            </h1>
                            <span
                                style={{
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                    color: 'var(--store-accent, #6abf45)',
                                }}
                                className="hidden sm:inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                            >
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
                        onClick={onLogout}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-rose-950/70 text-slate-200 hover:text-rose-300 border border-slate-800 hover:border-rose-900/60 transition-colors cursor-pointer"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                    </button>
                </div>
            </div>
        </header>
    );
}

function TenantKpiStrip({ total, active, inactive }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 flex items-center justify-between shadow-lg hover:border-slate-700/80 transition-colors">
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Tenants
                    </span>
                    <span className="text-2xl font-black text-white mt-1 block tabular-nums">
                        {total}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                        Provisioned workspaces
                    </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-800/90 text-slate-300 border border-slate-700/60 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                </div>
            </div>

            <div
                style={{
                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                    boxShadow: '0 10px 28px -14px rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                }}
                className="bg-slate-900/90 border rounded-2xl p-4 flex items-center justify-between transition-colors"
            >
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Active Stores
                    </span>
                    <span
                        style={{ color: 'var(--store-accent, #6abf45)' }}
                        className="text-2xl font-black mt-1 block tabular-nums"
                    >
                        {active}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Live storefronts &amp; POS
                    </span>
                </div>
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                        color: 'var(--store-accent, #6abf45)',
                    }}
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                >
                    <CheckCircle2 className="w-5 h-5" />
                </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 flex items-center justify-between shadow-lg hover:border-slate-700/80 transition-colors">
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Pending / Suspended
                    </span>
                    <span className="text-2xl font-black text-slate-300 mt-1 block tabular-nums">
                        {inactive}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                        Awaiting activation or paused
                    </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-800/90 text-slate-400 border border-slate-700/60 flex items-center justify-center shrink-0">
                    <XCircle className="w-5 h-5" />
                </div>
            </div>
        </div>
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
    const [copiedPreviewUrl, setCopiedPreviewUrl] = useState(false);

    const [storeSearch, setStoreSearch] = useState('');
    const [storeStatusFilter, setStoreStatusFilter] = useState('all');
    const [selectedStoreIds, setSelectedStoreIds] = useState([]);

    const [selectedStoreId, setSelectedStoreId] = useState(null);
    const [editingStore, setEditingStore] = useState(null);
    const [editingAllowedPages, setEditingAllowedPages] = useState([]);

    const { data: stores = [], isLoading } = useStores();
    const createStore = useCreateStore();
    const updateStoreDetails = useUpdateStoreDetails();
    const createStaffAccount = useCreateStoreStaffAccount();
    const updateStaffAccount = useUpdateStoreStaffAccount();
    const toggleStatus = useToggleStoreStatus();
    const updateAllowedPages = useUpdateStoreAllowedPages();
    const deleteStores = useDeleteStores();

    const [schedule, setSchedule] = useState(() => createDefaultSchedule());
    const [form, setForm] = useState(INITIAL_FORM);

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

    useEffect(() => {
        setPreviewError(false);
    }, [form.logoUrl]);

    const safeBrandColor = useMemo(() => {
        return /^#[0-9A-Fa-f]{6}$/.test(form.brandColor) ? form.brandColor : APPLE_GREEN_HEX;
    }, [form.brandColor]);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        root.style.setProperty('--store-accent', safeBrandColor);
        root.style.setProperty('--store-accent-rgb', hexToRgb(safeBrandColor));
    }, [safeBrandColor]);

    const selectedStore = useMemo(
        () => stores.find((s) => Number(s.id) === Number(selectedStoreId)) || null,
        [stores, selectedStoreId]
    );

    const pendingActivationStores = useMemo(
        () => stores.filter((s) => Number(s.id) > 1 && !s.is_active),
        [stores]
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

    const formCompletionPercent = useMemo(() => {
        const checks = [
            Boolean(form.storeName.trim()),
            Boolean(form.slug.trim()),
            Boolean(form.adminName.trim()),
            Boolean(form.adminEmail.trim()),
            Boolean(form.adminPassword),
            Boolean(form.physicalAddress.trim()),
        ];
        const done = checks.filter(Boolean).length;
        return Math.round((done / checks.length) * 100);
    }, [form]);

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

    const handleCopyPreviewUrl = () => {
        if (typeof window === 'undefined') return;
        const slugVal = sanitizeSlug(form.slug || 'your-store');
        const fullUrl = `${window.location.origin}/?store=${encodeURIComponent(slugVal)}`;
        navigator.clipboard.writeText(fullUrl);
        setCopiedPreviewUrl(true);
        setTimeout(() => setCopiedPreviewUrl(false), 2000);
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

    const handleToggleStoreActivation = (vars) => {
        toggleStatus.mutate({
            ...vars,
            store_id: vars?.id,
            isadmin: true,
        });
    };

    const handleToggleSelectStore = (id) => {
        const numId = Number(id);
        if (numId === 1) return;
        setSelectedStoreIds((prev) =>
            prev.includes(numId) ? prev.filter((item) => item !== numId) : [...prev, numId]
        );
    };

    const handleToggleSelectAll = (selectableIds = []) => {
        const ids = selectableIds.map(Number).filter((id) => id > 1);
        const allChecked = ids.length > 0 && ids.every((id) => selectedStoreIds.includes(id));
        if (allChecked) {
            setSelectedStoreIds((prev) => prev.filter((id) => !ids.includes(id)));
        } else {
            setSelectedStoreIds((prev) => Array.from(new Set([...prev, ...ids])));
        }
    };

    const handleDeleteSelectedStores = async () => {
        const idsToDelete = selectedStoreIds.filter((id) => Number(id) > 1);
        if (idsToDelete.length === 0) return;
        if (
            typeof window !== 'undefined' &&
            !window.confirm(
                `Delete ${idsToDelete.length} selected store${idsToDelete.length === 1 ? '' : 's'}? This permanently removes their store and user records.`
            )
        ) {
            return;
        }
        try {
            await deleteStores.mutateAsync(idsToDelete);
            setSelectedStoreIds((prev) => prev.filter((id) => !idsToDelete.includes(id)));
            if (selectedStoreId && idsToDelete.includes(Number(selectedStoreId))) {
                setSelectedStoreId(null);
            }
        } catch {
            // Toast handled by useDeleteStores
        }
    };

    const handleResetForm = () => {
        const resetSchedule = createDefaultSchedule();
        setSchedule(resetSchedule);
        setForm({
            ...INITIAL_FORM,
            brandColor: APPLE_GREEN_HEX,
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

    const handleSaveStorePermissions = async (payloadOrPages) => {
        if (!editingStore) return;
        const isObjectPayload =
            payloadOrPages && typeof payloadOrPages === 'object' && !Array.isArray(payloadOrPages);
        const nextPages = isObjectPayload
            ? payloadOrPages.allowedPages
            : (payloadOrPages || editingAllowedPages);

        try {
            await updateAllowedPages.mutateAsync({
                id: editingStore.id,
                storeName: editingStore.name,
                allowedPages: nextPages,
                ...(isObjectPayload
                    ? {
                        subscriptionTier: payloadOrPages.subscriptionTier,
                        dailyScanLimit: payloadOrPages.dailyScanLimit,
                    }
                    : {}),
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
    const previewStoreName = form.storeName.trim() || 'Your New Store';
    const previewHeroTitle = form.heroTitle.trim() || `${previewStoreName} Management System`;
    const previewTagline = form.heroTagline.trim() || 'Always Fresh, Cold & Pure';
    const previewAbout =
        form.aboutContent.trim() ||
        'Commercial purified drinking water, container sanitization, and reliable doorstep delivery.';

    return (
        <div className="owner-console-page min-h-screen bg-slate-950 text-slate-100 relative">
            <div
                aria-hidden="true"
                style={{
                    background:
                        'radial-gradient(circle at 18% 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.14), transparent 45%)',
                }}
                className="pointer-events-none fixed inset-x-0 top-0 h-80 z-0"
            />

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
                #registered-stores-directory button,
                #registered-stores-directory a {
                    white-space: nowrap !important;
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

            <OwnerConsoleHeader
                user={user}
                logoError={headerLogoError}
                onLogoError={() => setHeaderLogoError(true)}
                onLogout={handleOwnerLogout}
            />

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-16">
                {pendingActivationStores.length > 0 && (
                    <div className="rounded-2xl bg-amber-500/12 border border-amber-400/35 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/35 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-black text-amber-200">
                                    {pendingActivationStores.length} Store
                                    {pendingActivationStores.length === 1 ? '' : 's'} Pending Activation
                                </p>
                                <p className="text-[11px] text-amber-100/80 truncate">
                                    {pendingActivationStores
                                        .slice(0, 3)
                                        .map((s) => `${s.name} (#${s.id})`)
                                        .join(', ')}
                                    {pendingActivationStores.length > 3
                                        ? ` +${pendingActivationStores.length - 3} more`
                                        : ''}{' '}
                                    — verify payment and activate to unlock POS.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setStoreStatusFilter('inactive');
                                document
                                    .getElementById('registered-stores-directory')
                                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                            Review Pending ({pendingActivationStores.length})
                        </button>
                    </div>
                )}

                <TenantKpiStrip
                    total={storeMetrics.total}
                    active={storeMetrics.active}
                    inactive={storeMetrics.inactive}
                />

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900/85 border border-slate-800/90 rounded-2xl px-4 py-3 shadow-lg">
                    <div className="flex items-center gap-2 flex-wrap">
                        <a
                            href="#create-store-form"
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-slate-950 text-xs font-black transition-opacity hover:opacity-90"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>+ Create New Store</span>
                        </a>
                        <a
                            href="#registered-stores-directory"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-bold transition-colors tabular-nums"
                        >
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Registered Stores ({storeMetrics.total})</span>
                        </a>

                        <div className="hidden sm:flex items-center gap-1 pl-2 border-l border-slate-800 text-[11px] font-semibold text-slate-400">
                            <a
                                href="#create-store-form"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <KeyRound className="w-3 h-3" />
                                <span>Identity</span>
                            </a>
                            <a
                                href="#section-branding"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <Palette className="w-3 h-3" />
                                <span>Branding</span>
                            </a>
                            <a
                                href="#section-hours"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <Clock className="w-3 h-3" />
                                <span>Hours</span>
                            </a>
                            <a
                                href="#section-pages"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <LayoutGrid className="w-3 h-3" />
                                <span>Pages</span>
                            </a>
                            <a
                                href="#section-emails"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <Mail className="w-3 h-3" />
                                <span>Emails</span>
                            </a>
                        </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-2.5 min-w-0">
                        <span className="text-[11px] font-mono text-slate-400 truncate">
                            Preview URL:{' '}
                            <strong style={{ color: 'var(--store-accent, #6abf45)' }}>
                                /?store={form.slug || 'your-store'}
                            </strong>
                        </span>
                        <button
                            type="button"
                            onClick={handleCopyPreviewUrl}
                            title="Copy Storefront Preview URL"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white border border-slate-800 cursor-pointer transition-colors shrink-0"
                        >
                            {copiedPreviewUrl ? (
                                <>
                                    <Check className="w-3 h-3" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                    <span>Copied</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3 h-3 text-slate-400" />
                                    <span>Copy</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                <form
                    id="create-store-form"
                    onSubmit={handleSubmit}
                    autoComplete="off"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-20"
                >
                    <div className="lg:col-span-8 space-y-6">
                        <div className="bg-slate-900/85 border border-slate-800/90 rounded-2xl px-4 sm:px-5 py-3.5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold text-white">
                                        Store Onboarding Progress
                                    </span>
                                    <span
                                        style={{ color: 'var(--store-accent, #6abf45)' }}
                                        className="text-xs font-mono font-black tabular-nums"
                                    >
                                        {formCompletionPercent}%
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400">
                                    Fill out identity, credentials, branding, hours, and page access before provisioning.
                                </p>
                            </div>
                            <div className="w-full sm:w-44 h-2 rounded-full bg-slate-800 overflow-hidden shrink-0">
                                <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                        width: `${formCompletionPercent}%`,
                                        backgroundColor: 'var(--store-accent, #6abf45)',
                                    }}
                                />
                            </div>
                        </div>

                        <StoreIdentitySection
                            form={form}
                            setForm={setForm}
                            slugManuallyEdited={slugManuallyEdited}
                            setSlugManuallyEdited={setSlugManuallyEdited}
                            showPassword={showPassword}
                            setShowPassword={setShowPassword}
                            copiedPassword={copiedPassword}
                            onNameChange={handleNameChange}
                            onSlugChange={handleSlugChange}
                            onGeneratePassword={handleGeneratePassword}
                            onCopyPassword={handleCopyPassword}
                        />

                        <div id="section-branding" className="scroll-mt-20">
                            <StoreBrandingSection
                                form={form}
                                setForm={setForm}
                                fileInputRef={fileInputRef}
                                activePreviewSrc={activePreviewSrc}
                                safeBrandColor={safeBrandColor}
                                previewError={previewError}
                                setPreviewError={setPreviewError}
                                uploadStatus={uploadStatus}
                                setUploadStatus={setUploadStatus}
                                onLogoFileChange={handleLogoFileChange}
                            />
                        </div>

                        <div id="section-hours" className="scroll-mt-20">
                            <OperatingHoursSection
                                schedule={schedule}
                                businessHoursText={form.businessHours}
                                onDayFieldChange={handleDayFieldChange}
                                onApplyMonToSat={handleApplyMonToSat}
                                onCopyDayToAll={handleCopyDayToAll}
                            />
                        </div>

                        <section
                            id="section-pages"
                            className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl scroll-mt-20"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                                <div className="flex items-center gap-3">
                                    <span
                                        style={{
                                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                            color: 'var(--store-accent, #6abf45)',
                                        }}
                                        className="w-7 h-7 rounded-lg border font-black text-xs flex items-center justify-center shrink-0"
                                    >
                                        4
                                    </span>
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-white">
                                            Allowed Pages &amp; Module Access
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Choose which workspace pages this store owner and their staff can see and open.
                                        </p>
                                    </div>
                                </div>

                                <span
                                    style={{
                                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                        color: 'var(--store-accent, #6abf45)',
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold tabular-nums"
                                >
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

                    <LiveStorefrontPreview
                        form={form}
                        activePreviewSrc={activePreviewSrc}
                        safeBrandColor={safeBrandColor}
                        previewError={previewError}
                        setPreviewError={setPreviewError}
                        previewStoreName={previewStoreName}
                        previewHeroTitle={previewHeroTitle}
                        previewTagline={previewTagline}
                        previewAbout={previewAbout}
                        isCreating={createStore.isPending}
                        onResetForm={handleResetForm}
                    />
                </form>

                <OwnerEmailsSection />

                <div id="registered-stores-directory" className="scroll-mt-20">
                    <RegisteredStoresDirectory
                        stores={filteredStores}
                        isLoading={isLoading}
                        storeSearch={storeSearch}
                        onStoreSearchChange={setStoreSearch}
                        storeStatusFilter={storeStatusFilter}
                        onStoreStatusFilterChange={setStoreStatusFilter}
                        copiedStoreSlug={copiedStoreSlug}
                        onCopyStoreUrl={handleCopyStoreUrl}
                        onSelectStore={(id) => setSelectedStoreId(id)}
                        onOpenEditPages={(s) => openEditPermissionsModal(s)}
                        onToggleStatus={handleToggleStoreActivation}
                        isTogglingStatus={toggleStatus.isPending}
                        selectedStoreIds={selectedStoreIds}
                        onToggleSelectStore={handleToggleSelectStore}
                        onToggleSelectAll={handleToggleSelectAll}
                        onDeleteSelected={handleDeleteSelectedStores}
                        isDeleting={deleteStores.isPending}
                    />
                </div>
            </div>

            {selectedStore && (
                <StoreFullDetailsModal
                    store={selectedStore}
                    allStores={stores}
                    onClose={() => setSelectedStoreId(null)}
                    onEditPages={(s) => openEditPermissionsModal(s)}
                    onToggleStatus={handleToggleStoreActivation}
                    isTogglingStatus={toggleStatus.isPending}
                    onCopyStoreUrl={handleCopyStoreUrl}
                    onSaveStoreDetails={(payload) => updateStoreDetails.mutateAsync(payload)}
                    isSavingDetails={updateStoreDetails.isPending}
                    onCreateStaffAccount={(payload) => createStaffAccount.mutateAsync(payload)}
                    isCreatingStaff={createStaffAccount.isPending}
                    onUpdateStaffAccount={(payload) => updateStaffAccount.mutateAsync(payload)}
                    isUpdatingStaff={updateStaffAccount.isPending}
                />
            )}

            <EditStorePagesModal
                store={editingStore}
                selectedPaths={editingAllowedPages}
                onChangePaths={setEditingAllowedPages}
                onClose={() => setEditingStore(null)}
                onSave={handleSaveStorePermissions}
                isSaving={updateAllowedPages.isPending}
            />
        </div>
    );
}