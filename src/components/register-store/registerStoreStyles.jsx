// src/components/register-store/registerStoreStyles.jsx
import React from 'react';

export function RegisterStoreStyles() {
    return (
        <style>{`
            .gl-register-root .gl-reg-autofill-dark:-webkit-autofill,
            .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:hover,
            .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:focus,
            .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:active {
                -webkit-box-shadow: 0 0 0 1000px #0f172a inset !important;
                -webkit-text-fill-color: #f8fafc !important;
                caret-color: #a3e635 !important;
                border-color: rgba(163, 230, 53, 0.45) !important;
                transition: background-color 5000s ease-in-out 0s;
            }
            .gl-register-root .gl-reg-autofill-light:-webkit-autofill,
            .gl-register-root .gl-reg-autofill-light:-webkit-autofill:hover,
            .gl-register-root .gl-reg-autofill-light:-webkit-autofill:focus,
            .gl-register-root .gl-reg-autofill-light:-webkit-autofill:active {
                -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
                -webkit-text-fill-color: #0f172a !important;
                caret-color: #4d7c0f !important;
                border-color: rgba(106, 191, 69, 0.45) !important;
                transition: background-color 5000s ease-in-out 0s;
            }

            @keyframes gl-laser-sweep {
                0%, 100% { top: 10%; opacity: 0.95; }
                50% { top: 86%; opacity: 0.85; }
            }
            @keyframes gl-ring-spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            .gl-register-root .gl-scan-laser { animation: gl-laser-sweep 2.8s ease-in-out infinite; }
            .gl-register-root .gl-ro-ring { animation: gl-ring-spin 9s linear infinite; }

            @keyframes glArchitectHeadBob {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                28% { transform: translateY(-4.5px) rotate(-0.8deg); }
                55% { transform: translateY(-1.5px) rotate(0.4deg); }
                78% { transform: translateY(-6px) scale(1.01) rotate(0.8deg); }
            }
            .gl-register-root .robot-architect-bob { animation: glArchitectHeadBob 2.8s ease-in-out infinite; }

            @keyframes glBubbleFloat {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-3px); }
            }
            .gl-register-root .bubble-float { animation: glBubbleFloat 3.8s ease-in-out infinite 0.2s; }

            .gl-register-root .speech-tail-dark {
                width: 0; height: 0;
                border-left: 5px solid transparent; border-right: 5px solid transparent;
                border-top: 6px solid rgba(163, 230, 53, 0.35);
            }
            .gl-register-root .speech-tail-dark-inner {
                width: 0; height: 0;
                border-left: 4px solid transparent; border-right: 4px solid transparent;
                border-top: 5px solid #0f172a;
            }

            .gl-register-root .apple-metal-head {
                background: linear-gradient(155deg, #f7fee7 0%, #bef264 16%, #84cc16 46%, #4d7c0f 80%, #365314 100%);
                border: 1.8px solid #d9f99d;
                box-shadow: 0 10px 24px rgba(54, 83, 20, 0.45), 0 0 18px rgba(132, 204, 22, 0.35), inset 0 2px 3px rgba(255, 255, 255, 0.88), inset 0 -3px 6px rgba(26, 46, 5, 0.65);
            }
            .gl-register-root .apple-metal-bolt {
                background: linear-gradient(180deg, #ecfccb 0%, #84cc16 48%, #3f6212 100%);
                border: 1px solid #bef264;
                box-shadow: inset 0 1px 1.5px rgba(255, 255, 255, 0.85), 0 2px 6px rgba(0, 0, 0, 0.35);
            }
            .gl-register-root .apple-metal-crest {
                background: linear-gradient(180deg, #f7fee7 0%, #a3e635 45%, #4d7c0f 100%);
                border: 1.4px solid #ecfccb;
                box-shadow: 0 4px 10px rgba(26, 46, 5, 0.45), inset 0 1.5px 2px rgba(255, 255, 255, 0.9);
            }

            @keyframes glArmorShimmerSweep {
                0%, 66% { transform: translateX(-175%) skewX(-24deg); opacity: 0; }
                72% { opacity: 0.9; }
                88% { transform: translateX(250%) skewX(-24deg); opacity: 0.85; }
                92%, 100% { transform: translateX(275%) skewX(-24deg); opacity: 0; }
            }
            .gl-register-root .apple-shimmer-surface { position: relative; overflow: hidden; }
            .gl-register-root .apple-shimmer-surface::after {
                content: '';
                position: absolute; top: -25%; bottom: -25%; left: 0; width: 44%;
                background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(236,252,203,0.28) 28%, rgba(255,255,255,0.72) 50%, rgba(236,252,203,0.28) 72%, rgba(255,255,255,0) 100%);
                pointer-events: none; z-index: 15;
                animation: glArmorShimmerSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .gl-register-root .shimmer-delay-head::after { animation-delay: 0.15s; }
            .gl-register-root .shimmer-delay-right::after { animation-delay: 0.4s; }

            @keyframes glSvgArmorShimmer {
                0%, 66% { transform: translateX(-55px) skewX(-24deg); opacity: 0; }
                72% { opacity: 0.85; }
                88% { transform: translateX(95px) skewX(-24deg); opacity: 0.8; }
                92%, 100% { transform: translateX(105px) skewX(-24deg); opacity: 0; }
            }
            .gl-register-root .svg-shimmer-band { animation: glSvgArmorShimmer 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite; pointer-events: none; }
            .gl-register-root .svg-shimmer-left-hand { animation-delay: 0.1s; }
            .gl-register-root .svg-shimmer-right-hand { animation-delay: 0.35s; }
            .gl-register-root .svg-shimmer-boot-left { animation-delay: 0.55s; }
            .gl-register-root .svg-shimmer-boot-right { animation-delay: 0.8s; }

            @keyframes glNaturalBlink {
                0%, 92%, 100% { transform: scaleY(1); }
                96% { transform: scaleY(0.12); }
            }
            .gl-register-root .eye-blink { animation: glNaturalBlink 4.2s infinite ease-in-out; transform-origin: center; }
            .gl-register-root .robot-eye {
                width: 14px; height: 13px; border-radius: 9999px;
                background: linear-gradient(145deg, #bef264 0%, #a3e635 45%, #4ade80 100%);
                box-shadow: 0 0 14px rgba(163, 230, 53, 0.95), 0 0 24px rgba(74, 222, 128, 0.6), inset 0 1.5px 2.5px rgba(255, 255, 255, 0.95);
                position: relative; transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
            }
            .gl-register-root .robot-eye::after {
                content: ''; position: absolute; top: 2px; left: 3px; width: 4px; height: 3px;
                border-radius: 50%; background: rgba(255, 255, 255, 0.95); box-shadow: 0 0 2px white;
            }
            .gl-register-root .robot-eye.celebrate { box-shadow: 0 0 25px #bef264, 0 0 35px #4ade80; }
            .gl-register-root .eyes-closed .robot-eye {
                height: 3px; border-radius: 9999px;
                transform: scaleY(0.25) scaleX(1.15) rotate(3deg);
                box-shadow: 0 0 10px rgba(163, 230, 53, 0.8);
                background: linear-gradient(90deg, #bef264 0%, #a3e635 50%, #4ade80 100%);
            }
            .gl-register-root .eyes-closed .robot-eye::after { opacity: 0; }

            @keyframes glGulpExpansion {
                0%, 100% { transform: scale(1); opacity: 0.22; }
                50% { transform: scale(1.3); opacity: 0.78; }
            }
            .gl-register-root .gulp-swallow { animation: glGulpExpansion 2.8s ease-in-out infinite; }

            @keyframes glProjectorFloat {
                0%, 100% { transform: translateY(0px) rotate(-4deg); }
                50% { transform: translateY(-4px) rotate(2deg); }
            }
            .gl-register-root .projector-hand-float { animation: glProjectorFloat 2.8s ease-in-out infinite; transform-origin: bottom center; }

            @keyframes glHoloCubeSpin {
                0% { transform: translateY(0px) rotateX(20deg) rotateY(0deg); }
                50% { transform: translateY(-4px) rotateX(20deg) rotateY(180deg); }
                100% { transform: translateY(0px) rotateX(20deg) rotateY(360deg); }
            }
            .gl-register-root .holo-store-cube { transform-style: preserve-3d; animation: glHoloCubeSpin 5.2s linear infinite; }

            @keyframes glWrenchRatchet {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                30% { transform: translateY(-4px) rotate(-14deg); }
                60% { transform: translateY(-1px) rotate(7deg); }
            }
            .gl-register-root .wrench-ratchet-hand { animation: glWrenchRatchet 2.6s ease-in-out infinite; transform-origin: 24px 58px; }

            @keyframes glHydroFootLeft {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                25% { transform: translateY(-5px) rotate(-5deg); }
                50% { transform: translateY(2px) rotate(2.5deg); }
                75% { transform: translateY(-2.5px) rotate(-2.5deg); }
            }
            .gl-register-root .robot-foot-left { animation: glHydroFootLeft 2.6s ease-in-out infinite; transform-origin: top center; }

            @keyframes glHydroFootRight {
                0%, 100% { transform: translateY(0px) rotate(0deg); }
                25% { transform: translateY(2px) rotate(2.5deg); }
                50% { transform: translateY(-5.5px) rotate(5deg); }
                75% { transform: translateY(1px) rotate(-2.5deg); }
            }
            .gl-register-root .robot-foot-right { animation: glHydroFootRight 2.6s ease-in-out infinite; transform-origin: top center; }

            @keyframes glThrusterConePulse {
                0%, 100% { transform: scaleX(0.9) scaleY(0.88); opacity: 0.78; }
                45% { transform: scaleX(1.24) scaleY(1.24); opacity: 1; }
                75% { transform: scaleX(1.08) scaleY(1.05); opacity: 0.9; }
            }
            .gl-register-root .thruster-cone { animation: glThrusterConePulse 1.15s ease-in-out infinite; transform-origin: 41px 21px; }

            @keyframes glBoosterWaveRing {
                0% { transform: translateY(0px) scaleX(0.75); opacity: 0.95; }
                100% { transform: translateY(22px) scaleX(1.45); opacity: 0; }
            }
            .gl-register-root .booster-ring-1 { animation: glBoosterWaveRing 1.2s ease-out infinite; transform-origin: 41px 24px; }
            .gl-register-root .booster-ring-2 { animation: glBoosterWaveRing 1.2s ease-out infinite 0.6s; transform-origin: 41px 24px; }

            @keyframes glThrusterBubbleDrift {
                0% { transform: translateY(0px) scale(0.75); opacity: 0.95; }
                65% { transform: translateY(15px) scale(1.15); opacity: 0.75; }
                100% { transform: translateY(26px) scale(0.45); opacity: 0; }
            }
            .gl-register-root .thruster-bubble-a { animation: glThrusterBubbleDrift 1.45s ease-out infinite; }
            .gl-register-root .thruster-bubble-b { animation: glThrusterBubbleDrift 1.75s ease-out infinite 0.4s; }
            .gl-register-root .thruster-bubble-c { animation: glThrusterBubbleDrift 1.35s ease-out infinite 0.8s; }
        `}</style>
    );
}

