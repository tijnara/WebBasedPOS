// src/pages/_app.js
import '../../styles/globals.css';
import '../../styles/navbar.css';
import '../../styles/glassmorphism.css';
import 'react-day-picker/dist/style.css';
import '../components/pages/POSPage.css';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import {
    DEMO_STORE_ID,
    installDemoFirewall,
    notifyDemoBlocked,
    resetDemoEnvironment,
} from '../lib/demoSandbox';
import { isRouteAllowedForStore, normalizeAllowedPages } from '../hooks/useStores';
import Navbar from '../components/Navbar';
import TabBar from '../components/TabBar';
import GlassAmbientBackdrop from '../components/layout/GlassAmbientBackdrop';
import OfflineScreen from '../components/OfflineScreen';
import GlobalVehicleAlert from '../components/tracking/GlobalVehicleAlert';
import ScheduledFloaterToast from '../components/ScheduledFloaterToast';
import { isWebGLAvailable } from '../components/SafeWebGL';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { usePwaAutoUpdate } from '../hooks/usePwaAutoUpdate';
import { Button } from '../components/ui';
import { QueryClient, QueryClientProvider, HydrationBoundary, MutationCache } from '@tanstack/react-query';
import Head from 'next/head';
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import CinematicTransition from '../components/transitions/CinematicTransition';

if (typeof window !== 'undefined') {
    installDemoFirewall(supabase);
}

const APPLE_GREEN_HEX = '#6abf45';
const APPLE_GREEN_RGB = '106, 191, 69';
const SIDEBAR_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function normalizeHexColor(raw, fallback = APPLE_GREEN_HEX) {
    const val = String(raw || '').trim();
    return /^#[0-9A-Fa-f]{6}$/.test(val) ? val.toUpperCase() : fallback;
}

function hexToRgb(hex) {
    const clean = normalizeHexColor(hex);
    return {
        r: parseInt(clean.slice(1, 3), 16),
        g: parseInt(clean.slice(3, 5), 16),
        b: parseInt(clean.slice(5, 7), 16),
    };
}

function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((x) => x.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

function rgbToHsl({ r, g, b }) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));
        if (max === rn) h = ((gn - bn) / delta) % 6;
        else if (max === gn) h = (bn - rn) / delta + 2;
        else h = (rn - gn) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }
    return { h, s, l };
}

