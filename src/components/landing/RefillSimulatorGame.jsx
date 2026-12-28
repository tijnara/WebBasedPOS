// src/components/landing/RefillSimulatorGame.jsx
'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
  ArrowRight,
  Info,
  Layers,
  Gauge,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  X
} from 'lucide-react';
import {
  STAGES,
  Sim3DStyles,
  Sim3DDefs,
  ShowroomArchitecture3D,
  FloorShadow,
  StageSpotlight,
  StepBadges3D
} from './refillSim3DPrimitives';
import RefillSimPipes from './refillSimPipes';
import RefillSimStations from './refillSimStations';
import RefillSimJugBay from './RefillSimJugBay';
import { useRefillSimulatorState } from './useRefillSimulatorState';

const STAGE_DOT_CLASS = {
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-400',
  cyan: 'bg-sky-400'
};

const STAGE_ACCENT_STYLES = {
  amber: {
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
    border: 'border-amber-400/40 dark:border-amber-400/25',
    bullet: 'bg-amber-500 text-slate-950',
    heading: 'text-amber-700 dark:text-amber-300'
  },
  emerald: {
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    border: 'border-emerald-400/40 dark:border-emerald-400/25',
    bullet: 'bg-emerald-500 text-slate-950',
    heading: 'text-emerald-700 dark:text-emerald-300'
  },
  cyan: {
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    border: 'border-sky-400/40 dark:border-sky-400/25',
    bullet: 'bg-sky-400 text-slate-950',
    heading: 'text-sky-700 dark:text-sky-300'
  }
};

const VALVE_MODES = [
  { id: 'service', label: 'Service' },
  { id: 'backwash', label: 'Backwash' },
  { id: 'rinse', label: 'Fast Rinse' }
];

const STAGE_SPOTLIGHTS = [
  { step: 1, cx: 76, cy: 296, rx: 46, ry: 11, wallY: 235, wallR: 85 },
  { step: 2, cx: 186, cy: 376, rx: 54, ry: 11, wallY: 240, wallR: 98 },
  { step: 3, cx: 400, cy: 246, rx: 94, ry: 14, wallY: 175, wallR: 118 },
  { step: 4, cx: 396, cy: 395, rx: 90, ry: 12, wallY: 345, wallR: 95 },
  { step: 5, cx: 632, cy: 162, rx: 98, ry: 14, wallY: 140, wallR: 108 },
  { step: 6, cx: 784, cy: 376, rx: 56, ry: 11, wallY: 240, wallR: 98 },
  { step: 7, cx: 912, cy: 395, rx: 70, ry: 12, wallY: 260, wallR: 112 },
  { step: 8, cx: 1066, cy: 406, rx: 70, ry: 13, wallY: 285, wallR: 108 }
];

const FLOOR_SHADOWS = [
  { cx: 76, cy: 295, rx: 28, ry: 6, opacity: 0.58 },
  { cx: 186, cy: 376, rx: 44, ry: 8, opacity: 0.58 },
  { cx: 396, cy: 394, rx: 82, ry: 8, opacity: 0.58 },
  { cx: 656, cy: 400, rx: 22, ry: 5, opacity: 0.58 },
  { cx: 784, cy: 376, rx: 44, ry: 8, opacity: 0.58 },
  { cx: 911, cy: 394, rx: 50, ry: 7, opacity: 0.58 },
  { cx: 1066, cy: 408, rx: 66, ry: 8, opacity: 0.68 }
];

