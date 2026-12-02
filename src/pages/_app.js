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

const APPLE_GREEN_HEX = '#6abf45';
const APPLE_GREEN_RGB = '106, 191, 69';

function normalizeHexColor(raw, fallback = APPLE_GREEN_HEX) {
    const val = String(raw || '').trim();
    return /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;
}

function hexToRgbTuple(hex, fallback = APPLE_GREEN_RGB) {
    const clean = normalizeHexColor(hex, '');
    if (!clean) return fallback;
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    return `${r}, ${g}, ${b}`;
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

function AppFooter({ compact = false, offsetSidebar = false, sidebarCollapsed = false }) {
    const leftOffsetClass = offsetSidebar
        ? sidebarCollapsed
            ? 'left-0 md:left-20'
            : 'left-0 md:left-64'
        : 'left-0';

    return (
        <footer
            className={`fixed bottom-0 right-0 z-30 border-t border-white/75 dark:border-white/10 bg-white/65 dark:bg-slate-900/65 backdrop-blur-xl text-slate-600 dark:text-slate-400 transition-[left,background-color,border-color] duration-300 ease-out ${leftOffsetClass} ${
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
                        Good<span className="font-extrabold" style={{ color: APPLE_GREEN_HEX }}>Ledger</span>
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

function StoreRouteAccessGuard() {
    const router = useRouter();
    const user = useStore((s) => s.user);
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
        if (!router.isReady || !sessionLoaded) return;

        if (!isAboutRoute) {
            setVerifiedKey(currentGuardKey);
            return;
        }

        if (!slugParam) {
            if (isSysOwner) {
                setVerifiedKey(currentGuardKey);
                return;
            }

            if (!user || user.isDemo || userStoreId <= 1) {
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
                        <div className="w-14 h-14 rounded-2xl bg-lime-50/80 dark:bg-lime-950/60 border border-lime-200 dark:border-lime-800/60 flex items-center justify-center mx-auto">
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

        if (user) {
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

function StoreBackgroundThemeSync({ user, storeId, onResolvedColor }) {
    const [resolvedColor, setResolvedColor] = useState(APPLE_GREEN_HEX);

    useEffect(() => {
        const numericStoreId = Number(storeId || user?.store_id) || 1;
        // System Owner (Store #1) or unauthenticated/demo always defaults to apple green (#6abf45)
        if (!user || user.isDemo || numericStoreId === 1) {
            setResolvedColor(APPLE_GREEN_HEX);
            return;
        }

        const userColor = normalizeHexColor(user?.color, '');
        if (userColor) {
            setResolvedColor(userColor);
        }

        let cancelled = false;
        (async () => {
            const { data: ownerRow } = await supabase
                .from('users')
                .select('color')
                .eq('store_id', numericStoreId)
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle();

            if (cancelled) return;

            const ownerHex = normalizeHexColor(ownerRow?.color, '');
            setResolvedColor(ownerHex || userColor || APPLE_GREEN_HEX);
        })();

        return () => {
            cancelled = true;
        };
    }, [user, storeId]);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const rgbTuple = hexToRgbTuple(resolvedColor, APPLE_GREEN_RGB);
        document.documentElement.style.setProperty('--store-accent', resolvedColor);
        document.documentElement.style.setProperty('--store-accent-rgb', rgbTuple);
        onResolvedColor?.(resolvedColor, rgbTuple);
    }, [resolvedColor, onResolvedColor]);

    return null;
}

export default function App({ Component, pageProps }) {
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
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [ownerBgColor, setOwnerBgColor] = useState(APPLE_GREEN_HEX);
    const [ownerBgRgb, setOwnerBgRgb] = useState(APPLE_GREEN_RGB);

    const initialCheckDoneRef = useRef(false);
    const lastWriteThrottleRef = useRef(0);
    const probeInFlightRef = useRef(false);
    const isOfflineRef = useRef(false);
    const reconnectTimerRef = useRef(null);

    const activeStoreId = Number(user?.store_id) || 1;

    const handleResolvedTheme = useCallback((hex, rgb) => {
        setOwnerBgColor(hex);
        setOwnerBgRgb(rgb);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            const saved = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
            if (saved === 'true') setSidebarCollapsed(true);
        } catch {
            // Ignore storage errors
        }
    }, []);

    const toggleSidebarCollapsed = useCallback(() => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
            } catch {
                // Ignore storage errors
            }
            return next;
        });
    }, []);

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

    if (typeof window !== 'undefined') {
        const cleanPath = (router.pathname || '').split('?')[0].split('#')[0].toLowerCase();
        if (!initialCheckDoneRef.current && (cleanPath === '/' || cleanPath === '/about') && !isOffline) {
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
                    const { user: currentUser, addToast } = useStore.getState();

                    if (currentUser?.isDemo) {
                        setTimeout(() => {
                            addToast({
                                title: 'Demo Mode Active',
                                description: 'Adding, editing, and deleting is disabled in this environment.',
                                variant: 'warning'
                            });
                        }, 0);
                        return Promise.reject(new Error('Action blocked: Demo Mode is strictly read-only.'));
                    }
                },
                onSuccess: (_data, _variables, _context, mutation) => {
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

        const originalFetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
            try {
                return await originalFetch(input, init);
            } catch (err) {
                const reqUrl = typeof input === 'string' ? input : input?.url || '';
                const isAborted = Boolean(init?.signal?.aborted || err?.name === 'AbortError');
                const isExternalApi =
                    reqUrl.includes('supabase.co') ||
                    (reqUrl.startsWith('http') && !reqUrl.startsWith(window.location.origin));

                if (!isAborted && isExternalApi) {
                    if (navigator.onLine === false) {
                        enterOfflineState();
                    } else if (!probeInFlightRef.current) {
                        probeInFlightRef.current = true;
                        const probeUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
                            ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`
                            : 'https://www.gstatic.com/generate_204';

                        originalFetch(probeUrl, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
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

        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);

        return () => {
            window.fetch = originalFetch;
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
            if (!useStore.getState().user) return;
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

            if (useStore.getState().user && idleDuration > IDLE_THRESHOLD_MS) {
                writeLastActiveTime(now);
                await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
                safeHardNavigate('/');
                return;
            }

            if (useStore.getState().user) {
                writeLastActiveTime(now);
            }
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                if (useStore.getState().user) {
                    writeLastActiveTime(Date.now());
                }
            } else if (document.visibilityState === 'visible') {
                handleWakeUp();
            }
        };

        const onPageHide = () => {
            if (useStore.getState().user) {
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
        setWebglSupported(hasWebGL);

        const checkShouldTransition = (path) => {
            if (!hasWebGL) return false;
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

            if (hasWebGL && (targetPath === '/' || targetPath === '/about') && targetPath !== currentPath) {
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
            if (useStore.getState().user) {
                writeLastActiveTime(Date.now());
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

    const publicPage = isPublicRoute(router.pathname);
    const standaloneConsole = isStandaloneConsoleRoute(router.pathname);
    const hideNav = publicPage || standaloneConsole || !user;
    const enableStaffRealtime = Boolean(user) && !publicPage && !standaloneConsole;

    const desktopPaddingClass = !hideNav
        ? `${sidebarCollapsed ? 'md:pl-20' : 'md:pl-64'} glass-workspace`
        : '';

    const dynamicWorkspaceBgStyle = !hideNav
        ? {
            backgroundImage: darkMode
                ? `radial-gradient(circle at 14% 12%, rgba(${ownerBgRgb}, 0.24) 0%, transparent 46%), radial-gradient(circle at 86% 84%, rgba(${ownerBgRgb}, 0.16) 0%, transparent 50%), linear-gradient(135deg, #040914 0%, #071120 55%, #050d1a 100%)`
                : `radial-gradient(circle at 14% 12%, rgba(${ownerBgRgb}, 0.24) 0%, transparent 46%), radial-gradient(circle at 86% 84%, rgba(${ownerBgRgb}, 0.16) 0%, transparent 50%), linear-gradient(135deg, #f5f9f2 0%, #f4faf8 55%, #eef6fc 100%)`,
        }
        : undefined;

    return (
        <QueryClientProvider client={queryClient}>
            <StoreBackgroundThemeSync
                user={user}
                storeId={activeStoreId}
                onResolvedColor={handleResolvedTheme}
            />
            <StoreRouteAccessGuard />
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
                    <meta name="theme-color" content={APPLE_GREEN_HEX} />
                    <link rel="manifest" href="/manifest.json" />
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
                    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-white/55 dark:bg-slate-950/55 backdrop-blur-md animate-in fade-in duration-200">
                        <WaterRippleLoader text="Loading..." />
                    </div>
                )}

                <AppErrorBoundary>
                    <AuthGate>
                        {!hideNav && <GlassAmbientBackdrop />}
                        <div
                            style={dynamicWorkspaceBgStyle}
                            className={`app responsive-page min-h-screen flex flex-col pb-14 md:pb-12 transition-[padding,background-image] duration-300 ease-out ${desktopPaddingClass}`}
                        >
                            {user?.isDemo && !publicPage && !standaloneConsole && (
                                <div className="fixed top-0 left-0 right-0 z-[9999] bg-amber-50/80 dark:bg-amber-950/65 backdrop-blur-xl border-b border-amber-200/80 dark:border-amber-800/60 shadow-sm">
                                    <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-center gap-2 text-amber-800 dark:text-amber-200">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                                        <span className="text-xs font-bold">Demo Mode — All data is read-only. Adding, editing, and deleting are disabled.</span>
                                    </div>
                                </div>
                            )}
                            {!hideNav && (
                                <Navbar
                                    isCollapsed={sidebarCollapsed}
                                    onToggleCollapse={toggleSidebarCollapsed}
                                    brandColor={ownerBgColor}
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
                            />

                            {toasts.length > 0 && (
                                <div className="toasts fixed bottom-24 md:bottom-12 right-4 z-50 flex flex-col items-end gap-3" aria-live="polite">
                                    {toasts.map(t => (
                                        <div
                                            key={t.id}
                                            className={`toast bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl shadow-xl w-80 max-w-[calc(100vw-2rem)] flex items-start gap-3 ${
                                                t.variant === 'destructive'
                                                    ? 'border-l-4 border-l-red-500'
                                                    : t.variant === 'success'
                                                        ? 'border-l-4 border-l-[#6abf45]'
                                                        : t.variant === 'warning'
                                                            ? 'border-l-4 border-l-amber-500'
                                                            : 'border-l-4 border-l-blue-500'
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