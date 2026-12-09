// src/pages/index.js
import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useStore } from '../store/useStore';
import { usePublicStore } from '../hooks/usePublicStore';
import { useSettings } from '../hooks/useSettings';
import { login, register as registerAccount } from '../lib/api';
import { supabase } from '../lib/supabaseClient';

import GoodLedgerSaasLanding from '../components/landing/GoodLedgerSaasLanding';
import LandingBackground from '../components/landing/LandingBackground';
import LandingNavbar from '../components/landing/LandingNavbar';
import LandingHero from '../components/landing/LandingHero';
import VoltAuthCard from '../components/landing/VoltAuthCard';
import LandingGlobalStyles from '../components/landing/LandingGlobalStyles';
import ForgotPasswordModal from '../components/landing/ForgotPasswordModal';
import LandingProductTour from '../components/landing/LandingProductTour';

function isSystemOwner(userPayload) {
    if (!userPayload || userPayload.isDemo) return false;
    const isAdminFlag = Boolean(
        userPayload.isadmin ||
        userPayload.isAdmin ||
        userPayload.is_admin ||
        userPayload.isSuperAdmin
    );
    return Number(userPayload.store_id) === 1 && isAdminFlag;
}

function checkWebGLSupport() {
    if (typeof window === 'undefined') return false;
    try {
        const canvas = document.createElement('canvas');
        const gl =
            canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
            canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
            canvas.getContext('experimental-webgl');
        if (!gl) return false;
        const loseExt = gl.getExtension('WEBGL_lose_context');
        if (loseExt) loseExt.loseContext();
        return true;
    } catch {
        return false;
    }
}

class BackgroundErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.warn('Landing 3D background disabled (WebGL unavailable):', error?.message || error);
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback || null;
        }
        return this.props.children;
    }
}

function StaticLandingFallback() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
            <div
                style={{ backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.2)' }}
                className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl"
            />
            <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-sky-400/20 dark:bg-sky-500/15 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-emerald-400/20 dark:bg-emerald-500/10 blur-3xl" />
        </div>
    );
}

