// src/components/register-store/VoltArchitectAvatar.jsx
import React from 'react';
import { Building2 } from 'lucide-react';

export function VoltSpeechBubble({ brandColor, message }) {
    return (
        <section
            aria-label="Robot dialogue"
            className="bubble-float flex flex-col items-center mb-3 z-30"
        >
            <div
                style={{ borderColor: `${brandColor}55` }}
                className="bg-[#0f172a] border shadow-lg shadow-black/45 px-3.5 py-1 rounded-full text-center flex items-center gap-2 max-w-[360px] sm:max-w-[430px]"
            >
                <span
                    className="w-2 h-2 rounded-full animate-pulse shrink-0"
                    style={{
                        backgroundColor: brandColor,
                        boxShadow: `0 0 8px ${brandColor}`,
                    }}
                />
                <p className="text-[11.5px] font-semibold text-slate-100 tracking-tight leading-tight select-none">
                    {message}
                </p>
            </div>
            <div className="relative flex justify-center -mt-[1px]">
                <div className="speech-tail-dark" />
                <div className="speech-tail-dark-inner absolute -top-[1px]" />
            </div>
        </section>
    );
}

export function VoltHeadAndHands({
                                     brandColor,
                                     eyesClosed,
                                     celebrateEyes,
                                     eyeTrack,
                                     svgIds,
                                 }) {
    return (
        <>
            <div className="robot-architect-bob relative flex items-center justify-center z-10 -mb-[20px] select-none pointer-events-none">
                <div className="relative w-[104px] h-[80px] flex items-center justify-center">
                    <div className="apple-metal-crest absolute -top-3 inset-x-4 h-4 rounded-t-xl z-20 flex items-center justify-center px-2">
                        <div className="px-2 py-[1.5px] rounded-full bg-[#070b14] border border-lime-200/70 flex items-center gap-1 shadow-xs">
                            <span
                                className="w-1.5 h-1.5 rounded-full animate-pulse"
                                style={{
                                    backgroundColor: brandColor,
                                    boxShadow: `0 0 6px ${brandColor}`,
                                }}
                            />
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_5px_#38bdf8]" />
                        </div>
                    </div>

                    <div className="apple-metal-bolt apple-shimmer-surface absolute -left-2 top-[29px] w-2.5 h-3.5 rounded-l-md z-0" />
                    <div className="apple-metal-bolt apple-shimmer-surface shimmer-delay-right absolute -right-2 top-[29px] w-2.5 h-3.5 rounded-r-md z-0" />

                    <div className="apple-metal-head apple-shimmer-surface shimmer-delay-head w-full h-full rounded-[20px] p-[5px] flex items-center justify-center relative z-10">
                        <div className="absolute top-[2px] inset-x-3 h-[5px] rounded-full bg-gradient-to-b from-white/75 to-transparent pointer-events-none z-20" />

                        <div className="w-full h-full bg-[#070b14] rounded-[15px] p-1.5 flex flex-col items-center justify-center relative z-20 overflow-hidden border border-[#1a2e05]/80 shadow-inner">
                            <div className="absolute -top-3 -left-3 w-12 h-8 bg-white/5 rotate-[-18deg] rounded-full pointer-events-none" />

                            <div
                                style={
                                    !eyesClosed
                                        ? {
                                            transform: `translate3d(${eyeTrack.x}px, ${eyeTrack.y}px, 0)`,
                                        }
                                        : undefined
                                }
                                className={`flex items-center justify-between w-[52px] mb-1 px-1 relative transition-transform duration-150 ${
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

            <div
                aria-hidden="true"
                className="projector-hand-float absolute -top-[64px] left-4 sm:left-11 z-30 pointer-events-none select-none flex flex-col items-center"
            >
                <div
                    style={{ perspective: '380px' }}
                    className="w-9 h-9 flex items-center justify-center -mb-1.5 z-20"
                >
                    <div
                        style={{
                            borderColor: brandColor,
                            backgroundColor: `${brandColor}28`,
                            boxShadow: `0 0 14px ${brandColor}88, inset 0 0 8px rgba(56, 189, 248, 0.55)`,
                        }}
                        className="holo-store-cube w-6 h-6 rounded-lg border-2 flex items-center justify-center backdrop-blur-xs"
                    >
                        <Building2 className="w-3.5 h-3.5 text-sky-200 drop-shadow-[0_0_4px_#38bdf8]" />
                    </div>
                </div>

                <svg
                    width="54"
                    height="48"
                    viewBox="0 0 54 48"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="overflow-visible"
                >
                    <defs>
                        <linearGradient id={svgIds.projBeam} x1="27" y1="22" x2="27" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor={brandColor} stopOpacity="0.65" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={svgIds.projPalm} x1="10" y1="18" x2="44" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.projCuff} x1="16" y1="34" x2="38" y2="46" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#29410b" />
                        </linearGradient>
                        <linearGradient id={svgIds.projShimmer} x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id={svgIds.projClip}>
                            <rect x="11" y="19" width="32" height="16" rx="8" />
                            <rect x="16.5" y="34" width="21" height="10" rx="4" />
                        </clipPath>
                    </defs>

                    <polygon points="19,21 6,1 48,1 35,21" fill={`url(#${svgIds.projBeam})`} />
                    <rect
                        x="11"
                        y="19"
                        width="32"
                        height="16"
                        rx="8"
                        fill={`url(#${svgIds.projPalm})`}
                        stroke="#365314"
                        strokeWidth="1.8"
                    />
                    <rect
                        x="16.5"
                        y="34"
                        width="21"
                        height="10"
                        rx="4"
                        fill={`url(#${svgIds.projCuff})`}
                        stroke="#365314"
                        strokeWidth="1.8"
                    />

                    <g clipPath={`url(#${svgIds.projClip})`}>
                        <rect
                            x="0"
                            y="14"
                            width="16"
                            height="36"
                            fill={`url(#${svgIds.projShimmer})`}
                            className="svg-shimmer-band svg-shimmer-left-hand"
                        />
                    </g>

                    <ellipse cx="27" cy="21" rx="8.5" ry="2.8" fill="#0f172a" stroke="#bef264" strokeWidth="1" />
                    <ellipse cx="27" cy="21" rx="5.5" ry="1.6" fill="#38bdf8" />
                    <rect x="20" y="37.5" width="14" height="3" rx="1.5" fill="#0f172a" />
                    <rect x="21" y="38.2" width="12" height="1.6" rx="0.8" fill="#38bdf8" />
                </svg>
            </div>

            <div
                aria-hidden="true"
                className="absolute -top-[68px] right-4 sm:right-10 z-30 pointer-events-none select-none flex items-end gap-1.5"
            >
                <div className="mb-4 px-2 py-1 rounded-xl bg-[#0b1220]/95 border border-sky-400/50 shadow-[0_6px_16px_rgba(2,132,199,0.35)] flex flex-col items-center">
                    <span
                        className="text-[7px] font-black uppercase tracking-wider leading-none"
                        style={{ color: brandColor }}
                    >
                        BLUEPRINT
                    </span>
                    <span className="text-[7.5px] font-mono font-bold text-sky-200 leading-tight mt-0.5">
                        {brandColor.toUpperCase()}
                    </span>
                </div>

                <svg
                    width="52"
                    height="68"
                    viewBox="0 0 52 68"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="wrench-ratchet-hand overflow-visible"
                >
                    <defs>
                        <linearGradient id={svgIds.wrenchChrome} x1="16" y1="4" x2="36" y2="48" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f8fafc" />
                            <stop offset="48%" stopColor="#cbd5e1" />
                            <stop offset="100%" stopColor="#475569" />
                        </linearGradient>
                        <linearGradient id={svgIds.wrenchPaw} x1="10" y1="36" x2="40" y2="62" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="25%" stopColor="#bef264" />
                            <stop offset="60%" stopColor="#84cc16" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.wrenchGrip} x1="14" y1="52" x2="36" y2="64" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#29410b" />
                        </linearGradient>
                        <linearGradient id={svgIds.wrenchShimmer} x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id={svgIds.wrenchClip}>
                            <rect x="12" y="38" width="24" height="16" rx="7.5" />
                            <rect x="15" y="53" width="18" height="10" rx="4" />
                        </clipPath>
                    </defs>

                    <g transform="rotate(10 24 34)">
                        <rect
                            x="20.5"
                            y="18"
                            width="7"
                            height="26"
                            rx="3.5"
                            fill={`url(#${svgIds.wrenchChrome})`}
                            stroke="#1e293b"
                            strokeWidth="1.5"
                        />
                        <path
                            d="M14 14 C14 6.5, 34 6.5, 34 14 C34 18.5, 30 21.5, 24 21.5 C18 21.5, 14 18.5, 14 14 Z"
                            fill={`url(#${svgIds.wrenchChrome})`}
                            stroke="#1e293b"
                            strokeWidth="1.6"
                        />
                        <path d="M19.5 6.5 L28.5 6.5 L27 14.5 L21 14.5 Z" fill="#070b14" />
                        <circle cx="24" cy="18" r="2.4" fill={brandColor} />
                    </g>

                    <rect
                        x="12"
                        y="38"
                        width="24"
                        height="16"
                        rx="7.5"
                        fill={`url(#${svgIds.wrenchPaw})`}
                        stroke="#365314"
                        strokeWidth="1.8"
                    />
                    <path
                        d="M16 40.6H32"
                        stroke="#ffffff"
                        strokeOpacity="0.75"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                    <rect
                        x="15"
                        y="53"
                        width="18"
                        height="10"
                        rx="4"
                        fill={`url(#${svgIds.wrenchGrip})`}
                        stroke="#365314"
                        strokeWidth="1.8"
                    />

                    <g clipPath={`url(#${svgIds.wrenchClip})`}>
                        <rect
                            x="0"
                            y="34"
                            width="16"
                            height="32"
                            fill={`url(#${svgIds.wrenchShimmer})`}
                            className="svg-shimmer-band svg-shimmer-right-hand"
                        />
                    </g>

                    <rect x="16" y="43.5" width="16" height="3.2" rx="1.6" fill="#0f172a" />
                    <rect x="17.2" y="44.3" width="13.6" height="1.6" rx="0.8" fill="#38bdf8" />
                    <rect x="18" y="56.5" width="12" height="2.8" rx="1.4" fill="#0f172a" />
                    <rect x="19" y="57.2" width="10" height="1.4" rx="0.7" fill={brandColor} />
                </svg>
            </div>
        </>
    );
}

export function VoltThrusterBoots({ brandColor, svgIds }) {
    return (
        <>
            <div
                aria-hidden="true"
                className="robot-foot-left absolute -bottom-11 left-8 sm:left-14 z-10 pointer-events-none flex flex-col items-center"
            >
                <svg
                    width="82"
                    height="54"
                    viewBox="0 0 82 54"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                >
                    <defs>
                        <linearGradient id={svgIds.leftBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.leftBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#d9f99d" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.leftBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id={svgIds.leftBootClip}>
                            <rect x="34" y="0" width="14" height="10" rx="2.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" />
                        </clipPath>
                        <linearGradient id={svgIds.leftBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                            <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={svgIds.leftBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${svgIds.leftBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${svgIds.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${svgIds.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                    <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${svgIds.leftBootBody})`} stroke="#365314" strokeWidth="1.6" />
                    <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                    <g clipPath={`url(#${svgIds.leftBootClip})`}>
                        <rect
                            x="0"
                            y="-4"
                            width="18"
                            height="28"
                            fill={`url(#${svgIds.leftBootShimmer})`}
                            className="svg-shimmer-band svg-shimmer-boot-left"
                        />
                    </g>

                    <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                    <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                    <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                    <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                    <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                    <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill={brandColor} />
                    <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                    <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                    <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${svgIds.leftBoosterOuter})`} className="thruster-cone" />
                    <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${svgIds.leftBoosterCore})`} className="thruster-cone" />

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

            <div
                aria-hidden="true"
                className="robot-foot-right absolute -bottom-11 right-8 sm:right-14 z-10 pointer-events-none flex flex-col items-center"
            >
                <svg
                    width="82"
                    height="54"
                    viewBox="0 0 82 54"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                >
                    <defs>
                        <linearGradient id={svgIds.rightBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#f7fee7" />
                            <stop offset="22%" stopColor="#bef264" />
                            <stop offset="55%" stopColor="#84cc16" />
                            <stop offset="85%" stopColor="#4d7c0f" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.rightBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#d9f99d" />
                            <stop offset="50%" stopColor="#65a30d" />
                            <stop offset="100%" stopColor="#365314" />
                        </linearGradient>
                        <linearGradient id={svgIds.rightBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </linearGradient>
                        <clipPath id={svgIds.rightBootClip}>
                            <rect x="34" y="0" width="14" height="10" rx="2.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" />
                        </clipPath>
                        <linearGradient id={svgIds.rightBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                            <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={svgIds.rightBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${svgIds.rightBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${svgIds.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${svgIds.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                    <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${svgIds.rightBootBody})`} stroke="#365314" strokeWidth="1.6" />
                    <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                    <g clipPath={`url(#${svgIds.rightBootClip})`}>
                        <rect
                            x="0"
                            y="-4"
                            width="18"
                            height="28"
                            fill={`url(#${svgIds.rightBootShimmer})`}
                            className="svg-shimmer-band svg-shimmer-boot-right"
                        />
                    </g>

                    <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                    <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                    <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                    <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                    <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                    <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill={brandColor} />
                    <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                    <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                    <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${svgIds.rightBoosterOuter})`} className="thruster-cone" />
                    <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${svgIds.rightBoosterCore})`} className="thruster-cone" />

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