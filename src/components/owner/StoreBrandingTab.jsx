// src/components/owner/StoreBrandingTab.jsx
import React from 'react';
import { Clock } from 'lucide-react';
import DetailField from './DetailField';
import { GoogleOperatingHoursGrid } from './operatingHoursUtils';
import { buildGoogleMapsUrl } from './AddressMapPicker';

export default function StoreBrandingTab({
    store,
    settings,
    brandColor,
    copiedField,
    onCopy,
}) {
    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <DetailField
                    label="Public Business Name"
                    value={settings.business_name || store.name}
                    copiedField={copiedField}
                    onCopy={onCopy}
                    accentColor={brandColor}
                />
                <DetailField
                    label="Storefront URL Slug"
                    value={store.slug ? `/?store=${store.slug}` : null}
                    mono
                    copyKey="slug-copy"
                    copiedField={copiedField}
                    onCopy={onCopy}
                    accentColor={brandColor}
                />
                <DetailField
                    label="Hero Tagline Badge"
                    value={settings.hero_tagline}
                    copiedField={copiedField}
                    onCopy={onCopy}
                    accentColor={brandColor}
                />
                <DetailField
                    label="Landing Hero Title"
                    value={settings.hero_title}
                    copiedField={copiedField}
                    onCopy={onCopy}
                    accentColor={brandColor}
                />
                <DetailField
                    label="Physical Station Address (Google Maps)"
                    value={settings.physical_address}
                    href={buildGoogleMapsUrl(settings.physical_address)}
                    copyKey="addr-copy"
                    copiedField={copiedField}
                    onCopy={onCopy}
                    accentColor={brandColor}
                />
                <DetailField
                    label="Facebook / Social Link"
                    value={settings.facebook_link}
                    href={settings.facebook_link || null}
                    copiedField={copiedField}
                    onCopy={onCopy}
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
    );
}
