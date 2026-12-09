// src/components/owner/StoreFullDetailsModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    CheckCircle2,
    XCircle,
    Clock,
    Copy,
    Eye,
    EyeOff,
    KeyRound,
    LayoutGrid,
    SlidersHorizontal,
    X,
    ExternalLink,
    Users,
    Calendar,
    Palette,
    Pencil,
    Save,
    MapPin,
    Navigation,
    Search,
} from 'lucide-react';
import {
    useStoreOperationalCounts,
    ALL_STORE_PAGE_PATHS,
    isPendingStoreActivation,
} from '../../hooks/useStores';
import {
    formatManilaDateTime,
    sanitizeSlug,
    generateStrongPassword,
} from './ownerStoreUtils';
import {
    APPLE_GREEN_HEX,
    defaultWeeklySchedule,
    parseScheduleFromRaw,
    serializeScheduleToString,
    GoogleOperatingHoursGrid,
} from './operatingHoursUtils';
import AddressMapPicker, {
    DEFAULT_COORDS,
    buildGoogleMapsUrl,
    reverseGeocodeCoords,
    searchAddressCoords,
} from './AddressMapPicker';
import OperatingHoursEditor from './OperatingHoursEditor';
import StoreStaffTab from './StoreStaffTab';
import StoreOverviewTab from './StoreOverviewTab';
import StoreModulesTab from './StoreModulesTab';
import DetailField from './DetailField';

const MODAL_TABS = [
    { id: 'overview', label: 'Overview & Login', icon: KeyRound },
    { id: 'branding', label: 'Branding & Hours', icon: Palette },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'modules', label: 'Pages', icon: LayoutGrid },
];

