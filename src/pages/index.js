// src/pages/index.js
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../store/useStore';
import { useSettings } from '../hooks/useSettings';
import { login, register as registerAccount } from '../lib/api';

import LandingBackground from '../components/landing/LandingBackground';
import LandingNavbar from '../components/landing/LandingNavbar';
import LandingHero from '../components/landing/LandingHero';
import VoltAuthCard from '../components/landing/VoltAuthCard';
import LandingGlobalStyles from '../components/landing/LandingGlobalStyles';
import ForgotPasswordModal from '../components/landing/ForgotPasswordModal';
import LandingProductTour from '../components/landing/LandingProductTour';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ROBOT_LOGIN_SAYINGS = [
    'Pure water, clear ledgers—welcome aboard!',
    'Every gallon counted, every route ready!',
    'RO-fresh and ready—opening your station!',
    'Crystal-clear records, zero guesswork!'
];

const LOGIN_MATCH_HOLD_MS = 2000;

class BackgroundErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.warn('Landing background fallback activated:', error?.message || error);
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
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#cbeefe] dark:bg-[#041320]"
        />
    );
}

const DEMO_USER_PAYLOAD = {
    id: 'demo-user',
    name: 'Demo User',
    username: 'demo.admin',
    email: 'demo@gmail.com',
    role: { name: 'Admin' },
    isadmin: true,
    isAdmin: true,
    isDemo: true,
    store_id: 1,
    color: '#8DB600'
};

