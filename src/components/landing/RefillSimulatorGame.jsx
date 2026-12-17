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
  ChevronRight,
  Sun,
  Box,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import {
  STAGES,
  LIGHTING_PRESETS,
  Sim3DStyles,
  Sim3DDefs,
  ShowroomArchitecture3D,
  FloorShadow,
  StageSpotlight,
  Pipe3D,
  FlowChevron3D,
  StepBadges3D
} from './refillSim3DPrimitives';

const LIGHT_ORDER = ['balanced', 'studio', 'uv_night'];

const STAGE_DOT_CLASS = {
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-400',
  cyan: 'bg-sky-400'
};

export default function RefillSimulatorGame({
                                              darkMode = true,
                                              stationName = 'SEASIDE',
                                              tdsLabel = 'TDS: 002 PPM'
                                            }) {
  const [activeStep, setActiveStep] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [valveMode, setValveMode] = useState('service'); // 'service' | 'backwash' | 'rinse'

  // 3D Camera Angle & Lighting State
  const [viewAngle, setViewAngle] = useState('angled'); // 'angled' | 'front'
  const [lightKey, setLightKey] = useState('balanced'); // 'balanced' | 'studio' | 'uv_night'
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Jug Filling & Cap-and-Seal State Machine
  const [jugFill, setJugFill] = useState(44);
  const [jugPhase, setJugPhase] = useState('filling');
  const [sealedCount, setSealedCount] = useState(0);

  // dirtLevel: 0 = cleanest; capped at 24 in normal service so media stays in a healthy operating band
  const [dirtLevel, setDirtLevel] = useState(14);

  const lighting = LIGHTING_PRESETS[lightKey] || LIGHTING_PRESETS.balanced;

  useEffect(() => {
    if (!isPlaying) return undefined;

    const timer = setInterval(() => {
      if (valveMode === 'service') {
        if (jugPhase === 'filling') {
          setJugFill((prev) => (prev + 1.25 >= 100 ? 100 : +(prev + 1.25).toFixed(1)));
        }
        setDirtLevel((prev) => Math.min(24, +(prev + 0.05).toFixed(2)));
      } else {
        const flushRate = valveMode === 'backwash' ? 2.4 : 1.6;
        setDirtLevel((prev) => Math.max(0, +(prev - flushRate).toFixed(1)));
      }
    }, 120);

    return () => clearInterval(timer);
  }, [isPlaying, valveMode, jugPhase]);

  useEffect(() => {
    if (jugFill >= 100 && jugPhase === 'filling') {
      setJugPhase('awaiting_cap');
    }
  }, [jugFill, jugPhase]);

  useEffect(() => {
    let tId;
    if (jugPhase === 'awaiting_cap' && isPlaying) {
      tId = setTimeout(() => {
        setJugPhase('sealing');
      }, 2400);
    } else if (jugPhase === 'sealing') {
      tId = setTimeout(() => {
        setSealedCount((c) => c + 1);
        setJugPhase('slide_out');
      }, 900);
    } else if (jugPhase === 'slide_out') {
      tId = setTimeout(() => {
        setJugFill(12);
        setJugPhase('slide_in');
      }, 360);
    } else if (jugPhase === 'slide_in') {
      tId = setTimeout(() => {
        setJugPhase('filling');
      }, 360);
    }
    return () => {
      if (tId) clearTimeout(tId);
    };
  }, [jugPhase, isPlaying]);

  useEffect(() => {
    if (!isPlaying || valveMode !== 'service') return undefined;

    const tourTimer = setInterval(() => {
      setActiveStep((prev) => (prev >= 8 ? 1 : prev + 1));
    }, 3800);

    return () => clearInterval(tourTimer);
  }, [isPlaying, valveMode]);

  const handleCapAndSeal = useCallback((e) => {
    if (e) e.stopPropagation();
    setActiveStep(8);
    setJugFill(100);
    setJugPhase((prev) =>
        prev === 'filling' || prev === 'awaiting_cap' ? 'sealing' : prev
    );
  }, []);

  const cycleLighting = useCallback(() => {
    setLightKey((prev) => {
      const idx = LIGHT_ORDER.indexOf(prev);
      return LIGHT_ORDER[(idx + 1) % LIGHT_ORDER.length];
    });
  }, []);

  const handleReset = useCallback(() => {
    setActiveStep(1);
    setValveMode('service');
    setJugFill(20);
    setJugPhase('filling');
    setSealedCount(0);
    setDirtLevel(14);
    setIsPlaying(true);
  }, []);

  const handlePointerMove = useCallback(
      (e) => {
        if (viewAngle !== 'angled') return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        setParallax({
          x: Math.max(-1, Math.min(1, nx)),
          y: Math.max(-1, Math.min(1, ny))
        });
      },
      [viewAngle]
  );

  const handlePointerLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
  }, []);

  const currentStage = STAGES[activeStep - 1] || STAGES[0];
  const isBackwashing = valveMode === 'backwash' || valveMode === 'rinse';
  const cleanlinessPct = Math.round(100 - dirtLevel);

  const rawPipe = '#f59e0b';
  const rawPulse = '#fef08a';
  const filteredPipe = '#10b981';
  const filteredPulse = '#d1fae5';
  const purePipe = '#38bdf8';
  const purePulse = '#ffffff';
  const drainPipe = '#ef4444';
  const drainPulse = '#fecaca';

  // Spotlights inflow & outflow pipes connected to whichever step is active
  const isStepLinked = (...steps) => steps.includes(activeStep);

  // 3D Apple-Green 5-Gal Round Container coordinates
  const jugCx = 1066;
  const jugLeftX = 1018;
  const jugRightX = 1114;
  const jugWidth = jugRightX - jugLeftX; // 96px
  const jugBottomY = 390;
  const jugBodyTopY = 264;
  const jugBodyHeight = jugBottomY - jugBodyTopY; // 126px
  const jugWaterHeight = (jugBodyHeight * jugFill) / 100;
  const jugWaterTopY = jugBottomY - jugWaterHeight;

  const isWaterStreaming =
      !isBackwashing && isPlaying && jugPhase === 'filling';
  const isCapVisible = jugPhase === 'sealing' || jugPhase === 'slide_out';
  const canManualCap =
      !isBackwashing &&
      (jugPhase === 'awaiting_cap' || (jugPhase === 'filling' && jugFill >= 85));

  const stageTiltStyle =
      viewAngle === 'angled'
          ? {
            transform: `perspective(1350px) rotateX(${(3.8 - parallax.y * 2.2).toFixed(2)}deg) rotateY(${(-2.4 + parallax.x * 3.2).toFixed(2)}deg) scale(0.988)`,
            transformStyle: 'preserve-3d',
            transition: 'transform 180ms ease-out'
          }
          : {
            transform: 'perspective(1350px) rotateX(0deg) rotateY(0deg) scale(1)',
            transition: 'transform 260ms ease-out'
          };

  const specAlpha = (base) =>
      Math.min(0.65, +(base * lighting.specularScale).toFixed(2));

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
              {stationName} • {currentStage.zone} • STEP {currentStage.step} OF 8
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

        {/* Showroom 3D Camera, Lighting & Cap-Seal Action Toolbar */}
        <div className="flex items-center justify-between gap-1.5 pt-1.5 pb-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
                type="button"
                onClick={() => {
                  setViewAngle((v) => (v === 'angled' ? 'front' : 'angled'));
                  setParallax({ x: 0, y: 0 });
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                    viewAngle === 'angled'
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
                title="Toggle 3D camera perspective"
            >
              <Box className="w-3 h-3 shrink-0" />
              <span>View: {viewAngle === 'angled' ? '3D Perspective' : 'Front Elevation'}</span>
            </button>

            <button
                type="button"
                onClick={cycleLighting}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                title="Cycle showroom lighting intensity"
            >
              <Sun className="w-3 h-3 shrink-0 text-amber-500" />
              <span>Light: {lighting.label}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canManualCap && (
                <button
                    type="button"
                    onClick={handleCapAndSeal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm animate-pulse cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Snap Cap &amp; Seal!</span>
                </button>
            )}

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10.5px] font-mono font-bold">
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span>Sealed: {sealedCount}</span>
          </span>
          </div>
        </div>

        {/* Interactive 3D Cutaway Station Showroom */}
        <div
            onMouseMove={handlePointerMove}
            onMouseLeave={handlePointerLeave}
            className="relative flex-1 min-h-[230px] sm:min-h-[300px] my-1.5 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-[#020710] p-0.5 sm:p-1 shadow-inner"
        >
          <Sim3DStyles />

          <div style={stageTiltStyle} className="w-full h-full rounded-xl overflow-hidden">
            <svg viewBox="0 0 1160 475" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
              <Sim3DDefs
                  jugLeftX={jugLeftX}
                  jugRightX={jugRightX}
                  jugCx={jugCx}
                  jugBodyTopY={jugBodyTopY}
                  jugBottomY={jugBottomY}
              />

              <ShowroomArchitecture3D
                  lighting={lighting}
                  parallaxX={viewAngle === 'angled' ? parallax.x : 0}
                  parallaxY={viewAngle === 'angled' ? parallax.y : 0}
              />

              {/* Foreground Equipment Plane */}
              <g
                  transform={
                    viewAngle === 'angled'
                        ? `translate(${(parallax.x * 3).toFixed(2)}, ${(parallax.y * 1.6).toFixed(2)})`
                        : undefined
                  }
              >
                {/* ==================== ACTIVE STAGE 3D SPOTLIGHTS ==================== */}
                <StageSpotlight active={activeStep === 1} cx={76} cy={296} rx={44} ry={10} wallY={235} wallR={80} />
                <StageSpotlight active={activeStep === 2} cx={186} cy={376} rx={52} ry={11} wallY={240} wallR={95} />
                <StageSpotlight active={activeStep === 3} cx={400} cy={246} rx={92} ry={14} wallY={175} wallR={115} />
                <StageSpotlight active={activeStep === 4} cx={396} cy={395} rx={88} ry={12} wallY={345} wallR={92} />
                <StageSpotlight active={activeStep === 5} cx={632} cy={162} rx={96} ry={14} wallY={140} wallR={105} />
                <StageSpotlight active={activeStep === 6} cx={784} cy={376} rx={54} ry={11} wallY={240} wallR={95} />
                <StageSpotlight active={activeStep === 7} cx={912} cy={395} rx={68} ry={12} wallY={260} wallR={110} />
                <StageSpotlight active={activeStep === 8} cx={jugCx} cy={406} rx={68} ry={13} wallY={285} wallR={105} />

                {/* ==================== GROUND CONTACT SHADOWS ==================== */}
                <FloorShadow cx={76} cy={295} rx={28} ry={6} />
                <FloorShadow cx={186} cy={376} rx={44} ry={8} />
                <FloorShadow cx={396} cy={394} rx={82} ry={8} />
                <FloorShadow cx={656} cy={400} rx={22} ry={5} />
                <FloorShadow cx={784} cy={376} rx={44} ry={8} />
                <FloorShadow cx={911} cy={394} rx={50} ry={7} />
                <FloorShadow cx={jugCx} cy={408} rx={66} ry={8} opacity={0.68} />

                {/* ==================== ZERO-CROSSING 3D ILLUMINATED PIPING NETWORK ==================== */}
                {/* 1A: Borehole Wellhead UP into Bladder Tank */}
                <Pipe3D
                    d="M 76 344 L 76 288"
                    color={rawPipe}
                    pulseColor={rawPulse}
                    active
                    highlighted={isStepLinked(1)}
                    isPlaying={isPlaying}
                    thickness={8}
                    packetDur="1.1s"
                    packetCount={1}
                    chevrons={[{ x: 76, y: 316, angle: -90 }]}
                />

                {/* 1B: Bladder Side-Tee -> Overhead into Raw Water Tank (Clears Pressure Gauge) */}
                <Pipe3D
                    d="M 102 184 L 124 184 L 124 118 L 170 118 L 170 138"
                    color={rawPipe}
                    pulseColor={rawPulse}
                    active
                    highlighted={isStepLinked(1, 2)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="1.8s"
                    packetCount={2}
                    chevrons={[
                      { x: 124, y: 150, angle: -90 },
                      { x: 147, y: 118, angle: 0 }
                    ]}
                />

                {/* 2 -> 3: Raw Water Tank -> Wall Bulkhead -> Up Indoor Wall -> Sand FRP Tank */}
                <Pipe3D
                    d="M 224 332 L 290 332 L 290 92 L 335 92"
                    color={rawPipe}
                    pulseColor={rawPulse}
                    active
                    highlighted={isStepLinked(2, 3)}
                    isPlaying={isPlaying}
                    thickness={9.5}
                    packetDur="2.5s"
                    packetCount={3}
                    chevrons={[
                      { x: 242, y: 332, angle: 0 },
                      { x: 290, y: 212, angle: -90 },
                      { x: 314, y: 92, angle: 0 }
                    ]}
                />
                {/* 3D Bolted Wall Bulkhead Flange */}
                <rect x="252" y="324" width="25" height="16" rx="3" fill="url(#stainless3D)" stroke="#0f172a" strokeWidth="1.2" />

                {/* 3 Internal Valve Manifold Jumpers (Sand -> Carbon -> Softener) */}
                <Pipe3D
                    d="M 357 92 L 389 92"
                    color={isBackwashing ? drainPipe : rawPipe}
                    pulseColor={isBackwashing ? drainPulse : rawPulse}
                    active
                    highlighted={isStepLinked(3)}
                    isPlaying={isPlaying}
                    thickness={8}
                    packetDur="0.9s"
                    packetCount={1}
                />
                <Pipe3D
                    d="M 411 92 L 443 92"
                    color={isBackwashing ? drainPipe : filteredPipe}
                    pulseColor={isBackwashing ? drainPulse : filteredPulse}
                    active
                    highlighted={isStepLinked(3)}
                    isPlaying={isPlaying}
                    thickness={8}
                    packetDur="0.9s"
                    packetCount={1}
                />

                {/* 3 -> Backwash Sight-Glass Drain Line (Routed Left & Floor-Front — Zero Crossing with Pre-RO) */}
                <Pipe3D
                    d="M 335 102 L 304 102 L 304 432 L 494 432"
                    color={drainPipe}
                    pulseColor={drainPulse}
                    active={isBackwashing}
                    highlighted={isBackwashing}
                    isPlaying={isPlaying && isBackwashing}
                    thickness={8.5}
                    packetDur="2.2s"
                    packetCount={3}
                    chevrons={[
                      { x: 304, y: 256, angle: 90 },
                      { x: 400, y: 432, angle: 0 }
                    ]}
                />

                {/* 3 -> 4: Softener Outlet -> Down & Across into Pre-RO Housing #1 (10µm) */}
                <Pipe3D
                    d="M 465 96 L 492 96 L 492 264 L 336 264 L 336 302"
                    color={filteredPipe}
                    pulseColor={filteredPulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(3, 4)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="2.4s"
                    packetCount={3}
                    chevrons={[
                      { x: 492, y: 180, angle: 90 },
                      { x: 416, y: 264, angle: 180 }
                    ]}
                />

                {/* 4 -> 5: Pre-RO Housing #4 (1µm) -> Up into High-Pressure Pump & RO Membrane */}
                <Pipe3D
                    d="M 473 308 L 518 308 L 518 136 L 544 136"
                    color={filteredPipe}
                    pulseColor={filteredPulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(4, 5)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="2.1s"
                    packetCount={2}
                    chevrons={[
                      { x: 498, y: 308, angle: 0 },
                      { x: 518, y: 222, angle: -90 }
                    ]}
                />
                {/* HP Pump to RO Vessel High-Pressure Feed Jumper */}
                <Pipe3D
                    d="M 594 132 L 606 132"
                    color={filteredPipe}
                    pulseColor={filteredPulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(5)}
                    isPlaying={isPlaying}
                    thickness={8}
                    packetDur="0.7s"
                    packetCount={1}
                />

                {/* 5 -> Floor Drain: RO Reject Concentrate */}
                <Pipe3D
                    d="M 656 150 L 656 396"
                    color={drainPipe}
                    pulseColor={drainPulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(5)}
                    isPlaying={isPlaying}
                    thickness={7.5}
                    packetDur="1.9s"
                    packetCount={2}
                    chevrons={[
                      { x: 656, y: 192, angle: 90 },
                      { x: 656, y: 332, angle: 90 }
                    ]}
                />

                {/* 5 -> 6: Pure RO Permeate -> Product Water Tank Sanitary Top Inlet */}
                <Pipe3D
                    d="M 720 132 L 760 132 L 760 144"
                    color={purePipe}
                    pulseColor={purePulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(5, 6)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="1.2s"
                    packetCount={1}
                    chevrons={[{ x: 740, y: 132, angle: 0 }]}
                />

                {/* 6 -> 7A: Product Tank -> Booster Pump -> Post-RO Housing #1 (CB#2) */}
                <Pipe3D
                    d="M 822 335 L 864 335 L 864 308 L 876 308"
                    color={purePipe}
                    pulseColor={purePulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(6, 7)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="1.4s"
                    packetCount={2}
                />

                {/* 7B: Post-RO Housing #2 (1µm) -> Up into LEFT Inlet of UV Sterilizer (Zero Crossing!) */}
                <Pipe3D
                    d="M 949 308 L 968 308 L 968 232 L 882 232 L 882 174"
                    color={purePipe}
                    pulseColor={purePulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(7)}
                    isPlaying={isPlaying}
                    thickness={9}
                    packetDur="2.0s"
                    packetCount={2}
                    chevrons={[
                      { x: 968, y: 270, angle: -90 },
                      { x: 925, y: 232, angle: 180 },
                      { x: 882, y: 204, angle: -90 }
                    ]}
                />

                {/* 7C -> 8: UV Sterilizer RIGHT Outlet -> Overhead Line -> Dispensing Nozzle (Zero Crossing!) */}
                <Pipe3D
                    d={`M 956 148 L 956 112 L ${jugCx} 112 L ${jugCx} 160`}
                    color={purePipe}
                    pulseColor={purePulse}
                    active={!isBackwashing}
                    highlighted={isStepLinked(7, 8)}
                    isPlaying={isPlaying && jugPhase === 'filling'}
                    thickness={9.5}
                    packetDur="1.8s"
                    packetCount={2}
                    chevrons={[
                      { x: 1012, y: 112, angle: 0 },
                      { x: jugCx, y: 136, angle: 90 }
                    ]}
                />

                {/* ==================== STEP 1: DEEPWELL & 3D PRESSURIZED BLADDER TANK ==================== */}
                <g onClick={() => setActiveStep(1)} className="cursor-pointer">
                  <rect x="30" y="352" width="92" height="98" rx="8" fill="url(#earthStrata)" stroke="#334155" strokeWidth="1.5" />
                  <path d="M 32 396 Q 54 391, 76 396 T 120 396 L 120 448 L 32 448 Z" fill="url(#pureWater3D)" fillOpacity="0.65" />
                  <ellipse cx="76" cy="396" rx="43" ry="4" fill="#7dd3fc" fillOpacity="0.45" />

                  <rect x="67" y="346" width="18" height="82" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
                  <rect x="70" y="392" width="12" height="30" rx="4" fill="url(#stainless3D)" />
                  <line x1="72" y1="402" x2="80" y2="402" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="72" y1="407" x2="80" y2="407" stroke="#0f172a" strokeWidth="1.2" />
                  <rect x="54" y="344" width="44" height="8" rx="3" fill="url(#stainless3D)" stroke="#1e293b" />

                  <rect x="35" y="428" width="82" height="16" rx="4" fill="rgba(2, 6, 23, 0.86)" />
                  <text x="76" y="439" textAnchor="middle" fill="#cbd5e1" fontSize="7.6" fontWeight="800">
                    Deepwell Pump
                  </text>

                  <path d="M 56 276 L 96 276 L 99 292 C 99 296, 53 296, 53 292 Z" fill="#1e293b" stroke="#475569" strokeWidth="1" />

                  <path
                      d="M 48 190 C 48 168, 104 168, 104 190 L 104 266 C 104 285, 48 285, 48 266 Z"
                      fill="url(#bladderBlue3D)"
                      stroke={activeStep === 1 ? '#a3e635' : '#60a5fa'}
                      strokeWidth={activeStep === 1 ? '2.4' : '1.2'}
                  />
                  {/* Brass Side Outlet Tee Fitting */}
                  <rect x="101" y="179" width="8" height="10" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="0.9" />

                  <path d="M 48 228 A 28 7 0 0 0 104 228" fill="none" stroke="#1e3a8a" strokeWidth="2.2" />
                  <path d="M 48 229.5 A 28 7 0 0 0 104 229.5" fill="none" stroke="#bfdbfe" strokeOpacity="0.45" strokeWidth="1" />
                  <rect x="57" y="182" width="7" height="88" rx="3.5" fill="#ffffff" fillOpacity={specAlpha(0.28)} />

                  <rect x="54" y="204" width="44" height="21" rx="4" fill="rgba(15, 23, 42, 0.8)" stroke="rgba(147, 197, 253, 0.35)" />
                  <text x="76" y="214" textAnchor="middle" fill="#f8fafc" fontSize="6.3" fontWeight="900">
                    BLADDER
                  </text>
                  <text x="76" y="222" textAnchor="middle" fill="#93c5fd" fontSize="5.8" fontWeight="800">
                    42 PSI
                  </text>

                  {/* Unobstructed Top Analog Pressure Gauge */}
                  <rect x="73" y="156" width="6" height="14" rx="1" fill="#d97706" />
                  <circle cx="76" cy="146" r="10.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                  <circle cx="76" cy="146" r="8" fill="#f8fafc" />
                  <line x1="76" y1="146" x2="81" y2="141" stroke="#ef4444" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="76" cy="146" r="1.6" fill="#0f172a" />
                </g>

                {/* ==================== STEP 2: 3D STAINLESS RAW WATER STORAGE TANK ==================== */}
                <g onClick={() => setActiveStep(2)} className="cursor-pointer">
                  <path d="M 156 342 L 150 373 M 186 346 L 186 376 M 216 342 L 222 373" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
                  <ellipse cx="150" cy="374" rx="6" ry="2.2" fill="#334155" />
                  <ellipse cx="186" cy="377" rx="6" ry="2.2" fill="#334155" />
                  <ellipse cx="222" cy="374" rx="6" ry="2.2" fill="#334155" />

                  <path
                      d="M 146 148 C 146 132, 226 132, 226 148 L 226 338 C 226 352, 146 352, 146 338 Z"
                      fill="url(#stainless3D)"
                      stroke={activeStep === 2 ? '#a3e635' : '#94a3b8'}
                      strokeWidth={activeStep === 2 ? '2.4' : '1.2'}
                  />
                  <ellipse cx="186" cy="146" rx="39" ry="9" fill="url(#stainlessDomeTop)" stroke="#cbd5e1" strokeWidth="0.8" />
                  <ellipse cx="188" cy="136" rx="13" ry="4.2" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />

                  <path d="M 146 196 A 40 8 0 0 0 226 196" fill="none" stroke="#475569" strokeWidth="1.3" />
                  <path d="M 146 250 A 40 8 0 0 0 226 250" fill="none" stroke="#475569" strokeWidth="1.3" />
                  <path d="M 146 304 A 40 8 0 0 0 226 304" fill="none" stroke="#475569" strokeWidth="1.3" />

                  <rect x="160" y="170" width="52" height="156" rx="12" fill="#091524" stroke="#475569" strokeWidth="1.5" />
                  <path
                      d="M 161 198 L 211 198 L 211 316 C 211 322, 204 325, 186 325 C 168 325, 161 322, 161 316 Z"
                      fill="url(#rawAmberWater)"
                  />
                  <ellipse cx="186" cy="198" rx="25" ry="5.5" fill="#fcd34d" fillOpacity="0.88" stroke="#fef3c7" strokeWidth="0.8" />
                  <rect x="165" y="176" width="6" height="142" rx="3" fill="#ffffff" fillOpacity={specAlpha(0.24)} />

                  <rect x="229" y="164" width="5" height="158" rx="2.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                  <rect x="230" y="198" width="3" height="122" rx="1.5" fill="#f59e0b" />

                  <rect x="155" y="232" width="62" height="26" rx="5" fill="rgba(15, 23, 42, 0.86)" stroke="rgba(251, 191, 36, 0.4)" />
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
                  <polygon points="322,238 478,238 484,246 316,246" fill="#334155" stroke="#64748b" strokeWidth="1" />
                  <rect x="316" y="246" width="168" height="7" rx="1.5" fill="#0f172a" />

                  {[
                    { cx: 346, label: 'Sand', mediaTop: '#fbbf24', mediaBody: '#d97706' },
                    { cx: 400, label: 'Carbon', mediaTop: '#475569', mediaBody: '#0f172a' },
                    { cx: 454, label: 'Softener', mediaTop: '#fde047', mediaBody: '#ca8a04' }
                  ].map((tank) => {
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

                          <rect x={tx + 8} y="126" width="24" height="92" rx="8" fill="#04130e" stroke="rgba(255,255,255,0.32)" strokeWidth="1" />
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

                          {/* Internal Filter Direction Arrow (Down in Service, Up in Backwash) */}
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

                          <rect x={tx + 4} y="116" width="4.5" height="108" rx="2.2" fill="#ffffff" fillOpacity={specAlpha(0.26)} />

                          <rect x={tank.cx - 11} y="84" width="22" height="18" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.3" />
                          <ellipse cx={tank.cx} cy="84" rx="11" ry="3.5" fill="#334155" stroke="#94a3b8" strokeWidth="0.8" />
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

                          {/* Tank Name Pill Mounted Directly on Skirt Base (Frees Pipe Clearance Below!) */}
                          <rect x={tank.cx - 19} y="226" width="38" height="13" rx="4" fill="rgba(2, 6, 23, 0.88)" stroke="rgba(148, 163, 184, 0.35)" strokeWidth="0.8" />
                          <text x={tank.cx} y="235" textAnchor="middle" fill="#e2e8f0" fontSize="7.4" fontWeight="800">
                            {tank.label}
                          </text>
                        </g>
                    );
                  })}

                  {/* Sequential Valve Manifold Chevrons (Sand -> Carbon -> Softener) */}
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

                  {/* 3D Bolted Acrylic Backwash Drain Sight-Glass */}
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
                  <line x1="504" y1="428" x2="532" y2="428" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
                  <rect x="536" y="420" width="6" height="24" rx="2" fill="#334155" stroke="#64748b" />
                  <text x="518" y="455" textAnchor="middle" fill={isBackwashing ? '#fca5a5' : '#94a3b8'} fontSize="7.5" fontWeight="800">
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

                  {[
                    { x: 320, tag: '10µm', core: '#f8fafc', groove: '#cbd5e1' },
                    { x: 360, tag: '5µm', core: '#e2e8f0', groove: '#94a3b8' },
                    { x: 400, tag: 'CB#1', core: '#1e293b', groove: '#475569' },
                    { x: 440, tag: '1µm', core: '#f1f5f9', groove: '#cbd5e1' }
                  ].map((f) => (
                      <g key={f.tag + f.x}>
                        <rect x={f.x + 14} y="297" width="4" height="4" rx="1" fill="#ef4444" />
                        <rect x={f.x - 1} y="302" width="34" height="12" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
                        <ellipse cx={f.x + 16} cy="303" rx="16" ry="2.5" fill="#334155" />

                        <path
                            d={`M ${f.x + 2} 314 L ${f.x + 30} 314 L ${f.x + 29} 378 C ${f.x + 29} 387, ${f.x + 3} 387, ${f.x + 3} 378 Z`}
                            fill="url(#frp3DGreen)"
                            stroke={activeStep === 4 ? '#a3e635' : '#4ade80'}
                            strokeWidth={activeStep === 4 ? '2.4' : '1.1'}
                        />
                        <rect x={f.x + 8} y="321" width="16" height="54" rx="4" fill={f.core} stroke={f.groove} strokeWidth="1" />
                        <line x1={f.x + 11} y1="334" x2={f.x + 21} y2="334" stroke={f.groove} strokeWidth="1" />
                        <line x1={f.x + 11} y1="348" x2={f.x + 21} y2="348" stroke={f.groove} strokeWidth="1" />
                        <line x1={f.x + 11} y1="362" x2={f.x + 21} y2="362" stroke={f.groove} strokeWidth="1" />
                        <rect x={f.x + 5} y="317" width="3.5" height="62" rx="1.7" fill="#ffffff" fillOpacity={specAlpha(0.28)} />

                        <text x={f.x + 16} y="399" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800">
                          {f.tag}
                        </text>
                      </g>
                  ))}

                  {/* Sequential Cartridge Flow Arrows Across Pre-RO Manifold Caps */}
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
                  <polygon points="538,154 726,154 732,161 532,161" fill="url(#stainless3D)" stroke="#475569" strokeWidth="1" />
                  <rect x="532" y="161" width="200" height="5" rx="1.5" fill="#1e293b" />
                  <line x1="550" y1="166" x2="538" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                  <line x1="714" y1="166" x2="726" y2="184" stroke="#475569" strokeWidth="3" strokeLinecap="round" />

                  <rect x="544" y="120" width="28" height="32" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
                  {[126, 131, 136, 141, 146].map((fy) => (
                      <line key={fy} x1="547" y1={fy} x2="569" y2={fy} stroke="#475569" strokeWidth="1.3" />
                  ))}
                  <rect x="551" y="114" width="14" height="6" rx="1.5" fill="#334155" />
                  <rect x="572" y="123" width="22" height="26" rx="4" fill="url(#stainless3D)" stroke="#64748b" strokeWidth="1.2" />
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
                  <rect x="616" y="124" width="90" height="16" rx="5" fill="rgba(7, 19, 36, 0.85)" stroke="rgba(125, 211, 252, 0.45)" />
                  <line x1="618" y1="132" x2="704" y2="132" stroke="#38bdf8" strokeWidth="3" strokeOpacity="0.6" />
                  <text x="661" y="134.5" textAnchor="middle" fill="#f0f9ff" fontSize="6.8" fontWeight="900" letterSpacing="0.3">
                    0.0001µm RO Membrane
                  </text>
                  <rect x="612" y="119" width="98" height="3.5" rx="1.7" fill="#ffffff" fillOpacity={specAlpha(0.32)} />

                  <circle cx="656" cy="236" r="6" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
                  <line x1="652" y1="236" x2="660" y2="236" stroke="#fca5a5" strokeWidth="1.5" />
                  <ellipse cx="656" cy="398" rx="18" ry="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="644" y1="398" x2="668" y2="398" stroke="#020617" strokeWidth="1.5" />

                  <rect x="618" y="264" width="76" height="17" rx="4.5" fill="rgba(15, 23, 42, 0.9)" stroke="rgba(239, 68, 68, 0.45)" />
                  <text x="656" y="275.5" textAnchor="middle" fill="#fecaca" fontSize="7.4" fontWeight="800">
                    Reject → Drain
                  </text>

                  <text x="636" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="800">
                    HP Pump &amp; RO Membrane
                  </text>
                </g>

                {/* ==================== STEP 6: 3D SANITARY STAINLESS PRODUCT WATER TANK ==================== */}
                <g onClick={() => setActiveStep(6)} className="cursor-pointer">
                  <path d="M 754 342 L 748 373 M 784 346 L 784 376 M 814 342 L 820 373" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                  <ellipse cx="748" cy="374" rx="6" ry="2.2" fill="#475569" />
                  <ellipse cx="784" cy="377" rx="6" ry="2.2" fill="#475569" />
                  <ellipse cx="820" cy="374" rx="6" ry="2.2" fill="#475569" />

                  {/* Unobstructed Sanitary Breather Air Filter */}
                  <rect x="782" y="118" width="12" height="15" rx="3" fill="url(#stainless3D)" stroke="#cbd5e1" strokeWidth="1" />

                  <path
                      d="M 744 148 C 744 132, 824 132, 824 148 L 824 338 C 824 352, 744 352, 744 338 Z"
                      fill="url(#stainless3D)"
                      stroke={activeStep === 6 ? '#a3e635' : '#7dd3fc'}
                      strokeWidth={activeStep === 6 ? '2.4' : '1.2'}
                  />
                  <ellipse cx="784" cy="146" rx="39" ry="9" fill="url(#stainlessDomeTop)" stroke="#e2e8f0" strokeWidth="0.8" />

                  <path d="M 744 196 A 40 8 0 0 0 824 196" fill="none" stroke="#64748b" strokeWidth="1.2" />
                  <path d="M 744 250 A 40 8 0 0 0 824 250" fill="none" stroke="#64748b" strokeWidth="1.2" />
                  <path d="M 744 304 A 40 8 0 0 0 824 304" fill="none" stroke="#64748b" strokeWidth="1.2" />

                  <rect x="756" y="170" width="56" height="156" rx="12" fill="#061526" stroke="#64748b" strokeWidth="1.5" />
                  <path
                      d="M 757 188 L 811 188 L 811 316 C 811 322, 804 325, 784 325 C 764 325, 757 322, 757 316 Z"
                      fill="url(#pureWater3D)"
                  />
                  <ellipse cx="784" cy="188" rx="27" ry="5.5" fill="url(#meniscusTop)" stroke="#e0f2fe" strokeWidth="0.9" />
                  <rect x="761" y="176" width="6" height="142" rx="3" fill="#ffffff" fillOpacity={specAlpha(0.25)} />

                  <rect x="736" y="164" width="5" height="158" rx="2.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                  <rect x="737" y="188" width="3" height="132" rx="1.5" fill="#38bdf8" />

                  <rect x="752" y="232" width="64" height="26" rx="5" fill="rgba(15, 23, 42, 0.86)" stroke="rgba(56, 189, 248, 0.45)" />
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
                  {/* 3D Booster Pump */}
                  <rect x="832" y="324" width="26" height="22" rx="4" fill="url(#stainless3D)" stroke="#475569" strokeWidth="1.2" />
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

                  {/* 3D Chrome Stainless UV Sterilizer Barrel (Left Bottom Inlet -> Right Top Outlet) */}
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
                  <line x1="878" y1="158" x2="960" y2="158" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
                  {/* Internal Left-to-Right UV Flow Indicator */}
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

                  {[
                    { x: 876, tag: 'CB#2', core: '#1e293b', groove: '#475569' },
                    { x: 918, tag: '1µm', core: '#f8fafc', groove: '#cbd5e1' }
                  ].map((f) => (
                      <g key={f.tag}>
                        <rect x={f.x + 14} y="297" width="4" height="4" rx="1" fill="#ef4444" />
                        <rect x={f.x - 1} y="302" width="34" height="12" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
                        <ellipse cx={f.x + 16} cy="303" rx="16" ry="2.5" fill="#334155" />
                        <path
                            d={`M ${f.x + 2} 314 L ${f.x + 30} 314 L ${f.x + 29} 378 C ${f.x + 29} 387, ${f.x + 3} 387, ${f.x + 3} 378 Z`}
                            fill="url(#frp3DGreen)"
                            stroke={activeStep === 7 ? '#a3e635' : '#4ade80'}
                            strokeWidth={activeStep === 7 ? '2.4' : '1.1'}
                        />
                        <rect x={f.x + 8} y="321" width="16" height="54" rx="4" fill={f.core} stroke={f.groove} strokeWidth="1" />
                        <rect x={f.x + 5} y="317" width="3.5" height="62" rx="1.7" fill="#ffffff" fillOpacity={specAlpha(0.28)} />
                        <text x={f.x + 16} y="399" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800">
                          {f.tag}
                        </text>
                      </g>
                  ))}

                  {/* Sequential Arrow CB#2 -> 1µm */}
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

                {/* ==================== STEP 8: DISPENSING GRATE, APPLE-GREEN JUG & CAP-AND-SEAL ==================== */}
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
                  <rect x={jugLeftX - 18} y="398" width={jugWidth + 36} height="9" rx="2" fill="#334155" stroke="#64748b" strokeWidth="1" />

                  <rect x={jugCx - 7} y="160" width="14" height="10" rx="2.5" fill="url(#stainless3D)" stroke="#475569" />
                  <circle
                      cx={jugCx}
                      cy="165"
                      r="2.2"
                      fill={isWaterStreaming ? '#22c55e' : '#f59e0b'}
                  />
                  <path
                      d={`M ${jugCx - 4} 170 L ${jugCx + 4} 170 L ${jugCx + 2.5} 180 L ${jugCx - 2.5} 180 Z`}
                      fill="#e2e8f0"
                      stroke="#64748b"
                  />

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

                  <g
                      className={
                        jugPhase === 'slide_out'
                            ? 'jug-slide-out'
                            : jugPhase === 'slide_in'
                                ? 'jug-slide-in'
                                : ''
                      }
                  >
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
                            <circle cx={jugCx + 3} cy={jugBottomY - 8} r="2.5" fill="#e0f2fe" className="bubble-dot" style={{ animationDelay: '0.7s' }} />
                            <circle cx={jugCx + 24} cy={jugBottomY - 16} r="2" fill="#ffffff" className="bubble-dot" style={{ animationDelay: '1.3s' }} />
                          </g>
                      )}
                    </g>

                    <path
                        d={`M ${jugCx - 12} 227 C ${jugCx - 18} 238, ${jugLeftX + 10} 242, ${jugLeftX} 253 A 50 8 0 0 0 ${jugRightX} 253 C ${jugRightX - 10} 242, ${jugCx + 18} 238, ${jugCx + 12} 227 Z`}
                        fill="url(#applePetBody)"
                        stroke="#4ade80"
                        strokeWidth="1.2"
                    />
                    <ellipse cx={jugCx} cy="241" rx="34" ry="5" fill="none" stroke="#bbf7d0" strokeOpacity="0.45" strokeWidth="1" />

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
                    <ellipse cx={jugCx} cy="196" rx="12.5" ry="3.4" fill="url(#applePetRib)" stroke="#bbf7d0" strokeWidth="1" />
                    <ellipse cx={jugCx} cy="196" rx="8.5" ry="2" fill="#052e16" fillOpacity="0.75" />

                    <path
                        d={`M ${jugLeftX - 6} 251 A 54 8.5 0 0 0 ${jugRightX + 6} 251 L ${jugRightX + 6} 263 A 54 8.5 0 0 1 ${jugLeftX - 6} 263 Z`}
                        fill="url(#applePetRib)"
                        stroke={activeStep === 8 ? '#a3e635' : '#4ade80'}
                        strokeWidth="1.2"
                    />
                    <path d={`M ${jugLeftX - 4} 253 A 52 8 0 0 0 ${jugRightX + 4} 253`} fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.3" />

                    <path
                        d={`M ${jugLeftX - 5} 315 A 53 8.5 0 0 0 ${jugRightX + 5} 315 L ${jugRightX + 5} 327 A 53 8.5 0 0 1 ${jugLeftX - 5} 327 Z`}
                        fill="url(#applePetRib)"
                        stroke="#4ade80"
                        strokeWidth="1.1"
                    />
                    <path d={`M ${jugLeftX - 3} 317 A 51 8 0 0 0 ${jugRightX + 3} 317`} fill="none" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.2" />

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

                {/* ==================== 3D SPHERICAL CLICKABLE STEP BADGES (1 -> 8) ==================== */}
                <StepBadges3D
                    activeStep={activeStep}
                    setActiveStep={setActiveStep}
                    jugCx={jugCx}
                />
              </g>
            </svg>
          </div>
        </div>

        {/* Connected 1 -> 8 Sequential Flow Chain Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STAGES.map((st, idx) => {
            const isSelected = activeStep === st.step;
            const isCompleted = st.step < activeStep;
            const dotColor = STAGE_DOT_CLASS[st.stageColor] || 'bg-sky-400';
            return (
                <React.Fragment key={st.step}>
                  <button
                      type="button"
                      onClick={() => setActiveStep(st.step)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap transition-all cursor-pointer border ${
                          isSelected
                              ? 'bg-[#8DB600] text-white border-[#a3e635] shadow-sm'
                              : isCompleted
                                  ? 'bg-emerald-500/12 dark:bg-emerald-500/15 text-slate-800 dark:text-emerald-200 border-emerald-500/30 hover:bg-emerald-500/20'
                                  : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                  >
                <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                        isSelected ? 'bg-white' : dotColor
                    }`}
                />
                    <span>{st.shortName}</span>
                  </button>

                  {idx < STAGES.length - 1 && (
                      <ArrowRight
                          className={`w-3 h-3 shrink-0 ${
                              st.step < activeStep
                                  ? 'text-[#8DB600] dark:text-[#a3e635]'
                                  : 'text-slate-400 dark:text-slate-600'
                          }`}
                      />
                  )}
                </React.Fragment>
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
              {cleanlinessPct >= 80 && !isBackwashing ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Media Clean ({cleanlinessPct}%)</span>
              </span>
              ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isBackwashing ? 'animate-spin' : ''}`} />
                <span>
                  {isBackwashing ? `Flushing (${cleanlinessPct}%)` : `Cleanliness: ${cleanlinessPct}%`}
                </span>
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