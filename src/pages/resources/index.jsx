// src/pages/resources/index.jsx
import React, { useState, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Search, X, Droplets, BookOpen, Sun, Moon } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { motion } from 'framer-motion';
import Footer from '../../components/landing/Footer';
import InlineWaterLoader from '../../components/ui/InlineWaterLoader';
import { useStore } from '../../store/useStore';

const SITE_URL = 'https://seasidepos.vercel.app';
const RESOURCES_CANONICAL_URL = `${SITE_URL}/resources`;
const RESOURCES_OG_IMAGE = `${SITE_URL}/seasideHD_.png`;
const RESOURCES_DESCRIPTION =
    "Educational guides on 21-stage water purification, laboratory testing, dispenser maintenance, and hydration from Seaside Purified Water.";

const SvgGradDefs = ({ gradId }) => (
    <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8DB600" />
            <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
    </defs>
);

const IconWrapper = ({ children, index = 0, size = 'md' }) => {
    const isLarge = size === 'lg';
    return (
        <div className="relative flex items-center justify-center shrink-0">
            <motion.div
                className={`absolute -bottom-2 ${
                    isLarge ? 'w-16 h-2.5' : 'w-12 h-2'
                } bg-black/15 dark:bg-black/45 rounded-[100%] blur-md`}
                animate={{ scale: [1, 0.72, 1], opacity: [0.3, 0.12, 0.3] }}
                transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: index * 0.15
                }}
            />
            <motion.div
                className={`${
                    isLarge ? 'w-24 h-24' : 'w-20 h-20'
                } rounded-full bg-white dark:bg-slate-800/95 border border-white/90 dark:border-sky-300/20 shadow-[inset_0_-8px_10px_rgba(0,0,0,0.05),inset_0_8px_15px_rgba(255,255,255,1),0_10px_30px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_-8px_12px_rgba(0,0,0,0.35),inset_0_4px_12px_rgba(186,230,253,0.12),0_12px_28px_rgba(0,0,0,0.45)] relative z-10 flex items-center justify-center`}
                animate={{ y: [0, -10, 0] }}
                transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: index * 0.15
                }}
                whileHover={{ scale: 1.08, rotateZ: 4 }}
            >
                <div
                    className={`${
                        isLarge ? 'scale-125' : 'scale-110'
                    } transform drop-shadow-[0_5px_5px_rgba(0,0,0,0.15)]`}
                >
                    {children}
                </div>
            </motion.div>
        </div>
    );
};

const DropletsIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path
            d="M24 4C24 4 10 20 10 32C10 39.7 16.3 46 24 46C31.7 46 38 39.7 38 32C38 20 24 4 24 4Z"
            fill={`url(#${gradId})`}
        />
        <path
            opacity="0.45"
            d="M20 28C16 32 16 38 24 38"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
        />
    </svg>
);

const ShieldIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path
            d="M24 4L8 10V22C8 33 24 44 24 44C24 44 40 33 40 22V10L24 4Z"
            fill={`url(#${gradId})`}
        />
        <path
            d="M18 24L22 28L30 20"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const SunIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <circle cx="24" cy="24" r="10" fill={`url(#${gradId})`} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect
                key={deg}
                x="22"
                y="4"
                width="4"
                height="8"
                rx="2"
                fill={`url(#${gradId})`}
                transform={`rotate(${deg} 24 24)`}
            />
        ))}
    </svg>
);

const IceIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <rect
            x="10"
            y="10"
            width="20"
            height="20"
            rx="4"
            fill={`url(#${gradId})`}
            transform="rotate(-10 24 24)"
        />
        <rect
            x="18"
            y="18"
            width="20"
            height="20"
            rx="4"
            fill={`url(#${gradId})`}
            opacity="0.7"
            transform="rotate(15 24 24)"
        />
    </svg>
);

const TruckIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path d="M42 24H34V14H10V34H42V24Z" fill={`url(#${gradId})`} />
        <circle cx="16" cy="34" r="4.5" fill="#1e293b" stroke="white" strokeWidth="1.5" />
        <circle cx="36" cy="34" r="4.5" fill="#1e293b" stroke="white" strokeWidth="1.5" />
    </svg>
);

const MicroscopeIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path
            d="M32 38H16M24 38V30M24 10L30 24L24 28L18 14L24 10Z"
            stroke={`url(#${gradId})`}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <circle cx="24" cy="10" r="4" fill={`url(#${gradId})`} />
    </svg>
);

const HeartPulseIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path
            d="M24 44C24 44 6 32 6 20C6 13 12 8 18 8C21 8 23 10 24 12C25 10 27 8 30 8C36 8 42 13 42 20C42 32 24 44 24 44Z"
            fill={`url(#${gradId})`}
        />
        <path
            d="M14 22H18L21 16L27 28L30 22H34"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const AlertIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path d="M24 6L4 40H44L24 6Z" fill={`url(#${gradId})`} />
        <rect x="22" y="20" width="4" height="10" rx="2" fill="white" />
        <circle cx="24" cy="34" r="2" fill="white" />
    </svg>
);

const BookIcon = ({ gradId }) => (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
        <SvgGradDefs gradId={gradId} />
        <path
            d="M10 12C10 12 16 8 24 12C32 8 38 12 38 12V40C38 40 32 36 24 40C16 36 10 40 10 40V12Z"
            fill={`url(#${gradId})`}
        />
        <line x1="24" y1="12" x2="24" y2="40" stroke="white" strokeWidth="2" />
    </svg>
);

const IconMap = {
    Droplets: DropletsIcon,
    Shield: ShieldIcon,
    Sun: SunIcon,
    Snowflake: IceIcon,
    Truck: TruckIcon,
    Microscope: MicroscopeIcon,
    HeartPulse: HeartPulseIcon,
    AlertTriangle: AlertIcon,
    BookOpen: BookIcon
};

const TOPIC_FILTERS = [
    { id: 'all', label: 'All Guides' },
    { id: 'safety', label: 'Water Safety & Testing' },
    { id: 'hydration', label: 'Hydration & Health' },
    { id: 'care', label: 'Delivery & Dispenser Care' }
];

const TOPIC_META = {
    safety: {
        label: 'Water Safety',
        badgeClass:
            'bg-teal-50 text-teal-800 border-teal-200/80 dark:bg-teal-950/75 dark:text-teal-300 dark:border-teal-700/50'
    },
    hydration: {
        label: 'Hydration & Health',
        badgeClass:
            'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/75 dark:text-amber-300 dark:border-amber-700/50'
    },
    care: {
        label: 'Delivery & Care',
        badgeClass:
            'bg-lime-50 text-[#5f7d00] border-lime-200/80 dark:bg-lime-950/75 dark:text-lime-300 dark:border-lime-700/50'
    }
};

function sanitizeSlug(raw) {
    return String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/^\/+|\/+$/g, '');
}

function inferTopic(article) {
    const text = `${article.title || ''} ${article.description || ''} ${article.icon_name || ''}`.toLowerCase();
    if (
        ['test', 'filter', 'purif', 'microscope', 'shield', 'safety', 'tds'].some((k) =>
            text.includes(k)
        )
    ) {
        return 'safety';
    }
    if (['hydrat', 'summer', 'heat', 'health', 'heart', 'sun'].some((k) => text.includes(k))) {
        return 'hydration';
    }
    return 'care';
}

function formatManilaDate(isoStr) {
    if (!isoStr) return 'Seaside Guide';
    try {
        const parsed = new Date(isoStr);
        if (Number.isNaN(parsed.getTime())) return 'Seaside Guide';
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        }).format(parsed);
    } catch {
        return 'Seaside Guide';
    }
}

