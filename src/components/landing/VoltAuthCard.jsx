// src/components/landing/VoltAuthCard.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Lock } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { DEMO_STORE_ID, getManilaIsoTimestamp, getVoltThemeClasses, VoltAuthStyles } from './voltAuthStyles';
import { VoltSpeechBubble, VoltRobotHead, VoltMascotAttachments } from './VoltMascotRig';
import VoltLoginForm from './VoltLoginForm';
import VoltSignUpForm from './VoltSignUpForm';
import VoltContactForm from './VoltContactForm';

export default function VoltAuthCard({
                                         activeCard = 'login',
                                         onSwitchCard,
                                         onLogin,
                                         onDemoLogin,
                                         isDemoLoading = false,
                                         isLoggingIn = false,
                                         highlightDemo = false,
                                         authError = null,
                                         pendingApprovalInfo = null,
                                         onDismissPending,
                                         onNotifyAdmin,
                                         onForgotPassword,
                                         onSignUp,
                                         regError = null,
                                         businessName = 'GoodLedger',
                                         businessHours = '',
                                         physicalAddress = '',
                                         facebookLink = '',
                                         contactPrefill = null,
                                         isDarkMode: isDarkModeProp,
                                         storeId = null,
                                     }) {
    const storeDarkMode = useStore((s) => s.darkMode);
    const storeUserIsDemo = useStore((s) =>
        Boolean(s.user?.isDemo || Number(s.user?.store_id) === DEMO_STORE_ID)
    );
    const isDark = typeof isDarkModeProp === 'boolean' ? isDarkModeProp : Boolean(storeDarkMode);

    const parsedStoreId = Number(storeId);
    const targetStoreId =
        Number.isFinite(parsedStoreId) && parsedStoreId > 0 && parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;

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

    const contactEmailRef = useRef(null);
    const contactMessageRef = useRef(null);
    const celebrateTimerRef = useRef(null);

    const [eyesClosed, setEyesClosed] = useState(false);
    const [celebrateEyes, setCelebrateEyes] = useState(false);
    const [voltMessage, setVoltMessage] = useState(`Welcome to ${businessName}! 💧`);

    useEffect(() => () => clearTimeout(celebrateTimerRef.current), []);
    useEffect(() => setVoltMessage(`Welcome to ${businessName}! 💧`), [businessName]);

    useEffect(() => {
        setEyesClosed(false);
        setLocalRegError(null);
        if (activeCard !== 'contact') setContactStatus(null);
    }, [activeCard]);

    useEffect(() => {
        if (!contactPrefill) return undefined;
        setContactEmail(contactPrefill.email || '');
        setContactMessage(contactPrefill.message || '');
        setContactStatus(null);

        if (activeCard === 'contact') {
            const focusTimer = setTimeout(() => {
                if (contactPrefill.focus === 'message') contactMessageRef.current?.focus();
                else if (contactPrefill.focus === 'email') contactEmailRef.current?.focus();
            }, 60);
            return () => clearTimeout(focusTimer);
        }
        return undefined;
    }, [contactPrefill, activeCard]);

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
        if (type === 'password') {
            setEyesClosed(true);
            setVoltMessage('Eyes closed tight! Your password is safe with me! 🤫');
        } else {
            setEyesClosed(false);
            setVoltMessage(`Ready for ${businessName} while you type... 💧✨`);
        }
    };

    const handleInputBlur = () => {
        setEyesClosed(false);
        setVoltMessage(`Welcome to ${businessName}! 💧`);
    };

    const handleTogglePassword = () => {
        setShowPassword((prev) => {
            const next = !prev;
            setEyesClosed(true);
            setVoltMessage(next ? 'Password visible! Still not peeking! 🙈💧' : 'Vault locked tight! 💧');
            return next;
        });
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        if (isLoggingIn || isDemoLoading) return;

        setEyesClosed(false);
        setCelebrateEyes(true);
        setVoltMessage(`Verifying credentials for ${businessName}! 💧`);

        await onLogin?.({ email: loginEmail, password: loginPassword });

        clearTimeout(celebrateTimerRef.current);
        celebrateTimerRef.current = setTimeout(() => setCelebrateEyes(false), 1800);
    };

    const handleDemoClick = () => {
        if (isLoggingIn || isDemoLoading) return;
        setEyesClosed(false);
        setVoltMessage('Launching the read-only Demo Sandbox! 💧');
        onDemoLogin?.();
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
                password: regPassword,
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
        if (storeUserIsDemo || !targetStoreId) {
            setContactStatus({ type: 'error', text: 'Sending messages is disabled in Demo Mode.' });
            return;
        }

        setContactLoading(true);
        setContactStatus(null);

        try {
            const { error } = await supabase.from('contact_messages').insert([
                {
                    store_id: targetStoreId,
                    email: contactEmail.trim().toLowerCase(),
                    message: contactMessage.trim(),
                    created_at: getManilaIsoTimestamp(),
                },
            ]);
            if (error) throw error;

            setContactStatus({ type: 'success', text: `Message sent! ${businessName} will get back to you shortly.` });
            setContactMessage('');
            setVoltMessage('Message delivered! 💧📨');
        } catch (err) {
            setContactStatus({ type: 'error', text: err?.message || 'Could not send message right now.' });
        } finally {
            setContactLoading(false);
        }
    };

    const theme = getVoltThemeClasses(isDark);

    return (
        <div className="volt-login-root w-full flex justify-center items-center">
            <VoltAuthStyles />
            <div className="w-full max-w-[385px] sm:max-w-[400px] flex flex-col items-center relative my-0 pb-14 z-10 mx-auto">
                <VoltSpeechBubble voltMessage={voltMessage} />
                <VoltRobotHead eyesClosed={eyesClosed} celebrateEyes={celebrateEyes} />

                <div className="relative w-full z-20">
                    <VoltMascotAttachments businessName={businessName} />

                    <section
                        id="tour-auth-card"
                        style={theme.formCardSurfaceStyle}
                        className={`w-full rounded-[26px] p-4 sm:px-6 sm:py-4 relative z-20 backdrop-blur-xl transition-all duration-300 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
                    >
                        {activeCard !== 'contact' ? (
                            <div
                                id="tour-auth-tabs"
                                className={`w-full p-1 rounded-2xl flex items-center mb-3 transition-colors duration-300 ${
                                    isDark ? 'bg-[#080d18] border border-white/10' : 'bg-emerald-950/[0.06] border border-emerald-900/10 shadow-inner'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`w-1/2 py-1.5 px-3 rounded-xl text-[12.5px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                        activeCard === 'login'
                                            ? isDark ? 'bg-gradient-to-r from-emerald-950/75 to-slate-800/90 border border-emerald-500/45 text-white font-bold shadow-inner' : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark ? 'text-slate-300 hover:text-white font-semibold' : 'text-slate-500 hover:text-slate-800 font-semibold'
                                    }`}
                                >
                                    <Lock className={`w-3.5 h-3.5 ${theme.iconAccentClass}`} />
                                    <span>Sign In</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('signup')}
                                    className={`w-1/2 py-1.5 px-3 rounded-xl text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        activeCard === 'signup'
                                            ? isDark ? 'bg-gradient-to-r from-emerald-950/75 to-slate-800/90 border border-emerald-500/45 text-white font-bold shadow-inner' : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark ? 'text-slate-300 hover:text-white font-semibold' : 'text-slate-500 hover:text-slate-800 font-semibold'
                                    }`}
                                >
                                    <span className={`${theme.iconAccentClass} text-sm font-bold leading-none`}>+</span>
                                    <span>Staff Sign Up</span>
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between mb-3">
                                <span className={`text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-lime-400' : 'text-emerald-700'}`}>
                                    Contact {businessName}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                                        isDark ? 'text-slate-200 hover:text-white bg-[#0a101d] border-white/15' : 'text-slate-700 hover:text-slate-950 bg-white/90 border-emerald-900/15 shadow-xs'
                                    }`}
                                >
                                    Back to Sign In
                                </button>
                            </div>
                        )}

                        {activeCard === 'login' && (
                            <VoltLoginForm
                                isDark={isDark}
                                labelClass={theme.labelClass}
                                inputClass={theme.inputClass}
                                iconAccentClass={theme.iconAccentClass}
                                businessName={businessName}
                                loginEmail={loginEmail}
                                setLoginEmail={setLoginEmail}
                                loginPassword={loginPassword}
                                setLoginPassword={setLoginPassword}
                                showPassword={showPassword}
                                onTogglePassword={handleTogglePassword}
                                onInputFocus={handleInputFocus}
                                onInputBlur={handleInputBlur}
                                onSubmit={handleLoginSubmit}
                                onSwitchCard={onSwitchCard}
                                onForgotPassword={onForgotPassword}
                                onDemoClick={handleDemoClick}
                                isLoggingIn={isLoggingIn}
                                isDemoLoading={isDemoLoading}
                                highlightDemo={highlightDemo}
                                authError={authError}
                                pendingApprovalInfo={pendingApprovalInfo}
                                onDismissPending={onDismissPending}
                                onNotifyAdmin={onNotifyAdmin}
                            />
                        )}

                        {activeCard === 'signup' && (
                            <VoltSignUpForm
                                isDark={isDark}
                                labelClass={theme.labelClass}
                                autofillClass={theme.autofillClass}
                                inputClass={theme.inputClass}
                                iconAccentClass={theme.iconAccentClass}
                                businessName={businessName}
                                regName={regName}
                                setRegName={setRegName}
                                regEmail={regEmail}
                                setRegEmail={setRegEmail}
                                regPhoneDigits={regPhoneDigits}
                                setRegPhoneDigits={setRegPhoneDigits}
                                regPassword={regPassword}
                                setRegPassword={setRegPassword}
                                regConfirmPassword={regConfirmPassword}
                                setRegConfirmPassword={setRegConfirmPassword}
                                showRegPassword={showRegPassword}
                                setShowRegPassword={setShowRegPassword}
                                errorMessage={localRegError || regError}
                                isSigningUp={isSigningUp}
                                onInputFocus={handleInputFocus}
                                onInputBlur={handleInputBlur}
                                onSubmit={handleSignUpSubmit}
                            />
                        )}

                        {activeCard === 'contact' && (
                            <VoltContactForm
                                isDark={isDark}
                                labelClass={theme.labelClass}
                                inputClass={theme.inputClass}
                                iconAccentClass={theme.iconAccentClass}
                                businessName={businessName}
                                physicalAddress={physicalAddress}
                                businessHours={businessHours}
                                facebookLink={facebookLink}
                                contactEmailRef={contactEmailRef}
                                contactMessageRef={contactMessageRef}
                                contactEmail={contactEmail}
                                setContactEmail={setContactEmail}
                                contactMessage={contactMessage}
                                setContactMessage={setContactMessage}
                                contactStatus={contactStatus}
                                contactLoading={contactLoading}
                                canSend={!storeUserIsDemo && Boolean(targetStoreId)}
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