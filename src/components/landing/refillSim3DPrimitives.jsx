// src/components/landing/refillSim3DPrimitives.jsx
import React from 'react';

export const STAGES = [
    {
        step: 1,
        title: 'Deepwell & Pressurized Tank',
        zone: 'Outdoors',
        shortName: '1. Deepwell',
        stageColor: 'amber',
        specs: '38–44 PSI • Submersible Intake',
        functionLabel:
            'Draws raw groundwater from the deep aquifer and cushions line pressure so the submersible pump runs smoothly without short-cycling.',
        contains: [
            'Submersible Deepwell Pump',
            'Borehole Riser & Check Valve',
            '42 PSI Butyl Diaphragm Bladder Tank',
            'Analog Pressure Switch & Gauge'
        ],
        detail:
            'Submersible pump draws groundwater from the deep aquifer into the pressurized bladder tank to maintain steady inlet pressure.'
    },
    {
        step: 2,
        title: 'Raw Water Storage Tank',
        zone: 'Outdoors',
        shortName: '2. Raw Tank',
        stageColor: 'amber',
        specs: '1,000L Buffer • Gravity + Feed Head',
        functionLabel:
            'Settles coarse sand grit, stabilizes surge volume, and feeds a continuous head of raw water through the wall bulkhead into the plant.',
        contains: [
            'Food-Grade SS304 Vertical Vessel',
            'Top Manway & Float Level Sensor',
            'External Sight-Level Tube',
            'Settled Raw Well Water Reserve'
        ],
        detail:
            'Stores pressurized well water in a stainless buffer vessel before feeding through the wall bulkhead into the purification room.'
    },
    {
        step: 3,
        title: '3 Green FRP Tanks (Sand • Carbon • Softener)',
        zone: 'Indoors',
        shortName: '3. 3x FRP Tanks',
        stageColor: 'emerald',
        specs: '3-Stage Media • Reversible Backwash',
        functionLabel:
            'Traps suspended dirt, adsorbs chlorine, odor, and organics, and exchanges hardness minerals (calcium & magnesium) to prevent RO scaling.',
        contains: [
            'Tank 1: Multimedia Silica Sand & Gravel Underbed',
            'Tank 2: Granular Activated Carbon (GAC)',
            'Tank 3: Cation Ion-Exchange Softener Resin',
            'Multi-Port Top Valves & Backwash Sight-Glass'
        ],
        detail:
            'Water filters downward through Multimedia Sand, Activated Carbon, and Softener resin. Switch to Backwash to reverse flow and flush dirt.'
    },
    {
        step: 4,
        title: 'Pre-RO Fine Filtration (4 Housings)',
        zone: 'Indoors',
        shortName: '4. Pre-RO (4x)',
        stageColor: 'emerald',
        specs: '10µm → 5µm → CB#1 → 1µm',
        functionLabel:
            'Captures fine silt, resin fines, and residual free chlorine in stepped micron stages to protect the delicate RO membrane sheets.',
        contains: [
            'Housing 1: 10µm Polypropylene Sediment',
            'Housing 2: 5µm Melt-Blown Sediment',
            'Housing 3: CTO Sintered Carbon Block #1',
            'Housing 4: 1µm Absolute Micro-Sediment'
        ],
        detail:
            'Water flows left-to-right through 10µm Sediment → 5µm Sediment → Carbon Block #1 → 1µm Sediment cartridges to protect the RO membrane.'
    },
    {
        step: 5,
        title: 'High-Pressure Pump & RO Membrane',
        zone: 'Indoors',
        shortName: '5. RO System',
        stageColor: 'cyan',
        specs: '150–165 PSI • 0.0001µm Hyper-Filtration',
        functionLabel:
            'Boosts feed pressure across semi-permeable spiral sheets to strip dissolved salts, heavy metals, bacteria, and viruses while routing brine to drain.',
        contains: [
            'Multi-Stage Stainless High-Pressure Booster Pump',
            'FRP Pressure Vessel & 0.0001µm TFC RO Membrane',
            'Pure Permeate Core Line (Forward)',
            'Brine Reject Restrictor Valve (To Drain)'
        ],
        detail:
            'Multi-stage high-pressure pump drives water across the 0.0001µm RO membrane, routing reject concentrate to drain and pure permeate forward.'
    },
    {
        step: 6,
        title: 'Purified Product Water Tank',
        zone: 'Indoors',
        shortName: '6. Product Tank',
        stageColor: 'cyan',
        specs: 'TDS ~002 PPM • Sealed SS316/304',
        functionLabel:
            'Holds purified RO permeate inside an airtight sanitary reserve ready for peak-hour bottle refilling without airborne contamination.',
        contains: [
            'Mirror-Finish Sanitary Stainless Tank',
            '0.2µm Hydrophobic Vent Breather Filter',
            'Purified Low-TDS RO Permeate Water',
            'Sanitary Bottom Discharge & Sight Glass'
        ],
        detail:
            'Stores purified RO permeate inside a sealed sanitary stainless-steel tank with a breather filter beside the refilling bay.'
    },
    {
        step: 7,
        title: 'Post-RO Polishing (2 Housings) & UV Sterilizer',
        zone: 'Indoors',
        shortName: '7. Post-RO & UV',
        stageColor: 'cyan',
        specs: 'CB#2 → 1µm → 254nm UV-C Dose',
        functionLabel:
            'Polishes final water crispness and taste, catches trace carbon fines, and irradiates water with germicidal UV-C light right before dispensing.',
        contains: [
            'Sanitary Stainless Delivery Booster Pump',
            'Coconut-Shell Sweetener Carbon Block #2',
            '1µm Final Polishing Cartridge',
            'SS316 Chamber & 254nm Quartz UV-C Lamp'
        ],
        detail:
            'Booster pump pushes pure water through Carbon Block #2 → 1µm final polisher → left-to-right through the 254nm germicidal UV barrel.'
    },
    {
        step: 8,
        title: 'Dispensing, Sanitary Cap & Heat-Seal',
        zone: 'Refilling Counter',
        shortName: '8. Fill & Seal',
        stageColor: 'cyan',
        specs: '18.9L (5-Gal) • Tamper-Evident Seal',
        functionLabel:
            'Fills sanitized 5-gallon containers inside the stainless bay, snaps on a food-grade cap, and crimps a tamper-evident heat-shrink seal.',
        contains: [
            'Solenoid Dispensing Valve & SS316 Nozzle',
            'Sanitized 5-Gal Apple-Green PET Container',
            'PE Foam-Lined Snap/Non-Spill Sanitary Cap',
            'Tamper-Evident Shrink Heat-Seal Band'
        ],
        detail:
            'Purified water streams from the overhead UV outlet into the sanitized apple-green 5-gallon container before capping and heat-sealing.'
    }
];

