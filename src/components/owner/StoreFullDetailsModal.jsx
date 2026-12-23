// src/components/owner/StoreFullDetailsModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Calendar,
    CheckCircle2,
    XCircle,
    Clock,
    Copy,
    KeyRound,
    LayoutGrid,
    SlidersHorizontal,
    X,
    ExternalLink,
    Users,
    Palette,
    Pencil,
} from 'lucide-react';
import {
    useStoreOperationalCounts,
    ALL_STORE_PAGE_PATHS,
    isPendingStoreActivation,
} from '../../hooks/useStores';
import { formatManilaDateTime } from './ownerStoreUtils';
import {
    APPLE_GREEN_HEX,
    defaultWeeklySchedule,
    parseScheduleFromRaw,
    serializeScheduleToString,
} from './operatingHoursUtils';
import {
    DEFAULT_COORDS,
    buildGoogleMapsUrl,
    reverseGeocodeCoords,
    searchAddressCoords,
} from './AddressMapPicker';
import StoreStaffTab from './StoreStaffTab';
import StoreOverviewTab from './StoreOverviewTab';
import StoreModulesTab from './StoreModulesTab';
import StoreBrandingTab from './StoreBrandingTab';
import StoreEditDetailsForm from './StoreEditDetailsForm';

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
        navigator.clipboard?.writeText?.(String(text)).catch(() => {});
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

                        <div className="hidden xl:flex items-center gap-2 text-[11px] font-bold text-slate-300 shrink-0 tabular-nums">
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
                        <StoreEditDetailsForm
                            editValues={editValues}
                            setEditValues={setEditValues}
                            owner={owner}
                            brandColor={brandColor}
                            isSavingDetails={isSavingDetails}
                            onSubmit={handleSaveDetails}
                            onCancel={() => {
                                syncEditFormFromStore(store);
                                setShowMapPicker(false);
                                setIsEditingDetails(false);
                            }}
                            showMapPicker={showMapPicker}
                            setShowMapPicker={setShowMapPicker}
                            mapCoords={mapCoords}
                            mapSearchQuery={mapSearchQuery}
                            setMapSearchQuery={setMapSearchQuery}
                            isSearchingMap={isSearchingMap}
                            onAddressSearch={handleAddressSearch}
                            onMapPinChange={handleMapPinChange}
                            onUseCurrentLocation={handleUseCurrentLocation}
                            googleMapsHref={googleMapsHref}
                        />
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
                                <StoreBrandingTab
                                    store={store}
                                    settings={settings}
                                    brandColor={brandColor}
                                    copiedField={copiedField}
                                    onCopy={copyValue}
                                />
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