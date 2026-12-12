// src/components/landing/VoltAuthCard.jsx
import React, { useState, useEffect, useRef, useId } from 'react';
import {
    Lock,
    Mail,
    Eye,
    EyeOff,
    ArrowRight,
    Loader2,
    Check,
    User,
    Phone,
    MapPin,
    Clock,
    Send,
    AlertCircle,
    X
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';

function getManilaIsoTimestamp() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        }).formatToParts(new Date());
        const get = (type) => parts.find((p) => p.type === type)?.value || '00';
        return new Date(
            `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
        ).toISOString();
    } catch {
        return new Date().toISOString();
    }
}

export default function VoltAuthCard({
                                         activeCard = 'login', // 'login' | 'signup' | 'contact'
                                         onSwitchCard,
                                         onLogin,
                                         onDemoLogin,
                                         isDemoLoading = false,
                                         isLoggingIn = false,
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
                                         storeId = 1
                                     }) {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const storeDarkMode = useStore((s) => s.darkMode);
    const isDark = typeof isDarkModeProp === 'boolean' ? isDarkModeProp : Boolean(storeDarkMode);
    const targetStoreId = Number(storeId) || 1;

    // Login form state
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Staff Sign Up form state
    const [regName, setRegName] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPhoneDigits, setRegPhoneDigits] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regConfirmPassword, setRegConfirmPassword] = useState('');
    const [showRegPassword, setShowRegPassword] = useState(false);
    const [localRegError, setLocalRegError] = useState(null);
    const [isSigningUp, setIsSigningUp] = useState(false);

    // Contact form state
    const [contactEmail, setContactEmail] = useState('');
    const [contactMessage, setContactMessage] = useState('');
    const [contactLoading, setContactLoading] = useState(false);
    const [contactStatus, setContactStatus] = useState(null);

    const contactEmailRef = useRef(null);
    const contactMessageRef = useRef(null);
    const celebrateTimerRef = useRef(null);

    // Volt interactive mascot state
    const [eyesClosed, setEyesClosed] = useState(false);
    const [celebrateEyes, setCelebrateEyes] = useState(false);
    const [voltMessage, setVoltMessage] = useState(`Welcome to ${businessName}! 💧`);

    useEffect(() => {
        return () => {
            if (celebrateTimerRef.current) {
                clearTimeout(celebrateTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        setVoltMessage(`Welcome to ${businessName}! 💧`);
    }, [businessName]);

    useEffect(() => {
        setEyesClosed(false);
        setLocalRegError(null);
        if (activeCard !== 'contact') {
            setContactStatus(null);
        }
    }, [activeCard]);

    useEffect(() => {
        if (!contactPrefill) return;
        setContactEmail(contactPrefill.email || '');
        setContactMessage(contactPrefill.message || '');
        setContactStatus(null);

        if (activeCard === 'contact') {
            const focusTimer = setTimeout(() => {
                if (contactPrefill.focus === 'message') {
                    contactMessageRef.current?.focus();
                } else if (contactPrefill.focus === 'email') {
                    contactEmailRef.current?.focus();
                }
            }, 60);
            return () => clearTimeout(focusTimer);
        }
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
            setVoltMessage(
                next
                    ? 'Password visible! Still not peeking! 🙈💧'
                    : 'Vault locked tight! 💧'
            );
            return next;
        });
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        if (isLoggingIn || isDemoLoading) return;

        setEyesClosed(false);
        setCelebrateEyes(true);
        setVoltMessage(`Verifying credentials for ${businessName}! 💧`);

        await onLogin?.({
            email: loginEmail,
            password: loginPassword
        });

        if (celebrateTimerRef.current) {
            clearTimeout(celebrateTimerRef.current);
        }
        celebrateTimerRef.current = setTimeout(() => {
            setCelebrateEyes(false);
        }, 1800);
    };

    const handleDemoClick = () => {
        if (isLoggingIn || isDemoLoading) return;
        setLoginEmail('demo@gmail.com');
        setLoginPassword('demodemo');
        setEyesClosed(false);
        setVoltMessage('Demo credentials loaded! Ready to explore! 💧');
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
            const isoManila = getManilaIsoTimestamp();

            const { error } = await supabase.from('contact_messages').insert([
                {
                    store_id: targetStoreId,
                    email: contactEmail.trim().toLowerCase(),
                    message: contactMessage.trim(),
                    created_at: isoManila
                }
            ]);

            if (error) throw error;

            setContactStatus({
                type: 'success',
                text: `Message sent! ${businessName} will get back to you shortly.`
            });
            setContactMessage('');
            setVoltMessage('Message delivered! 💧📨');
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
                'linear-gradient(180deg, rgba(15, 22, 36, 0.96) 0%, rgba(9, 14, 25, 0.98) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow:
                '0 25px 50px -12px rgba(0, 0, 0, 0.82), 0 0 35px -5px rgba(132, 204, 22, 0.1)'
        }
        : {
            background:
                'linear-gradient(155deg, rgba(255, 255, 255, 0.94) 0%, rgba(240, 253, 248, 0.96) 52%, rgba(224, 246, 240, 0.98) 100%)',
            border: '1.5px solid rgba(16, 185, 129, 0.28)',
            boxShadow:
                '0 24px 48px -12px rgba(14, 116, 144, 0.18), 0 8px 24px -6px rgba(16, 185, 129, 0.14), inset 0 1.5px 2px rgba(255, 255, 255, 1)'
        };

    const labelClass = isDark ? 'text-slate-300' : 'text-slate-600';

    const autofillClass = isDark ? 'volt-input-dark' : 'volt-input-light';

    const inputClass = isDark
        ? `${autofillClass} seaside-glass-input bg-[#080e1b] border-slate-700/80 text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:ring-lime-400/35 shadow-inner`
        : `${autofillClass} seaside-glass-input bg-white border-emerald-900/15 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-emerald-500/25 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)]`;

    const iconAccentClass = isDark ? 'text-lime-400' : 'text-emerald-600';

    // Scoped SVG IDs
    const ids = {
        palm: `appleMetalPalm-${uid}`,
        finger: `appleMetalFinger-${uid}`,
        cuff: `appleMetalCuff-${uid}`,
        peaceShimmer: `peaceShimmerGrad-${uid}`,
        peaceClip: `peaceArmorClip-${uid}`,
        peaceLimeGlow: `peaceLimeGlow-${uid}`,
        peaceCyanGlow: `peaceCyanGlow-${uid}`,
        leftBootBody: `leftBootAppleBody-${uid}`,
        leftBootStrut: `leftBootAppleStrut-${uid}`,
        leftBootShimmer: `leftBootShimmerGrad-${uid}`,
        leftBootClip: `leftBootArmorClip-${uid}`,
        leftBoosterOuter: `leftBoosterOuter-${uid}`,
        leftBoosterCore: `leftBoosterCore-${uid}`,
        rightBootBody: `rightBootAppleBody-${uid}`,
        rightBootStrut: `rightBootAppleStrut-${uid}`,
        rightBootShimmer: `rightBootShimmerGrad-${uid}`,
        rightBootClip: `rightBootArmorClip-${uid}`,
        rightBoosterOuter: `rightBoosterOuter-${uid}`,
        rightBoosterCore: `rightBoosterCore-${uid}`
    };

    return (
        <div className="volt-login-root w-full flex justify-center items-center">
            <style>{`
                /* Prevent Chrome/Edge Autofill from turning dark-mode inputs bright white/blue */
                .volt-login-root .volt-input-dark:-webkit-autofill,
                .volt-login-root .volt-input-dark:-webkit-autofill:hover,
                .volt-login-root .volt-input-dark:-webkit-autofill:focus,
                .volt-login-root .volt-input-dark:-webkit-autofill:active {
                    -webkit-box-shadow: 0 0 0 1000px #080e1b inset !important;
                    -webkit-text-fill-color: #f1f5f9 !important;
                    caret-color: #a3e635 !important;
                    border-color: rgba(163, 230, 53, 0.45) !important;
                    transition: background-color 5000s ease-in-out 0s;
                }

                .volt-login-root .volt-input-light:-webkit-autofill,
                .volt-login-root .volt-input-light:-webkit-autofill:hover,
                .volt-login-root .volt-input-light:-webkit-autofill:focus,
                .volt-login-root .volt-input-light:-webkit-autofill:active {
                    -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
                    -webkit-text-fill-color: #0f172a !important;
                    caret-color: #059669 !important;
                    border-color: rgba(16, 185, 129, 0.4) !important;
                    transition: background-color 5000s ease-in-out 0s;
                }

                @keyframes voltSippingBob {
                    0%, 100% {
                        transform: translateY(0px) rotate(0deg);
                    }
                    25% {
                        transform: translateY(-4px) rotate(-0.5deg);
                    }
                    50% {
                        transform: translateY(-1px) rotate(0deg);
                    }
                    70% {
                        transform: translateY(-6px) scale(1.01) rotate(0.5deg);
                    }
                    85% {
                        transform: translateY(-2px) scale(0.995);
                    }
                }
                .volt-login-root .robot-sipping-bob {
                    animation: voltSippingBob 2.6s ease-in-out infinite;
                }

                @keyframes voltHydroFootLeft {
                    0%, 100% {
                        transform: translateY(0px) rotate(0deg);
                    }
                    25% {
                        transform: translateY(-5px) rotate(-5deg);
                    }
                    50% {
                        transform: translateY(2px) rotate(2.5deg);
                    }
                    75% {
                        transform: translateY(-2.5px) rotate(-2.5deg);
                    }
                }
                .volt-login-root .robot-foot-left {
                    animation: voltHydroFootLeft 2.6s ease-in-out infinite;
                    transform-origin: top center;
                }

                @keyframes voltHydroFootRight {
                    0%, 100% {
                        transform: translateY(0px) rotate(0deg);
                    }
                    25% {
                        transform: translateY(2px) rotate(2.5deg);
                    }
                    50% {
                        transform: translateY(-5.5px) rotate(5deg);
                    }
                    75% {
                        transform: translateY(1px) rotate(-2.5deg);
                    }
                }
                .volt-login-root .robot-foot-right {
                    animation: voltHydroFootRight 2.6s ease-in-out infinite;
                    transform-origin: top center;
                }

                @keyframes voltThrusterConePulse {
                    0%, 100% {
                        transform: scaleX(0.9) scaleY(0.88);
                        opacity: 0.78;
                    }
                    45% {
                        transform: scaleX(1.24) scaleY(1.24);
                        opacity: 1;
                    }
                    75% {
                        transform: scaleX(1.08) scaleY(1.05);
                        opacity: 0.9;
                    }
                }
                .volt-login-root .thruster-cone {
                    animation: voltThrusterConePulse 1.15s ease-in-out infinite;
                    transform-origin: 41px 21px;
                }

                @keyframes voltBoosterWaveRing {
                    0% {
                        transform: translateY(0px) scaleX(0.75);
                        opacity: 0.95;
                    }
                    100% {
                        transform: translateY(22px) scaleX(1.45);
                        opacity: 0;
                    }
                }
                .volt-login-root .booster-ring-1 {
                    animation: voltBoosterWaveRing 1.2s ease-out infinite;
                    transform-origin: 41px 24px;
                }
                .volt-login-root .booster-ring-2 {
                    animation: voltBoosterWaveRing 1.2s ease-out infinite 0.6s;
                    transform-origin: 41px 24px;
                }

                @keyframes voltThrusterBubbleDrift {
                    0% {
                        transform: translateY(0px) scale(0.75);
                        opacity: 0.95;
                    }
                    65% {
                        transform: translateY(15px) scale(1.15);
                        opacity: 0.75;
                    }
                    100% {
                        transform: translateY(26px) scale(0.45);
                        opacity: 0;
                    }
                }
                .volt-login-root .thruster-bubble-a {
                    animation: voltThrusterBubbleDrift 1.45s ease-out infinite;
                }
                .volt-login-root .thruster-bubble-b {
                    animation: voltThrusterBubbleDrift 1.75s ease-out infinite 0.4s;
                }
                .volt-login-root .thruster-bubble-c {
                    animation: voltThrusterBubbleDrift 1.35s ease-out infinite 0.8s;
                }

                @keyframes voltPeaceWave {
                    0%, 100% {
                        transform: rotate(-10deg) translateY(0px);
                    }
                    50% {
                        transform: rotate(-3deg) translateY(-2px);
                    }
                }
                .volt-login-root .peace-hand-wave {
                    animation: voltPeaceWave 2.4s ease-in-out infinite;
                    transform-origin: bottom center;
                }

                @keyframes voltNaturalBlink {
                    0%, 92%, 100% {
                        transform: scaleY(1);
                    }
                    96% {
                        transform: scaleY(0.12);
                    }
                }
                .volt-login-root .eye-blink {
                    animation: voltNaturalBlink 4.2s infinite ease-in-out;
                    transform-origin: center;
                }

                .volt-login-root .apple-metal-head {
                    background: linear-gradient(
                        155deg,
                        #f7fee7 0%,
                        #bef264 16%,
                        #84cc16 46%,
                        #4d7c0f 80%,
                        #365314 100%
                    );
                    border: 1.8px solid #d9f99d;
                    box-shadow:
                        0 10px 24px rgba(54, 83, 20, 0.45),
                        0 0 18px rgba(132, 204, 22, 0.35),
                        inset 0 2px 3px rgba(255, 255, 255, 0.88),
                        inset 0 -3px 6px rgba(26, 46, 5, 0.65);
                }

                .volt-login-root .apple-metal-bolt {
                    background: linear-gradient(180deg, #ecfccb 0%, #84cc16 48%, #3f6212 100%);
                    border: 1px solid #bef264;
                    box-shadow:
                        inset 0 1px 1.5px rgba(255, 255, 255, 0.85),
                        0 2px 6px rgba(0, 0, 0, 0.35);
                }

                .volt-login-root .apple-metal-paw {
                    background: linear-gradient(145deg, #ecfccb 0%, #a3e635 30%, #65a30d 72%, #365314 100%);
                    border: 1px solid #d9f99d;
                    box-shadow:
                        inset 0 1.5px 2px rgba(255, 255, 255, 0.85),
                        inset 0 -1.5px 2px rgba(26, 46, 5, 0.6),
                        0 3px 8px rgba(0, 0, 0, 0.4);
                }

                @keyframes voltArmorShimmerSweep {
                    0%, 66% {
                        transform: translateX(-175%) skewX(-24deg);
                        opacity: 0;
                    }
                    72% {
                        opacity: 0.9;
                    }
                    88% {
                        transform: translateX(250%) skewX(-24deg);
                        opacity: 0.85;
                    }
                    92%, 100% {
                        transform: translateX(275%) skewX(-24deg);
                        opacity: 0;
                    }
                }

                .volt-login-root .apple-shimmer-surface {
                    position: relative;
                    overflow: hidden;
                }
                .volt-login-root .apple-shimmer-surface::after {
                    content: '';
                    position: absolute;
                    top: -25%;
                    bottom: -25%;
                    left: 0;
                    width: 44%;
                    background: linear-gradient(
                        90deg,
                        rgba(255, 255, 255, 0) 0%,
                        rgba(236, 252, 203, 0.28) 28%,
                        rgba(255, 255, 255, 0.72) 50%,
                        rgba(236, 252, 203, 0.28) 72%,
                        rgba(255, 255, 255, 0) 100%
                    );
                    pointer-events: none;
                    z-index: 15;
                    animation: voltArmorShimmerSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
                .volt-login-root .shimmer-delay-head::after {
                    animation-delay: 0.15s;
                }
                .volt-login-root .shimmer-delay-right::after {
                    animation-delay: 0.4s;
                }

                @keyframes voltSvgArmorShimmer {
                    0%, 66% {
                        transform: translateX(-55px) skewX(-24deg);
                        opacity: 0;
                    }
                    72% {
                        opacity: 0.85;
                    }
                    88% {
                        transform: translateX(95px) skewX(-24deg);
                        opacity: 0.8;
                    }
                    92%, 100% {
                        transform: translateX(105px) skewX(-24deg);
                        opacity: 0;
                    }
                }
                .volt-login-root .svg-shimmer-band {
                    animation: voltSvgArmorShimmer 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                    pointer-events: none;
                }
                .volt-login-root .svg-shimmer-peace {
                    animation-delay: 0s;
                }
                .volt-login-root .svg-shimmer-boot-left {
                    animation-delay: 0.55s;
                }
                .volt-login-root .svg-shimmer-boot-right {
                    animation-delay: 0.8s;
                }

                .volt-login-root .robot-eye {
                    width: 14px;
                    height: 13px;
                    border-radius: 9999px;
                    background: linear-gradient(145deg, #bef264 0%, #a3e635 45%, #4ade80 100%);
                    box-shadow: 0 0 14px rgba(163, 230, 53, 0.95), 0 0 24px rgba(74, 222, 128, 0.6), inset 0 1.5px 2.5px rgba(255, 255, 255, 0.95);
                    position: relative;
                    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .volt-login-root .robot-eye::after {
                    content: '';
                    position: absolute;
                    top: 2px;
                    left: 3px;
                    width: 4px;
                    height: 3px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.95);
                    box-shadow: 0 0 2px white;
                }
                .volt-login-root .robot-eye.celebrate {
                    box-shadow: 0 0 25px #bef264, 0 0 35px #4ade80;
                }

                .volt-login-root .eyes-closed .robot-eye {
                    height: 3px;
                    border-radius: 9999px;
                    transform: scaleY(0.25) scaleX(1.15) rotate(3deg);
                    box-shadow: 0 0 10px rgba(163, 230, 53, 0.8);
                    background: linear-gradient(90deg, #bef264 0%, #a3e635 50%, #4ade80 100%);
                }
                .volt-login-root .eyes-closed .robot-eye::after {
                    opacity: 0;
                }

                @keyframes voltGulpExpansion {
                    0%, 100% {
                        transform: scale(1);
                        opacity: 0.15;
                    }
                    65% {
                        transform: scale(1.05);
                        opacity: 0.25;
                    }
                    74% {
                        transform: scale(1.4) translateY(1px);
                        opacity: 0.85;
                    }
                    84% {
                        transform: scale(1.15);
                        opacity: 0.45;
                    }
                }
                .volt-login-root .gulp-swallow {
                    animation: voltGulpExpansion 2.6s ease-out infinite;
                }

                @keyframes voltBottleFloatBob {
                    0%, 100% {
                        transform: translateY(0px) rotate(-2deg);
                    }
                    25% {
                        transform: translateY(-4px) rotate(0deg);
                    }
                    50% {
                        transform: translateY(-2px) rotate(2deg);
                    }
                    70% {
                        transform: translateY(-6px) rotate(1deg);
                    }
                    85% {
                        transform: translateY(-2px) rotate(-1deg);
                    }
                }
                .volt-login-root .bottle-showcase-hold {
                    animation: voltBottleFloatBob 2.6s ease-in-out infinite;
                    transform-origin: bottom center;
                }

                @keyframes voltRiseBubbles {
                    0% {
                        transform: translateY(24px) scale(0.4);
                        opacity: 0;
                    }
                    30% {
                        opacity: 0.9;
                    }
                    70% {
                        opacity: 0.7;
                        transform: translateY(5px) scale(1.1) translateX(1px);
                    }
                    100% {
                        transform: translateY(-7px) scale(0.8) translateX(-1px);
                        opacity: 0;
                    }
                }
                .volt-login-root .rising-bubble-1 {
                    animation: voltRiseBubbles 1.9s infinite cubic-bezier(0.4, 0, 0.2, 1);
                }
                .volt-login-root .rising-bubble-2 {
                    animation: voltRiseBubbles 2.4s infinite cubic-bezier(0.4, 0, 0.2, 1) 0.5s;
                }
                .volt-login-root .rising-bubble-3 {
                    animation: voltRiseBubbles 2.1s infinite cubic-bezier(0.4, 0, 0.2, 1) 1.1s;
                }

                @keyframes voltWaterSlosh {
                    0%, 100% {
                        transform: rotate(0deg) scaleY(1);
                    }
                    50% {
                        transform: rotate(-2deg) scaleY(1.05);
                    }
                }
                .volt-login-root .water-surface-slosh {
                    animation: voltWaterSlosh 2.6s ease-in-out infinite;
                }

                @keyframes voltBubbleFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-3px);
                    }
                }
                .volt-login-root .bubble-float {
                    animation: voltBubbleFloat 3.8s ease-in-out infinite 0.3s;
                }

                .volt-login-root .btn-neon-glow {
                    background: linear-gradient(90deg, #84cc16 0%, #10b981 100%);
                    box-shadow: 0 10px 25px -4px rgba(132, 204, 22, 0.4), 0 4px 12px rgba(16, 185, 129, 0.3);
                    transition: all 0.2s ease-in-out;
                }
                .volt-login-root .btn-neon-glow:hover:not(:disabled) {
                    box-shadow: 0 14px 30px -4px rgba(132, 204, 22, 0.55), 0 6px 16px rgba(16, 185, 129, 0.4);
                    transform: translateY(-1px);
                }
                .volt-login-root .btn-neon-glow:active:not(:disabled) {
                    transform: translateY(1px);
                    box-shadow: 0 6px 16px -4px rgba(132, 204, 22, 0.4);
                }

                .volt-login-root .speech-tail-dark {
                    width: 0;
                    height: 0;
                    border-left: 5px solid transparent;
                    border-right: 5px solid transparent;
                    border-top: 6px solid rgba(163, 230, 53, 0.32);
                }
                .volt-login-root .speech-tail-dark-inner {
                    width: 0;
                    height: 0;
                    border-left: 4px solid transparent;
                    border-right: 4px solid transparent;
                    border-top: 5px solid #0f172a;
                }

                .volt-login-root .bottle-shimmer {
                    background: linear-gradient(
                        135deg,
                        rgba(255, 255, 255, 0.45) 0%,
                        rgba(125, 211, 252, 0.18) 40%,
                        rgba(56, 189, 248, 0.35) 100%
                    );
                }
            `}</style>

            <div className="w-full max-w-[385px] sm:max-w-[400px] flex flex-col items-center relative my-0 pb-14 z-10 mx-auto">
                {/* Speech Bubble */}
                <section
                    aria-label="Robot dialogue"
                    className="bubble-float flex flex-col items-center mb-2.5 z-30"
                >
                    <div className="bg-[#0f172a] border border-lime-400/30 shadow-lg shadow-black/45 px-3 py-1 rounded-full text-center flex items-center gap-2 max-w-[330px]">
                        <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse shrink-0" />
                        <p className="text-[11.5px] font-semibold text-slate-100 tracking-tight leading-tight select-none">
                            {voltMessage}
                        </p>
                    </div>
                    <div className="relative flex justify-center -mt-[1px]">
                        <div className="speech-tail-dark" />
                        <div className="speech-tail-dark-inner absolute -top-[1px]" />
                    </div>
                </section>

                {/* Volt Robot Mascot */}
                <div className="robot-sipping-bob relative flex items-center justify-center z-10 -mb-[20px]">
                    <div className="relative w-[100px] h-[78px] flex items-center justify-center">
                        <div className="apple-metal-bolt apple-shimmer-surface absolute -left-2 top-[28px] w-2.5 h-3.5 rounded-l-md z-0" />
                        <div className="apple-metal-bolt apple-shimmer-surface shimmer-delay-right absolute -right-2 top-[28px] w-2.5 h-3.5 rounded-r-md z-0" />

                        <div className="apple-metal-head apple-shimmer-surface shimmer-delay-head w-full h-full rounded-[20px] p-[5px] flex items-center justify-center relative z-10">
                            <div className="absolute top-[2px] inset-x-3 h-[5px] rounded-full bg-gradient-to-b from-white/75 to-transparent pointer-events-none z-20" />

                            <div className="w-full h-full bg-[#070b14] rounded-[15px] p-1.5 flex flex-col items-center justify-center relative z-20 overflow-hidden transition-colors duration-300 border border-[#1a2e05]/80 shadow-inner">
                                <div className="absolute -top-3 -left-3 w-12 h-8 bg-white/5 rotate-[-18deg] rounded-full pointer-events-none" />

                                <div
                                    className={`flex items-center justify-between w-[50px] mb-1 px-1 relative transition-all duration-300 ${
                                        eyesClosed ? 'eyes-closed' : ''
                                    }`}
                                >
                                    <div
                                        className={`robot-eye ${!eyesClosed ? 'eye-blink' : ''} ${
                                            celebrateEyes ? 'celebrate' : ''
                                        }`}
                                    />
                                    <div
                                        className={`robot-eye ${!eyesClosed ? 'eye-blink' : ''} ${
                                            celebrateEyes ? 'celebrate' : ''
                                        }`}
                                    />
                                </div>

                                <div className="relative flex items-center justify-center w-6 h-2.5">
                                    <svg
                                        className="w-6 h-2.5 overflow-visible drop-shadow-[0_0_6px_rgba(163,230,53,0.9)]"
                                        fill="none"
                                        viewBox="0 0 24 12"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M3 3.5C6.5 10 17.5 10 21 3.5"
                                            stroke="#a3e635"
                                            strokeLinecap="round"
                                            strokeWidth="2.5"
                                        />
                                        <ellipse
                                            cx="16"
                                            cy="6.2"
                                            fill="#84cc16"
                                            rx="2.5"
                                            ry="2.2"
                                            stroke="#bef264"
                                            strokeWidth="0.8"
                                        />
                                    </svg>
                                    <div className="gulp-swallow absolute -bottom-1 right-1 w-3 h-2 rounded-full bg-lime-400/30 blur-[1px] pointer-events-none" />
                                </div>

                                <div className="gulp-swallow absolute bottom-1.5 left-2.5 w-2 h-1.5 bg-lime-400/80 rounded-full blur-[0.6px]" />
                                <div className="gulp-swallow absolute bottom-1.5 right-2.5 w-2 h-1.5 bg-lime-400/80 rounded-full blur-[0.6px]" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Form Card Container */}
                <div className="relative w-full z-20">
                    <div
                        className="bottle-showcase-hold absolute -top-[68px] left-[calc(50%+68px)] z-30 flex flex-col items-center select-none pointer-events-none"
                        data-purpose="brand-bottle-showcase"
                        aria-hidden="true"
                    >
                        <div className="relative flex flex-col items-center z-20">
                            <div className="w-3.5 h-1.5 bg-sky-200/95 border border-sky-300 rounded-full shadow-[0_0_8px_rgba(56,189,248,0.75)]" />
                            <div className="w-3 h-1.5 bg-gradient-to-b from-sky-200/70 to-sky-400/55 border-x border-sky-300/60 relative overflow-hidden">
                                <div className="absolute inset-0 bg-lime-400/30 animate-pulse" />
                            </div>
                        </div>

                        <div className="relative w-9 h-[58px] rounded-xl bottle-shimmer border border-sky-300/55 backdrop-blur-sm shadow-[0_4px_18px_rgba(2,132,199,0.5)] flex flex-col items-center justify-center overflow-hidden">
                            <div className="water-surface-slosh absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t from-sky-500/70 via-sky-400/40 to-sky-300/25" />
                            <div className="rising-bubble-1 absolute bottom-1.5 left-2 w-1.5 h-1.5 rounded-full bg-white/85 border border-sky-200 shadow-sm" />
                            <div className="rising-bubble-2 absolute bottom-1 right-2 w-1.5 h-1.5 rounded-full bg-white/80 shadow-sm" />
                            <div className="rising-bubble-3 absolute bottom-2.5 left-3 w-1 h-1 rounded-full bg-white/75" />

                            <div className="relative z-10 w-full bg-[#0369a1]/95 py-1 px-0.5 border-y border-sky-300/70 flex flex-col items-center shadow-inner">
                                <span className="text-[5.5px] font-black tracking-tighter leading-none text-[#a3e635] drop-shadow-[0_0_4px_rgba(163,230,53,0.85)] truncate max-w-full">
                                    {businessName}
                                </span>
                                <span className="text-[4px] font-extrabold tracking-wider uppercase leading-none mt-0.5 text-[#bef264]">
                                    PURE &amp; FRESH
                                </span>
                            </div>
                        </div>

                        <div className="absolute bottom-2.5 -left-2.5 z-20 flex items-center pointer-events-none">
                            <div className="apple-metal-paw apple-shimmer-surface shimmer-delay-right w-3.5 h-5 rounded-l-lg flex flex-col justify-evenly py-0.5 px-0.5">
                                <div className="w-2 h-[2px] bg-[#0f172a]/75 rounded relative z-20" />
                                <div className="w-2 h-[2px] bg-[#38bdf8] shadow-[0_0_4px_#38bdf8] rounded relative z-20" />
                            </div>
                        </div>
                    </div>

                    {/* Volt Left Peace-Sign Hand */}
                    <div
                        className="peace-hand-wave absolute -top-[44px] left-6 sm:left-9 z-10 pointer-events-none select-none"
                        data-purpose="robot-peace-hand"
                        aria-hidden="true"
                    >
                        <svg
                            width="44"
                            height="56"
                            viewBox="0 0 44 56"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <defs>
                                <linearGradient id={ids.palm} x1="9" y1="18" x2="33" y2="41" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.finger} x1="8" y1="3" x2="34" y2="24" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ecfccb" />
                                    <stop offset="35%" stopColor="#a3e635" />
                                    <stop offset="78%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#3f6212" />
                                </linearGradient>
                                <linearGradient id={ids.cuff} x1="12" y1="39" x2="30" y2="50" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#29410b" />
                                </linearGradient>
                                <linearGradient id={ids.peaceShimmer} x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.peaceClip}>
                                    <path d="M12.5 23L8.2 6.2C7.8 4.6 9.1 3.1 10.7 3.3C12.2 3.5 13.4 4.6 13.8 6.1L18.2 22Z" />
                                    <path d="M23.5 22L28.5 5.5C29 3.9 30.8 3.1 32.3 3.7C33.8 4.3 34.5 6 33.9 7.6L28.8 23.5Z" />
                                    <rect x="9" y="19.5" width="24" height="19.5" rx="9.5" />
                                    <rect x="12.5" y="39.5" width="17" height="10.5" rx="4" />
                                </clipPath>
                                <filter id={ids.peaceLimeGlow} x="-40%" y="-40%" width="180%" height="180%">
                                    <feGaussianBlur stdDeviation="1.8" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                                <filter id={ids.peaceCyanGlow} x="-40%" y="-40%" width="180%" height="180%">
                                    <feGaussianBlur stdDeviation="1.4" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                            </defs>

                            <path
                                d="M12.5 23L8.2 6.2C7.8 4.6 9.1 3.1 10.7 3.3C12.2 3.5 13.4 4.6 13.8 6.1L18.2 22"
                                fill={`url(#${ids.finger})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <circle cx="10.8" cy="6.6" r="2" fill="#ecfccb" filter={`url(#${ids.peaceLimeGlow})`} />
                            <rect x="9.5" y="13.5" width="4.4" height="2.2" rx="1.1" transform="rotate(-14 9.5 13.5)" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.7" />

                            <path
                                d="M23.5 22L28.5 5.5C29 3.9 30.8 3.1 32.3 3.7C33.8 4.3 34.5 6 33.9 7.6L28.8 23.5"
                                fill={`url(#${ids.finger})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <circle cx="31.3" cy="6.2" r="2" fill="#ecfccb" filter={`url(#${ids.peaceLimeGlow})`} />
                            <rect x="27.2" y="13.5" width="4.4" height="2.2" rx="1.1" transform="rotate(17 27.2 13.5)" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.7" />

                            <rect
                                x="9"
                                y="19.5"
                                width="24"
                                height="19.5"
                                rx="9.5"
                                fill={`url(#${ids.palm})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />
                            <path d="M13.5 22.2C17.5 20.8 24.5 20.8 28.5 22.2" stroke="white" strokeOpacity="0.75" strokeWidth="1.4" strokeLinecap="round" />

                            <rect
                                x="12.5"
                                y="39.5"
                                width="17"
                                height="10.5"
                                rx="4"
                                fill={`url(#${ids.cuff})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />

                            <g clipPath={`url(#${ids.peaceClip})`}>
                                <rect
                                    x="0"
                                    y="-4"
                                    width="16"
                                    height="64"
                                    fill={`url(#${ids.peaceShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-peace"
                                />
                            </g>

                            <rect x="12.5" y="24.5" width="8" height="3.4" rx="1.7" fill="#0f172a" stroke="#365314" strokeWidth="0.8" />
                            <rect x="13.5" y="25.3" width="6" height="1.8" rx="0.9" fill="#38bdf8" filter={`url(#${ids.peaceCyanGlow})`} />

                            <rect x="12.5" y="30" width="8" height="3.4" rx="1.7" fill="#0f172a" stroke="#365314" strokeWidth="0.8" />
                            <rect x="13.5" y="30.8" width="6" height="1.8" rx="0.9" fill="#38bdf8" fillOpacity="0.85" filter={`url(#${ids.peaceCyanGlow})`} />

                            <ellipse cx="26.5" cy="28.5" rx="4.6" ry="3.2" fill="#0f172a" />
                            <ellipse cx="26.5" cy="28.5" rx="3.4" ry="2.1" fill="#38bdf8" filter={`url(#${ids.peaceCyanGlow})`} />

                            <rect x="15.5" y="43.2" width="11" height="3" rx="1.5" fill="#0f172a" />
                            <rect x="16.5" y="43.9" width="9" height="1.6" rx="0.8" fill="#38bdf8" filter={`url(#${ids.peaceCyanGlow})`} />
                        </svg>
                    </div>

                    {/* Left Hydro-Thruster Boot */}
                    <div className="robot-foot-left absolute -bottom-11 left-8 sm:left-10 z-10 pointer-events-none flex flex-col items-center">
                        <svg
                            width="82"
                            height="54"
                            viewBox="0 0 82 54"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient id={ids.leftBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.leftBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#d9f99d" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.leftBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.leftBootClip}>
                                    <rect x="34" y="0" width="14" height="10" rx="2.5" />
                                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                                    <rect x="17.5" y="9" width="47" height="10" rx="5" />
                                </clipPath>
                                <linearGradient id={ids.leftBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                                    <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={ids.leftBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${ids.leftBootBody})`} stroke="#365314" strokeWidth="1.6" />
                            <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                            <g clipPath={`url(#${ids.leftBootClip})`}>
                                <rect
                                    x="0"
                                    y="-4"
                                    width="18"
                                    height="28"
                                    fill={`url(#${ids.leftBootShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-boot-left"
                                />
                            </g>

                            <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                            <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                            <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                            <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                            <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                            <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill="#bef264" />
                            <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                            <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                            <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${ids.leftBoosterOuter})`} className="thruster-cone" />
                            <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${ids.leftBoosterCore})`} className="thruster-cone" />

                            <ellipse cx="41" cy="25" rx="11" ry="2.2" stroke="#bef264" strokeOpacity="0.85" strokeWidth="1.2" className="booster-ring-1" />
                            <ellipse cx="41" cy="27" rx="13" ry="2.5" stroke="#38bdf8" strokeOpacity="0.8" strokeWidth="1.2" className="booster-ring-2" />

                            <circle cx="20" cy="24" r="3" stroke="#7dd3fc" strokeOpacity="0.95" strokeWidth="1.25" className="thruster-bubble-a" />
                            <circle cx="62" cy="24.5" r="3.2" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.25" className="thruster-bubble-b" />
                            <circle cx="25" cy="34" r="2.4" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-c" />
                            <circle cx="57" cy="34.5" r="2.5" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-a" />
                            <circle cx="16.5" cy="39" r="1.8" fill="#38bdf8" fillOpacity="0.8" className="thruster-bubble-b" />
                            <circle cx="65.5" cy="39" r="1.8" fill="#a3e635" fillOpacity="0.8" className="thruster-bubble-c" />
                        </svg>
                    </div>

                    {/* Right Hydro-Thruster Boot */}
                    <div className="robot-foot-right absolute -bottom-11 right-8 sm:right-10 z-10 pointer-events-none flex flex-col items-center">
                        <svg
                            width="82"
                            height="54"
                            viewBox="0 0 82 54"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient id={ids.rightBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.rightBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#d9f99d" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.rightBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.rightBootClip}>
                                    <rect x="34" y="0" width="14" height="10" rx="2.5" />
                                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                                    <rect x="17.5" y="9" width="47" height="10" rx="5" />
                                </clipPath>
                                <linearGradient id={ids.rightBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                                    <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={ids.rightBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${ids.rightBootBody})`} stroke="#365314" strokeWidth="1.6" />
                            <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                            <g clipPath={`url(#${ids.rightBootClip})`}>
                                <rect
                                    x="0"
                                    y="-4"
                                    width="18"
                                    height="28"
                                    fill={`url(#${ids.rightBootShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-boot-right"
                                />
                            </g>

                            <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                            <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                            <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                            <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                            <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                            <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill="#bef264" />
                            <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                            <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                            <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${ids.rightBoosterOuter})`} className="thruster-cone" />
                            <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${ids.rightBoosterCore})`} className="thruster-cone" />

                            <ellipse cx="41" cy="25" rx="11" ry="2.2" stroke="#bef264" strokeOpacity="0.85" strokeWidth="1.2" className="booster-ring-1" />
                            <ellipse cx="41" cy="27" rx="13" ry="2.5" stroke="#38bdf8" strokeOpacity="0.8" strokeWidth="1.2" className="booster-ring-2" />

                            <circle cx="20" cy="24.5" r="3.1" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.25" className="thruster-bubble-b" />
                            <circle cx="62" cy="24" r="2.9" stroke="#7dd3fc" strokeOpacity="0.95" strokeWidth="1.25" className="thruster-bubble-a" />
                            <circle cx="25" cy="34.5" r="2.5" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-c" />
                            <circle cx="57" cy="34" r="2.4" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-b" />
                            <circle cx="16.5" cy="39" r="1.8" fill="#a3e635" fillOpacity="0.8" className="thruster-bubble-a" />
                            <circle cx="65.5" cy="39" r="1.8" fill="#38bdf8" fillOpacity="0.8" className="thruster-bubble-c" />
                        </svg>
                    </div>

                    {/* ==================== LOGIN / SIGNUP / CONTACT FORM CARD ==================== */}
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
                                    isDark
                                        ? 'bg-[#080d18] border border-white/10'
                                        : 'bg-emerald-950/[0.06] border border-emerald-900/10 shadow-inner'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`w-1/2 py-1.5 px-3 rounded-xl text-[12.5px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                        activeCard === 'login'
                                            ? isDark
                                                ? 'bg-gradient-to-r from-emerald-950/75 to-slate-800/90 border border-emerald-500/45 text-white font-bold shadow-inner'
                                                : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark
                                                ? 'text-slate-300 hover:text-white font-semibold'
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
                                                ? 'bg-gradient-to-r from-emerald-950/75 to-slate-800/90 border border-emerald-500/45 text-white font-bold shadow-inner'
                                                : 'bg-white border border-emerald-500/35 text-slate-900 font-bold shadow-sm shadow-emerald-900/10'
                                            : isDark
                                                ? 'text-slate-300 hover:text-white font-semibold'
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
                                    Contact {businessName}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onSwitchCard?.('login')}
                                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                                        isDark
                                            ? 'text-slate-200 hover:text-white bg-[#0a101d] border-white/15'
                                            : 'text-slate-700 hover:text-slate-950 bg-white/90 border-emerald-900/15 shadow-xs'
                                    }`}
                                >
                                    Back to Sign In
                                </button>
                            </div>
                        )}

                        {activeCard === 'login' && (
                            <>
                                <div className="text-center mb-3">
                                    <h1
                                        className={`text-[24px] sm:text-[26px] font-extrabold tracking-tight leading-tight ${
                                            isDark ? 'text-white' : 'text-slate-900'
                                        }`}
                                    >
                                        Welcome Back
                                    </h1>
                                    <p
                                        className={`text-[12.5px] mt-0.5 font-medium ${
                                            isDark ? 'text-slate-300' : 'text-slate-500'
                                        }`}
                                    >
                                        Log in to your {businessName} dashboard.
                                    </p>
                                </div>

                                {pendingApprovalInfo && (
                                    <div
                                        className={`mb-3 p-2.5 rounded-2xl border text-xs space-y-1 ${
                                            isDark
                                                ? 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                                                : 'bg-amber-50 border-amber-300 text-amber-900'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <p
                                                className={`font-extrabold ${
                                                    isDark ? 'text-amber-300' : 'text-amber-800'
                                                }`}
                                            >
                                                {pendingApprovalInfo.title}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={onDismissPending}
                                                aria-label="Dismiss notice"
                                                className={`cursor-pointer ${
                                                    isDark
                                                        ? 'text-amber-300/70 hover:text-amber-200'
                                                        : 'text-amber-700/70 hover:text-amber-900'
                                                }`}
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <p
                                            className={`leading-snug ${
                                                isDark ? 'text-amber-100/90' : 'text-amber-800/90'
                                            }`}
                                        >
                                            {pendingApprovalInfo.message}
                                        </p>
                                        {onNotifyAdmin && (
                                            <button
                                                type="button"
                                                onClick={onNotifyAdmin}
                                                className={`text-[11px] font-extrabold hover:underline cursor-pointer ${
                                                    isDark ? 'text-lime-400' : 'text-emerald-700'
                                                }`}
                                            >
                                                Follow up with Admin →
                                            </button>
                                        )}
                                    </div>
                                )}

                                {authError && (
                                    <div
                                        role="alert"
                                        className={`mb-3 px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                                            isDark
                                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                                                : 'bg-rose-50 border-rose-300 text-rose-700'
                                        }`}
                                    >
                                        <AlertCircle
                                            className={`w-4 h-4 shrink-0 ${
                                                isDark ? 'text-rose-400' : 'text-rose-600'
                                            }`}
                                        />
                                        <span>{authError}</span>
                                    </div>
                                )}

                                <form onSubmit={handleLoginSubmit} className="space-y-2.5">
                                    <div>
                                        <label
                                            htmlFor="volt-email"
                                            className={`block text-[10.5px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}
                                        >
                                            USERNAME OR EMAIL
                                        </label>
                                        <div className="relative">
                                            <div
                                                className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}
                                            >
                                                <Mail className="w-4 h-4" />
                                            </div>
                                            <input
                                                id="volt-email"
                                                type="text"
                                                autoComplete="username"
                                                required
                                                value={loginEmail}
                                                onChange={(e) => setLoginEmail(e.target.value)}
                                                onFocus={() => handleInputFocus('email')}
                                                onBlur={handleInputBlur}
                                                placeholder="name@company.com"
                                                className={`w-full pl-10 pr-4 py-2 border rounded-2xl text-[13px] focus:outline-none focus:ring-1 transition-all duration-200 ${inputClass}`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1 px-1">
                                            <label
                                                htmlFor="volt-password"
                                                className={`block text-[10.5px] font-bold uppercase tracking-wider ${labelClass}`}
                                            >
                                                PASSWORD
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => onForgotPassword?.(loginEmail)}
                                                className={`text-[11px] font-bold transition-colors cursor-pointer ${
                                                    isDark
                                                        ? 'text-lime-400 hover:text-lime-300'
                                                        : 'text-emerald-700 hover:text-emerald-600'
                                                }`}
                                            >
                                                Forgot?
                                            </button>
                                        </div>
                                        <div className="relative">
                                            <div
                                                className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}
                                            >
                                                <Lock className="w-4 h-4" />
                                            </div>
                                            <input
                                                id="volt-password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                required
                                                value={loginPassword}
                                                onChange={(e) => setLoginPassword(e.target.value)}
                                                onFocus={() => handleInputFocus('password')}
                                                onBlur={handleInputBlur}
                                                placeholder="••••••••"
                                                className={`w-full pl-10 pr-11 py-2 border rounded-2xl text-[13px] tracking-wide focus:outline-none focus:ring-1 transition-all duration-200 ${inputClass}`}
                                            />
                                            <button
                                                type="button"
                                                onClick={handleTogglePassword}
                                                aria-label="Toggle password visibility"
                                                className={`absolute inset-y-0 right-0 pr-3.5 flex items-center transition-colors cursor-pointer ${
                                                    isDark
                                                        ? 'text-slate-400 hover:text-slate-200'
                                                        : 'text-slate-400 hover:text-slate-700'
                                                }`}
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="w-4 h-4" />
                                                ) : (
                                                    <Eye className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="pt-1">
                                        <button
                                            type="submit"
                                            disabled={isLoggingIn || isDemoLoading}
                                            className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-[14px] rounded-2xl flex items-center justify-center gap-2 cursor-pointer select-none disabled:opacity-60"
                                        >
                                            {isLoggingIn ? (
                                                <>
                                                    <span>Signing In...</span>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                </>
                                            ) : (
                                                <>
                                                    <span>Sign In</span>
                                                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <div className="text-center">
                                        <p
                                            className={`text-[12px] font-medium ${
                                                isDark ? 'text-slate-300' : 'text-slate-600'
                                            }`}
                                        >
                                            New {businessName} staff?{' '}
                                            <button
                                                type="button"
                                                onClick={() => onSwitchCard?.('signup')}
                                                className={`font-bold underline underline-offset-2 cursor-pointer ${
                                                    isDark
                                                        ? 'text-lime-400 hover:text-lime-300 decoration-lime-400/50'
                                                        : 'text-emerald-700 hover:text-emerald-600 decoration-emerald-600/50'
                                                }`}
                                            >
                                                Register an account
                                            </button>
                                        </p>
                                    </div>

                                    <div className="relative flex items-center justify-center my-1.5">
                                        <div
                                            className={`border-t w-full ${
                                                isDark ? 'border-white/10' : 'border-emerald-900/10'
                                            }`}
                                        />
                                        <span
                                            className={`px-2.5 text-[10px] font-extrabold tracking-wider uppercase rounded-full border ${
                                                isDark
                                                    ? 'bg-[#0c1424] text-slate-300 border-white/12'
                                                    : 'bg-white text-slate-500 border-emerald-900/10'
                                            }`}
                                        >
                                            OR
                                        </span>
                                    </div>

                                    <div>
                                        <button
                                            id="tour-demo-btn"
                                            type="button"
                                            disabled={isDemoLoading || isLoggingIn}
                                            onClick={handleDemoClick}
                                            className={`w-full py-2 px-4 border font-bold text-[13px] rounded-2xl flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-60 ${
                                                isDark
                                                    ? 'bg-[#0b1220] hover:bg-[#131d31] border-white/12 hover:border-lime-400/40 text-white shadow-md'
                                                    : 'bg-white hover:bg-emerald-50/80 border-emerald-900/15 hover:border-emerald-500/40 text-slate-800 shadow-sm'
                                            }`}
                                        >
                                            <span className={`${iconAccentClass} text-base leading-none font-bold`}>
                                                +
                                            </span>
                                            <span>
                                                {isDemoLoading ? 'Loading Demo...' : 'Try Demo Version'}
                                            </span>
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}

                        {activeCard === 'signup' && (
                            <>
                                <div className="text-center mb-3">
                                    <h2
                                        className={`text-[22px] font-extrabold tracking-tight leading-tight ${
                                            isDark ? 'text-white' : 'text-slate-900'
                                        }`}
                                    >
                                        Staff Registration
                                    </h2>
                                    <p
                                        className={`text-[12px] mt-0.5 font-medium ${
                                            isDark ? 'text-slate-300' : 'text-slate-500'
                                        }`}
                                    >
                                        Create a {businessName} staff account for Admin approval.
                                    </p>
                                </div>

                                {(localRegError || regError) && (
                                    <div
                                        role="alert"
                                        className={`mb-2.5 px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                                            isDark
                                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                                                : 'bg-rose-50 border-rose-300 text-rose-700'
                                        }`}
                                    >
                                        <AlertCircle
                                            className={`w-4 h-4 shrink-0 ${
                                                isDark ? 'text-rose-400' : 'text-rose-600'
                                            }`}
                                        />
                                        <span>{localRegError || regError}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSignUpSubmit} className="space-y-2">
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                            FULL NAME
                                        </label>
                                        <div className="relative">
                                            <div className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}>
                                                <User className="w-4 h-4" />
                                            </div>
                                            <input
                                                type="text"
                                                autoComplete="name"
                                                required
                                                value={regName}
                                                onChange={(e) => setRegName(e.target.value)}
                                                onFocus={() => handleInputFocus('name')}
                                                onBlur={handleInputBlur}
                                                placeholder="Juan Dela Cruz"
                                                className={`w-full pl-10 pr-4 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                            EMAIL ADDRESS
                                        </label>
                                        <div className="relative">
                                            <div className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}>
                                                <Mail className="w-4 h-4" />
                                            </div>
                                            <input
                                                type="email"
                                                autoComplete="email"
                                                required
                                                value={regEmail}
                                                onChange={(e) => setRegEmail(e.target.value)}
                                                onFocus={() => handleInputFocus('email')}
                                                onBlur={handleInputBlur}
                                                placeholder="staff@company.com"
                                                className={`w-full pl-10 pr-4 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                            PHONE NUMBER (+63)
                                        </label>
                                        <div
                                            className={`flex items-center border rounded-2xl overflow-hidden focus-within:ring-1 ${
                                                isDark
                                                    ? 'bg-[#080e1b] border-slate-700/80 focus-within:border-lime-400 focus-within:ring-lime-400/35'
                                                    : 'bg-white border-emerald-900/15 focus-within:border-emerald-500 focus-within:ring-emerald-500/25'
                                            }`}
                                        >
                                            <span
                                                className={`px-3 py-1.5 text-xs font-extrabold border-r select-none flex items-center gap-1 ${
                                                    isDark
                                                        ? 'text-lime-400 bg-[#0d1628] border-slate-700/80'
                                                        : 'text-emerald-700 bg-emerald-50/90 border-emerald-900/10'
                                                }`}
                                            >
                                                <Phone className="w-3.5 h-3.5" />
                                                +63
                                            </span>
                                            <input
                                                type="tel"
                                                inputMode="numeric"
                                                autoComplete="tel-national"
                                                maxLength={10}
                                                required
                                                value={regPhoneDigits}
                                                onChange={(e) =>
                                                    setRegPhoneDigits(sanitizePhDigits(e.target.value))
                                                }
                                                onFocus={() => handleInputFocus('phone')}
                                                onBlur={handleInputBlur}
                                                placeholder="9171234567"
                                                className={`w-full px-3 py-1.5 bg-transparent text-[12.5px] focus:outline-none ${autofillClass} seaside-glass-input ${
                                                    isDark
                                                        ? 'text-slate-100 placeholder-slate-500'
                                                        : 'text-slate-900 placeholder-slate-400'
                                                }`}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <div>
                                            <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                                PASSWORD
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showRegPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    required
                                                    value={regPassword}
                                                    onChange={(e) => setRegPassword(e.target.value)}
                                                    onFocus={() => handleInputFocus('password')}
                                                    onBlur={handleInputBlur}
                                                    placeholder="••••••••"
                                                    className={`w-full pl-3.5 pr-9 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowRegPassword((p) => !p)}
                                                    aria-label="Toggle registration password visibility"
                                                    className={`absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer ${
                                                        isDark
                                                            ? 'text-slate-400 hover:text-slate-200'
                                                            : 'text-slate-400 hover:text-slate-700'
                                                    }`}
                                                >
                                                    {showRegPassword ? (
                                                        <EyeOff className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <Eye className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                                CONFIRM
                                            </label>
                                            <input
                                                type={showRegPassword ? 'text' : 'password'}
                                                autoComplete="new-password"
                                                required
                                                value={regConfirmPassword}
                                                onChange={(e) => setRegConfirmPassword(e.target.value)}
                                                onFocus={() => handleInputFocus('password')}
                                                onBlur={handleInputBlur}
                                                placeholder="••••••••"
                                                className={`w-full px-3.5 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-1">
                                        <button
                                            type="submit"
                                            disabled={isSigningUp}
                                            className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-[13.5px] rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                        >
                                            {isSigningUp ? (
                                                <>
                                                    <span>Submitting...</span>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                </>
                                            ) : (
                                                <>
                                                    <span>Submit Staff Account</span>
                                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}

                        {activeCard === 'contact' && (
                            <div className="space-y-2.5">
                                <div>
                                    <h2
                                        className={`text-[21px] font-extrabold tracking-tight ${
                                            isDark ? 'text-white' : 'text-slate-900'
                                        }`}
                                    >
                                        Get in Touch
                                    </h2>
                                    <p
                                        className={`text-xs mt-0.5 ${
                                            isDark ? 'text-slate-300' : 'text-slate-500'
                                        }`}
                                    >
                                        Send a message directly to {businessName}.
                                    </p>
                                </div>

                                {(physicalAddress || businessHours || facebookLink) && (
                                    <div
                                        className={`p-2.5 rounded-2xl border space-y-1 text-xs ${
                                            isDark
                                                ? 'bg-[#080e1b] border-slate-700/80 text-slate-200'
                                                : 'bg-white border-emerald-900/10 text-slate-700 shadow-xs'
                                        }`}
                                    >
                                        {physicalAddress && (
                                            <div className="flex items-start gap-2">
                                                <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${iconAccentClass}`} />
                                                <span>{physicalAddress}</span>
                                            </div>
                                        )}
                                        {businessHours && (
                                            <div className="flex items-start gap-2">
                                                <Clock
                                                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                                                        isDark ? 'text-sky-400' : 'text-sky-600'
                                                    }`}
                                                />
                                                <span className="whitespace-pre-line">{businessHours}</span>
                                            </div>
                                        )}
                                        {facebookLink && (
                                            <a
                                                href={facebookLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={`inline-block font-bold hover:underline ${
                                                    isDark ? 'text-lime-400' : 'text-emerald-700'
                                                }`}
                                            >
                                                Visit Official Facebook Page →
                                            </a>
                                        )}
                                    </div>
                                )}

                                {contactStatus && (
                                    <div
                                        className={`px-3 py-1.5 rounded-2xl text-xs font-bold border ${
                                            contactStatus.type === 'success'
                                                ? isDark
                                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                                    : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                                : isDark
                                                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                                                    : 'bg-rose-50 border-rose-300 text-rose-700'
                                        }`}
                                    >
                                        {contactStatus.text}
                                    </div>
                                )}

                                <form onSubmit={handleContactSubmit} className="space-y-2">
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                            YOUR EMAIL
                                        </label>
                                        <input
                                            ref={contactEmailRef}
                                            type="email"
                                            autoComplete="email"
                                            required
                                            value={contactEmail}
                                            onChange={(e) => setContactEmail(e.target.value)}
                                            onFocus={() => handleInputFocus('email')}
                                            onBlur={handleInputBlur}
                                            placeholder="you@example.com"
                                            className={`w-full px-3.5 py-1.5 border rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-1 ${inputClass}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                                            MESSAGE
                                        </label>
                                        <textarea
                                            ref={contactMessageRef}
                                            rows={2}
                                            required
                                            value={contactMessage}
                                            onChange={(e) => setContactMessage(e.target.value)}
                                            onFocus={() => handleInputFocus('message')}
                                            onBlur={handleInputBlur}
                                            placeholder="How can we help you?"
                                            className={`w-full px-3.5 py-1.5 border rounded-2xl text-xs focus:outline-none focus:ring-1 ${inputClass}`}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={contactLoading}
                                        className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-sm rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                    >
                                        <Send className="w-4 h-4" />
                                        <span>{contactLoading ? 'Sending...' : 'Send Message'}</span>
                                    </button>
                                </form>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}