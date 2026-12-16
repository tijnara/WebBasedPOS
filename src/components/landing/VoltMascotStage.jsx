// src/components/landing/VoltMascotStage.jsx
import React from 'react';
import { Droplets } from 'lucide-react';

export function VoltDialogueBubble({ voltMessage }) {
    const isRichMessage =
        typeof voltMessage === 'object' && voltMessage !== null && 'text' in voltMessage;

    return (
        <section
            aria-label="Robot dialogue"
            className="bubble-float flex flex-col items-center mb-2.5 z-30"
        >
            <div className="bg-[#0f172a] border border-[#1e293b] shadow-lg shadow-black/40 px-3 py-1 rounded-full text-center flex items-center gap-2 max-w-[330px]">
                <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse shrink-0" />
                {isRichMessage ? (
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-200 tracking-tight leading-tight select-none">
                        <span>{voltMessage.text}</span>
                        <Droplets className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <Droplets className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
                    </span>
                ) : (
                    <p className="text-[11.5px] font-semibold text-slate-200 tracking-tight leading-tight select-none">
                        {voltMessage}
                    </p>
                )}
            </div>
            <div className="relative flex justify-center -mt-[1px]">
                <div className="speech-tail-dark" />
                <div className="speech-tail-dark-inner absolute -top-[1px]" />
            </div>
        </section>
    );
}

export function VoltRobotHead({ eyesClosed, celebrateEyes }) {
    return (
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
    );
}