const modalInputClass =
    'w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-700/90 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all';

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
    const [copiedField, setCopiedField] = useState(null);
    const [logoErr, setLogoErr] = useState(false);

    const [showMapPicker, setShowMapPicker] = useState(false);
    const [mapCoords, setMapCoords] = useState(DEFAULT_COORDS);
    const [mapSearchQuery, setMapSearchQuery] = useState('');
    const [isSearchingMap, setIsSearchingMap] = useState(false);

    const { data: counts, isLoading: countsLoading } = useStoreOperationalCounts(store?.id);

    const owner = store?.owner || null;
    const settings = store?.settings || {};
    const ownerPassword = owner?.password_plain || owner?.password || '';
    const brandColor =
        Number(store?.id) === 1
            ? APPLE_GREEN_HEX
            : store?.brand_color || owner?.color || APPLE_GREEN_HEX;

    const [editValues, setEditValues] = useState({
        storeName: '',
        slug: '',
        ownerName: '',
        ownerEmail: '',
        ownerPassword: '',
        phone: '',
        brandColor: APPLE_GREEN_HEX,
        physicalAddress: '',
        weeklySchedule: defaultWeeklySchedule(),
        heroTitle: '',
        heroTagline: '',
        aboutContent: '',
        facebookLink: '',
    });

    const syncEditFormFromStore = (targetStore) => {
        if (!targetStore) return;
        const stOwner = targetStore.owner || null;
        const stSettings = targetStore.settings || {};
        const resolvedColor =
            Number(targetStore.id) === 1
                ? APPLE_GREEN_HEX
                : targetStore.brand_color || stOwner?.color || APPLE_GREEN_HEX;

        setEditValues({
            storeName: targetStore.name || '',
            slug: targetStore.slug || '',
            ownerName: stOwner?.name || '',
            ownerEmail: stOwner?.email || stSettings?.email || '',
            ownerPassword: stOwner?.password_plain || stOwner?.password || '',
            phone: stOwner?.phone || stSettings?.contact_number || '',
            brandColor: resolvedColor,
            physicalAddress: stSettings?.physical_address || '',
            weeklySchedule: parseScheduleFromRaw(stSettings?.business_hours),
            heroTitle: stSettings?.hero_title || '',
            heroTagline: stSettings?.hero_tagline || '',
            aboutContent: stSettings?.about_content || stSettings?.hero_subtitle || '',
            facebookLink: stSettings?.facebook_link || '',
        });
        setMapSearchQuery(stSettings?.physical_address || '');
    };

    useEffect(() => {
        setActiveTab('overview');
        setIsEditingDetails(false);
        setShowMapPicker(false);
        setRevealOwnerPass(false);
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
    const isPending = isPendingStoreActivation(store, counts?.sales ?? store.sales_count);
    const staffUsers = Array.isArray(store.users) ? store.users : [];

    const storefrontUrl =
        store.slug && typeof window !== 'undefined'
            ? `${window.location.origin}/?store=${encodeURIComponent(store.slug)}`
            : null;

    const googleMapsHref = buildGoogleMapsUrl(
        isEditingDetails ? editValues.physicalAddress : settings.physical_address,
        showMapPicker ? mapCoords : null
    );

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

    const handleMapPinChange = async (nextCoords) => {
        setMapCoords(nextCoords);
        const foundAddress = await reverseGeocodeCoords(nextCoords.lat, nextCoords.lng);
        if (foundAddress) {
            setEditValues((p) => ({ ...p, physicalAddress: foundAddress }));
            setMapSearchQuery(foundAddress);
        }
    };

    const handleAddressSearch = async (e) => {
        e?.preventDefault?.();
        const query = mapSearchQuery || editValues.physicalAddress;
        if (!query.trim()) return;
        setIsSearchingMap(true);
        try {
            const match = await searchAddressCoords(query);
            if (match && !Number.isNaN(match.lat) && !Number.isNaN(match.lng)) {
                setMapCoords({ lat: match.lat, lng: match.lng });
                setEditValues((p) => ({ ...p, physicalAddress: match.displayName }));
                setMapSearchQuery(match.displayName);
                setShowMapPicker(true);
            }
        } finally {
            setIsSearchingMap(false);
        }
    };

    const handleUseCurrentLocation = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                setMapCoords(next);
                setShowMapPicker(true);
                const foundAddress = await reverseGeocodeCoords(next.lat, next.lng);
                if (foundAddress) {
                    setEditValues((p) => ({ ...p, physicalAddress: foundAddress }));
                    setMapSearchQuery(foundAddress);
                }
            },
            () => {
                // Ignore geolocation permission denial
            },
            { enableHighAccuracy: true }
        );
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
                businessHours: serializeScheduleToString(editValues.weeklySchedule),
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
                                        <span
                                            style={{ color: brandColor }}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-lime-500/15 border border-lime-500/30 px-2.5 py-0.5 rounded-full"
                                        >
                                            <CheckCircle2 className="w-3 h-3" /> Active
                                        </span>
                                    ) : isPending ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 rounded-full">
                                            <Clock className="w-3 h-3" /> Pending
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 rounded-full">
                                            <XCircle className="w-3 h-3" /> Suspended
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 flex-wrap">
                                    {store.slug ? (
                                        <span style={{ color: brandColor }} className="font-mono">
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
                                        style={
                                            isActive
                                                ? {
                                                    backgroundColor: brandColor,
                                                    borderColor: brandColor,
                                                }
                                                : undefined
                                        }
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                                            isActive
                                                ? 'text-slate-950 shadow-sm font-black'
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
                                    <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                                                <MapPin className="w-3.5 h-3.5" style={{ color: brandColor }} />
                                                <span>Physical Address (Map &amp; Google Maps)</span>
                                            </label>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowMapPicker((v) => !v)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-white cursor-pointer"
                                                >
                                                    <MapPin className="w-3 h-3" style={{ color: brandColor }} />
                                                    <span>{showMapPicker ? 'Hide Map' : 'Pick on Map'}</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={handleUseCurrentLocation}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                                                >
                                                    <Navigation className="w-3 h-3 text-sky-400" />
                                                    <span>Use Current Location</span>
                                                </button>

                                                {googleMapsHref && (
                                                    <a
                                                        href={googleMapsHref}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        style={{ color: brandColor }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold"
                                                    >
                                                        <span>Open in Google Maps</span>
                                                        <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={editValues.physicalAddress}
                                                onChange={(e) => {
                                                    setEditValues((p) => ({
                                                        ...p,
                                                        physicalAddress: e.target.value,
                                                    }));
                                                    setMapSearchQuery(e.target.value);
                                                }}
                                                placeholder="Search or enter station address..."
                                                className={modalInputClass}
                                            />
                                            <button
                                                type="button"
                                                onClick={handleAddressSearch}
                                                disabled={isSearchingMap}
                                                style={{ backgroundColor: brandColor }}
                                                className="h-9 px-3.5 rounded-xl text-xs font-black text-slate-950 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                                            >
                                                <Search className="w-3.5 h-3.5" />
                                                <span>{isSearchingMap ? 'Finding...' : 'Locate'}</span>
                                            </button>
                                        </div>

                                        {showMapPicker && (
                                            <AddressMapPicker
                                                coords={mapCoords}
                                                onSelectCoords={handleMapPinChange}
                                                accentColor={brandColor}
                                            />
                                        )}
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
                                                        : APPLE_GREEN_HEX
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

                                    <div className="sm:col-span-2 lg:col-span-3">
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

                                    <OperatingHoursEditor
                                        weeklySchedule={editValues.weeklySchedule}
                                        onChangeSchedule={(nextSchedule) =>
                                            setEditValues((p) => ({ ...p, weeklySchedule: nextSchedule }))
                                        }
                                        accentColor={brandColor}
                                    />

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
                                        setShowMapPicker(false);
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
                                <StoreOverviewTab
                                    store={store}
                                    owner={owner}
                                    settings={settings}
                                    staffUsers={staffUsers}
                                    counts={counts}
                                    countsLoading={countsLoading}
                                    ownerPassword={ownerPassword}
                                    brandColor={brandColor}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                    onStartEditDetails={() => {
                                        syncEditFormFromStore(store);
                                        setIsEditingDetails(true);
                                    }}
                                    onSelectBrandingTab={() => setActiveTab('branding')}
                                />
                            )}

                            {activeTab === 'branding' && (
                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <DetailField
                                            label="Public Business Name"
                                            value={settings.business_name || store.name}
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                        <DetailField
                                            label="Storefront URL Slug"
                                            value={store.slug ? `/?store=${store.slug}` : null}
                                            mono
                                            copyKey="slug-copy"
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                        <DetailField
                                            label="Hero Tagline Badge"
                                            value={settings.hero_tagline}
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                        <DetailField
                                            label="Landing Hero Title"
                                            value={settings.hero_title}
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                        <DetailField
                                            label="Physical Station Address (Google Maps)"
                                            value={settings.physical_address}
                                            href={buildGoogleMapsUrl(settings.physical_address)}
                                            copyKey="addr-copy"
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                        <DetailField
                                            label="Facebook / Social Link"
                                            value={settings.facebook_link}
                                            href={settings.facebook_link || null}
                                            copiedField={copiedField}
                                            onCopy={copyValue}
                                            accentColor={brandColor}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2.5">
                                            <span
                                                style={{ color: brandColor }}
                                                className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                                            >
                                                <Clock className="w-3.5 h-3.5" />
                                                <span>Operating Hours</span>
                                            </span>
                                            <GoogleOperatingHoursGrid
                                                rawHours={settings.business_hours}
                                                accentColor={brandColor}
                                            />
                                        </div>

                                        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2">
                                            <span
                                                style={{ color: brandColor }}
                                                className="text-[10px] font-bold uppercase tracking-wider block"
                                            >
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
                                <StoreStaffTab
                                    store={store}
                                    allStores={allStores}
                                    staffUsers={staffUsers}
                                    brandColor={brandColor}
                                    inputClass={modalInputClass}
                                    onCreateStaffAccount={onCreateStaffAccount}
                                    isCreatingStaff={isCreatingStaff}
                                    onUpdateStaffAccount={onUpdateStaffAccount}
                                    isUpdatingStaff={isUpdatingStaff}
                                />
                            )}

                            {activeTab === 'modules' && (
                                <StoreModulesTab
                                    store={store}
                                    allowedSet={allowedSet}
                                    isOwnerRoot={isOwnerRoot}
                                    brandColor={brandColor}
                                    onEditPages={onEditPages}
                                />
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