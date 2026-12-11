// src/components/landing/RealisticWaterDropsBackground.jsx
import React from 'react';

const DROPLETS = [
    { id: 'd1', top: '12%', left: '22%', size: 54, rotate: -6, opacity: 0.9, duration: '9s', delay: '0s', blur: 0 },
    { id: 'd2', top: '16%', left: '66%', size: 42, rotate: 8, opacity: 0.78, duration: '11s', delay: '-2s', blur: 0.4 },
    { id: 'd3', top: '28%', left: '43%', size: 68, rotate: -10, opacity: 0.85, duration: '12s', delay: '-4s', blur: 0 },
    { id: 'd4', top: '42%', left: '12%', size: 38, rotate: 5, opacity: 0.72, duration: '8.5s', delay: '-1.5s', blur: 0.6 },
    { id: 'd5', top: '48%', left: '34%', size: 30, rotate: -4, opacity: 0.82, duration: '10s', delay: '-5s', blur: 0.2 },
    { id: 'd6', top: '62%', left: '54%', size: 46, rotate: 7, opacity: 0.76, duration: '10.5s', delay: '-3s', blur: 0.5 },
    { id: 'd7', top: '74%', left: '24%', size: 58, rotate: -8, opacity: 0.8, duration: '11.5s', delay: '-6s', blur: 0.3 },
    { id: 'd8', top: '82%', left: '74%', size: 48, rotate: 6, opacity: 0.74, duration: '9.5s', delay: '-2.5s', blur: 0.7 },
];

export default function RealisticWaterDropsBackground() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
        >
            <style jsx>{`
                @keyframes seaside-droplet-float {
                    0%, 100% {
                        transform: translate3d(0, 0, 0);
                    }
                    50% {
                        transform: translate3d(0, -10px, 0);
                    }
                }
                .seaside-real-droplet {
                    animation: seaside-droplet-float var(--drop-duration, 10s) ease-in-out var(--drop-delay, 0s) infinite;
                    will-change: transform;
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-real-droplet {
                        animation: none !important;
                    }
                }
            `}</style>

            <svg
                className="w-full h-full"
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
                fill="none"
            >
                <defs>
                    <radialGradient id="seasideDropBody" cx="34%" cy="28%" r="72%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                        <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.68" />
                        <stop offset="68%" stopColor="#38bdf8" stopOpacity="0.46" />
                        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.64" />
                    </radialGradient>

                    <linearGradient id="seasideDropRim" x1="20%" y1="15%" x2="80%" y2="90%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                        <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#0369a1" stopOpacity="0.7" />
                    </linearGradient>

                    <radialGradient id="seasideDropCaustic" cx="65%" cy="76%" r="45%">
                        <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.75" />
                        <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
                    </radialGradient>

                    <filter id="seasideDropShadow" x="-30%" y="-25%" width="160%" height="165%">
                        <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0369a1" floodOpacity="0.16" />
                    </filter>

                    {/* Realistic teardrop path centered around (50, 56) in a 100x110 viewBox */}
                    <path
                        id="seasideWaterDropShape"
                        d="M50 10 C50 10 21 52 21 72 C21 88.6 34 101 50 101 C66 101 79 88.6 79 72 C79 52 50 10 50 10 Z"
                    />
                </defs>

                {DROPLETS.map((drop) => {
                    const xPos = (parseFloat(drop.left) / 100) * 1440;
                    const yPos = (parseFloat(drop.top) / 100) * 900;
                    const scale = drop.size / 64;

                    return (
                        <g
                            key={drop.id}
                            className="seaside-real-droplet"
                            style={{
                                '--drop-duration': drop.duration,
                                '--drop-delay': drop.delay,
                                opacity: drop.opacity,
                                filter: drop.blur ? `blur(${drop.blur}px)` : undefined,
                            }}
                        >
                            <g
                                transform={`translate(${xPos - 50 * scale}, ${yPos - 55 * scale}) scale(${scale}) rotate(${drop.rotate} 50 56)`}
                                filter="url(#seasideDropShadow)"
                            >
                                <use
                                    href="#seasideWaterDropShape"
                                    fill="url(#seasideDropBody)"
                                    stroke="url(#seasideDropRim)"
                                    strokeWidth="2.2"
                                />
                                <use
                                    href="#seasideWaterDropShape"
                                    fill="url(#seasideDropCaustic)"
                                />

                                {/* Primary specular highlight on upper-left curve */}
                                <path
                                    d="M34 56 C33 46 38 36 44 29"
                                    stroke="#ffffff"
                                    strokeWidth="3.6"
                                    strokeLinecap="round"
                                    opacity="0.88"
                                />

                                {/* Crisp secondary catchlight dot */}
                                <ellipse
                                    cx="31.5"
                                    cy="66.5"
                                    rx="2.6"
                                    ry="4.2"
                                    transform="rotate(-14 31.5 66.5)"
                                    fill="#ffffff"
                                    opacity="0.85"
                                />

                                {/* Subtle bottom-right internal bounce reflection */}
                                <path
                                    d="M41 91 C48 95 58 94 65 88"
                                    stroke="#e0f2fe"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    opacity="0.65"
                                />
                            </g>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}