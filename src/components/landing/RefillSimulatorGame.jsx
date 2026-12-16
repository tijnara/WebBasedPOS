'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Droplets,
  Waves,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const STAGES = [
  {
    step: 1,
    title: 'Deepwell & Pressurized Tank',
    zone: 'Outdoors',
    shortName: '1. Deepwell',
    detail: 'Submersible pump draws groundwater into the pressurized bladder tank to maintain steady inlet pressure.'
  },
  {
    step: 2,
    title: 'Raw Water Storage Tank',
    zone: 'Outdoors',
    shortName: '2. Raw Tank',
    detail: 'Stores pressurized well water as a buffer supply before feeding the indoor purification rack.'
  },
  {
    step: 3,
    title: '3 Green FRP Tanks (Sand • Carbon • Softener)',
    zone: 'Indoors',
    shortName: '3. 3x FRP Tanks',
    detail: 'Removes suspended mud/rust (Sand), adsorbs chlorine/odor (Carbon), and removes hardness minerals (Softener). Use Backwash to flush trapped dirt.'
  },
  {
    step: 4,
    title: 'Pre-RO Fine Filtration (4 Housings)',
    zone: 'Indoors',
    shortName: '4. Pre-RO (4x)',
    detail: 'Water flows sequentially through 10µm Sediment → 5µm Sediment → Carbon Block #1 → 1µm Sediment #1 to protect the RO membrane.'
  },
  {
    step: 5,
    title: 'High-Pressure Pump & RO Membrane',
    zone: 'Indoors',
    shortName: '5. RO System',
    detail: 'Forces water through a 0.0001µm semi-permeable membrane, sending dissolved solids (Reject) to drain and pure permeate forward.'
  },
  {
    step: 6,
    title: 'Purified Product Water Tank',
    zone: 'Indoors',
    shortName: '6. Product Tank',
    detail: 'Stores high-purity RO permeate right beside the refilling counter, ready for final polishing and dispensing.'
  },
  {
    step: 7,
    title: 'Post-RO Polishing (2 Housings) & UV Sterilizer',
    zone: 'Indoors',
    shortName: '7. Post-RO & UV',
    detail: 'Booster pump pushes product water through Carbon Block #2 → 1µm polisher → germicidal UV chamber for final disinfection.'
  },
  {
    step: 8,
    title: 'Product Hose & Apple Green 5-Gallon Container',
    zone: 'Refilling Counter',
    shortName: '8. Apple Green Jug',
    detail: 'Crystal-clear, 002 PPM purified water fills your sanitized apple green round 5-gallon container.'
  }
];

function CylinderShading({ x, y, width, height, radius = 10, highlightOpacity = 0.28 }) {
  const hlWidth = Math.max(4, width * 0.16);
  const hlX = x + width * 0.22;
  const shadowWidth = Math.max(5, width * 0.22);
  const shadowX = x + width - shadowWidth;

  return (
      <g pointerEvents="none">
        <rect
            x={hlX}
            y={y + 4}
            width={hlWidth}
            height={Math.max(8, height - 8)}
            rx={Math.min(radius, hlWidth / 2)}
            fill="#ffffff"
            fillOpacity={highlightOpacity}
        />
        <rect
            x={shadowX}
            y={y + 2}
            width={shadowWidth}
            height={Math.max(8, height - 4)}
            rx={Math.min(radius, shadowWidth / 2)}
            fill="#020617"
            fillOpacity="0.34"
        />
      </g>
  );
}

function FloorShadow({ cx, cy, rx, ry }) {
  return (
      <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="#020617"
          fillOpacity="0.52"
          pointerEvents="none"
      />
  );
}

