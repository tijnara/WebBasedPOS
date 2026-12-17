// src/components/landing/RefillSimJugBay.jsx
import React from 'react';

export default function RefillSimJugBay({
                                            activeStep,
                                            setActiveStep,
                                            jugFill,
                                            jugPhase,
                                            isWaterStreaming,
                                            isCapVisible,
                                            handleCapAndSeal,
                                            jugCx,
                                            jugLeftX,
                                            jugRightX,
                                            jugWidth,
                                            jugBottomY,
                                            jugBodyTopY,
                                            jugWaterHeight,
                                            jugWaterTopY,
                                            specAlpha
                                        }) {
    const jugSlideClass =
        jugPhase === 'slide_out'
            ? 'jug-slide-out'
            : jugPhase === 'slide_in'
                ? 'jug-slide-in'
                : '';

    return (
        <g
            onClick={(e) => {
                if (jugPhase === 'awaiting_cap') {
                    handleCapAndSeal(e);
                } else {
                    setActiveStep(8);
                }
            }}
            className="cursor-pointer"
        >
            {/* 3D Perspective Stainless Dispensing Drip-Tray Pedestal */}
            <polygon
                points={`${jugLeftX - 10},388 ${jugRightX + 10},388 ${jugRightX + 18},398 ${jugLeftX - 18},398`}
                fill="url(#stainless3D)"
                stroke="#94a3b8"
                strokeWidth="1"
            />
            {[-34, -18, -2, 14, 30].map((offset) => (
                <line
                    key={offset}
                    x1={jugCx + offset}
                    y1="391"
                    x2={jugCx + offset * 1.08}
                    y2="396"
                    stroke="#0f172a"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            ))}
            <rect
                x={jugLeftX - 18}
                y="398"
                width={jugWidth + 36}
                height="9"
                rx="2"
                fill="#334155"
                stroke="#64748b"
                strokeWidth="1"
            />

            {/* Sanitary Solenoid Dispensing Valve & Nozzle */}
            <rect
                x={jugCx - 7}
                y="160"
                width="14"
                height="10"
                rx="2.5"
                fill="url(#stainless3D)"
                stroke="#475569"
            />
            <circle cx={jugCx} cy="165" r="2.2" fill={isWaterStreaming ? '#22c55e' : '#f59e0b'} />
            <path
                d={`M ${jugCx - 4} 170 L ${jugCx + 4} 170 L ${jugCx + 2.5} 180 L ${jugCx - 2.5} 180 Z`}
                fill="#e2e8f0"
                stroke="#64748b"
            />

            {/* Falling Purified Water Stream */}
            {isWaterStreaming && (
                <rect
                    x={jugCx - 2.4}
                    y="180"
                    width="4.8"
                    height={Math.max(0, jugWaterTopY - 180)}
                    rx="2"
                    fill="#e0f2fe"
                    fillOpacity="0.95"
                />
            )}

            {/* Animated Apple-Green 5-Gallon Container */}
            <g className={jugSlideClass}>
                <ellipse
                    cx={jugCx}
                    cy={jugBottomY - 8}
                    rx="42"
                    ry="7.5"
                    fill="#052e16"
                    fillOpacity="0.6"
                    stroke="#22c55e"
                    strokeOpacity="0.35"
                />

                <path
                    d={`M ${jugLeftX} ${jugBodyTopY} L ${jugRightX} ${jugBodyTopY} L ${jugRightX} ${jugBottomY - 12} C ${jugRightX} ${jugBottomY - 3}, ${jugRightX - 14} ${jugBottomY}, ${jugCx} ${jugBottomY} C ${jugLeftX + 14} ${jugBottomY}, ${jugLeftX} ${jugBottomY - 3}, ${jugLeftX} ${jugBottomY - 12} Z`}
                    fill="url(#applePetBody)"
                    stroke={activeStep === 8 ? '#a3e635' : '#4ade80'}
                    strokeWidth={activeStep === 8 ? '2.4' : '1.3'}
                />

                <g clipPath="url(#appleJugInteriorClip)">
                    <rect
                        x={jugLeftX}
                        y={jugWaterTopY}
                        width={jugWidth}
                        height={jugWaterHeight + 10}
                        fill="url(#pureWater3D)"
                        fillOpacity="0.76"
                    />
                    <ellipse
                        cx={jugCx}
                        cy={jugWaterTopY}
                        rx={jugWidth / 2 - 1}
                        ry="7.5"
                        fill="url(#meniscusTop)"
                        stroke="#e0f2fe"
                        strokeWidth="0.9"
                    />
                    {isWaterStreaming && (
                        <ellipse
                            cx={jugCx}
                            cy={jugWaterTopY}
                            rx="15"
                            ry="3.2"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="1.3"
                            className="splash-ripple"
                        />
                    )}
                    {isWaterStreaming && jugFill > 12 && (
                        <g>
                            <circle cx={jugCx - 22} cy={jugBottomY - 14} r="2.2" fill="#ffffff" className="bubble-dot" />
                            <circle
                                cx={jugCx + 3}
                                cy={jugBottomY - 8}
                                r="2.5"
                                fill="#e0f2fe"
                                className="bubble-dot"
                                style={{ animationDelay: '0.7s' }}
                            />
                            <circle
                                cx={jugCx + 24}
                                cy={jugBottomY - 16}
                                r="2"
                                fill="#ffffff"
                                className="bubble-dot"
                                style={{ animationDelay: '1.3s' }}
                            />
                        </g>
                    )}
                </g>

                <path
                    d={`M ${jugCx - 12} 227 C ${jugCx - 18} 238, ${jugLeftX + 10} 242, ${jugLeftX} 253 A 50 8 0 0 0 ${jugRightX} 253 C ${jugRightX - 10} 242, ${jugCx + 18} 238, ${jugCx + 12} 227 Z`}
                    fill="url(#applePetBody)"
                    stroke="#4ade80"
                    strokeWidth="1.2"
                />
                <ellipse
                    cx={jugCx}
                    cy="241"
                    rx="34"
                    ry="5"
                    fill="none"
                    stroke="#bbf7d0"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                />

                <path
                    d={`M ${jugCx - 11.5} 196 L ${jugCx + 11.5} 196 L ${jugCx + 12} 227 C ${jugCx + 12} 230, ${jugCx - 12} 230, ${jugCx - 12} 227 Z`}
                    fill="url(#applePetBody)"
                    stroke="#4ade80"
                    strokeWidth="1.2"
                />
                <path
                    d={`M ${jugCx - 13} 205 A 13 3.2 0 0 0 ${jugCx + 13} 205`}
                    fill="none"
                    stroke="#bbf7d0"
                    strokeWidth="2"
                />
                <ellipse
                    cx={jugCx}
                    cy="196"
                    rx="12.5"
                    ry="3.4"
                    fill="url(#applePetRib)"
                    stroke="#bbf7d0"
                    strokeWidth="1"
                />
                <ellipse cx={jugCx} cy="196" rx="8.5" ry="2" fill="#052e16" fillOpacity="0.75" />

                <path
                    d={`M ${jugLeftX - 6} 251 A 54 8.5 0 0 0 ${jugRightX + 6} 251 L ${jugRightX + 6} 263 A 54 8.5 0 0 1 ${jugLeftX - 6} 263 Z`}
                    fill="url(#applePetRib)"
                    stroke={activeStep === 8 ? '#a3e635' : '#4ade80'}
                    strokeWidth="1.2"
                />
                <path
                    d={`M ${jugLeftX - 4} 253 A 52 8 0 0 0 ${jugRightX + 4} 253`}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.35"
                    strokeWidth="1.3"
                />

                <path
                    d={`M ${jugLeftX - 5} 315 A 53 8.5 0 0 0 ${jugRightX + 5} 315 L ${jugRightX + 5} 327 A 53 8.5 0 0 1 ${jugLeftX - 5} 327 Z`}
                    fill="url(#applePetRib)"
                    stroke="#4ade80"
                    strokeWidth="1.1"
                />
                <path
                    d={`M ${jugLeftX - 3} 317 A 51 8 0 0 0 ${jugRightX + 3} 317`}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.3"
                    strokeWidth="1.2"
                />

                <path
                    d={`M ${jugLeftX - 4} 374 A 52 9 0 0 0 ${jugRightX + 4} 374 L ${jugRightX + 2} 385 C ${jugRightX - 4} 393, ${jugLeftX + 4} 393, ${jugLeftX - 2} 385 Z`}
                    fill="url(#applePetRib)"
                    stroke="#4ade80"
                    strokeWidth="1.1"
                />

                <path
                    d={`M ${jugCx - 6} 199 L ${jugCx - 6} 225 C ${jugCx - 12} 235, ${jugLeftX + 15} 241, ${jugLeftX + 12} 251`}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity={specAlpha(0.38)}
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                <path
                    d={`M ${jugLeftX + 12} 268 L ${jugLeftX + 12} 312 M ${jugLeftX + 12} 331 L ${jugLeftX + 12} 373`}
                    stroke="#ffffff"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeOpacity={specAlpha(0.28)}
                    pointerEvents="none"
                />
                <path
                    d={`M ${jugRightX - 8} 269 L ${jugRightX - 8} 372`}
                    stroke="#bbf7d0"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeOpacity={specAlpha(0.22)}
                    pointerEvents="none"
                />

                {isCapVisible && (
                    <g>
                        <path
                            d={`M ${jugCx - 13.5} 199 L ${jugCx + 13.5} 199 L ${jugCx + 13} 210 C ${jugCx + 13} 213, ${jugCx - 13} 213, ${jugCx - 13} 210 Z`}
                            fill="url(#heatSealFilm)"
                            stroke="#ecfccb"
                            strokeWidth="0.9"
                            className="seal-flash-anim"
                        />
                        <g className="cap-drop-anim">
                            <path
                                d={`M ${jugCx - 14.5} 190 L ${jugCx + 14.5} 190 L ${jugCx + 14.5} 201 C ${jugCx + 14.5} 204.5, ${jugCx - 14.5} 204.5, ${jugCx - 14.5} 201 Z`}
                                fill="url(#sanitaryCap3D)"
                                stroke="#bae6fd"
                                strokeWidth="1"
                            />
                            {[-9, -4.5, 0, 4.5, 9].map((rxOff) => (
                                <line
                                    key={rxOff}
                                    x1={jugCx + rxOff}
                                    y1="192"
                                    x2={jugCx + rxOff}
                                    y2="201"
                                    stroke="#0c4a6e"
                                    strokeOpacity="0.55"
                                    strokeWidth="1"
                                />
                            ))}
                            <ellipse
                                cx={jugCx}
                                cy="190"
                                rx="14.5"
                                ry="3.6"
                                fill="#38bdf8"
                                stroke="#e0f2fe"
                                strokeWidth="0.9"
                            />
                            <ellipse cx={jugCx} cy="190" rx="6" ry="1.6" fill="#ecfccb" />
                        </g>
                    </g>
                )}

                <rect
                    x={jugCx - 28}
                    y="282"
                    width="56"
                    height="21"
                    rx="6"
                    fill={isCapVisible ? 'rgba(6, 78, 59, 0.9)' : 'rgba(2, 6, 23, 0.78)'}
                    stroke={isCapVisible ? '#a3e635' : 'rgba(134, 239, 172, 0.45)'}
                    strokeWidth="1.1"
                />
                <text
                    x={jugCx}
                    y="296"
                    textAnchor="middle"
                    fill={isCapVisible ? '#ecfccb' : '#ffffff'}
                    fontSize={isCapVisible ? '8.2' : '9.5'}
                    fontWeight="900"
                    fontFamily="monospace"
                >
                    {isCapVisible ? 'SEALED ✓' : `${Math.round(jugFill)}%`}
                </text>
            </g>

            {jugPhase === 'awaiting_cap' && (
                <g onClick={handleCapAndSeal} className="cursor-pointer cap-prompt-bob">
                    <rect
                        x={jugCx - 46}
                        y="214"
                        width="92"
                        height="22"
                        rx="11"
                        fill="#10b981"
                        stroke="#ecfccb"
                        strokeWidth="1.5"
                    />
                    <text
                        x={jugCx}
                        y="228"
                        textAnchor="middle"
                        fill="#022c22"
                        fontSize="8.2"
                        fontWeight="900"
                        letterSpacing="0.4"
                    >
                        TAP TO CAP &amp; SEAL
                    </text>
                </g>
            )}

            <text x={jugCx} y="424" textAnchor="middle" fill="#86efac" fontSize="8.5" fontWeight="800">
                Apple Green 5-Gal Jug
            </text>
        </g>
    );
}