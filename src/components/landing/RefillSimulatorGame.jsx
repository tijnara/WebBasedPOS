// src/components/landing/RefillSimulatorGame.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { waterSoundEngine } from '../../utils/waterSoundEngine';
import {
    useRefillGamePlayer,
    useRefillGameLeaderboard,
    useRecordRefillRun
} from '../../hooks/useRefillGame';
import RefillSimulatorHud from './RefillSimulatorHud';

export default function RefillSimulatorGame({
                                                darkMode = false,
                                                stationName = 'SEASIDE',
                                                tdsLabel = 'TDS: 002 PPM'
                                            }) {
    const inlineMountRef = useRef(null);
    const expandedMountRef = useRef(null);

    const { identity, savedPlayer, rerollGuestName } = useRefillGamePlayer();
    const { data: leaderboard = [], isLoading: isLoadingBoard } = useRefillGameLeaderboard(8);
    const recordRun = useRecordRefillRun();

    const [jugType, setJugType] = useState('round');
    const [phase, setPhase] = useState('sanitize');
    const [sanitizePct, setSanitizePct] = useState(0);
    const [liters, setLiters] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [jugsCompleted, setJugsCompleted] = useState(0);
    const [lastResult, setLastResult] = useState(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [hasHydratedStats, setHasHydratedStats] = useState(false);
    const [webglUnavailable, setWebglUnavailable] = useState(false);

    useEffect(() => {
        if (savedPlayer && !hasHydratedStats) {
            setScore(savedPlayer.total_score || 0);
            setJugsCompleted(savedPlayer.jugs_completed || 0);
            setHasHydratedStats(true);
        }
    }, [savedPlayer, hasHydratedStats]);

    useEffect(() => {
        waterSoundEngine.setEnabled(soundEnabled);
    }, [soundEnabled]);

    useEffect(() => {
        return () => {
            waterSoundEngine.stopAll();
        };
    }, []);

    const simRef = useRef({
        jugType: 'round',
        phase: 'sanitize',
        sanitizePct: 0,
        liters: 0,
        isHolding: false,
        capAnim: 0,
        lastHudSync: 0,
        rotY: -0.15
    });

    simRef.current.jugType = jugType;
    simRef.current.phase = phase;

    const startNextJug = useCallback((nextType) => {
        waterSoundEngine.stopAll();
        const chosen = nextType || simRef.current.jugType;
        if (nextType) setJugType(nextType);
        simRef.current.jugType = chosen;
        simRef.current.phase = 'sanitize';
        simRef.current.sanitizePct = 0;
        simRef.current.liters = 0;
        simRef.current.isHolding = false;
        simRef.current.capAnim = 0;
        simRef.current.rotY = chosen === 'slim' ? -0.28 : -0.14;

        setSanitizePct(0);
        setLiters(0);
        setLastResult(null);
        setPhase('sanitize');
    }, []);

    const finalizeFillAndSeal = useCallback(
        (finalLiters, isOverflow = false) => {
            waterSoundEngine.stopAll();
            simRef.current.isHolding = false;
            simRef.current.phase = 'result';
            simRef.current.capAnim = isOverflow ? 0 : 0.01;
            setPhase('result');
            setLiters(finalLiters);

            if (isOverflow || finalLiters > 20.08) {
                waterSoundEngine.playOverflowSlosh();
                setStreak(0);
                setLastResult({
                    grade: 'OVERFLOW',
                    liters: finalLiters.toFixed(2),
                    points: 0,
                    message: 'Spilled over 20.00 L! Release valve inside the green ring.'
                });

                if (identity) {
                    recordRun.mutate({
                        identity,
                        jugType: simRef.current.jugType,
                        litersFilled: finalLiters,
                        grade: 'OVERFLOW',
                        pointsEarned: 0,
                        streakCount: 0,
                        newTotalScore: score,
                        newJugsCompleted: jugsCompleted,
                        isPerfectSeal: false
                    });
                }
                return;
            }

            waterSoundEngine.playCapSnap();
            const diff = Math.abs(20.0 - finalLiters);
            const isPerfect = finalLiters >= 19.82 && finalLiters <= 20.05;
            const isGood = finalLiters >= 19.45 && finalLiters < 19.82;

            const nextStreak = isPerfect || isGood ? streak + 1 : 0;
            const earned = isPerfect
                ? 150 + nextStreak * 25
                : isGood
                    ? 100 + nextStreak * 10
                    : Math.max(25, Math.round((finalLiters / 20) * 70));

            if (isPerfect) {
                setTimeout(() => waterSoundEngine.playPerfectSeal(), 100);
            }

            const nextTotalScore = score + earned;
            const nextJugsCount = jugsCompleted + 1;
            const grade = isPerfect ? 'PERFECT SEAL' : isGood ? 'GOOD FILL' : 'UNDERFILLED';

            setScore(nextTotalScore);
            setStreak(nextStreak);
            setJugsCompleted(nextJugsCount);

            setLastResult({
                grade,
                liters: finalLiters.toFixed(2),
                points: earned,
                message: isPerfect
                    ? `Spot-on ${finalLiters.toFixed(2)} L! 3D sanitary cap locked.`
                    : isGood
                        ? `Clean ${finalLiters.toFixed(2)} L fill & seal! (${diff.toFixed(2)} L from 20.00 L)`
                        : `Sealed at ${finalLiters.toFixed(2)} L. Aim for 19.82–20.00 L for bonus points!`
            });

            if (identity) {
                recordRun.mutate({
                    identity,
                    jugType: simRef.current.jugType,
                    litersFilled: finalLiters,
                    grade,
                    pointsEarned: earned,
                    streakCount: nextStreak,
                    newTotalScore: nextTotalScore,
                    newJugsCompleted: nextJugsCount,
                    isPerfectSeal: isPerfect
                });
            }
        },
        [identity, jugsCompleted, recordRun, score, streak]
    );

    const finalizeRef = useRef(finalizeFillAndSeal);
    finalizeRef.current = finalizeFillAndSeal;

    const handleHoldStart = useCallback(() => {
        const curPhase = simRef.current.phase;
        if (curPhase === 'sanitize') {
            simRef.current.isHolding = true;
            waterSoundEngine.startSanitizeSpray();
        } else if (curPhase === 'fill') {
            simRef.current.isHolding = true;
            waterSoundEngine.startWaterFlow(simRef.current.liters);
        } else if (curPhase === 'cap') {
            finalizeRef.current(simRef.current.liters, false);
        }
    }, []);

    const handleHoldEnd = useCallback(() => {
        if (!simRef.current.isHolding) return;
        simRef.current.isHolding = false;
        waterSoundEngine.stopAll();

        if (simRef.current.phase === 'sanitize') {
            setSanitizePct(Math.round(simRef.current.sanitizePct));
        } else if (simRef.current.phase === 'fill') {
            const currentL = simRef.current.liters;
            setLiters(Number(currentL.toFixed(2)));
            if (currentL >= 19.5 && currentL <= 20.08) {
                simRef.current.phase = 'cap';
                setPhase('cap');
            }
        }
    }, []);

    useEffect(() => {
        const onGlobalPointerRelease = () => {
            if (simRef.current.isHolding) {
                handleHoldEnd();
            }
        };

        const onKeyDown = (e) => {
            if (
                e.code === 'Space' &&
                document.activeElement?.tagName !== 'INPUT' &&
                document.activeElement?.tagName !== 'TEXTAREA'
            ) {
                const p = simRef.current.phase;
                if (p === 'sanitize' || p === 'fill' || p === 'cap') {
                    e.preventDefault();
                    if (!e.repeat) handleHoldStart();
                }
            }
        };

        const onKeyUp = (e) => {
            if (e.code === 'Space') handleHoldEnd();
        };

        window.addEventListener('pointerup', onGlobalPointerRelease);
        window.addEventListener('pointercancel', onGlobalPointerRelease);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('pointerup', onGlobalPointerRelease);
            window.removeEventListener('pointercancel', onGlobalPointerRelease);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [handleHoldStart, handleHoldEnd]);

    useEffect(() => {
        if (!webglUnavailable) return;
        let rafId;
        let lastTime = performance.now();

        const tick2D = (now) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;
            const st = simRef.current;

            if (st.isHolding) {
                if (st.phase === 'sanitize') {
                    st.sanitizePct = Math.min(100, st.sanitizePct + dt * 88);
                    if (st.sanitizePct >= 100) {
                        st.sanitizePct = 100;
                        st.isHolding = false;
                        st.phase = 'fill';
                        waterSoundEngine.stopSanitizeSpray();
                        waterSoundEngine.playSanitizeComplete();
                        setSanitizePct(100);
                        setPhase('fill');
                    }
                } else if (st.phase === 'fill') {
                    st.liters += dt * 6.2;
                    waterSoundEngine.updateWaterFlow(st.liters);
                    if (st.liters >= 20.3) {
                        st.liters = 20.3;
                        finalizeRef.current(20.3, true);
                    }
                }
            }

            if (now - st.lastHudSync > 50) {
                st.lastHudSync = now;
                if (st.phase === 'sanitize') setSanitizePct(Math.round(st.sanitizePct));
                if (st.phase === 'fill') setLiters(Number(st.liters.toFixed(2)));
            }

            rafId = requestAnimationFrame(tick2D);
        };

        rafId = requestAnimationFrame(tick2D);
        return () => cancelAnimationFrame(rafId);
    }, [webglUnavailable]);

    const rankLabel =
        jugsCompleted >= 8
            ? 'Station Master'
            : jugsCompleted >= 4
                ? 'Bay Specialist'
                : jugsCompleted >= 1
                    ? 'Junior Operator'
                    : 'Trainee';

    const sharedHudProps = {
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
        onWebGLUnavailable: () => setWebglUnavailable(true),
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
        isSavingRun: recordRun.isPending,
        leaderboard,
        isLoadingBoard,
        onStartNextJug: startNextJug,
        onHoldStart: handleHoldStart,
        onHoldEnd: handleHoldEnd,
        onSealEarly: () => {
            simRef.current.phase = 'cap';
            setPhase('cap');
        }
    };

    return (
        <>
            {!isExpanded && (
                <div className="w-full h-full">
                    <RefillSimulatorHud {...sharedHudProps} expanded={false} mountRef={inlineMountRef} />
                </div>
            )}

            {isExpanded && (
                <div className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/60">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-[#659000] dark:text-[#a3d100] block">
                                    {stationName.toUpperCase()} • 3D BAY 01 SIMULATOR
                                </span>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    {tdsLabel} • Sanitize, Fill to 20.0L &amp; Snap Seal
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsExpanded(false)}
                                className="px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                        <RefillSimulatorHud {...sharedHudProps} expanded={true} mountRef={expandedMountRef} />
                    </div>
                </div>
            )}
        </>
    );
}