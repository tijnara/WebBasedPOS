// src/components/landing/useRefillSimulatorState.js
import { useState, useEffect, useCallback } from 'react';
import { STAGES, LIGHTING_PRESETS } from './refillSim3DPrimitives';

const LIGHT_ORDER = ['balanced', 'studio', 'uv_night'];

export function useRefillSimulatorState() {
    const [activeStep, setActiveStep] = useState(1);
    const [isPlaying, setIsPlaying] = useState(true);
    const [valveMode, setValveMode] = useState('service'); // 'service' | 'backwash' | 'rinse'

    // 3D Camera Angle & Lighting State
    const [viewAngle, setViewAngle] = useState('angled'); // 'angled' | 'front'
    const [lightKey, setLightKey] = useState('balanced'); // 'balanced' | 'studio' | 'uv_night'
    const [parallax, setParallax] = useState({ x: 0, y: 0 });

    // Jug Filling & Cap-and-Seal State Machine
    // jugPhase: 'filling' | 'awaiting_cap' | 'sealing' | 'slide_out' | 'slide_in'
    const [jugFill, setJugFill] = useState(44);
    const [jugPhase, setJugPhase] = useState('filling');
    const [sealedCount, setSealedCount] = useState(0);

    // dirtLevel: 0 = cleanest; capped at 24 in normal service so media stays in a healthy band
    const [dirtLevel, setDirtLevel] = useState(14);

    const lighting = LIGHTING_PRESETS[lightKey] || LIGHTING_PRESETS.balanced;

    // Main fluid & media cleanliness tick loop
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

    // Transition to awaiting_cap once full
    useEffect(() => {
        if (jugFill >= 100 && jugPhase === 'filling') {
            setJugPhase('awaiting_cap');
        }
    }, [jugFill, jugPhase]);

    // Cap-and-seal & container swap cycle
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

    // Guided auto-tour across steps 1 -> 8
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

    const toggleViewAngle = useCallback(() => {
        setViewAngle((v) => (v === 'angled' ? 'front' : 'angled'));
        setParallax({ x: 0, y: 0 });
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

    const stepPrev = useCallback(() => {
        setActiveStep((s) => (s <= 1 ? 8 : s - 1));
    }, []);

    const stepNext = useCallback(() => {
        setActiveStep((s) => (s >= 8 ? 1 : s + 1));
    }, []);

    const selectValveMode = useCallback((modeId) => {
        setValveMode(modeId);
        if (modeId !== 'service') setActiveStep(3);
    }, []);

    const currentStage = STAGES[activeStep - 1] || STAGES[0];
    const isBackwashing = valveMode === 'backwash' || valveMode === 'rinse';
    const cleanlinessPct = Math.round(100 - dirtLevel);

    // Derived 3D Apple-Green 5-Gal Container geometry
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