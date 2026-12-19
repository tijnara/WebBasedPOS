// src/components/transitions/CinematicTransition.jsx
import React, { useEffect, useState, useRef } from 'react';
import { useIsFetching } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
};

// C1-continuous 1D cubic Hermite spline evaluator across keyframes [{ t, v, m }]
function evalHermiteKeyframes(frames, t) {
    if (t <= frames[0].t) return frames[0].v;
    const last = frames[frames.length - 1];
    if (t >= last.t) return last.v;

    for (let i = 0; i < frames.length - 1; i += 1) {
        const k0 = frames[i];
        const k1 = frames[i + 1];
        if (t >= k0.t && t <= k1.t) {
            const h = Math.max(0.0001, k1.t - k0.t);
            const u = (t - k0.t) / h;
            const u2 = u * u;
            const u3 = u2 * u;
            const h00 = 2 * u3 - 3 * u2 + 1;
            const h10 = u3 - 2 * u2 + u;
            const h01 = -2 * u3 + 3 * u2;
            const h11 = u3 - u2;
            return h00 * k0.v + h10 * h * k0.m + h01 * k1.v + h11 * h * k1.m;
        }
    }
    return last.v;
}

function buildAppleGreenCarboyProfile() {
    const pts = [];
    const push = (y, r, stipple = 0) => pts.push({ y, r, stipple });

    // 0. Recessed center injection punt & curved bottom base dome
    push(-159.5, 2.0);
    push(-160.8, 22.0);
    push(-163.5, 45.0);
    push(-165.6, 64.0);
    push(-166.0, 75.0);
    push(-164.6, 87.0);
    push(-160.5, 96.5);

    // 1. Bottom protruding rolling chime bumper (-158 -> -112)
    for (let i = 1; i <= 6; i += 1) {
        const t = i / 6;
        const y = lerp(-158, -112, t);
        const bulge = Math.sin(t * Math.PI) * 7.6;
        push(y, lerp(97.5, 98.0, t) + bulge, t > 0.25 && t < 0.75 ? 0.35 : 0);
    }

    // 2. Lower smooth cylindrical barrel (-112 -> -40)
    for (let i = 1; i <= 6; i += 1) {
        push(lerp(-112, -40, i / 6), 98.0);
    }

    // 3. Center protruding waist rolling bumper (-40 -> -8) with mold stipple band
    for (let i = 1; i <= 6; i += 1) {
        const t = i / 6;
        const y = lerp(-40, -8, t);
        const bulge = Math.sin(t * Math.PI) * 7.4;
        push(y, 98.0 + bulge, t >= 0.2 && t <= 0.8 ? 0.85 : 0);
    }

    // 4. Upper smooth cylindrical barrel (-8 -> +46)
    for (let i = 1; i <= 5; i += 1) {
        push(lerp(-8, 46, i / 5), 98.0);
    }

    // 5. Top protruding shoulder rolling bumper (+46 -> +76)
    for (let i = 1; i <= 6; i += 1) {
        const t = i / 6;
        const y = lerp(46, 76, t);
        const baseR = lerp(98.0, 92.2, smoothstep(0.55, 1.0, t));
        const bulge = Math.sin(t * Math.PI) * 7.6;
        push(y, baseR + bulge, t > 0.25 && t < 0.75 ? 0.45 : 0);
    }

    // 6. Stepped rounded shoulder dome (+76 -> +102) with crown mold stipple
    for (let i = 1; i <= 7; i += 1) {
        const t = i / 7;
        const y = lerp(76, 102, t);
        const domeCurve = Math.pow(1 - t, 0.64);
        const r = lerp(42.0, 92.2, domeCurve);
        push(y, r, t > 0.35 && t < 0.88 ? 0.9 : 0);
    }

    // 7. Thick emerald flared neck root (+102 -> +118)
    for (let i = 1; i <= 4; i += 1) {
        const t = i / 4;
        const y = lerp(102, 118, t);
        const r = lerp(42.0, 19.6, 1 - Math.pow(1 - t, 2.0));
        push(y, r);
    }

    // 8. Straight cylindrical neck tube (+118 -> +143)
    push(126, 19.6);
    push(135, 19.6);
    push(143, 19.6);

    // 9. Snap-cap retention ring & upper neck collar (+143 -> +160)
    push(145.5, 22.3);
    push(148.0, 22.3);
    push(149.8, 20.5);
    push(155.0, 20.5);
    push(160.2, 20.6);

    // 10. Rolled top mouth lip (+160.2 -> +166.5 -> +165.0)
    push(162.2, 22.4);
    push(165.2, 22.3);
    push(166.5, 19.9);
    push(165.0, 17.6);

    // 11. Inner cylindrical green throat bore (+165 -> +112) for coaxial neck tunnel dive
    push(158.0, 17.4);
    push(149.0, 17.4);
    push(140.0, 17.4);
    push(128.0, 17.5);
    push(114.0, 18.2);

    return pts;
}

// Outer radius of the container at any height y in [-166, +166.5]
function getOuterRadiusAtY(y) {
    if (y >= 160.2) {
        const t = clamp((y - 160.2) / 6.3, 0, 1);
        return lerp(20.6, 22.4, Math.sin(t * Math.PI));
    }
    if (y >= 149.8) return 20.5;
    if (y >= 143.0) {
        const t = (y - 143.0) / 6.8;
        return lerp(19.6, 20.5, t) + (t > 0.3 && t < 0.75 ? 2.7 : 0);
    }
    if (y >= 118.0) return 19.6;
    if (y >= 102.0) {
        const t = (y - 102.0) / 16.0;
        return lerp(42.0, 19.6, 1 - Math.pow(1 - t, 2.0));
    }
    if (y >= 76.0) {
        const t = (y - 76.0) / 26.0;
        return lerp(42.0, 92.2, Math.pow(1 - t, 0.64));
    }
    if (y >= 46.0) {
        const t = (y - 46.0) / 30.0;
        const baseR = lerp(98.0, 92.2, smoothstep(0.55, 1.0, t));
        return baseR + Math.sin(t * Math.PI) * 7.6;
    }
    if (y >= -8.0) return 98.0;
    if (y >= -40.0) {
        const t = (y + 40.0) / 32.0;
        return 98.0 + Math.sin(t * Math.PI) * 7.4;
    }
    if (y >= -112.0) return 98.0;
    if (y >= -158.0) {
        const t = (y + 158.0) / 46.0;
        return lerp(97.5, 98.0, t) + Math.sin(t * Math.PI) * 7.6;
    }
    const t = clamp((y + 166.0) / 8.0, 0, 1);
    return lerp(64.0, 97.5, Math.sqrt(t));
}

// Inner radius of the container at any height y in [-165, +164] for water & bubbles
function getInnerRadiusAtY(y) {
    if (y >= 118) return 17.3;
    if (y >= 102) {
        const t = (y - 102) / 16;
        return lerp(39.2, 17.3, 1 - Math.pow(1 - t, 2.0));
    }
    if (y >= 76) {
        const t = (y - 76) / 26;
        return lerp(39.2, 89.4, Math.pow(1 - t, 0.64));
    }
    if (y >= 46) {
        const t = (y - 46) / 30;
        const baseR = lerp(95.2, 89.4, smoothstep(0.55, 1.0, t));
        return baseR + Math.sin(t * Math.PI) * 6.8;
    }
    if (y >= -8) return 95.2;
    if (y >= -40) {
        const t = (y + 40) / 32;
        return 95.2 + Math.sin(t * Math.PI) * 6.6;
    }
    if (y >= -112) return 95.2;
    if (y >= -158) {
        const t = (y + 158) / 46;
        return lerp(94.5, 95.2, t) + Math.sin(t * Math.PI) * 6.8;
    }
    const t = clamp((y + 164) / 6, 0, 1);
    return lerp(58.0, 94.5, Math.sqrt(t));
}

function getWaterHeightForFill(fraction) {
    const f = clamp(fraction, 0, 1);
    if (f <= 0.925) {
        return lerp(-161, 74, f / 0.925);
    }
    if (f <= 0.982) {
        return lerp(74, 114, (f - 0.925) / 0.057);
    }
    return lerp(114, 141, (f - 0.982) / 0.018);
}

