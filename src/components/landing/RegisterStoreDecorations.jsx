// src/components/landing/RegisterStoreDecorations.jsx
import React from 'react';
import { Receipt, ScanLine, Droplets, Sparkles, CheckCircle2 } from 'lucide-react';

/**
 * Builder / Station-Architect pose for the GoodLedger mascot on /register-store.
 * Distinct from the sign-in mascot: features an inspection visor, blueprint tab,
 * and a welcoming setup wave.
 */
export function ArchitectRobotMascot({ className = '' }) {
    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none select-none ${className}`}
        >
            <style>{`
                @keyframes gl-architect-bob {
                    0%, 100% { transform: translateY(0px) rotate(-1deg); }
                    50% { transform: translateY(-6px) rotate(1.5deg); }
                }
                @keyframes gl-architect-wave {
                    0%, 100% { transform: rotate(0deg); }
                    25% { transform: rotate(-18deg); }
                    50% { transform: rotate(10deg); }
                    75% { transform: rotate(-12deg); }
                }
                @keyframes gl-visor-blink {
                    0%, 92%, 100% { transform: scaleY(1); }
                    96% { transform: scaleY(0.12); }
                }
                .gl-architect-float {
                    animation: gl-architect-bob 4.2s ease-in-out infinite;
                }
                .gl-architect-arm-wave {
                    transform-origin: 24px 58px;
                    animation: gl-architect-wave 3.4s ease-in-out infinite;
                }
                .gl-architect-eye {
                    transform-box: fill-box;
                    transform-origin: center;
                    animation: gl-visor-blink 4.8s ease-in-out infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .gl-architect-float,
                    .gl-architect-arm-wave,
                    .gl-architect-eye {
                        animation: none !important;
                    }
                }
            `}</style>

            <svg
                viewBox="0 0 120 124"
                className="w-24 h-24 sm:w-28 sm:h-28 overflow-visible drop-shadow-[0_14px_24px_rgba(15,23,42,0.18)]"
                fill="none"
            >
                <defs>
                    <linearGradient id="glBotShell" x1="20%" y1="0%" x2="80%" y2="100%">
                        <stop offset="0%" stopColor="#1e293b" />
                        <stop offset="100%" stopColor="#0f172a" />
                    </linearGradient>
                    <linearGradient id="glBotAccent" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#8ce864" />
                        <stop offset="100%" stopColor="#3b9b53" />
                    </linearGradient>
                </defs>

                {/* Soft ground shadow */}
                <ellipse cx="60" cy="116" rx="28" ry="5" fill="#0f172a" opacity="0.16" />

                <g className="gl-architect-float">
                    {/* Antenna with setup beacon */}
                    <line x1="60" y1="14" x2="60" y2="26" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="60" cy="11" r="5" fill="url(#glBotAccent)" />

                    {/* Left waving arm */}
                    <g className="gl-architect-arm-wave">
                        <path
                            d="M34 58 C24 54, 18 44, 21 35"
                            stroke="#475569"
                            strokeWidth="6"
                            strokeLinecap="round"
                        />
                        <circle cx="21" cy="34" r="5.5" fill="url(#glBotAccent)" />
                    </g>

                    {/* Right arm holding a mini ledger/blueprint sheet */}
                    <path
                        d="M86 60 C96 64, 100 74, 94 82"
                        stroke="#475569"
                        strokeWidth="6"
                        strokeLinecap="round"
                    />
                    <g transform="translate(86, 70) rotate(12)">
                        <rect x="0" y="0" width="22" height="28" rx="4" fill="#ffffff" stroke="#6abf45" strokeWidth="2" />
                        <line x1="5" y1="8" x2="17" y2="8" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
                        <line x1="5" y1="14" x2="15" y2="14" stroke="#6abf45" strokeWidth="2" strokeLinecap="round" />
                        <line x1="5" y1="20" x2="13" y2="20" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                    </g>

                    {/* Torso */}
                    <rect
                        x="36"
                        y="56"
                        width="48"
                        height="38"
                        rx="12"
                        fill="url(#glBotShell)"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="1.5"
                    />
                    {/* Chest ledger strip */}
                    <rect x="45" y="65" width="30" height="16" rx="5" fill="#09111e" stroke="#6abf45" strokeOpacity="0.55" />
                    <circle cx="53" cy="73" r="2.5" fill="#8ce864" />
                    <line x1="60" y1="71" x2="70" y2="71" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                    <line x1="60" y1="76" x2="67" y2="76" stroke="#6abf45" strokeWidth="2" strokeLinecap="round" />

                    {/* Feet */}
                    <rect x="41" y="94" width="14" height="10" rx="4" fill="#1e293b" />
                    <rect x="65" y="94" width="14" height="10" rx="4" fill="#1e293b" />

                    {/* Head */}
                    <rect
                        x="30"
                        y="25"
                        width="60"
                        height="34"
                        rx="14"
                        fill="url(#glBotShell)"
                        stroke="rgba(255,255,255,0.26)"
                        strokeWidth="1.5"
                    />

                    {/* Visor Screen */}
                    <rect x="37" y="32" width="46" height="20" rx="8" fill="#060b14" />

                    {/* Eyes */}
                    <ellipse className="gl-architect-eye" cx="50" cy="42" rx="4.2" ry="5.5" fill="#8ce864" />
                    <ellipse className="gl-architect-eye" cx="70" cy="42" rx="4.2" ry="5.5" fill="#8ce864" />

                    {/* Subtle cheek blush / status dots */}
                    <circle cx="43" cy="47" r="2" fill="#38bdf8" opacity="0.7" />
                    <circle cx="77" cy="47" r="2" fill="#38bdf8" opacity="0.7" />
                </g>
            </svg>
        </div>
    );
}

/**
 * GoodLedger-themed floating badges & ambient accents for /register-store.
 */
export default function RegisterStoreDecorations({ accentHex = '#6ABF45' }) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        >
            {/* Soft ambient radial glows */}
            <div
                style={{
                    background: `radial-gradient(circle, ${accentHex}29 0%, transparent 70%)`
                }}
                className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl"
            />
            <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-emerald-400/15 dark:bg-emerald-500/10 blur-3xl" />
            <div className="absolute -bottom-24 left-1/4 w-96 h-96 rounded-full bg-sky-400/15 dark:bg-sky-500/10 blur-3xl" />

            {/* Decorative GoodLedger module chips on wide screens */}
            <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/90 dark:border-white/10 shadow-md absolute top-28 left-10 -rotate-3">
                <div className="w-8 h-8 rounded-xl bg-[#6abf45]/15 text-[#438527] dark:text-[#8ce864] flex items-center justify-center">
                    <Receipt className="w-4 h-4" />
                </div>
                <div className="leading-tight">
                    <span className="block text-[11px] font-black text-slate-800 dark:text-slate-100">
                        Instant POS &amp; Utang
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Ready from Day 1
                    </span>
                </div>
            </div>

            <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/90 dark:border-white/10 shadow-md absolute top-36 right-12 rotate-3">
                <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                    <ScanLine className="w-4 h-4" />
                </div>
                <div className="leading-tight">
                    <span className="block text-[11px] font-black text-slate-800 dark:text-slate-100">
                        AI Sheet Scanner
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Rider Logbook OCR
                    </span>
                </div>
            </div>

            <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/90 dark:border-white/10 shadow-md absolute bottom-20 left-14 rotate-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <Droplets className="w-4 h-4" />
                </div>
                <div className="leading-tight">
                    <span className="block text-[11px] font-black text-slate-800 dark:text-slate-100">
                        Station &amp; Stock Ops
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Jugs, Filters &amp; Payroll
                    </span>
                </div>
            </div>

            <div className="hidden xl:flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-[#6abf45]/35 shadow-md absolute bottom-24 right-14 -rotate-2">
                <CheckCircle2 className="w-4 h-4 text-[#4d942d] dark:text-[#8ce864]" />
                <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                    Isolated Store Workspace
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#6abf45] dark:text-[#8ce864]" />
            </div>
        </div>
    );
}