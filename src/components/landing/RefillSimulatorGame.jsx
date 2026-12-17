'use client';

import React from 'react';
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

const VALVE_MODES = [
  { id: 'service', label: 'Service' },
  { id: 'backwash', label: 'Backwash' },
  { id: 'rinse', label: 'Fast Rinse' }
];

const STAGE_SPOTLIGHTS = [
  { step: 1, cx: 76, cy: 296, rx: 44, ry: 10, wallY: 235, wallR: 80 },
  { step: 2, cx: 186, cy: 376, rx: 52, ry: 11, wallY: 240, wallR: 95 },
  { step: 3, cx: 400, cy: 246, rx: 92, ry: 14, wallY: 175, wallR: 115 },
  { step: 4, cx: 396, cy: 395, rx: 88, ry: 12, wallY: 345, wallR: 92 },
  { step: 5, cx: 632, cy: 162, rx: 96, ry: 14, wallY: 140, wallR: 105 },
  { step: 6, cx: 784, cy: 376, rx: 54, ry: 11, wallY: 240, wallR: 95 },
  { step: 7, cx: 912, cy: 395, rx: 68, ry: 12, wallY: 260, wallR: 110 },
  { step: 8, cx: 1066, cy: 406, rx: 68, ry: 13, wallY: 285, wallR: 105 }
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
                                              tdsLabel = 'TDS: 002 PPM'
                                            }) {
  const sim = useRefillSimulatorState();
  const planeTransform =
      sim.viewAngle === 'angled'
          ? `translate(${(sim.parallax.x * 3).toFixed(2)}, ${(sim.parallax.y * 1.6).toFixed(2)})`
          : undefined;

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
              {stationName} • {sim.currentStage.zone} • STEP {sim.currentStage.step} OF 8
            </span>
            </div>
            <h3 className="text-xs sm:text-base font-black leading-snug line-clamp-2 sm:line-clamp-1">
              Step {sim.currentStage.step}: {sim.currentStage.title}
            </h3>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[9.5px] sm:text-[10px] font-mono font-bold transition-colors whitespace-nowrap ${
                  sim.isBackwashing
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/35'
                      : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25'
              }`}
          >
            <Droplets className="w-3 h-3 shrink-0" />
            <span>{sim.isBackwashing ? sim.valveMode.toUpperCase() : tdsLabel}</span>
          </span>

            <button
                type="button"
                onClick={() => sim.setIsPlaying((p) => !p)}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title={sim.isPlaying ? 'Pause simulation' : 'Play simulation'}
                aria-label={sim.isPlaying ? 'Pause simulation' : 'Play simulation'}
            >
              {sim.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
                type="button"
                onClick={sim.handleReset}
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
                onClick={sim.toggleViewAngle}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                    sim.viewAngle === 'angled'
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
                title="Toggle 3D camera perspective"
            >
              <Box className="w-3 h-3 shrink-0" />
              <span>View: {sim.viewAngle === 'angled' ? '3D Perspective' : 'Front Elevation'}</span>
            </button>

            <button
                type="button"
                onClick={sim.cycleLighting}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                title="Cycle showroom lighting intensity"
            >
              <Sun className="w-3 h-3 shrink-0 text-amber-500" />
              <span>Light: {sim.lighting.label}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {sim.canManualCap && (
                <button
                    type="button"
                    onClick={sim.handleCapAndSeal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm animate-pulse cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Snap Cap &amp; Seal!</span>
                </button>
            )}

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10.5px] font-mono font-bold">
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span>Sealed: {sim.sealedCount}</span>
          </span>
          </div>
        </div>

        {/* Interactive 3D Cutaway Station Showroom */}
        <div
            onMouseMove={sim.handlePointerMove}
            onMouseLeave={sim.handlePointerLeave}
            className="relative flex-1 min-h-[230px] sm:min-h-[300px] my-1.5 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-[#020710] p-0.5 sm:p-1 shadow-inner"
        >
          <Sim3DStyles />

          <div style={sim.stageTiltStyle} className="w-full h-full rounded-xl overflow-hidden">
            <svg viewBox="0 0 1160 475" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
              <Sim3DDefs
                  jugLeftX={sim.jugLeftX}
                  jugRightX={sim.jugRightX}
                  jugCx={sim.jugCx}
                  jugBodyTopY={sim.jugBodyTopY}
                  jugBottomY={sim.jugBottomY}
              />

              <ShowroomArchitecture3D
                  lighting={sim.lighting}
                  parallaxX={sim.viewAngle === 'angled' ? sim.parallax.x : 0}
                  parallaxY={sim.viewAngle === 'angled' ? sim.parallax.y : 0}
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
            </svg>
          </div>
        </div>

        {/* Connected 1 -> 8 Sequential Flow Chain Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STAGES.map((st, idx) => {
            const isSelected = sim.activeStep === st.step;
            const isCompleted = st.step < sim.activeStep;
            const dotColor = STAGE_DOT_CLASS[st.stageColor] || 'bg-sky-400';
            return (
                <React.Fragment key={st.step}>
                  <button
                      type="button"
                      onClick={() => sim.setActiveStep(st.step)}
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

        {/* Interactive Controls & Stage Tour Footer */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex flex-col gap-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              FRP Valve:
            </span>

              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60">
                {VALVE_MODES.map((mode) => (
                    <button
                        key={mode.id}
                        type="button"
                        onClick={() => sim.selectValveMode(mode.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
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

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
              {sim.cleanlinessPct >= 80 && !sim.isBackwashing ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Media Clean ({sim.cleanlinessPct}%)</span>
              </span>
              ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                <RefreshCw
                    className={`w-3.5 h-3.5 shrink-0 ${sim.isBackwashing ? 'animate-spin' : ''}`}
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-medium leading-snug">
              {sim.currentStage.detail}
            </p>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <button
                  type="button"
                  onClick={sim.stepPrev}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-[11px] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Previous Stage"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>

              <button
                  type="button"
                  onClick={sim.stepNext}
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