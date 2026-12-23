// src/components/landing/voltAuthStyles.js
import React from 'react';

export const DEMO_STORE_ID = 900001;

export function getManilaIsoTimestamp() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).formatToParts(new Date());
        const get = (type) => parts.find((p) => p.type === type)?.value || '00';
        return new Date(
            `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
        ).toISOString();
    } catch {
        return new Date().toISOString();
    }
}

export function sanitizePhDigits(val) {
    let digits = String(val || '').replace(/\D/g, '');
    if (digits.startsWith('63') && digits.length > 10) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    return digits.slice(0, 10);
}

export function getVoltThemeClasses(isDark) {
    const formCardSurfaceStyle = isDark
        ? {
            background:
                'linear-gradient(180deg, rgba(15, 22, 36, 0.96) 0%, rgba(9, 14, 25, 0.98) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow:
                '0 25px 50px -12px rgba(0, 0, 0, 0.82), 0 0 35px -5px rgba(132, 204, 22, 0.1)',
        }
        : {
            background:
                'linear-gradient(155deg, rgba(255, 255, 255, 0.94) 0%, rgba(240, 253, 248, 0.96) 52%, rgba(224, 246, 240, 0.98) 100%)',
            border: '1.5px solid rgba(16, 185, 129, 0.28)',
            boxShadow:
                '0 24px 48px -12px rgba(14, 116, 144, 0.18), 0 8px 24px -6px rgba(16, 185, 129, 0.14), inset 0 1.5px 2px rgba(255, 255, 255, 1)',
        };

    const labelClass = isDark ? 'text-slate-300' : 'text-slate-600';
    const autofillClass = isDark ? 'volt-input-dark' : 'volt-input-light';

    const inputClass = isDark
        ? `${autofillClass} seaside-glass-input bg-[#080e1b] border-slate-700/80 text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:ring-lime-400/35 shadow-inner`
        : `${autofillClass} seaside-glass-input bg-white border-emerald-900/15 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-emerald-500/25 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)]`;

    const iconAccentClass = isDark ? 'text-lime-400' : 'text-emerald-600';

    return { formCardSurfaceStyle, labelClass, autofillClass, inputClass, iconAccentClass };
}

export function VoltAuthStyles() {
    return (
        <style>{`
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

            @keyframes voltAuthDemoHighlight {
                0%, 100% {
                    box-shadow: 0 0 0 0 rgba(132, 204, 22, 0.7), 0 0 22px rgba(56, 189, 248, 0.35);
                    transform: scale(1);
                }
                50% {
                    box-shadow: 0 0 0 7px rgba(132, 204, 22, 0), 0 0 28px rgba(132, 204, 22, 0.75);
                    transform: scale(1.02);
                }
            }
            .volt-login-root .volt-demo-btn-highlight {
                animation: voltAuthDemoHighlight 1.35s ease-in-out infinite;
                outline: 2.5px solid #84cc16;
                outline-offset: 2px;
            }

            @keyframes voltSippingBob {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                25% { transform: translateY(-4px) rotate(-0.5deg); }
                50% { transform: translateY(-1px) rotate(0deg); }
                70% { transform: translateY(-6px) scale(1.01) rotate(0.5deg); }
                85% { transform: translateY(-2px) scale(0.995); }
            }
            .volt-login-root .robot-sipping-bob { animation: voltSippingBob 2.6s ease-in-out infinite; }

            @keyframes voltHydroFootLeft {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                25% { transform: translateY(-5px) rotate(-5deg); }
                50% { transform: translateY(2px) rotate(2.5deg); }
                75% { transform: translateY(-2.5px) rotate(-2.5deg); }
            }
            .volt-login-root .robot-foot-left { animation: voltHydroFootLeft 2.6s ease-in-out infinite; transform-origin: top center; }

            @keyframes voltHydroFootRight {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                25% { transform: translateY(2px) rotate(2.5deg); }
                50% { transform: translateY(-5.5px) rotate(5deg); }
                75% { transform: translateY(1px) rotate(-2.5deg); }
            }
            .volt-login-root .robot-foot-right { animation: voltHydroFootRight 2.6s ease-in-out infinite; transform-origin: top center; }

            @keyframes voltThrusterConePulse {
                0%, 100% { transform: scaleX(0.9) scaleY(0.88); opacity: 0.78; }
                45% { transform: scaleX(1.24) scaleY(1.24); opacity: 1; }
                75% { transform: scaleX(1.08) scaleY(1.05); opacity: 0.9; }
            }
            .volt-login-root .thruster-cone { animation: voltThrusterConePulse 1.15s ease-in-out infinite; transform-origin: 41px 21px; }

            @keyframes voltBoosterWaveRing {
                0% { transform: translateY(0px) scaleX(0.75); opacity: 0.95; }
                100% { transform: translateY(22px) scaleX(1.45); opacity: 0; }
            }
            .volt-login-root .booster-ring-1 { animation: voltBoosterWaveRing 1.2s ease-out infinite; transform-origin: 41px 24px; }
            .volt-login-root .booster-ring-2 { animation: voltBoosterWaveRing 1.2s ease-out infinite 0.6s; transform-origin: 41px 24px; }

            @keyframes voltThrusterBubbleDrift {
                0% { transform: translateY(0px) scale(0.75); opacity: 0.95; }
                65% { transform: translateY(15px) scale(1.15); opacity: 0.75; }
                100% { transform: translateY(26px) scale(0.45); opacity: 0; }
            }
            .volt-login-root .thruster-bubble-a { animation: voltThrusterBubbleDrift 1.45s ease-out infinite; }
            .volt-login-root .thruster-bubble-b { animation: voltThrusterBubbleDrift 1.75s ease-out infinite 0.4s; }
            .volt-login-root .thruster-bubble-c { animation: voltThrusterBubbleDrift 1.35s ease-out infinite 0.8s; }

            @keyframes voltPeaceWave {
                0%, 100% { transform: rotate(-10deg) translateY(0px); }
                50% { transform: rotate(-3deg) translateY(-2px); }
            }
            .volt-login-root .peace-hand-wave { animation: voltPeaceWave 2.4s ease-in-out infinite; transform-origin: bottom center; }

            @keyframes voltNaturalBlink {
                0%, 92%, 100% { transform: scaleY(1); }
                96% { transform: scaleY(0.12); }
            }
            .volt-login-root .eye-blink { animation: voltNaturalBlink 4.2s infinite ease-in-out; transform-origin: center; }

            .volt-login-root .apple-metal-head {
                background: linear-gradient(155deg, #f7fee7 0%, #bef264 16%, #84cc16 46%, #4d7c0f 80%, #365314 100%);
                border: 1.8px solid #d9f99d;
                box-shadow: 0 10px 24px rgba(54, 83, 20, 0.45), 0 0 18px rgba(132, 204, 22, 0.35), inset 0 2px 3px rgba(255, 255, 255, 0.88), inset 0 -3px 6px rgba(26, 46, 5, 0.65);
            }
            .volt-login-root .apple-metal-bolt {
                background: linear-gradient(180deg, #ecfccb 0%, #84cc16 48%, #3f6212 100%);
                border: 1px solid #bef264;
                box-shadow: inset 0 1px 1.5px rgba(255, 255, 255, 0.85), 0 2px 6px rgba(0, 0, 0, 0.35);
            }
            .volt-login-root .apple-metal-paw {
                background: linear-gradient(145deg, #ecfccb 0%, #a3e635 30%, #65a30d 72%, #365314 100%);
                border: 1px solid #d9f99d;
                box-shadow: inset 0 1.5px 2px rgba(255, 255, 255, 0.85), inset 0 -1.5px 2px rgba(26, 46, 5, 0.6), 0 3px 8px rgba(0, 0, 0, 0.4);
            }

            @keyframes voltArmorShimmerSweep {
                0%, 66% { transform: translateX(-175%) skewX(-24deg); opacity: 0; }
                72% { opacity: 0.9; }
                88% { transform: translateX(250%) skewX(-24deg); opacity: 0.85; }
                92%, 100% { transform: translateX(275%) skewX(-24deg); opacity: 0; }
            }
            .volt-login-root .apple-shimmer-surface { position: relative; overflow: hidden; }
            .volt-login-root .apple-shimmer-surface::after {
                content: '';
                position: absolute;
                top: -25%;
                bottom: -25%;
                left: 0;
                width: 44%;
                background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(236, 252, 203, 0.28) 28%, rgba(255, 255, 255, 0.72) 50%, rgba(236, 252, 203, 0.28) 72%, rgba(255, 255, 255, 0) 100%);
                pointer-events: none;
                z-index: 15;
                animation: voltArmorShimmerSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .volt-login-root .shimmer-delay-head::after { animation-delay: 0.15s; }
            .volt-login-root .shimmer-delay-right::after { animation-delay: 0.4s; }

            @keyframes voltSvgArmorShimmer {
                0%, 66% { transform: translateX(-55px) skewX(-24deg); opacity: 0; }
                72% { opacity: 0.85; }
                88% { transform: translateX(95px) skewX(-24deg); opacity: 0.8; }
                92%, 100% { transform: translateX(105px) skewX(-24deg); opacity: 0; }
            }
            .volt-login-root .svg-shimmer-band { animation: voltSvgArmorShimmer 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite; pointer-events: none; }
            .volt-login-root .svg-shimmer-peace { animation-delay: 0s; }
            .volt-login-root .svg-shimmer-boot-left { animation-delay: 0.55s; }
            .volt-login-root .svg-shimmer-boot-right { animation-delay: 0.8s; }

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
            .volt-login-root .robot-eye.celebrate { box-shadow: 0 0 25px #bef264, 0 0 35px #4ade80; }
            .volt-login-root .eyes-closed .robot-eye {
                height: 3px;
                border-radius: 9999px;
                transform: scaleY(0.25) scaleX(1.15) rotate(3deg);
                box-shadow: 0 0 10px rgba(163, 230, 53, 0.8);
                background: linear-gradient(90deg, #bef264 0%, #a3e635 50%, #4ade80 100%);
            }
            .volt-login-root .eyes-closed .robot-eye::after { opacity: 0; }

            @keyframes voltGulpExpansion {
                0%, 100% { transform: scale(1); opacity: 0.15; }
                65% { transform: scale(1.05); opacity: 0.25; }
                74% { transform: scale(1.4) translateY(1px); opacity: 0.85; }
                84% { transform: scale(1.15); opacity: 0.45; }
            }
            .volt-login-root .gulp-swallow { animation: voltGulpExpansion 2.6s ease-out infinite; }

            @keyframes voltBottleFloatBob {
                0%, 100% { transform: translateY(0px) rotate(-2deg); }
                25% { transform: translateY(-4px) rotate(0deg); }
                50% { transform: translateY(-2px) rotate(2deg); }
                70% { transform: translateY(-6px) rotate(1deg); }
                85% { transform: translateY(-2px) rotate(-1deg); }
            }
            .volt-login-root .bottle-showcase-hold { animation: voltBottleFloatBob 2.6s ease-in-out infinite; transform-origin: bottom center; }

            @keyframes voltRiseBubbles {
                0% { transform: translateY(24px) scale(0.4); opacity: 0; }
                30% { opacity: 0.9; }
                70% { opacity: 0.7; transform: translateY(5px) scale(1.1) translateX(1px); }
                100% { transform: translateY(-7px) scale(0.8) translateX(-1px); opacity: 0; }
            }
            .volt-login-root .rising-bubble-1 { animation: voltRiseBubbles 1.9s infinite cubic-bezier(0.4, 0, 0.2, 1); }
            .volt-login-root .rising-bubble-2 { animation: voltRiseBubbles 2.4s infinite cubic-bezier(0.4, 0, 0.2, 1) 0.5s; }
            .volt-login-root .rising-bubble-3 { animation: voltRiseBubbles 2.1s infinite cubic-bezier(0.4, 0, 0.2, 1) 1.1s; }

            @keyframes voltWaterSlosh {
                0%, 100% { transform: rotate(0deg) scaleY(1); }
                50% { transform: rotate(-2deg) scaleY(1.05); }
            }
            .volt-login-root .water-surface-slosh { animation: voltWaterSlosh 2.6s ease-in-out infinite; }

            @keyframes voltBubbleFloat {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-3px); }
            }
            .volt-login-root .bubble-float { animation: voltBubbleFloat 3.8s ease-in-out infinite 0.3s; }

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
                width: 0; height: 0;
                border-left: 5px solid transparent; border-right: 5px solid transparent;
                border-top: 6px solid rgba(163, 230, 53, 0.32);
            }
            .volt-login-root .speech-tail-dark-inner {
                width: 0; height: 0;
                border-left: 4px solid transparent; border-right: 4px solid transparent;
                border-top: 5px solid #0f172a;
            }
            .volt-login-root .bottle-shimmer {
                background: linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(125, 211, 252, 0.18) 40%, rgba(56, 189, 248, 0.35) 100%);
            }
        `}</style>
    );
}