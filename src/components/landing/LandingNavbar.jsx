// src/components/landing/LandingNavbar.jsx
import React from 'react';
import Link from 'next/link';
import AnimatedLandingIcon from './AnimatedLandingIcon';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { useStore } from '../../store/useStore';

export default function LandingNavbar({
                                          activeCard,
                                          onToggleContact,
                                          darkMode,
                                          toggleDarkMode,
                                          isLoading = false,
                                          isDemo: propIsDemo
                                      }) {
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const isDemo = Boolean(propIsDemo ?? storeIsDemo);
    const showLoader = Boolean(isLoading && !isDemo);
    const isContactActive = activeCard === 'contact';

    return (
        <header className="relative z-30 w-full max-w-7xl mx-auto px-3 pt-2.5 pb-1 sm:px-6 sm:py-3.5 lg:px-12 bg-transparent">
            {/* Primary Single-Row Navigation Bar */}
            <nav
                aria-label="Primary Navigation"
                className="flex items-center justify-between gap-2 w-full min-w-0 bg-transparent"
            >
                {/* Seaside Brand Badge & Wordmark */}
                <div className="group relative flex items-center gap-2 sm:gap-3 font-extrabold text-base sm:text-xl lg:text-2xl tracking-tight select-none seaside-brand-enter shrink-0">
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-2xl border-2 border-[#8DB600]/60 dark:border-[#a3d100]/60 seaside-brand-ripple"
                    />

                    <div className="relative w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-2xl bg-white/70 dark:bg-sky-950/45 backdrop-blur-xl border border-white/90 dark:border-sky-300/25 p-1 sm:p-1.5 flex items-center justify-center overflow-hidden shrink-0 seaside-tile-glow shadow-[0_8px_22px_rgba(6,182,212,0.14)] dark:shadow-[0_8px_22px_rgba(0,0,0,0.4)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 seaside-brand-sheen"
                        />
                        <img
                            src="/seaside.png"
                            alt="Seaside Logo"
                            width={36}
                            height={36}
                            decoding="async"
                            className="relative z-10 w-full h-full object-contain seaside-palm-breeze"
                        />
                    </div>

                    <div className="relative overflow-hidden seaside-wordmark-enter">
                        <span className="relative z-10 inline-block text-sky-950 dark:text-white font-black drop-shadow-sm tracking-tight">
                            Seaside
                        </span>
                    </div>
                </div>

                {/* Right Controls: Guest Pill, Guides, About, Contact, Theme Toggle */}
                <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 text-xs sm:text-sm font-semibold tracking-wide shrink-0">
                    {showLoader && (
                        <InlineWaterLoader
                            text=""
                            variant="neon-ring"
                            className="py-0 min-h-0"
                        />
                    )}

                    {/* Tablet/Desktop Guest Pill pointing toward About */}
                    <Link
                        href="/about"
                        className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/65 hover:bg-white/85 dark:bg-sky-950/45 dark:hover:bg-sky-950/70 backdrop-blur-md border border-white/85 dark:border-sky-300/25 hover:border-[#8DB600]/70 dark:hover:border-lime-400/50 shadow-[0_6px_20px_rgba(6,182,212,0.1)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-all duration-300 cursor-pointer"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] dark:bg-lime-400 animate-pulse shrink-0" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#5f7d00] dark:text-[#a3d100] whitespace-nowrap">
                            For Our Guests:
                        </span>
                        <span className="hidden xl:inline text-[11px] font-semibold text-sky-950/85 dark:text-sky-100/90 whitespace-nowrap">
                            Learn about Seaside Station
                        </span>
                        <span
                            aria-hidden="true"
                            className="text-xs font-black text-[#5f7d00] dark:text-[#a3d100] leading-none"
                        >
                            &rarr;
                        </span>
                    </Link>

                    <Link
                        href="/resources"
                        className="hidden sm:inline-flex items-center text-sky-950/85 hover:text-[#5f7d00] dark:text-sky-100/85 dark:hover:text-lime-300 transition-colors duration-200 cursor-pointer font-bold px-2.5 py-1 rounded-xl hover:bg-white/45 dark:hover:bg-sky-950/40 shrink-0"
                    >
                        Guides
                    </Link>

                    <Link
                        href="/about"
                        className="inline-flex items-center text-sky-950 hover:text-[#5f7d00] dark:text-white/90 dark:hover:text-lime-300 bg-white/55 hover:bg-white/85 dark:bg-sky-950/40 dark:hover:bg-sky-950/65 backdrop-blur-md border border-white/80 dark:border-lime-400/25 hover:border-[#8DB600]/70 shadow-sm transition-all duration-200 cursor-pointer font-bold px-2.5 sm:px-3 py-1 rounded-xl shrink-0"
                    >
                        About
                    </Link>

                    <button
                        type="button"
                        onClick={onToggleContact}
                        aria-pressed={isContactActive}
                        className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl font-bold transition-all duration-200 cursor-pointer outline-none shrink-0 ${
                            isContactActive
                                ? 'bg-[#8DB600]/20 dark:bg-[#8DB600]/25 text-[#4d6600] dark:text-lime-300 border border-[#8DB600]/50 shadow-sm'
                                : 'text-sky-950/90 hover:text-[#5f7d00] dark:text-white/85 dark:hover:text-lime-300 hover:bg-white/45 dark:hover:bg-sky-950/40 border border-transparent'
                        }`}
                    >
                        <AnimatedLandingIcon
                            name={isContactActive ? 'lock' : 'mail'}
                            size={15}
                            strokeColor="currentColor"
                        />
                        <span>{isContactActive ? 'Login' : 'Contact'}</span>
                    </button>

                    {typeof toggleDarkMode === 'function' && (
                        <button
                            type="button"
                            onClick={toggleDarkMode}
                            className="p-1.5 sm:p-2 rounded-xl bg-white/65 hover:bg-white/90 dark:bg-sky-950/45 dark:hover:bg-sky-950/70 border border-white/85 dark:border-sky-300/25 text-sky-950 dark:text-sky-100 shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                            aria-label="Toggle color theme"
                        >
                            {darkMode ? (
                                <AnimatedLandingIcon name="sun" size={16} strokeColor="#fbbf24" />
                            ) : (
                                <AnimatedLandingIcon name="moon" size={16} strokeColor="#0c4a6e" />
                            )}
                        </button>
                    )}
                </div>
            </nav>

            {/* Mobile-First Guest Callout Row pointing to the About link */}
            <div className="flex md:hidden items-center justify-center mt-1.5 w-full">
                <Link
                    href="/about"
                    className="inline-flex items-center justify-between gap-2 px-3 py-1 rounded-full bg-white/65 dark:bg-sky-950/50 backdrop-blur-md border border-white/85 dark:border-sky-300/25 shadow-sm max-w-full"
                >
                    <span className="flex items-center gap-1.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] dark:bg-lime-400 animate-pulse shrink-0" />
                        <span className="text-[9px] font-black uppercase tracking-wider text-[#5f7d00] dark:text-[#a3d100] shrink-0">
                            For Our Guests:
                        </span>
                        <span className="text-[10px] font-semibold text-sky-950/90 dark:text-sky-100/90 truncate">
                            Learn about Seaside Station
                        </span>
                    </span>
                    <span
                        aria-hidden="true"
                        className="text-[11px] font-black text-[#5f7d00] dark:text-[#a3d100] shrink-0"
                    >
                        &rarr; About
                    </span>
                </Link>
            </div>
        </header>
    );
}