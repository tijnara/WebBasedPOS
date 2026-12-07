// src/components/landing/Footer.jsx
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useStore } from '../../store/useStore';
import AnimatedLandingIcon from './AnimatedLandingIcon';

const FALLBACK_LIGHT_ACCENT = '#6abf45';
const FALLBACK_DARK_ACCENT = '#a3e635';

function readComputedAccent(darkMode) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return darkMode ? FALLBACK_DARK_ACCENT : FALLBACK_LIGHT_ACCENT;
    }
    const styles = getComputedStyle(document.documentElement);
    const varName = darkMode ? '--store-accent' : '--store-accent-text';
    const val = (styles.getPropertyValue(varName) || styles.getPropertyValue('--store-accent') || '').trim();
    return val || (darkMode ? FALLBACK_DARK_ACCENT : FALLBACK_LIGHT_ACCENT);
}

export default function Footer({ settings, store }) {
    const darkMode = useStore((s) => s.darkMode);
    const [iconStroke, setIconStroke] = useState(() =>
        darkMode ? FALLBACK_DARK_ACCENT : FALLBACK_LIGHT_ACCENT
    );

    useEffect(() => {
        const syncColor = () => setIconStroke(readComputedAccent(darkMode));
        syncColor();

        if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
        const observer = new MutationObserver(syncColor);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['style', 'class'],
        });
        return () => observer.disconnect();
    }, [darkMode]);

    const businessName = store?.name || settings?.business_name || 'GoodLedger';
    const tagline = store?.tagline || settings?.hero_tagline || settings?.tagline || 'Water Refilling Station';
    const logoUrl = store?.logo_url || settings?.logo_url || '/logo-square.png';
    const isExternalLogo =
        typeof logoUrl === 'string' &&
        (logoUrl.startsWith('http') || logoUrl.startsWith('data:'));

    const address =
        store?.address || settings?.physical_address || 'Philippines';
    const phone = store?.contact_number || settings?.contact_number || '—';
    const email = store?.branding?.email || settings?.email || '—';
    const stationLabel =
        store?.branding?.stationLabel || settings?.station_label || `${businessName} Station`;
    const aboutContent =
        store?.branding?.aboutContent ||
        settings?.about_content ||
        `Providing ${address} and nearby communities with purified drinking water, container sanitization, and reliable doorstep delivery.`;

    const storeSlug = store?.slug || settings?.store_slug || null;
    const posLoginHref = storeSlug ? `/?store=${encodeURIComponent(storeSlug)}` : '/';

    const accentTextStyle = {
        color: darkMode
            ? 'var(--store-accent, #a3e635)'
            : 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    return (
        <footer className="bg-slate-100/90 dark:bg-slate-950 text-slate-600 dark:text-slate-400 pt-10 sm:pt-14 pb-[calc(3.25rem+env(safe-area-inset-bottom,0px))] sm:pb-12 border-t border-slate-200/90 dark:border-slate-800/80 relative z-20 transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Responsive Grid: Compact 2-col link row on mobile, 4-col on desktop */}
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-8 sm:gap-10 pb-8 sm:pb-12 border-b border-slate-200 dark:border-slate-800">
                    {/* Brand Profile (Full width on mobile) */}
                    <div className="col-span-2 lg:col-span-4 space-y-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                            <div
                                style={{
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.38)',
                                }}
                                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 p-1 flex items-center justify-center shadow-xs border shrink-0 overflow-hidden"
                            >
                                <Image
                                    src={logoUrl}
                                    alt={`${businessName} Logo`}
                                    width={36}
                                    height={36}
                                    unoptimized={isExternalLogo}
                                    className="object-contain"
                                />
                            </div>
                            <div className="min-w-0">
                                <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white block leading-tight truncate">
                                    {businessName}
                                </span>
                                <span
                                    style={accentTextStyle}
                                    className="text-[10px] font-black uppercase tracking-widest block truncate"
                                >
                                    {tagline}
                                </span>
                            </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md whitespace-pre-line">
                            {aboutContent}
                        </p>

                        <div
                            style={accentTextStyle}
                            className="flex items-center gap-2 text-xs font-semibold pt-0.5"
                        >
                            <AnimatedLandingIcon name="checkmark" size={18} strokeColor={iconStroke} loop />
                            <span>DOH Sanitary Standard Certified</span>
                        </div>
                    </div>

                    {/* Navigation (Half width on mobile) */}
                    <div className="col-span-1 lg:col-span-2 space-y-2.5 sm:space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Navigation
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                            <li>
                                <a href="#services" className="tenant-link-hover hover:underline transition-colors inline-block py-0.5">
                                    Refill Services
                                </a>
                            </li>
                            <li>
                                <a href="#why-choose" className="tenant-link-hover hover:underline transition-colors inline-block py-0.5">
                                    Why Choose Us
                                </a>
                            </li>
                            <li>
                                <a href="#process" className="tenant-link-hover hover:underline transition-colors inline-block py-0.5">
                                    Purification Process
                                </a>
                            </li>
                            <li>
                                <a href="#location" className="tenant-link-hover hover:underline transition-colors inline-block py-0.5">
                                    Station Location
                                </a>
                            </li>
                            <li>
                                <a href="#contact" className="tenant-link-hover hover:underline transition-colors inline-block py-0.5">
                                    Inquire &amp; Order
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Resources / Quick Access (Half width on mobile) */}
                    <div className="col-span-1 lg:col-span-3 space-y-2.5 sm:space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Quick Access
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                            <li>
                                <Link
                                    href={posLoginHref}
                                    style={accentTextStyle}
                                    className="hover:underline transition-colors font-bold inline-block py-0.5"
                                >
                                    Staff POS Portal
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Station Direct Contacts (Full width on mobile so long emails/addresses don't clip) */}
                    <div className="col-span-2 lg:col-span-3 space-y-2.5 sm:space-y-3 min-w-0">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
                            {stationLabel}
                        </h4>
                        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                            <div className="flex items-start gap-2.5 min-w-0">
                                <AnimatedLandingIcon
                                    name="explore"
                                    size={18}
                                    strokeColor={iconStroke}
                                    className="mt-0.5 shrink-0"
                                />
                                <span className="break-words leading-relaxed">{address}</span>
                            </div>
                            <div className="flex items-center gap-2.5 min-w-0">
                                <AnimatedLandingIcon
                                    name="phone"
                                    size={18}
                                    strokeColor={iconStroke}
                                    className="shrink-0"
                                />
                                <span className="truncate">{phone}</span>
                            </div>
                            <div className="flex items-center gap-2.5 min-w-0">
                                <AnimatedLandingIcon
                                    name="mail"
                                    size={18}
                                    strokeColor={iconStroke}
                                    className="shrink-0"
                                />
                                <span className="break-all">{email}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Subfooter */}
                <div className="pt-6 sm:pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left text-xs text-slate-500">
                    <p>© {new Date().getFullYear()} {businessName}. All rights reserved.</p>

                    <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs select-none">
                        <span>tijnara</span>
                        <span className="text-sm">🫰</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}