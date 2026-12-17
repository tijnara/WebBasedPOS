// src/components/landing/refillSimStations.jsx
import React from 'react';
import { Pipe3D, FlowChevron3D } from './refillSim3DPrimitives';

const FRP_TANKS = [
    { cx: 346, label: 'Sand', mediaTop: '#fbbf24', mediaBody: '#d97706' },
    { cx: 400, label: 'Carbon', mediaTop: '#475569', mediaBody: '#0f172a' },
    { cx: 454, label: 'Softener', mediaTop: '#fde047', mediaBody: '#ca8a04' }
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

export default function RefillSimStations({
                                              activeStep,
                                              setActiveStep,
                                              isPlaying,
                                              isBackwashing,
                                              dirtLevel,
                                              lighting,
                                              specAlpha
                                          }) {
    const rawPipe = '#f59e0b';
    const filteredPipe = '#10b981';
    const drainPipe = '#ef4444';

    return (
        <g>
            {/* ==================== STEP 1: DEEPWELL & 3D PRESSURIZED BLADDER TANK ==================== */}
            <g onClick={() => setActiveStep(1)} className="cursor-pointer">
                <rect
                    x="30"
                    y="352"
                    width="92"
                    height="98"
                    rx="8"
                    fill="url(#earthStrata)"
                    stroke="#334155"
                    strokeWidth="1.5"
                />
                <path
                    d="M 32 396 Q 54 391, 76 396 T 120 396 L 120 448 L 32 448 Z"
                    fill="url(#pureWater3D)"
                    fillOpacity="0.65"
                />
                <ellipse cx="76" cy="396" rx="43" ry="4" fill="#7dd3fc" fillOpacity="0.45" />

                <rect
                    x="67"
                    y="346"
                    width="18"
                    height="82"
                    rx="3"
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth="1.2"
                />
                <rect x="70" y="392" width="12" height="30" rx="4" fill="url(#stainless3D)" />
                <line x1="72" y1="402" x2="80" y2="402" stroke="#0f172a" strokeWidth="1.2" />
                <line x1="72" y1="407" x2="80" y2="407" stroke="#0f172a" strokeWidth="1.2" />
                <rect
                    x="54"
                    y="344"
                    width="44"
                    height="8"
                    rx="3"
                    fill="url(#stainless3D)"
                    stroke="#1e293b"
                />

                <rect x="35" y="428" width="82" height="16" rx="4" fill="rgba(2, 6, 23, 0.86)" />
                <text x="76" y="439" textAnchor="middle" fill="#cbd5e1" fontSize="7.6" fontWeight="800">
                    Deepwell Pump
                </text>

                <path
                    d="M 56 276 L 96 276 L 99 292 C 99 296, 53 296, 53 292 Z"
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1"
                />

                <path
                    d="M 48 190 C 48 168, 104 168, 104 190 L 104 266 C 104 285, 48 285, 48 266 Z"
                    fill="url(#bladderBlue3D)"
                    stroke={activeStep === 1 ? '#a3e635' : '#60a5fa'}
                    strokeWidth={activeStep === 1 ? '2.4' : '1.2'}
                />
                <rect
                    x="101"
                    y="179"
                    width="8"
                    height="10"
                    rx="2"
                    fill="#d97706"
                    stroke="#78350f"
                    strokeWidth="0.9"
                />

                <path d="M 48 228 A 28 7 0 0 0 104 228" fill="none" stroke="#1e3a8a" strokeWidth="2.2" />
                <path
                    d="M 48 229.5 A 28 7 0 0 0 104 229.5"
                    fill="none"
                    stroke="#bfdbfe"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                />
                <rect
                    x="57"
                    y="182"
                    width="7"
                    height="88"
                    rx="3.5"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.28)}
                />

                <rect
                    x="54"
                    y="204"
                    width="44"
                    height="21"
                    rx="4"
                    fill="rgba(15, 23, 42, 0.8)"
                    stroke="rgba(147, 197, 253, 0.35)"
                />
                <text x="76" y="214" textAnchor="middle" fill="#f8fafc" fontSize="6.3" fontWeight="900">
                    BLADDER
                </text>
                <text x="76" y="222" textAnchor="middle" fill="#93c5fd" fontSize="5.8" fontWeight="800">
                    42 PSI
                </text>

                <rect x="73" y="156" width="6" height="14" rx="1" fill="#d97706" />
                <circle cx="76" cy="146" r="10.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                <circle cx="76" cy="146" r="8" fill="#f8fafc" />
                <line
                    x1="76"
                    y1="146"
                    x2="81"
                    y2="141"
                    stroke="#ef4444"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
                <circle cx="76" cy="146" r="1.6" fill="#0f172a" />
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
                    d="M 146 148 C 146 132, 226 132, 226 148 L 226 338 C 226 352, 146 352, 146 338 Z"
                    fill="url(#stainless3D)"
                    stroke={activeStep === 2 ? '#a3e635' : '#94a3b8'}
                    strokeWidth={activeStep === 2 ? '2.4' : '1.2'}
                />
                <ellipse
                    cx="186"
                    cy="146"
                    rx="39"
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

                <path d="M 146 196 A 40 8 0 0 0 226 196" fill="none" stroke="#475569" strokeWidth="1.3" />
                <path d="M 146 250 A 40 8 0 0 0 226 250" fill="none" stroke="#475569" strokeWidth="1.3" />
                <path d="M 146 304 A 40 8 0 0 0 226 304" fill="none" stroke="#475569" strokeWidth="1.3" />

                <rect
                    x="160"
                    y="170"
                    width="52"
                    height="156"
                    rx="12"
                    fill="#091524"
                    stroke="#475569"
                    strokeWidth="1.5"
                />
                <path
                    d="M 161 198 L 211 198 L 211 316 C 211 322, 204 325, 186 325 C 168 325, 161 322, 161 316 Z"
                    fill="url(#rawAmberWater)"
                />
                <ellipse
                    cx="186"
                    cy="198"
                    rx="25"
                    ry="5.5"
                    fill="#fcd34d"
                    fillOpacity="0.88"
                    stroke="#fef3c7"
                    strokeWidth="0.8"
                />
                <rect
                    x="165"
                    y="176"
                    width="6"
                    height="142"
                    rx="3"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.24)}
                />

                <rect
                    x="229"
                    y="164"
                    width="5"
                    height="158"
                    rx="2.5"
                    fill="#0f172a"
                    stroke="#64748b"
                    strokeWidth="1"
                />
                <rect x="230" y="198" width="3" height="122" rx="1.5" fill="#f59e0b" />

                <rect
                    x="155"
                    y="232"
                    width="62"
                    height="26"
                    rx="5"
                    fill="rgba(15, 23, 42, 0.86)"
                    stroke="rgba(251, 191, 36, 0.4)"
                />
                <text x="186" y="244" textAnchor="middle" fill="#f8fafc" fontSize="7.2" fontWeight="900" letterSpacing="0.5">
                    RAW WATER
                </text>
                <text x="186" y="253" textAnchor="middle" fill="#fcd34d" fontSize="6.2" fontWeight="800">
                    BUFFER TANK
                </text>

                <text x="186" y="397" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="800">
                    Raw Water Tank
                </text>
            </g>

            {/* ==================== STEP 3: 3 GREEN 3D FRP MEDIA TANKS & BACKWASH ==================== */}
            <g onClick={() => setActiveStep(3)} className="cursor-pointer">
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
                                strokeWidth={activeStep === 3 ? '2.4' : '1.1'}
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
                            <rect x={tx + 9} y="142" width="22" height="66" fill={tank.mediaBody} fillOpacity="0.92" />
                            <ellipse cx={tank.cx} cy="142" rx="11" ry="3.5" fill={tank.mediaTop} />

                            {dirtH > 1 && (
                                <rect
                                    x={tx + 9}
                                    y="142"
                                    width="22"
                                    height={Math.min(64, dirtH)}
                                    fill="#78350f"
                                    fillOpacity="0.62"
                                />
                            )}

                            <path
                                d={
                                    isBackwashing
                                        ? `M ${tank.cx - 4} 182 L ${tank.cx} 175 L ${tank.cx + 4} 182 M ${tank.cx} 176 L ${tank.cx} 194`
                                        : `M ${tank.cx - 4} 187 L ${tank.cx} 194 L ${tank.cx + 4} 187 M ${tank.cx} 175 L ${tank.cx} 193`
                                }
                                fill="none"
                                stroke={isBackwashing ? '#fecaca' : '#ecfccb'}
                                strokeOpacity="0.88"
                                strokeWidth="1.7"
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

                            <rect
                                x={tank.cx - 19}
                                y="226"
                                width="38"
                                height="13"
                                rx="4"
                                fill="rgba(2, 6, 23, 0.88)"
                                stroke="rgba(148, 163, 184, 0.35)"
                                strokeWidth="0.8"
                            />
                            <text x={tank.cx} y="235" textAnchor="middle" fill="#e2e8f0" fontSize="7.4" fontWeight="800">
                                {tank.label}
                            </text>
                        </g>
                    );
                })}

                <FlowChevron3D
                    x={373}
                    y={92}
                    angle={isBackwashing ? 180 : 0}
                    color={isBackwashing ? drainPipe : rawPipe}
                    highlighted={activeStep === 3}
                />
                <FlowChevron3D
                    x={427}
                    y={92}
                    angle={isBackwashing ? 180 : 0}
                    color={isBackwashing ? drainPipe : filteredPipe}
                    highlighted={activeStep === 3}
                />

                <rect x="494" y="420" width="6" height="24" rx="2" fill="#334155" stroke="#64748b" />
                <rect
                    x="500"
                    y="423"
                    width="36"
                    height="18"
                    rx="4"
                    fill="#091524"
                    stroke={isBackwashing ? '#ef4444' : '#64748b'}
                    strokeWidth="1.6"
                />
                <rect
                    x="502"
                    y="426"
                    width="32"
                    height="12"
                    rx="2.5"
                    fill={isBackwashing ? '#b45309' : '#0284c7'}
                    fillOpacity={isBackwashing ? '0.92' : '0.38'}
                />
                <line
                    x1="504"
                    y1="428"
                    x2="532"
                    y2="428"
                    stroke="#ffffff"
                    strokeOpacity="0.4"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
                <rect x="536" y="420" width="6" height="24" rx="2" fill="#334155" stroke="#64748b" />
                <text
                    x="518"
                    y="455"
                    textAnchor="middle"
                    fill={isBackwashing ? '#fca5a5' : '#94a3b8'}
                    fontSize="7.5"
                    fontWeight="800"
                >
                    Backwash Sight-Glass
                </text>

                <text x="400" y="50" textAnchor="middle" fill="#6ee7b7" fontSize="9.2" fontWeight="800">
                    3 Green FRP Tanks (Sand → Carbon → Softener)
                </text>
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
                            strokeWidth={activeStep === 4 ? '2.4' : '1.1'}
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
                        <line x1={f.x + 11} y1="334" x2={f.x + 21} y2="334" stroke={f.groove} strokeWidth="1" />
                        <line x1={f.x + 11} y1="348" x2={f.x + 21} y2="348" stroke={f.groove} strokeWidth="1" />
                        <line x1={f.x + 11} y1="362" x2={f.x + 21} y2="362" stroke={f.groove} strokeWidth="1" />
                        <rect
                            x={f.x + 5}
                            y="317"
                            width="3.5"
                            height="62"
                            rx="1.7"
                            fill="#ffffff"
                            fillOpacity={specAlpha(0.28)}
                        />
                        <text x={f.x + 16} y="399" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800">
                            {f.tag}
                        </text>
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

                <text x="396" y="414" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="800">
                    Pre-RO Bank (10µm → 5µm → CB#1 → 1µm)
                </text>
            </g>

            {/* ==================== STEP 5: 3D HIGH-PRESSURE PUMP & RO MEMBRANE SKID ==================== */}
            <g onClick={() => setActiveStep(5)} className="cursor-pointer">
                <polygon
                    points="538,154 726,154 732,161 532,161"
                    fill="url(#stainless3D)"
                    stroke="#475569"
                    strokeWidth="1"
                />
                <rect x="532" y="161" width="200" height="5" rx="1.5" fill="#1e293b" />
                <line x1="550" y1="166" x2="538" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <line x1="714" y1="166" x2="726" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />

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
                <circle cx="583" cy="136" r="6" fill="#0f172a" />
                <g className={isPlaying && !isBackwashing ? 'pump-rotor' : ''}>
                    <line x1="578" y1="136" x2="588" y2="136" stroke="#38bdf8" strokeWidth="1.6" />
                    <line x1="583" y1="131" x2="583" y2="141" stroke="#38bdf8" strokeWidth="1.6" />
                </g>

                <circle cx="583" cy="108" r="8.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.3" />
                <circle cx="583" cy="108" r="6.5" fill="#fef9c3" />
                <line x1="583" y1="108" x2="587" y2="104" stroke="#dc2626" strokeWidth="1.4" />

                <rect x="622" y="146" width="10" height="9" rx="1.5" fill="#0f172a" />
                <rect x="690" y="146" width="10" height="9" rx="1.5" fill="#0f172a" />

                <rect
                    x="606"
                    y="116"
                    width="110"
                    height="32"
                    rx="11"
                    fill="url(#frpHorizontal3D)"
                    stroke={activeStep === 5 ? '#a3e635' : '#4ade80'}
                    strokeWidth={activeStep === 5 ? '2.4' : '1.3'}
                />
                <rect x="601" y="114" width="8" height="36" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect x="713" y="114" width="8" height="36" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect
                    x="616"
                    y="124"
                    width="90"
                    height="16"
                    rx="5"
                    fill="rgba(7, 19, 36, 0.85)"
                    stroke="rgba(125, 211, 252, 0.45)"
                />
                <line x1="618" y1="132" x2="704" y2="132" stroke="#38bdf8" strokeWidth="3" strokeOpacity="0.6" />
                <text x="661" y="134.5" textAnchor="middle" fill="#f0f9ff" fontSize="6.8" fontWeight="900" letterSpacing="0.3">
                    0.0001µm RO Membrane
                </text>
                <rect
                    x="612"
                    y="119"
                    width="98"
                    height="3.5"
                    rx="1.7"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.32)}
                />

                <circle cx="656" cy="236" r="6" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
                <line x1="652" y1="236" x2="660" y2="236" stroke="#fca5a5" strokeWidth="1.5" />
                <ellipse cx="656" cy="398" rx="18" ry="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
                <line x1="644" y1="398" x2="668" y2="398" stroke="#020617" strokeWidth="1.5" />

                <rect
                    x="618"
                    y="264"
                    width="76"
                    height="17"
                    rx="4.5"
                    fill="rgba(15, 23, 42, 0.9)"
                    stroke="rgba(239, 68, 68, 0.45)"
                />
                <text x="656" y="275.5" textAnchor="middle" fill="#fecaca" fontSize="7.4" fontWeight="800">
                    Reject → Drain
                </text>

                <text x="636" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="800">
                    HP Pump &amp; RO Membrane
                </text>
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
                    d="M 744 148 C 744 132, 824 132, 824 148 L 824 338 C 824 352, 744 352, 744 338 Z"
                    fill="url(#stainless3D)"
                    stroke={activeStep === 6 ? '#a3e635' : '#7dd3fc'}
                    strokeWidth={activeStep === 6 ? '2.4' : '1.2'}
                />
                <ellipse
                    cx="784"
                    cy="146"
                    rx="39"
                    ry="9"
                    fill="url(#stainlessDomeTop)"
                    stroke="#e2e8f0"
                    strokeWidth="0.8"
                />

                <path d="M 744 196 A 40 8 0 0 0 824 196" fill="none" stroke="#64748b" strokeWidth="1.2" />
                <path d="M 744 250 A 40 8 0 0 0 824 250" fill="none" stroke="#64748b" strokeWidth="1.2" />
                <path d="M 744 304 A 40 8 0 0 0 824 304" fill="none" stroke="#64748b" strokeWidth="1.2" />

                <rect
                    x="756"
                    y="170"
                    width="56"
                    height="156"
                    rx="12"
                    fill="#061526"
                    stroke="#64748b"
                    strokeWidth="1.5"
                />
                <path
                    d="M 757 188 L 811 188 L 811 316 C 811 322, 804 325, 784 325 C 764 325, 757 322, 757 316 Z"
                    fill="url(#pureWater3D)"
                />
                <ellipse
                    cx="784"
                    cy="188"
                    rx="27"
                    ry="5.5"
                    fill="url(#meniscusTop)"
                    stroke="#e0f2fe"
                    strokeWidth="0.9"
                />
                <rect
                    x="761"
                    y="176"
                    width="6"
                    height="142"
                    rx="3"
                    fill="#ffffff"
                    fillOpacity={specAlpha(0.25)}
                />

                <rect
                    x="736"
                    y="164"
                    width="5"
                    height="158"
                    rx="2.5"
                    fill="#0f172a"
                    stroke="#64748b"
                    strokeWidth="1"
                />
                <rect x="737" y="188" width="3" height="132" rx="1.5" fill="#38bdf8" />

                <rect
                    x="752"
                    y="232"
                    width="64"
                    height="26"
                    rx="5"
                    fill="rgba(15, 23, 42, 0.86)"
                    stroke="rgba(56, 189, 248, 0.45)"
                />
                <text x="784" y="244" textAnchor="middle" fill="#f8fafc" fontSize="7.2" fontWeight="900" letterSpacing="0.5">
                    PRODUCT TANK
                </text>
                <text x="784" y="253" textAnchor="middle" fill="#7dd3fc" fontSize="6.2" fontWeight="800">
                    PURIFIED RO
                </text>

                <text x="784" y="397" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="800">
                    Product Water Tank
                </text>
            </g>

            {/* ==================== STEP 7: POST-RO (2 HOUSINGS) & LEFT-TO-RIGHT UV BARREL ==================== */}
            <g onClick={() => setActiveStep(7)} className="cursor-pointer">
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

                <ellipse
                    cx="919"
                    cy="162"
                    rx={64 * lighting.uvScale}
                    ry={24 * lighting.uvScale}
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
                    strokeWidth={activeStep === 7 ? '2.4' : '1.3'}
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
                    y1="158"
                    x2="960"
                    y2="158"
                    stroke="#ffffff"
                    strokeOpacity="0.7"
                    strokeWidth="1.6"
                    strokeLinecap="round"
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
                <text x="908" y="138" textAnchor="middle" fill="#e9d5ff" fontSize="7.6" fontWeight="800">
                    UV Sterilizer (254nm)
                </text>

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
                            strokeWidth={activeStep === 7 ? '2.4' : '1.1'}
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
                        <rect
                            x={f.x + 5}
                            y="317"
                            width="3.5"
                            height="62"
                            rx="1.7"
                            fill="#ffffff"
                            fillOpacity={specAlpha(0.28)}
                        />
                        <text x={f.x + 16} y="399" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800">
                            {f.tag}
                        </text>
                    </g>
                ))}

                {!isBackwashing && (
                    <path
                        d="M 911 305.5 L 916 308 L 911 310.5"
                        fill="none"
                        stroke="#7dd3fc"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}

                <text x="913" y="414" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="800">
                    Post-RO (CB#2 → 1µm) &amp; UV
                </text>
            </g>
        </g>
    );
}