function hslToRgb({ h, s, l }) {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(1, s));
    const light = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hue < 60) { r1 = c; g1 = x; }
    else if (hue < 120) { r1 = x; g1 = c; }
    else if (hue < 180) { g1 = c; b1 = x; }
    else if (hue < 240) { g1 = x; b1 = c; }
    else if (hue < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

function getRelativeLuminance({ r, g, b }) {
    const toLin = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function adaptOwnerColor(rawHex, { isDark = false } = {}) {
    const cleanHex = normalizeHexColor(rawHex, APPLE_GREEN_HEX);
    const rgb = hexToRgb(cleanHex);
    const hsl = rgbToHsl(rgb);
    const lum = getRelativeLuminance(rgb);

    const maxL = isDark ? 0.56 : 0.42;
    const minL = isDark ? 0.44 : 0.26;
    const maxS = isDark ? 0.78 : 0.72;

    let adjL = hsl.l;
    let adjS = hsl.s;

    if (lum > 0.42 || hsl.l > maxL) {
        adjL = Math.min(hsl.l, maxL);
    } else if (hsl.l < minL) {
        adjL = minL;
    }

    if (adjS > maxS) adjS = maxS;

    const accentRgb = hslToRgb({ h: hsl.h, s: adjS, l: adjL });
    const accentHex = rgbToHex(accentRgb);

    const textRgb = hslToRgb({
        h: hsl.h,
        s: Math.min(adjS, 0.75),
        l: isDark ? Math.max(adjL, 0.66) : Math.min(adjL, 0.32),
    });

    const r = Math.round(accentRgb.r);
    const g = Math.round(accentRgb.g);
    const b = Math.round(accentRgb.b);

    return {
        accentHex,
        textHex: rgbToHex(textRgb),
        rgbTuple: `${r}, ${g}, ${b}` || APPLE_GREEN_RGB,
    };
}

const titleMap = {
    '/': 'GoodLedger | Store & Operations Platform',
    '/about': 'About | GoodLedger',
    '/owner/add-store': 'Owner Console | GoodLedger',
    '/register-store': 'Register Store | GoodLedger',
    '/admin/stores': 'Stores Management | GoodLedger',
    '/dashboard': 'Dashboard | GoodLedger',
    '/pos': 'POS | GoodLedger',
    '/inventory': 'Inventory | GoodLedger',
    '/report': 'Reports | GoodLedger',
    '/user-management': 'User Management | GoodLedger',
    '/product-management': 'Product Management | GoodLedger',
    '/customer-management': 'Customer Management | GoodLedger',
    '/gallery-management': 'Gallery Management | GoodLedger',
    '/article-management': 'Article Management | GoodLedger',
    '/settings': 'Settings | GoodLedger',
    '/history': 'History | GoodLedger',
    '/scanned-logs': 'Scanned Logs | GoodLedger',
    '/expenses': 'Expenses | GoodLedger',
    '/salary-monitoring': 'Salary Monitoring | GoodLedger',
    '/debt-management': 'Debt Management | GoodLedger',
    '/incentives': 'Incentives | GoodLedger',
    '/terms': 'Terms of Service | GoodLedger',
    '/privacy': 'Privacy Policy | GoodLedger',
    '/contact': 'Contact Us | GoodLedger',
    '/maintenance': 'Maintenance Tracking | GoodLedger',
    '/activity-logs': 'Activity Logs | GoodLedger',
    '/refill-game': 'Refill Simulator Data | GoodLedger',
};

const NON_TRANSACTION_QUERY_KEYS = new Set([
    'notes',
    'business-settings',
    'maintenance-alerts',
    'pending-approvals-count',
    'recent-contact-messages-count',
    'activity-logs',
    'refill-game',
    'refill-leaderboard'
]);

const RELOAD_GUARD_KEY = 'seaside_last_auto_reload_ts';
const LAST_ACTIVE_STORAGE_KEY = 'seaside_last_active_at';
const SIDEBAR_COLLAPSED_STORAGE_KEY = 'goodledger_sidebar_collapsed';
const IDLE_THRESHOLD_MS = 30 * 60 * 1000;

const isPublicRoute = (pathname) =>
    ['/', '/about', '/register-store', '/terms', '/privacy', '/contact', '/404'].includes(pathname) ||
    pathname.startsWith('/resources');

const isStandaloneConsoleRoute = (pathname) =>
    ['/owner/add-store', '/register-store'].includes(pathname);

function AppFooter({ compact = false, offsetSidebar = false, sidebarCollapsed = true, hideOnMobile = false }) {
    const leftOffsetClass = offsetSidebar
        ? sidebarCollapsed
            ? 'left-0 md:left-20'
            : 'left-0 md:left-64'
        : 'left-0';

    const visibilityClass = hideOnMobile ? 'hidden md:block' : 'block';

    return (
        <footer
            style={{ transition: `left 320ms ${SIDEBAR_EASE}, background-color 200ms ease, border-color 200ms ease` }}
            className={`${visibilityClass} fixed bottom-0 right-0 z-30 border-t border-white/75 dark:border-white/10 bg-white/65 dark:bg-slate-900/65 backdrop-blur-xl text-slate-600 dark:text-slate-400 will-change-[left] ${leftOffsetClass} ${
                compact ? 'py-1.5 px-3 sm:px-5 text-[11px]' : 'py-2 px-4 sm:px-6 text-xs'
            }`}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 min-w-0">
                    <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                    />
                    <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        Good<span className="font-extrabold" style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}>Ledger</span>
                    </span>
                </div>

                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    by: <span className="font-bold text-slate-700 dark:text-slate-200">tijnara</span>
                </div>
            </div>
        </footer>
    );
}

const WaterRippleLoader = ({ text = "Loading..." }) => {
    return (
        <div className="flex flex-col items-center justify-center gap-5">
            <style>{`
                @keyframes water-ripple {
                    0% { transform: scale(0.1); opacity: 1; border-width: 4px; }
                    100% { transform: scale(1.6); opacity: 0; border-width: 1px; }
                }
                @keyframes float-bounce {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-4px); }
                }
            `}</style>
            <div className="relative w-20 h-20 flex items-center justify-center">
                <div
                    className="absolute inset-0 rounded-full border-sky-400 opacity-0"
                    style={{ animation: 'water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite' }}
                />
                <div
                    className="absolute inset-0 rounded-full opacity-0"
                    style={{
                        borderColor: 'var(--store-accent, #6abf45)',
                        animation: 'water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite 0.4s',
                    }}
                />
                <img
                    src="/logo-square.png"
                    alt="GoodLedger Logo"
                    width={36}
                    height={36}
                    className="w-9 h-9 object-contain z-10 rounded-lg"
                    style={{ animation: 'float-bounce 2s ease-in-out infinite' }}
                />
            </div>
            {text && (
                <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 animate-pulse">
                    {text}
                </div>
            )}
        </div>
    );
};

function RealtimeSyncManager() {
    useRealtimeSync();
    return null;
}

function StoreApprovalPrompt({ user, isPublicOrConsole }) {
    const [approvedStoreName, setApprovedStoreName] = useState('');
    const [storageKey, setStorageKey] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const storeId = Number(user?.store_id) || 0;
        if (!user || user.isDemo || storeId <= 1 || isPublicOrConsole) {
            setApprovedStoreName('');
            setStorageKey('');
            return;
        }

        const key = `store_approved_prompt_${storeId}`;
        try {
            if (localStorage.getItem(key) === 'true') {
                setStorageKey(key);
                setApprovedStoreName(user?.store_name || `Store #${storeId}`);
                supabase
                    .from('stores')
                    .select('name')
                    .eq('id', storeId)
                    .maybeSingle()
                    .then(({ data }) => {
                        if (data?.name) setApprovedStoreName(data.name);
                    })
                    .catch(() => {});
            }
        } catch {
            // Ignore storage errors
        }
    }, [user, isPublicOrConsole]);

    const handleDismiss = () => {
        if (typeof window !== 'undefined' && storageKey) {
            try {
                localStorage.removeItem(storageKey);
            } catch {
                // Ignore storage errors
            }
        }
        setApprovedStoreName('');
        setStorageKey('');
    };

    if (!approvedStoreName) return null;

    return (
        <div className="fixed inset-0 z-[9998] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                    <span>Store Request Approved</span>
                </div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {approvedStoreName} is now active!
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your store registration request has been approved by the GoodLedger System Owner. Your workspace is ready for daily operations.
                </p>
                <div className="flex justify-end pt-1">
                    <button
                        type="button"
                        onClick={handleDismiss}
                        style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                        className="px-4 py-2 rounded-xl text-slate-950 text-xs font-black cursor-pointer hover:brightness-105 transition-all"
                    >
                        Continue to Workspace
                    </button>
                </div>
            </div>
        </div>
    );
}