export default function RefillSimulatorGame({
                                              darkMode = true,
                                              stationName = 'SEASIDE',
                                              tdsLabel = 'TDS: 002 PPM'
                                            }) {
  const [activeStep, setActiveStep] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [valveMode, setValveMode] = useState('service'); // 'service' | 'backwash' | 'rinse'
  const [jugFill, setJugFill] = useState(42);
  // dirtLevel: 0 = 100% clean, 100 = 0% clean
  const [dirtLevel, setDirtLevel] = useState(18);

  useEffect(() => {
    if (!isPlaying) return undefined;

    const timer = setInterval(() => {
      if (valveMode === 'service') {
        setJugFill((prev) => (prev >= 100 ? 15 : +(prev + 1.1).toFixed(1)));
        setDirtLevel((prev) => Math.min(75, +(prev + 0.08).toFixed(2)));
      } else {
        const flushRate = valveMode === 'backwash' ? 2.4 : 1.5;
        setDirtLevel((prev) => Math.max(0, +(prev - flushRate).toFixed(1)));
      }
    }, 120);

    return () => clearInterval(timer);
  }, [isPlaying, valveMode]);

  useEffect(() => {
    if (!isPlaying || valveMode !== 'service') return undefined;

    const tourTimer = setInterval(() => {
      setActiveStep((prev) => (prev >= 8 ? 1 : prev + 1));
    }, 3600);

    return () => clearInterval(tourTimer);
  }, [isPlaying, valveMode]);

  const handleReset = useCallback(() => {
    setActiveStep(1);
    setValveMode('service');
    setJugFill(20);
    setDirtLevel(18);
    setIsPlaying(true);
  }, []);

  const currentStage = STAGES[activeStep - 1] || STAGES[0];
  const isBackwashing = valveMode === 'backwash' || valveMode === 'rinse';
  const cleanlinessPct = Math.round(100 - dirtLevel);

  const pipeBase = darkMode ? '#1e293b' : '#cbd5e1';
  const rawPipe = '#f59e0b';
  const filteredPipe = '#10b981';
  const purePipe = '#38bdf8';
  const drainPipe = '#ef4444';

  const getBadgeStyle = (stepNum) => {
    const isSelected = activeStep === stepNum;
    return {
      fill: isSelected ? '#8DB600' : darkMode ? '#0f172a' : '#ffffff',
      stroke: isSelected ? '#d9f99d' : '#38bdf8',
      text: isSelected ? '#ffffff' : darkMode ? '#f8fafc' : '#0f172a'
    };
  };

  // Fuller apple green container centered around x = 1044, sitting on deck y = 396
  const jugCx = 1044;
  const jugLeftX = 996;
  const jugRightX = 1092;
  const jugWidth = jugRightX - jugLeftX; // 96px
  const jugBottomY = 396;
  const jugBodyTopY = 266;
  const jugBodyHeight = jugBottomY - jugBodyTopY; // 130px
  const jugWaterHeight = (jugBodyHeight * jugFill) / 100;
  const jugWaterTopY = jugBottomY - jugWaterHeight;

  return (
      <div
          className={`w-full h-full rounded-3xl border shadow-xl overflow-hidden flex flex-col justify-between p-3 sm:p-5 select-none transition-colors ${
              darkMode
                  ? 'bg-slate-900/95 border-sky-400/20 text-slate-100'
                  : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
      >
        {/* Top Header */}
        <div className="flex items-start sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-white/10">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#6b8e00] dark:text-[#a3d100] truncate">
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
              {stationName} • {currentStage.zone}
            </span>
            </div>
            <h3 className="text-xs sm:text-base font-black leading-snug line-clamp-2 sm:line-clamp-1">
              Step {currentStage.step}: {currentStage.title}
            </h3>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[9.5px] sm:text-[10px] font-mono font-bold transition-colors whitespace-nowrap ${
                  isBackwashing
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/35'
                      : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25'
              }`}
          >
            <Droplets className="w-3 h-3 shrink-0" />
            <span>{isBackwashing ? valveMode.toUpperCase() : tdsLabel}</span>
          </span>

            <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title={isPlaying ? 'Pause simulation' : 'Play simulation'}
                aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
                type="button"
                onClick={handleReset}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Reset simulation"
                aria-label="Reset simulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive 3D-Shaded SVG Station Canvas */}
        <div className="relative flex-1 min-h-[225px] sm:min-h-[290px] my-1.5 sm:my-2 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-gradient-to-b from-slate-950 via-[#071324] to-slate-950">
          <style>{`
          @keyframes flowDash {
            to { stroke-dashoffset: -24; }
          }
          @keyframes uvPulse {
            0%, 100% { opacity: 0.65; }
            50% { opacity: 1; }
          }
          @keyframes bubbleRise {
            0% { transform: translateY(0px); opacity: 0.85; }
            100% { transform: translateY(-28px); opacity: 0; }
          }
          .flow-active {
            stroke-dasharray: 6 6;
            animation: flowDash 0.95s linear infinite;
          }
          .uv-glow {
            animation: uvPulse 1.8s ease-in-out infinite;
          }
          .bubble-dot {
            animation: bubbleRise 2.2s ease-in infinite;
          }
        `}</style>

          <svg viewBox="0 0 1120 460" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            <defs>
              <pattern id="stationGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(148, 163, 184, 0.06)" strokeWidth="1" />
              </pattern>

              <linearGradient id="floorDeckGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0.88" />
              </linearGradient>

              <linearGradient id="steelTank" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="26%" stopColor="#f1f5f9" />
                <stop offset="56%" stopColor="#cbd5e1" />
                <stop offset="84%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>

              <linearGradient id="frpGreen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#14532d" />
                <stop offset="28%" stopColor="#86efac" />
                <stop offset="60%" stopColor="#22c55e" />
                <stop offset="86%" stopColor="#15803d" />
                <stop offset="100%" stopColor="#052e16" />
              </linearGradient>

              <linearGradient id="appleGreenJug" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#16a34a" stopOpacity="0.86" />
                <stop offset="20%" stopColor="#86efac" stopOpacity="0.72" />
                <stop offset="48%" stopColor="#4ade80" stopOpacity="0.48" />
                <stop offset="80%" stopColor="#22c55e" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#15803d" stopOpacity="0.92" />
              </linearGradient>

              <linearGradient id="appleGreenRib" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#15803d" stopOpacity="0.92" />
                <stop offset="25%" stopColor="#bbf7d0" stopOpacity="0.75" />
                <stop offset="65%" stopColor="#22c55e" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#14532d" stopOpacity="0.95" />
              </linearGradient>

              <linearGradient id="pureWaterFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.92" />
              </linearGradient>

              <radialGradient id="uvAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#c084fc" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </radialGradient>

              <clipPath id="appleJugBodyClip">
                <path
                    d={`M ${jugLeftX + 1} ${jugBodyTopY} L ${jugRightX - 1} ${jugBodyTopY} L ${jugRightX - 1} ${jugBottomY - 12} C ${jugRightX - 1} ${jugBottomY - 4} ${jugRightX - 13} ${jugBottomY} ${jugCx} ${jugBottomY} C ${jugLeftX + 13} ${jugBottomY} ${jugLeftX + 1} ${jugBottomY - 4} ${jugLeftX + 1} ${jugBottomY - 12} Z`}
                />
              </clipPath>

              <marker id="arrowBlue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrowAmber" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="arrowRed" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
              </marker>
              <marker id="arrowGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>

            <rect width="1120" height="460" fill="url(#stationGrid)" />

            {/* Perspective Station Floor Deck */}
            <polygon points="14,398 1106,398 1106,446 14,446" fill="url(#floorDeckGrad)" />
            <line x1="14" y1="398" x2="1106" y2="398" stroke="rgba(148, 163, 184, 0.22)" strokeWidth="1.5" />

            {/* Zone Divider: Outdoors vs Indoors */}
            <rect x="14" y="14" width="236" height="384" rx="16" fill="rgba(14, 165, 233, 0.05)" stroke="rgba(56, 189, 248, 0.22)" />
            <text x="132" y="36" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800" letterSpacing="1.5">
              OUTDOORS
            </text>

            <line x1="262" y1="18" x2="262" y2="394" stroke="#475569" strokeWidth="3" strokeDasharray="8 6" />

            <rect x="274" y="14" width="832" height="384" rx="16" fill="rgba(16, 185, 129, 0.04)" stroke="rgba(52, 211, 153, 0.22)" />
            <text x="690" y="36" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="800" letterSpacing="1.5">
              INDOORS — PURIFICATION &amp; REFILLING ROOM
            </text>

            {/* Ground Contact Shadows */}
            <FloorShadow cx="76" cy="405" rx="32" ry="6" />
            <FloorShadow cx="180" cy="376" rx="42" ry="7" />
            <FloorShadow cx="380" cy="392" rx="76" ry="7" />
            <FloorShadow cx="625" cy="400" rx="22" ry="5" />
            <FloorShadow cx="746" cy="376" rx="42" ry="7" />
            <FloorShadow cx="848" cy="392" rx="44" ry="7" />
            <FloorShadow cx={jugCx} cy="400" rx="56" ry="6.5" />

            {/* ==================== PIPING NETWORK ==================== */}
            <path d="M 76 165 L 76 112 L 178 112 L 178 125" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 214 335 L 295 335 L 295 95 L 330 95" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 415 245 L 415 395 L 485 395" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 455 110 L 485 110 L 485 275 L 325 275 L 325 292" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 455 320 L 515 320 L 515 132 L 545 132" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 625 146 L 625 395" fill="none" stroke={pipeBase} strokeWidth="5" strokeLinejoin="round" />
            <path d="M 682 125 L 745 125 L 745 122" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 780 335 L 810 335 L 810 320 L 815 320" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d="M 875 320 L 892 320 L 892 170" fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />
            <path d={`M 945 158 L 965 158 L 965 112 L ${jugCx} 112 L ${jugCx} 176`} fill="none" stroke={pipeBase} strokeWidth="6" strokeLinejoin="round" />

            {/* 1 -> 2: Deepwell Pressurized Tank to Raw Tank */}
            <path
                d="M 76 165 L 76 112 L 178 112 L 178 125"
                fill="none"
                stroke={rawPipe}
                strokeWidth="3"
                strokeLinejoin="round"
                markerEnd="url(#arrowAmber)"
                className={isPlaying ? 'flow-active' : ''}
            />

            {/* 2 -> 3: Raw Tank through wall to 3 Green FRP Tanks */}
            <path
                d="M 214 335 L 295 335 L 295 95 L 330 95"
                fill="none"
                stroke={rawPipe}
                strokeWidth="3"
                strokeLinejoin="round"
                markerEnd="url(#arrowAmber)"
                className={isPlaying ? 'flow-active' : ''}
            />

            {/* Backwash Drain Branch from FRP Tanks */}
            <path
                d="M 415 245 L 415 395 L 485 395"
                fill="none"
                stroke={isBackwashing ? drainPipe : '#475569'}
                strokeWidth="3"
                strokeLinejoin="round"
                markerEnd={isBackwashing ? 'url(#arrowRed)' : undefined}
                className={isPlaying && isBackwashing ? 'flow-active' : ''}
            />

            {/* 3 -> 4: FRP Tanks to Pre-RO 4-Filter Bank */}
            {!isBackwashing && (
                <path
                    d="M 455 110 L 485 110 L 485 275 L 325 275 L 325 292"
                    fill="none"
                    stroke={filteredPipe}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    markerEnd="url(#arrowGreen)"
                    className={isPlaying ? 'flow-active' : ''}
                />
            )}

            {/* 4 -> 5: Pre-RO 4-Filter Bank to RO Membrane */}
            {!isBackwashing && (
                <path
                    d="M 455 320 L 515 320 L 515 132 L 545 132"
                    fill="none"
                    stroke={filteredPipe}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    markerEnd="url(#arrowGreen)"
                    className={isPlaying ? 'flow-active' : ''}
                />
            )}

            {/* 5 -> Drain: RO Reject Concentrate */}
            {!isBackwashing && (
                <path
                    d="M 625 146 L 625 395"
                    fill="none"
                    stroke={drainPipe}
                    strokeWidth="2.5"
                    markerEnd="url(#arrowRed)"
                    className={isPlaying ? 'flow-active' : ''}
                />
            )}

            {/* 5 -> 6: RO Permeate to Indoor Product Water Tank */}
            {!isBackwashing && (
                <path
                    d="M 682 125 L 745 125 L 745 122"
                    fill="none"
                    stroke={purePipe}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    markerEnd="url(#arrowBlue)"
                    className={isPlaying ? 'flow-active' : ''}
                />
            )}

            {/* 6 -> 7 -> 8: Product Tank -> 2 Post-RO Housings -> UV -> Dispensing Hose */}
            {!isBackwashing && (
                <>
                  <path
                      d="M 780 335 L 810 335 L 810 320 L 815 320"
                      fill="none"
                      stroke={purePipe}
                      strokeWidth="3"
                      strokeLinejoin="round"
                      markerEnd="url(#arrowBlue)"
                      className={isPlaying ? 'flow-active' : ''}
                  />
                  <path
                      d="M 875 320 L 892 320 L 892 170"
                      fill="none"
                      stroke={purePipe}
                      strokeWidth="3"
                      strokeLinejoin="round"
                      markerEnd="url(#arrowBlue)"
                      className={isPlaying ? 'flow-active' : ''}
                  />
                  <path
                      d={`M 945 158 L 965 158 L 965 112 L ${jugCx} 112 L ${jugCx} 176`}
                      fill="none"
                      stroke={purePipe}
                      strokeWidth="3"
                      strokeLinejoin="round"
                      markerEnd="url(#arrowBlue)"
                      className={isPlaying ? 'flow-active' : ''}
                  />
                </>
            )}

            {/* ==================== STEP 1: DEEPWELL PRESSURIZED TANK ==================== */}
            <g onClick={() => setActiveStep(1)} className="cursor-pointer">
              {activeStep === 1 && (
                  <rect x="42" y="96" width="68" height="318" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x="52" y="340" width="48" height="65" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
              <rect x="58" y="352" width="36" height="42" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              <line x1="62" y1="365" x2="90" y2="365" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.7" />
              <line x1="62" y1="375" x2="90" y2="375" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.7" />
              <rect x="48" y="336" width="56" height="6" rx="2" fill="#334155" />
              <rect x="74" y="275" width="4" height="62" fill="#d97706" />

              <rect x="58" y="260" width="36" height="15" rx="3" fill="#334155" />
              <rect
                  x="54"
                  y="165"
                  width="44"
                  height="100"
                  rx="14"
                  fill="url(#steelTank)"
                  stroke={activeStep === 1 ? '#8DB600' : '#64748b'}
                  strokeWidth={activeStep === 1 ? '2.5' : '1.5'}
              />
              <CylinderShading x={54} y={165} width={44} height={100} radius={10} highlightOpacity={0.28} />
              <rect x="56" y="206" width="40" height="22" rx="4" fill="rgba(15, 23, 42, 0.72)" />
              <text x="76" y="216" textAnchor="middle" fill="#f8fafc" fontSize="6.5" fontWeight="900" letterSpacing="0.4">
                BLADDER
              </text>
              <text x="76" y="225" textAnchor="middle" fill="#94a3b8" fontSize="6" fontWeight="800">
                PRESSURE
              </text>

              <rect x="74" y="142" width="4" height="10" fill="#64748b" />
              <circle cx="76" cy="136" r="9" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="76" y1="136" x2="81" y2="132" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="76" cy="136" r="1.5" fill="#1e293b" />
              <text x="76" y="153" textAnchor="middle" fill="#f59e0b" fontSize="6.5" fontWeight="800" fontFamily="monospace">
                35 PSI
              </text>

              <text x="76" y="292" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="800">
                Deepwell Pump
              </text>
              <text x="76" y="303" textAnchor="middle" fill="#64748b" fontSize="7.5" fontWeight="700">
                &amp; Bladder Tank
              </text>
            </g>

            {/* ==================== STEP 2: RAW WATER STORAGE TANK ==================== */}
            <g onClick={() => setActiveStep(2)} className="cursor-pointer">
              {activeStep === 2 && (
                  <rect x="136" y="96" width="88" height="284" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x="152" y="338" width="56" height="14" rx="3" fill="#334155" />
              <rect
                  x="146"
                  y="135"
                  width="68"
                  height="205"
                  rx="12"
                  fill="url(#steelTank)"
                  stroke={activeStep === 2 ? '#8DB600' : '#64748b'}
                  strokeWidth={activeStep === 2 ? '2.5' : '1.5'}
              />
              <rect x="148" y="195" width="64" height="143" rx="10" fill="#d97706" fillOpacity="0.45" />
              <CylinderShading x={146} y={135} width={68} height={205} radius={10} highlightOpacity={0.25} />
              <rect x="166" y="125" width="28" height="12" rx="4" fill="#475569" stroke="#64748b" strokeWidth="1" />

              <rect x="204" y="160" width="6" height="150" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
              <rect x="205" y="188" width="4" height="120" rx="2" fill="#f59e0b" fillOpacity="0.8" />

              <rect x="151" y="222" width="52" height="26" rx="5" fill="rgba(15, 23, 42, 0.76)" />
              <text x="177" y="234" textAnchor="middle" fill="#f8fafc" fontSize="7.5" fontWeight="900" letterSpacing="0.6">
                RAW WATER
              </text>
              <text x="177" y="244" textAnchor="middle" fill="#fcd34d" fontSize="6.5" fontWeight="800">
                BUFFER TANK
              </text>
              <text x="180" y="368" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="800">
                Raw Water Tank
              </text>
            </g>

            {/* ==================== STEP 3: 3 GREEN FRP TANKS & BACKWASH ==================== */}
            <g onClick={() => setActiveStep(3)} className="cursor-pointer">
              {activeStep === 3 && (
                  <rect x="312" y="42" width="220" height="384" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <path d="M 320 83 L 450 83" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />

              {[
                { x: 325, label: 'Sand', media: '#d97706' },
                { x: 372, label: 'Carbon', media: '#1e293b' },
                { x: 419, label: 'Softener', media: '#eab308' }
              ].map((tank) => (
                  <g key={tank.label}>
                    <rect x={tank.x + 8} y="76" width="20" height="14" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                    <rect x={tank.x + 13} y="71" width="10" height="6" rx="1.5" fill={isBackwashing ? '#f59e0b' : '#10b981'} />
                    <rect x={tank.x + 4} y="235" width="28" height="10" rx="2" fill="#1e293b" />
                    <rect
                        x={tank.x}
                        y="90"
                        width="36"
                        height="145"
                        rx="10"
                        fill="url(#frpGreen)"
                        stroke={activeStep === 3 ? '#8DB600' : '#22c55e'}
                        strokeWidth={activeStep === 3 ? '2.5' : '1.2'}
                    />
                    <rect
                        x={tank.x + 7}
                        y="114"
                        width="22"
                        height="112"
                        rx="6"
                        fill={tank.media}
                        fillOpacity="0.88"
                        stroke="rgba(255,255,255,0.35)"
                        strokeWidth="1"
                    />
                    <rect
                        x={tank.x + 7}
                        y="114"
                        width="22"
                        height={(112 * dirtLevel) / 100}
                        rx="4"
                        fill="#78350f"
                        fillOpacity="0.55"
                    />
                    <CylinderShading x={tank.x} y={90} width={36} height={145} radius={8} highlightOpacity={0.22} />
                    <text x={tank.x + 18} y="258" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="800">
                      {tank.label}
                    </text>
                  </g>
              ))}

              <rect x="485" y="383" width="34" height="22" rx="5" fill="#0f172a" stroke={isBackwashing ? '#ef4444' : '#475569'} strokeWidth="2" />
              <rect
                  x="489"
                  y="387"
                  width="26"
                  height="14"
                  rx="3"
                  fill={isBackwashing ? '#b45309' : '#0284c7'}
                  fillOpacity={isBackwashing ? '0.9' : '0.35'}
              />
              <text x="502" y="418" textAnchor="middle" fill={isBackwashing ? '#ef4444' : '#94a3b8'} fontSize="7.5" fontWeight="800">
                Drain Sight-Glass
              </text>
              <text x="395" y="48" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800">
                3 Green FRP Tanks (Sand • Carbon • Softener)
              </text>
            </g>

            {/* ==================== STEP 4: PRE-RO 4-FILTER BANK ==================== */}
            <g onClick={() => setActiveStep(4)} className="cursor-pointer">
              {activeStep === 4 && (
                  <rect x="306" y="254" width="152" height="158" rx="14" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x="310" y="286" width="140" height="8" rx="2" fill="#334155" />

              {[
                { x: 315, tag: '10µm', fill: '#f8fafc' },
                { x: 350, tag: '5µm', fill: '#f1f5f9' },
                { x: 385, tag: 'CB#1', fill: '#1e293b' },
                { x: 420, tag: '1µm', fill: '#e2e8f0' }
              ].map((f) => (
                  <g key={f.tag + f.x}>
                    <rect x={f.x} y="292" width="30" height="10" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                    <rect
                        x={f.x + 2}
                        y="300"
                        width="26"
                        height="72"
                        rx="6"
                        fill="url(#frpGreen)"
                        stroke={activeStep === 4 ? '#8DB600' : '#4ade80'}
                        strokeWidth={activeStep === 4 ? '2.2' : '1.2'}
                    />
                    <rect x={f.x + 7} y="308" width="16" height="54" rx="3" fill={f.fill} stroke="rgba(0,0,0,0.2)" strokeWidth="0.5" />
                    <CylinderShading x={f.x + 2} y={300} width={26} height={72} radius={5} highlightOpacity={0.22} />
                    <text x={f.x + 15} y="384" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="800">
                      {f.tag}
                    </text>
                  </g>
              ))}

              <text x="380" y="402" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="800">
                Pre-RO 4-Filter Bank
              </text>
            </g>

            {/* ==================== STEP 5: RO MEMBRANE VESSEL ==================== */}
            <g onClick={() => setActiveStep(5)} className="cursor-pointer">
              {activeStep === 5 && (
                  <rect x="515" y="86" width="180" height="104" rx="14" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x="525" y="118" width="24" height="30" rx="3" fill="#334155" stroke="#475569" strokeWidth="1" />
              <rect x="521" y="121" width="5" height="24" rx="1" fill="#1e293b" />
              <rect x="549" y="122" width="22" height="22" rx="2" fill="url(#steelTank)" stroke="#64748b" strokeWidth="1" />
              <rect x="523" y="148" width="48" height="6" rx="1" fill="#1e293b" />

              <circle cx="560" cy="110" r="7" fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" />
              <line x1="560" y1="110" x2="564" y2="107" stroke="#ef4444" strokeWidth="1.2" />

              <rect x="590" y="144" width="10" height="12" fill="#334155" />
              <rect x="655" y="144" width="10" height="12" fill="#334155" />

              <rect
                  x="580"
                  y="114"
                  width="102"
                  height="32"
                  rx="10"
                  fill="url(#frpGreen)"
                  stroke={activeStep === 5 ? '#8DB600' : '#22c55e'}
                  strokeWidth={activeStep === 5 ? '2.5' : '1.5'}
              />
              <rect x="575" y="112" width="7" height="36" rx="2" fill="#1e293b" />
              <rect x="680" y="112" width="7" height="36" rx="2" fill="#1e293b" />

              <rect x="594" y="125" width="80" height="10" rx="3" fill="rgba(15, 23, 42, 0.72)" />
              <rect x="582" y="117" width="98" height="4" rx="2" fill="#ffffff" fillOpacity="0.24" pointerEvents="none" />
              <text x="634" y="132.5" textAnchor="middle" fill="#e0f2fe" fontSize="6.8" fontWeight="900" letterSpacing="0.3">
                0.0001µm RO Membrane
              </text>

              <rect x="593" y="258" width="64" height="16" rx="4" fill="rgba(15, 23, 42, 0.85)" />
              <text x="625" y="269" textAnchor="middle" fill="#fca5a5" fontSize="7.5" fontWeight="800">
                RO Reject Drain
              </text>
              <text x="610" y="98" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="800">
                HP Pump &amp; RO Membrane
              </text>
            </g>

            {/* ==================== STEP 6: PURIFIED PRODUCT TANK ==================== */}
            <g onClick={() => setActiveStep(6)} className="cursor-pointer">
              {activeStep === 6 && (
                  <rect x="702" y="96" width="88" height="284" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x="718" y="338" width="56" height="14" rx="3" fill="#334155" />
              <rect
                  x="712"
                  y="135"
                  width="68"
                  height="205"
                  rx="12"
                  fill="url(#steelTank)"
                  stroke={activeStep === 6 ? '#8DB600' : '#64748b'}
                  strokeWidth={activeStep === 6 ? '2.5' : '1.5'}
              />
              <rect x="714" y="185" width="64" height="153" rx="10" fill="url(#pureWaterFill)" fillOpacity="0.72" />
              <CylinderShading x={712} y={135} width={68} height={205} radius={10} highlightOpacity={0.25} />
              <rect x="740" y="122" width="12" height="14" rx="2" fill="#94a3b8" stroke="#475569" strokeWidth="1" />

              <rect x="704" y="160" width="6" height="150" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
              <rect x="705" y="175" width="4" height="133" rx="2" fill="url(#pureWaterFill)" />

              <rect x="717" y="222" width="58" height="26" rx="5" fill="rgba(15, 23, 42, 0.78)" />
              <text x="746" y="234" textAnchor="middle" fill="#f8fafc" fontSize="7.5" fontWeight="900" letterSpacing="0.6">
                PRODUCT TANK
              </text>
              <text x="746" y="244" textAnchor="middle" fill="#7dd3fc" fontSize="6.5" fontWeight="800">
                PURIFIED RO WATER
              </text>
              <text x="746" y="368" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="800">
                Product Water Tank
              </text>
            </g>

            {/* ==================== STEP 7: POST-RO 2-FILTER BANK & UV STERILIZER ==================== */}
            <g onClick={() => setActiveStep(7)} className="cursor-pointer">
              {activeStep === 7 && (
                  <rect x="794" y="130" width="162" height="280" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <ellipse
                  cx="892"
                  cy="158"
                  rx="58"
                  ry="20"
                  fill="url(#uvAura)"
                  className={!isBackwashing && isPlaying ? 'uv-glow' : ''}
              />

              <rect x="788" y="325" width="20" height="20" rx="3" fill="#334155" stroke="#475569" strokeWidth="1" />

              <rect x="840" y="146" width="105" height="24" rx="6" fill="url(#steelTank)" stroke={activeStep === 7 ? '#a855f7' : '#c084fc'} strokeWidth="1.5" />
              <rect x="834" y="148" width="6" height="20" rx="1" fill="#1e293b" />
              <rect x="945" y="148" width="6" height="20" rx="1" fill="#1e293b" />
              <rect
                  x="846"
                  y="151"
                  width="93"
                  height="14"
                  rx="4"
                  fill="#a855f7"
                  fillOpacity={isBackwashing ? '0.2' : '0.88'}
                  stroke="#d8b4fe"
                  strokeWidth="1"
                  className={!isBackwashing && isPlaying ? 'uv-glow' : ''}
              />
              <text x="892" y="139" textAnchor="middle" fill="#d8b4fe" fontSize="7.5" fontWeight="800">
                UV Sterilizer (254nm)
              </text>

              <rect x="815" y="286" width="65" height="8" rx="2" fill="#334155" />

              {[
                { x: 818, tag: 'CB#2', fill: '#1e293b' },
                { x: 854, tag: '1µm', fill: '#f8fafc' }
              ].map((f, idx) => (
                  <g key={`${f.tag}-${idx}`}>
                    <rect x={f.x} y="292" width="30" height="10" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                    <rect
                        x={f.x + 2}
                        y="300"
                        width="26"
                        height="72"
                        rx="6"
                        fill="url(#frpGreen)"
                        stroke={activeStep === 7 ? '#8DB600' : '#4ade80'}
                        strokeWidth={activeStep === 7 ? '2.2' : '1.2'}
                    />
                    <rect x={f.x + 7} y="308" width="16" height="54" rx="3" fill={f.fill} stroke="rgba(0,0,0,0.2)" strokeWidth="0.5" />
                    <CylinderShading x={f.x + 2} y={300} width={26} height={72} radius={5} highlightOpacity={0.22} />
                    <text x={f.x + 15} y="384" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="800">
                      {f.tag}
                    </text>
                  </g>
              ))}

              <text x="848" y="402" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="800">
                Post-RO (2x) &amp; UV
              </text>
            </g>

            {/* ==================== STEP 8: FULLER APPLE GREEN ROUND 5-GALLON CONTAINER ==================== */}
            <g onClick={() => setActiveStep(8)} className="cursor-pointer">
              {activeStep === 8 && (
                  <rect x="976" y="138" width="134" height="284" rx="16" fill="rgba(141, 182, 0, 0.12)" stroke="#8DB600" strokeWidth="2" strokeDasharray="4 4" />
              )}

              <rect x={jugCx - 4} y="176" width="8" height="10" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
              {!isBackwashing && isPlaying && (
                  <>
                    <rect
                        x={jugCx - 2}
                        y="186"
                        width="4"
                        height={Math.max(0, jugWaterTopY - 186)}
                        fill="url(#pureWaterFill)"
                        fillOpacity="0.92"
                    />
                    <ellipse
                        cx={jugCx}
                        cy={jugWaterTopY}
                        rx="15"
                        ry="3"
                        fill="#e0f2fe"
                        fillOpacity="0.88"
                    />
                  </>
              )}

              <rect x={jugCx - 11} y="192" width="22" height="34" rx="3" fill="url(#appleGreenJug)" stroke="#4ade80" strokeWidth="1.2" />
              <rect x={jugCx - 13} y="190" width="26" height="5" rx="2" fill="url(#appleGreenRib)" stroke="#86efac" strokeWidth="0.9" />
              <line x1={jugCx - 11} y1="201" x2={jugCx + 11} y2="201" stroke="#14532d" strokeWidth="1.4" />
              <line x1={jugCx - 10} y1="206" x2={jugCx + 10} y2="206" stroke="#bbf7d0" strokeWidth="0.8" strokeOpacity="0.7" />

              <path
                  d={`M ${jugCx - 11} 226 C ${jugCx - 20} 238, ${jugLeftX + 10} 242, ${jugLeftX} 251 C ${jugCx - 22} 245, ${jugCx + 22} 245, ${jugRightX} 251 C ${jugRightX - 10} 242, ${jugCx + 20} 238, ${jugCx + 11} 226 Z`}
                  fill="url(#appleGreenJug)"
                  stroke="#4ade80"
                  strokeWidth="1.2"
              />
              <rect
                  x={jugLeftX - 9}
                  y="250"
                  width={jugWidth + 18}
                  height="17"
                  rx="8.5"
                  fill="url(#appleGreenRib)"
                  stroke={activeStep === 8 ? '#8DB600' : '#4ade80'}
                  strokeWidth={activeStep === 8 ? '2.2' : '1.3'}
              />

              <path
                  d={`M ${jugLeftX} ${jugBodyTopY} L ${jugRightX} ${jugBodyTopY} L ${jugRightX} ${jugBottomY - 12} C ${jugRightX} ${jugBottomY - 4} ${jugRightX - 12} ${jugBottomY} ${jugCx} ${jugBottomY} C ${jugLeftX + 12} ${jugBottomY} ${jugLeftX} ${jugBottomY - 4} ${jugLeftX} ${jugBottomY - 12} Z`}
                  fill="url(#appleGreenJug)"
                  stroke={activeStep === 8 ? '#8DB600' : '#22c55e'}
                  strokeWidth={activeStep === 8 ? '2.5' : '1.5'}
              />

              <g clipPath="url(#appleJugBodyClip)">
                <rect
                    x={jugLeftX}
                    y={jugWaterTopY}
                    width={jugWidth}
                    height={jugWaterHeight}
                    fill="url(#pureWaterFill)"
                    fillOpacity="0.72"
                />
                {!isBackwashing && isPlaying && jugFill > 10 && (
                    <g>
                      <circle cx={jugCx - 22} cy="378" r="2.2" fill="#ffffff" className="bubble-dot" />
                      <circle cx={jugCx} cy="384" r="2.5" fill="#e0f2fe" className="bubble-dot" style={{ animationDelay: '0.7s' }} />
                      <circle cx={jugCx + 22} cy="376" r="2" fill="#ffffff" className="bubble-dot" style={{ animationDelay: '1.4s' }} />
                    </g>
                )}
              </g>

              <rect
                  x={jugLeftX - 5}
                  y="315"
                  width={jugWidth + 10}
                  height="14"
                  rx="7"
                  fill="url(#appleGreenRib)"
                  stroke="#4ade80"
                  strokeWidth="1.2"
              />

              <path
                  d={`M ${jugLeftX - 5} 379 C ${jugLeftX - 5} 393, ${jugLeftX + 10} 399, ${jugCx} 399 C ${jugRightX - 10} 399, ${jugRightX + 5} 393, ${jugRightX + 5} 379 L ${jugRightX} 375 C ${jugRightX - 6} 385, ${jugRightX - 22} 389, ${jugCx} 389 C ${jugLeftX + 22} 389, ${jugLeftX + 6} 385, ${jugLeftX} 375 Z`}
                  fill="url(#appleGreenRib)"
                  stroke="#4ade80"
                  strokeWidth="1.2"
              />

              <path
                  d={`M ${jugLeftX + 12} 270 L ${jugLeftX + 12} 383`}
                  stroke="#ffffff"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeOpacity="0.26"
                  pointerEvents="none"
              />
              <path
                  d={`M ${jugCx - 6} 194 L ${jugCx - 6} 224`}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeOpacity="0.32"
                  pointerEvents="none"
              />

              <rect x={jugCx - 21} y="284" width="42" height="20" rx="6" fill="rgba(15, 23, 42, 0.72)" />
              <text x={jugCx} y="298" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900" fontFamily="monospace">
                {Math.round(jugFill)}%
              </text>

              <text x={jugCx} y="414" textAnchor="middle" fill="#86efac" fontSize="8.5" fontWeight="800">
                Apple Green 5-Gal Jug
              </text>
            </g>

            {/* ==================== CLICKABLE NUMBERED STEP BADGES (1 -> 8) ==================== */}
            {[
              { num: 1, cx: 76, cy: 108 },
              { num: 2, cx: 178, cy: 108 },
              { num: 3, cx: 395, cy: 64 },
              { num: 4, cx: 382, cy: 266 },
              { num: 5, cx: 582, cy: 102 },
              { num: 6, cx: 745, cy: 108 },
              { num: 7, cx: 848, cy: 272 },
              { num: 8, cx: jugCx, cy: 146 }
            ].map((b) => {
              const st = getBadgeStyle(b.num);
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
                    {isSelected && (
                        <circle
                            cx={b.cx}
                            cy={b.cy}
                            r="17"
                            fill="none"
                            stroke="#8DB600"
                            strokeWidth="2"
                            strokeOpacity="0.65"
                        />
                    )}
                    <circle
                        cx={b.cx}
                        cy={b.cy}
                        r="13.5"
                        fill={st.fill}
                        stroke={st.stroke}
                        strokeWidth="2"
                        className="transition-transform duration-200"
                    />
                    <text
                        x={b.cx}
                        y={b.cy + 4}
                        textAnchor="middle"
                        fill={st.text}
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
          </svg>
        </div>

        {/* Stage Quick-Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STAGES.map((st) => {
            const isSelected = activeStep === st.step;
            return (
                <button
                    key={st.step}
                    type="button"
                    onClick={() => setActiveStep(st.step)}
                    className={`px-3 py-1.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                        isSelected
                            ? 'bg-[#8DB600] text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                  {st.shortName}
                </button>
            );
          })}
        </div>

        {/* Interactive Controls & Stage Tour Footer */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex flex-col gap-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              FRP Valve:
            </span>

              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60">
                {[
                  { id: 'service', label: 'Service' },
                  { id: 'backwash', label: 'Backwash' },
                  { id: 'rinse', label: 'Fast Rinse' }
                ].map((mode) => (
                    <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setValveMode(mode.id);
                          if (mode.id !== 'service') setActiveStep(3);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
                            valveMode === mode.id
                                ? mode.id === 'service'
                                    ? 'bg-[#8DB600] text-white shadow-sm'
                                    : 'bg-amber-500 text-slate-950 shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      {mode.label}
                    </button>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
              {cleanlinessPct >= 85 ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Clean ({cleanlinessPct}%)</span>
              </span>
              ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isBackwashing ? 'animate-spin' : ''}`} />
                <span>Cleanliness: {cleanlinessPct}%</span>
              </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-medium leading-snug">
              {currentStage.detail}
            </p>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <button
                  type="button"
                  onClick={() => setActiveStep((s) => (s <= 1 ? 8 : s - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-[11px] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Previous Stage"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>

              <button
                  type="button"
                  onClick={() => setActiveStep((s) => (s >= 8 ? 1 : s + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8DB600] hover:bg-[#7a9e00] text-white font-bold text-[11px] transition-colors cursor-pointer shadow-sm"
                  title="Next Stage"
              >
                Next Step
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
  );
}