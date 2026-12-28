// src/pages/_app.js
import '../../styles/globals.css';
import '../../styles/navbar.css';
import 'react-day-picker/dist/style.css';
import '../components/pages/POSPage.css';

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { useRouter } from 'next/router';
import Navbar from '../components/Navbar';
import TabBar from '../components/TabBar';
import OfflineScreen from '../components/OfflineScreen';
import GlobalVehicleAlert from '../components/tracking/GlobalVehicleAlert';
import ScheduledFloaterToast from '../components/ScheduledFloaterToast';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { usePwaAutoUpdate } from '../hooks/usePwaAutoUpdate';
import {
    canUserAccessPath,
    getFirstAllowedPath
} from '../components/admin/userManagementHelpers';
import { Button } from '../components/ui';
import { QueryClient, QueryClientProvider, HydrationBoundary, MutationCache } from '@tanstack/react-query';
import Head from 'next/head';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/next';
import CinematicTransition from '../components/transitions/CinematicTransition';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const titleMap = {
    '/': 'Seaside Purified Water Refilling Station | Labrador, Pangasinan',
    '/about': 'About Us | Seaside WRS',
    '/dashboard': 'Dashboard | Seaside WRS',
    '/pos': 'POS | Seaside WRS',
    '/inventory': 'Inventory | Seaside WRS',
    '/report': 'Reports | Seaside WRS',
    '/user-management': 'User Management | Seaside WRS',
    '/product-management': 'Product Management | Seaside WRS',
    '/customer-management': 'Customer Management | Seaside WRS',
    '/gallery-management': 'Gallery Management | Seaside WRS',
    '/article-management': 'Article Management | Seaside WRS',
    '/settings': 'Settings | Seaside WRS',
    '/history': 'History | Seaside WRS',
    '/scanned-logs': 'Scanned Logs | Seaside WRS',
    '/expenses': 'Expenses | Seaside WRS',
    '/salary-monitoring': 'Salary Monitoring | Seaside WRS',
    '/debt-management': 'Debt Management | Seaside WRS',
    '/incentives': 'Incentives | Seaside WRS',
    '/terms': 'Terms of Service | Seaside WRS',
    '/privacy': 'Privacy Policy | Seaside WRS',
    '/contact': 'Contact Us | Seaside WRS',
    '/maintenance': 'Maintenance Tracking | Seaside WRS',
    '/activity-logs': 'Activity Logs | Seaside WRS',
    '/refill-game': 'Refill Simulator Data | Seaside WRS',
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
const IDLE_THRESHOLD_MS = 30 * 60 * 1000;
const INTRO_MAX_DURATION_MS = 5000;

const isPublicRoute = (pathname) =>
    ['/', '/about', '/terms', '/privacy', '/contact', '/404'].includes(pathname) ||
    pathname.startsWith('/resources');

const PwaSplashOverlay = ({ visible }) => {
    if (!visible) return null;
    return (
        <div
            aria-hidden="false"
            className="fixed inset-0 z-[9998] flex flex-col items-center justify-center transition-opacity duration-500 pwa-safe-inset opacity-100"
            style={{
                background:
                    'radial-gradient(circle at 50% 36%, rgba(141, 182, 0, 0.18), transparent 58%), linear-gradient(180deg, #07131d 0%, #0b1120 100%)',
            }}
        >
            <div className="relative flex items-center justify-center">
                <div className="absolute h-32 w-32 rounded-full bg-[#8DB600]/20 blur-2xl animate-pulse" />
                <div className="relative h-24 w-24 rounded-3xl bg-slate-900/90 border border-white/10 shadow-2xl flex items-center justify-center p-3 ring-1 ring-[#8DB600]/35">
                    <img
                        src="/seaside.png"
                        alt="Seaside WRS"
                        className="h-full w-full object-contain"
                    />
                </div>
            </div>
            <div className="mt-5 text-center">
                <div className="text-lg font-black tracking-tight text-white">Seaside POS</div>
                <div className="text-[11px] font-semibold tracking-widest uppercase text-lime-300/85 mt-0.5">
                    Refilling &amp; Operations
                </div>
            </div>
            <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#8DB600] to-sky-400 animate-[pwa-bar_1.2s_ease-in-out_infinite]" />
            </div>
        </div>
    );
};

const WaterRippleLoader = ({ text = 'Loading...' }) => {
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center gap-5"
        >
            <style>{`
                @keyframes water-ripple {
                    0% { transform: scale(0.1); opacity: 1; border-width: 4px; }
                    100% { transform: scale(1.6); opacity: 0; border-width: 1px; }
                }
                @keyframes float-bounce {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-4px); }
                }
                .seaside-ripple-ring {
                    animation: water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite;
                }
                .seaside-ripple-ring--delayed {
                    animation: water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite 0.4s;
                }
                .seaside-logo-float {
                    animation: float-bounce 2s ease-in-out infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-ripple-ring,
                    .seaside-ripple-ring--delayed,
                    .seaside-logo-float {
                        animation: none !important;
                    }
                }
            `}</style>
            <div className="relative w-20 h-20 flex items-center justify-center">
                <div className="seaside-ripple-ring absolute inset-0 rounded-full border-sky-400 opacity-0" />
                <div className="seaside-ripple-ring--delayed absolute inset-0 rounded-full border-[#8DB600] opacity-0" />
                <img
                    src="/seaside.png"
                    alt="Seaside Logo"
                    width={36}
                    height={36}
                    className="seaside-logo-float w-9 h-9 object-contain z-10"
                />
            </div>
            {text && (
                <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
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

class TransitionErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.warn('Cinematic Transition skipped:', error?.message || error);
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
                <div className="min-h-screen w-full flex items-center justify-center p-5 bg-slate-100 dark:bg-slate-950 text-center">
                    <div className="max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-lime-50 dark:bg-lime-950/60 border border-lime-200 dark:border-lime-800/60 flex items-center justify-center mx-auto">
                            <img
                                src="/seaside.png"
                                alt="Seaside WRS"
                                width={36}
                                height={36}
                                className="w-9 h-9 object-contain"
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
                            className="w-full h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm cursor-pointer active:scale-95 transition-all"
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
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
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

            if (!isPublicRoute(router.pathname) && !canUserAccessPath(user, router.pathname)) {
                const fallbackPath = getFirstAllowedPath(user);
                if (fallbackPath && fallbackPath.toLowerCase() !== cleanPath) {
                    router.replace(fallbackPath);
                    return;
                }
            }
        }

        if (!user && !isPublicRoute(router.pathname)) {
            router.replace('/');
        }
    }, [user, logout, sessionLoaded, router.pathname, router]);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const handlePageShow = (event) => {
            if (event.persisted || !useStore.getState().user) {
                enforceLoggedOutRedirect();
            }
        };

        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, [enforceLoggedOutRedirect]);

    useEffect(() => {
        const isNewTabSession =
            typeof window !== 'undefined' && !sessionStorage.getItem('pos_tab_initialized');
        if (isNewTabSession) {
            sessionStorage.setItem('pos_tab_initialized', 'true');
        }
    }, []);

    if (!sessionLoaded || isExpiringSession) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
                <WaterRippleLoader
                    text={isExpiringSession ? 'Session Expiring...' : 'Loading Workspace...'}
                />
            </div>
        );
    }

    if (isPublicRoute(router.pathname)) {
        return children;
    }

    if (user && canUserAccessPath(user, router.pathname)) {
        return children;
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
            <WaterRippleLoader text={user ? 'Redirecting to allowed workspace...' : 'Returning to login...'} />
        </div>
    );
}