// Builds a high-DPI offscreen label artwork canvas with Seaside logo & station name
function buildContainerLabelTexture(logoImg, darkMode) {
    if (typeof document === 'undefined') return null;

    const texW = 960;
    const texH = 380;
    const off = document.createElement('canvas');
    off.width = texW;
    off.height = texH;
    const lctx = off.getContext('2d');
    if (!lctx) return null;

    const padX = 20;
    const padY = 18;
    const cardW = texW - padX * 2;
    const cardH = texH - padY * 2;
    const rad = 34;

    const traceCard = (ctx2d, inset = 0) => {
        const x = padX + inset;
        const y = padY + inset;
        const w = cardW - inset * 2;
        const h = cardH - inset * 2;
        const r = Math.max(8, rad - inset);
        ctx2d.beginPath();
        ctx2d.moveTo(x + r, y);
        ctx2d.lineTo(x + w - r, y);
        ctx2d.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx2d.lineTo(x + w, y + h - r);
        ctx2d.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx2d.lineTo(x + r, y + h);
        ctx2d.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx2d.lineTo(x, y + r);
        ctx2d.quadraticCurveTo(x, y, x + r, y);
        ctx2d.closePath();
    };

    lctx.save();
    lctx.shadowColor = darkMode ? 'rgba(0, 0, 0, 0.55)' : 'rgba(6, 78, 59, 0.22)';
    lctx.shadowBlur = 16;
    lctx.shadowOffsetY = 5;
    traceCard(lctx, 0);
    lctx.fillStyle = '#ffffff';
    lctx.fill();
    lctx.restore();

    lctx.save();
    traceCard(lctx, 0);
    lctx.clip();

    const bodyGrad = lctx.createLinearGradient(0, padY, 0, padY + cardH);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.65, '#f4fdf8');
    bodyGrad.addColorStop(1, '#dcfce7');
    lctx.fillStyle = bodyGrad;
    lctx.fillRect(0, 0, texW, texH);

    // Top Seaside ribbon header
    const topBandH = 62;
    const bandGrad = lctx.createLinearGradient(padX, padY, padX + cardW, padY);
    bandGrad.addColorStop(0, '#5f7d00');
    bandGrad.addColorStop(0.5, '#8DB600');
    bandGrad.addColorStop(1, '#0f766e');
    lctx.fillStyle = bandGrad;
    lctx.fillRect(padX, padY, cardW, topBandH);

    lctx.fillStyle = '#ffffff';
    lctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';
    lctx.fillText(
        '21-STAGE RO PURIFIED • 002 PPM TDS',
        texW * 0.5,
        padY + topBandH * 0.5 + 1
    );

    // Left Logo Medallion
    const logoBoxSize = 176;
    const logoBoxX = padX + 34;
    const logoBoxY = padY + topBandH + (cardH - topBandH - logoBoxSize) * 0.5;

    lctx.save();
    lctx.fillStyle = '#f8fafc';
    lctx.strokeStyle = 'rgba(141, 182, 0, 0.5)';
    lctx.lineWidth = 4;
    lctx.beginPath();
    lctx.roundRect(logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 32);
    lctx.fill();
    lctx.stroke();

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
        const imgPad = 16;
        lctx.drawImage(
            logoImg,
            logoBoxX + imgPad,
            logoBoxY + imgPad,
            logoBoxSize - imgPad * 2,
            logoBoxSize - imgPad * 2
        );
    } else {
        const icx = logoBoxX + logoBoxSize * 0.5;
        const icy = logoBoxY + logoBoxSize * 0.52;
        lctx.fillStyle = '#8DB600';
        lctx.beginPath();
        lctx.moveTo(icx, icy - 44);
        lctx.bezierCurveTo(icx + 36, icy - 4, icx + 38, icy + 40, icx, icy + 44);
        lctx.bezierCurveTo(icx - 38, icy + 40, icx - 36, icy - 4, icx, icy - 44);
        lctx.closePath();
        lctx.fill();
    }
    lctx.restore();

    // High-contrast Station Brand Typography
    const textStartX = logoBoxX + logoBoxSize + 32;
    const textCenterY = padY + topBandH + (cardH - topBandH) * 0.5;

    lctx.textAlign = 'left';
    lctx.textBaseline = 'middle';

    lctx.fillStyle = '#0f172a';
    lctx.font = '900 54px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    lctx.fillText('SEASIDE', textStartX, textCenterY - 50);

    lctx.fillStyle = '#14532d';
    lctx.font = '800 36px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    lctx.fillText('Purified Water', textStartX, textCenterY + 2);

    lctx.fillStyle = '#0f766e';
    lctx.font = '800 31px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    lctx.fillText('Refilling Station', textStartX, textCenterY + 44);

    lctx.fillStyle = '#334155';
    lctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    lctx.fillText('Laois, Labrador, Pangasinan', textStartX, textCenterY + 82);

    lctx.fillStyle = '#8DB600';
    lctx.fillRect(padX, padY + cardH - 12, cardW, 12);

    lctx.restore();

    traceCard(lctx, 1.5);
    lctx.strokeStyle = 'rgba(20, 83, 45, 0.45)';
    lctx.lineWidth = 3.5;
    lctx.stroke();

    return off;
}

// Clips a 3D polygon in camera space [{ x, y, z }] against z >= zNear
function clipPolygonNear(poly, zNear = 5.0) {
    const out = [];
    const len = poly.length;
    if (!len) return out;

    for (let i = 0; i < len; i += 1) {
        const a = poly[i];
        const b = poly[(i + 1) % len];
        const aIn = a.z >= zNear;
        const bIn = b.z >= zNear;

        if (aIn && bIn) {
            out.push(b);
        } else if (aIn && !bIn) {
            const t = (zNear - a.z) / (b.z - a.z);
            out.push({
                x: a.x + (b.x - a.x) * t,
                y: a.y + (b.y - a.y) * t,
                z: zNear
            });
        } else if (!aIn && bIn) {
            const t = (zNear - a.z) / (b.z - a.z);
            out.push({
                x: a.x + (b.x - a.x) * t,
                y: a.y + (b.y - a.y) * t,
                z: zNear
            });
            out.push(b);
        }
    }
    return out;
}

