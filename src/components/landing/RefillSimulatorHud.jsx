// src/components/landing/RefillSimulatorHud.jsx
import React from 'react';
import {
    Droplets,
    Sparkles,
    ShieldCheck,
    RotateCcw,
    Trophy,
    Maximize2,
    Minimize2,
    Volume2,
    VolumeX,
    CheckCircle2,
    AlertTriangle,
    Shuffle,
    CloudCheck,
    X
} from 'lucide-react';
import RefillBay2DFallback from './RefillBay2DFallback';
import RefillBay3DCanvas from './RefillBay3DCanvas';

export default function RefillSimulatorHud({
                                               expanded,
                                               jugType,
                                               phase,
                                               sanitizePct,
                                               liters,
                                               score,
                                               streak,
                                               jugsCompleted,
                                               rankLabel,
                                               lastResult,
                                               isExpanded,
                                               showLeaderboard,
                                               setShowLeaderboard,
                                               soundEnabled,
                                               setSoundEnabled,
                                               setIsExpanded,
                                               webglUnavailable,
                                               onWebGLUnavailable,
                                               mountRef,
                                               simRef,
                                               finalizeRef,
                                               darkMode,
                                               stationName,
                                               tdsLabel,
                                               setSanitizePct,
                                               setLiters,
                                               setPhase,
                                               identity,
                                               rerollGuestName,
                                               isSavingRun,
                                               leaderboard,
                                               isLoadingBoard,
                                               onStartNextJug,
                                               onHoldStart,
                                               onHoldEnd,
                                               onSealEarly
                                           }) {
    return (
        <div
            className={`flex flex-col justify-between h-full select-none ${
                expanded ? 'p-5 sm:p-6 gap-4' : 'gap-2'
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-950/75 p-0.5 rounded-lg border border-slate-300/60 dark:border-white/10">
                    <button
                        type="button"
                        onClick={() => onStartNextJug('round')}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                            jugType === 'round'
                                ? 'bg-[#8DB600] text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        Round 20L
                    </button>
                    <button
                        type="button"
                        onClick={() => onStartNextJug('slim')}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                            jugType === 'slim'
                                ? 'bg-[#8DB600] text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        Slim w/ Faucet
                    </button>
                </div>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setShowLeaderboard((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-[10px] font-mono font-black transition-colors cursor-pointer"
                        title="View saved guest & staff leaderboard"
                    >
                        <Trophy className="w-3 h-3" />
                        <span>{score}</span>
                        {streak > 1 && <span className="text-[#8DB600]">x{streak}</span>}
                    </button>

                    <button
                        type="button"
                        onClick={() => setSoundEnabled((s) => !s)}
                        className="p-1 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-[#8DB600] cursor-pointer"
                        title={soundEnabled ? 'Mute water sound effects' : 'Enable water sound effects'}
                    >
                        {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsExpanded((prev) => !prev)}
                        className="p-1 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-[#8DB600] cursor-pointer"
                        title={expanded ? 'Exit full bay view' : 'Expand 3D refill bay'}
                    >
                        {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                    </button>
                </div>
            </div>

            <div
                className={`relative w-full rounded-2xl overflow-hidden border border-slate-200/70 dark:border-white/10 bg-gradient-to-b from-cyan-500/5 via-transparent to-lime-500/10 ${
                    expanded ? 'h-[320px] sm:h-[370px]' : 'h-[210px] sm:h-[235px]'
                }`}
            >
                {webglUnavailable ? (
                    <RefillBay2DFallback
                        jugType={jugType}
                        phase={phase}
                        sanitizePct={sanitizePct}
                        liters={liters}
                        darkMode={darkMode}
                        stationName={stationName}
                    />
                ) : (
                    <RefillBay3DCanvas
                        mountRef={mountRef}
                        simRef={simRef}
                        finalizeRef={finalizeRef}
                        darkMode={darkMode}
                        isExpanded={isExpanded}
                        stationName={stationName}
                        tdsLabel={tdsLabel}
                        setSanitizePct={setSanitizePct}
                        setLiters={setLiters}
                        setPhase={setPhase}
                        onWebGLUnavailable={onWebGLUnavailable}
                    />
                )}

                <div className="pointer-events-none absolute top-2 left-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-950/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[10px] font-mono font-black">
                    <span className="text-[#659000] dark:text-[#a3d100]">
                        {phase === 'sanitize'
                            ? `SANITARY: ${sanitizePct}%`
                            : `${liters.toFixed(2)} / 20.00 L`}
                    </span>
                </div>

                <div className="pointer-events-none absolute top-2 right-2.5 px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-950/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[9px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {rankLabel} ({jugsCompleted})
                </div>

                {identity && (
                    <div className="absolute bottom-2 inset-x-2.5 flex items-center justify-between gap-2 pointer-events-none">
                        <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-950/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[9.5px] font-bold text-slate-700 dark:text-slate-200 max-w-[72%]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] shrink-0" />
                            <span className="truncate">{identity.playerName}</span>
                            {identity.isGuest && (
                                <button
                                    type="button"
                                    onClick={rerollGuestName}
                                    className="text-slate-400 hover:text-[#8DB600] transition-colors cursor-pointer shrink-0"
                                    title="Generate new random guest name"
                                >
                                    <Shuffle className="w-2.5 h-2.5" />
                                </button>
                            )}
                        </div>

                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-950/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[9px] font-mono font-bold text-slate-500 dark:text-slate-400">
                            <CloudCheck
                                className={`w-3 h-3 ${
                                    isSavingRun ? 'text-amber-500 animate-pulse' : 'text-[#8DB600]'
                                }`}
                            />
                            <span>{isSavingRun ? 'Saving...' : 'Saved'}</span>
                        </div>
                    </div>
                )}

                {showLeaderboard && (
                    <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-md flex flex-col p-3 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-black uppercase tracking-wider">
                                <Trophy className="w-3.5 h-3.5" />
                                <span>Top Refillers (Live DB)</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowLeaderboard(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                            {isLoadingBoard ? (
                                <p className="text-[11px] text-slate-400 text-center py-6">
                                    Loading leaderboard...
                                </p>
                            ) : leaderboard.length === 0 ? (
                                <p className="text-[11px] text-slate-400 text-center py-6">
                                    No saved runs yet — complete a refill to claim #1!
                                </p>
                            ) : (
                                leaderboard.map((row, idx) => {
                                    const isMe = row.player_key === identity?.playerKey;
                                    return (
                                        <div
                                            key={row.id || row.player_key}
                                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[10.5px] border ${
                                                isMe
                                                    ? 'bg-[#8DB600]/20 border-[#8DB600]/50 text-white'
                                                    : 'bg-white/5 border-white/10 text-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="font-mono font-black text-amber-400 w-4 shrink-0">
                                                    #{idx + 1}
                                                </span>
                                                <span className="font-bold truncate">{row.player_name}</span>
                                                <span className="text-[8.5px] uppercase px-1.5 py-0.2 rounded bg-white/10 text-slate-300 shrink-0">
                                                    {row.is_guest ? 'Guest' : 'Staff'}
                                                </span>
                                            </div>
                                            <div className="font-mono font-black text-[#a3d100] shrink-0 ml-2">
                                                {row.total_score} pts
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {phase === 'result' && lastResult && !showLeaderboard && (
                    <div className="absolute inset-0 z-20 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-2xl p-3.5 max-w-[260px] w-full text-center shadow-xl space-y-2">
                            <div className="flex items-center justify-center gap-1.5">
                                {lastResult.grade === 'OVERFLOW' ? (
                                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4 text-[#8DB600]" />
                                )}
                                <span
                                    className={`text-xs font-black uppercase tracking-wider ${
                                        lastResult.grade === 'OVERFLOW'
                                            ? 'text-rose-500'
                                            : 'text-[#659000] dark:text-[#a3d100]'
                                    }`}
                                >
                                    {lastResult.grade}
                                </span>
                            </div>

                            <div className="text-xl font-mono font-black text-slate-900 dark:text-white">
                                {lastResult.liters} L{' '}
                                {lastResult.points > 0 && (
                                    <span className="text-xs text-[#8DB600]">+{lastResult.points} pts</span>
                                )}
                            </div>

                            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                                {lastResult.message}
                            </p>

                            <button
                                type="button"
                                onClick={() => onStartNextJug()}
                                className="w-full py-2 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Next 3D Container</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2">
                {phase === 'sanitize' && (
                    <button
                        type="button"
                        onPointerDown={onHoldStart}
                        onPointerUp={onHoldEnd}
                        onPointerCancel={onHoldEnd}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-500 hover:from-cyan-500 hover:to-sky-400 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 touch-none select-none active:scale-[0.98] transition-all cursor-pointer"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Step 1: Hold to Ozone Sanitize ({sanitizePct}%)</span>
                    </button>
                )}

                {phase === 'fill' && (
                    <>
                        <button
                            type="button"
                            onPointerDown={onHoldStart}
                            onPointerUp={onHoldEnd}
                            onPointerCancel={onHoldEnd}
                            style={{
                                background:
                                    'linear-gradient(135deg, #8DB600 0%, #65a30d 55%, #0d9488 100%)'
                            }}
                            className="flex-1 py-2.5 px-3 rounded-xl text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 touch-none select-none active:scale-[0.98] transition-all cursor-pointer"
                        >
                            <Droplets className="w-3.5 h-3.5" />
                            <span>Step 2: Hold Valve ({liters.toFixed(1)}L / 20.0L)</span>
                        </button>
                        {liters >= 15 && (
                            <button
                                type="button"
                                onClick={onSealEarly}
                                className="py-2.5 px-3 rounded-xl bg-slate-800 dark:bg-slate-700 text-white font-bold text-xs cursor-pointer active:scale-95"
                            >
                                Seal
                            </button>
                        )}
                    </>
                )}

                {phase === 'cap' && (
                    <button
                        type="button"
                        onClick={() => finalizeRef.current(simRef.current.liters, false)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#8DB600] to-emerald-600 text-white font-black text-xs shadow-md animate-pulse flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Step 3: Tap to Snap Sanitary Cap!</span>
                    </button>
                )}

                {phase === 'result' && (
                    <button
                        type="button"
                        onClick={() => onStartNextJug()}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Refill Another 3D Container</span>
                    </button>
                )}
            </div>
        </div>
    );
}