export default function GoodLedgerLanding() {
    const router = useRouter();
    const [urlStoreSlug, setUrlStoreSlug] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const param = new URLSearchParams(window.location.search).get('store');
        setUrlStoreSlug(param ? param.trim() : '');
    }, [router.asPath]);

    const querySlug =
        typeof router.query.store === 'string' ? router.query.store.trim() : '';
    const effectiveSlug = querySlug || urlStoreSlug;
    const hasExplicitSlug = effectiveSlug.length > 0;
    const storeSlug = hasExplicitSlug ? effectiveSlug : undefined;

    const { data: store } = usePublicStore(storeSlug);
    const settingsStoreId = hasExplicitSlug ? (store?.id ?? null) : (store?.id ?? undefined);
    const { data: settings } = useSettings(settingsStoreId) || {};

    const resolvedStoreId = hasExplicitSlug
        ? (store?.id ? Number(store.id) : null)
        : (Number(store?.id || settings?.store_id) || 1);
    const isMainPlatformStore = !hasExplicitSlug && resolvedStoreId === 1;

    const businessName = isMainPlatformStore
        ? 'GoodLedger'
        : store?.name || settings?.business_name || 'GoodLedger';
    const logoUrl = isMainPlatformStore
        ? '/logo-square.png'
        : store?.logo_url || settings?.logo_url || '/logo-square.png';
    const businessHours =
        store?.branding?.operatingHours ||
        settings?.business_hours ||
        'Monday - Saturday: 8:00 AM - 5:00 PM';
    const physicalAddress =
        store?.address || settings?.physical_address || '';
    const facebookLink =
        store?.branding?.facebookUrl ||
        settings?.facebook_link ||
        '';

    const setAuth = useStore((state) => state.setAuth);
    const darkMode = useStore((state) => state.darkMode);
    const toggleDarkMode = useStore((state) => state.toggleDarkMode);

    const [activeCard, setActiveCard] = useState('login');
    const [forgotOpen, setForgotOpen] = useState(false);
    const [forgotInitialEmail, setForgotInitialEmail] = useState('');
    const [authError, setAuthError] = useState(null);
    const [regError, setRegError] = useState(null);
    const [pendingApprovalInfo, setPendingApprovalInfo] = useState(null);
    const [isDemoLoading, setIsDemoLoading] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [contactPrefill, setContactPrefill] = useState(null);
    const [tilt] = useState({ x: 0, y: 0 });
    const [canRenderWebGL, setCanRenderWebGL] = useState(false);

    useEffect(() => {
        setCanRenderWebGL(checkWebGLSupport());
        if (storeSlug) {
            router.prefetch?.(`/about?store=${encodeURIComponent(storeSlug)}`)?.catch(() => {});
        }
        router.prefetch?.('/pos')?.catch(() => {});
        router.prefetch?.('/register-store')?.catch(() => {});
        router.prefetch?.('/owner/add-store')?.catch(() => {});
    }, [router, storeSlug]);

    const completeLoginAndNavigate = async (userPayload) => {
        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
            try {
                localStorage.setItem('seaside_last_active_at', String(Date.now()));
                sessionStorage.setItem('pos_tab_initialized', 'true');
            } catch {
                // Ignore storage errors
            }
        }

        useStore.setState({ sessionLoaded: true });
        setAuth(userPayload);

        const targetRoute = isSystemOwner(userPayload) ? '/owner/add-store' : '/pos';
        const navigated = await router.replace(targetRoute);
        if (!navigated && typeof window !== 'undefined') {
            window.location.assign(targetRoute);
        }
    };

    const handleDemoLogin = async () => {
        if (isLoggingIn || isDemoLoading) return;
        setIsLoggingIn(true);
        setIsDemoLoading(true);
        setAuthError(null);
        setPendingApprovalInfo(null);

        try {
            await completeLoginAndNavigate({
                id: 'demo-user',
                name: 'Demo User',
                email: 'demo@gmail.com',
                role: 'Admin',
                isadmin: true,
                isAdmin: true,
                isDemo: true,
                store_id: resolvedStoreId ?? 1
            });
        } catch {
            setIsDemoLoading(false);
            setIsLoggingIn(false);
        }
    };

    const handleLogin = async (data) => {
        if (isLoggingIn) return;
        setIsLoggingIn(true);
        setAuthError(null);
        setPendingApprovalInfo(null);

        try {
            if (data.email === 'demo@gmail.com' && data.password === 'demodemo') {
                setIsDemoLoading(true);
                await completeLoginAndNavigate({
                    id: 'demo-user',
                    name: 'Demo User',
                    email: 'demo@gmail.com',
                    role: 'Admin',
                    isadmin: true,
                    isAdmin: true,
                    isDemo: true,
                    store_id: resolvedStoreId ?? 1
                });
                return;
            }

            const result = await login({
                email: data.email,
                password: data.password
            });

            if (result?.status === 'PENDING_APPROVAL') {
                setPendingApprovalInfo({
                    identifier: data.email.trim(),
                    title: 'Account Awaiting Admin Approval',
                    message:
                        result.message ||
                        'Your account is pending administrator approval before you can access the system.'
                });
                setIsLoggingIn(false);
                return;
            }

            if (result?.status === 'INVALID_CREDENTIALS' || result?.status === 'ERROR') {
                setAuthError(result.message || 'Invalid email or password.');
                setIsLoggingIn(false);
                return;
            }

            const authenticatedUser = result?.user || (result?.id ? result : null);
            if (authenticatedUser && authenticatedUser.id) {
                const userStoreId = Number(authenticatedUser.store_id) || 1;

                // Ensure non-System-Owner stores are active before entering /pos
                if (userStoreId !== 1) {
                    const { data: storeRow } = await supabase
                        .from('stores')
                        .select('id, name, is_active')
                        .eq('id', userStoreId)
                        .maybeSingle();

                    if (!storeRow || storeRow.is_active === false) {
                        setPendingApprovalInfo({
                            identifier: data.email.trim(),
                            title: 'Store Awaiting Payment & Activation',
                            message:
                                'Your store workspace is currently inactive. Please complete subscription payment and await GoodLedger System Owner activation before accessing POS.'
                        });
                        setIsLoggingIn(false);
                        return;
                    }
                }

                await completeLoginAndNavigate({
                    ...authenticatedUser,
                    isDemo: false
                });
            } else {
                setAuthError('Invalid email or password.');
                setIsLoggingIn(false);
            }
        } catch (err) {
            setAuthError(err?.message || 'Unable to sign in right now. Please try again.');
            setIsDemoLoading(false);
            setIsLoggingIn(false);
        }
    };

    const handleSignUp = async (data) => {
        setRegError(null);
        setPendingApprovalInfo(null);

        const cleanEmail = data.email.trim().toLowerCase();
        try {
            await registerAccount({
                name: data.name.trim(),
                email: cleanEmail,
                phone: data.phone.trim(),
                password: data.password,
                isAdmin: false,
                isApproved: false,
                categoryId: 2,
                storeId: resolvedStoreId ?? 1
            });

            setActiveCard('login');
            setPendingApprovalInfo({
                identifier: cleanEmail,
                title: 'Registration Submitted!',
                message:
                    'Your staff account has been created and is awaiting administrator approval before you can sign in.'
            });
            return true;
        } catch (err) {
            setRegError(err.message || 'Failed to create staff account. Please try again.');
            return false;
        }
    };

    const handleContactToggle = () => {
        if (activeCard === 'contact') {
            setActiveCard('login');
        } else {
            setContactPrefill({ email: '', message: '', focus: 'email', nonce: Date.now() });
            setActiveCard('contact');
        }
    };

    const handleOpenForgotPassword = (typedEmail) => {
        if (typeof typedEmail === 'string' && typedEmail.includes('@')) {
            setForgotInitialEmail(typedEmail.trim());
        }
        setForgotOpen(true);
    };

    const handleRequestApprovalFollowUp = () => {
        const identifier = pendingApprovalInfo?.identifier || '';
        const prefillEmail = identifier.includes('@') ? identifier : '';
        setContactPrefill({
            email: prefillEmail,
            message: `Hello Admin, I recently registered my account (${identifier || 'Staff'}) and would like to request payment verification / store activation for ${businessName}.`,
            focus: prefillEmail ? 'message' : 'email',
            nonce: Date.now()
        });
        setActiveCard('contact');
    };

    const switchCard = useCallback((nextCard) => {
        setActiveCard(nextCard);
        setAuthError(null);
        setRegError(null);
    }, []);

    const handleFocusSaasSignIn = useCallback(() => {
        switchCard('login');
        if (typeof document !== 'undefined') {
            const el = document.getElementById('goodledger-signin-section');
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [switchCard]);

    const authCardElement = (
        <VoltAuthCard
            activeCard={activeCard}
            onSwitchCard={switchCard}
            onLogin={handleLogin}
            onDemoLogin={handleDemoLogin}
            isDemoLoading={isDemoLoading}
            isLoggingIn={isLoggingIn}
            authError={authError}
            pendingApprovalInfo={pendingApprovalInfo}
            onDismissPending={() => setPendingApprovalInfo(null)}
            onNotifyAdmin={handleRequestApprovalFollowUp}
            onForgotPassword={handleOpenForgotPassword}
            onSignUp={handleSignUp}
            regError={regError}
            businessName={businessName}
            businessHours={businessHours}
            physicalAddress={physicalAddress}
            facebookLink={facebookLink}
            contactPrefill={contactPrefill}
            isDarkMode={darkMode}
            storeId={resolvedStoreId ?? 1}
        />
    );

    if (!hasExplicitSlug) {
        return (
            <>
                <Head>
                    <title>GoodLedger | POS, AI Sheet Scanner &amp; Station Operations SaaS</title>
                    <link rel="icon" href="/logo-square.png" />
                    <meta
                        name="description"
                        content="All-in-one multi-tenant POS, AI handwritten delivery log scanner, utang ledger, and filtration maintenance SaaS for water refilling stations and retail."
                    />
                </Head>

                <GoodLedgerSaasLanding
                    authCard={authCardElement}
                    onOpenSignIn={handleFocusSaasSignIn}
                    onTryDemo={handleDemoLogin}
                />

                <ForgotPasswordModal
                    isOpen={forgotOpen}
                    onClose={() => setForgotOpen(false)}
                    initialEmail={forgotInitialEmail}
                />

                <LandingGlobalStyles />
            </>
        );
    }

    return (
        <div className="seaside-landing-shell min-h-[100dvh] bg-[#070d18] bg-gradient-to-br from-[#f3fae6] via-[#ecfdf5] to-[#e0f2fe] dark:from-[#060b13] dark:via-[#08101c] dark:to-[#060b13] relative overflow-x-hidden font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between perspective-wrapper transition-colors duration-300">
            <Head>
                <title>{`${businessName} | Welcome`}</title>
                <link rel="icon" href={logoUrl} />
                <meta name="description" content={`${businessName} Enterprise Management System`} />
            </Head>

            <style jsx global>{`
                @media (max-width: 1023px) and (max-height: 780px) {
                    .seaside-volt-mobile-fit {
                        transform: scale(0.9);
                        transform-origin: center center;
                    }
                }
                @media (max-width: 1023px) and (max-height: 680px) {
                    .seaside-volt-mobile-fit {
                        transform: scale(0.8);
                        transform-origin: center center;
                    }
                }
            `}</style>

            {canRenderWebGL ? (
                <BackgroundErrorBoundary fallback={<StaticLandingFallback />}>
                    <LandingBackground tilt={tilt} />
                </BackgroundErrorBoundary>
            ) : (
                <StaticLandingFallback />
            )}

            <div id="tour-navbar" className="shrink-0 relative z-30">
                <LandingNavbar
                    activeCard={activeCard}
                    onToggleContact={handleContactToggle}
                    darkMode={darkMode}
                    toggleDarkMode={toggleDarkMode}
                    store={store}
                    settings={settings}
                />
            </div>

            <main className="relative z-20 flex-1 flex items-center justify-center px-3 py-2 sm:px-6 lg:px-12">
                <div className="seaside-landing-grid max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-12 items-center">
                    <div data-tour="hero-features" className="hidden lg:block">
                        <LandingHero store={store} settings={settings} />
                    </div>

                    <div className="seaside-volt-mobile-fit w-full flex justify-center lg:justify-end">
                        {authCardElement}
                    </div>
                </div>
            </main>

            <ForgotPasswordModal
                isOpen={forgotOpen}
                onClose={() => setForgotOpen(false)}
                initialEmail={forgotInitialEmail}
            />

            <LandingProductTour onSwitchCard={switchCard} storeName={businessName} />
            <LandingGlobalStyles />
        </div>
    );
}