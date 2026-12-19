// src/components/landing/Location.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';
import AnimatedLandingIcon from './AnimatedLandingIcon';

const DEFAULT_EMBED_URL =
    'https://www.google.com/maps?q=16.0432862,120.1322205+(SEASIDE+Water+Refilling+Station)&z=16&output=embed';

function isAllowedGoogleMapsHost(hostname) {
    const host = String(hostname || '').toLowerCase();
    return (
        host === 'www.google.com' ||
        host === 'google.com' ||
        host === 'maps.google.com' ||
        host.endsWith('.google.com')
    );
}

function resolveSafeMapEmbedUrl(rawValue, fallbackAddress) {
    const fallbackQueryUrl = `https://www.google.com/maps?q=${encodeURIComponent(
        `SEASIDE Water Refilling Station, ${fallbackAddress || 'Laois, Labrador, Pangasinan'}`
    )}&z=16&output=embed`;

    if (!rawValue || typeof rawValue !== 'string') {
        return DEFAULT_EMBED_URL;
    }

    let candidate = rawValue.trim();

    const iframeMatch = candidate.match(/src=["']([^"']+)["']/i);
    if (iframeMatch?.[1]) {
        candidate = iframeMatch[1].trim();
    }

    if (candidate.startsWith('//')) {
        candidate = `https:${candidate}`;
    }

    const coordMatch = candidate.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch) {
        const [, lat, lng] = coordMatch;
        return `https://www.google.com/maps?q=${lat},${lng}+(SEASIDE+Water+Refilling+Station)&z=16&output=embed`;
    }

    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'https:' || !isAllowedGoogleMapsHost(parsed.hostname)) {
            return fallbackQueryUrl;
        }

        const isEmbedPath = parsed.pathname.startsWith('/maps/embed');
        const isOutputEmbed = parsed.searchParams.get('output') === 'embed';
        if (isEmbedPath || isOutputEmbed) {
            return parsed.toString();
        }
    } catch {
        return fallbackQueryUrl;
    }

    return fallbackQueryUrl;
}

