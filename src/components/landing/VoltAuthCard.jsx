// src/components/landing/VoltAuthCard.jsx
import React, { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { VOLT_AUTH_CSS } from './voltAuthStyles';
import {
    VoltDialogueBubble,
    VoltRobotHead,
    VoltCardLimbs
} from './VoltMascotStage';
import VoltLoginForm from './VoltLoginForm';
import VoltSignUpForm from './VoltSignUpForm';
import VoltContactForm from './VoltContactForm';

function RobotThoughtCloud({ message, isDark }) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="seaside-robot-thought-cloud pointer-events-none select-none absolute left-1 -top-[104px] sm:left-auto sm:right-[calc(50%+18px)] sm:-top-[96px] z-50 w-[232px] sm:w-[264px]"
        >
            <div className="relative w-full">
                <svg
                    viewBox="0 0 275 170"
                    className="w-full h-auto block overflow-visible"
                    aria-hidden="true"
                >
                    <defs>
                        <filter
                            id="seasideThoughtCloudFilter"
                            x="-16%"
                            y="-16%"
                            width="132%"
                            height="138%"
                        >
                            <feMorphology
                                in="SourceAlpha"
                                operator="dilate"
                                radius="1.5"
                                result="dilated"
                            />
                            <feFlood
                                floodColor={isDark ? '#38bdf8' : '#7dd3fc'}
                                floodOpacity={isDark ? '0.6' : '0.9'}
                                result="rimColor"
                            />
                            <feComposite
                                in="rimColor"
                                in2="dilated"
                                operator="in"
                                result="rim"
                            />
                            <feGaussianBlur
                                in="dilated"
                                stdDeviation="5"
                                result="blur"
                            />
                            <feOffset
                                in="blur"
                                dx="0"
                                dy="6"
                                result="offsetBlur"
                            />
                            <feFlood
                                floodColor={isDark ? '#020617' : '#0c4a6e'}
                                floodOpacity={isDark ? '0.55' : '0.2'}
                                result="shadowColor"
                            />
                            <feComposite
                                in="shadowColor"
                                in2="offsetBlur"
                                operator="in"
                                result="shadow"
                            />
                            <feMerge>
                                <feMergeNode in="shadow" />
                                <feMergeNode in="rim" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    <g filter="url(#seasideThoughtCloudFilter)" fill="#ffffff">
                        {/* Interior body + all-around scalloped cumulus puffs */}
                        <ellipse cx="122" cy="72" rx="84" ry="40" />
                        <circle cx="38" cy="74" r="23" />
                        <circle cx="56" cy="47" r="24" />
                        <circle cx="88" cy="33" r="25" />
                        <circle cx="124" cy="29" r="26" />
                        <circle cx="160" cy="35" r="25" />
                        <circle cx="190" cy="51" r="24" />
                        <circle cx="204" cy="76" r="23" />
                        <circle cx="184" cy="99" r="23" />
                        <circle cx="152" cy="109" r="24" />
                        <circle cx="114" cy="111" r="25" />
                        <circle cx="74" cy="103" r="24" />
                        <circle cx="48" cy="93" r="20" />

                        {/* Trailing thought dots pointing down-right toward the robot head */}
                        <circle cx="198" cy="134" r="11" />
                        <circle cx="225" cy="149" r="7.5" />
                        <circle cx="246" cy="160" r="4.5" />
                    </g>
                </svg>

                <div
                    style={{ left: '12%', width: '64%', top: '18%', height: '55%' }}
                    className="absolute flex flex-col items-center justify-center text-center px-2"
                >
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#5f7d00] mb-0.5">
                        Seaside Station
                    </span>
                    <span className="text-[11px] sm:text-[11.5px] font-extrabold leading-snug text-slate-800">
                        {message}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function VoltAuthCard({
                                         activeCard = 'login',
                                         onSwitchCard,
                                         onLogin,
                                         onDemoLogin,
                                         isDemoLoading = false,
                                         isLoggingIn = false,
                                         loginMatched = false,
                                         loginMatchedSaying = 'Pure water, clear ledgers—welcome aboard!',
                                         authError = null,
                                         pendingApprovalInfo = null,
                                         onDismissPending,
                                         onNotifyAdmin,
                                         onForgotPassword,
                                         onSignUp,
                                         regError = null,
                                         businessHours = '',
                                         physicalAddress = '',
                                         facebookLink = '',
                                         contactPrefill = null,
                                         isDarkMode: isDarkModeProp
                                     }) {
    const storeDarkMode = useStore((s) => s.darkMode);
    const isDark = typeof isDarkModeProp === 'boolean' ? isDarkModeProp : Boolean(storeDarkMode);

    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [regName, setRegName] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPhoneDigits, setRegPhoneDigits] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regConfirmPassword, setRegConfirmPassword] = useState('');
    const [showRegPassword, setShowRegPassword] = useState(false);
    const [localRegError, setLocalRegError] = useState(null);
    const [isSigningUp, setIsSigningUp] = useState(false);

    const [contactEmail, setContactEmail] = useState('');
    const [contactMessage, setContactMessage] = useState('');
    const [contactLoading, setContactLoading] = useState(false);
    const [contactStatus, setContactStatus] = useState(null);

    const [eyesClosed, setEyesClosed] = useState(false);
    const [celebrateEyes, setCelebrateEyes] = useState(false);
    const [voltMessage, setVoltMessage] = useState('Look at our pure Seaside water! 💧');

    useEffect(() => {
        if (contactPrefill) {
            setContactEmail(contactPrefill.email || '');
            setContactMessage(contactPrefill.message || '');
            setContactStatus(null);
        }
    }, [contactPrefill]);

    useEffect(() => {
        if (loginMatched) {
            setEyesClosed(false);
            setCelebrateEyes(true);
        }
    }, [loginMatched]);

    useEffect(() => {
        if (authError) {
            setCelebrateEyes(false);
            setVoltMessage('Oops! Double-check your login details! 💧');
        }
    }, [authError]);

    useEffect(() => {
        if (regError) {
            setVoltMessage('Hmm, could not register yet—check details below! 💧');
        }
    }, [regError]);

    const handleInputFocus = (type) => {
        if (isLoggingIn || loginMatched) return;
        setEyesClosed(true);
        if (type === 'password') {
            setVoltMessage('Eyes closed tight! Your password is safe with me! 🤫');
        } else {
            setVoltMessage({
                text: 'Showing off pure Seaside water while you type...',
                variant: 'typing-water'
            });
        }
    };

    const handleInputBlur = () => {
        if (isLoggingIn || loginMatched) return;
        setEyesClosed(false);
        setVoltMessage('Look at our pure Seaside water! 💧');
    };

    const handleTogglePassword = () => {
        setShowPassword((prev) => {
            const next = !prev;
            setVoltMessage(
                next
                    ? 'Password visible! Still not peeking! 🙈💧'
                    : 'Seaside vault locked tight! 💧'
            );
            return next;
        });
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        if (isLoggingIn || isDemoLoading) return;

        setEyesClosed(false);

        await onLogin?.({
            email: loginEmail,
            password: loginPassword
        });
    };

    const handleDemoClick = () => {
        if (isLoggingIn || isDemoLoading) return;
        setLoginEmail('demo@gmail.com');
        setLoginPassword('demodemo');
        onDemoLogin?.();
    };

    const sanitizePhDigits = (val) => {
        let digits = String(val || '').replace(/\D/g, '');
        if (digits.startsWith('63') && digits.length > 10) digits = digits.slice(2);
        if (digits.startsWith('0')) digits = digits.slice(1);
        return digits.slice(0, 10);
    };

    const handleSignUpSubmit = async (e) => {
        e.preventDefault();
        setLocalRegError(null);

        if (!regName.trim() || !regEmail.trim() || !regPassword) {
            setLocalRegError('Full name, email, and password are required.');
            return;
        }
        if (!/^9\d{9}$/.test(regPhoneDigits)) {
            setLocalRegError('Please enter a valid 10-digit Philippine mobile number (+639XXXXXXXXX).');
            return;
        }
        if (regPassword.length < 6) {
            setLocalRegError('Password must be at least 6 characters.');
            return;
        }
        if (regPassword !== regConfirmPassword) {
            setLocalRegError('Passwords do not match.');
            return;
        }

        setIsSigningUp(true);
        setEyesClosed(false);
        setVoltMessage('Submitting your staff account for approval! 💧');

        try {
            const ok = await onSignUp?.({
                name: regName.trim(),
                email: regEmail.trim(),
                phone: `+63${regPhoneDigits}`,
                password: regPassword
            });
            if (ok) {
                setRegName('');
                setRegEmail('');
                setRegPhoneDigits('');
                setRegPassword('');
                setRegConfirmPassword('');
                setVoltMessage('Account submitted! Admin will review it soon! ✨');
            }
        } finally {
            setIsSigningUp(false);
        }
    };

    const handleContactSubmit = async (e) => {
        e.preventDefault();
        if (!contactEmail.trim() || !contactMessage.trim()) return;
        setContactLoading(true);
        setContactStatus(null);

        try {
            const now = new Date();
            const manilaParts = new Intl.DateTimeFormat('sv-SE', {
                timeZone: 'Asia/Manila',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            })
                .format(now)
                .replace(' ', 'T');
            const isoManila = new Date(`${manilaParts}+08:00`).toISOString();

            const { error } = await supabase.from('contact_messages').insert([
                {
                    email: contactEmail.trim().toLowerCase(),
                    message: contactMessage.trim(),
                    created_at: isoManila
                }
            ]);

            if (error) throw error;

            setContactStatus({
                type: 'success',
                text: 'Message sent! Our Seaside team will get back to you shortly.'
            });
            setContactMessage('');
            setVoltMessage('Message delivered to Seaside HQ! 💧📨');
        } catch (err) {
            setContactStatus({
                type: 'error',
                text: err?.message || 'Could not send message right now.'
            });
        } finally {
            setContactLoading(false);
        }
    };

    const formCardSurfaceStyle = isDark
        ? {
            background:
                'linear-gradient(180deg, rgba(16, 24, 40, 0.95) 0%, rgba(10, 16, 28, 0.98) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            boxShadow:
                '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 35px -5px rgba(16, 185, 129, 0.08)'
        }
        : {
            background:
                'linear-gradient(155deg, rgba(255, 255, 255, 0.94) 0%, rgba(240, 253, 248, 0.96) 52%, rgba(224, 246, 240, 0.98) 100%)',
            border: '1.5px solid rgba(16, 185, 129, 0.28)',
            boxShadow:
                '0 24px 48px -12px rgba(14, 116, 144, 0.18), 0 8px 24px -6px rgba(16, 185, 129, 0.14), inset 0 1.5px 2px rgba(255, 255, 255, 1)'
        };

    const labelClass = isDark ? 'text-slate-300' : 'text-slate-600';

    const inputClass = isDark
        ? 'bg-[#080e1b] border-[#1e293b] text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:ring-lime-400 shadow-inner'
        : 'bg-white border-emerald-900/15 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-emerald-500/25 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)]';

    const iconAccentClass = isDark ? 'text-lime-400' : 'text-emerald-600';
    const isAuthBusy = Boolean(isLoggingIn || isDemoLoading || loginMatched);

    return (
        <div className="volt-login-root w-full flex justify-center items-center">
            <style jsx>{VOLT_AUTH_CSS}</style>
            <style jsx global>{`
                @keyframes seasideThoughtPop {
                    0% {
                        opacity: 0;
                        transform: scale(0.45) translateY(8px);
                    }
                    72% {
                        opacity: 1;
                        transform: scale(1.03) translateY(-2px);
                    }
                    100% {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }
                .seaside-robot-thought-cloud {
                    transform-origin: 90% 94%;
                    animation: seasideThoughtPop 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-robot-thought-cloud {
                        animation: none !important;
                    }
                }
            `}</style>

            <div className="w-full max-w-[385px] sm:max-w-[400px] flex flex-col items-center relative pt-6 sm:pt-8 pb-10 z-10 mx-auto">
                <div
                    aria-hidden={isAuthBusy}
                    className={
                        isAuthBusy
                            ? 'invisible pointer-events-none select-none'
                            : 'transition-opacity duration-150'
                    }
                >
                    <VoltDialogueBubble voltMessage={voltMessage} />
                </div>

                <div className="relative w-full flex flex-col items-center">
                    {loginMatched && (
                        <RobotThoughtCloud
                            message={loginMatchedSaying}
                            isDark={isDark}
                        />
                    )}
                    <VoltRobotHead
                        eyesClosed={eyesClosed && !loginMatched}
                        celebrateEyes={celebrateEyes || loginMatched}
                    />
                </div>

                <div className="relative w-full z-20">
                    <VoltCardLimbs />

                    <section
                        id="tour-auth-card"
                        style={formCardSurfaceStyle}
                        className={`w-full rounded-[26px] p-4 sm:px-6 sm:py-4 relative z-20 backdrop-blur-xl transition-all duration-300 ${
                            isDark ? 'text-slate-100' : 'text-slate-800'
                        }`}
                    >
                        {activeCard !== 'contact' ? (
                            <div
                                id="tour-auth-tabs"
                                className={`w-full p-1 rounded-2xl flex items-center mb-3 transition-colors duration-300 ${
                                    isAuthBusy ? 'pointer-events-none' : ''
                                } ${
                                    isDark
                                        ? 'bg-[#0a101d] border border-white/5'
                                        : 'bg-emerald-950/[0.06] border border-emerald-900/10 shadow-inner'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`w-1/2 py-1.5 px-3 rounded-xl text-[12.5px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                        activeCard === 'login'
                                            ? isDark
                                                ? 'bg-gradient-to-r from-emerald-950/60 to-slate-800/80 border border-emerald-500/40 text-white font-bold shadow-inner'
                                                : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark
                                                ? 'text-slate-400 hover:text-slate-200 font-semibold'
                                                : 'text-slate-500 hover:text-slate-800 font-semibold'
                                    }`}
                                >
                                    <Lock className={`w-3.5 h-3.5 ${iconAccentClass}`} />
                                    <span>Sign In</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('signup')}
                                    className={`w-1/2 py-1.5 px-3 rounded-xl text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        activeCard === 'signup'
                                            ? isDark
                                                ? 'bg-gradient-to-r from-emerald-950/60 to-slate-800/80 border border-emerald-500/40 text-white font-bold shadow-inner'
                                                : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark
                                                ? 'text-slate-400 hover:text-slate-200 font-semibold'
                                                : 'text-slate-500 hover:text-slate-800 font-semibold'
                                    }`}
                                >
                                    <span className={`${iconAccentClass} text-sm font-bold leading-none`}>+</span>
                                    <span>Staff Sign Up</span>
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between mb-3">
                                <span
                                    className={`text-xs font-extrabold uppercase tracking-wider ${
                                        isDark ? 'text-lime-400' : 'text-emerald-700'
                                    }`}
                                >
                                    Contact Seaside Station
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                                        isDark
                                            ? 'text-slate-300 hover:text-white bg-[#0a101d] border-slate-800'
                                            : 'text-slate-700 hover:text-slate-950 bg-white/90 border-emerald-900/15 shadow-xs'
                                    }`}
                                >
                                    Back to Sign In
                                </button>
                            </div>
                        )}

                        {activeCard === 'login' && (
                            <div
                                aria-busy={isAuthBusy}
                                className={
                                    isAuthBusy
                                        ? 'pointer-events-none select-none opacity-90 transition-opacity duration-150'
                                        : 'transition-opacity duration-150'
                                }
                            >
                                <VoltLoginForm
                                    isDark={isDark}
                                    labelClass={labelClass}
                                    inputClass={inputClass}
                                    iconAccentClass={iconAccentClass}
                                    loginEmail={loginEmail}
                                    setLoginEmail={setLoginEmail}
                                    loginPassword={loginPassword}
                                    setLoginPassword={setLoginPassword}
                                    showPassword={showPassword}
                                    onTogglePassword={handleTogglePassword}
                                    onInputFocus={handleInputFocus}
                                    onInputBlur={handleInputBlur}
                                    onSubmit={handleLoginSubmit}
                                    onDemoClick={handleDemoClick}
                                    onSwitchCard={onSwitchCard}
                                    onForgotPassword={onForgotPassword}
                                    pendingApprovalInfo={pendingApprovalInfo}
                                    onDismissPending={onDismissPending}
                                    onNotifyAdmin={onNotifyAdmin}
                                    authError={authError}
                                    isLoggingIn={Boolean(isLoggingIn || loginMatched)}
                                    isDemoLoading={isDemoLoading}
                                />
                            </div>
                        )}

                        {activeCard === 'signup' && (
                            <VoltSignUpForm
                                isDark={isDark}
                                labelClass={labelClass}
                                inputClass={inputClass}
                                iconAccentClass={iconAccentClass}
                                regName={regName}
                                setRegName={setRegName}
                                regEmail={regEmail}
                                setRegEmail={setRegEmail}
                                regPhoneDigits={regPhoneDigits}
                                onPhoneDigitsChange={(val) => setRegPhoneDigits(sanitizePhDigits(val))}
                                regPassword={regPassword}
                                setRegPassword={setRegPassword}
                                regConfirmPassword={regConfirmPassword}
                                setRegConfirmPassword={setRegConfirmPassword}
                                showRegPassword={showRegPassword}
                                onToggleRegPassword={() => setShowRegPassword((p) => !p)}
                                onInputFocus={handleInputFocus}
                                onInputBlur={handleInputBlur}
                                onSubmit={handleSignUpSubmit}
                                localRegError={localRegError}
                                regError={regError}
                                isSigningUp={isSigningUp}
                            />
                        )}

                        {activeCard === 'contact' && (
                            <VoltContactForm
                                isDark={isDark}
                                labelClass={labelClass}
                                inputClass={inputClass}
                                iconAccentClass={iconAccentClass}
                                physicalAddress={physicalAddress}
                                businessHours={businessHours}
                                facebookLink={facebookLink}
                                contactStatus={contactStatus}
                                contactEmail={contactEmail}
                                setContactEmail={setContactEmail}
                                contactMessage={contactMessage}
                                setContactMessage={setContactMessage}
                                contactLoading={contactLoading}
                                onInputFocus={handleInputFocus}
                                onInputBlur={handleInputBlur}
                                onSubmit={handleContactSubmit}
                            />
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}