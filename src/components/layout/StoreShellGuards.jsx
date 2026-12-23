// src/components/layout/StoreShellGuards.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { DEMO_STORE_ID } from '../../lib/demoSandbox';
import { isRouteAllowedForStore, normalizeAllowedPages } from '../../hooks/useStores';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import {
    APPLE_GREEN_HEX,
    IDLE_THRESHOLD_MS,
    LAST_ACTIVE_STORAGE_KEY,
    isPublicRoute,
} from '../../constants/appShellConfig';
import { adaptOwnerColor, normalizeHexColor } from '../../lib/storeThemeColor';
import { WaterRippleLoader } from './AppShellChrome';

export function readLastActiveTime() {
    if (typeof window === 'undefined') return 0;
    try {
        return Number(localStorage.getItem(LAST_ACTIVE_STORAGE_KEY) || '0');
    } catch {
        return 0;
    }
}

export function writeLastActiveTime(ts = Date.now()) {
    if (typeof window === 'undefined') return;
    if (useStore.getState()?.user?.isDemo) return;
    try {
        localStorage.setItem(LAST_ACTIVE_STORAGE_KEY, String(ts));
    } catch {
        // Ignore storage errors
    }
}

export function RealtimeSyncManager() {
    useRealtimeSync();
    return null;
}

export function StoreApprovalPrompt({ user, isPublicOrConsole }) {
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

export function StoreRouteAccessGuard() {
    const router = useRouter();
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
    const addToast = useStore((s) => s.addToast);

    const cleanPath = (router.pathname || '').split('?')[0].toLowerCase();
    const isAboutRoute = cleanPath === '/about';
    const slugParam = typeof router.query?.store === 'string' ? router.query.store.trim().toLowerCase() : '';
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
    }, [router.isReady, sessionLoaded, isAboutRoute, currentGuardKey, slugParam, userStoreId, isSysOwner, user, addToast, router]);

    if (isAboutRoute && verifiedKey !== currentGuardKey) {
        return (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-xl">
                <WaterRippleLoader text="Checking Storefront..." />
            </div>
        );
    }

    return null;
}

export function AuthGate({ children }) {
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
                    if (router.pathname !== '/') router.replace('/');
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
        if (typeof window !== 'undefined' && !sessionStorage.getItem('pos_tab_initialized')) {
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

export function StoreBackgroundThemeSync({ user, storeId, darkMode, onResolvedColor }) {
    const [rawColor, setRawColor] = useState(APPLE_GREEN_HEX);

    useEffect(() => {
        const numericStoreId = Number(storeId || user?.store_id) || 1;
        if (!user || user.isDemo || numericStoreId === 1 || numericStoreId === DEMO_STORE_ID) {
            setRawColor(APPLE_GREEN_HEX);
            return;
        }

        const userColor = normalizeHexColor(user?.color, '');
        if (userColor) setRawColor(userColor);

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