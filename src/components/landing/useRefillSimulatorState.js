// src/components/landing/useRefillSimulatorState.js
import { useState, useEffect, useCallback, useRef } from 'react';
import { STAGES, LIGHTING_PRESETS } from './refillSim3DPrimitives';

const LIGHT_ORDER = ['balanced', 'studio', 'uv_night'];
const MOBILE_BREAKPOINT_PX = 768;

const STEP_ZOOM_TARGETS = {
    1: { x: 110, y: 275, scale: 1.72 },
    2: { x: 190, y: 265, scale: 1.72 },
    3: { x: 405, y: 185, scale: 1.68 },
    4: { x: 400, y: 345, scale: 1.78 },
    5: { x: 640, y: 185, scale: 1.72 },
    6: { x: 785, y: 265, scale: 1.72 },
    7: { x: 915, y: 275, scale: 1.72 },
    8: { x: 1040, y: 280, scale: 1.72 }
};

export function useRefillSimulatorState() {
    const [activeStep, setActiveStepState] = useState(1);
    const [isPlaying, setIsPlaying] = useState(true);
    const [valveMode, setValveMode] = useState('service'); // 'service' | 'backwash' | 'rinse'

    // 3D Camera Angle, Step Zoom, Desktop Theater Mode & Lighting State
    const [viewAngle, setViewAngle] = useState('angled'); // 'angled' | 'front'
    const [zoomFocus, setZoomFocus] = useState(false);
    const [isTheaterMode, setIsTheaterMode] = useState(false);
    const [lightKey, setLightKey] = useState('balanced'); // 'balanced' | 'studio' | 'uv_night'
    const [parallax, setParallax] = useState({ x: 0, y: 0 });

    // Jug Filling & Cap-and-Seal State Machine
    const [jugFill, setJugFill] = useState(44);
    const [jugPhase, setJugPhase] = useState('filling');
    const [sealedCount, setSealedCount] = useState(0);

    // Media dirt & live hydraulic telemetry
    const [dirtLevel, setDirtLevel] = useState(14);
    const [simTick, setSimTick] = useState(0);

    const manualHoldUntilRef = useRef(0);

    const setActiveStep = useCallback((nextStepOrUpdater) => {
        manualHoldUntilRef.current = Date.now() + 7500;
        setActiveStepState(nextStepOrUpdater);
    }, []);

    const lighting = LIGHTING_PRESETS[lightKey] || LIGHTING_PRESETS.balanced;

    // Lock background body scroll, bind keyboard shortcuts, and auto-exit if resized down to mobile
    useEffect(() => {
        if (!isTheaterMode || typeof window === 'undefined' || typeof document === 'undefined') {
            return undefined;
        }

        if (window.innerWidth < MOBILE_BREAKPOINT_PX) {
            setIsTheaterMode(false);
            return undefined;
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsTheaterMode(false);
            } else if (e.key === 'ArrowRight') {
                manualHoldUntilRef.current = Date.now() + 7500;
                setActiveStepState((s) => (s >= 8 ? 1 : s + 1));
            } else if (e.key === 'ArrowLeft') {
                manualHoldUntilRef.current = Date.now() + 7500;
                setActiveStepState((s) => (s <= 1 ? 8 : s - 1));
            }
        };

        const handleResize = () => {
            if (window.innerWidth < MOBILE_BREAKPOINT_PX) {
                setIsTheaterMode(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', handleResize);
        return () => {
            document.body.style.overflow = prevOverflow || '';
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', handleResize);
        };
    }, [isTheaterMode]);

    // Smooth 50ms fluid physics & hydraulic oscillation loop
    useEffect(() => {
        if (!isPlaying) return undefined;

        const timer = setInterval(() => {
            setSimTick((t) => (t + 1) % 10000);

            if (valveMode === 'service') {
                if (jugPhase === 'filling') {
                    setJugFill((prev) => {
                        const speed = prev > 88 ? 0.42 : 0.62;
                        return prev + speed >= 100 ? 100 : +(prev + speed).toFixed(2);
                    });
                }
                setDirtLevel((prev) => Math.min(24, +(prev + 0.02).toFixed(2)));
            } else {
                const flushRate = valveMode === 'backwash' ? 1.15 : 0.78;
                setDirtLevel((prev) => Math.max(0, +(prev - flushRate).toFixed(2)));
            }
        }, 50);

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
            }, 2200);
        } else if (jugPhase === 'sealing') {
            tId = setTimeout(() => {
                setSealedCount((c) => c + 1);
                setJugPhase('slide_out');
            }, 880);
        } else if (jugPhase === 'slide_out') {
            tId = setTimeout(() => {
                setJugFill(10);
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
            if (Date.now() < manualHoldUntilRef.current) return;
            setActiveStepState((prev) => (prev >= 8 ? 1 : prev + 1));
        }, 4600);

        return () => clearInterval(tourTimer);
    }, [isPlaying, valveMode]);

    const handleCapAndSeal = useCallback((e) => {
        if (e) e.stopPropagation();
        manualHoldUntilRef.current = Date.now() + 6000;
        setActiveStepState(8);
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

    const toggleViewAngle = useCallback(() => {
        setViewAngle((v) => (v === 'angled' ? 'front' : 'angled'));
        setParallax({ x: 0, y: 0 });
    }, []);

    const toggleZoomFocus = useCallback(() => {
        setZoomFocus((z) => !z);
    }, []);

    const toggleTheaterMode = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX) {
            setIsTheaterMode(false);
            return;
        }
        setParallax({ x: 0, y: 0 });
        setIsTheaterMode((prev) => !prev);
    }, []);

    const closeTheaterMode = useCallback(() => {
        setParallax({ x: 0, y: 0 });
        setIsTheaterMode(false);
    }, []);

    const handleReset = useCallback(() => {
        manualHoldUntilRef.current = 0;
        setActiveStepState(1);
        setValveMode('service');
        setZoomFocus(false);
        setJugFill(18);
        setJugPhase('filling');
        setSealedCount(0);
        setDirtLevel(14);
        setIsPlaying(true);
    }, []);

    const handlePointerMove = useCallback(
        (e) => {
            if (viewAngle !== 'angled' || zoomFocus) return;
            const rect = e.currentTarget.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
            setParallax({
                x: Math.max(-1, Math.min(1, nx)),
                y: Math.max(-1, Math.min(1, ny))
            });
        },
        [viewAngle, zoomFocus]
    );

    const handlePointerLeave = useCallback(() => {
        setParallax({ x: 0, y: 0 });
    }, []);

    const stepPrev = useCallback(() => {
        manualHoldUntilRef.current = Date.now() + 7500;
        setActiveStepState((s) => (s <= 1 ? 8 : s - 1));
    }, []);

    const stepNext = useCallback(() => {
        manualHoldUntilRef.current = Date.now() + 7500;
        setActiveStepState((s) => (s >= 8 ? 1 : s + 1));
    }, []);

    const selectValveMode = useCallback((modeId) => {
        setValveMode(modeId);
        if (modeId !== 'service') {
            manualHoldUntilRef.current = Date.now() + 8000;
            setActiveStepState(3);
        }
    }, []);

    const currentStage = STAGES[activeStep - 1] || STAGES[0];
    const isBackwashing = valveMode === 'backwash' || valveMode === 'rinse';
    const cleanlinessPct = Math.round(100 - dirtLevel);

    const waveA = Math.sin(simTick * 0.14);
    const waveB = Math.cos(simTick * 0.09);
    const inletPsi = isPlaying ? 42 + waveA * 1.4 : 41;
    const roPsi = isBackwashing ? 18 : isPlaying ? 158 + dirtLevel * 0.25 + waveB * 2.2 : 0;
    const rawTankLevel = 78 + Math.sin(simTick * 0.035) * 2.4;
    const productTankLevel = Math.max(
        66,
        Math.min(
            92,
            85 -
            (jugPhase === 'filling' ? (jugFill - 50) * 0.08 : 0) +
            Math.cos(simTick * 0.04) * 1.2
        )
    );

    const jugCx = 1066;
    const jugLeftX = 1018;
    const jugRightX = 1114;
    const jugWidth = jugRightX - jugLeftX;
    const jugBottomY = 390;
    const jugBodyTopY = 264;
    const jugBodyHeight = jugBottomY - jugBodyTopY;
    const jugWaterHeight = (jugBodyHeight * jugFill) / 100;
    const jugWaterTopY = jugBottomY - jugWaterHeight;

    const isWaterStreaming = !isBackwashing && isPlaying && jugPhase === 'filling';
    const isCapVisible = jugPhase === 'sealing' || jugPhase === 'slide_out';
    const canManualCap =
        !isBackwashing &&
        (jugPhase === 'awaiting_cap' || (jugPhase === 'filling' && jugFill >= 85));

    const stageTiltStyle =
        viewAngle === 'angled' && !zoomFocus
            ? {
                transform: `perspective(1450px) rotateX(${(2.4 - parallax.y * 1.6).toFixed(2)}deg) rotateY(${(-1.5 + parallax.x * 2.1).toFixed(2)}deg) scale(1.016)`,
                transformStyle: 'preserve-3d',
                transition: 'transform 180ms ease-out'
            }
            : {
                transform: 'perspective(1450px) rotateX(0deg) rotateY(0deg) scale(1)',
                transition: 'transform 260ms ease-out'
            };

    const zTarget = STEP_ZOOM_TARGETS[activeStep] || STEP_ZOOM_TARGETS[1];
    const viewCenterX = 580;
    const viewCenterY = 251;
    const clampedFocusX = Math.max(255, Math.min(905, zTarget.x));
    const clampedFocusY = Math.max(175, Math.min(325, zTarget.y));

    const cameraZoomStyle = zoomFocus
        ? {
            transform: `translate(${viewCenterX}px, ${viewCenterY}px) scale(${zTarget.scale}) translate(${-clampedFocusX}px, ${-clampedFocusY}px)`,
            transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
        }
        : {
            transform: 'translate(0px, 0px) scale(1)',
            transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)'
        };

    const specAlpha = useCallback(
        (base) => Math.min(0.65, +(base * lighting.specularScale).toFixed(2)),
        [lighting.specularScale]
    );

    return {
        activeStep,
        setActiveStep,
        isPlaying,
        setIsPlaying,
        valveMode,
        selectValveMode,
        viewAngle,
        toggleViewAngle,
        zoomFocus,
        toggleZoomFocus,
        isTheaterMode,
        toggleTheaterMode,
        closeTheaterMode,
        cameraZoomStyle,
        lightKey,
        cycleLighting,
        lighting,
        parallax,
        handlePointerMove,
        handlePointerLeave,
        jugFill,
        jugPhase,
        sealedCount,
        dirtLevel,
        inletPsi,
        roPsi,
        rawTankLevel,
        productTankLevel,
        currentStage,
        isBackwashing,
        cleanlinessPct,
        jugCx,
        jugLeftX,
        jugRightX,
        jugWidth,
        jugBottomY,
        jugBodyTopY,
        jugWaterHeight,
        jugWaterTopY,
        isWaterStreaming,
        isCapVisible,
        canManualCap,
        stageTiltStyle,
        specAlpha,
        handleCapAndSeal,
        handleReset,
        stepPrev,
        stepNext
    };
}