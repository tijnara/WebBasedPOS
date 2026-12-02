// src/components/TabBar.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { useStore } from '../store/useStore';
import { useSettings } from '../hooks/useSettings';
import { useStorePermissions, isRouteAllowedForStore } from '../hooks/useStores';
import {
    ShoppingCart,
    LayoutDashboard,
    Receipt,
    BarChart3,
    FileClock,
    Menu
} from 'lucide-react';

const GOODLEDGER_BRAND_COLOR = '#6abf45';
const PREV_TAB_STORAGE_KEY = 'goodledger_mobile_tab_prev_idx';

export default function TabBar() {
    const router = useRouter();
    const user = useStore((state) => state.user);
    const darkMode = useStore((state) => state.darkMode);
    const [mounted, setMounted] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [pendingPath, setPendingPath] = useState(null);

    const storeId = Number(user?.store_id) || 1;
    const { data: storePermissions } = useStorePermissions(storeId);
    const { data: businessSettings } = useSettings();
    const allowedPages = storePermissions?.allowed_pages ?? null;

    const emblemLogo =
        businessSettings?.logo_url ||
        storePermissions?.logo_url ||
        '/logo-square.png';

    useEffect(() => {
        setMounted(true);
    }, []);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (
            user.id === 1 ||
            user.isAdmin ||
            user.isadmin ||
            user.is_admin ||
            user.isSuperAdmin ||
            user.role_id === 1 ||
            user.roleId === 1
        ) {
            return true;
        }
        const role = String(
            user.role?.name || user.role || user.position || user.user_type || user.type || ''
        )
            .toLowerCase()
            .trim();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
            role.includes(k)
        );
    }, [user]);

    const isDemo = Boolean(user?.isDemo);

    const tabs = useMemo(() => {
        const canAccess = (path) => isRouteAllowedForStore(path, allowedPages, storeId);

        const list = [
            {
                id: 'pos',
                name: 'POS',
                path: '/pos',
                icon: ShoppingCart,
            },
        ];

        if (canAccess('/dashboard')) {
            list.push({
                id: 'dashboard',
                name: 'Dashboard',
                path: '/dashboard',
                icon: LayoutDashboard,
            });
        }

        if (canAccess('/expenses')) {
            list.push({
                id: 'expenses',
                name: 'Expenses',
                path: '/expenses',
                icon: Receipt,
            });
        }

        if ((isAdmin || isDemo) && canAccess('/report')) {
            list.push({
                id: 'report',
                name: 'Report',
                path: '/report',
                icon: BarChart3,
            });
        } else if (canAccess('/history')) {
            list.push({
                id: 'history',
                name: 'History',
                path: '/history',
                icon: FileClock,
            });
        }

        list.push({
            id: 'more',
            name: 'More',
            path: null,
            icon: Menu,
        });

        return list;
    }, [isAdmin, isDemo, allowedPages, storeId]);

    const tabCount = Math.max(2, tabs.length);
    const moreIdx = tabCount - 1;

    useEffect(() => {
        const handleDrawerState = (e) => {
            setDrawerOpen(Boolean(e?.detail?.open));
        };
        const handleRouteDone = () => {
            setPendingPath(null);
            setDrawerOpen(false);
        };

        window.addEventListener('mobile-drawer-state', handleDrawerState);
        router.events?.on('routeChangeComplete', handleRouteDone);
        router.events?.on('routeChangeError', handleRouteDone);

        return () => {
            window.removeEventListener('mobile-drawer-state', handleDrawerState);
            router.events?.off('routeChangeComplete', handleRouteDone);
            router.events?.off('routeChangeError', handleRouteDone);
        };
    }, [router.events]);

    const activeIndex = useMemo(() => {
        if (drawerOpen) return moreIdx;
        const currentPath = (pendingPath || router.pathname || '').toLowerCase();
        const foundIdx = tabs.findIndex(
            (tab) => tab.path && currentPath === tab.path.toLowerCase()
        );
        return foundIdx !== -1 ? foundIdx : moreIdx;
    }, [drawerOpen, pendingPath, router.pathname, tabs, moreIdx]);

    const sphereWrapRef = useRef(null);
    const rollingEmblemRef = useRef(null);
    const spotlightRef = useRef(null);

    const animStateRef = useRef({
        startPct: ((activeIndex + 0.5) / tabCount) * 100,
        curPct: ((activeIndex + 0.5) / tabCount) * 100,
        targetPct: ((activeIndex + 0.5) / tabCount) * 100,
        startAngleDeg: 0,
        curAngleDeg: 0,
        targetAngleDeg: 0,
        initialized: false,
    });

    useEffect(() => {
        if (!mounted) return;
        const stepPct = 100 / tabCount;
        const nextTargetPct = ((activeIndex + 0.5) / tabCount) * 100;
        const state = animStateRef.current;

        if (!state.initialized) {
            let startPct = nextTargetPct;
            try {
                const savedPrev = sessionStorage.getItem(PREV_TAB_STORAGE_KEY);
                if (savedPrev !== null) {
                    const prevIdx = Number(savedPrev);
                    if (!Number.isNaN(prevIdx) && prevIdx >= 0 && prevIdx < tabCount) {
                        startPct = ((prevIdx + 0.5) / tabCount) * 100;
                    }
                    sessionStorage.removeItem(PREV_TAB_STORAGE_KEY);
                }
            } catch {
                // Ignore storage errors
            }

            const deltaTabs = (nextTargetPct - startPct) / stepPct;
            const endAngle = Math.round(deltaTabs) * 360;

            state.startPct = startPct;
            state.curPct = startPct;
            state.targetPct = nextTargetPct;
            state.startAngleDeg = 0;
            state.curAngleDeg = 0;
            state.targetAngleDeg = endAngle;
            state.initialized = true;
        } else if (Math.abs(nextTargetPct - state.targetPct) > 0.01) {
            const deltaTabs = (nextTargetPct - state.curPct) / stepPct;
            const snappedEndAngle =
                Math.round((state.curAngleDeg + deltaTabs * 360) / 360) * 360;

            state.startPct = state.curPct;
            state.targetPct = nextTargetPct;
            state.startAngleDeg = state.curAngleDeg;
            state.targetAngleDeg = snappedEndAngle;
        }
    }, [activeIndex, tabCount, mounted]);

    useEffect(() => {
        if (!mounted) return;
        let rafId;
        const LERP = 0.115;

        const tick = () => {
            const state = animStateRef.current;
            const diff = state.targetPct - state.curPct;
            const totalSpan = state.targetPct - state.startPct;

            if (Math.abs(diff) > 0.03) {
                state.curPct += diff * LERP;
                const progress =
                    Math.abs(totalSpan) > 0.01
                        ? (state.curPct - state.startPct) / totalSpan
                        : 1;
                state.curAngleDeg =
                    state.startAngleDeg +
                    (state.targetAngleDeg - state.startAngleDeg) * progress;
            } else {
                state.curPct = state.targetPct;
                state.curAngleDeg = state.targetAngleDeg;
            }

            const stretch = 1 + Math.min(0.14, Math.abs(diff) * 0.005);

            if (sphereWrapRef.current) {
                sphereWrapRef.current.style.left = `${state.curPct}%`;
                sphereWrapRef.current.style.transform = `translate(-50%, -50%) scaleX(${stretch.toFixed(3)})`;
            }
            if (rollingEmblemRef.current) {
                rollingEmblemRef.current.style.transform = `rotate(${state.curAngleDeg.toFixed(1)}deg)`;
            }
            if (spotlightRef.current) {
                spotlightRef.current.style.left = `${state.curPct}%`;
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [mounted]);

    const handleOpenMore = () => {
        setDrawerOpen(true);
        const hamburgerBtn = document.querySelector('[aria-label="Open Navigation Drawer"]');
        if (hamburgerBtn) {
            hamburgerBtn.click();
        } else {
            window.dispatchEvent(new CustomEvent('open-mobile-drawer'));
        }
    };

    const handleTabNavigate = (tab) => {
        if (tab.id === 'more') {
            handleOpenMore();
            return;
        }

        setDrawerOpen(false);
        if (!tab.path || router.pathname === tab.path) return;

        try {
            sessionStorage.setItem(PREV_TAB_STORAGE_KEY, String(activeIndex));
        } catch {
            // Ignore storage errors
        }

        setPendingPath(tab.path);
        router.push(tab.path);
    };

    if (!mounted) return null;

    return (
        <nav
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] pointer-events-none select-none"
            aria-label="Mobile Bottom Navigation"
        >
            <div
                className="pointer-events-auto relative mx-auto max-w-md rounded-[26px] backdrop-blur-2xl px-2.5 pt-2 pb-3.5 overflow-hidden transition-all duration-200"
                style={{
                    background: darkMode
                        ? 'linear-gradient(155deg, rgba(15, 23, 42, 0.68) 0%, rgba(7, 13, 25, 0.54) 100%)'
                        : 'linear-gradient(155deg, rgba(255, 255, 255, 0.62) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.12) 100%)',
                    border: darkMode
                        ? '1px solid rgba(255, 255, 255, 0.14)'
                        : '1px solid rgba(255, 255, 255, 0.86)',
                    boxShadow: darkMode
                        ? '0 16px 38px -6px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
                        : '0 14px 32px -6px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
                }}
            >
                <div
                    ref={spotlightRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1 w-28 h-16 -translate-x-1/2 transition-opacity duration-200"
                    style={{
                        left: `${((activeIndex + 0.5) / tabCount) * 100}%`,
                        background: darkMode
                            ? 'radial-gradient(ellipse at 50% 95%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.36) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.12) 48%, transparent 75%)'
                            : 'radial-gradient(ellipse at 50% 95%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.34) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.1) 48%, transparent 75%)',
                    }}
                />

                <div
                    className="relative z-10 grid items-center"
                    style={{ gridTemplateColumns: `repeat(${tabCount}, minmax(0, 1fr))` }}
                >
                    {tabs.map((item, idx) => {
                        const isActive = idx === activeIndex;
                        const IconComponent = item.icon;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleTabNavigate(item)}
                                aria-current={isActive ? 'page' : undefined}
                                aria-label={item.id === 'more' ? 'More Navigation Options' : item.name}
                                className={`flex flex-col items-center justify-center py-1 px-0.5 rounded-xl transition-all duration-150 group select-none cursor-pointer active:scale-95 outline-none ${
                                    isActive
                                        ? 'bg-white/40 dark:bg-white/[0.06] shadow-2xs'
                                        : 'hover:bg-white/25 dark:hover:bg-white/[0.03]'
                                }`}
                            >
                                <div
                                    className={`relative flex items-center justify-center transition-all duration-200 ${
                                        isActive
                                            ? '-translate-y-0.5'
                                            : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                                    }`}
                                    style={isActive ? { color: 'var(--store-accent, #6abf45)' } : undefined}
                                >
                                    <IconComponent
                                        className={`w-[19px] h-[19px] transition-all duration-200 ${
                                            isActive ? 'stroke-[2.4]' : 'stroke-[1.85]'
                                        }`}
                                    />
                                </div>
                                <span
                                    className={`mt-1 text-[10px] leading-none tracking-tight text-center truncate max-w-full transition-colors duration-200 ${
                                        isActive
                                            ? 'font-extrabold text-slate-900 dark:text-white'
                                            : 'font-semibold text-slate-600 dark:text-slate-400'
                                    }`}
                                >
                                    {item.name}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="relative z-10 mt-2.5 px-2">
                    <div
                        className="relative w-full h-[8px] rounded-full bg-white/50 dark:bg-slate-950/65 border border-white/75 dark:border-white/[0.1]"
                        style={{
                            boxShadow: darkMode
                                ? 'inset 0 2px 4px rgba(0, 0, 0, 0.8), 0 1px 0 rgba(255, 255, 255, 0.08)'
                                : 'inset 0 1.5px 3.5px rgba(15, 23, 42, 0.14), 0 1px 0 rgba(255, 255, 255, 0.95)',
                        }}
                    >
                        <div
                            ref={sphereWrapRef}
                            aria-hidden="true"
                            className="absolute top-1/2 w-[30px] h-[30px] rounded-full pointer-events-none z-20"
                            style={{
                                left: `${((activeIndex + 0.5) / tabCount) * 100}%`,
                                transform: 'translate(-50%, -50%)',
                                boxShadow: darkMode
                                    ? '0 5px 12px rgba(0, 0, 0, 0.9), 0 0 14px rgba(var(--store-accent-rgb, 106, 191, 69), 0.48)'
                                    : '0 4px 10px rgba(15, 23, 42, 0.25), 0 0 12px rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                            }}
                        >
                            <div
                                className="absolute inset-0 w-full h-full rounded-full overflow-hidden flex items-center justify-center border border-white/80 dark:border-white/25"
                                style={{
                                    background: darkMode
                                        ? 'radial-gradient(circle at 35% 28%, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.92) 65%, rgba(2, 6, 23, 0.96) 100%)'
                                        : `radial-gradient(circle at 35% 28%, rgba(255, 255, 255, 0.95) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.16) 62%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.28) 100%)`,
                                }}
                            >
                                <div
                                    ref={rollingEmblemRef}
                                    className="w-full h-full flex items-center justify-center"
                                    style={{ transform: 'rotate(0deg)' }}
                                >
                                    <img
                                        src={emblemLogo}
                                        alt="Store Emblem"
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = '/logo-square.png';
                                        }}
                                        style={{ borderColor: GOODLEDGER_BRAND_COLOR }}
                                        className="w-[22px] h-[22px] object-contain select-none rounded-full drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.3)]"
                                    />
                                </div>
                            </div>

                            <div
                                className="absolute inset-0 w-full h-full rounded-full pointer-events-none"
                                style={{
                                    boxShadow: darkMode
                                        ? 'inset 0 2px 3.5px rgba(255, 255, 255, 0.55), inset 0 -3.5px 6px rgba(0, 0, 0, 0.9), inset 0 0 5px rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)'
                                        : 'inset 0 2px 4px rgba(255, 255, 255, 0.98), inset 0 -3.5px 6px rgba(15, 23, 42, 0.3), inset 0 0 4px rgba(var(--store-accent-rgb, 106, 191, 69), 0.25)',
                                    background:
                                        'radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.16) 28%, transparent 55%)',
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}