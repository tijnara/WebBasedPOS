// src/components/dashboard/LandingAndLocationSections.jsx
import React from 'react';
import { Input, Label, Textarea } from '../ui';
import { Layers, Droplets, MapPin, ChevronDown } from 'lucide-react';

export default function LandingAndLocationSections({
                                                       formData = {},
                                                       servicesData = [],
                                                       openSections = {},
                                                       toggleSection,
                                                       previewTdsText,
                                                       isDemo,
                                                       onInputChange,
                                                       onServiceChange
                                                   }) {
    const safeServices = Array.isArray(servicesData) ? servicesData : [];

    return (
        <>
            <section
                id="tour-ps-banner-services"
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
                <button
                    type="button"
                    onClick={() => toggleSection?.('bannerAndServices')}
                    aria-expanded={Boolean(openSections.bannerAndServices)}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0">
                            <Layers className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                3. Landing Banner, Prices &amp; Services
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                Headline, TDS &amp; price pills, and the 4 service cards ({safeServices.length} items)
                            </p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
            <span>{openSections.bannerAndServices ? 'Hide' : 'Edit'}</span>
            <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                    openSections.bannerAndServices ? 'rotate-180' : ''
                }`}
            />
          </span>
                </button>

                {openSections.bannerAndServices && (
                    <div className="p-4 sm:p-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Main Headline
                                </Label>
                                <Input
                                    name="hero_title"
                                    value={formData.hero_title || ''}
                                    onChange={onInputChange}
                                    placeholder="Your Family's Health, Flowing Crystal Clear from Seaside."
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>

                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Short Subheadline
                                </Label>
                                <Input
                                    name="hero_subtitle"
                                    value={formData.hero_subtitle || ''}
                                    onChange={onInputChange}
                                    placeholder="Reverse osmosis and UV-purified refilling with warm local service."
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <Droplets className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Water Purity &amp; Jug Price Badges
                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/25 font-bold">
                    {previewTdsText || `TDS: ${formData.tds_reading || '002 PPM'}`}
                  </span>
                                    <span className="px-2.5 py-0.5 rounded-lg bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-300 font-black">
                    {formData.jug_price_range || '₱20-₱30 / Jug'}
                  </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                        Water Reading (TDS)
                                    </Label>
                                    <Input
                                        name="tds_reading"
                                        value={formData.tds_reading || ''}
                                        onChange={onInputChange}
                                        placeholder="002 PPM"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs sm:text-sm font-mono font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                    />
                                </div>

                                <div>
                                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                        Jug Price Label
                                    </Label>
                                    <Input
                                        name="jug_price_range"
                                        value={formData.jug_price_range || ''}
                                        onChange={onInputChange}
                                        placeholder="₱20-₱30 / Jug"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                    />
                                </div>

                                <div>
                                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                        Short Tagline
                                    </Label>
                                    <Input
                                        name="hero_tagline"
                                        value={formData.hero_tagline || ''}
                                        onChange={onInputChange}
                                        placeholder="Low-TDS Pure Water • Sealed Refills"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs sm:text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                    />
                                </div>
                            </div>

                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Displays your latest daily TDS check (PNSDW RO product water benchmark is ≤ 10 mg/L) and container refill rate on the landing page.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Services Section Title
                                </Label>
                                <Input
                                    name="services_title"
                                    value={formData.services_title || ''}
                                    onChange={onInputChange}
                                    placeholder="Our Refill & Supply Services"
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Services Section Subtitle
                                </Label>
                                <Input
                                    name="services_subtitle"
                                    value={formData.services_subtitle || ''}
                                    onChange={onInputChange}
                                    placeholder="Walk-in refills, doorstep delivery, sealed 5-gallon jugs, and tube ice."
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {safeServices.map((service, index) => (
                                <div
                                    key={service.id || index}
                                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-2.5"
                                >
                                    <div className="text-xs font-extrabold text-[#5f7d00] dark:text-lime-400">
                                        Service #{index + 1}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div>
                                            <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                                Name
                                            </Label>
                                            <Input
                                                value={service.title || ''}
                                                onChange={(e) => onServiceChange?.(index, 'title', e.target.value)}
                                                placeholder="Walk-In Refills"
                                                disabled={isDemo}
                                                className="h-9 mt-1 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                                Tag
                                            </Label>
                                            <Input
                                                value={service.badge || ''}
                                                onChange={(e) => onServiceChange?.(index, 'badge', e.target.value)}
                                                placeholder="In-Store"
                                                disabled={isDemo}
                                                className="h-9 mt-1 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                            Price / Rate
                                        </Label>
                                        <Input
                                            value={service.price || ''}
                                            onChange={(e) => onServiceChange?.(index, 'price', e.target.value)}
                                            placeholder="₱20 - ₱25"
                                            disabled={isDemo}
                                            className="h-9 mt-1 text-xs font-mono bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                            Description
                                        </Label>
                                        <Textarea
                                            value={service.description || ''}
                                            onChange={(e) => onServiceChange?.(index, 'description', e.target.value)}
                                            rows={2}
                                            placeholder="Brief description of this service..."
                                            disabled={isDemo}
                                            className="mt-1 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            <section
                id="tour-ps-location-links"
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
                <button
                    type="button"
                    onClick={() => toggleSection?.('locationAndLinks')}
                    aria-expanded={Boolean(openSections.locationAndLinks)}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                4. Location, Hours &amp; Social Links
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                Open hours, address, Facebook/Messenger links, footer note, and map URL
                            </p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
            <span>{openSections.locationAndLinks ? 'Hide' : 'Edit'}</span>
            <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                    openSections.locationAndLinks ? 'rotate-180' : ''
                }`}
            />
          </span>
                </button>

                {openSections.locationAndLinks && (
                    <div className="p-4 sm:p-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Open Hours
                                </Label>
                                <Input
                                    name="business_hours"
                                    value={formData.business_hours || ''}
                                    onChange={onInputChange}
                                    placeholder="Monday - Saturday: 8:00 AM - 5:00 PM"
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Station Address
                                </Label>
                                <Input
                                    name="physical_address"
                                    value={formData.physical_address || ''}
                                    onChange={onInputChange}
                                    placeholder="Barangay Laois, Labrador, Pangasinan"
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Facebook Page Link
                                </Label>
                                <Input
                                    name="facebook_link"
                                    value={formData.facebook_link || ''}
                                    onChange={onInputChange}
                                    placeholder="https://facebook.com/..."
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                            <div>
                                <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                    Messenger Link
                                </Label>
                                <Input
                                    name="messenger_link"
                                    value={formData.messenger_link || ''}
                                    onChange={onInputChange}
                                    placeholder="https://m.me/..."
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                />
                            </div>
                        </div>

                        <div>
                            <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                About Note (Shown in Footer)
                            </Label>
                            <Textarea
                                name="about_content"
                                value={formData.about_content || ''}
                                onChange={onInputChange}
                                rows={3}
                                placeholder="Share how your station purifies deepwell water, sanitizes 5-gallon containers, and serves local households..."
                                disabled={isDemo}
                                className="w-full mt-1 text-xs sm:text-sm p-3 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                            />
                        </div>

                        <div>
                            <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                                Google Map Embed Link
                            </Label>
                            <Input
                                name="location_embed"
                                value={formData.location_embed || ''}
                                onChange={onInputChange}
                                placeholder="https://www.google.com/maps/embed?pb=..."
                                disabled={isDemo}
                                className="h-10 mt-1 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                            />
                        </div>
                    </div>
                )}
            </section>
        </>
    );
}