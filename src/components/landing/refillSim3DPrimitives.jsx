// src/components/landing/refillSim3DPrimitives.jsx
import React from 'react';

export const STAGES = [
    {
        step: 1,
        title: 'Deepwell & Pressurized Tank',
        zone: 'Outdoors',
        shortName: '1. Deepwell',
        stageColor: 'amber',
        detail:
            'Submersible pump draws groundwater from the deep aquifer into the pressurized bladder tank to maintain steady inlet pressure.'
    },
    {
        step: 2,
        title: 'Raw Water Storage Tank',
        zone: 'Outdoors',
        shortName: '2. Raw Tank',
        stageColor: 'amber',
        detail:
            'Stores pressurized well water in a stainless buffer vessel before feeding through the wall bulkhead into the purification room.'
    },
    {
        step: 3,
        title: '3 Green FRP Tanks (Sand • Carbon • Softener)',
        zone: 'Indoors',
        shortName: '3. 3x FRP Tanks',
        stageColor: 'emerald',
        detail:
            'Water filters downward through Multimedia Sand, Activated Carbon, and Softener resin. Switch to Backwash to reverse flow and flush dirt.'
    },
    {
        step: 4,
        title: 'Pre-RO Fine Filtration (4 Housings)',
        zone: 'Indoors',
        shortName: '4. Pre-RO (4x)',
        stageColor: 'emerald',
        detail:
            'Water flows left-to-right through 10µm Sediment → 5µm Sediment → Carbon Block #1 → 1µm Sediment cartridges to protect the RO membrane.'
    },
    {
        step: 5,
        title: 'High-Pressure Pump & RO Membrane',
        zone: 'Indoors',
        shortName: '5. RO System',
        stageColor: 'cyan',
        detail:
            'Multi-stage high-pressure pump drives water across the 0.0001µm RO membrane, splitting reject concentrate to drain and pure permeate forward.'
    },
    {
        step: 6,
        title: 'Purified Product Water Tank',
        zone: 'Indoors',
        shortName: '6. Product Tank',
        stageColor: 'cyan',
        detail:
            'Stores purified RO permeate inside a sealed sanitary stainless-steel tank with a breather filter beside the refilling bay.'
    },
    {
        step: 7,
        title: 'Post-RO Polishing (2 Housings) & UV Sterilizer',
        zone: 'Indoors',
        shortName: '7. Post-RO & UV',
        stageColor: 'cyan',
        detail:
            'Booster pump pushes pure water through Carbon Block #2 → 1µm final polisher → left-to-right through the 254nm germicidal UV barrel.'
    },
    {
        step: 8,
        title: 'Dispensing, Sanitary Cap & Heat-Seal',
        zone: 'Refilling Counter',
        shortName: '8. Fill & Seal',
        stageColor: 'cyan',
        detail:
            'Purified water streams from the overhead UV outlet into the sanitized apple-green 5-gallon container before capping and heat-sealing.'
    }
];

export const LIGHTING_PRESETS = {
    balanced: {
        id: 'balanced',
        label: 'Balanced',
        coneOpacity: 0.13,
        ambientShade: 0.12,
        specularScale: 1,
        floorSheen: 0.14,
        uvScale: 1
    },
    studio: {
        id: 'studio',
        label: 'Studio Bright',
        coneOpacity: 0.26,
        ambientShade: 0,
        specularScale: 1.35,
        floorSheen: 0.25,
        uvScale: 0.9
    },
    uv_night: {
        id: 'uv_night',
        label: 'UV Night',
        coneOpacity: 0.04,
        ambientShade: 0.38,
        specularScale: 0.85,
        floorSheen: 0.08,
        uvScale: 1.45
    }
};

