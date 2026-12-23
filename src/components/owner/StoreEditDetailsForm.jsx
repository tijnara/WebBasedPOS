// src/components/owner/StoreEditDetailsForm.jsx
import React, { useState } from 'react';
import {
    KeyRound,
    Eye,
    EyeOff,
    Search,
    Navigation,
    ExternalLink,
    Save,
} from 'lucide-react';
import { sanitizeSlug, generateStrongPassword } from './ownerStoreUtils';
import { APPLE_GREEN_HEX } from './operatingHoursUtils';
import AddressMapPicker from './AddressMapPicker';
import OperatingHoursEditor from './OperatingHoursEditor';

const modalInputClass =
    'w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-700/90 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-700/30 transition-all';

export default function StoreEditDetailsForm({
                                                 editValues,
                                                 setEditValues,
                                                 owner,
                                                 brandColor,
                                                 isSavingDetails,
                                                 onSubmit,
                                                 onCancel,
                                                 showMapPicker,
                                                 setShowMapPicker,
                                                 mapCoords,
                                                 mapSearchQuery,
                                                 setMapSearchQuery,
                                                 isSearchingMap,
                                                 onAddressSearch,
                                                 onMapPinChange,
                                                 onUseCurrentLocation,
                                                 googleMapsHref,
                                             }) {
    const [revealOwnerPass, setRevealOwnerPass] = useState(false);
    const activeAccent = /^#[0-9A-Fa-f]{6}$/.test(String(brandColor || '').trim())
        ? brandColor
        : APPLE_GREEN_HEX;

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            <div
                style={{ borderColor: `${activeAccent}55` }}
                className="p-4 sm:p-5 rounded-2xl bg-slate-950/85 border space-y-4"
            >
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <h4
                        style={{ color: activeAccent }}
                        className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                    >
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
                                style={{ color: activeAccent }}
                                className="text-[10px] font-bold hover:underline cursor-pointer"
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
                                className={`${modalInputClass} font-mono pr-8`}
                            />
                            <button
                                type="button"
                                onClick={() => setRevealOwnerPass((v) => !v)}
                                aria-label={revealOwnerPass ? 'Hide password' : 'Show password'}
                                title={revealOwnerPass ? 'Hide password' : 'Show password'}
                                className="absolute right-2 text-slate-400 hover:text-white cursor-pointer"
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

            <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3">
                    Branding, Public Address &amp; Operating Hours (Editable)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2 lg:col-span-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[11px] font-bold text-slate-300">
                                Station Physical Address
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowMapPicker((p) => !p)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                                >
                                    <span>{showMapPicker ? 'Hide Map Picker' : 'Pick on Map'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={onUseCurrentLocation}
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
                                        style={{ color: activeAccent }}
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
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        onAddressSearch?.(e);
                                    }
                                }}
                                placeholder="Search or enter station address..."
                                className={modalInputClass}
                            />
                            <button
                                type="button"
                                onClick={onAddressSearch}
                                disabled={isSearchingMap}
                                style={{ backgroundColor: activeAccent }}
                                className="h-9 px-3.5 rounded-xl text-xs font-black text-slate-950 inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                            >
                                <Search className="w-3.5 h-3.5" />
                                <span>{isSearchingMap ? 'Finding...' : 'Locate'}</span>
                            </button>
                        </div>

                        {showMapPicker && (
                            <AddressMapPicker
                                coords={mapCoords}
                                onSelectCoords={onMapPinChange}
                                accentColor={activeAccent}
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
                        accentColor={activeAccent}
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
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/90 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-500"
                        />
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSavingDetails}
                    style={{ backgroundColor: activeAccent }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl hover:opacity-95 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingDetails ? 'Saving...' : 'Save Store & Owner'}</span>
                </button>
            </div>
        </form>
    );
}