export const STEP_BADGE_POSITIONS = [
    { num: 1, cx: 76, cy: 100 },
    { num: 2, cx: 186, cy: 96 },
    { num: 3, cx: 400, cy: 62 },
    { num: 4, cx: 396, cy: 274 },
    { num: 5, cx: 646, cy: 62 },
    { num: 6, cx: 784, cy: 92 },
    { num: 7, cx: 915, cy: 270 },
    { num: 8, cx: 1018, cy: 146 }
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

const CEILING_FIXTURES = [
    { cx: 142, w: 68, spread: 118 },
    { cx: 410, w: 96, spread: 165 },
    { cx: 705, w: 96, spread: 165 },
    { cx: 1005, w: 96, spread: 165 }
];

const WALL_SEAMS = [420, 565, 710, 855, 1000];
const FLOOR_TILES = [360, 490, 620, 750, 880, 1010];

export function Sim3DStyles() {
    return (
        <style>{`
      @keyframes flowDashFwd {
        to { stroke-dashoffset: -28; }
      }
      @keyframes flowDashRev {
        to { stroke-dashoffset: 28; }
      }
      @keyframes streamFall {
        to { stroke-dashoffset: -18; }
      }
      @keyframes uvPulse {
        0%, 100% { opacity: 0.72; }
        50% { opacity: 1; }
      }
      @keyframes uvShimmer {
        0%, 100% { opacity: 0.35; transform: scaleX(0.98); }
        50% { opacity: 0.95; transform: scaleX(1.01); }
      }
      @keyframes bubbleRise {
        0% { transform: translate(0px, 0px) scale(0.82); opacity: 0.92; }
        50% { transform: translate(2.2px, -17px) scale(1); opacity: 0.75; }
        100% { transform: translate(-1.8px, -36px) scale(1.15); opacity: 0; }
      }
      @keyframes rippleExpand {
        0% { transform: scale(0.62); opacity: 0.95; }
        100% { transform: scale(1.52); opacity: 0.04; }
      }
      @keyframes splashCrown {
        0%, 100% { transform: translateY(0px) scale(0.85); opacity: 0.9; }
        50% { transform: translateY(-5px) scale(1.12); opacity: 0.35; }
      }
      @keyframes nozzleDrip {
        0% { transform: translateY(0px) scale(0.9); opacity: 0.95; }
        85% { opacity: 0.85; }
        100% { transform: translateY(38px) scale(0.75); opacity: 0; }
      }
      @keyframes rotorSpin {
        to { transform: rotate(360deg); }
      }
      @keyframes pumpHum {
        0%, 100% { transform: translate(0px, 0px); }
        25% { transform: translate(0.45px, -0.4px); }
        75% { transform: translate(-0.45px, 0.35px); }
      }
      @keyframes mediaChurn {
        0%, 100% { transform: translate(0px, 0px); opacity: 0.92; }
        33% { transform: translate(2.2px, -8px); opacity: 1; }
        66% { transform: translate(-2.2px, -15px); opacity: 0.7; }
      }
      @keyframes waterWaveSlosh {
        0%, 100% { transform: translateX(-2px); }
        50% { transform: translateX(2px); }
      }
      @keyframes capDropIn {
        0% { transform: translateY(-24px) scale(0.94); opacity: 0; }
        68% { transform: translateY(2.2px) scale(1.03); opacity: 1; }
        100% { transform: translateY(0px) scale(1); opacity: 1; }
      }
      @keyframes heatSealFlash {
        0% { opacity: 0; transform: scaleX(1.26); }
        42% { opacity: 1; transform: scaleX(1.04); }
        100% { opacity: 0.94; transform: scaleX(1); }
      }
      @keyframes jugSlideOutRight {
        0% { transform: translateX(0px); opacity: 1; }
        100% { transform: translateX(68px); opacity: 0; }
      }
      @keyframes jugSlideInLeft {
        0% { transform: translateX(-52px); opacity: 0; }
        100% { transform: translateX(0px); opacity: 1; }
      }
      @keyframes hoverBob {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      @keyframes badgeRingPulse {
        0%, 100% { transform: scale(0.96); opacity: 0.9; }
        50% { transform: scale(1.14); opacity: 0.35; }
      }
      .flow-active {
        stroke-dasharray: 8 20;
        animation: flowDashFwd 0.78s linear infinite;
      }
      .flow-active-fast {
        stroke-dasharray: 10 18;
        animation: flowDashFwd 0.52s linear infinite;
      }
      .flow-active-rev {
        stroke-dasharray: 9 19;
        animation: flowDashRev 0.55s linear infinite;
      }
      .stream-helical {
        stroke-dasharray: 7 11;
        animation: streamFall 0.34s linear infinite;
      }
      .uv-glow {
        animation: uvPulse 1.65s ease-in-out infinite;
      }
      .uv-shimmer {
        transform-box: fill-box;
        transform-origin: center;
        animation: uvShimmer 0.95s ease-in-out infinite;
      }
      .bubble-dot {
        animation: bubbleRise 1.85s ease-in infinite;
      }
      .splash-ripple {
        transform-box: fill-box;
        transform-origin: center;
        animation: rippleExpand 0.98s ease-out infinite;
      }
      .splash-droplet {
        transform-box: fill-box;
        transform-origin: center;
        animation: splashCrown 0.52s ease-in-out infinite;
      }
      .nozzle-drip {
        animation: nozzleDrip 1.25s ease-in infinite;
      }
      .pump-rotor {
        transform-box: fill-box;
        transform-origin: center;
        animation: rotorSpin 0.72s linear infinite;
      }
      .pump-vibrating {
        animation: pumpHum 0.16s linear infinite;
      }
      .media-grain-churn {
        animation: mediaChurn 0.9s ease-in-out infinite;
      }
      .surface-slosh {
        animation: waterWaveSlosh 2.4s ease-in-out infinite;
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
      .badge-ring-pulse {
        transform-box: fill-box;
        transform-origin: center;
        animation: badgeRingPulse 1.6s ease-in-out infinite;
      }
    `}</style>
    );
}

export function Sim3DDefs({ jugLeftX, jugRightX, jugCx, jugBodyTopY, jugBottomY }) {
    return (
        <defs>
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

            <radialGradient id="stageFloorSpot" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a3e635" stopOpacity="0.5" />
                <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="stageBackAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#84cc16" stopOpacity="0.24" />
                <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>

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

            <linearGradient id="bladderBlue3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1e3a8a" />
                <stop offset="24%" stopColor="#93c5fd" />
                <stop offset="48%" stopColor="#3b82f6" />
                <stop offset="78%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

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

            <linearGradient id="rawAmberWater" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#92400e" stopOpacity="0.88" />
                <stop offset="32%" stopColor="#fbbf24" stopOpacity="0.76" />
                <stop offset="70%" stopColor="#d97706" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#78350f" stopOpacity="0.92" />
            </linearGradient>

            <linearGradient id="pureWater3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0369a1" stopOpacity="0.9" />
                <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.82" />
                <stop offset="62%" stopColor="#38bdf8" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#075985" stopOpacity="0.94" />
            </linearGradient>

            <linearGradient id="waterStreamGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id="meniscusTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.84" />
            </linearGradient>

            <radialGradient id="uvAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.72" />
                <stop offset="55%" stopColor="#a855f7" stopOpacity="0.3" />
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
    const wallShiftX = -parallaxX * 4;
    const wallShiftY = -parallaxY * 2.5;

    return (
        <g>
            {/* Full-bleed base coat */}
            <rect x="-80" y="-60" width="1320" height="600" fill="#071929" />

            <g transform={`translate(${wallShiftX}, ${wallShiftY})`}>
                <rect x="-40" y="-20" width="300" height="410" fill="url(#outdoorSkyWall)" />
                <rect x="266" y="-20" width="940" height="410" fill="url(#indoorCleanWall)" />

                <line x1="266" y1="262" x2="1190" y2="262" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="2" />
                {WALL_SEAMS.map((wx) => (
                    <line key={wx} x1={wx} y1="20" x2={wx} y2="386" stroke="rgba(148, 163, 184, 0.05)" strokeWidth="1" />
                ))}

                {CEILING_FIXTURES.map((lamp) => (
                    <g key={lamp.cx} pointerEvents="none">
                        <polygon
                            points={`${lamp.cx - lamp.w / 2},34 ${lamp.cx + lamp.w / 2},34 ${lamp.cx + lamp.spread},386 ${lamp.cx - lamp.spread},386`}
                            fill="url(#ceilingLightCone)"
                            opacity={lighting.coneOpacity}
                        />
                        <rect
                            x={lamp.cx - lamp.w / 2}
                            y="34"
                            width={lamp.w}
                            height="5"
                            rx="2"
                            fill="#334155"
                            stroke="#64748b"
                            strokeWidth="0.8"
                        />
                        <rect
                            x={lamp.cx - lamp.w / 2 + 5}
                            y="36"
                            width={lamp.w - 10}
                            height="2.6"
                            rx="1.3"
                            fill="#f0f9ff"
                            fillOpacity={Math.min(1, 0.45 + lighting.coneOpacity * 2)}
                        />
                    </g>
                ))}
            </g>

            {/* Full-bleed Outdoor Concrete Pad & Indoor Epoxy Floor */}
            <polygon points="-40,386 256,386 242,495 -40,495" fill="url(#outdoorPadGrad)" />
            <polygon points="266,386 1200,386 1200,495 252,495" fill="url(#indoorEpoxyFloor)" />
            <rect
                x="270"
                y="388"
                width="910"
                height="20"
                fill="url(#floorSheenGrad)"
                opacity={lighting.floorSheen}
                pointerEvents="none"
            />
            <line x1="-30" y1="386" x2="1190" y2="386" stroke="rgba(148, 163, 184, 0.3)" strokeWidth="1.5" />
            <line x1="258" y1="418" x2="1190" y2="418" stroke="rgba(56, 189, 248, 0.08)" strokeWidth="1" />
            <line x1="255" y1="444" x2="1190" y2="444" stroke="rgba(56, 189, 248, 0.07)" strokeWidth="1" />

            {FLOOR_TILES.map((fx, i) => (
                <line
                    key={fx}
                    x1={fx}
                    y1="386"
                    x2={fx + (i - 2.4) * 22}
                    y2="475"
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="1"
                />
            ))}

            {/* Structural Outdoor/Indoor Partition Wall */}
            <rect x="255" y="20" width="11" height="366" fill="#334155" stroke="#64748b" strokeWidth="1" />
            <polygon points="266,20 276,30 276,392 266,386" fill="#1e293b" />
            <polygon points="255,386 266,386 252,480 241,480" fill="#1e293b" />

            {lighting.ambientShade > 0 && (
                <rect
                    x="-40"
                    y="-20"
                    width="1240"
                    height="530"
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
    const r = highlighted ? 9 : 7.6;
    return (
        <g transform={`translate(${x}, ${y}) rotate(${angle})`} pointerEvents="none">
            <circle cx="0.8" cy="1.6" r={r} fill="#020617" fillOpacity="0.75" />
            <circle
                cx="0"
                cy="0"
                r={r}
                fill="#061220"
                stroke={highlighted ? '#ffffff' : color}
                strokeWidth={highlighted ? 2.1 : 1.6}
            />
            <path
                d="M -2.8 -3.8 L 3.6 0 L -2.8 3.8"
                fill="none"
                stroke={highlighted ? '#ffffff' : color}
                strokeWidth="2.2"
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
                           reverseFlow = false,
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

    const dashClass = !isPlaying
        ? ''
        : reverseFlow
            ? 'flow-active-rev'
            : highlighted
                ? 'flow-active-fast'
                : 'flow-active';

    return (
        <g pointerEvents="none">
            {active && (
                <path
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeOpacity={highlighted ? 0.48 : 0.2}
                    strokeWidth={highlighted ? thickness + 10 : thickness + 5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            )}

            <path
                d={d}
                transform="translate(2, 4)"
                fill="none"
                stroke="#020617"
                strokeOpacity="0.72"
                strokeWidth={thickness + 2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            <path
                d={d}
                fill="none"
                stroke={active ? (highlighted ? '#e2e8f0' : '#475569') : '#1e293b'}
                strokeOpacity={active ? (highlighted ? 0.92 : 0.78) : 0.55}
                strokeWidth={thickness + 1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d={d}
                fill="none"
                stroke="#081322"
                strokeWidth={thickness - 0.6}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            <path
                d={d}
                fill="none"
                stroke={active ? color : '#334155'}
                strokeOpacity={active ? (highlighted ? 0.96 : 0.8) : 0.3}
                strokeWidth={Math.max(3.2, thickness - 2.4)}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {active && (
                <path
                    d={d}
                    fill="none"
                    stroke={pulseColor}
                    strokeOpacity={highlighted ? 0.32 : 0.18}
                    strokeWidth={Math.max(1.8, thickness - 5)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            )}

            {active && (
                <path
                    d={d}
                    fill="none"
                    stroke={pulseColor}
                    strokeOpacity={highlighted ? 0.98 : 0.82}
                    strokeWidth={highlighted ? 3.2 : 2.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={dashClass}
                />
            )}

            <path
                d={d}
                transform="translate(-0.8, -1.6)"
                fill="none"
                stroke="#ffffff"
                strokeOpacity={active ? 0.38 : 0.14}
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {packetIndices.map((idx) => {
                const beginOffset = `${-((durNum / packetCount) * idx).toFixed(2)}s`;
                const trailingOffset = `${-((durNum / packetCount) * idx + 0.09).toFixed(2)}s`;
                const motionProps = reverseFlow
                    ? { keyPoints: '1;0', keyTimes: '0;1', calcMode: 'linear' }
                    : {};

                return (
                    <g key={idx}>
                        <circle r={highlighted ? 5.4 : 4.2} fill={color} fillOpacity="0.52">
                            <animateMotion
                                dur={packetDur}
                                begin={beginOffset}
                                repeatCount="indefinite"
                                path={d}
                                {...motionProps}
                            />
                        </circle>
                        <circle r={highlighted ? 2.7 : 2.1} fill={pulseColor}>
                            <animateMotion
                                dur={packetDur}
                                begin={beginOffset}
                                repeatCount="indefinite"
                                path={d}
                                {...motionProps}
                            />
                        </circle>
                        <circle r={highlighted ? 1.6 : 1.2} fill="#ffffff" fillOpacity="0.82">
                            <animateMotion
                                dur={packetDur}
                                begin={trailingOffset}
                                repeatCount="indefinite"
                                path={d}
                                {...motionProps}
                            />
                        </circle>
                    </g>
                );
            })}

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
    return (
        <g>
            {STEP_BADGE_POSITIONS.map((b) => {
                const cx = b.num === 8 ? jugCx - 46 : b.cx;
                const cy = b.cy;
                const stage = STAGES[b.num - 1];
                const isSelected = activeStep === b.num;

                return (
                    <g
                        key={b.num}
                        onClick={() => setActiveStep(b.num)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect Step ${b.num}: ${stage.title}`}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setActiveStep(b.num);
                            }
                        }}
                    >
                        <circle cx={cx + 1.5} cy={cy + 3.2} r="17.5" fill="#020617" fillOpacity="0.78" />
                        {isSelected && (
                            <circle
                                cx={cx}
                                cy={cy}
                                r="23.5"
                                fill="none"
                                stroke="#a3e635"
                                strokeWidth="2.6"
                                className="badge-ring-pulse"
                            />
                        )}
                        <circle
                            cx={cx}
                            cy={cy}
                            r="17.5"
                            fill={isSelected ? 'url(#badgeActive3D)' : 'url(#badgeIdle3D)'}
                            stroke={isSelected ? '#ecfccb' : '#38bdf8'}
                            strokeWidth="2.2"
                        />
                        <text
                            x={cx}
                            y={cy + 5.2}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="15"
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