export function VoltCardLimbs() {
    return (
        <>
            <div
                className="bottle-showcase-hold absolute -top-[68px] left-[calc(50%+68px)] z-30 flex flex-col items-center select-none pointer-events-none"
                data-purpose="seaside-bottle-showcase"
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
                        <span className="text-[7px] font-black tracking-tight leading-none text-[#a3e635] drop-shadow-[0_0_4px_rgba(163,230,53,0.85)]">
                            SEASIDE
                        </span>
                        <span className="text-[4px] font-extrabold tracking-wider uppercase leading-none mt-0.5 text-[#bef264]">
                            PURIFIED WATER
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
                        <linearGradient id="appleMetalPalm" x1="9" y1="18" x2="33" y2="41" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id="appleMetalFinger" x1="8" y1="3" x2="34" y2="24" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ecfccb" />
                            <stop offset="35%" stopColor="#a3e635" />
                            <stop offset="78%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#3f6212" />
                        </linearGradient>
                        <linearGradient id="appleMetalCuff" x1="12" y1="39" x2="30" y2="50" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#29410b" />
                        </linearGradient>
                        <linearGradient id="peaceShimmerGrad" x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id="peaceArmorClip">
                            <path d="M12.5 23L8.2 6.2C7.8 4.6 9.1 3.1 10.7 3.3C12.2 3.5 13.4 4.6 13.8 6.1L18.2 22Z" />
                            <path d="M23.5 22L28.5 5.5C29 3.9 30.8 3.1 32.3 3.7C33.8 4.3 34.5 6 33.9 7.6L28.8 23.5Z" />
                            <rect x="9" y="19.5" width="24" height="19.5" rx="9.5" />
                            <rect x="12.5" y="39.5" width="17" height="10.5" rx="4" />
                        </clipPath>
                        <filter id="peaceLimeGlow" x="-40%" y="-40%" width="180%" height="180%">
                            <feGaussianBlur stdDeviation="1.8" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                        <filter id="peaceCyanGlow" x="-40%" y="-40%" width="180%" height="180%">
                            <feGaussianBlur stdDeviation="1.4" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    <path
                        d="M12.5 23L8.2 6.2C7.8 4.6 9.1 3.1 10.7 3.3C12.2 3.5 13.4 4.6 13.8 6.1L18.2 22"
                        fill="url(#appleMetalFinger)"
                        stroke="#365314"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <circle cx="10.8" cy="6.6" r="2" fill="#ecfccb" filter="url(#peaceLimeGlow)" />
                    <rect x="9.5" y="13.5" width="4.4" height="2.2" rx="1.1" transform="rotate(-14 9.5 13.5)" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.7" />

                    <path
                        d="M23.5 22L28.5 5.5C29 3.9 30.8 3.1 32.3 3.7C33.8 4.3 34.5 6 33.9 7.6L28.8 23.5"
                        fill="url(#appleMetalFinger)"
                        stroke="#365314"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <circle cx="31.3" cy="6.2" r="2" fill="#ecfccb" filter="url(#peaceLimeGlow)" />
                    <rect x="27.2" y="13.5" width="4.4" height="2.2" rx="1.1" transform="rotate(17 27.2 13.5)" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.7" />

                    <rect
                        x="9"
                        y="19.5"
                        width="24"
                        height="19.5"
                        rx="9.5"
                        fill="url(#appleMetalPalm)"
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
                        fill="url(#appleMetalCuff)"
                        stroke="#365314"
                        strokeWidth="1.8"
                    />

                    <g clipPath="url(#peaceArmorClip)">
                        <rect
                            x="0"
                            y="-4"
                            width="16"
                            height="64"
                            fill="url(#peaceShimmerGrad)"
                            className="svg-shimmer-band svg-shimmer-peace"
                        />
                    </g>

                    <rect x="12.5" y="24.5" width="8" height="3.4" rx="1.7" fill="#0f172a" stroke="#365314" strokeWidth="0.8" />
                    <rect x="13.5" y="25.3" width="6" height="1.8" rx="0.9" fill="#38bdf8" filter="url(#peaceCyanGlow)" />

                    <rect x="12.5" y="30" width="8" height="3.4" rx="1.7" fill="#0f172a" stroke="#365314" strokeWidth="0.8" />
                    <rect x="13.5" y="30.8" width="6" height="1.8" rx="0.9" fill="#38bdf8" fillOpacity="0.85" filter="url(#peaceCyanGlow)" />

                    <ellipse cx="26.5" cy="28.5" rx="4.6" ry="3.2" fill="#0f172a" />
                    <ellipse cx="26.5" cy="28.5" rx="3.4" ry="2.1" fill="#38bdf8" filter="url(#peaceCyanGlow)" />

                    <rect x="15.5" y="43.2" width="11" height="3" rx="1.5" fill="#0f172a" />
                    <rect x="16.5" y="43.9" width="9" height="1.6" rx="0.8" fill="#38bdf8" filter="url(#peaceCyanGlow)" />
                </svg>
            </div>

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
                        <linearGradient id="leftBootAppleBody" x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id="leftBootAppleStrut" x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#d9f99d" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id="leftBootShimmerGrad" x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id="leftBootArmorClip">
                            <rect x="34" y="0" width="14" height="10" rx="2.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" />
                        </clipPath>
                        <linearGradient id="leftBoosterOuter" x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                            <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="leftBoosterCore" x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    <rect x="34" y="0" width="14" height="10" rx="2.5" fill="url(#leftBootAppleStrut)" stroke="#365314" strokeWidth="1.5" />
                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill="url(#leftBootAppleStrut)" stroke="#365314" strokeWidth="1.3" />
                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill="url(#leftBootAppleStrut)" stroke="#365314" strokeWidth="1.3" />
                    <rect x="17.5" y="9" width="47" height="10" rx="5" fill="url(#leftBootAppleBody)" stroke="#365314" strokeWidth="1.6" />
                    <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                    <g clipPath="url(#leftBootArmorClip)">
                        <rect
                            x="0"
                            y="-4"
                            width="18"
                            height="28"
                            fill="url(#leftBootShimmerGrad)"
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

                    <polygon points="27,21.7 55,21.7 51,48 31,48" fill="url(#leftBoosterOuter)" className="thruster-cone" />
                    <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill="url(#leftBoosterCore)" className="thruster-cone" />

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
                        <linearGradient id="rightBootAppleBody" x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id="rightBootAppleStrut" x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#d9f99d" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id="rightBootShimmerGrad" x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id="rightBootArmorClip">
                            <rect x="34" y="0" width="14" height="10" rx="2.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" />
                        </clipPath>
                        <linearGradient id="rightBoosterOuter" x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                            <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="rightBoosterCore" x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    <rect x="34" y="0" width="14" height="10" rx="2.5" fill="url(#rightBootAppleStrut)" stroke="#365314" strokeWidth="1.5" />
                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill="url(#rightBootAppleStrut)" stroke="#365314" strokeWidth="1.3" />
                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill="url(#rightBootAppleStrut)" stroke="#365314" strokeWidth="1.3" />
                    <rect x="17.5" y="9" width="47" height="10" rx="5" fill="url(#rightBootAppleBody)" stroke="#365314" strokeWidth="1.6" />
                    <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                    <g clipPath="url(#rightBootArmorClip)">
                        <rect
                            x="0"
                            y="-4"
                            width="18"
                            height="28"
                            fill="url(#rightBootShimmerGrad)"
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

                    <polygon points="27,21.7 55,21.7 51,48 31,48" fill="url(#rightBoosterOuter)" className="thruster-cone" />
                    <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill="url(#rightBoosterCore)" className="thruster-cone" />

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
        </>
    );
}