export default function Location({ settings }) {
    const darkMode = useStore((s) => s.darkMode);
    const [hoverRow, setHoverRow] = useState(-1);
    const [rowTick, setRowTick] = useState(0);
    const [iframeFailed, setIframeFailed] = useState(false);

    const physicalAddress = settings?.physical_address || 'Barangay Laois, Labrador, 2402 Pangasinan';
    const businessHours = settings?.business_hours || 'Mon - Sat: 8:00 AM - 5:00 PM';
    const phone = settings?.contact_number || '+63 960 219 6388';
    const cleanPhoneHref = `tel:${phone.replace(/[^0-9+]/g, '')}`;

    const googleMapsEmbedUrl = useMemo(
        () => resolveSafeMapEmbedUrl(settings?.location_embed, physicalAddress),
        [settings?.location_embed, physicalAddress]
    );

    useEffect(() => {
        setIframeFailed(false);
    }, [googleMapsEmbedUrl]);

    const directionsUrl = useMemo(() => {
        const q = encodeURIComponent(
            `${settings?.business_name || 'SEASIDE'} Water Refilling Station, ${physicalAddress}`
        );
        return `https://www.google.com/maps/search/?api=1&query=${q}`;
    }, [settings?.business_name, physicalAddress]);

    const iconStroke = darkMode ? '#a3d100' : '#659000';

    return (
        <motion.section
            id="location"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6 }}
            className="scroll-mt-24 py-12 lg:py-16 relative overflow-hidden"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-lime-50 dark:bg-slate-900/80 border border-lime-200 dark:border-white/15 text-[#5f7d00] dark:text-[#a3d100] text-xs font-bold uppercase tracking-wider mb-4">
                        <AnimatedLandingIcon name="explore" size={16} strokeColor={iconStroke} loop />
                        Station Location &amp; Delivery
                    </div>
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Visit Our{' '}
                        <span className="bg-gradient-to-r from-[#8DB600] to-[#6abf45] bg-clip-text text-transparent">
                            Refilling Bay
                        </span>
                    </h2>
                    <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base font-medium mt-3">
                        Conveniently located in Barangay Laois, Labrador, Pangasinan. Drop by for walk-in container refills or schedule local doorstep delivery.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-5 min-w-0 flex flex-col justify-between p-6 sm:p-8 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm space-y-6">
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                    {settings?.business_name || 'Seaside'} Main Bay
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    PNSDW-Aligned • Sanitary Refilling &amp; Container Care
                                </p>
                            </div>

                            <div className="space-y-4 text-xs sm:text-sm">
                                <div
                                    onMouseEnter={() => {
                                        setHoverRow(0);
                                        setRowTick((t) => t + 1);
                                    }}
                                    onMouseLeave={() => setHoverRow(-1)}
                                    className="flex items-start gap-3.5"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#8DB600] flex items-center justify-center shrink-0 border border-lime-200 dark:border-lime-800/50">
                                        <AnimatedLandingIcon
                                            name="explore"
                                            size={18}
                                            strokeColor={iconStroke}
                                            triggerKey={hoverRow === 0 ? rowTick : 0}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="font-bold text-slate-900 dark:text-white block">Address</span>
                                        <span className="text-slate-600 dark:text-slate-300 break-words">{physicalAddress}</span>
                                    </div>
                                </div>

                                <div
                                    onMouseEnter={() => {
                                        setHoverRow(1);
                                        setRowTick((t) => t + 1);
                                    }}
                                    onMouseLeave={() => setHoverRow(-1)}
                                    className="flex items-start gap-3.5"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#8DB600] flex items-center justify-center shrink-0 border border-lime-200 dark:border-lime-800/50">
                                        <AnimatedLandingIcon
                                            name="clock"
                                            size={18}
                                            strokeColor={iconStroke}
                                            triggerKey={hoverRow === 1 ? rowTick : 0}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="font-bold text-slate-900 dark:text-white block">Operating Hours</span>
                                        <span className="text-slate-600 dark:text-slate-300 break-words">{businessHours}</span>
                                    </div>
                                </div>

                                <div
                                    onMouseEnter={() => {
                                        setHoverRow(2);
                                        setRowTick((t) => t + 1);
                                    }}
                                    onMouseLeave={() => setHoverRow(-1)}
                                    className="flex items-start gap-3.5"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#8DB600] flex items-center justify-center shrink-0 border border-lime-200 dark:border-lime-800/50">
                                        <AnimatedLandingIcon
                                            name="phone"
                                            size={18}
                                            strokeColor={iconStroke}
                                            triggerKey={hoverRow === 2 ? rowTick : 0}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="font-bold text-slate-900 dark:text-white block">
                                            Phone &amp; Delivery Line
                                        </span>
                                        <a
                                            href={cleanPhoneHref}
                                            className="text-slate-600 dark:text-slate-300 hover:text-[#659000] dark:hover:text-[#a3d100] transition-colors"
                                        >
                                            {phone}
                                        </a>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-white/10">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                                    Doorstep Delivery Coverage
                                </span>
                                <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {['Laois', 'Poblacion', 'Uyong', 'Dulig', 'Bolo', 'San Jose'].map((brgy) => (
                                        <span
                                            key={brgy}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10"
                                        >
                                            <AnimatedLandingIcon
                                                name="checkmark"
                                                size={14}
                                                strokeColor={iconStroke}
                                            />
                                            {brgy}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-sm shadow-sm transition-all duration-200 active:scale-95 group"
                        >
                            <AnimatedLandingIcon name="explore" size={18} strokeColor="#ffffff" />
                            <span>Get Directions in Google Maps</span>
                        </a>
                    </div>

                    <div className="lg:col-span-7 min-w-0 rounded-3xl overflow-hidden border border-slate-200/90 dark:border-white/10 shadow-md bg-white dark:bg-slate-900 h-[340px] sm:h-[420px] lg:h-full lg:min-h-[460px] relative">
                        {iframeFailed ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    Map preview unavailable in this browser frame.
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                                    {physicalAddress}
                                </p>
                                <a
                                    href={directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold"
                                >
                                    Open in Google Maps
                                </a>
                            </div>
                        ) : (
                            <iframe
                                src={googleMapsEmbedUrl}
                                className="w-full h-full block border-0"
                                allowFullScreen
                                loading="eager"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="Station Location"
                                onError={() => setIframeFailed(true)}
                            />
                        )}
                    </div>
                </div>
            </div>
        </motion.section>
    );
}