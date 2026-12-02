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
    Pencil,
    Save,
    UserPlus,
} from 'lucide-react';
import { useStoreOperationalCounts, ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';
import {
    GROUPED_STORE_PAGES,
    formatManilaDateTime,
    sanitizeSlug,
    generateStrongPassword,
} from './ownerStoreUtils';

const MODAL_TABS = [
    { id: 'overview', label: 'Overview & Login', icon: KeyRound },
    { id: 'branding', label: 'Branding & Hours', icon: Palette },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'modules', label: 'Pages', icon: LayoutGrid },
];

const modalInputClass =
    'w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-700/90 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all';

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
                                                  allStores = [],
                                                  onClose,
                                                  onEditPages,
                                                  onToggleStatus,
                                                  isTogglingStatus,
                                                  onCopyStoreUrl,
                                                  onSaveStoreDetails,
                                                  isSavingDetails,
                                                  onCreateStaffAccount,
                                                  isCreatingStaff,
                                                  onUpdateStaffAccount,
                                                  isUpdatingStaff,
                                              }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [isEditingDetails, setIsEditingDetails] = useState(false);
    const [revealOwnerPass, setRevealOwnerPass] = useState(false);
    const [revealedStaffPassIds, setRevealedStaffPassIds] = useState(() => new Set());
    const [copiedField, setCopiedField] = useState(null);
    const [logoErr, setLogoErr] = useState(false);

    const [showAddStaffForm, setShowAddStaffForm] = useState(false);
    const [newStaffForm, setNewStaffForm] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        isAdmin: false,
        isApproved: true,
    });
    const [revealNewStaffPass, setRevealNewStaffPass] = useState(false);
    const [editingStaffRow, setEditingStaffRow] = useState(null);

    const { data: counts, isLoading: countsLoading } = useStoreOperationalCounts(store?.id);

    const owner = store?.owner || null;
    const settings = store?.settings || {};
    const ownerPassword = owner?.password_plain || owner?.password || '';
    const brandColor = store?.brand_color || owner?.color || '#6abf45';

    const [editValues, setEditValues] = useState({
        storeName: '',
        slug: '',
        ownerName: '',
        ownerEmail: '',
        ownerPassword: '',
        phone: '',
        brandColor: '#6abf45',
        physicalAddress: '',
        businessHours: '',
        heroTitle: '',
        heroTagline: '',
        aboutContent: '',
        facebookLink: '',
    });

    const syncEditFormFromStore = (targetStore) => {
        if (!targetStore) return;
        const stOwner = targetStore.owner || null;
        const stSettings = targetStore.settings || {};
        setEditValues({
            storeName: targetStore.name || '',
            slug: targetStore.slug || '',
            ownerName: stOwner?.name || '',
            ownerEmail: stOwner?.email || stSettings?.email || '',
            ownerPassword: stOwner?.password_plain || stOwner?.password || '',
            phone: stOwner?.phone || stSettings?.contact_number || '',
            brandColor: targetStore.brand_color || stOwner?.color || '#6abf45',
            physicalAddress: stSettings?.physical_address || '',
            businessHours: stSettings?.business_hours || '',
            heroTitle: stSettings?.hero_title || '',
            heroTagline: stSettings?.hero_tagline || '',
            aboutContent: stSettings?.about_content || stSettings?.hero_subtitle || '',
            facebookLink: stSettings?.facebook_link || '',
        });
    };

    useEffect(() => {
        setActiveTab('overview');
        setIsEditingDetails(false);
        setShowAddStaffForm(false);
        setEditingStaffRow(null);
        setRevealOwnerPass(false);
        setRevealedStaffPassIds(new Set());
        setLogoErr(false);
        syncEditFormFromStore(store);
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
    const staffUsers = Array.isArray(store.users) ? store.users : [];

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

    const toggleStaffPasswordReveal = (id) => {
        setRevealedStaffPassIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleSaveDetails = async (e) => {
        e.preventDefault();
        try {
            await onSaveStoreDetails({
                storeId: store.id,
                ownerId: owner?.id || null,
                storeName: editValues.storeName,
                slug: editValues.slug,
                ownerName: editValues.ownerName,
                ownerEmail: editValues.ownerEmail,
                ownerPassword: editValues.ownerPassword,
                phone: editValues.phone,
                brandColor: editValues.brandColor,
                logoUrl: store.logo_url || '',
                physicalAddress: editValues.physicalAddress,
                businessHours: editValues.businessHours,
                heroTitle: editValues.heroTitle,
                heroTagline: editValues.heroTagline,
                aboutContent: editValues.aboutContent,
                facebookLink: editValues.facebookLink,
            });
            setIsEditingDetails(false);
        } catch {
            // Toast handled in mutation
        }
    };

    const handleCreateStaffSubmit = async (e) => {
        e.preventDefault();
        try {
            await onCreateStaffAccount({
                storeId: store.id,
                storeName: store.name,
                name: newStaffForm.name,
                email: newStaffForm.email,
                password: newStaffForm.password,
                phone: newStaffForm.phone,
                isAdmin: newStaffForm.isAdmin,
                isApproved: newStaffForm.isApproved,
                color: brandColor,
            });
            setNewStaffForm({
                name: '',
                email: '',
                password: '',
                phone: '',
                isAdmin: false,
                isApproved: true,
            });
            setRevealNewStaffPass(false);
            setShowAddStaffForm(false);
        } catch {
            // Toast handled in mutation
        }
    };

    const handleSaveStaffEdit = async (e) => {
        e.preventDefault();
        if (!editingStaffRow) return;
        try {
            await onUpdateStaffAccount({
                userId: editingStaffRow.id,
                storeId: editingStaffRow.store_id,
                name: editingStaffRow.name,
                email: editingStaffRow.email,
                password: editingStaffRow.newPassword,
                phone: editingStaffRow.phone,
                isAdmin: editingStaffRow.isAdmin,
                isApproved: editingStaffRow.isApproved,
            });
            setEditingStaffRow(null);
        } catch {
            // Toast handled in mutation
        }
    };

    const getTabLabel = (id) => {
        if (id === 'staff') return `Staff (${staffUsers.length})`;
        if (id === 'modules') return `Pages (${allowedSet.size}/${ALL_STORE_PAGE_PATHS.length})`;
        return MODAL_TABS.find((t) => t.id === id)?.label || id;
    };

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
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isEditingDetails) {
                                        syncEditFormFromStore(store);
                                        setActiveTab('overview');
                                        setIsEditingDetails(true);
                                    } else {
                                        setIsEditingDetails(false);
                                    }
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                                    isEditingDetails
                                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
                                        : 'bg-lime-500/15 text-lime-400 border-lime-500/35 hover:bg-lime-500/25'
                                }`}
                            >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>{isEditingDetails ? 'Cancel Edit' : 'Edit Details'}</span>
                            </button>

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

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {MODAL_TABS.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => {
                                            setIsEditingDetails(false);
                                            setActiveTab(tab.id);
                                        }}
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                                            isActive
                                                ? 'bg-lime-500 text-slate-950 border-lime-400 shadow-sm font-black'
                                                : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                        <span>{getTabLabel(tab.id)}</span>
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

                <div className="owner-modal-scroll flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-900">
                    {isEditingDetails ? (
                        <form onSubmit={handleSaveDetails} className="space-y-6">
                            <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/85 border border-lime-500/35 space-y-4">
                                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                                    <h4 className="text-xs font-black uppercase tracking-wider text-lime-400 flex items-center gap-2">
                                        <KeyRound className="w-3.5 h-3.5" />
                                        <span>Store &amp; Owner Credentials (Editable)</span>
                                    </h4>
                                    <span className="text-[11px] text-slate-400">
                                        {owner ? `Owner User #${owner.id}` : 'Will create owner account if email is set'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Store Name <span className="text-rose-400">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={editValues.storeName}
                                            onChange={(e) =>
                                                setEditValues((p) => ({ ...p, storeName: e.target.value }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Storefront Slug
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.slug}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    slug: sanitizeSlug(e.target.value),
                                                }))
                                            }
                                            className={`${modalInputClass} font-mono`}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Contact Phone
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.phone}
                                            onChange={(e) =>
                                                setEditValues((p) => ({ ...p, phone: e.target.value }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Owner Name
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Owner full name"
                                            value={editValues.ownerName}
                                            onChange={(e) =>
                                                setEditValues((p) => ({ ...p, ownerName: e.target.value }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Owner Login Email
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="owner@store.com"
                                            value={editValues.ownerEmail}
                                            onChange={(e) =>
                                                setEditValues((p) => ({ ...p, ownerEmail: e.target.value }))
                                            }
                                            className={`${modalInputClass} font-mono`}
                                        />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-[11px] font-bold text-slate-300">
                                                Owner Password
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const pwd = generateStrongPassword(12);
                                                    setEditValues((p) => ({ ...p, ownerPassword: pwd }));
                                                    setRevealOwnerPass(true);
                                                }}
                                                className="text-[10px] font-bold text-lime-400 hover:underline cursor-pointer"
                                            >
                                                Generate
                                            </button>
                                        </div>
                                        <div className="relative flex items-center">
                                            <input
                                                type={revealOwnerPass ? 'text' : 'password'}
                                                placeholder="Enter new or updated password"
                                                value={editValues.ownerPassword}
                                                onChange={(e) =>
                                                    setEditValues((p) => ({
                                                        ...p,
                                                        ownerPassword: e.target.value,
                                                    }))
                                                }
                                                className={`${modalInputClass} pr-9 font-mono`}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setRevealOwnerPass((v) => !v)}
                                                className="absolute right-2 p-1 text-slate-400 hover:text-white cursor-pointer"
                                            >
                                                {revealOwnerPass ? (
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Eye className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-wider text-lime-400 flex items-center gap-2">
                                    <Palette className="w-3.5 h-3.5" />
                                    <span>Storefront &amp; Operating Details</span>
                                </h4>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Physical Address
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.physicalAddress}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    physicalAddress: e.target.value,
                                                }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Operating Hours
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.businessHours}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    businessHours: e.target.value,
                                                }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Brand Accent Color
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={
                                                    /^#[0-9A-Fa-f]{6}$/.test(editValues.brandColor)
                                                        ? editValues.brandColor
                                                        : '#6abf45'
                                                }
                                                onChange={(e) =>
                                                    setEditValues((p) => ({
                                                        ...p,
                                                        brandColor: e.target.value,
                                                    }))
                                                }
                                                className="h-9 w-10 rounded-xl bg-slate-900 border border-slate-700 p-0.5 cursor-pointer shrink-0"
                                            />
                                            <input
                                                type="text"
                                                value={editValues.brandColor}
                                                onChange={(e) =>
                                                    setEditValues((p) => ({
                                                        ...p,
                                                        brandColor: e.target.value,
                                                    }))
                                                }
                                                className={`${modalInputClass} font-mono`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Hero Tagline
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.heroTagline}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    heroTagline: e.target.value,
                                                }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Hero Title
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.heroTitle}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    heroTitle: e.target.value,
                                                }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            Facebook Page URL
                                        </label>
                                        <input
                                            type="text"
                                            value={editValues.facebookLink}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    facebookLink: e.target.value,
                                                }))
                                            }
                                            className={modalInputClass}
                                        />
                                    </div>

                                    <div className="sm:col-span-2 lg:col-span-3">
                                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                            About / Hero Subtitle
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={editValues.aboutContent}
                                            onChange={(e) =>
                                                setEditValues((p) => ({
                                                    ...p,
                                                    aboutContent: e.target.value,
                                                }))
                                            }
                                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/90 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        syncEditFormFromStore(store);
                                        setIsEditingDetails(false);
                                    }}
                                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingDetails}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                                >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>{isSavingDetails ? 'Saving...' : 'Save Store & Owner'}</span>
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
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
                                        <div className="flex items-center justify-between gap-2">
                                            <h4 className="text-xs font-black uppercase tracking-wider text-lime-400 flex items-center gap-2">
                                                <KeyRound className="w-3.5 h-3.5" />
                                                <span>Store Details &amp; Owner Credentials</span>
                                            </h4>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    syncEditFormFromStore(store);
                                                    setIsEditingDetails(true);
                                                }}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-lime-400 hover:underline cursor-pointer"
                                            >
                                                <Pencil className="w-3 h-3" />
                                                <span>Edit Name, Email &amp; Password</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                            <DetailField
                                                label="Store Name"
                                                value={store.name}
                                                copyKey="store-name"
                                                copiedField={copiedField}
                                                onCopy={copyValue}
                                            />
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
                                                            : 'Not set'}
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

                            {activeTab === 'staff' && (
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h4 className="text-xs font-black uppercase tracking-wider text-lime-400">
                                                Registered Store Accounts ({staffUsers.length})
                                            </h4>
                                            <p className="text-xs text-slate-400 mt-0.5">
                                                Create new staff logins for {store.name} or edit/reassign existing accounts.
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingStaffRow(null);
                                                setShowAddStaffForm((v) => !v);
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-xs font-black text-slate-950 cursor-pointer transition-colors"
                                        >
                                            <UserPlus className="w-3.5 h-3.5" />
                                            <span>{showAddStaffForm ? 'Close Form' : 'Add Staff Account'}</span>
                                        </button>
                                    </div>

                                    {showAddStaffForm && (
                                        <form
                                            onSubmit={handleCreateStaffSubmit}
                                            autoComplete="off"
                                            className="p-4 rounded-2xl bg-slate-950/90 border border-lime-500/35 space-y-3.5"
                                        >
                                            <div className="text-xs font-black uppercase tracking-wider text-lime-400">
                                                New Account for Store #{store.id} ({store.name})
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Full Name <span className="text-rose-400">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="e.g. Elena Reyes"
                                                        value={newStaffForm.name}
                                                        onChange={(e) =>
                                                            setNewStaffForm((p) => ({ ...p, name: e.target.value }))
                                                        }
                                                        className={modalInputClass}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Login Email <span className="text-rose-400">*</span>
                                                    </label>
                                                    <input
                                                        type="email"
                                                        required
                                                        placeholder="staff@store.com"
                                                        value={newStaffForm.email}
                                                        onChange={(e) =>
                                                            setNewStaffForm((p) => ({ ...p, email: e.target.value }))
                                                        }
                                                        className={`${modalInputClass} font-mono`}
                                                    />
                                                </div>

                                                <div>
                                                    <div className="flex items-center justify-between mb-1">
                                                        <label className="text-[11px] font-bold text-slate-300">
                                                            Password <span className="text-rose-400">*</span>
                                                        </label>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setNewStaffForm((p) => ({
                                                                    ...p,
                                                                    password: generateStrongPassword(10),
                                                                }));
                                                                setRevealNewStaffPass(true);
                                                            }}
                                                            className="text-[10px] font-bold text-lime-400 hover:underline cursor-pointer"
                                                        >
                                                            Generate
                                                        </button>
                                                    </div>
                                                    <div className="relative flex items-center">
                                                        <input
                                                            type={revealNewStaffPass ? 'text' : 'password'}
                                                            required
                                                            placeholder="Set password"
                                                            value={newStaffForm.password}
                                                            onChange={(e) =>
                                                                setNewStaffForm((p) => ({
                                                                    ...p,
                                                                    password: e.target.value,
                                                                }))
                                                            }
                                                            className={`${modalInputClass} pr-9 font-mono`}
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setRevealNewStaffPass((v) => !v)}
                                                            className="absolute right-2 p-1 text-slate-400 hover:text-white cursor-pointer"
                                                        >
                                                            {revealNewStaffPass ? (
                                                                <EyeOff className="w-3.5 h-3.5" />
                                                            ) : (
                                                                <Eye className="w-3.5 h-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Phone (Optional)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="0917 000 0000"
                                                        value={newStaffForm.phone}
                                                        onChange={(e) =>
                                                            setNewStaffForm((p) => ({ ...p, phone: e.target.value }))
                                                        }
                                                        className={modalInputClass}
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                <div className="flex items-center gap-4 text-xs text-slate-300">
                                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={newStaffForm.isAdmin}
                                                            onChange={(e) =>
                                                                setNewStaffForm((p) => ({
                                                                    ...p,
                                                                    isAdmin: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-slate-600 bg-slate-900 text-lime-500"
                                                        />
                                                        <span>Store Admin privilege</span>
                                                    </label>
                                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={newStaffForm.isApproved}
                                                            onChange={(e) =>
                                                                setNewStaffForm((p) => ({
                                                                    ...p,
                                                                    isApproved: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-slate-600 bg-slate-900 text-lime-500"
                                                        />
                                                        <span>Approved immediately</span>
                                                    </label>
                                                </div>

                                                <button
                                                    type="submit"
                                                    disabled={isCreatingStaff}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                                                >
                                                    <UserPlus className="w-3.5 h-3.5" />
                                                    <span>{isCreatingStaff ? 'Creating...' : 'Create Staff Account'}</span>
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {editingStaffRow && (
                                        <form
                                            onSubmit={handleSaveStaffEdit}
                                            className="p-4 rounded-2xl bg-slate-950/90 border border-sky-500/35 space-y-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-black uppercase tracking-wider text-sky-400">
                                                    Editing Account #{editingStaffRow.id}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingStaffRow(null)}
                                                    className="text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                                                >
                                                    Cancel
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Name <span className="text-rose-400">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        required
                                                        value={editingStaffRow.name}
                                                        onChange={(e) =>
                                                            setEditingStaffRow((p) => ({ ...p, name: e.target.value }))
                                                        }
                                                        className={modalInputClass}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Email <span className="text-rose-400">*</span>
                                                    </label>
                                                    <input
                                                        type="email"
                                                        required
                                                        value={editingStaffRow.email}
                                                        onChange={(e) =>
                                                            setEditingStaffRow((p) => ({ ...p, email: e.target.value }))
                                                        }
                                                        className={`${modalInputClass} font-mono`}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Assigned Store
                                                    </label>
                                                    <select
                                                        value={editingStaffRow.store_id}
                                                        onChange={(e) =>
                                                            setEditingStaffRow((p) => ({
                                                                ...p,
                                                                store_id: Number(e.target.value),
                                                            }))
                                                        }
                                                        className={modalInputClass}
                                                    >
                                                        {allStores.map((st) => (
                                                            <option key={st.id} value={st.id}>
                                                                #{st.id} — {st.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        New Password (leave blank to keep current)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Set new password..."
                                                        value={editingStaffRow.newPassword}
                                                        onChange={(e) =>
                                                            setEditingStaffRow((p) => ({
                                                                ...p,
                                                                newPassword: e.target.value,
                                                            }))
                                                        }
                                                        className={`${modalInputClass} font-mono`}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                        Phone
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={editingStaffRow.phone}
                                                        onChange={(e) =>
                                                            setEditingStaffRow((p) => ({ ...p, phone: e.target.value }))
                                                        }
                                                        className={modalInputClass}
                                                    />
                                                </div>

                                                <div className="flex items-end gap-4 pb-1 text-xs text-slate-300">
                                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={editingStaffRow.isAdmin}
                                                            onChange={(e) =>
                                                                setEditingStaffRow((p) => ({
                                                                    ...p,
                                                                    isAdmin: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-slate-600 bg-slate-900 text-lime-500"
                                                        />
                                                        <span>Admin</span>
                                                    </label>
                                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={editingStaffRow.isApproved}
                                                            onChange={(e) =>
                                                                setEditingStaffRow((p) => ({
                                                                    ...p,
                                                                    isApproved: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-slate-600 bg-slate-900 text-lime-500"
                                                        />
                                                        <span>Approved</span>
                                                    </label>
                                                </div>
                                            </div>

                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingStaffRow(null)}
                                                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={isUpdatingStaff}
                                                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                                                >
                                                    <Save className="w-3.5 h-3.5" />
                                                    <span>{isUpdatingStaff ? 'Saving...' : 'Save Account'}</span>
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {staffUsers.length === 0 ? (
                                        <div className="p-8 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-sm text-slate-400">
                                            No user accounts are registered under this store yet. Click &ldquo;Add Staff Account&rdquo; above to create one.
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950/70">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs sm:text-sm">
                                                    <thead className="bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                                    <tr>
                                                        <th className="px-4 py-3">User</th>
                                                        <th className="px-4 py-3">Email &amp; Phone</th>
                                                        <th className="px-4 py-3">Password</th>
                                                        <th className="px-4 py-3">Role &amp; Status</th>
                                                        <th className="px-4 py-3 text-right">Actions</th>
                                                    </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-800/80">
                                                    {staffUsers.map((u) => {
                                                        const isUserAdmin = Boolean(
                                                            u.isadmin || u.isAdmin || u.is_admin
                                                        );
                                                        const staffPwd = u.password_plain || u.password || '';
                                                        const isRevealed = revealedStaffPassIds.has(u.id);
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
                                                                        <div>
                                                                            <div>{u.name || `User #${u.id}`}</div>
                                                                            <div className="text-[10px] text-slate-500 font-normal">
                                                                                Added {formatManilaDateTime(u.dateadded)}
                                                                            </div>
                                                                        </div>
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
                                                                <td className="px-4 py-3 font-mono text-xs">
                                                                    {staffPwd ? (
                                                                        <div className="inline-flex items-center gap-1">
                                                                            <span className="text-slate-200">
                                                                                {isRevealed ? staffPwd : '••••••••'}
                                                                            </span>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => toggleStaffPasswordReveal(u.id)}
                                                                                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                                                                                title={isRevealed ? 'Hide password' : 'Show password'}
                                                                            >
                                                                                {isRevealed ? (
                                                                                    <EyeOff className="w-3.5 h-3.5" />
                                                                                ) : (
                                                                                    <Eye className="w-3.5 h-3.5" />
                                                                                )}
                                                                            </button>
                                                                        </div>
                                                                    ) : (
                                                                        <span className="text-slate-500 italic">—</span>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    <div className="flex flex-col gap-1">
                                                                        <span
                                                                            className={`w-fit px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                                                                isUserAdmin
                                                                                    ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                                                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                                                                            }`}
                                                                        >
                                                                            {isUserAdmin ? 'Owner / Admin' : 'Staff'}
                                                                        </span>
                                                                        <span className="text-[11px] font-bold">
                                                                            {u.is_approved === false ? (
                                                                                <span className="text-amber-400">
                                                                                    Pending Approval
                                                                                </span>
                                                                            ) : (
                                                                                <span className="text-emerald-400">
                                                                                    Approved
                                                                                </span>
                                                                            )}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3 text-right">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setShowAddStaffForm(false);
                                                                            setEditingStaffRow({
                                                                                id: u.id,
                                                                                store_id: Number(u.store_id) || Number(store.id),
                                                                                name: u.name || '',
                                                                                email: u.email || '',
                                                                                phone: u.phone || '',
                                                                                newPassword: '',
                                                                                isAdmin: isUserAdmin,
                                                                                isApproved: u.is_approved !== false,
                                                                            });
                                                                        }}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                                                                    >
                                                                        <Pencil className="w-3 h-3 text-sky-400" />
                                                                        <span>Edit</span>
                                                                    </button>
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
                        </>
                    )}
                </div>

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