function StoreRouteAccessGuard() {
    const router = useRouter();
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
    const addToast = useStore((s) => s.addToast);

    const cleanPath = (router.pathname || '').split('?')[0].toLowerCase();
    const isAboutRoute = cleanPath === '/about';
    const slugParam =
        typeof router.query?.store === 'string' ? router.query.store.trim().toLowerCase() : '';
    const userStoreId = Number(user?.store_id) || 0;
    const isSysOwner = Boolean(
        user &&
        !user.isDemo &&
        userStoreId === 1 &&
        (user.isadmin || user.isAdmin || user.is_admin || user.isSuperAdmin)
    );

    const currentGuardKey = `${cleanPath}|${slugParam}|${userStoreId}|${isSysOwner ? 1 : 0}`;
    const [verifiedKey, setVerifiedKey] = useState(null);

    useEffect(() => {
        if (!sessionLoaded || !user || user.isDemo || isSysOwner || userStoreId <= 1) return;
        if (isPublicRoute(router.pathname)) return;

        let cancelled = false;
        (async () => {
            const { data } = await supabase
                .from('stores')
                .select('id, is_active')
                .eq('id', userStoreId)
                .maybeSingle();

            if (cancelled) return;

            if (!data || data.is_active === false) {
                addToast?.({
                    title: 'Store Workspace Inactive',
                    description: 'This store is awaiting payment verification or System Owner activation.',
                    variant: 'warning',
                });
                await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
                router.replace('/');
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [sessionLoaded, user, isSysOwner, userStoreId, router.pathname, logout, addToast, router]);

    useEffect(() => {
        if (!router.isReady || !sessionLoaded) return;

        if (!isAboutRoute) {
            setVerifiedKey(currentGuardKey);
            return;
        }

        if (user?.isDemo) {
            router.replace('/pos');
            return;
        }

        if (!slugParam) {
            if (isSysOwner) {
                setVerifiedKey(currentGuardKey);
                return;
            }

            if (!user || userStoreId <= 1) {
                router.replace(user ? '/pos' : '/');
                return;
            }

            let cancelled = false;
            (async () => {
                const { data } = await supabase
                    .from('stores')
                    .select('id, slug, is_active, allowed_pages')
                    .eq('id', userStoreId)
                    .maybeSingle();

                if (cancelled) return;

                const allowed = normalizeAllowedPages(data?.allowed_pages);
                const canUseAbout =
                    Boolean(data?.slug) &&
                    data?.is_active !== false &&
                    isRouteAllowedForStore('/about', allowed, userStoreId);

                if (canUseAbout) {
                    router.replace(`/about?store=${encodeURIComponent(data.slug)}`);
                } else {
                    addToast?.({
                        title: 'Access Restricted',
                        description: 'The About page is not enabled for your store.',
                        variant: 'warning',
                    });
                    router.replace('/pos');
                }
            })();

            return () => {
                cancelled = true;
            };
        }

        let cancelled = false;
        (async () => {
            const { data } = await supabase
                .from('stores')
                .select('id, slug, is_active, allowed_pages')
                .eq('slug', slugParam)
                .maybeSingle();

            if (cancelled) return;

            if (!data || data.is_active === false || (Number(data.id) === 1 && !isSysOwner)) {
                router.replace(user ? '/pos' : '/');
                return;
            }

            if (user && !isSysOwner && userStoreId > 1 && Number(data.id) !== userStoreId) {
                router.replace('/pos');
                return;
            }

            const allowed = normalizeAllowedPages(data.allowed_pages);
            if (!isRouteAllowedForStore('/about', allowed, data.id)) {
                addToast?.({
                    title: 'Page Disabled',
                    description: 'The About page is not enabled for this store.',
                    variant: 'warning',
                });
                router.replace(user ? '/pos' : `/?store=${encodeURIComponent(slugParam)}`);
                return;
            }

            setVerifiedKey(currentGuardKey);
        })();

        return () => {
            cancelled = true;
        };
    }, [
        router.isReady,
        sessionLoaded,
        isAboutRoute,
        currentGuardKey,
        slugParam,
        userStoreId,
        isSysOwner,
        user,
        addToast,
        router,
    ]);

    if (isAboutRoute && verifiedKey !== currentGuardKey) {
        return (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-xl">
                <WaterRippleLoader text="Checking Storefront..." />
            </div>
        );
    }

    return null;
}

class TransitionErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.warn('3D Transition skipped:', error?.message || error);
        this.props.onErrorComplete?.();
    }

    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, recoveredWebGL: false };
    }

    static getDerivedStateFromError(error) {
        const msg = String(error?.message || error || '');
        const isWebGLError =
            msg.includes('WebGL') ||
            msg.includes('THREE.') ||
            msg.includes('BindToCurrentSequence');

        if (isWebGLError && typeof window !== 'undefined' && !window.__SEASIDE_DISABLE_3D__) {
            window.__SEASIDE_DISABLE_3D__ = true;
            return { hasError: false, recoveredWebGL: true };
        }

        return { hasError: true, recoveredWebGL: isWebGLError };
    }

    componentDidCatch(error, info) {
        console.error('Client exception caught by AppErrorBoundary:', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen w-full flex items-center justify-center p-5 bg-gradient-to-br from-[#eef7e6] via-[#f0fdfa] to-[#e0f2fe] dark:from-[#040914] dark:via-[#071120] dark:to-[#050d1a] text-center">
                    <div className="max-w-sm w-full glass-panel rounded-3xl p-6 space-y-4">
                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            }}
                            className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto"
                        >
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                width={36}
                                height={36}
                                className="w-9 h-9 object-contain rounded-lg"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                {this.state.recoveredWebGL ? '3D Graphics Disabled on Browser' : 'Display Interrupted'}
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {this.state.recoveredWebGL
                                    ? 'WebGL is disabled in your browser settings. Tap below to continue in standard mode.'
                                    : 'An unexpected error occurred while rendering this view.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.__SEASIDE_DISABLE_3D__ = true;
                                }
                                this.setState({ hasError: false });
                            }}
                            className="w-full h-10 px-4 rounded-xl text-white font-bold text-xs shadow-sm cursor-pointer active:scale-95 transition-all"
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                        >
                            Continue
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

function readLastActiveTime() {
    if (typeof window === 'undefined') return 0;
    try {
        return Number(localStorage.getItem(LAST_ACTIVE_STORAGE_KEY) || '0');
    } catch {
        return 0;
    }
}

function writeLastActiveTime(ts = Date.now()) {
    if (typeof window === 'undefined') return;
    if (useStore.getState()?.user?.isDemo) return;
    try {
        localStorage.setItem(LAST_ACTIVE_STORAGE_KEY, String(ts));
    } catch {
        // Ignore storage errors
    }
}

function safeHardNavigate(targetUrl) {
    if (typeof window === 'undefined') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    try {
        const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
        if (Date.now() - lastReload < 15000) return;
        sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
    } catch {
        // Ignore storage errors
    }

    if (targetUrl) {
        window.location.assign(targetUrl);
    } else {
        window.location.reload();
    }
}