export function Sim3DStyles() {
    return (
        <style>{`
      @keyframes flowDash {
        to { stroke-dashoffset: -24; }
      }
      @keyframes uvPulse {
        0%, 100% { opacity: 0.7; }
        50% { opacity: 1; }
      }
      @keyframes bubbleRise {
        0% { transform: translateY(0px); opacity: 0.88; }
        100% { transform: translateY(-26px); opacity: 0; }
      }
      @keyframes rippleExpand {
        0% { transform: scale(0.75); opacity: 0.9; }
        100% { transform: scale(1.38); opacity: 0.12; }
      }
      @keyframes rotorSpin {
        to { transform: rotate(360deg); }
      }
      @keyframes capDropIn {
        0% { transform: translateY(-22px) scale(0.96); opacity: 0; }
        65% { transform: translateY(2px) scale(1.02); opacity: 1; }
        100% { transform: translateY(0px) scale(1); opacity: 1; }
      }
      @keyframes heatSealFlash {
        0% { opacity: 0; transform: scaleX(1.22); }
        45% { opacity: 1; transform: scaleX(1.03); }
        100% { opacity: 0.92; transform: scaleX(1); }
      }
      @keyframes jugSlideOutRight {
        0% { transform: translateX(0px); opacity: 1; }
        100% { transform: translateX(64px); opacity: 0; }
      }
      @keyframes jugSlideInLeft {
        0% { transform: translateX(-48px); opacity: 0; }
        100% { transform: translateX(0px); opacity: 1; }
      }
      @keyframes hoverBob {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      .flow-active {
        stroke-dasharray: 7 17;
        animation: flowDash 0.82s linear infinite;
      }
      .flow-active-fast {
        stroke-dasharray: 8 16;
        animation: flowDash 0.6s linear infinite;
      }
      .uv-glow {
        animation: uvPulse 1.8s ease-in-out infinite;
      }
      .bubble-dot {
        animation: bubbleRise 2.1s ease-in infinite;
      }
      .splash-ripple {
        transform-box: fill-box;
        transform-origin: center;
        animation: rippleExpand 1.1s ease-out infinite;
      }
      .pump-rotor {
        transform-box: fill-box;
        transform-origin: center;
        animation: rotorSpin 1.2s linear infinite;
      }
      .cap-drop-anim {
        animation: capDropIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .seal-flash-anim {
        transform-box: fill-box;
        transform-origin: center;
        animation: heatSealFlash 0.55s ease-out forwards;
      }
      .jug-slide-out {
        animation: jugSlideOutRight 0.36s ease-in forwards;
      }
      .jug-slide-in {
        animation: jugSlideInLeft 0.36s ease-out forwards;
      }
      .cap-prompt-bob {
        animation: hoverBob 1.3s ease-in-out infinite;
      }
    `}</style>
    );
}

