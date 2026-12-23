// src/components/transitions/CinematicTransition.jsx
import React, { useEffect, useState, useRef } from 'react';
import { useIsFetching } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';

const TARGET_DURATION_MS = 2800; // ~2.8s fill + ~200ms fade = ~3.0s total
const HARD_TIMEOUT_MS = 3000;    // Never exceed 3 seconds

export default function CinematicTransition({ onComplete, isRouteLoading = false }) {
    const canvasRef = useRef(null);
    const completedRef = useRef(false);
    const fadeTimerRef = useRef(null);
    const hardTimeoutRef = useRef(null);
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;

    const darkMode = useStore((s) => s.darkMode);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
    const activeFetches = useIsFetching();

    const [liters, setLiters] = useState('0.0');
    const [statusText, setStatusText] = useState('OZONE & UV SANITIZING NOZZLE...');
    const [progressPercent, setProgressPercent] = useState(0);
    const [fadeOut, setFadeOut] = useState(false);

    const [domReady, setDomReady] = useState(() =>
        typeof document !== 'undefined' ? document.readyState === 'complete' : false
    );
    const [assetsReady, setAssetsReady] = useState(false);

    const readinessRef = useRef({
        domReady: false,
        routeReady: !isRouteLoading,
        sessionReady: Boolean(sessionLoaded),
        dataReady: activeFetches === 0,
        assetsReady: false,
    });

    const triggerComplete = () => {
        if (completedRef.current) return;
        completedRef.current = true;
        if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
        if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
        if (onCompleteRef.current) onCompleteRef.current();
    };

    // Respect prefers-reduced-motion immediately
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            triggerComplete();
        }
    }, []);

    // Hard 3-second ceiling so it can never hang on slow queries/assets
    useEffect(() => {
        hardTimeoutRef.current = setTimeout(() => {
            setProgressPercent(100);
            setLiters('20.0');
            setStatusText('20.0L SEALED • PAGE READY');
            setFadeOut(true);
            fadeTimerRef.current = setTimeout(triggerComplete, 220);
        }, HARD_TIMEOUT_MS);

        return () => {
            if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
            if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (document.readyState === 'complete') {
            setDomReady(true);
            return;
        }
        const handleLoad = () => setDomReady(true);
        window.addEventListener('load', handleLoad);
        return () => window.removeEventListener('load', handleLoad);
    }, []);

    useEffect(() => {
        if (isRouteLoading) {
            setAssetsReady(false);
            return;
        }
        let cancelled = false;
        let checkTimer = null;

        const verifyPageAssets = async () => {
            try {
                if (document.fonts?.ready) {
                    await Promise.race([
                        document.fonts.ready,
                        new Promise((r) => setTimeout(r, 600)),
                    ]);
                }
            } catch {
                // Ignore font API errors
            }

            const checkImages = () => {
                if (cancelled) return;
                const images = Array.from(document.querySelectorAll('img'));
                const allDecoded = images.every((img) => img.complete);
                if (allDecoded) {
                    setAssetsReady(true);
                } else {
                    checkTimer = setTimeout(checkImages, 80);
                }
            };
            requestAnimationFrame(checkImages);
        };

        verifyPageAssets();
        return () => {
            cancelled = true;
            if (checkTimer) clearTimeout(checkTimer);
        };
    }, [isRouteLoading]);

    useEffect(() => {
        readinessRef.current = {
            domReady,
            routeReady: !isRouteLoading,
            sessionReady: Boolean(sessionLoaded),
            dataReady: activeFetches === 0,
            assetsReady,
        };
    }, [domReady, isRouteLoading, sessionLoaded, activeFetches, assetsReady]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            triggerComplete();
            return;
        }

        let animationFrameId;
        const startTime = performance.now();
        let lastHudUpdate = 0;
        let hasTriggeredFade = false;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = window.innerWidth;
            const height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        window.addEventListener('resize', resize);

        const bubblePool = Array.from({ length: 45 }, () => ({
            active: false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            radius: Math.random() * 2.8 + 1.0,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleFreq: Math.random() * 0.08 + 0.035,
            wobbleAmp: Math.random() * 1.2 + 0.4,
            alpha: Math.random() * 0.65 + 0.25,
        }));

        const drawRoundedRect = (x, y, w, h, r) => {
            const radius = Math.min(r, w / 2, h / 2);
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + w - radius, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
            ctx.lineTo(x + w, y + h - radius);
            ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
            ctx.lineTo(x + radius, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
        };

        const traceCarboyPath = (cx, jugX, jugY, jugW, jugH, inset = 0) => {
            const left = jugX + inset;
            const right = jugX + jugW - inset;
            const top = jugY + inset;
            const bottom = jugY + jugH - inset;
            const neckHalf = Math.max(14, 24 - inset * 0.6);
            const cornerR = Math.max(10, 22 - inset);

            ctx.beginPath();
            ctx.moveTo(cx - neckHalf, jugY - 24);
            ctx.lineTo(cx - neckHalf, top + 2);
            ctx.bezierCurveTo(cx - neckHalf, top + 20, left + 12, top + 26, left, top + 48);
            ctx.lineTo(left, bottom - cornerR);
            ctx.quadraticCurveTo(left, bottom, left + cornerR, bottom);
            ctx.lineTo(right - cornerR, bottom);
            ctx.quadraticCurveTo(right, bottom, right, bottom - cornerR);
            ctx.lineTo(right, top + 48);
            ctx.bezierCurveTo(right - 12, top + 26, cx + neckHalf, top + 20, cx + neckHalf, top + 2);
            ctx.lineTo(cx + neckHalf, jugY - 24);
            ctx.closePath();
        };

        const render = (now) => {
            const elapsed = now - startTime;
            const { routeReady, sessionReady, dataReady } = readinessRef.current;
            const readyCount = [routeReady, sessionReady, dataReady].filter(Boolean).length;

            // Smooth ease-out curve targeting ~2.8s, slightly held at 88% only if core auth/route isn't ready yet
            const linearT = Math.min(1, elapsed / TARGET_DURATION_MS);
            const easedT = 1 - Math.pow(1 - linearT, 2.2);
            const progress = readyCount < 2 && elapsed < 2400 ? Math.min(0.88, easedT) : easedT;

            const rawFill = Math.max(0, Math.min(1, (progress - 0.05) / 0.85));

            if (now - lastHudUpdate > 65 || progress >= 1) {
                lastHudUpdate = now;
                setProgressPercent(progress * 100);
                setLiters((rawFill * 20).toFixed(1));
                if (progress < 0.12) setStatusText('SANITIZING NOZZLE...');
                else if (progress < 0.9) setStatusText('DISPENSING 21-STAGE RO WATER...');
                else setStatusText('20.0L SEALED • READY');
            }

            if (progress >= 0.96 && !hasTriggeredFade) {
                hasTriggeredFade = true;
                setFadeOut(true);
                fadeTimerRef.current = setTimeout(triggerComplete, 200);
            }

            const w = window.innerWidth;
            const h = window.innerHeight;
            const cx = w / 2;
            const cy = h / 2 + 8;

            ctx.clearRect(0, 0, w, h);

            const bgGrad = ctx.createLinearGradient(0, 0, w, h);
            if (darkMode) {
                bgGrad.addColorStop(0, '#050a12');
                bgGrad.addColorStop(0.5, '#08131f');
                bgGrad.addColorStop(1, '#061018');
            } else {
                bgGrad.addColorStop(0, '#eef8db');
                bgGrad.addColorStop(0.45, '#ecfdf5');
                bgGrad.addColorStop(1, '#e0f2fe');
            }
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, w, h);

            const jugW = 196;
            const jugH = 276;
            const jugX = cx - jugW / 2;
            const jugY = cy - 92;
            const trayY = jugY + jugH + 4;

            // Drip tray
            drawRoundedRect(cx - 175, trayY, 350, 26, 8);
            ctx.fillStyle = darkMode ? '#334155' : '#cbd5e1';
            ctx.fill();

            // Jug shell
            const waterMaxH = jugH * 0.86;
            const waterHeight = waterMaxH * rawFill;
            const waterSurfaceY = jugY + jugH - 8 - waterHeight;

            traceCarboyPath(cx, jugX, jugY, jugW, jugH, 0);
            ctx.fillStyle = darkMode ? 'rgba(14, 165, 233, 0.12)' : 'rgba(255, 255, 255, 0.65)';
            ctx.fill();

            const isPouring = progress >= 0.05 && progress <= 0.9;
            if (rawFill > 0.005) {
                ctx.save();
                traceCarboyPath(cx, jugX, jugY, jugW, jugH, 3.5);
                ctx.clip();

                const waterGrad = ctx.createLinearGradient(jugX, waterSurfaceY, jugX + jugW, jugY + jugH);
                waterGrad.addColorStop(0, 'rgba(125, 211, 252, 0.88)');
                waterGrad.addColorStop(1, 'rgba(3, 105, 161, 0.94)');
                ctx.fillStyle = waterGrad;

                const waveAmp = isPouring ? 3.2 : 0.8;
                ctx.beginPath();
                ctx.moveTo(jugX - 8, jugY + jugH + 10);
                ctx.lineTo(jugX - 8, waterSurfaceY);
                for (let wx = jugX - 8; wx <= jugX + jugW + 8; wx += 8) {
                    const waveY = waterSurfaceY + Math.sin(wx * 0.075 + now * 0.014) * waveAmp;
                    ctx.lineTo(wx, waveY);
                }
                ctx.lineTo(jugX + jugW + 8, jugY + jugH + 10);
                ctx.closePath();
                ctx.fill();

                bubblePool.forEach((b) => {
                    if (!b.active && isPouring && Math.random() < 0.35) {
                        b.active = true;
                        b.x = cx + (Math.random() - 0.5) * 18;
                        b.y = waterSurfaceY + 4;
                        b.vy = Math.random() * 3.5 + 1.8;
                    }
                    if (!b.active) return;
                    b.vy -= 0.14;
                    b.wobblePhase += b.wobbleFreq;
                    b.x += Math.sin(b.wobblePhase) * b.wobbleAmp * 0.4;
                    b.y += b.vy;
                    if (b.y <= waterSurfaceY + 2 && b.vy < 0) {
                        b.active = false;
                        return;
                    }
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 0.7})`;
                    ctx.fill();
                });

                ctx.restore();
            }

            traceCarboyPath(cx, jugX, jugY, jugW, jugH, 0);
            ctx.strokeStyle = darkMode ? '#38bdf8' : '#0284c7';
            ctx.lineWidth = 3.2;
            ctx.stroke();

            // Nozzle & stream
            const nozzleY = jugY - 62;
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(cx - 12, nozzleY - 40, 24, 44);
            if (isPouring) {
                ctx.fillStyle = 'rgba(125, 211, 252, 0.9)';
                ctx.fillRect(cx - 5, nozzleY + 4, 10, Math.max(0, waterSurfaceY - (nozzleY + 4)));
            }

            if (progress < 1) {
                animationFrameId = requestAnimationFrame(render);
            } else {
                triggerComplete();
            }
        };

        animationFrameId = requestAnimationFrame(render);
        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, [darkMode]);

    return (
        <div
            className={`fixed inset-0 z-[99999] select-none overflow-hidden transition-opacity duration-200 ${
                fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
        >
            <canvas ref={canvasRef} className="w-full h-full block" />

            <div className="absolute top-0 inset-x-0 h-16 sm:h-20 bg-white/80 dark:bg-slate-950/75 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between px-5 sm:px-10 z-20">
                <div className="flex items-center gap-3">
                    <span className="inline-flex rounded-full h-3 w-3 bg-[#8DB600]" />
                    <div>
                        <span className="text-[10px] font-mono font-bold tracking-widest text-green-800 dark:text-[#a3d100] uppercase block">
                            GOODLEDGER STATION • BAY 01
                        </span>
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wide">
                            20-LITER ROUND PURIFIED CONTAINER
                        </span>
                    </div>
                </div>
            </div>

            <div className="absolute bottom-6 sm:bottom-8 inset-x-0 flex flex-col items-center justify-center z-20 pointer-events-none px-4">
                <div className="bg-white/85 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/90 dark:border-white/15 rounded-3xl px-6 sm:px-8 py-4 shadow-xl flex items-center gap-5 sm:gap-9">
                    <div className="flex items-baseline gap-1">
                        <span className="text-3xl sm:text-4xl font-mono font-black text-green-800 dark:text-[#a3d100] tabular-nums">
                            {liters}
                        </span>
                        <span className="text-sm font-mono font-bold text-slate-500 dark:text-slate-400">
                            / 20.0 L
                        </span>
                    </div>
                    <div className="h-8 w-px bg-slate-200 dark:bg-white/15" />
                    <div className="w-40 sm:w-60">
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-600 dark:text-slate-300 mb-1.5 gap-2">
                            <span className="text-green-700 dark:text-[#a3d100] font-bold uppercase truncate">
                                {statusText}
                            </span>
                            <span className="font-bold shrink-0">{Math.round(progressPercent)}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[#8DB600] via-emerald-400 to-cyan-400 transition-all duration-75 rounded-full"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={triggerComplete}
                className="absolute top-20 sm:top-24 right-5 sm:right-10 z-50 px-4 py-2 rounded-full bg-white/85 dark:bg-slate-900/75 hover:bg-[#8DB600] hover:text-white text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/15 text-xs font-bold transition-all cursor-pointer"
            >
                <span>SKIP</span>
                <span>&rarr;</span>
            </button>
        </div>
    );
}