export default function SeasideNewLanding() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const shellRef = useRef(null);
    const loginDelayTimerRef = useRef(null);
    const isMountedRef = useRef(true);

    const { data: settings } = useSettings() || {};
    const businessHours =
        settings?.business_hours ||
        'Monday - Saturday: 8:00 AM - 5:00 PM for Delivery\nMonday, Wednesday, Friday and Saturday: 8:00 AM - 5:00 PM';
    const physicalAddress = settings?.physical_address || 'Laois, Labrador, Pangasinan';
    const facebookLink = settings?.facebook_link || 'https://www.facebook.com/61587059323111/';

    const setAuth = useStore((state) => state.setAuth);
    const darkMode = useStore((state) => state.darkMode);
    const toggleDarkMode = useStore((state) => state.toggleDarkMode);
    const storeUser = useStore((state) => state.user);

    const [activeCard, setActiveCard] = useState('login');
    const [forgotOpen, setForgotOpen] = useState(false);
    const [forgotInitialEmail, setForgotInitialEmail] = useState('');
    const [authError, setAuthError] = useState(null);
    const [regError, setRegError] = useState(null);
    const [pendingApprovalInfo, setPendingApprovalInfo] = useState(null);
    const [isDemoLoading, setIsDemoLoading] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [loginMatched, setLoginMatched] = useState(false);
    const [loginMatchedSaying, setLoginMatchedSaying] = useState(ROBOT_LOGIN_SAYINGS[0]);
    const [contactPrefill, setContactPrefill] = useState(null);
    const [tilt] = useState({ x: 0, y: 0 });
    const [diveSettled, setDiveSettled] = useState(true);

    const isDemo = Boolean(isDemoLoading || storeUser?.isDemo);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            if (loginDelayTimerRef.current) {
                clearTimeout(loginDelayTimerRef.current);
                loginDelayTimerRef.current = null;
            }
        };
    }, []);

    useIsomorphicLayoutEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (window.__SEASIDE_CINEMATIC_ACTIVE__) {
            setDiveSettled(false);
        } else {
            setDiveSettled(true);
        }

        const revealSubmergedUi = () => setDiveSettled(true);

        window.addEventListener('seaside-cinematic-submerge', revealSubmergedUi);
        window.addEventListener('seaside-cinematic-done', revealSubmergedUi);

        return () => {
            window.removeEventListener('seaside-cinematic-submerge', revealSubmergedUi);
            window.removeEventListener('seaside-cinematic-done', revealSubmergedUi);
        };
    }, []);

    useIsomorphicLayoutEffect(() => {
        if (typeof document === 'undefined') return undefined;
        const saved = [];
        let node = shellRef.current?.parentElement || null;

        while (node && node !== document.documentElement) {
            saved.push([node, node.getAttribute('style')]);
            node.style.setProperty('margin', '0px', 'important');
            node.style.setProperty('padding', '0px', 'important');
            node.style.setProperty('border', '0px none transparent', 'important');
            node.style.setProperty('border-radius', '0px', 'important');
            node.style.setProperty('outline', 'none', 'important');
            node.style.setProperty('box-shadow', 'none', 'important');
            node.style.setProperty('max-width', '100vw', 'important');
            node.style.setProperty('width', '100%', 'important');
            node.style.setProperty('background', 'transparent', 'important');
            node = node.parentElement;
        }

        const htmlEl = document.documentElement;
        const prevHtmlStyle = htmlEl.getAttribute('style');
        htmlEl.style.setProperty('margin', '0px', 'important');
        htmlEl.style.setProperty('padding', '0px', 'important');
        htmlEl.style.setProperty('border', '0px none transparent', 'important');
        htmlEl.style.setProperty(
            'background-color',
            darkMode ? '#041320' : '#cbeefe',
            'important'
        );

        return () => {
            saved.forEach(([el, prev]) => {
                if (prev === null) el.removeAttribute('style');
                else el.setAttribute('style', prev);
            });
            if (prevHtmlStyle === null) htmlEl.removeAttribute('style');
            else htmlEl.setAttribute('style', prevHtmlStyle);
        };
    }, [darkMode]);

    useEffect(() => {
        router.prefetch?.('/about')?.catch(() => {});
        router.prefetch?.('/resources')?.catch(() => {});
        router.prefetch?.('/pos')?.catch(() => {});
    }, [router]);

    const waitMs = (ms) =>
        new Promise((resolve) => {
            if (loginDelayTimerRef.current) {
                clearTimeout(loginDelayTimerRef.current);
            }
            loginDelayTimerRef.current = setTimeout(() => {
                loginDelayTimerRef.current = null;
                resolve();
            }, ms);
        });

    const completeLoginAndNavigate = async (userPayload) => {
        const saying =
            ROBOT_LOGIN_SAYINGS[Math.floor(Math.random() * ROBOT_LOGIN_SAYINGS.length)];
        setLoginMatchedSaying(saying);
        setLoginMatched(true);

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

        // Wait 2 seconds so the robot's thought cloud is clearly visible before proceeding
        await waitMs(LOGIN_MATCH_HOLD_MS);
        if (!isMountedRef.current) return;

        useStore.setState({ sessionLoaded: true });
        queryClient.clear();
        setAuth(userPayload);

        if (userPayload?.isDemo) {
            try {
                const { activateDemoSession } = await import('../utils/activateDemoSession');
                activateDemoSession({
                    setUser: setAuth,
                    queryClient
                });
            } catch {
                // Fallback if optional helper isn't present
            }
        }

        try {
            const navigated = await router.replace('/pos');
            if (!navigated && typeof window !== 'undefined') {
                window.location.assign('/pos');
            }
        } catch {
            if (typeof window !== 'undefined') {
                window.location.assign('/pos');
            }
        }
    };

    const handleDemoLogin = async () => {
        if (isLoggingIn || isDemoLoading) return;
        setIsDemoLoading(true);
        setIsLoggingIn(true);
        setLoginMatched(false);
        setAuthError(null);
        setPendingApprovalInfo(null);

        try {
            await completeLoginAndNavigate(DEMO_USER_PAYLOAD);
        } catch {
            if (!isMountedRef.current) return;
            setLoginMatched(false);
            setIsDemoLoading(false);
            setIsLoggingIn(false);
        }
    };

    const handleLogin = async (data) => {
        if (isLoggingIn) return;
        setIsLoggingIn(true);
        setLoginMatched(false);
        setAuthError(null);
        setPendingApprovalInfo(null);

        try {
            if (data.email === 'demo@gmail.com' && data.password === 'demodemo') {
                setIsDemoLoading(true);
                await completeLoginAndNavigate(DEMO_USER_PAYLOAD);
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
                setIsDemoLoading(false);
                setIsLoggingIn(false);
                return;
            }

            const authenticatedUser = result?.user || (result?.id ? result : null);
            if (authenticatedUser && authenticatedUser.id) {
                await completeLoginAndNavigate({
                    ...authenticatedUser,
                    isDemo: false
                });
            } else {
                setAuthError('Invalid email or password.');
                setIsDemoLoading(false);
                setIsLoggingIn(false);
            }
        } catch (err) {
            if (!isMountedRef.current) return;
            setAuthError(err?.message || 'Unable to sign in right now. Please try again.');
            setLoginMatched(false);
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
                categoryId: 2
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
            message: `Hello Admin, I recently registered my staff account (${identifier || 'Staff'}) and would like to request access approval for Seaside POS.`,
            focus: prefillEmail ? 'message' : 'email',
            nonce: Date.now()
        });
        setActiveCard('contact');
    };

    const switchCard = (nextCard) => {
        setActiveCard(nextCard);
        setAuthError(null);
        setRegError(null);
    };

    return (
        <>
            <Head>
                <title>Seaside | Welcome</title>
                <meta name="description" content="Seaside Enterprise Management System" />
            </Head>

            <BackgroundErrorBoundary fallback={<StaticLandingFallback />}>
                <LandingBackground tilt={tilt} />
            </BackgroundErrorBoundary>

            <div
                ref={shellRef}
                className={`seaside-landing-shell min-h-[100dvh] lg:h-[100dvh] w-screen max-w-none m-0 p-0 border-0 rounded-none bg-transparent relative z-10 overflow-x-hidden lg:overflow-hidden font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between ${
                    diveSettled ? 'seaside-dive-settled' : 'seaside-dive-approaching'
                }`}
            >
                <div id="tour-navbar" className="shrink-0 relative z-30 bg-transparent">
                    <LandingNavbar
                        activeCard={activeCard}
                        onToggleContact={handleContactToggle}
                        darkMode={darkMode}
                        toggleDarkMode={toggleDarkMode}
                    />
                </div>

                <main
                    className={`seaside-landing-main relative ${
                        loginMatched ? 'z-40' : 'z-20'
                    } flex-1 min-h-0 flex items-center justify-center px-3 py-1 sm:px-6 lg:px-12`}
                >
                    <div className="seaside-landing-grid max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-12 items-center">
                        <div data-tour="hero-features" className="hidden lg:block">
                            <LandingHero />
                        </div>

                        <div className="seaside-volt-mobile-fit w-full flex justify-center lg:justify-end">
                            <div className="relative w-full max-w-md rounded-3xl">
                                <VoltAuthCard
                                    activeCard={activeCard}
                                    onSwitchCard={switchCard}
                                    onLogin={handleLogin}
                                    onDemoLogin={handleDemoLogin}
                                    isDemoLoading={isDemoLoading}
                                    isLoggingIn={isLoggingIn}
                                    loginMatched={loginMatched}
                                    loginMatchedSaying={loginMatchedSaying}
                                    isDemo={isDemo}
                                    authError={authError}
                                    pendingApprovalInfo={pendingApprovalInfo}
                                    onDismissPending={() => setPendingApprovalInfo(null)}
                                    onNotifyAdmin={handleRequestApprovalFollowUp}
                                    onForgotPassword={handleOpenForgotPassword}
                                    onSignUp={handleSignUp}
                                    regError={regError}
                                    businessHours={businessHours}
                                    physicalAddress={physicalAddress}
                                    facebookLink={facebookLink}
                                    contactPrefill={contactPrefill}
                                    isDarkMode={darkMode}
                                />
                            </div>
                        </div>
                    </div>
                </main>

                {/* Submerged Inside-the-Bottle Footer */}
                <footer className="seaside-bottle-footer shrink-0 relative z-20 w-full bg-transparent border-0 shadow-none pt-1 pb-3 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center text-center text-[11.5px] sm:text-xs text-sky-950/85 dark:text-sky-100/80 tracking-wide font-medium">
                        <p className="leading-relaxed px-4 py-1 rounded-full bg-white/20 dark:bg-sky-950/20 backdrop-blur-[1.5px]">
                            &copy; {new Date().getFullYear()} Seaside Purified Water Refilling Station. All rights reserved. &bull; By{' '}
                            <span className="font-extrabold text-[#5f7d00] dark:text-lime-400 drop-shadow-[0_0_8px_rgba(141,182,0,0.45)]">
                                tijnara
                            </span>
                        </p>
                    </div>
                </footer>
            </div>

            <ForgotPasswordModal
                isOpen={forgotOpen}
                onClose={() => setForgotOpen(false)}
                initialEmail={forgotInitialEmail}
            />

            <LandingProductTour onSwitchCard={switchCard} isDemo={isDemo} />

            <LandingGlobalStyles />

            <style jsx global>{`
                html:has(.seaside-landing-shell),
                body:has(.seaside-landing-shell),
                body:has(.seaside-landing-shell) #__next,
                body:has(.seaside-landing-shell) #__next > *,
                .app:has(.seaside-landing-shell),
                .app:has(.seaside-landing-shell) .main,
                .app:has(.seaside-landing-shell) .container {
                    margin: 0 !important;
                    padding: 0 !important;
                    border: 0 !important;
                    border-radius: 0 !important;
                    outline: 0 !important;
                    box-shadow: none !important;
                    max-width: 100vw !important;
                    width: 100% !important;
                    background: ${darkMode ? '#041320' : '#cbeefe'} !important;
                    scrollbar-width: none !important;
                }
                html:has(.seaside-landing-shell)::-webkit-scrollbar,
                body:has(.seaside-landing-shell)::-webkit-scrollbar,
                .app:has(.seaside-landing-shell)::-webkit-scrollbar,
                .seaside-landing-shell::-webkit-scrollbar {
                    display: none !important;
                    width: 0 !important;
                    height: 0 !important;
                }
                .seaside-landing-shell,
                #tour-navbar,
                #tour-navbar > header,
                #tour-navbar > nav,
                .seaside-bottle-footer {
                    background: transparent !important;
                    border: 0 !important;
                    box-shadow: none !important;
                    backdrop-filter: none !important;
                    -webkit-backdrop-filter: none !important;
                }
                .seaside-dive-approaching {
                    opacity: 0;
                    transform: scale(0.965) translate3d(0, 12px, 0);
                    pointer-events: none;
                }
                .seaside-dive-settled {
                    opacity: 1;
                    transform: none;
                    transition:
                            opacity 680ms cubic-bezier(0.16, 1, 0.3, 1),
                            transform 680ms cubic-bezier(0.16, 1, 0.3, 1);
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-dive-approaching,
                    .seaside-dive-settled {
                        opacity: 1 !important;
                        transform: none !important;
                        transition: none !important;
                    }
                }
                @media (max-width: 1023px) and (max-height: 780px) {
                    .seaside-volt-mobile-fit {
                        transform: scale(0.88);
                        transform-origin: center center;
                    }
                }
                @media (max-width: 1023px) and (max-height: 680px) {
                    .seaside-volt-mobile-fit {
                        transform: scale(0.78);
                        transform-origin: center center;
                    }
                }
            `}</style>
        </>
    );
}