export function Sim3DDefs({ jugLeftX, jugRightX, jugCx, jugBodyTopY, jugBottomY }) {
    return (
        <defs>
            {/* Architectural Wall & Perspective Floor Gradients */}
            <linearGradient id="outdoorSkyWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#081a30" />
                <stop offset="65%" stopColor="#0c223b" />
                <stop offset="100%" stopColor="#061322" />
            </linearGradient>

            <linearGradient id="indoorCleanWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#071929" />
                <stop offset="58%" stopColor="#0b2338" />
                <stop offset="59%" stopColor="#081b2c" />
                <stop offset="100%" stopColor="#040f1a" />
            </linearGradient>

            <linearGradient id="outdoorPadGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#243247" />
                <stop offset="100%" stopColor="#090f1a" />
            </linearGradient>

            <linearGradient id="indoorEpoxyFloor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#132e48" />
                <stop offset="48%" stopColor="#0a1929" />
                <stop offset="100%" stopColor="#030811" />
            </linearGradient>

            <linearGradient id="ceilingLightCone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#bae6fd" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="floorSheenGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                <stop offset="35%" stopColor="#e0f2fe" stopOpacity="0.55" />
                <stop offset="70%" stopColor="#6ee7b7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="earthStrata" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#292524" />
                <stop offset="45%" stopColor="#1c1917" />
                <stop offset="100%" stopColor="#082f49" />
            </linearGradient>

            {/* 3D Spotlight Gradients */}
            <radialGradient id="stageFloorSpot" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a3e635" stopOpacity="0.5" />
                <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="stageBackAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#84cc16" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>

            {/* 3D Brushed & Mirror Stainless Steel */}
            <linearGradient id="stainless3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="14%" stopColor="#94a3b8" />
                <stop offset="28%" stopColor="#ffffff" />
                <stop offset="46%" stopColor="#cbd5e1" />
                <stop offset="68%" stopColor="#64748b" />
                <stop offset="86%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            <linearGradient id="stainlessDomeTop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="50%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            {/* 3D Pressurized Blue-Steel Bladder Tank */}
            <linearGradient id="bladderBlue3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1e3a8a" />
                <stop offset="24%" stopColor="#93c5fd" />
                <stop offset="48%" stopColor="#3b82f6" />
                <stop offset="78%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            {/* 3D Glossy Green Fiberglass (FRP) */}
            <linearGradient id="frp3DGreen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#052e16" />
                <stop offset="18%" stopColor="#22c55e" />
                <stop offset="32%" stopColor="#bbf7d0" />
                <stop offset="55%" stopColor="#16a34a" />
                <stop offset="82%" stopColor="#15803d" />
                <stop offset="100%" stopColor="#022c22" />
            </linearGradient>

            <linearGradient id="frpHorizontal3D" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#15803d" />
                <stop offset="28%" stopColor="#bbf7d0" />
                <stop offset="58%" stopColor="#22c55e" />
                <stop offset="88%" stopColor="#14532d" />
                <stop offset="100%" stopColor="#052e16" />
            </linearGradient>

            <linearGradient id="chromeUVBarrel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="25%" stopColor="#ffffff" />
                <stop offset="52%" stopColor="#cbd5e1" />
                <stop offset="82%" stopColor="#475569" />
                <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            {/* 3D Apple-Green Translucent PET Container & Sanitary Cap */}
            <linearGradient id="applePetBody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#14532d" stopOpacity="0.92" />
                <stop offset="16%" stopColor="#86efac" stopOpacity="0.72" />
                <stop offset="36%" stopColor="#4ade80" stopOpacity="0.44" />
                <stop offset="68%" stopColor="#22c55e" stopOpacity="0.52" />
                <stop offset="88%" stopColor="#16a34a" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#052e16" stopOpacity="0.95" />
            </linearGradient>

            <linearGradient id="applePetRib" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#052e16" stopOpacity="0.95" />
                <stop offset="22%" stopColor="#dcfce7" stopOpacity="0.82" />
                <stop offset="54%" stopColor="#4ade80" stopOpacity="0.72" />
                <stop offset="84%" stopColor="#15803d" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#052e16" stopOpacity="0.96" />
            </linearGradient>

            <linearGradient id="sanitaryCap3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0369a1" />
                <stop offset="28%" stopColor="#7dd3fc" />
                <stop offset="58%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#0c4a6e" />
            </linearGradient>

            <linearGradient id="heatSealFilm" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#65a30d" />
                <stop offset="32%" stopColor="#ecfccb" />
                <stop offset="68%" stopColor="#a3e635" />
                <stop offset="100%" stopColor="#4d7c0f" />
            </linearGradient>

            {/* 3D Liquids */}
            <linearGradient id="rawAmberWater" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#92400e" stopOpacity="0.85" />
                <stop offset="32%" stopColor="#fbbf24" stopOpacity="0.72" />
                <stop offset="70%" stopColor="#d97706" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#78350f" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id="pureWater3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0369a1" stopOpacity="0.88" />
                <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.78" />
                <stop offset="62%" stopColor="#38bdf8" stopOpacity="0.74" />
                <stop offset="100%" stopColor="#075985" stopOpacity="0.92" />
            </linearGradient>

            <linearGradient id="meniscusTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.84" />
            </linearGradient>

            <radialGradient id="uvAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.65" />
                <stop offset="55%" stopColor="#a855f7" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="badgeActive3D" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="45%" stopColor="#8DB600" />
                <stop offset="100%" stopColor="#3f6212" />
            </radialGradient>

            <radialGradient id="badgeIdle3D" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="60%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
            </radialGradient>

            <clipPath id="appleJugInteriorClip">
                <path
                    d={`M ${jugLeftX + 2} ${jugBodyTopY} L ${jugRightX - 2} ${jugBodyTopY} L ${jugRightX - 2} ${jugBottomY - 12} C ${jugRightX - 2} ${jugBottomY - 3} ${jugRightX - 14} ${jugBottomY} ${jugCx} ${jugBottomY} C ${jugLeftX + 14} ${jugBottomY} ${jugLeftX + 2} ${jugBottomY - 3} ${jugLeftX + 2} ${jugBottomY - 12} Z`}
                />
            </clipPath>
        </defs>
    );
}

