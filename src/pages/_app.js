// src/pages/_app.js
import '../../styles/tokens.css';
import '../../styles/base.css';
import '../../styles/components.css';
import '../../styles/mobile.css';
import '../../styles/pages.css';
import '../../styles/animations.css';
import '../../styles/globals.css';
import '../../styles/navbar.css';
import '../../styles/glassmorphism.css';
import 'react-day-picker/dist/style.css';
import '../components/pages/POSPage.css';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { QueryClientProvider, HydrationBoundary } from '@tanstack/react-query';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/next';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { DEMO_STORE_ID, installDemoFirewall } from '../lib/demoSandbox';
import {
    APP_PAGE_TITLES,
    APPLE_GREEN_HEX,
    APPLE_GREEN_RGB,
    SIDEBAR_EASE,
    isPublicRoute,
    isStandaloneConsoleRoute,
} from '../constants/appShellConfig';
import { useAppNetworkAndLifecycle } from '../hooks/useAppNetworkAndLifecycle';
import {
    AppErrorBoundary,
    AppFooter,
    DemoBanner,
    ToastStack,
    TransitionErrorBoundary,
    WaterRippleLoader,
} from '../components/layout/AppShellChrome';
import {
    AuthGate,
    RealtimeSyncManager,
    StoreApprovalPrompt,
    StoreBackgroundThemeSync,
    StoreRouteAccessGuard,
} from '../components/layout/StoreShellGuards';
import Navbar from '../components/Navbar';
import TabBar from '../components/TabBar';
import GlassAmbientBackdrop from '../components/layout/GlassAmbientBackdrop';
import OfflineScreen from '../components/OfflineScreen';
import GlobalVehicleAlert from '../components/tracking/GlobalVehicleAlert';
import ScheduledFloaterToast from '../components/ScheduledFloaterToast';
import CinematicTransition from '../components/transitions/CinematicTransition';

if (typeof window !== 'undefined') {
    installDemoFirewall(supabase);
}

export default function App({ Component, pageProps }) {
    installDemoFirewall(supabase);

    const toasts = useStore((s) => s.toasts);
    const dismissToast = useStore((s) => s.dismissToast);
    const darkMode = useStore((s) => s.darkMode);
    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const router = useRouter();

    const [ownerBgColor, setOwnerBgColor] = useState(APPLE_GREEN_HEX);
    const [ownerBgRgb, setOwnerBgRgb] = useState(APPLE_GREEN_RGB);
    const [ownerTextColor, setOwnerTextColor] = useState(APPLE_GREEN_HEX);
    const demoBannerRef = useRef(null);

    const activeStoreId = user?.isDemo ? DEMO_STORE_ID : Number(user?.store_id) || 1;
    const publicPage = isPublicRoute(router.pathname);
    const standaloneConsole = isStandaloneConsoleRoute(router.pathname);
    const hideNav = publicPage || standaloneConsole || !user;
    const enableStaffRealtime = Boolean(user && !user.isDemo) && !publicPage && !standaloneConsole;
    const showDemoBanner = Boolean(user?.isDemo && !publicPage && !standaloneConsole);

    const storeSlugParam =
        typeof router.query?.store === 'string' && router.query.store.trim()
            ? encodeURIComponent(router.query.store.trim().toLowerCase())
            : '';
    const manifestHref = storeSlugParam ? `/api/manifest?store=${storeSlugParam}` : '/manifest.json';

    const handleResolvedTheme = useCallback((hex, rgb, textHex) => {
        setOwnerBgColor(hex);
        setOwnerBgRgb(rgb);
        if (textHex) setOwnerTextColor(textHex);
    }, []);

    const {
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
    } = useAppNetworkAndLifecycle({ router, user, logout, darkMode, hideNav, activeStoreId });

    useEffect(() => {
        const mappedTitle = APP_PAGE_TITLES[router.pathname];
        if (mappedTitle) document.title = mappedTitle;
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
            const measured = demoBannerRef.current
                ? Math.ceil(demoBannerRef.current.getBoundingClientRect().height)
                : 37;
            root.style.setProperty('--demo-banner-offset', `${measured || 37}px`);
        };

        updateBannerOffset();
        const observer =
            typeof ResizeObserver !== 'undefined' && demoBannerRef.current
                ? new ResizeObserver(updateBannerOffset)
                : null;
        if (observer && demoBannerRef.current) observer.observe(demoBannerRef.current);
        window.addEventListener('resize', updateBannerOffset);

        return () => {
            window.removeEventListener('resize', updateBannerOffset);
            observer?.disconnect();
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
                    <title>
                        {APP_PAGE_TITLES[router.pathname] ||
                            'GoodLedger | Store & Operations Platform'}
                    </title>
                    <meta property="og:title" content="GoodLedger" />
                    <meta
                        property="og:description"
                        content="Multi-tenant store management and operations platform"
                    />
                    <meta
                        property="og:image"
                        content="https://goodledger.vercel.app/logo-square.png"
                    />
                    <meta property="og:url" content="https://goodledger.vercel.app/" />
                    <meta property="og:type" content="website" />
                    <link rel="icon" href="/logo-square.png" />
                    <meta
                        name="viewport"
                        content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0"
                    />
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
                                <DemoBanner bannerRef={demoBannerRef} onExitDemo={handleExitDemo} />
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

                            <ToastStack toasts={toasts} dismissToast={dismissToast} />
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