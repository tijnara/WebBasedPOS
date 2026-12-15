// src/components/landing/voltAuthStyles.js
export const VOLT_AUTH_CSS = `
    @keyframes sippingBob {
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
    .robot-sipping-bob {
        animation: sippingBob 2.6s ease-in-out infinite;
    }

    @keyframes hydroFootLeft {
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
    .robot-foot-left {
        animation: hydroFootLeft 2.6s ease-in-out infinite;
        transform-origin: top center;
    }

    @keyframes hydroFootRight {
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
    .robot-foot-right {
        animation: hydroFootRight 2.6s ease-in-out infinite;
        transform-origin: top center;
    }

    @keyframes thrusterConePulse {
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
    .thruster-cone {
        animation: thrusterConePulse 1.15s ease-in-out infinite;
        transform-origin: 41px 21px;
    }

    @keyframes boosterWaveRing {
        0% {
            transform: translateY(0px) scaleX(0.75);
            opacity: 0.95;
        }
        100% {
            transform: translateY(22px) scaleX(1.45);
            opacity: 0;
        }
    }
    .booster-ring-1 {
        animation: boosterWaveRing 1.2s ease-out infinite;
        transform-origin: 41px 24px;
    }
    .booster-ring-2 {
        animation: boosterWaveRing 1.2s ease-out infinite 0.6s;
        transform-origin: 41px 24px;
    }

    @keyframes thrusterBubbleDrift {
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
    .thruster-bubble-a {
        animation: thrusterBubbleDrift 1.45s ease-out infinite;
    }
    .thruster-bubble-b {
        animation: thrusterBubbleDrift 1.75s ease-out infinite 0.4s;
    }
    .thruster-bubble-c {
        animation: thrusterBubbleDrift 1.35s ease-out infinite 0.8s;
    }

    @keyframes peaceWave {
        0%, 100% {
            transform: rotate(-10deg) translateY(0px);
        }
        50% {
            transform: rotate(-3deg) translateY(-2px);
        }
    }
    .peace-hand-wave {
        animation: peaceWave 2.4s ease-in-out infinite;
        transform-origin: bottom center;
    }

    @keyframes naturalBlink {
        0%, 92%, 100% {
            transform: scaleY(1);
        }
        96% {
            transform: scaleY(0.12);
        }
    }
    .eye-blink {
        animation: naturalBlink 4.2s infinite ease-in-out;
        transform-origin: center;
    }

    .apple-metal-head {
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

    .apple-metal-bolt {
        background: linear-gradient(180deg, #ecfccb 0%, #84cc16 48%, #3f6212 100%);
        border: 1px solid #bef264;
        box-shadow:
                inset 0 1px 1.5px rgba(255, 255, 255, 0.85),
                0 2px 6px rgba(0, 0, 0, 0.35);
    }

    .apple-metal-paw {
        background: linear-gradient(145deg, #ecfccb 0%, #a3e635 30%, #65a30d 72%, #365314 100%);
        border: 1px solid #d9f99d;
        box-shadow:
                inset 0 1.5px 2px rgba(255, 255, 255, 0.85),
                inset 0 -1.5px 2px rgba(26, 46, 5, 0.6),
                0 3px 8px rgba(0, 0, 0, 0.4);
    }

    @keyframes armorShimmerSweep {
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

    .apple-shimmer-surface {
        position: relative;
        overflow: hidden;
    }
    .apple-shimmer-surface::after {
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
        animation: armorShimmerSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    .shimmer-delay-head::after {
        animation-delay: 0.15s;
    }
    .shimmer-delay-right::after {
        animation-delay: 0.4s;
    }

    @keyframes svgArmorShimmer {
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
    .svg-shimmer-band {
        animation: svgArmorShimmer 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        pointer-events: none;
    }
    .svg-shimmer-peace {
        animation-delay: 0s;
    }
    .svg-shimmer-boot-left {
        animation-delay: 0.55s;
    }
    .svg-shimmer-boot-right {
        animation-delay: 0.8s;
    }

    .robot-eye {
        width: 14px;
        height: 13px;
        border-radius: 9999px;
        background: linear-gradient(145deg, #bef264 0%, #a3e635 45%, #4ade80 100%);
        box-shadow: 0 0 14px rgba(163, 230, 53, 0.95), 0 0 24px rgba(74, 222, 128, 0.6), inset 0 1.5px 2.5px rgba(255, 255, 255, 0.95);
        position: relative;
        transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .robot-eye::after {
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
    .robot-eye.celebrate {
        box-shadow: 0 0 25px #bef264, 0 0 35px #4ade80;
    }

    .eyes-closed .robot-eye {
        height: 3px;
        border-radius: 9999px;
        transform: scaleY(0.25) scaleX(1.15) rotate(3deg);
        box-shadow: 0 0 10px rgba(163, 230, 53, 0.8);
        background: linear-gradient(90deg, #bef264 0%, #a3e635 50%, #4ade80 100%);
    }
    .eyes-closed .robot-eye::after {
        opacity: 0;
    }

    @keyframes gulpExpansion {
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
    .gulp-swallow {
        animation: gulpExpansion 2.6s ease-out infinite;
    }

    @keyframes bottleFloatBob {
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
    .bottle-showcase-hold {
        animation: bottleFloatBob 2.6s ease-in-out infinite;
        transform-origin: bottom center;
    }

    @keyframes riseBubbles {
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
    .rising-bubble-1 {
        animation: riseBubbles 1.9s infinite cubic-bezier(0.4, 0, 0.2, 1);
    }
    .rising-bubble-2 {
        animation: riseBubbles 2.4s infinite cubic-bezier(0.4, 0, 0.2, 1) 0.5s;
    }
    .rising-bubble-3 {
        animation: riseBubbles 2.1s infinite cubic-bezier(0.4, 0, 0.2, 1) 1.1s;
    }

    @keyframes waterSlosh {
        0%, 100% {
            transform: rotate(0deg) scaleY(1);
        }
        50% {
            transform: rotate(-2deg) scaleY(1.05);
        }
    }
    .water-surface-slosh {
        animation: waterSlosh 2.6s ease-in-out infinite;
    }

    @keyframes bubbleFloat {
        0%, 100% {
            transform: translateY(0);
        }
        50% {
            transform: translateY(-3px);
        }
    }
    .bubble-float {
        animation: bubbleFloat 3.8s ease-in-out infinite 0.3s;
    }

    .btn-neon-glow {
        background: linear-gradient(90deg, #84cc16 0%, #10b981 100%);
        box-shadow: 0 10px 25px -4px rgba(132, 204, 22, 0.4), 0 4px 12px rgba(16, 185, 129, 0.3);
        transition: all 0.2s ease-in-out;
    }
    .btn-neon-glow:hover:not(:disabled) {
        box-shadow: 0 14px 30px -4px rgba(132, 204, 22, 0.55), 0 6px 16px rgba(16, 185, 129, 0.4);
        transform: translateY(-1px);
    }
    .btn-neon-glow:active:not(:disabled) {
        transform: translateY(1px);
        box-shadow: 0 6px 16px -4px rgba(132, 204, 22, 0.4);
    }

    .speech-tail-dark {
        width: 0;
        height: 0;
        border-left: 5px solid transparent;
        border-right: 5px solid transparent;
        border-top: 6px solid #1e293b;
    }
    .speech-tail-dark-inner {
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 5px solid #0f172a;
    }

    .bottle-shimmer {
        background: linear-gradient(
                135deg,
                rgba(255, 255, 255, 0.45) 0%,
                rgba(125, 211, 252, 0.18) 40%,
                rgba(56, 189, 248, 0.35) 100%
        );
    }
`;