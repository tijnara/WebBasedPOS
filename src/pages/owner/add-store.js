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
    ALL_STORE_PAGE_PATHS,
} from '../../hooks/useStores';
import {
    DAYS_OF_WEEK,
    INITIAL_FORM,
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
import RegisteredStoresDirectory from '../../components/owner/RegisteredStoresDirectory';
import StoreFullDetailsModal from '../../components/owner/StoreFullDetailsModal';
import EditStorePagesModal from '../../components/owner/EditStorePagesModal';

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
                        <div className="w-10 h-10 rounded-xl bg-lime-500 text-slate-950 font-black flex items-center justify-center text-base shrink-0">
                            G
                        </div>
                    ) : (
                        <img
                            src="/logo-square.png"
                            alt="GoodLedger"
                            onError={onLogoError}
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
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Tenants
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
                        {total}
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
                        {active}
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
                        {inactive}
                    </span>
                </div>
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                    <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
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

    const [storeSearch, setStoreSearch] = useState('');
    const [storeStatusFilter, setStoreStatusFilter] = useState('all');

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

            <OwnerConsoleHeader
                user={user}
                logoError={headerLogoError}
                onLogoError={() => setHeaderLogoError(true)}
                onLogout={handleOwnerLogout}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-16">
                <TenantKpiStrip
                    total={storeMetrics.total}
                    active={storeMetrics.active}
                    inactive={storeMetrics.inactive}
                />

                {/* Quick Section Jump Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/75 border border-slate-800/80 rounded-2xl px-4 py-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                        <a
                            href="#create-store-form"
                            className="px-3 py-1.5 rounded-xl bg-lime-500/15 hover:bg-lime-500/25 text-lime-400 border border-lime-500/30 text-xs font-extrabold transition-colors"
                        >
                            + Create New Store
                        </a>
                        <a
                            href="#registered-stores-directory"
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors"
                        >
                            Registered Stores ({storeMetrics.total})
                        </a>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 truncate">
                        Preview URL:{' '}
                        <strong className="text-lime-300">
                            /?store={form.slug || 'your-store'}
                        </strong>
                    </span>
                </div>

                <form
                    id="create-store-form"
                    onSubmit={handleSubmit}
                    autoComplete="off"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-20"
                >
                    <div className="lg:col-span-8 space-y-6">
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

                        <OperatingHoursSection
                            schedule={schedule}
                            businessHoursText={form.businessHours}
                            onDayFieldChange={handleDayFieldChange}
                            onApplyMonToSat={handleApplyMonToSat}
                            onCopyDayToAll={handleCopyDayToAll}
                        />

                        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                                <div className="flex items-center gap-3">
                                    <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                                        4
                                    </span>
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-white">
                                            Allowed Pages &amp; Module Access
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
                        onToggleStatus={(vars) => toggleStatus.mutate(vars)}
                        isTogglingStatus={toggleStatus.isPending}
                    />
                </div>
            </div>

            {selectedStore && (
                <StoreFullDetailsModal
                    store={selectedStore}
                    allStores={stores}
                    onClose={() => setSelectedStoreId(null)}
                    onEditPages={(s) => openEditPermissionsModal(s)}
                    onToggleStatus={(vars) => toggleStatus.mutate(vars)}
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