export default function ResourcesPage({ articles = [], isLoading = false, isDemo: propIsDemo }) {
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const darkMode = useStore((s) => Boolean(s.darkMode));
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);

    const isDemo = Boolean(propIsDemo ?? storeIsDemo);
    const showLoader = Boolean(isLoading && !isDemo);

    const [searchQuery, setSearchQuery] = useState('');
    const [activeTopic, setActiveTopic] = useState('all');

    const normalizedArticles = useMemo(() => {
        return (articles || [])
            .filter((item) => Boolean(sanitizeSlug(item?.slug)))
            .map((item, idx) => {
                const cleanSlug = sanitizeSlug(item.slug);
                const topic = inferTopic(item);
                return {
                    ...item,
                    slug: cleanSlug,
                    topic,
                    formattedDate: formatManilaDate(item.created_at),
                    gradId: `resource-grad-${item.id ?? idx}`
                };
            });
    }, [articles]);

    const featuredArticle = normalizedArticles[0] || null;

    const filteredArticles = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return normalizedArticles.filter((item) => {
            const matchesTopic = activeTopic === 'all' || item.topic === activeTopic;
            const matchesQuery =
                !q ||
                item.title?.toLowerCase().includes(q) ||
                item.description?.toLowerCase().includes(q);
            return matchesTopic && matchesQuery;
        });
    }, [normalizedArticles, activeTopic, searchQuery]);

    const isFiltering = Boolean(searchQuery.trim()) || activeTopic !== 'all';
    const gridArticles = isFiltering
        ? filteredArticles
        : filteredArticles.slice(featuredArticle ? 1 : 0);

    return (
        <div className="min-h-screen font-sans bg-slate-50 dark:bg-[#051320] text-slate-900 dark:text-slate-100 selection:bg-lime-200 dark:selection:bg-lime-900 flex flex-col justify-between transition-colors duration-300">
            <Head>
                <title>Knowledge Hub | Seaside Purified Water</title>
                <meta name="description" content={RESOURCES_DESCRIPTION} />
                <link rel="canonical" href={RESOURCES_CANONICAL_URL} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={RESOURCES_CANONICAL_URL} />
                <meta property="og:title" content="Knowledge Hub | Seaside Purified Water" />
                <meta property="og:description" content={RESOURCES_DESCRIPTION} />
                <meta property="og:image" content={RESOURCES_OG_IMAGE} />
            </Head>

            <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#061827]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-sky-300/15 transition-colors">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2.5 text-slate-800 dark:text-slate-100 hover:text-black dark:hover:text-lime-300 font-extrabold text-xs uppercase tracking-[0.18em] group transition-colors"
                    >
                        <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-sky-950/70 border border-transparent dark:border-sky-300/20 group-hover:bg-lime-100 dark:group-hover:bg-[#8DB600]/25 flex items-center justify-center transition-colors">
                            <ArrowLeft className="w-4 h-4 text-slate-800 dark:text-slate-100" />
                        </span>
                        <span className="hidden xs:inline sm:inline">Back to Home</span>
                    </Link>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex items-center gap-2">
                            <img
                                src="/seaside.png"
                                alt="Seaside WRS"
                                width={28}
                                height={28}
                                decoding="async"
                                className="w-7 h-7 object-contain"
                            />
                            <span className="text-xs sm:text-sm font-black tracking-tight text-slate-900 dark:text-white">
                                Seaside{' '}
                                <span className="text-[#659000] dark:text-[#a3d100]">
                                    Knowledge Hub
                                </span>
                            </span>
                        </div>

                        <Link
                            href="/about"
                            className="hidden sm:inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-slate-700 dark:text-sky-100 hover:text-[#5f7d00] dark:hover:text-lime-300 bg-slate-100/80 dark:bg-sky-950/60 border border-slate-200/80 dark:border-sky-300/20 transition-colors"
                        >
                            About Station
                        </Link>

                        {typeof toggleDarkMode === 'function' && (
                            <button
                                type="button"
                                onClick={toggleDarkMode}
                                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 border border-slate-200/80 dark:border-sky-300/20 text-slate-700 dark:text-sky-100 transition-all active:scale-95 cursor-pointer"
                                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                                aria-label="Toggle color theme"
                            >
                                {darkMode ? (
                                    <Sun className="w-4 h-4 text-amber-400" />
                                ) : (
                                    <Moon className="w-4 h-4 text-slate-700" />
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="w-full max-w-6xl mx-auto flex-grow px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8 sm:space-y-10">
                <section className="rounded-3xl bg-white dark:bg-slate-900/85 border border-slate-200/90 dark:border-sky-300/15 shadow-sm overflow-hidden transition-colors">
                    <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                        <div className="md:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
                            <div className="inline-flex items-center gap-1.5 w-max px-3 py-1 rounded-full bg-lime-50 dark:bg-lime-950/60 border border-lime-200 dark:border-lime-700/50 text-[#5f7d00] dark:text-lime-300 text-[11px] font-extrabold uppercase tracking-wider">
                                <Droplets className="w-3.5 h-3.5" />
                                <span>Pure Water Education</span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-black text-slate-900 dark:text-white tracking-tight leading-[1.05]">
                                <span
                                    style={{
                                        background: 'linear-gradient(to right, #8DB600, #0d9488)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        backgroundClip: 'text',
                                        color: 'transparent'
                                    }}
                                >
                                    SEASIDE
                                </span>{' '}
                                <br />
                                Knowledge Hub
                            </h1>

                            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                A collection of guides to help you understand the importance of pure water, regular testing, and container care for your family&apos;s health and well-being.
                            </p>

                            <div className="pt-1">
                                <div className="relative flex items-center">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search articles on testing, hydration, care..."
                                        className="w-full h-11 pl-10 pr-9 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-[#8DB600] focus:ring-2 focus:ring-[#8DB600]/20 transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            aria-label="Clear search"
                                            className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-6 relative min-h-[240px] sm:min-h-[300px] bg-gradient-to-br from-lime-50 via-teal-50/50 to-sky-50 dark:from-slate-900 dark:via-sky-950/50 dark:to-emerald-950/35 border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 overflow-hidden flex items-center justify-center p-3 sm:p-4">
                            <img
                                src="/resourceswallpaper.png"
                                alt="Seaside Knowledge Hub Illustration"
                                decoding="async"
                                className="w-full h-full max-h-[340px] object-contain rounded-2xl"
                            />
                        </div>
                    </div>
                </section>

                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {TOPIC_FILTERS.map((tab) => {
                            const active = activeTopic === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTopic(tab.id)}
                                    className={`px-4 py-2 rounded-full text-xs font-extrabold tracking-wide whitespace-nowrap transition-all cursor-pointer ${
                                        active
                                            ? 'bg-slate-900 dark:bg-[#8DB600] text-white shadow-sm'
                                            : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-sky-300/30 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <span className="text-xs font-bold text-slate-400 dark:text-slate-400">
                        {filteredArticles.length}{' '}
                        {filteredArticles.length === 1 ? 'article' : 'articles'}
                    </span>
                </div>

                {showLoader ? (
                    <div className="bg-white dark:bg-slate-900/85 rounded-3xl border border-slate-200/90 dark:border-sky-300/15 p-10 flex justify-center shadow-sm">
                        <InlineWaterLoader
                            text="Loading articles..."
                            variant="neon-ring"
                            className="py-4 min-h-0"
                        />
                    </div>
                ) : (
                    <>
                        {!isFiltering && featuredArticle && (
                            <section aria-label="Latest Release">
                                <Link
                                    href={`/resources/${featuredArticle.slug}`}
                                    className="group block rounded-3xl bg-white dark:bg-slate-900/85 border border-slate-200/90 dark:border-sky-300/15 shadow-sm hover:shadow-xl hover:border-[#8DB600]/60 dark:hover:border-[#a3d100]/50 transition-all duration-300 overflow-hidden"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-12">
                                        <div className="md:col-span-5 relative min-h-[220px] bg-gradient-to-br from-lime-50/90 via-teal-50/60 to-sky-50 dark:from-slate-900 dark:via-sky-950/60 dark:to-emerald-950/40 flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800">
                                            {featuredArticle.image_url ? (
                                                <img
                                                    src={featuredArticle.image_url}
                                                    alt={featuredArticle.title}
                                                    decoding="async"
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="p-8 flex flex-col items-center gap-3">
                                                    {(() => {
                                                        const FeaturedIcon =
                                                            IconMap[featuredArticle.icon_name] ||
                                                            BookIcon;
                                                        return (
                                                            <IconWrapper index={0} size="lg">
                                                                <FeaturedIcon
                                                                    gradId={`${featuredArticle.gradId}-featured`}
                                                                />
                                                            </IconWrapper>
                                                        );
                                                    })()}
                                                </div>
                                            )}
                                        </div>

                                        <div className="md:col-span-7 p-6 sm:p-8 lg:p-9 flex flex-col justify-between space-y-6">
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2.5 flex-wrap">
                                                    <span className="text-slate-500 dark:text-slate-400 font-black text-[11px] tracking-[0.22em] uppercase">
                                                        Latest Release
                                                    </span>
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                                            TOPIC_META[featuredArticle.topic]
                                                                ?.badgeClass ||
                                                            TOPIC_META.care.badgeClass
                                                        }`}
                                                    >
                                                        {TOPIC_META[featuredArticle.topic]?.label ||
                                                            'Station Guide'}
                                                    </span>
                                                </div>

                                                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.08] group-hover:text-teal-700 dark:group-hover:text-lime-300 transition-colors">
                                                    {featuredArticle.title}
                                                </h2>

                                                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium line-clamp-3">
                                                    {featuredArticle.description}
                                                </p>
                                            </div>

                                            <div className="pt-2 flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
                                                <span
                                                    suppressHydrationWarning
                                                    className="text-xs font-semibold text-slate-400"
                                                >
                                                    {featuredArticle.formattedDate}
                                                </span>
                                                <span className="inline-flex items-center justify-center px-7 py-3 bg-slate-900 dark:bg-[#8DB600] group-hover:bg-teal-700 dark:group-hover:bg-[#7ca000] text-white rounded-full font-black text-xs uppercase tracking-widest transition-all shadow-md group-hover:scale-[1.02]">
                                                    <span>Read Now</span>
                                                    <ArrowRight className="w-3.5 h-3.5 ml-2 group-hover:translate-x-0.5 transition-transform" />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </section>
                        )}

                        {filteredArticles.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900/85 rounded-3xl border border-slate-200/90 dark:border-sky-300/15 p-12 text-center space-y-3 shadow-sm">
                                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                    No articles found
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                                    {normalizedArticles.length === 0
                                        ? 'No published articles are available yet. Publish a guide in Article Management to see it here.'
                                        : 'No guides matched your current search or topic filter.'}
                                </p>
                                {isFiltering && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setActiveTopic('all');
                                        }}
                                        className="mt-2 inline-flex items-center px-5 py-2.5 rounded-full bg-slate-900 dark:bg-[#8DB600] hover:bg-teal-700 dark:hover:bg-[#7ca000] text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                                    >
                                        Reset Filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            <section
                                aria-label="Knowledge Hub Articles"
                                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                            >
                                {gridArticles.map((article, index) => {
                                    const Icon = IconMap[article.icon_name] || BookIcon;
                                    const topicInfo = TOPIC_META[article.topic] || TOPIC_META.care;

                                    return (
                                        <Link
                                            key={article.id || article.slug}
                                            href={`/resources/${article.slug}`}
                                            className="group flex flex-col justify-between rounded-3xl bg-white dark:bg-slate-900/85 border border-slate-200/90 dark:border-sky-300/15 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-[#8DB600]/60 dark:hover:border-[#a3d100]/50 transition-all duration-300 overflow-hidden"
                                        >
                                            <div>
                                                <div className="relative h-48 bg-gradient-to-br from-slate-50 via-lime-50/70 to-teal-50/60 dark:from-slate-900 dark:via-sky-950/55 dark:to-emerald-950/35 border-b border-slate-100 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                                                    {article.image_url ? (
                                                        <img
                                                            src={article.image_url}
                                                            alt={article.title}
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <IconWrapper index={index}>
                                                            <Icon gradId={article.gradId} />
                                                        </IconWrapper>
                                                    )}

                                                    <span
                                                        className={`absolute top-3.5 left-3.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border backdrop-blur-sm ${topicInfo.badgeClass}`}
                                                    >
                                                        {topicInfo.label}
                                                    </span>
                                                </div>

                                                <div className="p-6 space-y-2.5">
                                                    <span
                                                        suppressHydrationWarning
                                                        className="text-[11px] font-semibold text-slate-400 block"
                                                    >
                                                        {article.formattedDate}
                                                    </span>

                                                    <h2 className="text-xl font-black text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-lime-300 transition-colors leading-snug line-clamp-2">
                                                        {article.title}
                                                    </h2>

                                                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium line-clamp-3">
                                                        {article.description}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-teal-700 dark:text-lime-400 font-extrabold text-xs uppercase tracking-widest">
                                                <span>Read Article</span>
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </Link>
                                    );
                                })}
                            </section>
                        )}
                    </>
                )}
            </main>

            <div className="w-full bg-white dark:bg-[#061827] relative z-20 border-t border-slate-200 dark:border-sky-300/15 transition-colors">
                <Footer />
            </div>
        </div>
    );
}

export async function getStaticProps() {
    try {
        const { data: articles, error } = await supabase
            .from('articles')
            .select('id, title, slug, description, icon_name, image_url, created_at')
            .eq('is_published', true)
            .order('created_at', { ascending: false });

        return {
            props: {
                articles: !error && Array.isArray(articles) ? articles : []
            },
            revalidate: 60
        };
    } catch {
        return {
            props: {
                articles: []
            },
            revalidate: 60
        };
    }
}