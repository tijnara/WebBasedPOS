// src/components/owner/StoreOverviewTab.jsx
import React, { useState } from 'react';
import {
    Users,
    Package,
    UserCheck,
    Receipt,
    KeyRound,
    Pencil,
    Eye,
    EyeOff,
    Check,
    Copy,
    ExternalLink,
} from 'lucide-react';
import DetailField from './DetailField';
import { APPLE_GREEN_HEX, GoogleOperatingHoursGrid } from './operatingHoursUtils';
import { buildGoogleMapsUrl } from './AddressMapPicker';

export default function StoreOverviewTab({
                                             store,
                                             owner,
                                             settings,
                                             staffUsers = [],
                                             counts,
                                             countsLoading,
                                             ownerPassword,
                                             brandColor = APPLE_GREEN_HEX,
                                             copiedField,
                                             onCopy,
                                             onStartEditDetails,
                                             onSelectBrandingTab,
                                         }) {
    const [revealOwnerPass, setRevealOwnerPass] = useState(false);

    return (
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
                        <Users className="w-5 h-5" style={{ color: brandColor }} />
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
                    <h4
                        style={{ color: brandColor }}
                        className="text-xs font-black uppercase tracking-wider flex items-center gap-2"
                    >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Store Details &amp; Owner Credentials</span>
                    </h4>
                    <button
                        type="button"
                        onClick={onStartEditDetails}
                        style={{ color: brandColor }}
                        className="inline-flex items-center gap-1 text-xs font-bold hover:underline cursor-pointer"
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
                        onCopy={onCopy}
                        accentColor={brandColor}
                    />
                    <DetailField
                        label="Owner Full Name"
                        value={owner?.name}
                        copyKey="owner-name"
                        copiedField={copiedField}
                        onCopy={onCopy}
                        accentColor={brandColor}
                    />
                    <DetailField
                        label="Owner Login Email"
                        value={owner?.email || settings?.email}
                        mono
                        copyKey="owner-email"
                        copiedField={copiedField}
                        onCopy={onCopy}
                        accentColor={brandColor}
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
                                        title={revealOwnerPass ? 'Hide password' : 'Reveal password'}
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
                                        onClick={() => onCopy('owner-pass', ownerPassword)}
                                        title="Copy password"
                                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                                    >
                                        {copiedField === 'owner-pass' ? (
                                            <Check className="w-3.5 h-3.5" style={{ color: brandColor }} />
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
                        onCopy={onCopy}
                        accentColor={brandColor}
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

            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/90 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Address &amp; Operating Schedule
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-white truncate">
                            {settings.physical_address || 'No physical address set'}
                        </p>
                        {buildGoogleMapsUrl(settings.physical_address) && (
                            <a
                                href={buildGoogleMapsUrl(settings.physical_address)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: brandColor }}
                                className="inline-flex items-center gap-1 text-xs font-bold hover:underline shrink-0"
                            >
                                <span>Google Maps</span>
                                <ExternalLink className="w-3 h-3" />
                            </a>
                        )}
                    </div>
                    <div className="pt-1 max-w-xl">
                        <GoogleOperatingHoursGrid
                            rawHours={settings.business_hours}
                            accentColor={brandColor}
                        />
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onSelectBrandingTab}
                    style={{ color: brandColor }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold border border-slate-700 shrink-0 cursor-pointer"
                >
                    View Full Branding →
                </button>
            </div>
        </div>
    );
}