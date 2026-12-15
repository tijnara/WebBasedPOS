// src/components/landing/RefillBay2DFallback.jsx
import React from 'react';

export default function RefillBay2DFallback({
                                                jugType,
                                                phase,
                                                sanitizePct,
                                                liters,
                                                darkMode,
                                                stationName
                                            }) {
    const fillRatio = Math.min(1, Math.max(0, liters / 20));
    const isOverflow = liters > 20.08;
    const waterHeight = Math.round(fillRatio * 88);
    const waterY = 148 - waterHeight;

    return (
        <div className="w-full h-full flex items-center justify-center relative select-none">
            <svg className="w-44 h-44 sm:w-48 sm:h-48 drop-shadow-md" viewBox="0 0 180 180" fill="none">
                <rect x="82" y="6" width="16" height="18" rx="3" fill="#64748b" />
                <rect x="76" y="22" width="28" height="7" rx="3" fill="#94a3b8" />
                <rect x="86" y="29" width="8" height="10" rx="2" fill="#cbd5e1" />

                {phase === 'sanitize' && sanitizePct > 0 && sanitizePct < 100 && (
                    <polygon
                        points="86,39 94,39 124,148 56,148"
                        fill="#38bdf8"
                        fillOpacity="0.22"
                    />
                )}

                {phase === 'fill' && liters > 0 && !isOverflow && (
                    <rect
                        x="87"
                        y="39"
                        width="6"
                        height={Math.max(12, waterY - 37)}
                        fill="#38bdf8"
                        fillOpacity="0.85"
                    />
                )}

                {jugType === 'round' ? (
                    <>
                        <path
                            d="M78 44H102C102 52 124 57 124 70V142C124 150 118 156 110 156H70C62 156 56 150 56 142V70C56 57 78 52 78 44Z"
                            fill={darkMode ? 'rgba(56,189,248,0.18)' : 'rgba(186,230,253,0.45)'}
                            stroke="#0284c7"
                            strokeWidth="2.5"
                        />
                        {fillRatio > 0.01 && (
                            <rect
                                x="58"
                                y={waterY}
                                width="64"
                                height={waterHeight + 6}
                                rx="6"
                                fill={isOverflow ? '#ef4444' : '#38bdf8'}
                                fillOpacity="0.8"
                            />
                        )}
                        <line
                            x1="52"
                            y1="62"
                            x2="128"
                            y2="62"
                            stroke={isOverflow ? '#ef4444' : '#8DB600'}
                            strokeWidth="2"
                            strokeDasharray="4 3"
                        />
                        {(phase === 'cap' || phase === 'result') && (
                            <rect
                                x="76"
                                y={phase === 'result' ? '36' : '28'}
                                width="28"
                                height="9"
                                rx="3"
                                fill="#f8fafc"
                                stroke="#94a3b8"
                            />
                        )}
                    </>
                ) : (
                    <>
                        <rect x="60" y="46" width="60" height="110" rx="12" fill="#8DB600" />
                        <rect x="66" y="64" width="8" height="84" rx="4" fill="#0f172a" fillOpacity="0.45" />
                        {fillRatio > 0.01 && (
                            <rect
                                x="67"
                                y={Math.max(66, 146 - Math.round(fillRatio * 80))}
                                width="6"
                                height={Math.min(80, Math.round(fillRatio * 80))}
                                rx="3"
                                fill={isOverflow ? '#ef4444' : '#38bdf8'}
                            />
                        )}
                        <rect x="78" y="68" width="34" height="44" rx="5" fill="#ffffff" />
                        <text x="95" y="92" textAnchor="middle" fill="#0369a1" fontSize="7.5" fontWeight="900">
                            {stationName.slice(0, 8).toUpperCase()}
                        </text>
                        <line
                            x1="54"
                            y1="66"
                            x2="126"
                            y2="66"
                            stroke={isOverflow ? '#ef4444' : '#a3e635'}
                            strokeWidth="2"
                            strokeDasharray="4 3"
                        />
                        {(phase === 'cap' || phase === 'result') && (
                            <rect
                                x="78"
                                y={phase === 'result' ? '38' : '30'}
                                width="24"
                                height="9"
                                rx="3"
                                fill="#0265d2"
                            />
                        )}
                    </>
                )}

                <rect x="34" y="157" width="112" height="10" rx="4" fill="#64748b" />
            </svg>
        </div>
    );
}