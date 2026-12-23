// src/hooks/useAppNetworkAndLifecycle.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { QueryClient, MutationCache } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { DEMO_STORE_ID, notifyDemoBlocked, resetDemoEnvironment } from '../lib/demoSandbox';
import { isWebGLAvailable } from '../components/SafeWebGL';
import {
    IDLE_THRESHOLD_MS,
    NON_TRANSACTION_QUERY_KEYS,
    RELOAD_GUARD_KEY,
    SIDEBAR_COLLAPSED_STORAGE_KEY,
    isPublicRoute,
} from '../constants/appShellConfig';
import { readLastActiveTime, writeLastActiveTime } from '../components/layout/StoreShellGuards';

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

    if (targetUrl) window.location.assign(targetUrl);
    else window.location.reload();
}

export function useAppNetworkAndLifecycle({ router, user, logout, darkMode, hideNav, activeStoreId }) {
    const [isTransitionActive, setIsTransitionActive] = useState(false);
    const [isRouteLoading, setIsRouteLoading] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [isReconnected, setIsReconnected] = useState(false);
    const [isCheckingConnection, setIsCheckingConnection] = useState(false);
    const [webglSupported, setWebglSupported] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [introLogoSpin, setIntroLogoSpin] = useState(false);
    const [introWordmarkWave, setIntroWordmarkWave] = useState(false);

    const initialCheckDoneRef = useRef(false);
    const lastWriteThrottleRef = useRef(0);
    const probeInFlightRef = useRef(false);
    const isOfflineRef = useRef(false);
    const reconnectTimerRef = useRef(null);
    const prevDemoFlagRef = useRef(Boolean(user?.isDemo));
    const prevUserKeyRef = useRef('');
    const introTimersRef = useRef([]);
    const introRunIdRef = useRef(0);

    const [queryClient] = useState(() => new QueryClient({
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
                    return Promise.reject(new Error('Action blocked: Demo Mode is strictly read-only.'));
                }
            },
            onSuccess: (_data, _variables, _context, mutation) => {
                if (useStore.getState()?.user?.isDemo) return;
                const mKey = Array.isArray(mutation?.options?.mutationKey)
                    ? String(mutation.options.mutationKey[0])
                    : '';
                if (mKey.includes('activity') || mKey.includes('refill')) return;

                queryClient?.invalidateQueries({
                    refetchType: 'active',
                    predicate: (query) => {
                        const rootKey = Array.isArray(query.queryKey) ? String(query.queryKey[0]) : '';
                        return !NON_TRANSACTION_QUERY_KEYS.has(rootKey);
                    },
                });
            },
        }),
    }));

    const clearIntroTimers = useCallback(() => {
        introRunIdRef.current += 1;
        introTimersRef.current.forEach((id) => clearTimeout(id));
        introTimersRef.current = [];
        setIntroLogoSpin(false);
        setIntroWordmarkWave(false);
    }, []);

    const runWorkspaceIntro = useCallback(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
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

        setSidebarCollapsed(false);
        schedule(() => setIntroLogoSpin(true), 260);
        schedule(() => {
            setIntroLogoSpin(false);
            setIntroWordmarkWave(true);
        }, 980);
        schedule(() => setIntroWordmarkWave(false), 1650);
        schedule(() => setSidebarCollapsed(true), 2650);
    }, [clearIntroTimers]);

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
            await fetch(probeUrl, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' });
            triggerOnlineCelebration();
            return true;
        } catch {
            enterOfflineState();
            return false;
        } finally {
            setIsCheckingConnection(false);
        }
    }, [enterOfflineState, triggerOnlineCelebration]);

    const handleExitDemo = useCallback(async () => {
        clearIntroTimers();
        setSidebarCollapsed(true);
        await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
        resetDemoEnvironment(queryClient, supabase);
        router.replace('/');
    }, [clearIntroTimers, logout, queryClient, router]);

    useEffect(() => () => {
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    }, []);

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

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                const tag = document.activeElement?.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
                e.preventDefault();
                toggleSidebarCollapsed();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [toggleSidebarCollapsed]);

    useEffect(() => {
        if (hideNav) {
            clearIntroTimers();
            setSidebarCollapsed(true);
            prevUserKeyRef.current = '';
        }
    }, [hideNav, clearIntroTimers]);

    useEffect(() => {
        if (typeof window === 'undefined' || !user || hideNav || isOffline || isTransitionActive) {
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

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (navigator.onLine === false) enterOfflineState();

        const handleOffline = () => enterOfflineState();
        const handleOnline = () => verifyInternetConnection();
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
                                .then(() => { if (isOfflineRef.current) triggerOnlineCelebration(); })
                                .catch(() => enterOfflineState())
                                .finally(() => { probeInFlightRef.current = false; });
                        }
                    }
                    throw err;
                }
            };
            wrappedFetch.__goodledgerPatched = true;
            window.fetch = wrappedFetch;
            restoreFetch = () => { if (window.fetch === wrappedFetch) window.fetch = rawFetch; };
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
        const interval = setInterval(() => verifyInternetConnection(), 4000);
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
                if (navigator.onLine === false) enterOfflineState();
                else safeHardNavigate('/');
            }
        };

        const handleWakeUp = async () => {
            const currentUser = useStore.getState().user;
            const now = Date.now();
            const storedLastActive = readLastActiveTime();
            const idleDuration = storedLastActive > 0 ? now - storedLastActive : 0;

            if (navigator.onLine === false) return enterOfflineState();
            if (router.pathname === '/404' || window.location.pathname.toLowerCase() === '/login') {
                return safeHardNavigate('/');
            }
            if (currentUser && !currentUser.isDemo && idleDuration > IDLE_THRESHOLD_MS) {
                writeLastActiveTime(now);
                await Promise.resolve(logout ? logout() : useStore.setState({ user: null }));
                return safeHardNavigate('/');
            }
            if (currentUser && !currentUser.isDemo) writeLastActiveTime(now);
        };

        const onVisibilityChange = () => {
            const currentUser = useStore.getState().user;
            if (document.visibilityState === 'hidden') {
                if (currentUser && !currentUser.isDemo) writeLastActiveTime(Date.now());
            } else if (document.visibilityState === 'visible') {
                handleWakeUp();
            }
        };

        const onPageHide = () => {
            const currentUser = useStore.getState().user;
            if (currentUser && !currentUser.isDemo) writeLastActiveTime(Date.now());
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
                if (typeof window !== 'undefined') window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
            } else if (typeof window !== 'undefined') {
                window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
                window.dispatchEvent(new Event('seaside-cinematic-done'));
            }
        }

        const handleRouteChangeStart = (url) => {
            if (navigator.onLine === false) return enterOfflineState();
            const targetPath = url.split('?')[0].split('#')[0].toLowerCase();
            const currentPath = router.asPath.split('?')[0].split('#')[0].toLowerCase();

            if (!useStore.getState().user && !isPublicRoute(targetPath)) {
                setIsRouteLoading(false);
                if (currentPath !== '/') router.replace('/');
                return;
            }

            if (hasWebGL && !prefersReduced && (targetPath === '/' || targetPath === '/about') && targetPath !== currentPath) {
                setIsRouteLoading(true);
                setIsTransitionActive(true);
                if (typeof window !== 'undefined') window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
            } else if (targetPath !== currentPath) {
                setIsRouteLoading(true);
            }
        };

        const handleRouteChangeDone = () => {
            setIsRouteLoading(false);
            const currentUser = useStore.getState().user;
            if (currentUser) {
                if (!currentUser.isDemo) writeLastActiveTime(Date.now());
            } else if (!isPublicRoute(router.pathname)) {
                router.replace('/');
            }
        };

        const handleRouteChangeError = (err, url) => {
            setIsRouteLoading(false);
            if (navigator.onLine === false) return enterOfflineState();
            if (!err?.cancelled && url && router.pathname !== '/pos') safeHardNavigate('/');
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
        document.documentElement.classList.toggle('dark', Boolean(darkMode));
    }, [darkMode]);

    return {
        queryClient,
        isTransitionActive,
        isRouteLoading,
        isOffline,
        isReconnected,
        isCheckingConnection,
        webglSupported,
        sidebarCollapsed,
        introLogoSpin,
        introWordmarkWave,
        toggleSidebarCollapsed,
        finishCinematicTransition,
        verifyInternetConnection,
        handleExitDemo,
    };
}