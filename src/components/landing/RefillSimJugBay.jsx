// src/components/landing/RefillSimJugBay.jsx
import React from 'react';

const BUBBLE_COLUMNS = [
    { dx: -24, r: 2.3, delay: '0s' },
    { dx: -9, r: 1.8, delay: '0.45s' },
    { dx: 3, r: 2.6, delay: '0.85s' },
    { dx: 15, r: 1.9, delay: '1.25s' },
    { dx: 26, r: 2.1, delay: '0.28s' }
];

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

    const streamHeight = Math.max(0, jugWaterTopY - 180);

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

            {/* Sanitary Solenoid Dispensing Valve & SS316 Nozzle */}
            <rect
                x={jugCx - 8}
                y="159"
                width="16"
                height="11"
                rx="2.8"
                fill="url(#stainless3D)"
                stroke="#475569"
            />
            <circle cx={jugCx} cy="164.5" r="2.3" fill={isWaterStreaming ? '#22c55e' : '#f59e0b'} />
            <path
                d={`M ${jugCx - 4.2} 170 L ${jugCx + 4.2} 170 L ${jugCx + 2.6} 180 L ${jugCx - 2.6} 180 Z`}
                fill="#e2e8f0"
                stroke="#64748b"
            />

            {/* Tapered Helical Purified Water Stream */}
            {isWaterStreaming && streamHeight > 0 && (
                <g pointerEvents="none">
                    <rect
                        x={jugCx - 3.4}
                        y="180"
                        width="6.8"
                        height={streamHeight}
                        rx="3"
                        fill="#38bdf8"
                        fillOpacity="0.28"
                    />
                    <path
                        d={`M ${jugCx - 2.4} 180 L ${jugCx + 2.4} 180 L ${jugCx + 1.6} ${jugWaterTopY} L ${jugCx - 1.6} ${jugWaterTopY} Z`}
                        fill="url(#waterStreamGrad)"
                    />
                    <line
                        x1={jugCx}
                        y1="180"
                        x2={jugCx}
                        y2={jugWaterTopY}
                        stroke="#ffffff"
                        strokeWidth="1.9"
                        className="stream-helical"
                    />
                </g>
            )}

            {!isWaterStreaming && jugPhase === 'awaiting_cap' && (
                <circle
                    cx={jugCx}
                    cy="183"
                    r="1.9"
                    fill="#bae6fd"
                    className="nozzle-drip"
                    pointerEvents="none"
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
                    strokeWidth={activeStep === 8 ? '2.6' : '1.3'}
                />

                <g clipPath="url(#appleJugInteriorClip)">
                    <rect
                        x={jugLeftX}
                        y={jugWaterTopY}
                        width={jugWidth}
                        height={jugWaterHeight + 12}
                        fill="url(#pureWater3D)"
                        fillOpacity="0.8"
                    />

                    <g className={isWaterStreaming ? 'surface-slosh' : ''}>
                        <ellipse
                            cx={jugCx}
                            cy={jugWaterTopY}
                            rx={jugWidth / 2 - 1}
                            ry="7.2"
                            fill="url(#meniscusTop)"
                            stroke="#e0f2fe"
                            strokeWidth="0.95"
                        />
                    </g>

                    {isWaterStreaming && (
                        <g pointerEvents="none">
                            <ellipse
                                cx={jugCx}
                                cy={jugWaterTopY}
                                rx="14"
                                ry="3.2"
                                fill="none"
                                stroke="#ffffff"
                                strokeWidth="1.4"
                                className="splash-ripple"
                            />
                            <ellipse
                                cx={jugCx}
                                cy={jugWaterTopY}
                                rx="24"
                                ry="4.6"
                                fill="none"
                                stroke="#bae6fd"
                                strokeWidth="1"
                                className="splash-ripple"
                                style={{ animationDelay: '0.45s' }}
                            />
                            <circle
                                cx={jugCx - 8}
                                cy={jugWaterTopY - 2}
                                r="1.6"
                                fill="#ffffff"
                                className="splash-droplet"
                            />
                            <circle
                                cx={jugCx + 9}
                                cy={jugWaterTopY - 2.5}
                                r="1.5"
                                fill="#e0f2fe"
                                className="splash-droplet"
                                style={{ animationDelay: '0.24s' }}
                            />
                        </g>
                    )}

                    {isWaterStreaming && jugFill > 10 && (
                        <g pointerEvents="none">
                            {BUBBLE_COLUMNS.map((b, idx) => (
                                <circle
                                    key={idx}
                                    cx={jugCx + b.dx}
                                    cy={jugBottomY - 12}
                                    r={b.r}
                                    fill={idx % 2 === 0 ? '#ffffff' : '#e0f2fe'}
                                    className="bubble-dot"
                                    style={{ animationDelay: b.delay }}
                                />
                            ))}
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
                    d={`M ${jugLeftX - 5} 315 A 53 8.5 0 0 0 ${jugRightX + 5} 315 L ${jugRightX + 5} 327 A 53 8.5 0 0 1 ${jugLeftX - 5} 327 Z`}
                    fill="url(#applePetRib)"
                    stroke="#4ade80"
                    strokeWidth="1.1"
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

                {isCapVisible && (
                    <g>
                        {jugPhase === 'sealing' && (
                            <ellipse
                                cx={jugCx}
                                cy="198"
                                rx="20"
                                ry="5.5"
                                fill="none"
                                stroke="#fb923c"
                                strokeWidth="2.2"
                                className="splash-ripple"
                            />
                        )}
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

                {/* Readable Fill % / Liters Badge */}
                <rect
                    x={jugCx - 42}
                    y="278"
                    width="84"
                    height="26"
                    rx="7"
                    fill={isCapVisible ? 'rgba(6, 78, 59, 0.94)' : 'rgba(2, 6, 23, 0.9)'}
                    stroke={isCapVisible ? '#a3e635' : 'rgba(134, 239, 172, 0.6)'}
                    strokeWidth="1.3"
                />
                <text
                    x={jugCx}
                    y="295"
                    textAnchor="middle"
                    fill={isCapVisible ? '#ecfccb' : '#ffffff'}
                    fontSize="11"
                    fontWeight="900"
                    fontFamily="monospace"
                >
                    {isCapVisible
                        ? 'SEALED ✓'
                        : `${Math.round(jugFill)}% (${((18.9 * jugFill) / 100).toFixed(1)}L)`}
                </text>
            </g>

            {jugPhase === 'awaiting_cap' && (
                <g onClick={handleCapAndSeal} className="cursor-pointer cap-prompt-bob">
                    <rect
                        x={jugCx - 58}
                        y="212"
                        width="116"
                        height="25"
                        rx="12.5"
                        fill="#10b981"
                        stroke="#ecfccb"
                        strokeWidth="1.6"
                    />
                    <text
                        x={jugCx}
                        y="228.5"
                        textAnchor="middle"
                        fill="#022c22"
                        fontSize="10.5"
                        fontWeight="900"
                        letterSpacing="0.4"
                    >
                        TAP TO CAP &amp; SEAL
                    </text>
                </g>
            )}

            <rect
                x={jugCx - 64}
                y="413"
                width="128"
                height="22"
                rx="6"
                fill="rgba(2, 6, 23, 0.92)"
                stroke="rgba(74, 222, 128, 0.55)"
                strokeWidth="1.1"
                pointerEvents="none"
            />
            <text
                x={jugCx}
                y="428"
                textAnchor="middle"
                fill="#bbf7d0"
                fontSize="11.5"
                fontWeight="900"
                pointerEvents="none"
            >
                5-Gal Purified Jug
            </text>
        </g>
    );
}