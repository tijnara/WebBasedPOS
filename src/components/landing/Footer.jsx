// src/components/landing/Footer.jsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useStore } from '../../store/useStore';
import AnimatedLandingIcon from './AnimatedLandingIcon';

export default function Footer({ settings }) {
    const darkMode = useStore((s) => s.darkMode);
    const businessName = settings?.business_name || 'Seaside';
    const address = settings?.physical_address || 'Laois, Labrador, Pangasinan, Philippines';
    const phone = settings?.contact_number || '+63 960 219 6388';
    const email = settings?.email || 'seasidewrs@gmail.com';
    const aboutContent =
        settings?.about_content ||
        'Providing Labrador, Pangasinan and nearby communities with commercial 21-stage reverse osmosis drinking water, container sterilization, and doorstep delivery.';

    const iconStroke = darkMode ? '#a3e635' : '#8DB600';

    return (
        <footer className="bg-slate-100/90 dark:bg-slate-950 text-slate-600 dark:text-slate-400 pt-14 pb-8 border-t border-slate-200/90 dark:border-slate-800/80 relative z-20 transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* 4-Column Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-200 dark:border-slate-800">
                    {/* Brand Profile */}
                    <div className="lg:col-span-4 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 p-1 flex items-center justify-center shadow-xs border border-lime-400/40 dark:border-slate-700 shrink-0">
                                <Image
                                    src={settings?.logo_url || '/seaside.png'}
                                    alt="Seaside Logo"
                                    width={36}
                                    height={36}
                                    unoptimized={Boolean(settings?.logo_url)}
                                    className="object-contain"
                                />
                            </div>
                            <div>
                                <span className="text-lg font-black text-slate-900 dark:text-white block leading-tight">
                                    {businessName}
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-widest text-[#8DB600] dark:text-lime-400 block">
                                    Water Refilling Station
                                </span>
                            </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm whitespace-pre-line">
                            {aboutContent}
                        </p>

                        <div className="flex items-center gap-2 text-xs font-semibold text-[#8DB600] dark:text-lime-400 pt-1">
                            <AnimatedLandingIcon name="checkmark" size={18} strokeColor={iconStroke} loop />
                            <span>DOH Sanitary Standard Certified</span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="lg:col-span-2 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Navigation
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                            <li>
                                <Link href="/#services" className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors">
                                    Refill Services
                                </Link>
                            </li>
                            <li>
                                <Link href="/#why-choose" className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors">
                                    Why Choose Us
                                </Link>
                            </li>
                            <li>
                                <Link href="/#process" className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors">
                                    21-Stage Process
                                </Link>
                            </li>
                            <li>
                                <Link href="/#location" className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors">
                                    Station Location
                                </Link>
                            </li>
                            <li>
                                <Link href="/#contact" className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors">
                                    Inquire &amp; Order
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Resources */}
                    <div className="lg:col-span-3 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Health &amp; Hydration
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                            <li>
                                <Link
                                    href="/resources"
                                    className="inline-flex items-center gap-1.5 font-bold text-[#659000] dark:text-lime-400 hover:underline transition-colors"
                                >
                                    <span>Knowledge Hub</span>
                                    <span className="px-1.5 py-0.2 rounded-full bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400 text-[10px] font-extrabold uppercase tracking-wider">
                                        All Guides
                                    </span>
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/resources/benefits-of-21-stage-purified-water"
                                    className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors"
                                >
                                    Science of 21-Stage RO
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/resources/staying-hydrated-in-labrador-summer-tips"
                                    className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors"
                                >
                                    Hydration in Labrador Climate
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/resources/maintaining-your-water-containers-at-home"
                                    className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors"
                                >
                                    Water Jug Cleaning Guide
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/"
                                    className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors font-bold text-slate-800 dark:text-slate-200"
                                >
                                    Staff POS Login
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Station Direct Contacts */}
                    <div className="lg:col-span-3 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Labrador Station
                        </h4>
                        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                            <div className="flex items-start gap-2.5">
                                <AnimatedLandingIcon
                                    name="explore"
                                    size={18}
                                    strokeColor={iconStroke}
                                    className="mt-0.5"
                                />
                                <span>{address}</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <AnimatedLandingIcon name="phone" size={18} strokeColor={iconStroke} />
                                <span>{phone}</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <AnimatedLandingIcon name="mail" size={18} strokeColor={iconStroke} />
                                <span>{email}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Subfooter */}
                <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <p>© {new Date().getFullYear()} {businessName}. All rights reserved.</p>

                    <div className="flex flex-wrap items-center justify-center gap-4">
                        <nav aria-label="Legal" className="flex items-center gap-4 font-semibold text-slate-600 dark:text-slate-400">
                            <Link
                                href="/terms"
                                className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors"
                            >
                                Terms of Service
                            </Link>
                            <Link
                                href="/privacy"
                                className="hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors"
                            >
                                Privacy Policy
                            </Link>
                        </nav>

                        <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs select-none">
                            <span>tijnara</span>
                            <span className="text-sm">🫰</span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}