export function ShowroomArchitecture3D({ lighting, parallaxX = 0, parallaxY = 0 }) {
    const wallShiftX = -parallaxX * 5;
    const wallShiftY = -parallaxY * 3;

    const ceilingFixtures = [
        { cx: 142, w: 68, spread: 118 },
        { cx: 410, w: 96, spread: 165 },
        { cx: 705, w: 96, spread: 165 },
        { cx: 1005, w: 96, spread: 165 }
    ];

    return (
        <g>
            <g transform={`translate(${wallShiftX}, ${wallShiftY})`}>
                <rect x="12" y="12" width="244" height="374" rx="12" fill="url(#outdoorSkyWall)" stroke="rgba(56, 189, 248, 0.24)" />
                <rect x="274" y="12" width="874" height="374" rx="12" fill="url(#indoorCleanWall)" stroke="rgba(52, 211, 153, 0.22)" />

                <line x1="274" y1="262" x2="1148" y2="262" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="2" />
                {[420, 565, 710, 855, 1000].map((wx) => (
                    <line key={wx} x1={wx} y1="14" x2={wx} y2="386" stroke="rgba(148, 163, 184, 0.05)" strokeWidth="1" />
                ))}

                {ceilingFixtures.map((lamp) => (
                    <g key={lamp.cx} pointerEvents="none">
                        <polygon
                            points={`${lamp.cx - lamp.w / 2},16 ${lamp.cx + lamp.w / 2},16 ${lamp.cx + lamp.spread},386 ${lamp.cx - lamp.spread},386`}
                            fill="url(#ceilingLightCone)"
                            opacity={lighting.coneOpacity}
                        />
                        <rect
                            x={lamp.cx - lamp.w / 2}
                            y="12"
                            width={lamp.w}
                            height="5"
                            rx="2"
                            fill="#334155"
                            stroke="#64748b"
                            strokeWidth="0.8"
                        />
                        <rect
                            x={lamp.cx - lamp.w / 2 + 5}
                            y="14"
                            width={lamp.w - 10}
                            height="2.6"
                            rx="1.3"
                            fill="#f0f9ff"
                            fillOpacity={Math.min(1, 0.45 + lighting.coneOpacity * 2)}
                        />
                    </g>
                ))}
            </g>

            {/* 3D Perspective Floor Decks */}
            <polygon points="12,386 256,386 242,464 12,464" fill="url(#outdoorPadGrad)" />
            <polygon points="266,386 1148,386 1148,464 252,464" fill="url(#indoorEpoxyFloor)" />
            <rect
                x="270"
                y="388"
                width="870"
                height="20"
                fill="url(#floorSheenGrad)"
                opacity={lighting.floorSheen}
                pointerEvents="none"
            />
            <line x1="12" y1="386" x2="1148" y2="386" stroke="rgba(148, 163, 184, 0.3)" strokeWidth="1.5" />
            <line x1="258" y1="418" x2="1148" y2="418" stroke="rgba(56, 189, 248, 0.08)" strokeWidth="1" />
            <line x1="255" y1="444" x2="1148" y2="444" stroke="rgba(56, 189, 248, 0.07)" strokeWidth="1" />

            {[360, 490, 620, 750, 880, 1010].map((fx, i) => (
                <line
                    key={fx}
                    x1={fx}
                    y1="386"
                    x2={fx + (i - 2.4) * 22}
                    y2="464"
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="1"
                />
            ))}

            {/* 3D Partition Wall Cutaway */}
            <rect x="255" y="12" width="11" height="374" fill="#334155" stroke="#64748b" strokeWidth="1" />
            <polygon points="266,12 276,20 276,392 266,386" fill="#1e293b" />
            <polygon points="255,386 266,386 252,464 241,464" fill="#1e293b" />

            {/* Room Zone Headers */}
            <rect x="74" y="20" width="116" height="20" rx="10" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(56, 189, 248, 0.35)" />
            <text x="132" y="33.5" textAnchor="middle" fill="#7dd3fc" fontSize="9.8" fontWeight="900" letterSpacing="1.5">
                OUTDOORS
            </text>

            <rect x="292" y="20" width="296" height="20" rx="10" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(52, 211, 153, 0.35)" />
            <text x="440" y="33.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="900" letterSpacing="1.3">
                INDOORS — PURIFICATION &amp; REFILLING
            </text>

            {/* In-Canvas Water Flow Color Key HUD */}
            <g transform="translate(612, 20)" pointerEvents="none">
                <rect x="0" y="0" width="520" height="20" rx="10" fill="rgba(2, 6, 23, 0.84)" stroke="rgba(148, 163, 184, 0.3)" />
                <text x="16" y="13.5" fill="#94a3b8" fontSize="8.5" fontWeight="900" letterSpacing="0.8">
                    FLOW KEY:
                </text>

                <circle cx="84" cy="10" r="4" fill="#f59e0b" />
                <text x="93" y="13.5" fill="#fde68a" fontSize="8.5" fontWeight="800">
                    Raw Well (1→3)
                </text>

                <text x="174" y="13.5" fill="#64748b" fontSize="9" fontWeight="900">
                    →
                </text>

                <circle cx="193" cy="10" r="4" fill="#10b981" />
                <text x="202" y="13.5" fill="#a7f3d0" fontSize="8.5" fontWeight="800">
                    Pre-Filtered (3→5)
                </text>

                <text x="296" y="13.5" fill="#64748b" fontSize="9" fontWeight="900">
                    →
                </text>

                <circle cx="315" cy="10" r="4" fill="#38bdf8" />
                <text x="324" y="13.5" fill="#bae6fd" fontSize="8.5" fontWeight="800">
                    Purified RO (5→8)
                </text>

                <line x1="418" y1="4" x2="418" y2="16" stroke="#334155" strokeWidth="1.2" />

                <circle cx="433" cy="10" r="4" fill="#ef4444" />
                <text x="442" y="13.5" fill="#fecaca" fontSize="8.5" fontWeight="800">
                    Reject / Drain
                </text>
            </g>

            {lighting.ambientShade > 0 && (
                <rect
                    x="12"
                    y="12"
                    width="1136"
                    height="452"
                    rx="12"
                    fill="#020617"
                    fillOpacity={lighting.ambientShade}
                    pointerEvents="none"
                />
            )}
        </g>
    );
}

