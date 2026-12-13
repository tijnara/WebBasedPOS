// src/components/landing/GoodLedgerSaasLanding.jsx
import React, { useState } from 'react';
import Link from 'next/link';
import {
    ShoppingCart,
    ScanLine,
    Landmark,
    Wrench,
    Wallet,
    Building2,
    CheckCircle2,
    ArrowRight,
    Sparkles,
    ShieldCheck,
    Sun,
    Moon,
    Play,
    ChevronDown,
    BarChart3,
    Layers,
    Clock,
    LogIn
} from 'lucide-react';
import { useStore } from '../../store/useStore';

const CORE_FEATURES = [
    {
        icon: ShoppingCart,
        badge: 'Speed Checkout',
        title: 'Spatial Glass POS & Hotkeys',
        description:
            'Ring up walk-in and delivery orders in seconds with 1-2-3 refill hotkeys, camera barcode scanning, Cash/GCash/Maya/Utang tenders, and automated Z-Reading shift drawer counts.'
    },
    {
        icon: ScanLine,
        badge: 'Gemini Vision AI',
        title: 'AI Handwritten Sheet Scanner',
        description:
            'Snap a photo of your rider’s delivery notebook. GoodLedger transcribes customer names, container counts, prices, and paid/utang status—then archives the original sheet photo.'
    },
    {
        icon: Landmark,
        badge: 'Zero Lost Receivables',
        title: 'Dedicated Utang & Debt Manager',
        description:
            'Separate clean customer profiles from active receivables. Log itemized credit slips, track partial or full repayments, and view delivery landmarks at a glance.'
    },
    {
        icon: Wrench,
        badge: 'Preventive Ops',
        title: 'Filter, Lab Test & Fleet Alerts',
        description:
            'Monitor 21-stage RO sediment/carbon filter lifespans, monthly water microbiology test schedules, and delivery vehicle maintenance before breakdowns happen.'
    },
    {
        icon: Wallet,
        badge: 'Flexible Payroll',
        title: 'Per-Container & Daily Salary',
        description:
            'Automate staff payouts whether you pay per day, per container delivered, or hybrid commissions—complete with employee cash advance and debt deductions.'
    },
    {
        icon: Building2,
        badge: 'Multi-Tenant SaaS',
        title: 'Multi-Tenant Operations & Brand Theme',
        description:
            'Every station gets isolated data, custom owner accent colors across the entire glass UI, and role-based staff approvals for day-to-day operations.'
    }
];

const PRICING_PLANS = [
    {
        name: 'Free Tier',
        price: '₱0',
        period: '/month',
        subtitle: 'Get started with core counter POS, customers, inventory, and 1 daily AI scan.',
        ctaText: 'Start Free Store',
        ctaHref: '/register-store',
        highlighted: false,
        features: [
            '1 AI Delivery Sheet Scan / day',
            'POS Terminal & Sale History',
            'Customer Directory & Utang Tracking',
            'Products, Inventory & Expenses',
            'Basic Page Settings'
        ]
    },
    {
        name: 'Starter Station',
        price: '₱799',
        period: '/month',
        subtitle: 'Everything a single refilling station or retail counter needs to go paperless.',
        ctaText: 'Register Your Store',
        ctaHref: '/register-store',
        highlighted: false,
        features: [
            '100 AI Delivery Sheet Scans / day',
            'Full Spatial POS & Shift Z-Reading',
            'Customer Directory & Utang Ledger',
            'Inventory & Low-Stock Alerts',
            'Up to 3 Staff & Cashier Accounts'
        ]
    },
    {
        name: 'Growth Pro',
        price: '₱1,499',
        period: '/month',
        subtitle: 'Built for high-volume delivery stations managing riders, filters, and payroll.',
        ctaText: 'Start Growth Plan',
        ctaHref: '/register-store',
        highlighted: true,
        features: [
            'Everything in Starter Station',
            '100 AI Delivery Sheet Scans / day',
            'RO Filter, Water Test & Fleet Tracking',
            'Per-Container & Daily Staff Payroll',
            'Custom Brand Theme & Operations Portal',
            'Unlimited Staff + Full Audit Activity Logs'
        ]
    },
    {
        name: 'Multi-Branch',
        price: 'Custom',
        period: 'per network',
        subtitle: 'For owners operating 3+ branches who want centralized visibility and custom modules.',
        ctaText: 'Talk to Sales',
        ctaHref: '/contact',
        highlighted: false,
        features: [
            'Multi-Store Owner Console',
            'Per-Branch Module & Role Permissions',
            'Dedicated Onboarding & Data Migration',
            'Custom Domain & Priority Support',
            'Exportable Consolidated Financial Reports'
        ]
    }
];