export default function App({ Component, pageProps }) {
    usePwaAutoUpdate();

    const toasts = useStore((s) => s.toasts);
    const dismissToast = useStore((s) => s.dismissToast);
    const darkMode = useStore((s) => s.darkMode);
    const user = useStore((s) => s.user);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
    const logout = useStore((s) => s.logout);
    const router = useRouter();

    const [isTransitionActive, setIsTransitionActive] = useState(false);
    const [transitionRunId, setTransitionRunId] = useState(0);
    const [isRouteLoading, setIsRouteLoading] = useState(false);
    const [showSplashOverlay, setShowSplashOverlay] = useState(true);
    const [isOffline, setIsOffline] = useState(false);
    const [isReconnected, setIsReconnected] = useState(false);
    const [isCheckingConnection, setIsCheckingConnection] = useState(false);

    const initialCheckDoneRef = useRef(false);
    const lastWriteThrottleRef = useRef(0);
    const probeInFlightRef = useRef(false);
    const isOfflineRef = useRef(false);
    const reconnectTimerRef = useRef(null);
    const transitionSafetyTimerRef = useRef(null);

    const clearTransitionSafetyTimer = useCallback(() => {
        if (transitionSafetyTimerRef.current) {
            clearTimeout(transitionSafetyTimerRef.current);
            transitionSafetyTimerRef.current = null;
        }
    }, []);

    const finishCinematicTransition = useCallback(() => {
        clearTransitionSafetyTimer();
        setIsTransitionActive(false);
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }
    }, [clearTransitionSafetyTimer]);

    const startCinematicTransition = useCallback(() => {
        clearTransitionSafetyTimer();
        setTransitionRunId((n) => n + 1);
        setIsTransitionActive(true);
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
        }
        transitionSafetyTimerRef.current = setTimeout(() => {
            finishCinematicTransition();
        }, INTRO_MAX_DURATION_MS);
    }, [clearTransitionSafetyTimer, finishCinematicTransition]);

    useEffect(() => {
        if (!sessionLoaded) return undefined;
        const timer = setTimeout(() => setShowSplashOverlay(false), 260);
        return () => clearTimeout(timer);
    }, [sessionLoaded]);

    const [queryClient] = useState(() => {
        const client = new QueryClient({
            defaultOptions: {
                queries: {
                    gcTime: 1000 * 60 * 60 * 24,
                    staleTime: 1000 * 60,
                    refetchOnWindowFocus: true,
                    refetchOnReconnect: true,
                    refetchOnMount: true,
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
                                description:
                                    'Adding, editing, and deleting is disabled in this environment.',
                                variant: 'warning'
                            });
                        }, 0);
                        return Promise.reject(
                            new Error('Action blocked: Demo Mode is strictly read-only.')
                        );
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
                            const rootKey = Array.isArray(query.queryKey)
                                ? String(query.queryKey[0])
                                : '';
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
        clearTransitionSafetyTimer();
        isOfflineRef.current = true;
        setIsReconnected(false);
        setIsOffline(true);
        setIsTransitionActive(false);
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }
    }, [clearTransitionSafetyTimer]);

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
            clearTransitionSafetyTimer();
        };
    }, [clearTransitionSafetyTimer]);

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
        if (typeof window === 'undefined') return undefined;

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

                        originalFetch(probeUrl, {
                            method: 'HEAD',
                            mode: 'no-cors',
                            cache: 'no-store'
                        })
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
        if (!isOffline || isReconnected) return undefined;
        const interval = setInterval(() => {
            verifyInternetConnection();
        }, 4000);
        return () => clearInterval(interval);
    }, [isOffline, isReconnected, verifyInternetConnection]);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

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

            if (
                router.pathname === '/404' ||
                window.location.pathname.toLowerCase() === '/login'
            ) {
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

    useIsomorphicLayoutEffect(() => {
        if (initialCheckDoneRef.current) return;
        initialCheckDoneRef.current = true;

        const cleanPath = (router.pathname || '').split('?')[0].split('#')[0].toLowerCase();
        if ((cleanPath === '/' || cleanPath === '/about') && !isOfflineRef.current) {
            startCinematicTransition();
        } else if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }
    }, [router.pathname, startCinematicTransition]);

    useEffect(() => {
        const handleRouteChangeStart = (url) => {
            if (navigator.onLine === false) {
                setIsRouteLoading(false);
                enterOfflineState();
                return;
            }
            const rawTargetPath = url.split('?')[0].split('#')[0];
            const targetPath = rawTargetPath.toLowerCase();
            const currentPath = router.asPath.split('?')[0].split('#')[0].toLowerCase();

            if (targetPath === currentPath) {
                return;
            }

            const activeUser = useStore.getState().user;

            if (!activeUser && !isPublicRoute(rawTargetPath)) {
                setIsRouteLoading(false);
                if (typeof window !== 'undefined') {
                    window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
                    window.dispatchEvent(new Event('seaside-cinematic-done'));
                }
                if (currentPath !== '/') {
                    router.replace('/');
                }
                return;
            }

            if (
                activeUser &&
                !isPublicRoute(rawTargetPath) &&
                !canUserAccessPath(activeUser, rawTargetPath)
            ) {
                setIsRouteLoading(false);
                const fallbackPath = getFirstAllowedPath(activeUser);
                if (fallbackPath && fallbackPath.toLowerCase() !== currentPath) {
                    router.replace(fallbackPath);
                }
                return;
            }

            if (targetPath === '/' || targetPath === '/about') {
                const skipStamp =
                    typeof window !== 'undefined'
                        ? Number(window.__SEASIDE_SKIP_NEXT_CINEMATIC__ || 0)
                        : 0;
                const skipDuplicate = skipStamp > 0 && Date.now() - skipStamp < 4000;

                if (skipDuplicate) {
                    if (typeof window !== 'undefined') {
                        window.__SEASIDE_SKIP_NEXT_CINEMATIC__ = 0;
                        window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
                    }
                    clearTransitionSafetyTimer();
                    setIsTransitionActive(false);
                    setIsRouteLoading(true);
                    return;
                }

                setIsRouteLoading(true);
                startCinematicTransition();
            } else {
                clearTransitionSafetyTimer();
                setIsTransitionActive(false);
                setIsRouteLoading(true);
                if (typeof window !== 'undefined') {
                    window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
                    window.dispatchEvent(new Event('seaside-cinematic-done'));
                }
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
    }, [router, enterOfflineState, clearTransitionSafetyTimer, startCinematicTransition]);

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

    const isLandingRoute = router.pathname === '/';
    const publicPage = isPublicRoute(router.pathname);
    const hideNav = publicPage || !user;
    const enableStaffRealtime = Boolean(user) && !publicPage;

    return (
        <QueryClientProvider client={queryClient}>
            {enableStaffRealtime && <RealtimeSyncManager />}
            <HydrationBoundary state={pageProps.dehydratedState}>
                <Head>
                    <title>{titleMap[router.pathname] || 'Seaside WRS'}</title>
                    <meta property="og:title" content="Seaside WRS" />
                    <meta
                        property="og:description"
                        content="Seaside Purified Water Refilling Station in Labrador, Pangasinan"
                    />
                    <meta
                        property="og:image"
                        content="https://seasidepos.vercel.app/seasideHD_.png"
                    />
                    <meta property="og:url" content="https://seasidepos.vercel.app/" />
                    <meta property="og:type" content="website" />
                    <meta property="fb:app_id" content="27475487768800861" />
                    <link rel="icon" href="/seaside.png" />
                    <meta
                        name="viewport"
                        content="width=device-width, initial-scale=1, viewport-fit=cover"
                    />
                    <meta name="theme-color" content="#8DB600" media="(prefers-color-scheme: light)" />
                    <meta name="theme-color" content="#07131d" media="(prefers-color-scheme: dark)" />
                    <meta name="apple-mobile-web-app-capable" content="yes" />
                    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
                    <link rel="manifest" href="/manifest.json" />
                    <link rel="apple-touch-icon" href="/seasidelogo_.png" />
                </Head>

                {showSplashOverlay && !isTransitionActive && !isOffline && (
                    <PwaSplashOverlay visible={showSplashOverlay} />
                )}

                {isOffline && (
                    <OfflineScreen
                        onRetry={verifyInternetConnection}
                        isChecking={isCheckingConnection}
                        isReconnected={isReconnected}
                    />
                )}

                {isTransitionActive && !isOffline && (
                    <TransitionErrorBoundary
                        key={`cinematic-boundary-${transitionRunId}`}
                        onErrorComplete={finishCinematicTransition}
                    >
                        <CinematicTransition
                            key={`cinematic-run-${transitionRunId}`}
                            isRouteLoading={isRouteLoading}
                            onComplete={finishCinematicTransition}
                        />
                    </TransitionErrorBoundary>
                )}

                {isRouteLoading && !isTransitionActive && !isOffline && (
                    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-white/70 dark:bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
                        <WaterRippleLoader text="Loading..." />
                    </div>
                )}

                <AppErrorBoundary>
                    <AuthGate>
                        <div
                            className={`app ${
                                isLandingRoute
                                    ? 'm-0 p-0 max-w-none w-full'
                                    : 'responsive-page'
                            } ${!hideNav ? 'md:pl-64' : ''}`}
                        >
                            {user?.isDemo && !publicPage && (
                                <div className="fixed top-0 left-0 right-0 z-[9999] bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/60 shadow-sm">
                                    <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-center gap-2 text-amber-800 dark:text-amber-200">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className="w-4 h-4 text-amber-500 shrink-0"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                            <line x1="12" y1="9" x2="12" y2="13" />
                                            <line x1="12" y1="17" x2="12.01" y2="17" />
                                        </svg>
                                        <span className="text-xs font-bold">
                                            Demo Mode — All data is read-only. Adding, editing, and deleting are disabled.
                                        </span>
                                    </div>
                                </div>
                            )}
                            {!hideNav && <Navbar />}
                            {!hideNav && <TabBar />}

                            {publicPage ? (
                                <Component {...pageProps} />
                            ) : (
                                <main className="main pb-32 md:pb-6">
                                    <div className="container">
                                        <Component {...pageProps} />
                                    </div>
                                </main>
                            )}

                            {toasts.length > 0 && (
                                <div
                                    className="toasts fixed bottom-24 md:bottom-4 right-4 z-50 flex flex-col items-end gap-3"
                                    aria-live="polite"
                                >
                                    {toasts.map((t) => (
                                        <div
                                            key={t.id}
                                            className={`toast bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-lg shadow-xl w-80 max-w-[calc(100vw-2rem)] flex items-start gap-3 ${
                                                t.variant === 'destructive'
                                                    ? 'border-l-4 border-red-500'
                                                    : t.variant === 'success'
                                                        ? 'border-l-4 border-[#8DB600]'
                                                        : t.variant === 'warning'
                                                            ? 'border-l-4 border-amber-500'
                                                            : 'border-l-4 border-blue-500'
                                            }`}
                                        >
                                            <div className="flex-1">
                                                <div className="toast__title font-semibold text-gray-800 dark:text-gray-100">
                                                    {t.title}
                                                </div>
                                                {t.description && (
                                                    <div className="toast__desc text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                        {t.description}
                                                    </div>
                                                )}
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="p-1 -mr-2 -mt-2 h-auto text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                                                onClick={() => dismissToast(t.id)}
                                                aria-label="Dismiss toast"
                                            >
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    width="16"
                                                    height="16"
                                                    fill="currentColor"
                                                    viewBox="0 0 16 16"
                                                >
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
                <div id="modal-root" />
                <SpeedInsights />
                <Analytics />
            </HydrationBoundary>
        </QueryClientProvider>
    );
}