export function FloorShadow({ cx, cy, rx, ry, opacity = 0.58 }) {
    return (
        <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="#020617"
            fillOpacity={opacity}
            pointerEvents="none"
        />
    );
}

export function StageSpotlight({ active, cx, cy, rx = 56, ry = 13, wallY = 230, wallR = 95 }) {
    if (!active) return null;
    return (
        <g pointerEvents="none">
            <circle cx={cx} cy={wallY} r={wallR} fill="url(#stageBackAura)" />
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#stageFloorSpot)" />
            <ellipse
                cx={cx}
                cy={cy}
                rx={rx * 0.82}
                ry={ry * 0.72}
                fill="none"
                stroke="#a3e635"
                strokeWidth="1.5"
                strokeOpacity="0.65"
            />
        </g>
    );
}

export function FlowChevron3D({ x, y, angle = 0, color = '#38bdf8', highlighted = false, active = true }) {
    if (!active) return null;
    const r = highlighted ? 8.5 : 7.2;
    return (
        <g transform={`translate(${x}, ${y}) rotate(${angle})`} pointerEvents="none">
            <circle cx="0.8" cy="1.6" r={r} fill="#020617" fillOpacity="0.75" />
            <circle
                cx="0"
                cy="0"
                r={r}
                fill="#061220"
                stroke={highlighted ? '#ffffff' : color}
                strokeWidth={highlighted ? 2 : 1.5}
            />
            <path
                d="M -2.6 -3.6 L 3.4 0 L -2.6 3.6"
                fill="none"
                stroke={highlighted ? '#ffffff' : color}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </g>
    );
}

