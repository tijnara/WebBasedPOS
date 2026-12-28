// src/components/landing/refillSimStations.jsx
import React from 'react';
import { FlowChevron3D } from './refillSim3DPrimitives';

const FRP_TANKS = [
    {
        cx: 346,
        label: 'Sand',
        mediaTop: '#fbbf24',
        mediaBody: '#d97706',
        grainColor: '#fef08a'
    },
    {
        cx: 400,
        label: 'Carbon',
        mediaTop: '#475569',
        mediaBody: '#0f172a',
        grainColor: '#94a3b8'
    },
    {
        cx: 454,
        label: 'Softener',
        mediaTop: '#fde047',
        mediaBody: '#ca8a04',
        grainColor: '#fef9c3'
    }
];

const PRE_RO_FILTERS = [
    { x: 320, tag: '10µm', core: '#f8fafc', groove: '#cbd5e1' },
    { x: 360, tag: '5µm', core: '#e2e8f0', groove: '#94a3b8' },
    { x: 400, tag: 'CB#1', core: '#1e293b', groove: '#475569' },
    { x: 440, tag: '1µm', core: '#f1f5f9', groove: '#cbd5e1' }
];

const POST_RO_FILTERS = [
    { x: 876, tag: 'CB#2', core: '#1e293b', groove: '#475569' },
    { x: 918, tag: '1µm', core: '#f8fafc', groove: '#cbd5e1' }
];

const GRAIN_OFFSETS = [
    { dx: -6, dy: 14, delay: '0s' },
    { dx: 0, dy: 26, delay: '0.22s' },
    { dx: 6, dy: 18, delay: '0.45s' },
    { dx: -4, dy: 38, delay: '0.62s' },
    { dx: 5, dy: 44, delay: '0.15s' }
];

function DiagramPillLabel({ x, y, width, height = 21, text, textColor = '#f8fafc', borderColor = 'rgba(148,163,184,0.45)', fontSize = 11.5 }) {
    return (
        <g pointerEvents="none">
            <rect
                x={x - width / 2}
                y={y - height / 2}
                width={width}
                height={height}
                rx="6"
                fill="rgba(2, 6, 23, 0.92)"
                stroke={borderColor}
                strokeWidth="1.1"
            />
            <text
                x={x}
                y={y + fontSize * 0.35}
                textAnchor="middle"
                fill={textColor}
                fontSize={fontSize}
                fontWeight="900"
            >
                {text}
            </text>
        </g>
    );
}