function AuthGate({ children }) {
    const user = useStore(s => s.user);
    const logout = useStore(s => s.logout);
    const sessionLoaded = useStore(s => s.sessionLoaded);
    const router = useRouter();
    const [isExpiringSession, setIsExpiringSession] = useState(false);

    const enforceLoggedOutRedirect = useCallback(() => {
        const currentUser = useStore.getState().user;
        const currentPath = router.pathname || '/';
        if (!currentUser && !isPublicRoute(currentPath)) {
            router.replace('/');
        }
    }, [router]);

    useEffect(() => {
        if (!sessionLoaded) return;

        const cleanPath = (router.pathname || '').toLowerCase();

        if (cleanPath === '/login') {
            router.replace('/');
            return;
        }

        if (user?.isDemo && Number(user?.store_id) !== DEMO_STORE_ID) {
            useStore.setState({
                user: {
                    ...user,
                    store_id: DEMO_STORE_ID,
                    store_name: 'GoodLedger Demo Station',
                    email: 'demo@goodledger.app',
                },
            });
            return;
        }

        if (user && !user.isDemo) {
            const lastActive = readLastActiveTime();
            if (lastActive > 0 && Date.now() - lastActive > IDLE_THRESHOLD_MS) {
                setIsExpiringSession(true);
                writeLastActiveTime(Date.now());

                Promise.resolve(logout ? logout() : useStore.setState({ user: null })).finally(() => {
                    setIsExpiringSession(false);
                    if (router.pathname !== '/') {
                        router.replace('/');
                    }
                });
                return;
            }

            writeLastActiveTime(Date.now());
        }

        if (!user && !isPublicRoute(router.pathname)) {
            router.replace('/');
        }
    }, [user, logout, sessionLoaded, router.pathname, router]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handlePageShow = (event) => {
            if (event.persisted || !useStore.getState().user) {
                enforceLoggedOutRedirect();
            }
        };

        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, [enforceLoggedOutRedirect]);

    useEffect(() => {
        const isNewTabSession = typeof window !== 'undefined' && !sessionStorage.getItem('pos_tab_initialized');
        if (isNewTabSession) {
            sessionStorage.setItem('pos_tab_initialized', 'true');
        }
    }, []);

    if (!sessionLoaded || isExpiringSession) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[#eef7e6] via-[#f0fdfa] to-[#e0f2fe] dark:from-[#040914] dark:via-[#071120] dark:to-[#050d1a]">
                <WaterRippleLoader text={isExpiringSession ? 'Session Expiring...' : 'Loading Workspace...'} />
            </div>
        );
    }

    if (isPublicRoute(router.pathname) || user) {
        return children;
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[#eef7e6] via-[#f0fdfa] to-[#e0f2fe] dark:from-[#040914] dark:via-[#071120] dark:to-[#050d1a]">
            <WaterRippleLoader text="Returning to login..." />
        </div>
    );
}

function StoreBackgroundThemeSync({ user, storeId, darkMode, onResolvedColor }) {
    const [rawColor, setRawColor] = useState(APPLE_GREEN_HEX);

    useEffect(() => {
        const numericStoreId = Number(storeId || user?.store_id) || 1;
        if (!user || user.isDemo || numericStoreId === 1 || numericStoreId === DEMO_STORE_ID) {
            setRawColor(APPLE_GREEN_HEX);
            return;
        }

        const userColor = normalizeHexColor(user?.color, '');
        if (userColor) {
            setRawColor(userColor);
        }

        let cancelled = false;
        (async () => {
            const { data: ownerRow } = await supabase
                .from('users')
                .select('color')
                .eq('store_id', numericStoreId)
                .eq('isadmin', true)
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle();

            if (cancelled) return;

            const ownerHex = normalizeHexColor(ownerRow?.color, '');
            setRawColor(ownerHex || userColor || APPLE_GREEN_HEX);
        })();

        return () => {
            cancelled = true;
        };
    }, [user, storeId]);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const adapted = adaptOwnerColor(rawColor, { isDark: darkMode });
        document.documentElement.style.setProperty('--store-accent', adapted.accentHex);
        document.documentElement.style.setProperty('--store-accent-text', adapted.textHex);
        document.documentElement.style.setProperty('--store-accent-rgb', adapted.rgbTuple);
        onResolvedColor?.(adapted.accentHex, adapted.rgbTuple, adapted.textHex);
    }, [rawColor, darkMode, onResolvedColor]);

    return null;
}