export function Pipe3D({
                           d,
                           color,
                           pulseColor = '#ffffff',
                           active = true,
                           highlighted = false,
                           isPlaying = true,
                           thickness = 9.5,
                           packetDur = '2.2s',
                           packetCount = 2,
                           chevrons = []
                       }) {
    const packetIndices =
        active && isPlaying && packetCount > 0
            ? Array.from({ length: packetCount }, (_, idx) => idx)
            : [];
    const durNum = parseFloat(packetDur) || 2.2;

    return (
        <g pointerEvents="none">
            {/* Outer Illuminated Glow Halo so Pipes Stand Out Clearly Against Dark Walls */}
            {active && (
                <path
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeOpacity={highlighted ? 0.5 : 0.22}
                    strokeWidth={highlighted ? thickness + 9 : thickness + 5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            )}

            {/* Wall Drop Shadow */}
            <path
                d={d}
                transform="translate(2, 4)"
                fill="none"
                stroke="#020617"
                strokeOpacity="0.7"
                strokeWidth={thickness + 2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* 3D Metallic/Glass Conduit Outer Wall (Lighter Slate Rim so Tube Outline is Visible) */}
            <path
                d={d}
                fill="none"
                stroke={active ? (highlighted ? '#e2e8f0' : '#475569') : '#1e293b'}
                strokeOpacity={active ? (highlighted ? 0.9 : 0.75) : 0.55}
                strokeWidth={thickness + 1.2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d={d}
                fill="none"
                stroke="#0b1626"
                strokeWidth={thickness - 0.8}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Pressurized Colored Fluid Core */}
            <path
                d={d}
                fill="none"
                stroke={active ? color : '#334155'}
                strokeOpacity={active ? (highlighted ? 0.96 : 0.78) : 0.3}
                strokeWidth={Math.max(3, thickness - 2.6)}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Bright Animated Fluid Stream Dashes */}
            {active && (
                <path
                    d={d}
                    fill="none"
                    stroke={pulseColor}
                    strokeOpacity={highlighted ? 0.98 : 0.82}
                    strokeWidth={highlighted ? 3.4 : 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={
                        isPlaying
                            ? highlighted
                                ? 'flow-active-fast'
                                : 'flow-active'
                            : ''
                    }
                />
            )}

            {/* Top-Left 3D Glass Specular Reflection */}
            <path
                d={d}
                transform="translate(-0.8, -1.5)"
                fill="none"
                stroke="#ffffff"
                strokeOpacity={active ? 0.36 : 0.14}
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Gliding 3D Glowing Water Droplet Packets Along Exact Path */}
            {packetIndices.map((idx) => {
                const beginOffset = `${-((durNum / packetCount) * idx).toFixed(2)}s`;
                return (
                    <g key={idx}>
                        <circle
                            r={highlighted ? 5.2 : 4}
                            fill={color}
                            fillOpacity="0.55"
                        >
                            <animateMotion
                                dur={packetDur}
                                begin={beginOffset}
                                repeatCount="indefinite"
                                path={d}
                            />
                        </circle>
                        <circle
                            r={highlighted ? 2.8 : 2.2}
                            fill={pulseColor}
                        >
                            <animateMotion
                                dur={packetDur}
                                begin={beginOffset}
                                repeatCount="indefinite"
                                path={d}
                            />
                        </circle>
                    </g>
                );
            })}

            {/* High-Contrast Mid-Pipe Directional Chevron Badges */}
            {chevrons.map((ch, idx) => (
                <FlowChevron3D
                    key={`${ch.x}-${ch.y}-${idx}`}
                    x={ch.x}
                    y={ch.y}
                    angle={ch.angle}
                    color={color}
                    highlighted={highlighted}
                    active={active}
                />
            ))}
        </g>
    );
}

export function StepBadges3D({ activeStep, setActiveStep, jugCx }) {
    const badges = [
        { num: 1, cx: 76, cy: 106 },
        { num: 2, cx: 204, cy: 104 },
        { num: 3, cx: 400, cy: 66 },
        { num: 4, cx: 396, cy: 286 },
        { num: 5, cx: 636, cy: 70 },
        { num: 6, cx: 794, cy: 96 },
        { num: 7, cx: 915, cy: 274 },
        { num: 8, cx: jugCx - 42, cy: 148 }
    ];

    return (
        <g>
            {badges.map((b) => {
                const isSelected = activeStep === b.num;
                return (
                    <g
                        key={b.num}
                        onClick={() => setActiveStep(b.num)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Jump to Step ${b.num}: ${STAGES[b.num - 1].title}`}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setActiveStep(b.num);
                            }
                        }}
                    >
                        <circle cx={b.cx + 1} cy={b.cy + 3} r="13.5" fill="#020617" fillOpacity="0.7" />
                        {isSelected && (
                            <circle
                                cx={b.cx}
                                cy={b.cy}
                                r="17.5"
                                fill="none"
                                stroke="#a3e635"
                                strokeWidth="2.2"
                                strokeOpacity="0.85"
                            />
                        )}
                        <circle
                            cx={b.cx}
                            cy={b.cy}
                            r="13.5"
                            fill={isSelected ? 'url(#badgeActive3D)' : 'url(#badgeIdle3D)'}
                            stroke={isSelected ? '#ecfccb' : '#38bdf8'}
                            strokeWidth="1.8"
                        />
                        <text
                            x={b.cx}
                            y={b.cy + 4}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="11.5"
                            fontWeight="900"
                            fontFamily="monospace"
                            pointerEvents="none"
                        >
                            {b.num}
                        </text>
                    </g>
                );
            })}
        </g>
    );
}