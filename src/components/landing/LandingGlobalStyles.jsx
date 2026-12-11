// src/components/landing/LandingGlobalStyles.jsx
import React from 'react';

export default function LandingGlobalStyles() {
    return (
        <style jsx global>{`
            .seaside-glass-input:-webkit-autofill,
            .seaside-glass-input:-webkit-autofill:hover,
            .seaside-glass-input:-webkit-autofill:focus,
            .seaside-glass-input:-webkit-autofill:active {
                -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
                -webkit-text-fill-color: #0f172a !important;
                caret-color: #0f172a !important;
                border-color: rgba(141, 182, 0, 0.65) !important;
                transition: background-color 5000s ease-in-out 0s;
            }

            .dark .seaside-glass-input:-webkit-autofill,
            .dark .seaside-glass-input:-webkit-autofill:hover,
            .dark .seaside-glass-input:-webkit-autofill:focus,
            .dark .seaside-glass-input:-webkit-autofill:active {
                -webkit-box-shadow: 0 0 0 1000px #09111e inset !important;
                -webkit-text-fill-color: #f8fafc !important;
                caret-color: #f8fafc !important;
                border-color: rgba(141, 182, 0, 0.55) !important;
                transition: background-color 5000s ease-in-out 0s;
            }

            /* --- Glossy Water Droplets (Reference Drop Style) --- */
            .water-droplet-3d {
                position: relative;
                border-radius: 50% 50% 50% 50% / 65% 65% 35% 35%;
                background:
                        radial-gradient(circle at 52% 68%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 48%),
                        linear-gradient(
                                180deg,
                                rgba(240, 249, 255, 0.94) 0%,
                                rgba(186, 230, 253, 0.86) 30%,
                                rgba(56, 189, 248, 0.78) 78%,
                                rgba(14, 165, 233, 0.86) 100%
                        );
                border: 1.5px solid rgba(255, 255, 255, 0.85);
                box-shadow:
                        inset 0 2px 6px rgba(255, 255, 255, 0.8),
                        inset 0 -8px 14px rgba(2, 132, 199, 0.24),
                        0 8px 18px rgba(14, 165, 233, 0.16);
                animation: liquidSurfaceMorph 9s ease-in-out infinite;
            }

            .dark .water-droplet-3d {
                background:
                        radial-gradient(circle at 52% 68%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 50%),
                        linear-gradient(
                                180deg,
                                rgba(224, 242, 254, 0.78) 0%,
                                rgba(125, 211, 252, 0.64) 32%,
                                rgba(2, 132, 199, 0.58) 78%,
                                rgba(3, 105, 161, 0.72) 100%
                        );
                border: 1.5px solid rgba(255, 255, 255, 0.55);
                box-shadow:
                        inset 0 2px 5px rgba(255, 255, 255, 0.45),
                        inset 0 -8px 16px rgba(2, 132, 199, 0.35),
                        0 10px 22px rgba(0, 0, 0, 0.42);
            }

            .water-droplet-lime {
                background:
                        radial-gradient(circle at 52% 68%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 48%),
                        linear-gradient(
                                180deg,
                                rgba(247, 254, 231, 0.94) 0%,
                                rgba(217, 249, 157, 0.84) 32%,
                                rgba(132, 204, 22, 0.72) 78%,
                                rgba(101, 163, 13, 0.84) 100%
                        );
                border-color: rgba(255, 255, 255, 0.85);
                box-shadow:
                        inset 0 2px 6px rgba(255, 255, 255, 0.8),
                        inset 0 -8px 14px rgba(101, 163, 13, 0.22),
                        0 8px 18px rgba(101, 163, 13, 0.14);
            }

            .dark .water-droplet-lime {
                background:
                        radial-gradient(circle at 52% 68%, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 50%),
                        linear-gradient(
                                180deg,
                                rgba(236, 252, 203, 0.75) 0%,
                                rgba(163, 230, 53, 0.62) 32%,
                                rgba(101, 163, 13, 0.56) 78%,
                                rgba(63, 98, 18, 0.72) 100%
                        );
                border-color: rgba(255, 255, 255, 0.5);
                box-shadow:
                        inset 0 2px 5px rgba(255, 255, 255, 0.42),
                        inset 0 -8px 16px rgba(63, 98, 18, 0.35),
                        0 10px 22px rgba(0, 0, 0, 0.42);
            }

            /* Upper-left curved white highlight streak */
            .water-droplet-3d::before {
                content: '';
                position: absolute;
                top: 22%;
                left: 16%;
                width: 14%;
                height: 30%;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.92);
                transform: rotate(18deg);
                pointer-events: none;
            }

            .dark .water-droplet-3d::before {
                background: rgba(255, 255, 255, 0.82);
            }

            /* Small white specular dot below the left highlight streak */
            .water-droplet-3d::after {
                content: '';
                position: absolute;
                top: 56%;
                left: 11%;
                width: 8.5%;
                height: 11%;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.94);
                transform: rotate(-12deg);
                pointer-events: none;
            }

            .dark .water-droplet-3d::after {
                background: rgba(255, 255, 255, 0.85);
            }

            @keyframes liquidSurfaceMorph {
                0%,
                100% {
                    border-radius: 50% 50% 50% 50% / 66% 66% 34% 34%;
                }
                50% {
                    border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%;
                }
            }

            /* --- Effervescent Rising Micro-Bubbles --- */
            .water-micro-bubble {
                position: absolute;
                bottom: -24px;
                border-radius: 9999px;
                background: radial-gradient(
                        circle at 32% 32%,
                        rgba(255, 255, 255, 0.9),
                        rgba(6, 182, 212, 0.25) 65%,
                        rgba(141, 182, 0, 0.2) 100%
                );
                border: 1px solid rgba(255, 255, 255, 0.7);
                box-shadow: inset 1px 1px 3px rgba(255, 255, 255, 0.8);
                animation: bubbleRise linear infinite;
                opacity: 0;
            }

            .dark .water-micro-bubble {
                background: radial-gradient(
                        circle at 32% 32%,
                        rgba(255, 255, 255, 0.45),
                        rgba(34, 211, 238, 0.14) 65%,
                        rgba(141, 182, 0, 0.12) 100%
                );
                border: 1px solid rgba(255, 255, 255, 0.2);
            }

            @keyframes bubbleRise {
                0% {
                    transform: translateY(0) translateX(0) scale(0.75);
                    opacity: 0;
                }
                15% {
                    opacity: 0.75;
                }
                50% {
                    transform: translateY(-48vh) translateX(8px) scale(1);
                }
                85% {
                    opacity: 0.55;
                }
                100% {
                    transform: translateY(-102vh) translateX(-6px) scale(1.1);
                    opacity: 0;
                }
            }

            /* --- Coastal Bottom Wave Motion --- */
            @keyframes seasideWaveSlide {
                0% {
                    transform: translateX(0);
                }
                100% {
                    transform: translateX(-50%);
                }
            }

            .seaside-wave-slow {
                animation: seasideWaveSlide 18s linear infinite;
            }

            /* --- Seaside Brand Logo Opening & Living Animations --- */
            @keyframes seasideBrandEntrance {
                0% {
                    opacity: 0;
                    transform: translate3d(-18px, 10px, 0) scale(0.8) rotate(-5deg);
                }
                65% {
                    opacity: 1;
                    transform: translate3d(2px, -2px, 0) scale(1.04) rotate(1deg);
                }
                100% {
                    opacity: 1;
                    transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
                }
            }

            @keyframes seasideWordmarkReveal {
                0% {
                    opacity: 0;
                    transform: translate3d(-14px, 0, 0);
                    filter: blur(4px);
                }
                100% {
                    opacity: 1;
                    transform: translate3d(0, 0, 0);
                    filter: blur(0px);
                }
            }

            @keyframes seasideRippleBurst {
                0% {
                    opacity: 0.75;
                    transform: scale(0.85);
                }
                100% {
                    opacity: 0;
                    transform: scale(1.65);
                }
            }

            @keyframes seasidePalmBreeze {
                0%,
                100% {
                    transform: rotate(-2deg) translateY(0px);
                }
                50% {
                    transform: rotate(2.5deg) translateY(-1.5px);
                }
            }

            @keyframes seasideGlassSheen {
                0% {
                    transform: translateX(-140%) skewX(-22deg);
                }
                35%,
                100% {
                    transform: translateX(240%) skewX(-22deg);
                }
            }

            @keyframes seasideTileGlowLight {
                0%,
                100% {
                    box-shadow: 0 6px 20px rgba(141, 182, 0, 0.2), 0 0 0 1px rgba(141, 182, 0, 0.15);
                }
                50% {
                    box-shadow: 0 10px 28px rgba(141, 182, 0, 0.34), 0 0 16px rgba(6, 182, 212, 0.22);
                }
            }

            @keyframes seasideTileGlowDark {
                0%,
                100% {
                    box-shadow: 0 0 18px rgba(141, 182, 0, 0.22), 0 0 0 1px rgba(141, 182, 0, 0.22);
                }
                50% {
                    box-shadow: 0 0 28px rgba(141, 182, 0, 0.42), 0 0 18px rgba(34, 211, 238, 0.24);
                }
            }

            .seaside-brand-enter {
                animation: seasideBrandEntrance 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
            }

            .seaside-wordmark-enter {
                animation: seasideWordmarkReveal 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both;
            }

            .seaside-brand-ripple {
                animation: seasideRippleBurst 1.35s cubic-bezier(0.16, 1, 0.3, 1) 0.15s forwards;
            }

            .seaside-palm-breeze {
                transform-origin: bottom center;
                animation: seasidePalmBreeze 3.6s ease-in-out 0.8s infinite;
            }

            .seaside-brand-sheen {
                width: 45%;
                background: linear-gradient(
                        90deg,
                        rgba(255, 255, 255, 0) 0%,
                        rgba(255, 255, 255, 0.55) 50%,
                        rgba(255, 255, 255, 0) 100%
                );
                animation: seasideGlassSheen 4.5s ease-in-out 0.45s infinite;
            }

            .seaside-tile-glow {
                animation: seasideTileGlowLight 3.5s ease-in-out 0.8s infinite;
            }

            .dark .seaside-tile-glow {
                animation: seasideTileGlowDark 3.5s ease-in-out 0.8s infinite;
            }

            @keyframes blob {
                0% {
                    transform: translate(0px, 0px) scale(1);
                }
                33% {
                    transform: translate(30px, -50px) scale(1.1);
                }
                66% {
                    transform: translate(-20px, 20px) scale(0.92);
                }
                100% {
                    transform: translate(0px, 0px) scale(1);
                }
            }
            .animate-blob {
                animation: blob 15s infinite alternate ease-in-out;
            }
            .animation-delay-2000 {
                animation-delay: 2s;
            }
            .animation-delay-4000 {
                animation-delay: 4s;
            }

            @keyframes float-slow {
                0%,
                100% {
                    margin-top: 0px;
                }
                50% {
                    margin-top: -18px;
                }
            }
            @keyframes float-medium {
                0%,
                100% {
                    margin-top: 0px;
                }
                50% {
                    margin-top: -14px;
                }
            }
            @keyframes float-fast {
                0%,
                100% {
                    margin-top: 0px;
                }
                50% {
                    margin-top: -22px;
                }
            }

            .animate-float-slow {
                animation: float-slow 8s ease-in-out infinite;
            }
            .animate-float-medium {
                animation: float-medium 6s ease-in-out infinite;
            }
            .animate-float-fast {
                animation: float-fast 5s ease-in-out infinite;
            }

            @keyframes shimmer {
                100% {
                    transform: translateX(100%);
                }
            }
            .animate-shimmer {
                animation: shimmer 1.8s infinite;
            }

            @keyframes gradient-x {
                0%,
                100% {
                    background-position: 0% 50%;
                }
                50% {
                    background-position: 100% 50%;
                }
            }
            .animate-gradient-x {
                background-size: 200% 200%;
                animation: gradient-x 4s ease infinite;
            }

            .perspective-wrapper {
                perspective: 1200px;
            }

            .translate-z-\[30px\] {
                transform: translateZ(30px);
            }

            .translate-z-\[20px\] {
                transform: translateZ(20px);
            }
        `}</style>
    );
}