export default function App({ Component, pageProps }) {
    installDemoFirewall(supabase);
    usePwaAutoUpdate();

    const toasts = useStore(s => s.toasts);
    const dismissToast = useStore(s => s.dismissToast);
    const darkMode = useStore(s => s.darkMode);
    const user = useStore(s => s.user);
    const logout = useStore(s => s.logout);
    const router = useRouter();

    const [isTransitionActive, setIsTransitionActive] = useState(false);
    const [isRouteLoading, setIsRouteLoading] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [isReconnected, setIsReconnected] = useState(false);
    const [isCheckingConnection, setIsCheckingConnection] = useState(false);
    const [webglSupported, setWebglSupported] = useState(false);
    // Sidebar defaults to closed (collapsed = true)
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [introLogoSpin, setIntroLogoSpin] = useState(false);
    const [introWordmarkWave, setIntroWordmarkWave] = useState(false);
    const [ownerBgColor, setOwnerBgColor] = useState(APPLE_GREEN_HEX);
    const [ownerBgRgb, setOwnerBgRgb] = useState(APPLE_GREEN_RGB);
    const [ownerTextColor, setOwnerTextColor] = useState(APPLE_GREEN_HEX);

    const initialCheckDoneRef = useRef(false);
    const lastWriteThrottleRef = useRef(0);
    const probeInFlightRef = useRef(false);
    const isOfflineRef = useRef(false);
    const reconnectTimerRef = useRef(null);
    const demoBannerRef = useRef(null);
    const prevDemoFlagRef = useRef(Boolean(user?.isDemo));
    const prevUserKeyRef = useRef('');
    const introTimersRef = useRef([]);
    const introRunIdRef = useRef(0);

    const activeStoreId = user?.isDemo
        ? DEMO_STORE_ID
        : Number(user?.store_id) || 1;

    const storeSlugParam =
        typeof router.query?.store === 'string' && router.query.store.trim()
            ? encodeURIComponent(router.query.store.trim().toLowerCase())
            : '';
    const manifestHref = storeSlugParam
        ? `/api/manifest?store=${storeSlugParam}`
        : '/manifest.json';

    const handleResolvedTheme = useCallback((hex, rgb, textHex) => {
        setOwnerBgColor(hex);
        setOwnerBgRgb(rgb);
        if (textHex) setOwnerTextColor(textHex);
    }, []);

    const clearIntroTimers = useCallback(() => {
        introRunIdRef.current += 1;
        introTimersRef.current.forEach((id) => clearTimeout(id));
        introTimersRef.current = [];
        setIntroLogoSpin(false);
        setIntroWordmarkWave(false);
    }, []);

    const runWorkspaceIntro = useCallback(() => {
        if (typeof window === 'undefined') return;
        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
            setSidebarCollapsed(true);
            return;
        }

        clearIntroTimers();
        const runId = introRunIdRef.current;

        const schedule = (fn, delayMs) => {
            const id = setTimeout(() => {
                if (introRunIdRef.current === runId) fn();
            }, delayMs);
            introTimersRef.current.push(id);
        };

        // 1. Open navbar
        setSidebarCollapsed(false);
        // 2. Spin logo
        schedule(() => setIntroLogoSpin(true), 260);
        // 3. Wave GoodLedger wordmark
        schedule(() => {
            setIntroLogoSpin(false);
            setIntroWordmarkWave(true);
        }, 980);
        // 4. Stop wave, then wait 1s
        schedule(() => setIntroWordmarkWave(false), 1650);
        // 5. Close navbar back to default
        schedule(() => setSidebarCollapsed(true), 2650);
    }, [clearIntroTimers]);

    const [queryClient] = useState(() => {
        const client = new QueryClient({
            defaultOptions: {
                queries: {
                    gcTime: 1000 * 60 * 60 * 24,
                    staleTime: 1000 * 60 * 10,
                    refetchOnWindowFocus: false,
                    refetchOnReconnect: false,
                    refetchOnMount: false,
                    retry: false,
                },
            },
            mutationCache: new MutationCache({
                onMutate: async () => {
                    const { user: currentUser } = useStore.getState();

                    if (currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID) {
                        notifyDemoBlocked();
                        return Promise.reject(
                            new Error('Action blocked: Demo Mode is strictly read-only.')
                        );
                    }
                },
                onSuccess: (_data, _variables, _context, mutation) => {
                    if (useStore.getState()?.user?.isDemo) return;

                    const mKey = Array.isArray(mutation?.options?.mutationKey)
                        ? String(mutation.options.mutationKey[0])
                        : '';
                    if (mKey.includes('activity') || mKey.includes('refill')) return;

                    client.invalidateQueries({
                        refetchType: 'active',
                        predicate: (query) => {
                            const rootKey = Array.isArray(query.queryKey) ? String(query.queryKey[0]) : '';
                            return !NON_TRANSACTION_QUERY_KEYS.has(rootKey);
                        }
                    });
                }
            })
        });
        return client;
    });

    useEffect(() => {
        const isNowDemo = Boolean(user?.isDemo);
        if (prevDemoFlagRef.current !== isNowDemo) {
            prevDemoFlagRef.current = isNowDemo;
            resetDemoEnvironment(queryClient, supabase);
        }
    }, [user?.isDemo, queryClient]);

    useEffect(() => {
        const path = (router.pathname || '').toLowerCase();
        if (user?.isDemo && (path === '/register-store' || path === '/contact')) {
            Promise.resolve(logout ? logout() : useStore.setState({ user: null })).finally(() => {
                resetDemoEnvironment(queryClient, supabase);
            });
        }
    }, [router.pathname, user?.isDemo, logout, queryClient]);

    const handleExitDemo = useCallback(async () => {
        clearIntroTimers();
        setSidebarCollapsed(true);
        await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
        resetDemoEnvironment(queryClient, supabase);
        router.replace('/');
    }, [clearIntroTimers, logout, queryClient, router]);

    const toggleSidebarCollapsed = useCallback(() => {
        clearIntroTimers();
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
            } catch {
                // Ignore storage errors
            }
            return next;
        });
    }, [clearIntroTimers]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                const tag = document.activeElement?.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
                    return;
                }
                e.preventDefault();
                toggleSidebarCollapsed();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [toggleSidebarCollapsed]);

    const publicPage = isPublicRoute(router.pathname);
    const standaloneConsole = isStandaloneConsoleRoute(router.pathname);
    const hideNav = publicPage || standaloneConsole || !user;
    const enableStaffRealtime = Boolean(user && !user.isDemo) && !publicPage && !standaloneConsole;
    const showDemoBanner = Boolean(user?.isDemo && !publicPage && !standaloneConsole);

    // Keep sidebar closed by default when logged out or on public/standalone routes
    useEffect(() => {
        if (hideNav) {
            clearIntroTimers();
            setSidebarCollapsed(true);
            prevUserKeyRef.current = '';
        }
    }, [hideNav, clearIntroTimers]);

    // Trigger intro on workspace entry / login once transition & offline gates clear
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        if (!user || hideNav || isOffline || isTransitionActive) {
            return undefined;
        }

        const userKey = `${activeStoreId}:${user.id || user.email || 'session'}`;
        if (prevUserKeyRef.current === userKey) return undefined;
        prevUserKeyRef.current = userKey;

        runWorkspaceIntro();

        return () => {
            introTimersRef.current.forEach((id) => clearTimeout(id));
            introTimersRef.current = [];
        };
    }, [user, hideNav, isOffline, isTransitionActive, activeStoreId, runWorkspaceIntro]);

    // Replay intro right after CinematicTransition finishes on workspace routes
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onCinematicDone = () => {
            if (!useStore.getState()?.user || hideNav || isOfflineRef.current) {
                setSidebarCollapsed(true);
                return;
            }
            runWorkspaceIntro();
        };
        window.addEventListener('seaside-cinematic-done', onCinematicDone);
        return () => window.removeEventListener('seaside-cinematic-done', onCinematicDone);
    }, [hideNav, runWorkspaceIntro]);

    if (typeof window !== 'undefined') {
        const cleanPath = (router.pathname || '').split('?')[0].split('#')[0].toLowerCase();
        const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!initialCheckDoneRef.current && !prefersReduced && (cleanPath === '/' || cleanPath === '/about') && !isOffline) {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
        }
    }

    const finishCinematicTransition = useCallback(() => {
        setIsTransitionActive(false);
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }
    }, []);

    const enterOfflineState = useCallback(() => {
        if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
        }
        isOfflineRef.current = true;
        setIsReconnected(false);
        setIsOffline(true);
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }
    }, []);

    const triggerOnlineCelebration = useCallback(() => {
        if (!isOfflineRef.current) {
            setIsOffline(false);
            setIsReconnected(false);
            return;
        }

        if (reconnectTimerRef.current) return;

        setIsReconnected(true);
        reconnectTimerRef.current = setTimeout(() => {
            reconnectTimerRef.current = null;
            isOfflineRef.current = false;
            setIsReconnected(false);
            setIsOffline(false);
        }, 1450);
    }, []);

    useEffect(() => {
        return () => {
            if (reconnectTimerRef.current) {
                clearTimeout(reconnectTimerRef.current);
            }
        };
    }, []);

    const verifyInternetConnection = useCallback(async () => {
        if (typeof window === 'undefined') return true;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            enterOfflineState();
            return false;
        }

        if (useStore.getState()?.user?.isDemo) {
            triggerOnlineCelebration();
            return true;
        }

        setIsCheckingConnection(true);
        try {
            const probeUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
                ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`
                : 'https://www.gstatic.com/generate_204';

            await fetch(probeUrl, {
                method: 'HEAD',
                mode: 'no-cors',
                cache: 'no-store'
            });

            triggerOnlineCelebration();
            return true;
        } catch {
            enterOfflineState();
            return false;
        } finally {
            setIsCheckingConnection(false);
        }
    }, [enterOfflineState, triggerOnlineCelebration]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        if (navigator.onLine === false) {
            enterOfflineState();
        }

        const handleOffline = () => enterOfflineState();
        const handleOnline = () => {
            verifyInternetConnection();
        };

        const rawFetch = window.fetch.bind(window);
        let restoreFetch = null;

        if (!window.fetch.__goodledgerPatched) {
            const wrappedFetch = async (input, init) => {
                try {
                    return await rawFetch(input, init);
                } catch (err) {
                    const reqUrl = typeof input === 'string' ? input : input?.url || '';
                    const isAborted = Boolean(init?.signal?.aborted || err?.name === 'AbortError');
                    const isExternalApi =
                        reqUrl.includes('supabase.co') ||
                        (reqUrl.startsWith('http') && !reqUrl.startsWith(window.location.origin));

                    if (!isAborted && isExternalApi && !useStore.getState()?.user?.isDemo) {
                        if (navigator.onLine === false) {
                            enterOfflineState();
                        } else if (!probeInFlightRef.current) {
                            probeInFlightRef.current = true;
                            const probeUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
                                ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`
                                : 'https://www.gstatic.com/generate_204';

                            rawFetch(probeUrl, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
                                .then(() => {
                                    if (isOfflineRef.current) {
                                        triggerOnlineCelebration();
                                    }
                                })
                                .catch(() => {
                                    enterOfflineState();
                                })
                                .finally(() => {
                                    probeInFlightRef.current = false;
                                });
                        }
                    }
                    throw err;
                }
            };
            wrappedFetch.__goodledgerPatched = true;
            window.fetch = wrappedFetch;
            restoreFetch = () => {
                if (window.fetch === wrappedFetch) {
                    window.fetch = rawFetch;
                }
            };
        }

        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);

        return () => {
            restoreFetch?.();
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);
        };
    }, [enterOfflineState, triggerOnlineCelebration, verifyInternetConnection]);

    useEffect(() => {
        if (!isOffline || isReconnected) return;
        const interval = setInterval(() => {
            verifyInternetConnection();
        }, 4000);
        return () => clearInterval(interval);
    }, [isOffline, isReconnected, verifyInternetConnection]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const recordActivityThrottled = () => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo) return;
            const now = Date.now();
            if (now - lastWriteThrottleRef.current > 30000) {
                lastWriteThrottleRef.current = now;
                writeLastActiveTime(now);
            }
        };

        const handleChunkOrAssetError = (event) => {
            const msg = String(event?.message || event?.reason?.message || '');
            const targetSrc = event?.target?.src || event?.target?.href || '';

            const isStaleNextAsset =
                msg.includes('ChunkLoadError') ||
                msg.includes('Loading chunk') ||
                msg.includes('Failed to fetch dynamically imported module') ||
                targetSrc.includes('/_next/static/');

            if (isStaleNextAsset) {
                if (navigator.onLine === false) {
                    enterOfflineState();
                } else {
                    safeHardNavigate('/');
                }
            }
        };

        const handleWakeUp = async () => {
            const currentUser = useStore.getState().user;
            const now = Date.now();
            const storedLastActive = readLastActiveTime();
            const idleDuration = storedLastActive > 0 ? now - storedLastActive : 0;

            if (navigator.onLine === false) {
                enterOfflineState();
                return;
            }

            if (router.pathname === '/404' || window.location.pathname.toLowerCase() === '/login') {
                safeHardNavigate('/');
                return;
            }

            if (currentUser && !currentUser.isDemo && idleDuration > IDLE_THRESHOLD_MS) {
                writeLastActiveTime(now);
                await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
                safeHardNavigate('/');
                return;
            }

            if (currentUser && !currentUser.isDemo) {
                writeLastActiveTime(now);
            }
        };

        const onVisibilityChange = () => {
            const currentUser = useStore.getState().user;
            if (document.visibilityState === 'hidden') {
                if (currentUser && !currentUser.isDemo) {
                    writeLastActiveTime(Date.now());
                }
            } else if (document.visibilityState === 'visible') {
                handleWakeUp();
            }
        };

        const onPageHide = () => {
            const currentUser = useStore.getState().user;
            if (currentUser && !currentUser.isDemo) {
                writeLastActiveTime(Date.now());
            }
        };

        window.addEventListener('pointerdown', recordActivityThrottled, { passive: true });
        window.addEventListener('keydown', recordActivityThrottled, { passive: true });
        window.addEventListener('error', handleChunkOrAssetError, true);
        window.addEventListener('unhandledrejection', handleChunkOrAssetError);
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('pagehide', onPageHide);

        return () => {
            window.removeEventListener('pointerdown', recordActivityThrottled);
            window.removeEventListener('keydown', recordActivityThrottled);
            window.removeEventListener('error', handleChunkOrAssetError, true);
            window.removeEventListener('unhandledrejection', handleChunkOrAssetError);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('pagehide', onPageHide);
        };
    }, [router.pathname, logout, enterOfflineState]);

    useEffect(() => {
        const hasWebGL = isWebGLAvailable();
        const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        setWebglSupported(hasWebGL && !prefersReduced);

        const checkShouldTransition = (path) => {
            if (!hasWebGL || prefersReduced) return false;
            const cleanPath = (path || router.pathname).split('?')[0].split('#')[0].toLowerCase();
            return cleanPath === '/' || cleanPath === '/about';
        };

        if (!initialCheckDoneRef.current) {
            initialCheckDoneRef.current = true;
            if (checkShouldTransition(router.pathname)) {
                setIsTransitionActive(true);
                if (typeof window !== 'undefined') {
                    window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
                }
            } else if (typeof window !== 'undefined') {
                window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
                window.dispatchEvent(new Event('seaside-cinematic-done'));
            }
        }

        const handleRouteChangeStart = (url) => {
            if (navigator.onLine === false) {
                enterOfflineState();
                return;
            }
            const targetPath = url.split('?')[0].split('#')[0].toLowerCase();
            const currentPath = router.asPath.split('?')[0].split('#')[0].toLowerCase();

            if (!useStore.getState().user && !isPublicRoute(targetPath)) {
                setIsRouteLoading(false);
                if (currentPath !== '/') {
                    router.replace('/');
                }
                return;
            }

            if (hasWebGL && !prefersReduced && (targetPath === '/' || targetPath === '/about') && targetPath !== currentPath) {
                setIsRouteLoading(true);
                setIsTransitionActive(true);
                if (typeof window !== 'undefined') {
                    window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
                }
            } else if (targetPath !== currentPath) {
                setIsRouteLoading(true);
            }
        };

        const handleRouteChangeDone = () => {
            setIsRouteLoading(false);
            const currentUser = useStore.getState().user;
            if (currentUser) {
                if (!currentUser.isDemo) {
                    writeLastActiveTime(Date.now());
                }
            } else if (!isPublicRoute(router.pathname)) {
                router.replace('/');
            }
        };

        const handleRouteChangeError = (err, url) => {
            setIsRouteLoading(false);
            if (navigator.onLine === false) {
                enterOfflineState();
                return;
            }
            if (!err?.cancelled && url && router.pathname !== '/pos') {
                safeHardNavigate('/');
            }
        };

        router.events.on('routeChangeStart', handleRouteChangeStart);
        router.events.on('routeChangeComplete', handleRouteChangeDone);
        router.events.on('routeChangeError', handleRouteChangeError);

        return () => {
            router.events.off('routeChangeStart', handleRouteChangeStart);
            router.events.off('routeChangeComplete', handleRouteChangeDone);
            router.events.off('routeChangeError', handleRouteChangeError);
        };
    }, [router, enterOfflineState]);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    useEffect(() => {
        const mappedTitle = titleMap[router.pathname];
        if (mappedTitle) {
            document.title = mappedTitle;
        }
    }, [router.pathname]);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;

        if (!showDemoBanner) {
            root.classList.remove('demo-banner-active');
            root.style.setProperty('--demo-banner-offset', '0px');
            return;
        }

        root.classList.add('demo-banner-active');

        const updateBannerOffset = () => {
            const el = demoBannerRef.current;
            const measured = el ? Math.ceil(el.getBoundingClientRect().height) : 37;
            root.style.setProperty('--demo-banner-offset', `${measured || 37}px`);
        };

        updateBannerOffset();

        let observer = null;
        if (typeof ResizeObserver !== 'undefined' && demoBannerRef.current) {
            observer = new ResizeObserver(updateBannerOffset);
            observer.observe(demoBannerRef.current);
        }
        window.addEventListener('resize', updateBannerOffset);

        return () => {
            window.removeEventListener('resize', updateBannerOffset);
            if (observer) observer.disconnect();
            root.classList.remove('demo-banner-active');
            root.style.setProperty('--demo-banner-offset', '0px');
        };
    }, [showDemoBanner]);

    const desktopPaddingClass = !hideNav
        ? `${sidebarCollapsed ? 'md:pl-20' : 'md:pl-64'} glass-workspace`
        : '';

    const dynamicWorkspaceBgStyle = !hideNav
        ? {
            backgroundImage: darkMode
                ? `radial-gradient(circle at 14% 12%, rgba(${ownerBgRgb}, 0.2) 0%, transparent 46%), radial-gradient(circle at 86% 84%, rgba(${ownerBgRgb}, 0.14) 0%, transparent 50%), linear-gradient(135deg, #040914 0%, #071120 55%, #050d1a 100%)`
                : `radial-gradient(circle at 14% 12%, rgba(${ownerBgRgb}, 0.18) 0%, transparent 46%), radial-gradient(circle at 86% 84%, rgba(${ownerBgRgb}, 0.12) 0%, transparent 50%), linear-gradient(135deg, #f5f9f2 0%, #f4faf8 55%, #eef6fc 100%)`,
        }
        : undefined;

    return (
        <QueryClientProvider client={queryClient}>
            <StoreBackgroundThemeSync
                user={user}
                storeId={activeStoreId}
                darkMode={darkMode}
                onResolvedColor={handleResolvedTheme}
            />
            <StoreRouteAccessGuard />
            <StoreApprovalPrompt user={user} isPublicOrConsole={publicPage || standaloneConsole} />
            {enableStaffRealtime && <RealtimeSyncManager />}
            <HydrationBoundary state={pageProps.dehydratedState}>
                <Head>
                    <title>{titleMap[router.pathname] || 'GoodLedger | Store & Operations Platform'}</title>
                    <meta property="og:title" content="GoodLedger" />
                    <meta property="og:description" content="Multi-tenant store management and operations platform" />
                    <meta property="og:image" content="https://goodledger.vercel.app/logo-square.png" />
                    <meta property="og:url" content="https://goodledger.vercel.app/" />
                    <meta property="og:type" content="website" />
                    <link rel="icon" href="/logo-square.png" />
                    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
                    <meta name="theme-color" content={ownerBgColor} />
                    <link rel="manifest" href={manifestHref} />
                    <link rel="apple-touch-icon" href="/logo-square.png" />
                </Head>

                {isOffline && (
                    <OfflineScreen
                        onRetry={verifyInternetConnection}
                        isChecking={isCheckingConnection}
                        isReconnected={isReconnected}
                    />
                )}

                {isTransitionActive && webglSupported && !isOffline && (
                    <TransitionErrorBoundary onErrorComplete={finishCinematicTransition}>
                        <CinematicTransition
                            isRouteLoading={isRouteLoading}
                            onComplete={finishCinematicTransition}
                        />
                    </TransitionErrorBoundary>
                )}

                {isRouteLoading && !isTransitionActive && !isOffline && (
                    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-white/35 dark:bg-slate-950/35 backdrop-blur-xs transition-opacity duration-150 pointer-events-none">
                        <WaterRippleLoader text="Loading..." />
                    </div>
                )}

                <AppErrorBoundary>
                    <AuthGate>
                        {!hideNav && <GlassAmbientBackdrop />}
                        <div
                            style={{
                                ...(dynamicWorkspaceBgStyle || {}),
                                transition: `padding 320ms ${SIDEBAR_EASE}, background-image 250ms ease`,
                            }}
                            className={`app responsive-page min-h-screen flex flex-col pb-14 md:pb-12 will-change-[padding] ${desktopPaddingClass} ${
                                showDemoBanner ? 'has-demo-banner' : ''
                            }`}
                        >
                            {showDemoBanner && (
                                <>
                                    <div
                                        ref={demoBannerRef}
                                        role="status"
                                        className="fixed top-0 left-0 right-0 z-[45] bg-amber-50/95 dark:bg-[#191207]/95 backdrop-blur-xl border-b border-amber-300/80 dark:border-amber-500/30 shadow-2xs"
                                    >
                                        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 min-h-[36px] flex items-center justify-between sm:justify-center gap-3 text-amber-900 dark:text-amber-200">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2.2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                                    <line x1="12" y1="9" x2="12" y2="13" />
                                                    <line x1="12" y1="17" x2="12.01" y2="17" />
                                                </svg>
                                                <span className="text-[11.5px] sm:text-xs font-bold leading-snug">
                                                    <strong className="font-black">Demo Sandbox</strong> — Synthetic data only. No transactions, scans, or changes are recorded.
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleExitDemo}
                                                className="shrink-0 px-2.5 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:hover:bg-amber-400/25 border border-amber-500/35 dark:border-amber-400/30 text-[11px] font-extrabold text-amber-950 dark:text-amber-100 transition-colors cursor-pointer"
                                            >
                                                Exit Demo
                                            </button>
                                        </div>
                                    </div>

                                    <div
                                        aria-hidden="true"
                                        style={{ height: 'var(--demo-banner-offset, 37px)' }}
                                        className="w-full shrink-0"
                                    />
                                </>
                            )}

                            {!hideNav && (
                                <Navbar
                                    isCollapsed={sidebarCollapsed}
                                    onToggleCollapse={toggleSidebarCollapsed}
                                    brandColor={ownerBgColor}
                                    brandTextColor={ownerTextColor}
                                    introLogoSpin={introLogoSpin}
                                    introWordmarkWave={introWordmarkWave}
                                />
                            )}
                            {!hideNav && <TabBar />}

                            {publicPage || standaloneConsole ? (
                                <div className="pb-6">
                                    <Component {...pageProps} />
                                </div>
                            ) : (
                                <main className="main pb-28 md:pb-12">
                                    <div className="container">
                                        <Component {...pageProps} />
                                    </div>
                                </main>
                            )}

                            <AppFooter
                                compact={router.pathname === '/pos'}
                                offsetSidebar={!hideNav}
                                sidebarCollapsed={sidebarCollapsed}
                                hideOnMobile={!hideNav}
                            />

                            {toasts.length > 0 && (
                                <div className="toasts fixed bottom-24 md:bottom-12 right-4 z-50 flex flex-col items-end gap-3" aria-live="polite">
                                    {toasts.map(t => (
                                        <div
                                            key={t.id}
                                            style={
                                                t.variant === 'success'
                                                    ? { borderLeftColor: 'var(--store-accent, #6abf45)' }
                                                    : undefined
                                            }
                                            className={`toast bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl shadow-xl w-80 max-w-[calc(100vw-2rem)] flex items-start gap-3 border-l-4 ${
                                                t.variant === 'destructive'
                                                    ? 'border-l-red-500'
                                                    : t.variant === 'success'
                                                        ? ''
                                                        : t.variant === 'warning'
                                                            ? 'border-l-amber-500'
                                                            : 'border-l-blue-500'
                                            }`}
                                        >
                                            <div className="flex-1">
                                                <div className="toast__title font-semibold text-slate-900 dark:text-slate-100">{t.title}</div>
                                                {t.description && <div className="toast__desc text-sm text-slate-600 dark:text-slate-300 mt-1">{t.description}</div>}
                                            </div>
                                            <Button type="button" variant="ghost" size="sm" className="p-1 -mr-2 -mt-2 h-auto text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800 rounded-full" onClick={() => dismissToast(t.id)} aria-label="Dismiss toast">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                    <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                                                </svg>
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        {enableStaffRealtime && <GlobalVehicleAlert />}
                        {enableStaffRealtime && <ScheduledFloaterToast />}
                    </AuthGate>
                </AppErrorBoundary>
                <div id="modal-root"></div>
                <SpeedInsights />
                <Analytics />
            </HydrationBoundary>
        </QueryClientProvider>
    );
}