export default function CinematicTransition({ onComplete, isRouteLoading = false }) {
    const canvasRef = useRef(null);
    const completedRef = useRef(false);
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;

    const darkMode = useStore((s) => s.darkMode);
    const sessionLoaded = useStore((s) => s.sessionLoaded);
    const activeFetches = useIsFetching();

    const [liters, setLiters] = useState('0.0');
    const [statusText, setStatusText] = useState('ALIGNING SANITARY RO NOZZLE...');
    const [progressPercent, setProgressPercent] = useState(0);
    const [hudHidden, setHudHidden] = useState(false);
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
        assetsReady: false
    });

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        if (document.readyState === 'complete') {
            setDomReady(true);
            return undefined;
        }
        const handleLoad = () => setDomReady(true);
        window.addEventListener('load', handleLoad);
        return () => window.removeEventListener('load', handleLoad);
    }, []);

    useEffect(() => {
        if (isRouteLoading) {
            setAssetsReady(false);
            return undefined;
        }

        let cancelled = false;
        let checkTimer = null;

        const verifyPageAssets = async () => {
            try {
                if (document.fonts?.ready) {
                    await document.fonts.ready;
                }
            } catch {
                // Ignore font readiness errors
            }

            const checkImages = () => {
                if (cancelled) return;
                const images = Array.from(document.querySelectorAll('img'));
                const allDecoded = images.every((img) => img.complete);
                if (allDecoded) {
                    setAssetsReady(true);
                } else {
                    checkTimer = setTimeout(checkImages, 60);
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
            assetsReady
        };
    }, [domReady, isRouteLoading, sessionLoaded, activeFetches, assetsReady]);

    const triggerComplete = () => {
        if (completedRef.current) return;
        completedRef.current = true;
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('seaside-cinematic-submerge'));
        }
        if (onCompleteRef.current) onCompleteRef.current();
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            triggerComplete();
            return undefined;
        }

        const layerCanvas = document.createElement('canvas');
        const layerCtx = layerCanvas.getContext('2d');

        let labelTexture = buildContainerLabelTexture(null, darkMode);
        let logoImg = null;
        if (typeof Image !== 'undefined') {
            logoImg = new Image();
            logoImg.onload = () => {
                labelTexture = buildContainerLabelTexture(logoImg, darkMode);
            };
            logoImg.src = '/seaside.png';
        }

        let animationFrameId = null;
        const startTime = performance.now();
        let lastFrameTime = startTime;
        let displayProgress = 0;
        let hasHiddenHud = false;
        let hasDispatchedSubmerge = false;
        let hasTriggeredFade = false;

        let viewW = window.innerWidth;
        let viewH = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let layerDpr = Math.min(window.devicePixelRatio || 1, 1.5);

        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            layerDpr = Math.min(window.devicePixelRatio || 1, 1.5);
            viewW = window.innerWidth;
            viewH = window.innerHeight;

            canvas.width = Math.max(1, Math.floor(viewW * dpr));
            canvas.height = Math.max(1, Math.floor(viewH * dpr));
            canvas.style.width = `${viewW}px`;
            canvas.style.height = `${viewH}px`;

            layerCanvas.width = Math.max(1, Math.floor(viewW * layerDpr));
            layerCanvas.height = Math.max(1, Math.floor(viewH * layerDpr));
        };
        resize();
        window.addEventListener('resize', resize);

        const profile = buildAppleGreenCarboyProfile();
        const RADIAL_SEGMENTS = 32;
        const cosTable = new Float32Array(RADIAL_SEGMENTS + 1);
        const sinTable = new Float32Array(RADIAL_SEGMENTS + 1);
        for (let j = 0; j <= RADIAL_SEGMENTS; j += 1) {
            const phi = (j / RADIAL_SEGMENTS) * Math.PI * 2;
            cosTable[j] = Math.cos(phi);
            sinTable[j] = Math.sin(phi);
        }

        const carboyQuads = [];
        for (let i = 0; i < profile.length - 1; i += 1) {
            const p0 = profile[i];
            const p1 = profile[i + 1];
            const dy = p1.y - p0.y;
            const dr = p1.r - p0.r;
            const segLen = Math.hypot(dr, dy) || 1;
            const nr = dy / segLen;
            const ny = -dr / segLen;
            const stipple = Math.max(p0.stipple || 0, p1.stipple || 0);
            const isInnerBore = i >= profile.length - 6;

            for (let j = 0; j < RADIAL_SEGMENTS; j += 1) {
                const c0 = cosTable[j];
                const s0 = sinTable[j];
                const c1 = cosTable[j + 1];
                const s1 = sinTable[j + 1];
                const cm = (c0 + c1) * 0.5;
                const sm = (s0 + s1) * 0.5;
                const nLen = Math.hypot(nr * cm, ny, nr * sm) || 1;
                const hash = (((i * 73 + j * 37) % 29) / 29 - 0.5) * stipple;

                carboyQuads.push({
                    v0: { x: p0.r * c0, y: p0.y, z: p0.r * s0 },
                    v1: { x: p0.r * c1, y: p0.y, z: p0.r * s1 },
                    v2: { x: p1.r * c1, y: p1.y, z: p1.r * s1 },
                    v3: { x: p1.r * c0, y: p1.y, z: p1.r * s0 },
                    cx: ((p0.r + p1.r) * 0.5) * cm,
                    cy: (p0.y + p1.y) * 0.5,
                    cz: ((p0.r + p1.r) * 0.5) * sm,
                    nx: (nr * cm) / nLen,
                    ny: ny / nLen,
                    nz: (nr * sm) / nLen,
                    stippleHash: hash,
                    isInnerBore,
                    zDepth: 0
                });
            }
        }

        const LABEL_Y_BOT = -104;
        const LABEL_Y_TOP = -52;
        const LABEL_PHI_SPAN = 0.88;
        const LABEL_COLS = 28;
        const LABEL_ROWS = 6;

        const labelGrid = [];
        for (let r = 0; r <= LABEL_ROWS; r += 1) {
            const v = r / LABEL_ROWS;
            const wy = lerp(LABEL_Y_BOT, LABEL_Y_TOP, v);
            const wr = getOuterRadiusAtY(wy) + 1.0;
            const rowPts = [];
            for (let c = 0; c <= LABEL_COLS; c += 1) {
                const u = c / LABEL_COLS;
                const phi = lerp(-LABEL_PHI_SPAN, LABEL_PHI_SPAN, u);
                const wx = wr * Math.sin(phi);
                const wz = wr * Math.cos(phi);
                rowPts.push({ u, v, wx, wy, wz, nx: Math.sin(phi), nz: Math.cos(phi) });
            }
            labelGrid.push(rowPts);
        }

        const exteriorDrops3D = Array.from({ length: 44 }, (_, idx) => {
            const y = -148 + ((idx * 53 + 11) % 245);
            const phi = (((idx * 67 + 19) % 100) / 100) * Math.PI * 2;
            const r = getInnerRadiusAtY(y) + 2.9;
            return {
                x: r * Math.cos(phi),
                y,
                z: r * Math.sin(phi),
                nx: Math.cos(phi),
                nz: Math.sin(phi),
                size: 1.15 + (idx % 4) * 0.45
            };
        });

        const fillBubbles3D = Array.from({ length: 120 }, () => ({
            active: false,
            x: 0,
            y: 0,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            r: 0.9 + Math.random() * 2.5,
            phase: Math.random() * Math.PI * 2,
            freq: 2.2 + Math.random() * 2.5,
            alpha: 0.35 + Math.random() * 0.55
        }));

        const splashDrops3D = Array.from({ length: 40 }, () => ({
            x: 0,
            y: 0,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            r: 0.7 + Math.random() * 1.4,
            life: 0
        }));

        const underwaterBubbles3D = Array.from({ length: 96 }, (_, idx) => {
            const angle = ((idx * 137.5) % 360) * (Math.PI / 180);
            const radial = 4 + ((idx * 31) % 82);
            return {
                x: Math.cos(angle) * radial,
                y: 135 - ((idx * 47) % 280),
                z: Math.sin(angle) * radial,
                r: 1.1 + (idx % 5) * 0.85,
                riseSpeed: 16 + (idx % 7) * 5,
                phase: idx * 0.8
            };
        });

        const submergedIce3D = [
            { x: -46, y: 38, z: -26, size: 28, rot: -0.24 },
            { x: 52, y: 12, z: 22, size: 31, rot: 0.32 },
            { x: -42, y: -36, z: 34, size: 26, rot: 0.19 },
            { x: 44, y: -58, z: -30, size: 30, rot: -0.31 },
            { x: -12, y: -118, z: 42, size: 25, rot: 0.22 },
            { x: 26, y: -134, z: -38, size: 27, rot: -0.18 }
        ];

        const normalize3 = (x, y, z) => {
            const l = Math.hypot(x, y, z) || 1;
            return { x: x / l, y: y / l, z: z / l };
        };
        const keyLight = normalize3(-0.62, 0.36, 0.7);
        const rimLight = normalize3(0.74, 0.24, 0.63);

        const camYKeyframes = [
            { t: 0.0, v: 10, m: 0 },
            { t: 0.3, v: 226, m: 140 },
            { t: 0.35, v: 232, m: -20 },
            { t: 0.53, v: 141, m: -680 },
            { t: 0.76, v: -32, m: -310 },
            { t: 1.0, v: -88, m: -25 }
        ];

        const drawRoundedRectOn = (targetCtx, x, y, w, h, r) => {
            const radius = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
            targetCtx.beginPath();
            targetCtx.moveTo(x + radius, y);
            targetCtx.lineTo(x + w - radius, y);
            targetCtx.quadraticCurveTo(x + w, y, x + w, y + radius);
            targetCtx.lineTo(x + w, y + h - radius);
            targetCtx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
            targetCtx.lineTo(x + radius, y + h);
            targetCtx.quadraticCurveTo(x, y + h, x, y + h - radius);
            targetCtx.lineTo(x, y + radius);
            targetCtx.quadraticCurveTo(x, y, x + radius, y);
            targetCtx.closePath();
        };

        const render = (now) => {
            const elapsed = now - startTime;
            const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
            lastFrameTime = now;
            const tSec = now * 0.001;

            const {
                domReady: isDom,
                routeReady,
                sessionReady,
                dataReady,
                assetsReady: isAssets
            } = readinessRef.current;

            let targetProgress = 0.14;
            if (isDom) targetProgress += 0.18;
            if (routeReady) targetProgress += 0.24;
            if (sessionReady) targetProgress += 0.16;
            if (dataReady) targetProgress += 0.14;
            if (isAssets) targetProgress += 0.14;

            // Target ~5.0s total wall-clock budget even if optional secondary assets still decode
            if (elapsed >= 5000) {
                targetProgress = 1;
            }

            if (targetProgress < 0.99) {
                const holdCeiling = Math.min(0.68, targetProgress);
                const step = (holdCeiling - displayProgress) * Math.min(1, dt * 3.2);
                displayProgress += Math.max(0, Math.min(step, 0.34 * dt));
            } else {
                let speed = 0.38;
                if (displayProgress >= 0.6 && displayProgress < 0.66) {
                    speed = 0.34;
                } else if (displayProgress >= 0.66 && displayProgress < 0.71) {
                    speed = 0.28;
                } else if (displayProgress >= 0.71 && displayProgress < 0.805) {
                    speed = 0.30;
                } else if (displayProgress >= 0.805 && displayProgress < 0.885) {
                    speed = 0.35;
                } else if (displayProgress >= 0.885) {
                    speed = 0.34;
                }
                const timeFloorProgress = clamp(elapsed / 5000, 0, 1);
                displayProgress = Math.min(
                    1,
                    Math.max(displayProgress + speed * dt, timeFloorProgress)
                );
            }

            const progress = clamp(displayProgress, 0, 1);
            const fillBarPercent = clamp((progress / 0.66) * 100, 0, 100);
            setProgressPercent(fillBarPercent);

            if (progress >= 0.715 && !hasHiddenHud) {
                hasHiddenHud = true;
                setHudHidden(true);
            }

            if (progress >= 0.875 && !hasDispatchedSubmerge) {
                hasDispatchedSubmerge = true;
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('seaside-cinematic-submerge'));
                }
            }

            if (progress >= 0.895 && !hasTriggeredFade) {
                hasTriggeredFade = true;
                setFadeOut(true);
            }

            const rawFill = clamp((progress - 0.06) / 0.6, 0, 1);
            setLiters((rawFill * 20).toFixed(1));

            if (!routeReady) {
                setStatusText('LOADING PAGE ROUTE & MODULES...');
            } else if (!sessionReady || !dataReady) {
                setStatusText('SYNCING STATION DATA & SETTINGS...');
            } else if (progress < 0.06) {
                setStatusText('ALIGNING SANITARY RO NOZZLE...');
            } else if (progress < 0.6) {
                setStatusText('DISPENSING 21-STAGE RO PURIFIED WATER...');
            } else if (progress < 0.66) {
                setStatusText('TOPPING NECK TO 20.0L MARK...');
            } else if (progress < 0.71) {
                setStatusText('20.0L FULL • VALVE CLOSED');
            } else {
                setStatusText('DIVING INTO PURE SEASIDE WATER...');
            }

            const w = viewW;
            const h = viewH;
            const screenCx = w * 0.5;
            const screenCy = h * 0.5 + 8 * (1 - smoothstep(0.71, 0.83, progress));

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);

            // =========================================================================
            // 1. COAXIAL 3D PERSPECTIVE CAMERA MATRIX
            // =========================================================================
            const diveT = clamp((progress - 0.71) / 0.29, 0, 1);
            const arcApproach = smoothstep(0.0, 0.34, diveT);
            const camX = 0;
            const camZ = 740 * Math.pow(1 - arcApproach, 1.68);
            const camY = diveT <= 0 ? 10 : evalHermiteKeyframes(camYKeyframes, diveT);

            const aimAtMouth = lerp(-4, 141, smoothstep(0.0, 0.25, diveT));
            const targetY = lerp(aimAtMouth, camY - 240, smoothstep(0.24, 0.36, diveT));

            const dirY = targetY - camY;
            const dirZ = -camZ;
            const dirLen = Math.hypot(dirY, dirZ) || 1;
            const Fy = dirY / dirLen;
            const Fz = dirZ / dirLen;
            const Uy = -Fz;
            const Uz = Fy;

            const baseScale = clamp(Math.min(w / 430, h / 600), 0.74, 1.08);
            const fovScale = lerp(1.0, 0.72, smoothstep(0.3, 0.58, diveT));
            const focal = 740 * baseScale * fovScale;

            const waterSurfaceY = getWaterHeightForFill(rawFill);
            const isSubmerged = camY <= waterSurfaceY && diveT > 0.48;
            const underwaterBlend = smoothstep(0.51, 0.62, diveT);

            const toCam = (wx, wy, wz) => {
                const dx = wx - camX;
                const dy = wy - camY;
                const dz = wz - camZ;
                return {
                    x: dx,
                    y: dy * Uy + dz * Uz,
                    z: dy * Fy + dz * Fz
                };
            };

            const projectCam = (cp, targetScale = 1) => {
                const invZ = (focal * targetScale) / cp.z;
                return {
                    u: screenCx + cp.x * invZ,
                    v: screenCy - cp.y * invZ,
                    scale: invZ
                };
            };

            const projectWorld = (wx, wy, wz) => {
                const cp = toCam(wx, wy, wz);
                if (cp.z < 4.0) return null;
                return projectCam(cp, 1);
            };

            // =========================================================================
            // 2. CLEAN OPEN STUDIO / CHILLED WATER ENVIRONMENT
            // =========================================================================
            const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
            if (darkMode) {
                bgGrad.addColorStop(0, lerpColorHex('#040d17', '#051827', underwaterBlend));
                bgGrad.addColorStop(0.55, lerpColorHex('#061523', '#041320', underwaterBlend));
                bgGrad.addColorStop(1, lerpColorHex('#030b13', '#05192a', underwaterBlend));
            } else {
                bgGrad.addColorStop(0, lerpColorHex('#f7fbf9', '#e3f5fe', underwaterBlend));
                bgGrad.addColorStop(0.55, lerpColorHex('#eef7f4', '#cbeefe', underwaterBlend));
                bgGrad.addColorStop(1, lerpColorHex('#e1f1f7', '#bce7fd', underwaterBlend));
            }
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, w, h);

            if (underwaterBlend < 0.98) {
                const studioHalo = ctx.createRadialGradient(
                    screenCx,
                    screenCy,
                    20,
                    screenCx,
                    screenCy,
                    Math.min(w, h) * 0.56
                );
                if (darkMode) {
                    studioHalo.addColorStop(0, `rgba(34, 197, 94, ${0.14 * (1 - underwaterBlend)})`);
                    studioHalo.addColorStop(0.55, `rgba(14, 165, 233, ${0.07 * (1 - underwaterBlend)})`);
                    studioHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
                } else {
                    studioHalo.addColorStop(0, `rgba(255, 255, 255, ${0.92 * (1 - underwaterBlend)})`);
                    studioHalo.addColorStop(0.55, `rgba(187, 247, 208, ${0.26 * (1 - underwaterBlend)})`);
                    studioHalo.addColorStop(1, 'rgba(225, 241, 247, 0)');
                }
                ctx.fillStyle = studioHalo;
                ctx.fillRect(0, 0, w, h);
            }

            const floorCenter = projectWorld(0, -166.5, 0);
            const floorEdge = projectWorld(98, -166.5, 0);
            const floorFront = projectWorld(0, -166.5, 98);
            if (floorCenter && floorEdge && floorFront && underwaterBlend < 0.75) {
                const floorRx = Math.max(12, Math.abs(floorEdge.u - floorCenter.u) * 1.08);
                const floorRy = Math.max(5, Math.abs(floorFront.v - floorCenter.v) * 1.08);
                const floorAlpha = 1 - smoothstep(0.22, 0.54, diveT);

                if (floorAlpha > 0.01) {
                    ctx.save();
                    ctx.globalAlpha = floorAlpha;

                    const shadowGrad = ctx.createRadialGradient(
                        floorCenter.u,
                        floorCenter.v,
                        floorRx * 0.1,
                        floorCenter.u,
                        floorCenter.v,
                        floorRx * 1.25
                    );
                    shadowGrad.addColorStop(
                        0,
                        darkMode ? 'rgba(1, 6, 14, 0.65)' : 'rgba(15, 45, 30, 0.24)'
                    );
                    shadowGrad.addColorStop(
                        0.65,
                        darkMode ? 'rgba(2, 12, 22, 0.25)' : 'rgba(20, 83, 45, 0.09)'
                    );
                    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = shadowGrad;
                    ctx.save();
                    ctx.translate(floorCenter.u, floorCenter.v + 2);
                    ctx.scale(1, floorRy / floorRx);
                    ctx.beginPath();
                    ctx.arc(0, 0, floorRx * 1.25, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();

                    const causticStrength = 0.35 + rawFill * 0.55;
                    const causticGrad = ctx.createRadialGradient(
                        floorCenter.u + Math.sin(tSec * 2.1) * 4,
                        floorCenter.v,
                        floorRx * 0.04,
                        floorCenter.u,
                        floorCenter.v,
                        floorRx * 0.92
                    );
                    causticGrad.addColorStop(
                        0,
                        `rgba(167, 255, 188, ${0.58 * causticStrength})`
                    );
                    causticGrad.addColorStop(
                        0.45,
                        `rgba(34, 197, 94, ${0.34 * causticStrength})`
                    );
                    causticGrad.addColorStop(1, 'rgba(22, 163, 74, 0)');
                    ctx.fillStyle = causticGrad;
                    ctx.save();
                    ctx.translate(floorCenter.u, floorCenter.v + 1);
                    ctx.scale(1, floorRy / floorRx);
                    ctx.beginPath();
                    ctx.arc(0, 0, floorRx * 0.92, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();

                    ctx.restore();
                }
            }

            // =========================================================================
            // 3. CLASSIFY & PAINTER-SORT 3D CARBOY MESH
            // =========================================================================
            const shellVisibility = 1 - smoothstep(0.52, 0.65, diveT);
            const rearQuads = [];
            const frontQuads = [];
            const specQuads = [];

            if (shellVisibility > 0.005) {
                for (let i = 0; i < carboyQuads.length; i += 1) {
                    const q = carboyQuads[i];
                    const c0 = toCam(q.v0.x, q.v0.y, q.v0.z);
                    const c1 = toCam(q.v1.x, q.v1.y, q.v1.z);
                    const c2 = toCam(q.v2.x, q.v2.y, q.v2.z);
                    const c3 = toCam(q.v3.x, q.v3.y, q.v3.z);

                    if (c0.z < 4.5 && c1.z < 4.5 && c2.z < 4.5 && c3.z < 4.5) continue;

                    const clipped = clipPolygonNear([c0, c1, c2, c3], 4.5);
                    if (clipped.length < 3) continue;

                    const vx = camX - q.cx;
                    const vy = camY - q.cy;
                    const vz = camZ - q.cz;
                    const vLen = Math.hypot(vx, vy, vz) || 1;
                    const Vnx = vx / vLen;
                    const Vny = vy / vLen;
                    const Vnz = vz / vLen;

                    const ndotv = q.nx * Vnx + q.ny * Vny + q.nz * Vnz;
                    const zDepth = (c0.z + c1.z + c2.z + c3.z) * 0.25;

                    const item = { q, clipped, ndotv, Vnx, Vny, Vnz, zDepth };

                    if (ndotv >= 0) {
                        frontQuads.push(item);
                    } else if (!q.isInnerBore) {
                        rearQuads.push(item);
                    }
                }

                rearQuads.sort((a, b) => b.zDepth - a.zDepth);
                frontQuads.sort((a, b) => b.zDepth - a.zDepth);
            }

            const compositeQuadLayer = (quads, shadeFn, alphaMaskFn) => {
                if (!quads.length || !layerCtx) return;

                const lw = layerCanvas.width;
                const lh = layerCanvas.height;
                layerCtx.setTransform(1, 0, 0, 1, 0, 0);
                layerCtx.clearRect(0, 0, lw, lh);

                let bMinX = lw;
                let bMaxX = 0;
                let bMinY = lh;
                let bMaxY = 0;

                layerCtx.lineJoin = 'round';
                layerCtx.lineWidth = 0.85 * layerDpr;

                for (let i = 0; i < quads.length; i += 1) {
                    const item = quads[i];
                    const color = shadeFn(item);
                    const pts = item.clipped;

                    layerCtx.beginPath();
                    for (let p = 0; p < pts.length; p += 1) {
                        const cp = pts[p];
                        const invZ = (focal * layerDpr) / cp.z;
                        const sx = screenCx * layerDpr + cp.x * invZ;
                        const sy = screenCy * layerDpr - cp.y * invZ;
                        if (sx < bMinX) bMinX = sx;
                        if (sx > bMaxX) bMaxX = sx;
                        if (sy < bMinY) bMinY = sy;
                        if (sy > bMaxY) bMaxY = sy;
                        if (p === 0) layerCtx.moveTo(sx, sy);
                        else layerCtx.lineTo(sx, sy);
                    }
                    layerCtx.closePath();
                    layerCtx.fillStyle = color;
                    layerCtx.strokeStyle = color;
                    layerCtx.fill();
                    layerCtx.stroke();
                }

                if (bMaxX <= 0 || bMinX >= lw || bMaxY <= 0 || bMinY >= lh) return;

                layerCtx.save();
                layerCtx.globalCompositeOperation = 'destination-in';
                alphaMaskFn(layerCtx, bMinX, bMinY, bMaxX, bMaxY, lw, lh);
                layerCtx.restore();

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(layerCanvas, 0, 0, canvas.width, canvas.height);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.restore();
            };

            // PASS 1: REAR INTERIOR WALL
            if (rearQuads.length > 0) {
                compositeQuadLayer(
                    rearQuads,
                    (item) => {
                        const { q } = item;
                        const inx = -q.nx;
                        const iny = -q.ny;
                        const inz = -q.nz;
                        const dKey = Math.max(
                            0,
                            inx * keyLight.x + iny * keyLight.y + inz * keyLight.z
                        );
                        const dTop = Math.max(0, iny);
                        const isSubmergedWall = q.cy <= waterSurfaceY && rawFill > 0.005;
                        const puntGlow = q.cy < -152 ? (1 - (q.cy + 166) / 14) * 0.45 : 0;
                        const lit = clamp(
                            0.32 +
                            dKey * 0.42 +
                            dTop * 0.28 +
                            puntGlow +
                            q.stippleHash * 0.08,
                            0.12,
                            1.0
                        );

                        const r = Math.round(lerp(6, isSubmergedWall ? 28 : 42, lit));
                        const g = Math.round(lerp(78, isSubmergedWall ? 196 : 204, lit));
                        const b = Math.round(lerp(22, isSubmergedWall ? 112 : 68, lit));
                        return `rgb(${r},${g},${b})`;
                    },
                    (lCtx, x0, y0, x1, y1, lw, lh) => {
                        const cxL = screenCx * layerDpr;
                        const cyL = (y0 + y1) * 0.5;
                        const rad = Math.max(40, Math.max(x1 - x0, y1 - y0) * 0.55);
                        const g = lCtx.createRadialGradient(cxL, cyL, rad * 0.08, cxL, cyL, rad);
                        const baseA = (darkMode ? 0.52 : 0.46) * shellVisibility;
                        g.addColorStop(0, `rgba(0,0,0,${(baseA * 0.78).toFixed(3)})`);
                        g.addColorStop(0.7, `rgba(0,0,0,${baseA.toFixed(3)})`);
                        g.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, baseA * 1.35).toFixed(3)})`);
                        lCtx.fillStyle = g;
                        lCtx.fillRect(0, 0, lw, lh);
                    }
                );
            }

            // PASS 2: 3D RISING WATER COLUMN, AERATION PLUME, BUBBLES & MENISCUS
            const isPouring = progress >= 0.06 && progress <= 0.665;
            const streamTaper =
                progress < 0.09
                    ? (progress - 0.06) / 0.03
                    : progress > 0.635
                        ? clamp((0.665 - progress) / 0.03, 0, 1)
                        : 1;

            if (rawFill > 0.004 && shellVisibility > 0.01) {
                const waterSlices = 18;
                const waterRadSegs = 28;
                const waterBodyQuads = [];

                for (let i = 0; i < waterSlices; i += 1) {
                    const y0 = lerp(-162, waterSurfaceY, i / waterSlices);
                    const y1 = lerp(-162, waterSurfaceY, (i + 1) / waterSlices);
                    const r0 = getInnerRadiusAtY(y0);
                    const r1 = getInnerRadiusAtY(y1);

                    for (let j = 0; j < waterRadSegs; j += 1) {
                        const a0 = (j / waterRadSegs) * Math.PI * 2;
                        const a1 = ((j + 1) / waterRadSegs) * Math.PI * 2;
                        const am = (a0 + a1) * 0.5;
                        const nx = Math.cos(am);
                        const nz = Math.sin(am);
                        const qcx = ((r0 + r1) * 0.5) * nx;
                        const qcz = ((r0 + r1) * 0.5) * nz;

                        if (nx * (camX - qcx) + nz * (camZ - qcz) < 0) continue;

                        const c0 = toCam(r0 * Math.cos(a0), y0, r0 * Math.sin(a0));
                        const c1 = toCam(r0 * Math.cos(a1), y0, r0 * Math.sin(a1));
                        const c2 = toCam(r1 * Math.cos(a1), y1, r1 * Math.sin(a1));
                        const c3 = toCam(r1 * Math.cos(a0), y1, r1 * Math.sin(a0));

                        const clipped = clipPolygonNear([c0, c1, c2, c3], 4.5);
                        if (clipped.length < 3) continue;

                        waterBodyQuads.push({
                            clipped,
                            depthFrac: (i + 0.5) / waterSlices,
                            nx,
                            nz,
                            zDepth: (c0.z + c1.z + c2.z + c3.z) * 0.25
                        });
                    }
                }

                waterBodyQuads.sort((a, b) => b.zDepth - a.zDepth);

                compositeQuadLayer(
                    waterBodyQuads,
                    (item) => {
                        const rim = 1 - Math.max(0, item.nz);
                        const causticPulse =
                            0.5 +
                            0.5 * Math.sin(item.depthFrac * 9.0 - tSec * 3.2 + item.nx * 2.5);
                        const r = Math.round(
                            lerp(24, 118, item.depthFrac * 0.7 + causticPulse * 0.2)
                        );
                        const g = Math.round(
                            lerp(178, 238, item.depthFrac * 0.65 + (1 - rim) * 0.25)
                        );
                        const b = Math.round(
                            lerp(142, 224, item.depthFrac * 0.6 + causticPulse * 0.25)
                        );
                        return `rgb(${r},${g},${b})`;
                    },
                    (lCtx, _x0, _y0, _x1, _y1, lw, lh) => {
                        lCtx.fillStyle = `rgba(0,0,0,${(0.58 * shellVisibility).toFixed(3)})`;
                        lCtx.fillRect(0, 0, lw, lh);
                    }
                );

                if (isPouring && streamTaper > 0.04) {
                    const waterColH = Math.max(0, waterSurfaceY - -160);
                    const plumeDepth = Math.min(waterColH * 0.75, 86 * streamTaper);
                    const pTop = projectWorld(0, waterSurfaceY - 2, 0);
                    const pBot = projectWorld(0, waterSurfaceY - plumeDepth, 0);
                    if (pTop && pBot) {
                        const topR = Math.max(4, 15 * streamTaper * pTop.scale);
                        const midY = (pTop.v + pBot.v) * 0.5;
                        const plumeH = Math.max(8, Math.abs(pBot.v - pTop.v));
                        const plumeGrad = ctx.createRadialGradient(
                            pTop.u,
                            pTop.v + plumeH * 0.18,
                            1,
                            pTop.u,
                            midY,
                            Math.max(topR * 1.5, plumeH * 0.55)
                        );
                        plumeGrad.addColorStop(
                            0,
                            `rgba(255, 255, 255, ${(0.82 * streamTaper * shellVisibility).toFixed(3)})`
                        );
                        plumeGrad.addColorStop(
                            0.5,
                            `rgba(224, 248, 255, ${(0.36 * streamTaper * shellVisibility).toFixed(3)})`
                        );
                        plumeGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');

                        ctx.save();
                        ctx.fillStyle = plumeGrad;
                        ctx.beginPath();
                        ctx.ellipse(pTop.u, midY, topR * 1.45, plumeH * 0.52, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                }

                fillBubbles3D.forEach((b) => {
                    if (!b.active && isPouring && Math.random() < 0.42) {
                        const ang = Math.random() * Math.PI * 2;
                        const rad = Math.random() * 10;
                        b.active = true;
                        b.x = Math.cos(ang) * rad;
                        b.z = Math.sin(ang) * rad;
                        b.y = waterSurfaceY - 3;
                        b.vx = Math.cos(ang) * (18 + Math.random() * 34);
                        b.vz = Math.sin(ang) * (18 + Math.random() * 34);
                        b.vy = -(95 + Math.random() * 135);
                    }
                    if (!b.active) return;

                    b.vy += 240 * dt;
                    b.vx *= Math.pow(0.18, dt);
                    b.vz *= Math.pow(0.18, dt);
                    b.phase += b.freq * dt;

                    b.x += (b.vx + Math.cos(b.phase) * 10) * dt;
                    b.z += (b.vz + Math.sin(b.phase) * 10) * dt;
                    b.y += b.vy * dt;

                    const maxR = Math.max(6, getInnerRadiusAtY(b.y) - 3.5);
                    const curR = Math.hypot(b.x, b.z);
                    if (curR > maxR) {
                        const scaleBack = maxR / curR;
                        b.x *= scaleBack;
                        b.z *= scaleBack;
                    }

                    if (b.y < -158) {
                        b.y = -158;
                        b.vy = Math.abs(b.vy) * 0.5;
                    }
                    if (b.y >= waterSurfaceY - 1 && b.vy > 0) {
                        b.active = false;
                        return;
                    }

                    const proj = projectWorld(b.x, b.y, b.z);
                    if (!proj) return;
                    const sr = clamp(b.r * proj.scale, 0.7, 14);

                    ctx.save();
                    ctx.globalAlpha = b.alpha * shellVisibility;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.lineWidth = Math.max(0.75, sr * 0.22);
                    ctx.beginPath();
                    ctx.arc(proj.u, proj.v, sr, 0, Math.PI * 2);
                    ctx.stroke();

                    if (sr > 1.3) {
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath();
                        ctx.arc(
                            proj.u - sr * 0.32,
                            proj.v - sr * 0.32,
                            sr * 0.28,
                            0,
                            Math.PI * 2
                        );
                        ctx.fill();
                    }
                    ctx.restore();
                });

                if (!isSubmerged) {
                    const surfMaxR = getInnerRadiusAtY(waterSurfaceY);
                    const ringSteps = 7;
                    const angSteps = 32;

                    const dropRippleT = clamp((progress - 0.682) / 0.14, 0, 1);
                    const dropRippleAmp =
                        dropRippleT > 0 && dropRippleT < 1 ? (1 - dropRippleT) * 2.6 : 0;

                    const waveHeightAt = (rNorm, phi) => {
                        const rWorld = rNorm * surfMaxR;
                        const crater = isPouring
                            ? -4.4 * streamTaper * Math.exp(-(rWorld * rWorld) / 110)
                            : 0;
                        const pourWave = isPouring
                            ? Math.sin(rWorld * 0.34 - tSec * 14.0) *
                            1.8 *
                            streamTaper *
                            (1 - rNorm * 0.35)
                            : Math.sin(rWorld * 0.28 - tSec * 6.5) *
                            0.55 *
                            Math.max(0, 1 - (progress - 0.665) * 2.2);
                        const dropWave =
                            dropRippleAmp > 0
                                ? Math.cos((rNorm - dropRippleT * 1.15) * 18.0) *
                                dropRippleAmp *
                                Math.exp(-Math.pow((rNorm - dropRippleT) * 3.2, 2))
                                : 0;
                        const slosh = Math.sin(phi + tSec * 3.4) * 0.55 * rNorm;
                        const capillary = Math.pow(rNorm, 5) * 1.7;
                        return crater + pourWave + dropWave + slosh + capillary;
                    };

                    const meniscusQuads = [];
                    for (let ri = 0; ri < ringSteps; ri += 1) {
                        const rn0 = ri / ringSteps;
                        const rn1 = (ri + 1) / ringSteps;
                        const rw0 = rn0 * surfMaxR;
                        const rw1 = rn1 * surfMaxR;

                        for (let ai = 0; ai < angSteps; ai += 1) {
                            const p0 = (ai / angSteps) * Math.PI * 2;
                            const p1 = ((ai + 1) / angSteps) * Math.PI * 2;

                            const h00 = waveHeightAt(rn0, p0);
                            const h01 = waveHeightAt(rn0, p1);
                            const h11 = waveHeightAt(rn1, p1);
                            const h10 = waveHeightAt(rn1, p0);

                            const c0 = toCam(
                                rw0 * Math.cos(p0),
                                waterSurfaceY + h00,
                                rw0 * Math.sin(p0)
                            );
                            const c1 = toCam(
                                rw0 * Math.cos(p1),
                                waterSurfaceY + h01,
                                rw0 * Math.sin(p1)
                            );
                            const c2 = toCam(
                                rw1 * Math.cos(p1),
                                waterSurfaceY + h11,
                                rw1 * Math.sin(p1)
                            );
                            const c3 = toCam(
                                rw1 * Math.cos(p0),
                                waterSurfaceY + h10,
                                rw1 * Math.sin(p0)
                            );

                            const clipped = clipPolygonNear([c0, c1, c2, c3], 4.2);
                            if (clipped.length < 3) continue;

                            const slope = (h10 + h11 - (h00 + h01)) * 0.5;
                            meniscusQuads.push({
                                clipped,
                                rMid: (rn0 + rn1) * 0.5,
                                slope,
                                zDepth: (c0.z + c1.z + c2.z + c3.z) * 0.25
                            });
                        }
                    }

                    meniscusQuads.sort((a, b) => b.zDepth - a.zDepth);

                    compositeQuadLayer(
                        meniscusQuads,
                        (item) => {
                            const highlight = clamp(
                                0.52 +
                                item.slope * 0.22 +
                                Math.pow(item.rMid, 2.2) * 0.34 -
                                diveT * 0.28,
                                0.08,
                                1.0
                            );
                            const deepDiveTint = smoothstep(0.22, 0.52, diveT);
                            const r = Math.round(
                                lerp(
                                    lerp(95, 248, highlight),
                                    darkMode ? 12 : 210,
                                    deepDiveTint * 0.55
                                )
                            );
                            const g = Math.round(
                                lerp(
                                    lerp(222, 255, highlight),
                                    darkMode ? 65 : 242,
                                    deepDiveTint * 0.45
                                )
                            );
                            const b = Math.round(
                                lerp(
                                    lerp(218, 255, highlight),
                                    darkMode ? 105 : 254,
                                    deepDiveTint * 0.45
                                )
                            );
                            return `rgb(${r},${g},${b})`;
                        },
                        (lCtx, _x0, _y0, _x1, _y1, lw, lh) => {
                            const menAlpha = lerp(0.82, 0.95, smoothstep(0.22, 0.5, diveT));
                            lCtx.fillStyle = `rgba(0,0,0,${menAlpha.toFixed(3)})`;
                            lCtx.fillRect(0, 0, lw, lh);
                        }
                    );

                    ctx.save();
                    ctx.beginPath();
                    let startedRing = false;
                    for (let ai = 0; ai <= angSteps; ai += 1) {
                        const phi = (ai / angSteps) * Math.PI * 2;
                        const hw = waveHeightAt(1.0, phi);
                        const pt = projectWorld(
                            surfMaxR * Math.cos(phi),
                            waterSurfaceY + hw,
                            surfMaxR * Math.sin(phi)
                        );
                        if (!pt) continue;
                        if (!startedRing) {
                            ctx.moveTo(pt.u, pt.v);
                            startedRing = true;
                        } else {
                            ctx.lineTo(pt.u, pt.v);
                        }
                    }
                    if (startedRing) {
                        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.78 * shellVisibility).toFixed(3)})`;
                        ctx.lineWidth = 1.65;
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }

            // PASS 2B: PRESSURIZED RO JET STREAM & STAINLESS NOZZLE
            if (isPouring && streamTaper > 0.02 && shellVisibility > 0.05) {
                const jetTopY = 204;
                const jetBotY = Math.max(-161, waterSurfaceY - 1);
                const jetSegs = 14;

                ctx.save();
                for (let s = 0; s < jetSegs; s += 1) {
                    const yA = lerp(jetTopY, jetBotY, s / jetSegs);
                    const yB = lerp(jetTopY, jetBotY, (s + 1) / jetSegs);
                    const pA = projectWorld(0, yA, 0);
                    const pB = projectWorld(0, yB, 0);
                    if (!pA || !pB) continue;

                    const wobbleA = Math.sin(yA * 0.16 - tSec * 28) * 0.45;
                    const wobbleB = Math.sin(yB * 0.16 - tSec * 28) * 0.45;
                    const rA = Math.max(1.2, (4.8 + wobbleA) * streamTaper * pA.scale);
                    const rB = Math.max(1.2, (5.2 + wobbleB) * streamTaper * pB.scale);

                    const jGrad = ctx.createLinearGradient(pA.u - rA, 0, pA.u + rA, 0);
                    jGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
                    jGrad.addColorStop(0.35, 'rgba(186, 245, 235, 0.78)');
                    jGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0.96)');
                    jGrad.addColorStop(1, 'rgba(125, 211, 252, 0.85)');

                    ctx.fillStyle = jGrad;
                    ctx.beginPath();
                    ctx.moveTo(pA.u - rA, pA.v);
                    ctx.lineTo(pA.u + rA, pA.v);
                    ctx.lineTo(pB.u + rB, pB.v);
                    ctx.lineTo(pB.u - rB, pB.v);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();

                splashDrops3D.forEach((sp) => {
                    if (sp.life <= 0) {
                        const ang = Math.random() * Math.PI * 2;
                        const spd = 22 + Math.random() * 44;
                        sp.x = Math.cos(ang) * 4;
                        sp.z = Math.sin(ang) * 4;
                        sp.y = waterSurfaceY + 1;
                        sp.vx = Math.cos(ang) * spd;
                        sp.vz = Math.sin(ang) * spd;
                        sp.vy = 48 + Math.random() * 72;
                        sp.life = 1;
                    }

                    sp.vy -= 260 * dt;
                    sp.x += sp.vx * dt;
                    sp.y += sp.vy * dt;
                    sp.z += sp.vz * dt;
                    sp.life -= dt * 2.4;

                    const maxWall = getInnerRadiusAtY(sp.y) - 2;
                    const dist = Math.hypot(sp.x, sp.z);
                    if (dist > maxWall || sp.y < waterSurfaceY) {
                        sp.life = 0;
                        return;
                    }

                    const pt = projectWorld(sp.x, sp.y, sp.z);
                    if (!pt) return;
                    ctx.fillStyle = `rgba(255, 255, 255, ${(sp.life * 0.9 * streamTaper).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(pt.u, pt.v, Math.max(0.8, sp.r * pt.scale), 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            if (progress > 0.666 && progress < 0.696) {
                const dropT = clamp((progress - 0.666) / 0.028, 0, 1);
                const dropWorldY = lerp(202, getWaterHeightForFill(1), dropT * dropT);
                const dp = projectWorld(0, dropWorldY, 0);
                if (dp) {
                    ctx.save();
                    ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = '#4ade80';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.ellipse(
                        dp.u,
                        dp.v,
                        Math.max(1.8, 3.0 * dp.scale),
                        Math.max(2.4, 4.4 * dp.scale),
                        0,
                        0,
                        Math.PI * 2
                    );
                    ctx.fill();
                    ctx.restore();
                }
            }

            const nozzleRetract = smoothstep(0.665, 0.735, progress);
            if (nozzleRetract < 0.99 && diveT < 0.22) {
                const nShiftY = nozzleRetract * 135;
                const nozzleParts = [
                    { y0: 204 + nShiftY, y1: 230 + nShiftY, r: 6.8 },
                    { y0: 230 + nShiftY, y1: 244 + nShiftY, r: 16.5 },
                    { y0: 244 + nShiftY, y1: 360 + nShiftY, r: 11.5 }
                ];

                ctx.save();
                ctx.globalAlpha = 1 - nozzleRetract;
                nozzleParts.forEach((part) => {
                    const pBot = projectWorld(0, part.y0, 0);
                    const pTop = projectWorld(0, part.y1, 0);
                    if (!pBot || !pTop) return;
                    const rBot = part.r * pBot.scale;
                    const rTop = part.r * pTop.scale;

                    const metalGrad = ctx.createLinearGradient(pBot.u - rBot, 0, pBot.u + rBot, 0);
                    metalGrad.addColorStop(0, '#334155');
                    metalGrad.addColorStop(0.32, '#f8fafc');
                    metalGrad.addColorStop(0.55, '#cbd5e1');
                    metalGrad.addColorStop(0.82, '#64748b');
                    metalGrad.addColorStop(1, '#1e293b');

                    ctx.fillStyle = metalGrad;
                    ctx.beginPath();
                    ctx.moveTo(pTop.u - rTop, pTop.v);
                    ctx.lineTo(pTop.u + rTop, pTop.v);
                    ctx.lineTo(pBot.u + rBot, pBot.v);
                    ctx.lineTo(pBot.u - rBot, pBot.v);
                    ctx.closePath();
                    ctx.fill();
                });
                ctx.restore();
            }

            // PASS 3: FRONT EXTERIOR APPLE-GREEN POLYCARBONATE SHELL + 3D SPECULAR GLINTS
            if (frontQuads.length > 0) {
                compositeQuadLayer(
                    frontQuads,
                    (item) => {
                        const { q, ndotv, Vnx, Vny, Vnz } = item;
                        const facing = clamp(ndotv, 0, 1);
                        const grazing = 1 - facing;

                        const dKey = Math.max(
                            0,
                            q.nx * keyLight.x + q.ny * keyLight.y + q.nz * keyLight.z
                        );
                        const dRim = Math.max(
                            0,
                            q.nx * rimLight.x + q.ny * rimLight.y + q.nz * rimLight.z
                        );
                        const dSky = Math.max(0, q.ny) * 0.38;

                        const h1x = keyLight.x + Vnx;
                        const h1y = keyLight.y + Vny;
                        const h1z = keyLight.z + Vnz;
                        const h1L = Math.hypot(h1x, h1y, h1z) || 1;
                        const spec1 = Math.pow(
                            Math.max(0, (q.nx * h1x + q.ny * h1y + q.nz * h1z) / h1L),
                            30
                        );

                        const h2x = rimLight.x + Vnx;
                        const h2y = rimLight.y + Vny;
                        const h2z = rimLight.z + Vnz;
                        const h2L = Math.hypot(h2x, h2y, h2z) || 1;
                        const spec2 =
                            Math.pow(
                                Math.max(0, (q.nx * h2x + q.ny * h2y + q.nz * h2z) / h2L),
                                38
                            ) * 0.62;

                        const totalSpec = spec1 + spec2 + (q.stippleHash > 0.14 ? dKey * 0.22 : 0);
                        if (totalSpec > 0.045) {
                            specQuads.push({ clipped: item.clipped, spec: Math.min(0.92, totalSpec) });
                        }

                        const neckThickness = q.cy > 96 && q.cy < 124 ? 0.22 : 0;
                        const shade = clamp(
                            0.24 +
                            dKey * 0.48 +
                            dRim * 0.24 +
                            dSky -
                            grazing * 0.22 -
                            neckThickness +
                            q.stippleHash * 0.1,
                            0.06,
                            1.0
                        );

                        const r = Math.round(lerp(3, 64, Math.pow(shade, 1.25)));
                        const g = Math.round(lerp(86, 224, shade));
                        const b = Math.round(lerp(18, 86, Math.pow(shade, 1.15)));
                        return `rgb(${r},${g},${b})`;
                    },
                    (lCtx, x0, y0, x1, y1, lw, lh) => {
                        const cxL = screenCx * layerDpr;
                        const cyL = diveT > 0.16 ? screenCy * layerDpr : (y0 + y1) * 0.5;
                        const rad = Math.max(45, Math.max(x1 - x0, y1 - y0) * 0.52);

                        const g = lCtx.createRadialGradient(cxL, cyL, rad * 0.06, cxL, cyL, rad);
                        const centerA = lerp(0.24, 0.08, smoothstep(0.18, 0.36, diveT)) * shellVisibility;
                        const midA = lerp(0.42, 0.66, smoothstep(0.2, 0.46, diveT)) * shellVisibility;
                        const edgeA = 0.88 * shellVisibility;

                        g.addColorStop(0, `rgba(0,0,0,${centerA.toFixed(3)})`);
                        g.addColorStop(0.54, `rgba(0,0,0,${midA.toFixed(3)})`);
                        g.addColorStop(1, `rgba(0,0,0,${edgeA.toFixed(3)})`);

                        lCtx.fillStyle = g;
                        lCtx.fillRect(0, 0, lw, lh);
                    }
                );

                // PASS 3B: BRAND LABEL ON LOWER BARREL
                const labelFade = shellVisibility * (1 - smoothstep(0.18, 0.36, diveT));
                if (labelTexture && labelFade > 0.01) {
                    const tw = labelTexture.width;
                    const th = labelTexture.height;

                    for (let r = 0; r < LABEL_ROWS; r += 1) {
                        for (let c = 0; c < LABEL_COLS; c += 1) {
                            const p00 = labelGrid[r][c];
                            const p10 = labelGrid[r][c + 1];
                            const p11 = labelGrid[r + 1][c + 1];
                            const p01 = labelGrid[r + 1][c];

                            const midX = (p00.wx + p10.wx + p11.wx + p01.wx) * 0.25;
                            const midZ = (p00.wz + p10.wz + p11.wz + p01.wz) * 0.25;
                            const midNx = (p00.nx + p10.nx + p11.nx + p01.nx) * 0.25;
                            const midNz = (p00.nz + p10.nz + p11.nz + p01.nz) * 0.25;

                            if (midNx * (camX - midX) + midNz * (camZ - midZ) <= 0) continue;

                            const cp00 = toCam(p00.wx, p00.wy, p00.wz);
                            const cp10 = toCam(p10.wx, p10.wy, p10.wz);
                            const cp11 = toCam(p11.wx, p11.wy, p11.wz);
                            const cp01 = toCam(p01.wx, p01.wy, p01.wz);
                            if (cp00.z < 5 || cp10.z < 5 || cp11.z < 5 || cp01.z < 5) continue;

                            const s00 = projectCam(cp00, 1);
                            const s10 = projectCam(cp10, 1);
                            const s11 = projectCam(cp11, 1);
                            const s01 = projectCam(cp01, 1);

                            const u0 = p00.u * tw;
                            const u1 = p10.u * tw;
                            const vTop = (1 - p01.v) * th;
                            const vBot = (1 - p00.v) * th;
                            const sw = Math.max(1, u1 - u0);
                            const sh = Math.max(1, vBot - vTop);

                            const drawTexturedTri = (A, B, C, srcA, srcB, srcC) => {
                                const denom =
                                    (srcA.x - srcC.x) * (srcB.y - srcC.y) -
                                    (srcB.x - srcC.x) * (srcA.y - srcC.y);
                                if (Math.abs(denom) < 0.001) return;

                                ctx.save();
                                ctx.beginPath();
                                ctx.moveTo(A.u, A.v);
                                ctx.lineTo(B.u, B.v);
                                ctx.lineTo(C.u, C.v);
                                ctx.closePath();
                                ctx.clip();

                                const m11 =
                                    ((A.u - C.u) * (srcB.y - srcC.y) -
                                        (B.u - C.u) * (srcA.y - srcC.y)) /
                                    denom;
                                const m12 =
                                    ((B.u - C.u) * (srcA.x - srcC.x) -
                                        (A.u - C.u) * (srcB.x - srcC.x)) /
                                    denom;
                                const m13 = C.u - m11 * srcC.x - m12 * srcC.y;

                                const m21 =
                                    ((A.v - C.v) * (srcB.y - srcC.y) -
                                        (B.v - C.v) * (srcA.y - srcC.y)) /
                                    denom;
                                const m22 =
                                    ((B.v - C.v) * (srcA.x - srcC.x) -
                                        (A.v - C.v) * (srcB.x - srcC.x)) /
                                    denom;
                                const m23 = C.v - m21 * srcC.x - m22 * srcC.y;

                                ctx.globalAlpha = labelFade * clamp(midNz * 1.25, 0, 1);
                                ctx.transform(m11, m21, m12, m22, m13, m23);
                                ctx.drawImage(
                                    labelTexture,
                                    u0,
                                    vTop,
                                    sw,
                                    sh,
                                    u0,
                                    vTop,
                                    sw,
                                    sh
                                );
                                ctx.restore();
                            };

                            const pt00 = { x: u0, y: vBot };
                            const pt10 = { x: u1, y: vBot };
                            const pt11 = { x: u1, y: vTop };
                            const pt01 = { x: u0, y: vTop };

                            drawTexturedTri(s00, s10, s11, pt00, pt10, pt11);
                            drawTexturedTri(s00, s11, s01, pt00, pt11, pt01);
                        }
                    }
                }

                if (specQuads.length > 0) {
                    ctx.save();
                    for (let i = 0; i < specQuads.length; i += 1) {
                        const sq = specQuads[i];
                        const pts = sq.clipped;
                        ctx.beginPath();
                        for (let p = 0; p < pts.length; p += 1) {
                            const pr = projectCam(pts[p], 1);
                            if (p === 0) ctx.moveTo(pr.u, pr.v);
                            else ctx.lineTo(pr.u, pr.v);
                        }
                        ctx.closePath();
                        ctx.fillStyle = `rgba(242, 255, 246, ${(sq.spec * 0.68 * shellVisibility).toFixed(3)})`;
                        ctx.fill();
                    }
                    ctx.restore();
                }

                if (rawFill > 0.05) {
                    exteriorDrops3D.forEach((d) => {
                        if (d.y > waterSurfaceY - 4) return;
                        if (d.nx * (camX - d.x) + d.nz * (camZ - d.z) <= 0) return;

                        const dp = projectWorld(d.x, d.y, d.z);
                        if (!dp) return;
                        const dr = clamp(d.size * dp.scale, 0.8, 9);

                        ctx.save();
                        ctx.globalAlpha = 0.72 * shellVisibility;
                        ctx.fillStyle = 'rgba(3, 52, 14, 0.36)';
                        ctx.beginPath();
                        ctx.arc(dp.u, dp.v + dr * 0.42, dr, 0, Math.PI * 2);
                        ctx.fill();

                        ctx.fillStyle = 'rgba(244, 255, 248, 0.88)';
                        ctx.beginPath();
                        ctx.arc(dp.u - dr * 0.22, dp.v - dr * 0.22, dr * 0.8, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    });
                }
            }

            // =========================================================================
            // 4. WATER-SURFACE BREACH SHOCKWAVE & SUBMERGED 3D PLUNGE INSIDE BOTTLE
            // =========================================================================
            if (diveT > 0.47) {
                const maxDiag = Math.hypot(w, h) * 0.76;
                const breachT = clamp((diveT - 0.5) / 0.24, 0, 1);

                if (breachT > 0 && breachT < 1) {
                    const flashAlpha =
                        Math.sin(clamp(breachT / 0.36, 0, 1) * Math.PI) *
                        (darkMode ? 0.28 : 0.48);
                    if (flashAlpha > 0.01) {
                        ctx.fillStyle = darkMode
                            ? `rgba(125, 231, 252, ${flashAlpha.toFixed(3)})`
                            : `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
                        ctx.fillRect(0, 0, w, h);
                    }

                    for (let ring = 0; ring < 4; ring += 1) {
                        const rp = clamp(breachT * 1.3 - ring * 0.12, 0, 1);
                        if (rp <= 0) continue;
                        const rr = rp * maxDiag * 1.15;
                        const rAlpha = Math.pow(1 - rp, 1.4) * (darkMode ? 0.48 : 0.72);
                        ctx.strokeStyle = darkMode
                            ? `rgba(186, 240, 255, ${rAlpha.toFixed(3)})`
                            : `rgba(255, 255, 255, ${rAlpha.toFixed(3)})`;
                        ctx.lineWidth = (1 - rp) * 11 + 1.5;
                        ctx.beginPath();
                        ctx.arc(screenCx, screenCy, rr, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }

                if (underwaterBlend > 0.02) {
                    const plungeVelocity = clamp(1 - (diveT - 0.52) / 0.36, 0, 1);

                    submergedIce3D.forEach((ice) => {
                        const cp = toCam(
                            ice.x,
                            ice.y + Math.sin(tSec * 0.9 + ice.rot) * 4,
                            ice.z
                        );
                        if (cp.z < 12) return;
                        const pr = projectCam(cp, 1);
                        const drawSize = clamp(ice.size * pr.scale, 18, 210);

                        ctx.save();
                        ctx.translate(pr.u, pr.v);
                        ctx.rotate(ice.rot + diveT * 0.22);
                        ctx.globalAlpha = underwaterBlend * 0.68;

                        const half = drawSize * 0.5;
                        drawRoundedRectOn(ctx, -half, -half, drawSize, drawSize, drawSize * 0.25);
                        const iceGrad = ctx.createLinearGradient(-half, -half, half, half);
                        if (darkMode) {
                            iceGrad.addColorStop(0, 'rgba(224, 247, 255, 0.22)');
                            iceGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
                            iceGrad.addColorStop(1, 'rgba(186, 230, 253, 0.18)');
                        } else {
                            iceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
                            iceGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.28)');
                            iceGrad.addColorStop(1, 'rgba(56, 189, 248, 0.24)');
                        }
                        ctx.fillStyle = iceGrad;
                        ctx.fill();

                        ctx.strokeStyle = darkMode
                            ? 'rgba(240, 249, 255, 0.42)'
                            : 'rgba(255, 255, 255, 0.85)';
                        ctx.lineWidth = 1.2;
                        ctx.stroke();

                        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, half * 0.65);
                        coreGrad.addColorStop(
                            0,
                            darkMode ? 'rgba(240, 249, 255, 0.25)' : 'rgba(255, 255, 255, 0.7)'
                        );
                        coreGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
                        ctx.fillStyle = coreGrad;
                        ctx.beginPath();
                        ctx.ellipse(0, 0, half * 0.6, half * 0.44, 0.28, 0, Math.PI * 2);
                        ctx.fill();

                        ctx.restore();
                    });

                    underwaterBubbles3D.forEach((ub) => {
                        ub.y += ub.riseSpeed * dt;
                        if (ub.y > 140) ub.y -= 280;

                        const wx = ub.x + Math.sin(tSec * 2.2 + ub.phase) * 2.5;
                        const wz = ub.z + Math.cos(tSec * 2.0 + ub.phase) * 2.5;
                        const cp = toCam(wx, ub.y, wz);
                        if (cp.z < 6 || cp.z > 260) return;

                        const pr = projectCam(cp, 1);
                        if (pr.u < -40 || pr.u > w + 40 || pr.v < -40 || pr.v > h + 40) return;

                        const br = clamp(ub.r * pr.scale, 1.0, 22);
                        const depthFade = clamp(1 - cp.z / 260, 0.15, 0.92);

                        ctx.save();
                        ctx.globalAlpha = underwaterBlend * depthFade * (darkMode ? 0.72 : 0.84);

                        if (plungeVelocity > 0.08 && br > 2.2) {
                            const dx = pr.u - screenCx;
                            const dy = pr.v - screenCy;
                            const dLen = Math.hypot(dx, dy) || 1;
                            const streakLen = br * plungeVelocity * 2.6;
                            ctx.strokeStyle = darkMode
                                ? 'rgba(186, 230, 253, 0.28)'
                                : 'rgba(255, 255, 255, 0.52)';
                            ctx.lineWidth = Math.max(1, br * 0.45);
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(pr.u, pr.v);
                            ctx.lineTo(
                                pr.u - (dx / dLen) * streakLen,
                                pr.v - (dy / dLen) * streakLen
                            );
                            ctx.stroke();
                        }

                        ctx.strokeStyle = darkMode
                            ? 'rgba(186, 230, 253, 0.86)'
                            : 'rgba(14, 116, 144, 0.48)';
                        ctx.lineWidth = Math.max(0.85, br * 0.19);
                        ctx.beginPath();
                        ctx.arc(pr.u, pr.v, br, 0, Math.PI * 2);
                        ctx.stroke();

                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath();
                        ctx.arc(
                            pr.u - br * 0.34,
                            pr.v - br * 0.34,
                            Math.max(0.7, br * 0.26),
                            0,
                            Math.PI * 2
                        );
                        ctx.fill();
                        ctx.restore();
                    });
                }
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
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [darkMode]);

    return (
        <div
            className={`fixed inset-0 z-[99999] select-none overflow-hidden transition-opacity duration-300 ease-out ${
                fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
        >
            <canvas ref={canvasRef} className="w-full h-full block" />

            {/* Top Station Telemetry Bar */}
            <div
                className={`absolute top-0 inset-x-0 h-16 sm:h-20 bg-white/75 dark:bg-slate-950/70 backdrop-blur-xl border-b border-slate-200/60 dark:border-white/10 flex items-center justify-between px-5 sm:px-10 z-20 transition-all duration-250 ${
                    hudHidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
                }`}
            >
                <div className="flex items-center gap-3">
                    <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8DB600] opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#8DB600]" />
                    </div>
                    <div>
                        <span className="text-[10px] font-mono font-bold tracking-widest text-green-800 dark:text-[#a3d100] uppercase block">
                            SEASIDE WATER REFILLING STATION • BAY 01
                        </span>
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wide">
                            20-LITER APPLE-GREEN ROUND CONTAINER
                        </span>
                    </div>
                </div>

                <div className="hidden sm:flex items-center gap-6 font-mono text-xs">
                    <div className="text-right">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase">
                            Water Quality
                        </span>
                        <span className="font-bold text-[#659000] dark:text-[#a3d100]">
                            TDS: 002 PPM • 21-STAGE RO
                        </span>
                    </div>
                    <div className="text-right border-l border-slate-300 dark:border-white/15 pl-6">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase">
                            Location
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                            Laois, Labrador, Pangasinan
                        </span>
                    </div>
                </div>
            </div>

            {/* Bottom Digital Liters Meter HUD */}
            <div
                className={`absolute bottom-6 sm:bottom-8 inset-x-0 flex flex-col items-center justify-center z-20 pointer-events-none px-4 transition-all duration-250 ${
                    hudHidden ? 'translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
                }`}
            >
                <div className="bg-white/85 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/90 dark:border-white/15 rounded-3xl px-6 sm:px-8 py-4 shadow-[0_20px_50px_rgba(15,23,42,0.14)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex items-center gap-5 sm:gap-9">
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
                        <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-300/60 dark:border-white/10">
                            <div
                                className="h-full bg-gradient-to-r from-[#8DB600] via-emerald-400 to-cyan-400 transition-all duration-75 rounded-full"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Skip Button */}
            <button
                type="button"
                onClick={triggerComplete}
                className={`absolute top-20 sm:top-24 right-5 sm:right-10 z-50 px-4 py-2 rounded-full bg-white/85 dark:bg-slate-900/75 hover:bg-[#8DB600] dark:hover:bg-[#8DB600] hover:text-white text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/15 hover:border-[#8DB600] text-xs font-bold transition-all active:scale-95 cursor-pointer backdrop-blur-md shadow-lg flex items-center gap-1.5 ${
                    hudHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
            >
                <span>SKIP</span>
                <span>&rarr;</span>
            </button>
        </div>
    );
}

function lerpColorHex(hexA, hexB, t) {
    const f = clamp(t, 0, 1);
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, f));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, f));
    const bl = Math.round(lerp(a & 255, b & 255, f));
    return `rgb(${r},${g},${bl})`;
}