export default function RefillSimulatorGame({
                                              darkMode = true,
                                              stationName = 'SEASIDE',
                                              tdsLabel = 'TDS: 002 PPM',
                                              externalStepRequest = null,
                                              onStepChange = null
                                            }) {
  const sim = useRefillSimulatorState();
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (externalStepRequest?.step >= 1 && externalStepRequest?.step <= 8) {
      sim.setActiveStep(externalStepRequest.step);
    }
  }, [externalStepRequest, sim.setActiveStep]);

  useEffect(() => {
    if (typeof onStepChange === 'function') {
      onStepChange(sim.activeStep);
    }
  }, [sim.activeStep, onStepChange]);

  const planeTransform =
      sim.viewAngle === 'angled' && !sim.zoomFocus
          ? `translate(${(sim.parallax.x * 3).toFixed(2)}, ${(sim.parallax.y * 1.6).toFixed(2)})`
          : undefined;

  const accentTheme =
      STAGE_ACCENT_STYLES[sim.currentStage.stageColor] || STAGE_ACCENT_STYLES.cyan;

  const renderSimulatorBody = (inTheater) => {
    const useDarkSurface = inTheater ? true : darkMode;

    return (
        <div
            className={
              inTheater
                  ? `hidden md:flex fixed inset-0 z-[9999] flex-col justify-between overflow-y-auto bg-slate-950/98 backdrop-blur-xl text-slate-100 p-5 select-none animate-in fade-in duration-200 ${
                      useDarkSurface ? 'dark' : ''
                  }`
                  : `w-full rounded-3xl border shadow-xl overflow-hidden flex flex-col gap-3.5 p-3.5 sm:p-5 select-none transition-colors ${
                      useDarkSurface
                          ? 'bg-slate-900/95 border-sky-400/20 text-slate-100'
                          : 'bg-white/95 border-slate-200 text-slate-900'
                  }`
            }
            role={inTheater ? 'dialog' : undefined}
            aria-modal={inTheater ? 'true' : undefined}
            aria-label={inTheater ? `${stationName} Full-Screen 3D Water Plant Theater` : undefined}
        >
          <div className={inTheater ? 'max-w-[1600px] w-full mx-auto flex flex-col gap-3 my-auto' : 'contents'}>
            {/* Top Header & Showroom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200/70 dark:border-white/10">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#6b8e00] dark:text-[#a3d100]">
                  <Waves className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                                    {stationName} • 8-STAGE WATER PURIFICATION &amp; REFILLING SIMULATOR
                    {inTheater ? ' • THEATER MODE' : ''}
                                </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                  {inTheater ? (
                      'Click any numbered station (1–8), use Arrow keys to step through, or press Esc to exit.'
                  ) : (
                      <>
                                        <span className="md:hidden">
                                            Tap any numbered station (1–8) or use Zoom Step to inspect each stage up close.
                                        </span>
                        <span className="hidden md:inline">
                                            Click any numbered station (1–8), use Zoom Step, or open Theater Mode for a full-screen view.
                                        </span>
                      </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {/* Desktop / Tablet Only Theater Mode Toggle (Removed on Mobile) */}
                <button
                    type="button"
                    onClick={sim.toggleTheaterMode}
                    className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        inTheater
                            ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border-rose-400/40'
                            : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 border-sky-500/35 shadow-2xs'
                    }`}
                    title={inTheater ? 'Exit Full-Screen Theater Mode (Esc)' : 'Open Full-Screen Theater Mode'}
                >
                  {inTheater ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Exit Theater</span>
                      </>
                  ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Theater Mode</span>
                      </>
                  )}
                </button>

                <button
                    type="button"
                    onClick={sim.toggleZoomFocus}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        sim.zoomFocus
                            ? 'bg-[#8DB600] text-white border-[#a3e635] shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                    title="Zoom camera onto the active step for larger labels"
                >
                  {sim.zoomFocus ? (
                      <ZoomOut className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                      <ZoomIn className="w-3.5 h-3.5 shrink-0 text-[#6b8e00] dark:text-lime-400" />
                  )}
                  <span>{sim.zoomFocus ? 'Full Plant' : 'Zoom Step'}</span>
                </button>

                <button
                    type="button"
                    onClick={sim.toggleViewAngle}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        sim.viewAngle === 'angled'
                            ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                    title="Toggle 3D camera perspective"
                >
                  <Box className="w-3.5 h-3.5 shrink-0" />
                  <span>{sim.viewAngle === 'angled' ? '3D Perspective' : 'Front View'}</span>
                </button>

                <button
                    type="button"
                    onClick={sim.cycleLighting}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    title="Cycle showroom lighting intensity"
                >
                  <Sun className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span className="hidden xs:inline">{sim.lighting.label}</span>
                </button>

                <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-colors whitespace-nowrap ${
                        sim.isBackwashing
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/35'
                            : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25'
                    }`}
                >
                                <Droplets className="w-3.5 h-3.5 shrink-0" />
                                <span>{sim.isBackwashing ? sim.valveMode.toUpperCase() : tdsLabel}</span>
                            </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-mono font-bold">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <span>Sealed: {sim.sealedCount}</span>
                            </span>

                <button
                    type="button"
                    onClick={() => sim.setIsPlaying((p) => !p)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title={sim.isPlaying ? 'Pause simulation' : 'Play simulation'}
                    aria-label={sim.isPlaying ? 'Pause simulation' : 'Play simulation'}
                >
                  {sim.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>

                <button
                    type="button"
                    onClick={sim.handleReset}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Reset simulation"
                    aria-label="Reset simulation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                {inTheater && (
                    <button
                        type="button"
                        onClick={sim.closeTheaterMode}
                        className="hidden md:inline-flex p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white border border-white/15 transition-colors cursor-pointer"
                        title="Close Theater Mode (Esc)"
                        aria-label="Close Theater Mode"
                    >
                      <X className="w-4 h-4" />
                    </button>
                )}
              </div>
            </div>

            {/* FULL-WIDTH 3D SHOWROOM CONTAINER */}
            <div className="rounded-2xl overflow-hidden border border-sky-400/30 dark:border-sky-300/20 bg-[#071929] shadow-xl">
              {/* Crisp HTML Architecture & Flow Key Header Bar */}
              <div className="px-3.5 py-2 bg-[#040e1a]/95 border-b border-sky-400/20 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold text-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30 tracking-wider uppercase">
                                    Outdoors (Steps 1–2)
                                </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 tracking-wider uppercase">
                                    Indoors — Purification &amp; Refilling (Steps 3–8)
                                </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] sm:text-xs font-bold">
                  <span className="text-slate-400 uppercase tracking-wider font-black">Flow Key:</span>
                  <span className="inline-flex items-center gap-1.5 text-amber-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
                                    Raw Well (1→3)
                                </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
                                    Pre-Filtered (3→5)
                                </span>
                  <span className="inline-flex items-center gap-1.5 text-sky-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_6px_#38bdf8]" />
                                    Purified RO (5→8)
                                </span>
                  <span className="inline-flex items-center gap-1.5 text-rose-200">
                                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_6px_#ef4444]" />
                                    Reject / Drain
                                </span>
                </div>
              </div>

              {/* 3D Cutaway Viewport */}
              <div
                  onMouseMove={sim.handlePointerMove}
                  onMouseLeave={sim.handlePointerLeave}
                  className={`relative w-full aspect-[1136/434] overflow-hidden bg-[#071929] ${
                      inTheater ? 'max-h-[60vh]' : ''
                  }`}
              >
                <Sim3DStyles />

                {sim.canManualCap && (
                    <button
                        type="button"
                        onClick={sim.handleCapAndSeal}
                        className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg animate-pulse cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Snap Cap &amp; Seal!</span>
                    </button>
                )}

                {sim.zoomFocus && (
                    <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-lime-400/45 text-xs font-extrabold text-lime-300 backdrop-blur-md shadow-md">
                                    <span>
                                        Inspecting Step {sim.activeStep}:{' '}
                                      {sim.currentStage.shortName.replace(/^\d+\.\s*/, '')}
                                    </span>
                      <button
                          type="button"
                          onClick={sim.toggleZoomFocus}
                          className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] cursor-pointer"
                      >
                        Reset Zoom
                      </button>
                    </div>
                )}

                <div style={sim.stageTiltStyle} className="w-full h-full overflow-hidden">
                  <svg
                      viewBox="12 34 1136 434"
                      className="w-full h-full block"
                      preserveAspectRatio="xMidYMid slice"
                  >
                    <Sim3DDefs
                        jugLeftX={sim.jugLeftX}
                        jugRightX={sim.jugRightX}
                        jugCx={sim.jugCx}
                        jugBodyTopY={sim.jugBodyTopY}
                        jugBottomY={sim.jugBottomY}
                    />

                    <g style={sim.cameraZoomStyle}>
                      <ShowroomArchitecture3D
                          lighting={sim.lighting}
                          parallaxX={
                            sim.viewAngle === 'angled' && !sim.zoomFocus
                                ? sim.parallax.x
                                : 0
                          }
                          parallaxY={
                            sim.viewAngle === 'angled' && !sim.zoomFocus
                                ? sim.parallax.y
                                : 0
                          }
                      />

                      <g transform={planeTransform}>
                        {STAGE_SPOTLIGHTS.map((sp) => (
                            <StageSpotlight
                                key={sp.step}
                                active={sim.activeStep === sp.step}
                                cx={sp.cx}
                                cy={sp.cy}
                                rx={sp.rx}
                                ry={sp.ry}
                                wallY={sp.wallY}
                                wallR={sp.wallR}
                            />
                        ))}

                        {FLOOR_SHADOWS.map((sh, i) => (
                            <FloorShadow
                                key={i}
                                cx={sh.cx}
                                cy={sh.cy}
                                rx={sh.rx}
                                ry={sh.ry}
                                opacity={sh.opacity}
                            />
                        ))}

                        <RefillSimPipes
                            activeStep={sim.activeStep}
                            isPlaying={sim.isPlaying}
                            isBackwashing={sim.isBackwashing}
                            jugPhase={sim.jugPhase}
                            jugCx={sim.jugCx}
                        />

                        <RefillSimStations
                            activeStep={sim.activeStep}
                            setActiveStep={sim.setActiveStep}
                            isPlaying={sim.isPlaying}
                            isBackwashing={sim.isBackwashing}
                            dirtLevel={sim.dirtLevel}
                            lighting={sim.lighting}
                            specAlpha={sim.specAlpha}
                            inletPsi={sim.inletPsi}
                            roPsi={sim.roPsi}
                            rawTankLevel={sim.rawTankLevel}
                            productTankLevel={sim.productTankLevel}
                        />

                        <RefillSimJugBay
                            activeStep={sim.activeStep}
                            setActiveStep={sim.setActiveStep}
                            jugFill={sim.jugFill}
                            jugPhase={sim.jugPhase}
                            isWaterStreaming={sim.isWaterStreaming}
                            isCapVisible={sim.isCapVisible}
                            handleCapAndSeal={sim.handleCapAndSeal}
                            jugCx={sim.jugCx}
                            jugLeftX={sim.jugLeftX}
                            jugRightX={sim.jugRightX}
                            jugWidth={sim.jugWidth}
                            jugBottomY={sim.jugBottomY}
                            jugBodyTopY={sim.jugBodyTopY}
                            jugWaterHeight={sim.jugWaterHeight}
                            jugWaterTopY={sim.jugWaterTopY}
                            specAlpha={sim.specAlpha}
                        />

                        <StepBadges3D
                            activeStep={sim.activeStep}
                            setActiveStep={sim.setActiveStep}
                            jugCx={sim.jugCx}
                        />
                      </g>
                    </g>
                  </svg>
                </div>
              </div>
            </div>

            {/* Connected 1 -> 8 Sequential Flow Chain Bar + FRP Valve Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {STAGES.map((st, idx) => {
                  const isSelected = sim.activeStep === st.step;
                  const isCompleted = st.step < sim.activeStep;
                  const dotColor = STAGE_DOT_CLASS[st.stageColor] || 'bg-sky-400';
                  return (
                      <React.Fragment key={st.step}>
                        <button
                            type="button"
                            onClick={() => sim.setActiveStep(st.step)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer border ${
                                isSelected
                                    ? 'bg-[#8DB600] text-white border-[#a3e635] shadow-sm scale-[1.02]'
                                    : isCompleted
                                        ? 'bg-emerald-500/12 dark:bg-emerald-500/15 text-slate-800 dark:text-emerald-200 border-emerald-500/30 hover:bg-emerald-500/20'
                                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700'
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
                                className={`w-3.5 h-3.5 shrink-0 ${
                                    st.step < sim.activeStep
                                        ? 'text-[#8DB600] dark:text-[#a3e635]'
                                        : 'text-slate-400 dark:text-slate-600'
                                }`}
                            />
                        )}
                      </React.Fragment>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                <div className="inline-flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                    FRP Valve:
                                </span>
                  <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60">
                    {VALVE_MODES.map((mode) => (
                        <button
                            key={mode.id}
                            type="button"
                            onClick={() => sim.selectValveMode(mode.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                sim.valveMode === mode.id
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

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {sim.cleanlinessPct >= 80 && !sim.isBackwashing ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>Media Clean ({sim.cleanlinessPct}%)</span>
                                    </span>
                  ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold">
                                        <RefreshCw
                                            className={`w-4 h-4 shrink-0 ${
                                                sim.isBackwashing ? 'animate-spin' : ''
                                            }`}
                                        />
                                        <span>
                                            {sim.isBackwashing
                                                ? `Flushing (${sim.cleanlinessPct}%)`
                                                : `Cleanliness: ${sim.cleanlinessPct}%`}
                                        </span>
                                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* WIDE, READABLE STEP DEFINITION & CONTENTS CARD */}
            <div
                aria-live="polite"
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                    useDarkSurface
                        ? `bg-slate-900/90 ${accentTheme.border}`
                        : `bg-slate-50/95 ${accentTheme.border}`
                }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
                {/* Left Half: Title, Operating Specs, What It Does & Step Navigation */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#8DB600] text-white shadow-xs">
                                            Step {sim.currentStage.step} of 8
                                        </span>
                      <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${accentTheme.badge}`}
                      >
                                            {sim.currentStage.zone}
                                        </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-white/80 dark:bg-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800">
                                            <Gauge className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400 shrink-0" />
                                            <span>{sim.currentStage.specs}</span>
                                        </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-black leading-snug text-slate-900 dark:text-white">
                      {sim.currentStage.title}
                    </h3>

                    <div
                        className={`p-3.5 rounded-xl border ${
                            useDarkSurface
                                ? 'bg-slate-950/90 border-slate-800'
                                : 'bg-white border-slate-200/90 shadow-2xs'
                        }`}
                    >
                      <div
                          className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wider mb-1 ${accentTheme.heading}`}
                      >
                        <Info className="w-4 h-4 shrink-0" />
                        <span>What This Step Does</span>
                      </div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                        {sim.currentStage.functionLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                        type="button"
                        onClick={sim.stepPrev}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                        title="Previous Stage"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Prev Step</span>
                    </button>

                    <button
                        type="button"
                        onClick={sim.stepNext}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#8DB600] hover:bg-[#7a9e00] text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-sm"
                        title="Next Stage"
                    >
                      <span>Next Step</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Right Half: 2-Column Equipment & Media Contents Grid */}
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#6b8e00] dark:text-lime-400">
                    <Layers className="w-4 h-4 shrink-0" />
                    <span>What Step {sim.currentStage.step} Contains Inside</span>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(sim.currentStage.contains || []).map((part, idx) => (
                        <li
                            key={part}
                            className={`flex items-center gap-3 px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-bold leading-snug ${
                                useDarkSurface
                                    ? 'bg-slate-950/90 border-slate-800 text-slate-100'
                                    : 'bg-white border-slate-200/90 text-slate-800 shadow-2xs'
                            }`}
                        >
                                            <span
                                                className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${accentTheme.bullet}`}
                                            >
                                                {idx + 1}
                                            </span>
                          <span>{part}</span>
                        </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
    );
  };

  if (sim.isTheaterMode && portalReady && typeof document !== 'undefined') {
    return (
        <>
          <div
              className={`hidden md:flex w-full min-h-[380px] rounded-3xl border border-dashed flex-col items-center justify-center gap-3 p-6 text-center ${
                  darkMode
                      ? 'bg-slate-900/50 border-sky-400/25 text-slate-300'
                      : 'bg-slate-50 border-slate-300 text-slate-600'
              }`}
          >
            <Maximize2 className="w-7 h-7 text-[#8DB600] dark:text-lime-400" />
            <p className="text-sm font-bold">
              3D Purification Plant is currently open in Full-Screen Theater Mode.
            </p>
            <button
                type="button"
                onClick={sim.closeTheaterMode}
                className="px-4 py-2 rounded-xl bg-[#8DB600] hover:bg-[#7a9e00] text-white text-xs font-extrabold cursor-pointer shadow-sm"
            >
              Return to Inline View
            </button>
          </div>
          {createPortal(renderSimulatorBody(true), document.body)}
        </>
    );
  }

  return renderSimulatorBody(false);
}