const FAQ_ITEMS = [
    {
        q: 'Can our cashiers and riders use GoodLedger on phones, tablets, and desktop PCs?',
        a: 'Yes. GoodLedger runs in any modern browser as a responsive PWA—use keyboard hotkeys (F1–F4 and 1–3) on a counter PC or tap large touch targets and the camera sheet scanner on Android and iOS.'
    },
    {
        q: 'How does the AI Delivery Sheet Scanner handle handwritten notebooks?',
        a: 'Point your phone camera at your delivery logbook or upload a photo. GoodLedger extracts each row (Customer, Qty, Amount, Paid or Utang), fuzzy-matches existing customer accounts, deducts tracked inventory, and saves the photo to Scanned Logs.'
    },
    {
        q: 'Is each store’s data isolated from other businesses on GoodLedger?',
        a: 'Yes. Every registered store operates in its own tenant-scoped workspace with separate customers, products, shifts, staff approvals, theme colors, and audit logs.'
    },
    {
        q: 'Can I test the POS before registering my station?',
        a: 'Yes! Click "Try Interactive Demo" or sign in with the read-only Demo Mode to explore the POS, Dashboard, AI Scanner UI, and Utang Manager without creating an account.'
    }
];

export default function GoodLedgerSaasLanding({
                                                  authCard = null,
                                                  onOpenSignIn = null,
                                                  onTryDemo = null,
                                                  highlightDemo = false,
                                              }) {
    const darkMode = useStore((s) => s.darkMode);
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);
    const [openFaqIdx, setOpenFaqIdx] = useState(0);
    const [showAuthModal, setShowAuthModal] = useState(false);

    const handleSignInTrigger = () => {
        if (typeof onOpenSignIn === 'function') {
            onOpenSignIn();
            return;
        }
        if (authCard) {
            setShowAuthModal(true);
            return;
        }
        const el = document.getElementById('goodledger-signin-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    return (
        <div className="min-h-screen w-full relative overflow-x-hidden bg-[#f3f8f1] dark:bg-[#060911] text-slate-900 dark:text-slate-100 selection:bg-[#6abf45]/30 transition-colors duration-300">
            <style>{`
                @keyframes glSaasDemoPulse {
                    0%, 100% {
                        box-shadow: 0 0 0 0 rgba(106, 191, 69, 0.65), 0 0 24px rgba(56, 189, 248, 0.35);
                        transform: scale(1);
                    }
                    50% {
                        box-shadow: 0 0 0 8px rgba(106, 191, 69, 0), 0 0 32px rgba(106, 191, 69, 0.72);
                        transform: scale(1.025);
                    }
                }
                .gl-saas-demo-highlight {
                    animation: glSaasDemoPulse 1.35s ease-in-out infinite;
                    outline: 2.5px solid var(--store-accent, #6abf45);
                    outline-offset: 2px;
                }
            `}</style>

            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <div
                    style={{
                        background:
                            'radial-gradient(circle, rgba(106, 191, 69, 0.24) 0%, transparent 68%)'
                    }}
                    className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full blur-3xl opacity-80 dark:opacity-25"
                />
                <div
                    style={{
                        background:
                            'radial-gradient(circle, rgba(16, 185, 129, 0.18) 0%, transparent 70%)'
                    }}
                    className="absolute top-[28%] -right-28 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-75 dark:opacity-20"
                />
                <div
                    style={{
                        background:
                            'radial-gradient(circle, rgba(106, 191, 69, 0.16) 0%, transparent 72%)'
                    }}
                    className="absolute -bottom-36 left-[25%] w-[36rem] h-[36rem] rounded-full blur-3xl opacity-70 dark:opacity-20"
                />
            </div>

            <header className="sticky top-3 z-40 px-3 sm:px-6">
                <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-[22px] bg-white/85 dark:bg-[#090d16]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_16px_38px_-12px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_46px_-12px_rgba(0,0,0,0.85)] flex items-center justify-between gap-3">
                    <Link href="/" className="flex items-center gap-2.5 shrink-0">
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/15 p-1.5 shadow-2xs flex items-center justify-center">
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                className="w-full h-full object-contain rounded-md"
                            />
                        </div>
                        <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                            Good<span className="text-[#4d942d] dark:text-[#8ce864]">Ledger</span>
                        </span>
                    </Link>

                    <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        <a href="#features" className="text-slate-800 dark:text-slate-100 hover:text-[#4d942d] dark:hover:text-[#8ce864] transition-colors">
                            Features
                        </a>
                        <a href="#ai-scanner" className="text-slate-800 dark:text-slate-100 hover:text-[#4d942d] dark:hover:text-[#8ce864] transition-colors">
                            AI Sheet Scanner
                        </a>
                        <a href="#pricing" className="text-slate-800 dark:text-slate-100 hover:text-[#4d942d] dark:hover:text-[#8ce864] transition-colors">
                            Pricing
                        </a>
                        <a href="#faq" className="text-slate-800 dark:text-slate-100 hover:text-[#4d942d] dark:hover:text-[#8ce864] transition-colors">
                            FAQ
                        </a>
                        <Link href="/contact" className="text-slate-800 dark:text-slate-100 hover:text-[#4d942d] dark:hover:text-[#8ce864] transition-colors">
                            Contact
                        </Link>
                    </nav>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleDarkMode}
                            aria-label="Toggle color theme"
                            className="w-9 h-9 rounded-xl bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 flex items-center justify-center text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                            {darkMode ? (
                                <Sun className="w-4 h-4 text-amber-400" />
                            ) : (
                                <Moon className="w-4 h-4 text-slate-700" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleSignInTrigger}
                            className="h-9 px-3.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <LogIn className="w-3.5 h-3.5 text-[#4d942d] dark:text-[#8ce864]" />
                            <span>Sign In</span>
                        </button>

                        <Link
                            href="/register-store"
                            style={{
                                background:
                                    'linear-gradient(135deg, #6abf45 0%, #3b9b53 100%)',
                                boxShadow:
                                    '0 8px 20px -4px rgba(106, 191, 69, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.45)'
                            }}
                            className="hidden sm:inline-flex h-9 px-4 rounded-xl text-white text-xs font-extrabold items-center gap-1.5 hover:brightness-105 transition-all"
                        >
                            <span>Start Your Store</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </header>

            <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-20 space-y-24 sm:space-y-32">
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                    <div className="lg:col-span-7 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#6abf45]/14 dark:bg-[#6abf45]/20 border border-[#6abf45]/35 text-[#38751f] dark:text-[#a3e635] text-xs font-extrabold">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>All-in-One POS &amp; Operations SaaS for Water Stations &amp; Retail</span>
                        </div>

                        <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-black tracking-tight leading-[1.06] text-slate-950 dark:text-white">
                            Run your station on{' '}
                            <span className="bg-gradient-to-r from-[#58a836] via-[#2fa36b] to-[#10b981] dark:from-[#8ce864] dark:via-[#5ad97a] dark:to-[#34d399] bg-clip-text text-transparent">
                                autopilot
                            </span>
                            —from counter POS to rider notebooks.
                        </h1>

                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                            Replace messy utang notebooks, manual container tallies, and missed filter changes with one spatial glass workspace. Built for Philippine water refilling stations, delivery fleets, and growing multi-branch stores.
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                href="/register-store"
                                style={{
                                    background:
                                        'linear-gradient(135deg, #6abf45 0%, #2f9e5b 100%)',
                                    boxShadow:
                                        '0 12px 28px -6px rgba(106, 191, 69, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.45)'
                                }}
                                className="h-12 px-6 rounded-2xl text-white text-sm font-black inline-flex items-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all"
                            >
                                <span>Launch Your Store Workspace</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>

                            {typeof onTryDemo === 'function' ? (
                                <button
                                    type="button"
                                    onClick={onTryDemo}
                                    className={`h-12 px-5 rounded-2xl bg-white/80 dark:bg-[#111726]/95 hover:bg-white dark:hover:bg-[#182034] border border-slate-200/90 dark:border-white/12 text-slate-800 dark:text-slate-100 text-sm font-extrabold inline-flex items-center gap-2 backdrop-blur-xl cursor-pointer transition-all ${
                                        highlightDemo ? 'gl-saas-demo-highlight' : ''
                                    }`}
                                >
                                    <Play className="w-4 h-4 text-[#58a836] dark:text-[#8ce864] fill-current" />
                                    <span>Try Interactive Demo</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleSignInTrigger}
                                    className="h-12 px-5 rounded-2xl bg-white/80 dark:bg-[#111726]/95 hover:bg-white dark:hover:bg-[#182034] border border-slate-200/90 dark:border-white/12 text-slate-800 dark:text-slate-100 text-sm font-extrabold inline-flex items-center gap-2 backdrop-blur-xl cursor-pointer transition-all"
                                >
                                    <LogIn className="w-4 h-4 text-[#58a836] dark:text-[#8ce864]" />
                                    <span>Existing Store Sign In</span>
                                </button>
                            )}
                        </div>

                        <div className="pt-4 grid grid-cols-3 gap-3 max-w-lg border-t border-slate-200/70 dark:border-white/10">
                            <div>
                                <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                                    &lt; 3 sec
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                    1-Key Refill Checkout
                                </div>
                            </div>
                            <div>
                                <div className="text-lg sm:text-xl font-black text-[#4d942d] dark:text-[#8ce864] font-mono">
                                    AI OCR
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                    Handwritten Sheet Sync
                                </div>
                            </div>
                            <div>
                                <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                                    100%
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                    Utang &amp; Drawer Audit
                                </div>
                            </div>
                        </div>
                    </div>

                    <div id="goodledger-signin-section" className="lg:col-span-5 flex justify-center lg:justify-end">
                        {authCard ? (
                            <div className="w-full max-w-md">{authCard}</div>
                        ) : (
                            <div className="w-full max-w-md rounded-[28px] p-5 bg-white/75 dark:bg-[#0f1420]/95 backdrop-blur-2xl border border-white/95 dark:border-white/10 shadow-[0_28px_60px_-15px_rgba(15,23,42,0.14)] dark:shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-3.5">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#6abf45] shadow-[0_0_8px_#6abf45]" />
                                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                                            Live Station Pulse
                                        </span>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#6abf45]/15 text-[#3f8024] dark:text-[#8ce864] border border-[#6abf45]/30">
                                        Shift Open • ₱8,420.00
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3.5 rounded-2xl bg-slate-900/[0.03] dark:bg-slate-900/90 border border-slate-200/70 dark:border-white/10">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                                            Today&apos;s Refills
                                        </div>
                                        <div className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
                                            342 jugs
                                        </div>
                                        <div className="text-[10.5px] font-bold text-[#4d942d] dark:text-[#8ce864] mt-0.5">
                                            +18.4% vs yesterday
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-2xl bg-slate-900/[0.03] dark:bg-slate-900/90 border border-slate-200/70 dark:border-white/10">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                                            Collected Utang
                                        </div>
                                        <div className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
                                            ₱1,950
                                        </div>
                                        <div className="text-[10.5px] font-bold text-amber-600 dark:text-amber-300 mt-0.5">
                                            4 accounts settled
                                        </div>
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-[#6abf45]/[0.08] dark:bg-[#6abf45]/12 border border-[#6abf45]/30 space-y-2.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                                            <ScanLine className="w-3.5 h-3.5 text-[#58a836] dark:text-[#8ce864]" />
                                            AI Delivery Log Extracted
                                        </span>
                                        <span className="text-[10px] font-mono font-bold text-[#3f8024] dark:text-[#8ce864]">
                                            11 rows • 1.4s
                                        </span>
                                    </div>
                                    <div className="space-y-1.5 text-[11px] font-mono">
                                        {[
                                            { name: 'Danny (Linked)', qty: '12 × ₱20', status: 'Cash (pd)' },
                                            { name: 'Ramos Store (Linked)', qty: '15 × ₱20', status: 'Utang' },
                                            { name: 'Myra Residence', qty: '8 × ₱20', status: 'Cash (pd)' }
                                        ].map((row) => (
                                            <div
                                                key={row.name}
                                                className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/95 border border-white dark:border-white/10 flex items-center justify-between"
                                            >
                                                <span className="font-sans font-bold text-slate-800 dark:text-slate-100 truncate">
                                                    {row.name}
                                                </span>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <span className="text-slate-500 dark:text-slate-300">{row.qty}</span>
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-sans font-extrabold ${
                                                            row.status === 'Utang'
                                                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                                                : 'bg-[#6abf45]/20 text-[#38751f] dark:text-[#8ce864]'
                                                        }`}
                                                    >
                                                        {row.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                <section id="features" className="space-y-8 scroll-mt-24">
                    <div className="text-center max-w-2xl mx-auto space-y-2.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#4d942d] dark:text-[#8ce864]">
                            Purpose-Built Modules
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">
                            Every tool your station needs in one glass workspace
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                            No generic restaurant bloat. Every workflow is engineered around container refills, rider deliveries, credit tracking, and filtration maintenance.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        {CORE_FEATURES.map((feat) => {
                            const Icon = feat.icon;
                            return (
                                <div
                                    key={feat.title}
                                    className="group rounded-[26px] p-6 bg-white/72 dark:bg-[#0f1420]/95 backdrop-blur-2xl border border-white/90 dark:border-white/10 hover:border-[#6abf45]/55 dark:hover:border-[#8ce864]/50 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.07)] dark:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.75)] transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-4"
                                >
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <div className="w-11 h-11 rounded-2xl bg-[#6abf45]/15 dark:bg-[#6abf45]/20 border border-[#6abf45]/30 text-[#438527] dark:text-[#8ce864] flex items-center justify-center">
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-900/[0.04] dark:bg-slate-800 text-slate-600 dark:text-slate-200 border border-slate-200/70 dark:border-white/10">
                                                {feat.badge}
                                            </span>
                                        </div>

                                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                                            {feat.title}
                                        </h3>

                                        <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                                            {feat.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section
                    id="ai-scanner"
                    className="rounded-[30px] p-6 sm:p-10 bg-white/76 dark:bg-[#0f1420]/95 backdrop-blur-2xl border border-white/95 dark:border-white/10 shadow-xl scroll-mt-24"
                >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        <div className="lg:col-span-6 space-y-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#6abf45]/15 dark:bg-[#6abf45]/20 text-[#3d7d22] dark:text-[#8ce864] border border-[#6abf45]/30">
                                <ScanLine className="w-3.5 h-3.5" />
                                Paper-to-Ledger in Seconds
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 dark:text-white">
                                Riders still write on delivery notebooks? Keep the notebook—automate the encoding.
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                Your delivery crew doesn&apos;t have to fumble with phones in the rain. Let them jot orders on paper during their route, then snap one photo back at the station to record every sale, deduct stock, and update customer utang balances automatically.
                            </p>

                            <ul className="space-y-2.5 pt-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                                {[
                                    'Fuzzy-matches handwritten nicknames to registered customer accounts',
                                    'Flags "Utang" rows automatically and updates receivable ledgers',
                                    'Archives the original notebook photo by delivery date for dispute-free audits'
                                ].map((point) => (
                                    <li key={point} className="flex items-start gap-2.5">
                                        <CheckCircle2 className="w-4 h-4 text-[#58a836] dark:text-[#8ce864] shrink-0 mt-0.5" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            {[
                                {
                                    step: '01',
                                    icon: Clock,
                                    title: 'Snap Sheet Photo',
                                    desc: 'Use your phone camera or upload a delivery log image inside POS.'
                                },
                                {
                                    step: '02',
                                    icon: Layers,
                                    title: 'Review & Match',
                                    desc: 'Verify quantities, customer links, and Cash vs. Utang toggles.'
                                },
                                {
                                    step: '03',
                                    icon: BarChart3,
                                    title: '1-Click Batch Save',
                                    desc: 'Posts all sales, updates credit balances, and archives the scan.'
                                }
                            ].map((item) => {
                                const StepIcon = item.icon;
                                return (
                                    <div
                                        key={item.step}
                                        className="p-4 rounded-2xl bg-slate-900/[0.03] dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 space-y-2.5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-mono font-black text-[#4d942d] dark:text-[#8ce864]">
                                                STEP {item.step}
                                            </span>
                                            <StepIcon className="w-4 h-4 text-slate-400 dark:text-slate-300" />
                                        </div>
                                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                            {item.title}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                                            {item.desc}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section id="pricing" className="space-y-8 scroll-mt-24">
                    <div className="text-center max-w-2xl mx-auto space-y-2.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#4d942d] dark:text-[#8ce864]">
                            Simple Pricing
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">
                            Plans that pay for themselves in recovered utang
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                            Start with the Free Tier or a single station and scale to multiple branches whenever you&apos;re ready.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
                        {PRICING_PLANS.map((plan) => (
                            <div
                                key={plan.name}
                                className={`rounded-[28px] p-6 sm:p-7 backdrop-blur-2xl flex flex-col justify-between gap-6 transition-all ${
                                    plan.highlighted
                                        ? 'bg-white/90 dark:bg-[#131b2c]/95 border-2 border-[#6abf45] shadow-[0_24px_54px_-12px_rgba(106,191,69,0.28)] relative'
                                        : 'bg-white/70 dark:bg-[#0f1420]/95 border border-white/90 dark:border-white/10 shadow-lg'
                                }`}
                            >
                                {plan.highlighted && (
                                    <span className="absolute -top-3 right-6 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#6abf45] text-white shadow-sm">
                                        Most Popular
                                    </span>
                                )}

                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                            {plan.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-300 mt-1 leading-relaxed">
                                            {plan.subtitle}
                                        </p>
                                    </div>

                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl sm:text-4xl font-black font-mono text-slate-950 dark:text-white">
                                            {plan.price}
                                        </span>
                                        <span className="text-xs font-bold text-slate-500 dark:text-slate-300">
                                            {plan.period}
                                        </span>
                                    </div>

                                    <ul className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                                        {plan.features.map((item) => (
                                            <li
                                                key={item}
                                                className="flex items-start gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                                            >
                                                <CheckCircle2 className="w-4 h-4 text-[#58a836] dark:text-[#8ce864] shrink-0 mt-0.5" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <Link
                                    href={plan.ctaHref}
                                    style={
                                        plan.highlighted
                                            ? {
                                                background:
                                                    'linear-gradient(135deg, #6abf45 0%, #2f9e5b 100%)',
                                                boxShadow:
                                                    '0 10px 24px -6px rgba(106, 191, 69, 0.48)'
                                            }
                                            : undefined
                                    }
                                    className={`w-full h-11 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                                        plan.highlighted
                                            ? 'text-white hover:brightness-105'
                                            : 'bg-slate-900/5 dark:bg-slate-800/90 hover:bg-slate-900/10 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200/80 dark:border-white/12'
                                    }`}
                                >
                                    <span>{plan.ctaText}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="faq" className="max-w-3xl mx-auto space-y-6 scroll-mt-24">
                    <div className="text-center space-y-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#4d942d] dark:text-[#8ce864]">
                            FAQ
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 dark:text-white">
                            Common questions from station owners
                        </h2>
                    </div>

                    <div className="space-y-3">
                        {FAQ_ITEMS.map((item, idx) => {
                            const isOpen = openFaqIdx === idx;
                            return (
                                <div
                                    key={item.q}
                                    className="rounded-2xl bg-white/75 dark:bg-[#0f1420]/95 backdrop-blur-xl border border-white/90 dark:border-white/10 overflow-hidden"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                                    >
                                        <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                                            {item.q}
                                        </span>
                                        <ChevronDown
                                            className={`w-4 h-4 text-slate-400 dark:text-slate-300 shrink-0 transition-transform duration-200 ${
                                                isOpen ? 'rotate-180 text-[#58a836] dark:text-[#8ce864]' : ''
                                            }`}
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className="px-5 pb-4 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/60 dark:border-white/10 pt-3">
                                            {item.a}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            <footer className="relative z-10 border-t border-slate-200/70 dark:border-white/10 bg-white/55 dark:bg-[#090d16]/95 backdrop-blur-xl py-8 px-4 sm:px-6 mb-8 md:mb-6">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#58a836] dark:text-[#8ce864]" />
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                            GoodLedger SaaS
                        </span>
                        <span>• Multi-Tenant POS &amp; Station Operations Platform</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 font-semibold">
                        <Link href="/register-store" className="hover:text-slate-900 dark:hover:text-white">
                            Register Store
                        </Link>
                        <Link href="/terms" className="hover:text-slate-900 dark:hover:text-white">
                            Terms
                        </Link>
                        <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white">
                            Privacy
                        </Link>
                        <Link href="/contact" className="hover:text-slate-900 dark:hover:text-white">
                            Contact
                        </Link>
                    </div>
                </div>
            </footer>

            {showAuthModal && authCard && (
                <div
                    onClick={() => setShowAuthModal(false)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
                >
                    <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
                        {authCard}
                    </div>
                </div>
            )}
        </div>
    );
}