export function RegisterStoreBackdrop({ brandColor }) {
    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
            <div
                style={{ background: `radial-gradient(circle, ${brandColor}38 0%, transparent 68%)` }}
                className="absolute -top-28 -left-20 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-80 dark:opacity-30 transition-colors duration-500"
            />
            <div
                style={{ background: `radial-gradient(circle, ${brandColor}2e 0%, transparent 70%)` }}
                className="absolute -bottom-28 -right-20 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-75 dark:opacity-25 transition-colors duration-500"
            />
            <div
                className="absolute inset-0 opacity-[0.18] dark:opacity-[0.12]"
                style={{
                    backgroundImage: `radial-gradient(${brandColor} 1px, transparent 1px)`,
                    backgroundSize: '28px 28px',
                }}
            />
            <div
                className="absolute inset-x-0 bottom-0 h-44 opacity-25 dark:opacity-20"
                style={{
                    backgroundImage: `linear-gradient(to right, ${brandColor}33 1px, transparent 1px), linear-gradient(to top, ${brandColor}33 1px, transparent 1px)`,
                    backgroundSize: '44px 26px',
                    maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                    WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                    transform: 'perspective(500px) rotateX(58deg)',
                    transformOrigin: 'bottom center',
                }}
            />
        </div>
    );
}