export default function RefillSimStations({
                                              activeStep,
                                              setActiveStep,
                                              isPlaying,
                                              isBackwashing,
                                              dirtLevel,
                                              lighting,
                                              specAlpha,
                                              inletPsi = 42,
                                              roPsi = 158,
                                              rawTankLevel = 78,
                                              productTankLevel = 84
                                          }) {
    const rawPipe = '#f59e0b';
    const filteredPipe = '#10b981';
    const drainPipe = '#ef4444';

    const rawWaterTopY = 315 - (rawTankLevel / 100) * 130;
    const prodWaterTopY = 315 - (productTankLevel / 100) * 132;

    const inletAngle = ((-125 + ((inletPsi - 30) / 30) * 210) * Math.PI) / 180;
    const roAngle = ((-125 + (roPsi / 220) * 240) * Math.PI) / 180;

    return (
        <g>
            {/* ==================== STEP 1: DEEPWELL & 3D PRESSURIZED BLADDER TANK ==================== */}
            <g onClick={() => setActiveStep(1)} className="cursor-pointer">
                <rect
                    x="26"
                    y="352"
                    width="100"
                    height="100"
                    rx="8"
                    fill="url(#earthStrata)"
                    stroke="#334155"
                    strokeWidth="1.5"
                />
                <g className={isPlaying ? 'surface-slosh' : ''}>
                    <path
                        d="M 28 396 Q 52 390, 76 396 T 124 396 L 124 450 L 28 450 Z"
                        fill="url(#pureWater3D)"
                        fillOpacity="0.68"
                    />
                    <ellipse cx="76" cy="396" rx="45" ry="3.8" fill="#7dd3fc" fillOpacity="0.48" />
                </g>

                {isPlaying && (
                    <g pointerEvents="none">
                        <circle cx="60" cy="424" r="1.8" fill="#bae6fd" className="bubble-dot" />
                        <circle
                            cx="91"
                            cy="430"
                            r="2"
                            fill="#e0f2fe"
                            className="bubble-dot"
                            style={{ animationDelay: '0.7s' }}
                        />
                    </g>
                )}

                <rect
                    x="67"
                    y="346"
                    width="18"
                    height="80"
                    rx="3"
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth="1.2"
                />
                <g className={isPlaying ? 'pump-vibrating' : ''}>
                    <rect x="70" y="390" width="12" height="28" rx="4" fill="url(#stainless3D)" />
                    <line x1="72" y1="400" x2="80" y2="400" stroke="#0f172a" strokeWidth="1.2" />
                    <line x1="72" y1="405" x2="80" y2="405" stroke="#0f172a" strokeWidth="1.2" />
                </g>
                <rect
                    x="54"
                    y="344"
                    width="44"
                    height="8"
                    rx="3"
                    fill="url(#stainless3D)"
                    stroke="#1e293b"
                />

                <DiagramPillLabel
                    x={76}
                    y={440}
                    width={102}
                    height={21}
                    text="Deepwell Pump"
                    textColor="#fde68a"
                    borderColor="rgba(251,191,36,0.5)"
                    fontSize={11}
                />

                <path
                    d="M 56 276 L 96 276 L 99 292 C 99 296, 53 296, 53 292 Z"
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1"
                />

                <path
                    d="M 46 190 C 46 168, 106 168, 106 190 L 106 266 C 106 285, 46 285, 46 266 Z"
                    fill="url(#bladderBlue3D)"
                    stroke={activeStep === 1 ? '#a3e635' : '#60a5fa'}
                    strokeWidth={activeStep === 1 ? '2.6' : '1.3'}
                />
                <rect
                    x="102"
                    y="179"
                    width="8"
                    height="10"
                    rx="2"
                    fill="#d97706"
                    stroke="#78350f"
                    strokeWidth="0.9"
                />

                <path d="M 46 232 A 30 7 0 0 0 106 232" fill="none" stroke="#1e3a8a" strokeWidth="2.2" />
                <rect
                    x="54"
                    y="182"
                    width="7"
                    height="88"
                    rx="3.5"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.28)}
                />

                <rect
                    x="44"
                    y="198"
                    width="64"
                    height="31"
                    rx="6"
                    fill="rgba(2, 6, 23, 0.9)"
                    stroke="rgba(147, 197, 253, 0.55)"
                    strokeWidth="1.1"
                />
                <text x="76" y="211" textAnchor="middle" fill="#ffffff" fontSize="9.6" fontWeight="900">
                    BLADDER
                </text>
                <text
                    x="76"
                    y="223.5"
                    textAnchor="middle"
                    fill="#93c5fd"
                    fontSize="10"
                    fontWeight="900"
                    fontFamily="monospace"
                >
                    {Math.round(inletPsi)} PSI
                </text>

                <rect x="73" y="156" width="6" height="14" rx="1" fill="#d97706" />
                <circle cx="76" cy="145" r="11.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                <circle cx="76" cy="145" r="8.8" fill="#f8fafc" />
                <line
                    x1="76"
                    y1="145"
                    x2={(76 + Math.cos(inletAngle) * 6.8).toFixed(2)}
                    y2={(145 + Math.sin(inletAngle) * 6.8).toFixed(2)}
                    stroke="#ef4444"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                />
                <circle cx="76" cy="145" r="1.8" fill="#0f172a" />
            </g>

            {/* ==================== STEP 2: 3D STAINLESS RAW WATER STORAGE TANK ==================== */}
            <g onClick={() => setActiveStep(2)} className="cursor-pointer">
                <path
                    d="M 156 342 L 150 373 M 186 346 L 186 376 M 216 342 L 222 373"
                    stroke="#64748b"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                <ellipse cx="150" cy="374" rx="6" ry="2.2" fill="#334155" />
                <ellipse cx="186" cy="377" rx="6" ry="2.2" fill="#334155" />
                <ellipse cx="222" cy="374" rx="6" ry="2.2" fill="#334155" />

                <path
                    d="M 144 148 C 144 132, 228 132, 228 148 L 228 338 C 228 352, 144 352, 144 338 Z"
                    fill="url(#stainless3D)"
                    stroke={activeStep === 2 ? '#a3e635' : '#94a3b8'}
                    strokeWidth={activeStep === 2 ? '2.6' : '1.3'}
                />
                <ellipse
                    cx="186"
                    cy="146"
                    rx="41"
                    ry="9"
                    fill="url(#stainlessDomeTop)"
                    stroke="#cbd5e1"
                    strokeWidth="0.8"
                />
                <ellipse
                    cx="188"
                    cy="136"
                    rx="13"
                    ry="4.2"
                    fill="#475569"
                    stroke="#cbd5e1"
                    strokeWidth="1"
                />

                <rect
                    x="158"
                    y="170"
                    width="56"
                    height="156"
                    rx="12"
                    fill="#091524"
                    stroke="#475569"
                    strokeWidth="1.5"
                />
                {isPlaying && (
                    <line
                        x1="172"
                        y1="172"
                        x2="172"
                        y2={rawWaterTopY}
                        stroke="#fde68a"
                        strokeOpacity="0.65"
                        strokeWidth="2.2"
                        className="stream-helical"
                    />
                )}
                <path
                    d={`M 159 ${rawWaterTopY} L 213 ${rawWaterTopY} L 213 316 C 213 322, 204 325, 186 325 C 168 325, 159 322, 159 316 Z`}
                    fill="url(#rawAmberWater)"
                />
                <ellipse
                    cx="186"
                    cy={rawWaterTopY}
                    rx="27"
                    ry="5.2"
                    fill="#fcd34d"
                    fillOpacity="0.9"
                    stroke="#fef3c7"
                    strokeWidth="0.8"
                />
                <rect
                    x="163"
                    y="176"
                    width="6"
                    height="142"
                    rx="3"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.24)}
                />

                <rect
                    x="231"
                    y="164"
                    width="5"
                    height="158"
                    rx="2.5"
                    fill="#0f172a"
                    stroke="#64748b"
                    strokeWidth="1"
                />
                <rect
                    x="232"
                    y={rawWaterTopY}
                    width="3"
                    height={Math.max(8, 320 - rawWaterTopY)}
                    rx="1.5"
                    fill="#f59e0b"
                />

                <rect
                    x="145"
                    y="229"
                    width="82"
                    height="33"
                    rx="6"
                    fill="rgba(2, 6, 23, 0.92)"
                    stroke="rgba(251, 191, 36, 0.55)"
                    strokeWidth="1.1"
                />
                <text x="186" y="243" textAnchor="middle" fill="#ffffff" fontSize="10.2" fontWeight="900">
                    RAW TANK
                </text>
                <text x="186" y="256" textAnchor="middle" fill="#fcd34d" fontSize="9.6" fontWeight="900" fontFamily="monospace">
                    SS304 • {Math.round(rawTankLevel)}%
                </text>

                <DiagramPillLabel
                    x={186}
                    y={400}
                    width={116}
                    height={22}
                    text="Raw Water Tank"
                    textColor="#fde68a"
                    borderColor="rgba(251,191,36,0.45)"
                    fontSize={11.5}
                />
            </g>

            {/* ==================== STEP 3: 3 GREEN 3D FRP MEDIA TANKS & BACKWASH ==================== */}
            <g onClick={() => setActiveStep(3)} className="cursor-pointer">
                <DiagramPillLabel
                    x={400}
                    y={32}
                    width={220}
                    height={22}
                    text="3x FRP Media Tanks"
                    textColor="#6ee7b7"
                    borderColor="rgba(52,211,153,0.45)"
                    fontSize={12}
                />

                <polygon
                    points="322,238 478,238 484,246 316,246"
                    fill="#334155"
                    stroke="#64748b"
                    strokeWidth="1"
                />
                <rect x="316" y="246" width="168" height="7" rx="1.5" fill="#0f172a" />

                {FRP_TANKS.map((tank) => {
                    const tx = tank.cx - 20;
                    const dirtH = (86 * dirtLevel) / 100;
                    const bedLiftY = isBackwashing && isPlaying ? 136 : 142;
                    const bedHeight = isBackwashing && isPlaying ? 72 : 66;

                    return (
                        <g key={tank.label}>
                            <path
                                d={`M ${tx + 2} 228 L ${tx + 38} 228 L ${tx + 40} 240 C ${tx + 40} 245, ${tx} 245, ${tx} 240 Z`}
                                fill="#0f172a"
                                stroke="#334155"
                                strokeWidth="1"
                            />
                            <path
                                d={`M ${tx} 122 C ${tx} 103, ${tx + 40} 103, ${tx + 40} 122 L ${tx + 40} 230 C ${tx + 40} 239, ${tx} 239, ${tx} 230 Z`}
                                fill="url(#frp3DGreen)"
                                stroke={activeStep === 3 ? '#a3e635' : '#4ade80'}
                                strokeWidth={activeStep === 3 ? '2.6' : '1.2'}
                            />
                            <rect
                                x={tx + 8}
                                y="126"
                                width="24"
                                height="92"
                                rx="8"
                                fill="#04130e"
                                stroke="rgba(255,255,255,0.32)"
                                strokeWidth="1"
                            />
                            <rect x={tx + 9} y="206" width="22" height="11" rx="3" fill="#64748b" />
                            <rect
                                x={tx + 9}
                                y={bedLiftY}
                                width="22"
                                height={bedHeight}
                                fill={tank.mediaBody}
                                fillOpacity={isBackwashing ? '0.82' : '0.94'}
                            />
                            <ellipse cx={tank.cx} cy={bedLiftY} rx="11" ry="3.5" fill={tank.mediaTop} />

                            <line
                                x1={tank.cx}
                                y1="127"
                                x2={tank.cx}
                                y2="214"
                                stroke="#cbd5e1"
                                strokeOpacity="0.35"
                                strokeWidth="2"
                            />

                            {isBackwashing &&
                                isPlaying &&
                                GRAIN_OFFSETS.map((g, gIdx) => (
                                    <circle
                                        key={gIdx}
                                        cx={tank.cx + g.dx}
                                        cy={142 + g.dy}
                                        r="1.6"
                                        fill={tank.grainColor}
                                        className="media-grain-churn"
                                        style={{ animationDelay: g.delay }}
                                    />
                                ))}

                            {dirtH > 1 && (
                                <rect
                                    x={tx + 9}
                                    y={bedLiftY}
                                    width="22"
                                    height={Math.min(62, dirtH)}
                                    fill="#78350f"
                                    fillOpacity="0.65"
                                />
                            )}

                            <path
                                d={
                                    isBackwashing
                                        ? `M ${tank.cx - 4} 182 L ${tank.cx} 174 L ${tank.cx + 4} 182 M ${tank.cx} 175 L ${tank.cx} 194`
                                        : `M ${tank.cx - 4} 187 L ${tank.cx} 195 L ${tank.cx + 4} 187 M ${tank.cx} 175 L ${tank.cx} 194`
                                }
                                fill="none"
                                stroke={isBackwashing ? '#fecaca' : '#ecfccb'}
                                strokeOpacity="0.92"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />

                            <rect
                                x={tx + 4}
                                y="116"
                                width="4.5"
                                height="108"
                                rx="2.2"
                                fill="#ffffff"
                                fillOpacity={specAlpha(0.26)}
                            />

                            <rect
                                x={tank.cx - 11}
                                y="84"
                                width="22"
                                height="18"
                                rx="4"
                                fill="#1e293b"
                                stroke="#64748b"
                                strokeWidth="1.3"
                            />
                            <ellipse
                                cx={tank.cx}
                                cy="84"
                                rx="11"
                                ry="3.5"
                                fill="#334155"
                                stroke="#94a3b8"
                                strokeWidth="0.8"
                            />
                            <rect
                                x={tank.cx - 6}
                                y="77"
                                width="12"
                                height="6"
                                rx="2"
                                fill={isBackwashing ? '#f59e0b' : '#10b981'}
                            />
                            <line
                                x1={tank.cx}
                                y1="79"
                                x2={isBackwashing ? tank.cx + 11 : tank.cx - 10}
                                y2="74"
                                stroke="#e2e8f0"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                            />

                            <DiagramPillLabel
                                x={tank.cx}
                                y={233}
                                width={52}
                                height={19}
                                text={tank.label}
                                textColor="#ecfccb"
                                borderColor="rgba(74,222,128,0.55)"
                                fontSize={10.5}
                            />
                        </g>
                    );
                })}

                <FlowChevron3D
                    x={373}
                    y={92}
                    angle={isBackwashing ? 180 : 0}
                    color={isBackwashing ? drainPipe : rawPipe}
                    highlighted={activeStep === 3 || isBackwashing}
                />
                <FlowChevron3D
                    x={427}
                    y={92}
                    angle={isBackwashing ? 180 : 0}
                    color={isBackwashing ? drainPipe : filteredPipe}
                    highlighted={activeStep === 3 || isBackwashing}
                />

                {/* Backwash Sight-Glass */}
                <rect x="494" y="418" width="6" height="24" rx="2" fill="#334155" stroke="#64748b" />
                <rect
                    x="500"
                    y="421"
                    width="38"
                    height="18"
                    rx="4"
                    fill="#091524"
                    stroke={isBackwashing ? '#ef4444' : '#64748b'}
                    strokeWidth="1.6"
                />
                <rect
                    x="502"
                    y="424"
                    width="34"
                    height="12"
                    rx="2.5"
                    fill={isBackwashing ? '#b45309' : '#0284c7'}
                    fillOpacity={isBackwashing ? Math.max(0.35, dirtLevel / 26) : 0.38}
                />
                {isBackwashing && isPlaying && (
                    <line
                        x1="504"
                        y1="430"
                        x2="534"
                        y2="430"
                        stroke="#fde68a"
                        strokeWidth="2"
                        className="flow-active-fast"
                    />
                )}
                <rect x="538" y="418" width="6" height="24" rx="2" fill="#334155" stroke="#64748b" />

                <DiagramPillLabel
                    x={519}
                    y={453}
                    width={136}
                    height={20}
                    text="Backwash Sight-Glass"
                    textColor={isBackwashing ? '#fecaca' : '#cbd5e1'}
                    borderColor={isBackwashing ? 'rgba(239,68,68,0.6)' : 'rgba(148,163,184,0.4)'}
                    fontSize={10.5}
                />
            </g>

            {/* ==================== STEP 4: 3D PRE-RO 4-FILTER BANK ==================== */}
            <g onClick={() => setActiveStep(4)} className="cursor-pointer">
                <polygon points="314,294 478,294 484,301 308,301" fill="#475569" />
                <rect x="308" y="301" width="176" height="7" rx="2" fill="#1e293b" stroke="#334155" />

                {PRE_RO_FILTERS.map((f) => (
                    <g key={f.tag + f.x}>
                        <rect x={f.x + 14} y="297" width="4" height="4" rx="1" fill="#ef4444" />
                        <rect
                            x={f.x - 1}
                            y="302"
                            width="34"
                            height="12"
                            rx="3"
                            fill="#0f172a"
                            stroke="#475569"
                            strokeWidth="1"
                        />
                        <ellipse cx={f.x + 16} cy="303" rx="16" ry="2.5" fill="#334155" />
                        <path
                            d={`M ${f.x + 2} 314 L ${f.x + 30} 314 L ${f.x + 29} 378 C ${f.x + 29} 387, ${f.x + 3} 387, ${f.x + 3} 378 Z`}
                            fill="url(#frp3DGreen)"
                            stroke={activeStep === 4 ? '#a3e635' : '#4ade80'}
                            strokeWidth={activeStep === 4 ? '2.6' : '1.2'}
                        />
                        <rect
                            x={f.x + 8}
                            y="321"
                            width="16"
                            height="54"
                            rx="4"
                            fill={f.core}
                            stroke={f.groove}
                            strokeWidth="1"
                        />
                        {!isBackwashing && isPlaying && (
                            <line
                                x1={f.x + 16}
                                y1="322"
                                x2={f.x + 16}
                                y2="374"
                                stroke="#34d399"
                                strokeOpacity="0.65"
                                strokeWidth="2"
                                className="stream-helical"
                            />
                        )}
                        <rect
                            x={f.x + 5}
                            y="317"
                            width="3.5"
                            height="62"
                            rx="1.7"
                            fill="#ffffff"
                            fillOpacity={specAlpha(0.28)}
                        />
                        <DiagramPillLabel
                            x={f.x + 16}
                            y={398}
                            width={38}
                            height={19}
                            text={f.tag}
                            textColor="#ffffff"
                            borderColor="rgba(74,222,128,0.5)"
                            fontSize={10.5}
                        />
                    </g>
                ))}

                {!isBackwashing &&
                    [356, 396, 436].map((ax) => (
                        <path
                            key={ax}
                            d={`M ${ax - 2.5} 305.5 L ${ax + 2.5} 308 L ${ax - 2.5} 310.5`}
                            fill="none"
                            stroke="#6ee7b7"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    ))}

                <DiagramPillLabel
                    x={396}
                    y={424}
                    width={186}
                    height={21}
                    text="Pre-RO Fine Filters (4x)"
                    textColor="#6ee7b7"
                    borderColor="rgba(52,211,153,0.45)"
                    fontSize={11.5}
                />
            </g>

            {/* ==================== STEP 5: 3D HIGH-PRESSURE PUMP & RO MEMBRANE SKID ==================== */}
            <g onClick={() => setActiveStep(5)} className="cursor-pointer">
                <DiagramPillLabel
                    x={652}
                    y={96}
                    width={166}
                    height={21}
                    text="HP Pump & RO Vessel"
                    textColor="#7dd3fc"
                    borderColor="rgba(56,189,248,0.45)"
                    fontSize={11.5}
                />

                <polygon
                    points="538,154 726,154 732,161 532,161"
                    fill="url(#stainless3D)"
                    stroke="#475569"
                    strokeWidth="1"
                />
                <rect x="532" y="161" width="200" height="5" rx="1.5" fill="#1e293b" />
                <line x1="550" y1="166" x2="538" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <line x1="714" y1="166" x2="726" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />

                <g className={isPlaying && !isBackwashing ? 'pump-vibrating' : ''}>
                    <rect
                        x="544"
                        y="120"
                        width="28"
                        height="32"
                        rx="5"
                        fill="#1e293b"
                        stroke="#64748b"
                        strokeWidth="1.2"
                    />
                    {[126, 131, 136, 141, 146].map((fy) => (
                        <line key={fy} x1="547" y1={fy} x2="569" y2={fy} stroke="#475569" strokeWidth="1.3" />
                    ))}
                    <rect x="551" y="114" width="14" height="6" rx="1.5" fill="#334155" />
                    <rect
                        x="572"
                        y="123"
                        width="22"
                        height="26"
                        rx="4"
                        fill="url(#stainless3D)"
                        stroke="#64748b"
                        strokeWidth="1.2"
                    />
                    <circle cx="583" cy="136" r="6.5" fill="#0f172a" />
                    <g className={isPlaying && !isBackwashing ? 'pump-rotor' : ''}>
                        <line x1="577.5" y1="136" x2="588.5" y2="136" stroke="#38bdf8" strokeWidth="1.6" />
                        <line x1="583" y1="130.5" x2="583" y2="141.5" stroke="#38bdf8" strokeWidth="1.6" />
                    </g>
                </g>

                {/* Live RO Pressure Gauge + Readable PSI Pill */}
                <circle cx="556" cy="96" r="10" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.4" />
                <circle cx="556" cy="96" r="7.8" fill="#fef9c3" />
                <line
                    x1="556"
                    y1="96"
                    x2={(556 + Math.cos(roAngle) * 6).toFixed(2)}
                    y2={(96 + Math.sin(roAngle) * 6).toFixed(2)}
                    stroke="#dc2626"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
                <DiagramPillLabel
                    x={556}
                    y={176}
                    width={64}
                    height={19}
                    text={`${Math.round(roPsi)} PSI`}
                    textColor="#fde68a"
                    borderColor="rgba(251,191,36,0.5)"
                    fontSize={10.5}
                />

                <rect x="622" y="146" width="10" height="9" rx="1.5" fill="#0f172a" />
                <rect x="690" y="146" width="10" height="9" rx="1.5" fill="#0f172a" />

                <rect
                    x="606"
                    y="114"
                    width="112"
                    height="35"
                    rx="11"
                    fill="url(#frpHorizontal3D)"
                    stroke={activeStep === 5 ? '#a3e635' : '#4ade80'}
                    strokeWidth={activeStep === 5 ? '2.6' : '1.3'}
                />
                <rect x="601" y="112" width="8" height="39" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect x="715" y="112" width="8" height="39" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect
                    x="613"
                    y="120.5"
                    width="98"
                    height="22"
                    rx="6"
                    fill="rgba(2, 6, 23, 0.92)"
                    stroke="rgba(125, 211, 252, 0.55)"
                    strokeWidth="1.1"
                />
                <line
                    x1="616"
                    y1="126"
                    x2="708"
                    y2="126"
                    stroke="#38bdf8"
                    strokeOpacity="0.45"
                    strokeWidth="2.5"
                    className={!isBackwashing && isPlaying ? 'flow-active-fast' : ''}
                />
                <text x="662" y="135" textAnchor="middle" fill="#ffffff" fontSize="10.2" fontWeight="900">
                    0.0001µm RO
                </text>

                <circle cx="656" cy="236" r="6.5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
                <line x1="652" y1="236" x2="660" y2="236" stroke="#fca5a5" strokeWidth="1.5" />
                <ellipse cx="656" cy="398" rx="18" ry="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />

                <DiagramPillLabel
                    x={656}
                    y={273}
                    width={106}
                    height={21}
                    text="Reject → Drain"
                    textColor="#fecaca"
                    borderColor="rgba(239,68,68,0.55)"
                    fontSize={11}
                />
            </g>

            {/* ==================== STEP 6: 3D SANITARY STAINLESS PRODUCT WATER TANK ==================== */}
            <g onClick={() => setActiveStep(6)} className="cursor-pointer">
                <path
                    d="M 754 342 L 748 373 M 784 346 L 784 376 M 814 342 L 820 373"
                    stroke="#94a3b8"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                <ellipse cx="748" cy="374" rx="6" ry="2.2" fill="#475569" />
                <ellipse cx="784" cy="377" rx="6" ry="2.2" fill="#475569" />
                <ellipse cx="820" cy="374" rx="6" ry="2.2" fill="#475569" />

                <rect
                    x="782"
                    y="118"
                    width="12"
                    height="15"
                    rx="3"
                    fill="url(#stainless3D)"
                    stroke="#cbd5e1"
                    strokeWidth="1"
                />

                <path
                    d="M 742 148 C 742 132, 826 132, 826 148 L 826 338 C 826 352, 742 352, 742 338 Z"
                    fill="url(#stainless3D)"
                    stroke={activeStep === 6 ? '#a3e635' : '#7dd3fc'}
                    strokeWidth={activeStep === 6 ? '2.6' : '1.3'}
                />
                <ellipse
                    cx="784"
                    cy="146"
                    rx="41"
                    ry="9"
                    fill="url(#stainlessDomeTop)"
                    stroke="#e2e8f0"
                    strokeWidth="0.8"
                />

                <rect
                    x="754"
                    y="170"
                    width="60"
                    height="156"
                    rx="12"
                    fill="#061526"
                    stroke="#64748b"
                    strokeWidth="1.5"
                />
                {!isBackwashing && isPlaying && (
                    <line
                        x1="768"
                        y1="172"
                        x2="768"
                        y2={prodWaterTopY}
                        stroke="#e0f2fe"
                        strokeOpacity="0.78"
                        strokeWidth="2.2"
                        className="stream-helical"
                    />
                )}
                <path
                    d={`M 755 ${prodWaterTopY} L 813 ${prodWaterTopY} L 813 316 C 813 322, 804 325, 784 325 C 764 325, 755 322, 755 316 Z`}
                    fill="url(#pureWater3D)"
                />
                <ellipse
                    cx="784"
                    cy={prodWaterTopY}
                    rx="29"
                    ry="5.2"
                    fill="url(#meniscusTop)"
                    stroke="#e0f2fe"
                    strokeWidth="0.9"
                />
                <rect
                    x="759"
                    y="176"
                    width="6"
                    height="142"
                    rx="3"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.25)}
                />

                <rect
                    x="734"
                    y="164"
                    width="5"
                    height="158"
                    rx="2.5"
                    fill="#0f172a"
                    stroke="#64748b"
                    strokeWidth="1"
                />
                <rect
                    x="735"
                    y={prodWaterTopY}
                    width="3"
                    height={Math.max(10, 320 - prodWaterTopY)}
                    rx="1.5"
                    fill="#38bdf8"
                />

                <rect
                    x="741"
                    y="229"
                    width="86"
                    height="33"
                    rx="6"
                    fill="rgba(2, 6, 23, 0.92)"
                    stroke="rgba(56, 189, 248, 0.55)"
                    strokeWidth="1.1"
                />
                <text x="784" y="243" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900">
                    RO TANK
                </text>
                <text x="784" y="256" textAnchor="middle" fill="#7dd3fc" fontSize="9.6" fontWeight="900" fontFamily="monospace">
                    PURE • {Math.round(productTankLevel)}%
                </text>

                <DiagramPillLabel
                    x={784}
                    y={400}
                    width={126}
                    height={22}
                    text="Product Water Tank"
                    textColor="#bae6fd"
                    borderColor="rgba(56,189,248,0.45)"
                    fontSize={11.5}
                />
            </g>

            {/* ==================== STEP 7: POST-RO (2 HOUSINGS) & LEFT-TO-RIGHT UV BARREL ==================== */}
            <g onClick={() => setActiveStep(7)} className="cursor-pointer">
                <g className={isPlaying && !isBackwashing ? 'pump-vibrating' : ''}>
                    <rect
                        x="832"
                        y="324"
                        width="26"
                        height="22"
                        rx="4"
                        fill="url(#stainless3D)"
                        stroke="#475569"
                        strokeWidth="1.2"
                    />
                    <circle cx="845" cy="335" r="5.5" fill="#0f172a" />
                    <g className={isPlaying && !isBackwashing ? 'pump-rotor' : ''}>
                        <line x1="841" y1="335" x2="849" y2="335" stroke="#38bdf8" strokeWidth="1.5" />
                        <line x1="845" y1="331" x2="845" y2="339" stroke="#38bdf8" strokeWidth="1.5" />
                    </g>
                </g>

                <ellipse
                    cx="919"
                    cy="162"
                    rx={66 * lighting.uvScale}
                    ry={26 * lighting.uvScale}
                    fill="url(#uvAura)"
                    className={!isBackwashing && isPlaying ? 'uv-glow' : ''}
                />

                <rect x="878" y="172" width="8" height="8" rx="1.5" fill="#64748b" />
                <rect x="952" y="142" width="8" height="8" rx="1.5" fill="#64748b" />
                <rect
                    x="864"
                    y="148"
                    width="110"
                    height="26"
                    rx="8"
                    fill="url(#chromeUVBarrel)"
                    stroke={activeStep === 7 ? '#c084fc' : '#94a3b8'}
                    strokeWidth={activeStep === 7 ? '2.6' : '1.3'}
                />
                <rect x="858" y="151" width="7" height="20" rx="2" fill="#1e293b" stroke="#cbd5e1" strokeWidth="0.9" />
                <rect x="973" y="151" width="7" height="20" rx="2" fill="#1e293b" stroke="#cbd5e1" strokeWidth="0.9" />
                <rect
                    x="874"
                    y="155"
                    width="90"
                    height="12"
                    rx="5"
                    fill={isBackwashing ? '#334155' : '#a855f7'}
                    stroke="#e9d5ff"
                    strokeWidth="1"
                    className={!isBackwashing && isPlaying ? 'uv-glow' : ''}
                />
                <line
                    x1="878"
                    y1="161"
                    x2="960"
                    y2="161"
                    stroke="#f3e8ff"
                    strokeOpacity={isBackwashing ? '0.2' : '0.92'}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    className={!isBackwashing && isPlaying ? 'uv-shimmer' : ''}
                />
                {!isBackwashing && (
                    <path
                        d="M 914 158.5 L 920 161 L 914 163.5 M 926 158.5 L 932 161 L 926 163.5"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}

                <DiagramPillLabel
                    x={914}
                    y={128}
                    width={136}
                    height={21}
                    text="254nm UV Sterilizer"
                    textColor="#f3e8ff"
                    borderColor="rgba(192,132,252,0.55)"
                    fontSize={11}
                />

                <polygon points="872,294 954,294 959,301 867,301" fill="#475569" />
                <rect x="867" y="301" width="92" height="7" rx="2" fill="#1e293b" stroke="#334155" />

                {POST_RO_FILTERS.map((f) => (
                    <g key={f.tag}>
                        <rect x={f.x + 14} y="297" width="4" height="4" rx="1" fill="#ef4444" />
                        <rect
                            x={f.x - 1}
                            y="302"
                            width="34"
                            height="12"
                            rx="3"
                            fill="#0f172a"
                            stroke="#475569"
                            strokeWidth="1"
                        />
                        <ellipse cx={f.x + 16} cy="303" rx="16" ry="2.5" fill="#334155" />
                        <path
                            d={`M ${f.x + 2} 314 L ${f.x + 30} 314 L ${f.x + 29} 378 C ${f.x + 29} 387, ${f.x + 3} 387, ${f.x + 3} 378 Z`}
                            fill="url(#frp3DGreen)"
                            stroke={activeStep === 7 ? '#a3e635' : '#4ade80'}
                            strokeWidth={activeStep === 7 ? '2.6' : '1.2'}
                        />
                        <rect
                            x={f.x + 8}
                            y="321"
                            width="16"
                            height="54"
                            rx="4"
                            fill={f.core}
                            stroke={f.groove}
                            strokeWidth="1"
                        />
                        {!isBackwashing && isPlaying && (
                            <line
                                x1={f.x + 16}
                                y1="322"
                                x2={f.x + 16}
                                y2="374"
                                stroke="#7dd3fc"
                                strokeOpacity="0.7"
                                strokeWidth="2"
                                className="stream-helical"
                            />
                        )}
                        <rect
                            x={f.x + 5}
                            y="317"
                            width="3.5"
                            height="62"
                            rx="1.7"
                            fill="#ffffff"
                            fillOpacity={specAlpha(0.28)}
                        />
                        <DiagramPillLabel
                            x={f.x + 16}
                            y={398}
                            width={38}
                            height={19}
                            text={f.tag}
                            textColor="#ffffff"
                            borderColor="rgba(56,189,248,0.5)"
                            fontSize={10.5}
                        />
                    </g>
                ))}

                <DiagramPillLabel
                    x={914}
                    y={424}
                    width={142}
                    height={21}
                    text="Post-RO Polish & UV"
                    textColor="#bae6fd"
                    borderColor="rgba(56,189,248,0.45)"
                    fontSize={11.5}
                />
            </g>
        </g>
    );
}