// src/components/landing/LandingBackground.jsx
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../../store/useStore';
import AnimatedLandingIcon from './AnimatedLandingIcon';

function createSeededRng(seed = 20261216) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function traceOrganicBead(ctx, cx, cy, rx, ry, skew = 0, sag = 0.16) {
    const topY = cy - ry * 0.95;
    const botY = cy + ry * (1.02 + sag * 0.25);
    const waistY = cy + ry * sag;

    ctx.beginPath();
    ctx.moveTo(cx + rx * skew * 0.35, topY);
    ctx.bezierCurveTo(
        cx + rx * (0.76 + skew * 0.2),
        topY + ry * 0.1,
        cx + rx * (1.05 + skew * 0.12),
        waistY - ry * 0.44,
        cx + rx * (1 + skew * 0.08),
        waistY
    );
    ctx.bezierCurveTo(
        cx + rx * 0.96,
        botY - ry * 0.16,
        cx + rx * 0.54,
        botY,
        cx + rx * skew * 0.12,
        botY
    );
    ctx.bezierCurveTo(
        cx - rx * 0.54,
        botY,
        cx - rx * 0.96,
        botY - ry * 0.16,
        cx - rx * (1 - skew * 0.08),
        waistY
    );
    ctx.bezierCurveTo(
        cx - rx * (1.05 - skew * 0.12),
        waistY - ry * 0.44,
        cx - rx * (0.76 - skew * 0.2),
        topY + ry * 0.1,
        cx + rx * skew * 0.35,
        topY
    );
    ctx.closePath();
}

export function createGlossyDropletCanvas(
    size = 96,
    darkMode = true,
    { elongation = 1.12, skew = 0, sag = 0.16 } = {}
) {
    if (typeof document === 'undefined') return null;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = Math.round(size * 1.28);
    const ctx = canvas.getContext('2d');

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.46;
    const rx = size * 0.31;
    const ry = rx * elongation;

    // 1. Contact shadow + lower transmitted caustic on cold glass
    ctx.save();
    const shadowGrad = ctx.createRadialGradient(
        cx,
        cy + ry * 1.06,
        rx * 0.06,
        cx,
        cy + ry * 1.14,
        rx * 1.04
    );
    shadowGrad.addColorStop(0, darkMode ? 'rgba(1, 7, 16, 0.54)' : 'rgba(12, 74, 110, 0.22)');
    shadowGrad.addColorStop(0.6, darkMode ? 'rgba(2, 14, 28, 0.18)' : 'rgba(14, 116, 144, 0.08)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 1.11, rx * 0.9, ry * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    const causticBelow = ctx.createRadialGradient(
        cx + rx * 0.05,
        cy + ry * 1.08,
        0,
        cx + rx * 0.05,
        cy + ry * 1.08,
        rx * 0.46
    );
    causticBelow.addColorStop(
        0,
        darkMode ? 'rgba(186, 230, 253, 0.38)' : 'rgba(255, 255, 255, 0.7)'
    );
    causticBelow.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = causticBelow;
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.05, cy + ry * 1.08, rx * 0.44, ry * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Refractive lens interior
    ctx.save();
    traceOrganicBead(ctx, cx, cy, rx, ry, skew, sag);
    ctx.clip();

    const lensGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry * 1.05);
    if (darkMode) {
        lensGrad.addColorStop(0, 'rgba(1, 9, 20, 0.7)');
        lensGrad.addColorStop(0.36, 'rgba(6, 32, 54, 0.26)');
        lensGrad.addColorStop(0.74, 'rgba(56, 189, 248, 0.25)');
        lensGrad.addColorStop(1, 'rgba(186, 230, 253, 0.7)');
    } else {
        lensGrad.addColorStop(0, 'rgba(12, 74, 110, 0.24)');
        lensGrad.addColorStop(0.42, 'rgba(56, 189, 248, 0.12)');
        lensGrad.addColorStop(0.76, 'rgba(186, 230, 253, 0.52)');
        lensGrad.addColorStop(1, 'rgba(255, 255, 255, 0.9)');
    }
    ctx.fillStyle = lensGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const crescent = ctx.createRadialGradient(
        cx + rx * 0.06,
        cy + ry * 0.64,
        rx * 0.04,
        cx,
        cy + ry * 0.42,
        rx * 0.9
    );
    crescent.addColorStop(
        0,
        darkMode ? 'rgba(240, 249, 255, 0.84)' : 'rgba(255, 255, 255, 0.95)'
    );
    crescent.addColorStop(
        0.4,
        darkMode ? 'rgba(125, 211, 252, 0.42)' : 'rgba(186, 230, 253, 0.54)'
    );
    crescent.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = crescent;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(cx - rx * 0.35, cy - ry * 0.42);
    ctx.rotate(-0.46);
    const glint = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.32);
    glint.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    glint.addColorStop(0.55, 'rgba(240, 249, 255, 0.58)');
    glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.23, ry * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    ctx.arc(cx - rx * 0.5, cy - ry * 0.14, Math.max(1, size * 0.02), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Fresnel rim
    ctx.save();
    traceOrganicBead(ctx, cx, cy, rx, ry, skew, sag);
    const rimGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    rimGrad.addColorStop(0, 'rgba(224, 242, 254, 0.48)');
    rimGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.12)');
    rimGrad.addColorStop(1, 'rgba(224, 249, 255, 0.64)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(0.85, size * 0.013);
    ctx.stroke();
    ctx.restore();

    return canvas;
}

function traceRoundedQuad(ctx, pts, cornerPull = 0.24) {
    const len = pts.length;
    ctx.beginPath();
    for (let i = 0; i < len; i += 1) {
        const prev = pts[(i - 1 + len) % len];
        const curr = pts[i];
        const next = pts[(i + 1) % len];

        const ax = curr.x + (prev.x - curr.x) * cornerPull;
        const ay = curr.y + (prev.y - curr.y) * cornerPull;
        const bx = curr.x + (next.x - curr.x) * cornerPull;
        const by = curr.y + (next.y - curr.y) * cornerPull;

        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
        ctx.quadraticCurveTo(curr.x, curr.y, bx, by);
    }
    ctx.closePath();
}

function create3DIceCubeStamp(size = 180, darkMode = true, variantSeed = 1, blurPx = 0) {
    if (typeof document === 'undefined') return null;

    const pad = Math.ceil(blurPx * 2.5 + 14);
    const canvas = document.createElement('canvas');
    canvas.width = size + pad * 2;
    canvas.height = size + pad * 2;
    const ctx = canvas.getContext('2d');

    const rng = createSeededRng(variantSeed * 6151 + 89);
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const half = size * 0.34;

    const skewX = (rng() - 0.5) * size * 0.07;
    const skewY = (rng() - 0.5) * size * 0.07;
    const depthX = size * 0.085;
    const depthY = size * 0.095;

    const topFace = [
        { x: cx - half + skewX, y: cy - half * 0.92 - skewY },
        { x: cx + half + skewY, y: cy - half * 0.88 + skewX * 0.6 },
        { x: cx + half * 0.95 - skewX, y: cy + half * 0.9 + skewY },
        { x: cx - half * 0.96 - skewY, y: cy + half * 0.86 - skewX * 0.6 }
    ];

    const fullBlock = [
        topFace[0],
        topFace[1],
        { x: topFace[1].x + depthX, y: topFace[1].y + depthY },
        { x: topFace[2].x + depthX, y: topFace[2].y + depthY },
        { x: topFace[3].x + depthX * 0.6, y: topFace[3].y + depthY },
        topFace[3]
    ];

    ctx.save();
    if (blurPx > 0 && 'filter' in ctx) {
        ctx.filter = `blur(${blurPx}px)`;
    }

    ctx.save();
    traceRoundedQuad(ctx, fullBlock, 0.26);
    ctx.clip();

    const sideGrad = ctx.createLinearGradient(
        cx - half,
        cy - half,
        cx + half + depthX,
        cy + half + depthY
    );
    if (darkMode) {
        sideGrad.addColorStop(0, 'rgba(224, 247, 255, 0.18)');
        sideGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
        sideGrad.addColorStop(0.82, 'rgba(7, 42, 68, 0.28)');
        sideGrad.addColorStop(1, 'rgba(186, 230, 253, 0.2)');
    } else {
        sideGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
        sideGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.28)');
        sideGrad.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
    }
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    traceRoundedQuad(ctx, topFace, 0.28);
    const faceGrad = ctx.createLinearGradient(cx - half, cy - half, cx + half, cy + half);
    faceGrad.addColorStop(0, darkMode ? 'rgba(240, 249, 255, 0.2)' : 'rgba(255, 255, 255, 0.55)');
    faceGrad.addColorStop(0.5, darkMode ? 'rgba(56, 189, 248, 0.05)' : 'rgba(224, 242, 254, 0.2)');
    faceGrad.addColorStop(1, darkMode ? 'rgba(125, 211, 252, 0.14)' : 'rgba(186, 230, 253, 0.36)');
    ctx.fillStyle = faceGrad;
    ctx.fill();

    const coreGrad = ctx.createRadialGradient(
        cx - half * 0.05,
        cy + half * 0.04,
        size * 0.01,
        cx,
        cy,
        half * 0.72
    );
    coreGrad.addColorStop(0, darkMode ? 'rgba(240, 249, 255, 0.26)' : 'rgba(255, 255, 255, 0.72)');
    coreGrad.addColorStop(0.52, darkMode ? 'rgba(186, 230, 253, 0.1)' : 'rgba(224, 242, 254, 0.32)');
    coreGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, half * 0.65, half * 0.48, 0.3, 0, Math.PI * 2);
    ctx.fill();

    for (let b = 0; b < 7; b += 1) {
        const bx = cx + (rng() - 0.5) * half * 0.7;
        const by = cy + (rng() - 0.5) * half * 0.6;
        const br = 0.7 + rng() * 1.2;
        ctx.fillStyle = darkMode ? 'rgba(240, 249, 255, 0.32)' : 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = darkMode ? 'rgba(224, 247, 255, 0.22)' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.4;
    traceRoundedQuad(ctx, topFace, 0.28);
    ctx.stroke();

    ctx.restore();

    traceRoundedQuad(ctx, fullBlock, 0.26);
    const outerRim = ctx.createLinearGradient(
        cx - half,
        cy - half,
        cx + half + depthX,
        cy + half + depthY
    );
    outerRim.addColorStop(0, darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.88)');
    outerRim.addColorStop(0.45, 'rgba(125, 211, 252, 0.08)');
    outerRim.addColorStop(1, darkMode ? 'rgba(125, 211, 252, 0.3)' : 'rgba(14, 165, 233, 0.26)');
    ctx.strokeStyle = outerRim;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.restore();
    return canvas;
}

function buildFullBleedColdGlassLayer(width, height, dpr, darkMode, beadVariants) {
    if (typeof document === 'undefined') return null;

    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(width * dpr));
    off.height = Math.max(1, Math.floor(height * dpr));
    const ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);

    const rng = createSeededRng(20261216);
    const overscan = 32;

    const zoneWeight = (x, y) => {
        const nx = Math.max(0, Math.min(1, x / Math.max(1, width)));
        const ny = Math.max(0, Math.min(1, y / Math.max(1, height)));

        const inLeftHeroText = nx > 0.06 && nx < 0.42 && ny > 0.22 && ny < 0.84;
        const inRightAuthCard = nx > 0.61 && nx < 0.91 && ny > 0.24 && ny < 0.86;

        if (inLeftHeroText || inRightAuthCard) return 0.38;
        return 1;
    };

    // 1. Coalesced refractive water beads bleeding past all 4 browser edges, corners, header & footer
    const drops = [];
    const targetDrops = width < 640 ? 74 : 140;

    for (let attempt = 0; attempt < targetDrops * 5 && drops.length < targetDrops; attempt += 1) {
        const x = -overscan + rng() * (width + overscan * 2);
        const y = -overscan + rng() * (height + overscan * 2);
        const zw = zoneWeight(x, y);

        if (zw < 1 && rng() > 0.42) continue;

        const maxR = zw < 1 ? 3.4 : 8.8;
        const radius = 1.9 + Math.pow(rng(), 1.75) * maxR;

        const overlaps = drops.some(
            (d) => Math.hypot(d.x - x, d.y - y) < (d.radius + radius) * 1.32
        );
        if (overlaps) continue;

        const hasWake = zw === 1 && radius > 6.2 && rng() > 0.35;

        drops.push({
            x,
            y,
            radius,
            variantIdx: Math.floor(rng() * beadVariants.length),
            wakeLength: hasWake ? 18 + rng() * 42 : 0,
            opacity: (0.55 + rng() * 0.36) * (zw < 1 ? 0.52 : 1)
        });
    }

    const isInWipedWake = (x, y) =>
        drops.some((d) => {
            if (!d.wakeLength) return false;
            return (
                Math.abs(x - d.x) < d.radius * 0.85 &&
                d.y - y > 0 &&
                d.y - y < d.wakeLength
            );
        });

    // 2. Full-bleed fine cold-vapor mist micro-dew across 100% of viewport + overscan
    const mistCount = width < 640 ? 400 : 820;
    for (let i = 0; i < mistCount; i += 1) {
        const x = -overscan + rng() * (width + overscan * 2);
        const y = -overscan + rng() * (height + overscan * 2);
        if (isInWipedWake(x, y)) continue;

        const zw = zoneWeight(x, y);
        const r = 0.6 + Math.pow(rng(), 2.0) * (zw < 1 ? 1.3 : 2.5);
        const alpha = ((darkMode ? 0.2 : 0.32) + rng() * 0.26) * (zw < 1 ? 0.55 : 1);

        ctx.fillStyle = darkMode
            ? `rgba(1, 10, 22, ${(alpha * 0.72).toFixed(3)})`
            : `rgba(12, 74, 110, ${(alpha * 0.32).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y + r * 0.36, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = darkMode
            ? `rgba(210, 242, 255, ${alpha.toFixed(3)})`
            : `rgba(255, 255, 255, ${Math.min(0.94, alpha * 1.38).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x - r * 0.22, y - r * 0.22, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. Static clinging oxygen micro-bubbles across the glass (including footer bottle floor)
    const clingingCount = width < 640 ? 42 : 80;
    for (let i = 0; i < clingingCount; i += 1) {
        const x = -12 + rng() * (width + 24);
        const y = -12 + rng() * (height + 24);
        const r = 1.0 + Math.pow(rng(), 1.85) * 2.4;
        const alpha =
            (darkMode ? 0.26 + rng() * 0.24 : 0.36 + rng() * 0.28) *
            (zoneWeight(x, y) < 1 ? 0.6 : 1);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = darkMode ? 'rgba(186, 230, 253, 0.85)' : 'rgba(14, 116, 144, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x - r * 0.34, y - r * 0.34, Math.max(0.55, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 4. Stamp refractive condensation droplets & subtle wet coalescence trails
    drops.forEach((d) => {
        if (d.wakeLength > 0) {
            const wakeGrad = ctx.createLinearGradient(d.x, d.y - d.wakeLength, d.x, d.y - d.radius);
            wakeGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
            wakeGrad.addColorStop(
                1,
                darkMode ? 'rgba(125, 211, 252, 0.13)' : 'rgba(255, 255, 255, 0.36)'
            );
            ctx.strokeStyle = wakeGrad;
            ctx.lineWidth = Math.max(1.1, d.radius * 0.38);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(d.x, d.y - d.wakeLength);
            ctx.lineTo(d.x, d.y - d.radius * 0.65);
            ctx.stroke();
        }

        const stamp = beadVariants[d.variantIdx];
        if (stamp) {
            const drawW = d.radius * 3.15;
            const drawH = drawW * (stamp.height / stamp.width);
            ctx.save();
            ctx.globalAlpha = d.opacity;
            ctx.drawImage(stamp, d.x - drawW * 0.5, d.y - drawH * 0.46, drawW, drawH);
            ctx.restore();
        }
    });

    return off;
}

/**
 * Subtle foreground glass-wall layer (z-40, pointer-events-none) so the navbar and footer
 * genuinely sit INSIDE the sweating chilled bottle wall without blocking any UI text or clicks.
 */
function buildForegroundBottleEnclosureLayer(width, height, dpr, darkMode, beadVariants) {
    if (typeof document === 'undefined') return null;

    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(width * dpr));
    off.height = Math.max(1, Math.floor(height * dpr));
    const ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);

    // Subtle submerged bottle-bottom chilled glass caustic refraction cradling the footer
    const baseH = Math.max(54, Math.min(92, height * 0.11));
    const floorGrad = ctx.createLinearGradient(0, height - baseH, 0, height);
    if (darkMode) {
        floorGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        floorGrad.addColorStop(0.68, 'rgba(56, 189, 248, 0.05)');
        floorGrad.addColorStop(1, 'rgba(186, 230, 253, 0.14)');
    } else {
        floorGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        floorGrad.addColorStop(0.68, 'rgba(186, 230, 253, 0.18)');
        floorGrad.addColorStop(1, 'rgba(255, 255, 255, 0.46)');
    }
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, height - baseH, width, baseH);

    // Handful of foreground condensation beads strictly along extreme outer edges & footer floor
    const rng = createSeededRng(88412);
    const fgAnchors = [
        { nx: 0.012, ny: 0.06, r: 5.5 },
        { nx: 0.988, ny: 0.09, r: 6.2 },
        { nx: 0.014, ny: 0.48, r: 5.0 },
        { nx: 0.986, ny: 0.54, r: 5.8 },
        { nx: 0.022, ny: 0.965, r: 6.4 },
        { nx: 0.19, ny: 0.978, r: 4.4 },
        { nx: 0.81, ny: 0.976, r: 4.8 },
        { nx: 0.978, ny: 0.962, r: 6.6 }
    ];

    fgAnchors.forEach((a, idx) => {
        const stamp = beadVariants[idx % beadVariants.length];
        if (!stamp) return;
        const x = a.nx * width + (rng() - 0.5) * 6;
        const y = a.ny * height + (rng() - 0.5) * 6;
        const drawW = a.r * 3.1;
        const drawH = drawW * (stamp.height / stamp.width);
        ctx.save();
        ctx.globalAlpha = darkMode ? 0.68 : 0.76;
        ctx.drawImage(stamp, x - drawW * 0.5, y - drawH * 0.46, drawW, drawH);
        ctx.restore();
    });

    return off;
}

export default function LandingBackground({ tilt = { x: 0, y: 0 } }) {
    const darkMode = useStore((s) => s.darkMode);
    const canvasRef = useRef(null);
    const fgCanvasRef = useRef(null);
    const tiltRef = useRef(tilt);
    const [portalTarget, setPortalTarget] = useState(null);

    useEffect(() => {
        tiltRef.current = tilt;
    }, [tilt]);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            setPortalTarget(document.body);
        }
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const fgCanvas = fgCanvasRef.current;
        const fgCtx = fgCanvas ? fgCanvas.getContext('2d') : null;

        const prefersReducedMotion = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)'
        )?.matches;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        const beadVariants = [
            createGlossyDropletCanvas(88, darkMode, { elongation: 1.04, skew: -0.06, sag: 0.12 }),
            createGlossyDropletCanvas(92, darkMode, { elongation: 1.15, skew: 0.05, sag: 0.18 }),
            createGlossyDropletCanvas(96, darkMode, { elongation: 1.25, skew: -0.03, sag: 0.22 })
        ];

        const iceStamps = [
            create3DIceCubeStamp(160, darkMode, 1, 0.3),
            create3DIceCubeStamp(170, darkMode, 2, 1.2),
            create3DIceCubeStamp(190, darkMode, 3, 4.2),
            create3DIceCubeStamp(155, darkMode, 4, 0.6)
        ];

        let staticGlassLayer = null;
        const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

        const handlePointerMove = (e) => {
            if (!width || !height) return;
            pointer.targetX = (e.clientX / width - 0.5) * 2;
            pointer.targetY = (e.clientY / height - 0.5) * 2;
        };

        const syncSize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            staticGlassLayer = buildFullBleedColdGlassLayer(
                width,
                height,
                dpr,
                darkMode,
                beadVariants
            );

            if (fgCanvas && fgCtx) {
                fgCanvas.width = Math.max(1, Math.floor(width * dpr));
                fgCanvas.height = Math.max(1, Math.floor(height * dpr));
                fgCanvas.style.width = `${width}px`;
                fgCanvas.style.height = `${height}px`;

                const fgSource = buildForegroundBottleEnclosureLayer(
                    width,
                    height,
                    dpr,
                    darkMode,
                    beadVariants
                );
                fgCtx.setTransform(1, 0, 0, 1, 0, 0);
                fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
                if (fgSource) {
                    fgCtx.drawImage(fgSource, 0, 0);
                }
            }
        };

        syncSize();

        // Full-bleed 3D ice cubes — including cubes settled around the footer & top corners
        const iceBlocks = [
            { stampIdx: 0, nx: 0.015, ny: 0.025, drawSize: 140, angle: -0.22, speed: 0.48, phase: 0.2, depth: 0.85, alpha: 0.72 },
            { stampIdx: 3, nx: 0.48, ny: 0.015, drawSize: 126, angle: 0.18, speed: 0.44, phase: 1.5, depth: 0.75, alpha: 0.66 },
            { stampIdx: 0, nx: 0.985, ny: 0.035, drawSize: 148, angle: 0.31, speed: 0.46, phase: 2.8, depth: 0.9, alpha: 0.74 },
            { stampIdx: 1, nx: 0.01, ny: 0.52, drawSize: 128, angle: 0.26, speed: 0.42, phase: 3.6, depth: 0.7, alpha: 0.62 },
            { stampIdx: 3, nx: 0.99, ny: 0.56, drawSize: 134, angle: -0.28, speed: 0.45, phase: 4.4, depth: 0.75, alpha: 0.64 },
            { stampIdx: 1, nx: 0.02, ny: 0.975, drawSize: 144, angle: 0.15, speed: 0.4, phase: 5.1, depth: 0.8, alpha: 0.7 },
            { stampIdx: 0, nx: 0.34, ny: 0.985, drawSize: 122, angle: -0.19, speed: 0.43, phase: 2.1, depth: 0.7, alpha: 0.6 },
            { stampIdx: 3, nx: 0.66, ny: 0.985, drawSize: 120, angle: 0.24, speed: 0.41, phase: 3.4, depth: 0.7, alpha: 0.6 },
            { stampIdx: 3, nx: 0.98, ny: 0.97, drawSize: 150, angle: -0.34, speed: 0.39, phase: 0.9, depth: 0.85, alpha: 0.72 },
            { stampIdx: 2, nx: 0.28, ny: 0.32, drawSize: 175, angle: 0.38, speed: 0.32, phase: 1.1, depth: 0.28, alpha: 0.34 },
            { stampIdx: 2, nx: 0.54, ny: 0.68, drawSize: 185, angle: -0.42, speed: 0.29, phase: 3.9, depth: 0.25, alpha: 0.32 }
        ];

        // Rising oxygen micro-bubbles nucleating at the very bottom bottle floor (below the footer)
        const rng = createSeededRng(77123);
        const bubbles = Array.from({ length: 38 }, () => ({
            nx: rng(),
            y: -18 + rng() * (height + 36),
            r: 1.0 + Math.pow(rng(), 1.7) * 2.7,
            speed: 14 + rng() * 22,
            wobbleAmp: 3 + rng() * 8,
            wobbleFreq: 0.7 + rng() * 1.3,
            phase: rng() * Math.PI * 2
        }));

        const spawnRivulet = (slotIdx, seedVal) => {
            const zones = [0.022, 0.14, 0.49, 0.88, 0.978];
            const baseNx = zones[slotIdx % zones.length];
            const jitter = (((Math.sin(seedVal * 19.13) * 43758.54) % 1) + 1) % 1;
            const startX = (baseNx + (jitter - 0.5) * 0.035) * width;
            const startY = -18 + jitter * height * 0.26;
            return {
                x: startX,
                y: startY,
                radius: 4.8 + jitter * 2.8,
                age: 0,
                slipPhase: seedVal * 2.1,
                maxY: height + 30,
                trail: [{ x: startX, y: startY, alpha: 1 }]
            };
        };

        const rivulets = [
            spawnRivulet(0, 1.3),
            spawnRivulet(2, 2.9),
            spawnRivulet(3, 4.7),
            spawnRivulet(4, 6.1)
        ];

        let frameId = null;
        let lastTime = performance.now();

        const renderFrame = (now) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;
            const t = now * 0.001;

            pointer.x += (pointer.targetX + (tiltRef.current?.y || 0) * 0.05 - pointer.x) * 0.055;
            pointer.y += (pointer.targetY + (tiltRef.current?.x || 0) * 0.05 - pointer.y) * 0.055;

            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            // 1. Multi-depth 3D submerged ice cubes
            iceBlocks.forEach((ice, idx) => {
                if (width < 768 && idx % 2 === 1 && idx < 9) return;
                const stamp = iceStamps[ice.stampIdx];
                if (!stamp) return;

                const bobY = Math.sin(t * ice.speed + ice.phase) * 6.5;
                const swayX = Math.cos(t * ice.speed * 0.72 + ice.phase) * 4.5;
                const rot = ice.angle + Math.sin(t * ice.speed * 0.5 + ice.phase) * 0.05;

                const cx = ice.nx * width + swayX + pointer.x * -12 * ice.depth;
                const cy = ice.ny * height + bobY + pointer.y * -10 * ice.depth;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(rot);
                ctx.globalAlpha = ice.alpha * (darkMode ? 1 : 1.08);
                ctx.drawImage(
                    stamp,
                    -ice.drawSize * 0.5,
                    -ice.drawSize * 0.5,
                    ice.drawSize,
                    ice.drawSize
                );
                ctx.restore();
            });

            // 2. Full-bleed rising purified oxygen micro-bubbles (nucleating below footer & rising past top)
            bubbles.forEach((b) => {
                if (!prefersReducedMotion) {
                    b.y -= b.speed * dt;
                    if (b.y < -18) {
                        b.y = height + 18;
                    }
                }

                const bx =
                    b.nx * width +
                    Math.sin(t * b.wobbleFreq + b.phase) * b.wobbleAmp +
                    pointer.x * -6;
                const by = b.y;

                ctx.save();
                ctx.globalAlpha = darkMode ? 0.52 : 0.68;
                ctx.strokeStyle = darkMode
                    ? 'rgba(186, 230, 253, 0.8)'
                    : 'rgba(14, 116, 144, 0.46)';
                ctx.lineWidth = Math.max(0.75, b.r * 0.24);
                ctx.beginPath();
                ctx.ellipse(bx, by, b.r * 1.04, b.r * 0.94, 0, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(
                    bx - b.r * 0.35,
                    by - b.r * 0.35,
                    Math.max(0.6, b.r * 0.27),
                    0,
                    Math.PI * 2
                );
                ctx.fill();
                ctx.restore();
            });

            // 3. Full-bleed static condensation & cold mist across 100% of screen
            if (staticGlassLayer) {
                ctx.drawImage(staticGlassLayer, 0, 0, width, height);
            }

            // 4. Live stick-slip rivulets running continuously past the footer and bottom edge
            const runnerStamp = beadVariants[2];
            if (!prefersReducedMotion && runnerStamp) {
                rivulets.forEach((rv, idx) => {
                    rv.age += dt;
                    const slip = Math.max(0, Math.sin(t * 1.05 + rv.slipPhase) - 0.36);
                    const vy = (3.4 + Math.pow(slip, 1.85) * 52) * dt;
                    rv.y += vy;
                    rv.x += Math.sin(rv.y * 0.04 + rv.slipPhase) * (vy * 0.09);

                    const lastPt = rv.trail[rv.trail.length - 1];
                    if (!lastPt || Math.hypot(rv.x - lastPt.x, rv.y - lastPt.y) > 3.2) {
                        rv.trail.push({ x: rv.x, y: rv.y, alpha: 1 });
                        if (rv.trail.length > 28) rv.trail.shift();
                    }

                    for (let i = 0; i < rv.trail.length; i += 1) {
                        rv.trail[i].alpha = Math.max(0, rv.trail[i].alpha - dt * 0.22);
                    }

                    if (rv.trail.length > 1) {
                        for (let i = 1; i < rv.trail.length; i += 1) {
                            const p0 = rv.trail[i - 1];
                            const p1 = rv.trail[i];
                            const segAlpha = p1.alpha * (darkMode ? 0.16 : 0.34);
                            if (segAlpha <= 0.01) continue;
                            ctx.strokeStyle = darkMode
                                ? `rgba(186, 230, 253, ${segAlpha.toFixed(3)})`
                                : `rgba(255, 255, 255, ${segAlpha.toFixed(3)})`;
                            ctx.lineWidth = Math.max(1, rv.radius * 0.34 * (i / rv.trail.length));
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(p0.x, p0.y);
                            ctx.lineTo(p1.x, p1.y);
                            ctx.stroke();
                        }
                    }

                    const fadeIn = Math.min(1, rv.age / 0.8);
                    const drawW = rv.radius * 3.1;
                    const drawH = drawW * (runnerStamp.height / runnerStamp.width);
                    ctx.save();
                    ctx.globalAlpha = 0.88 * fadeIn;
                    ctx.drawImage(
                        runnerStamp,
                        rv.x - drawW * 0.5,
                        rv.y - drawH * 0.46,
                        drawW,
                        drawH
                    );
                    ctx.restore();

                    if (rv.y >= rv.maxY) {
                        Object.assign(rv, spawnRivulet(idx, t + idx * 2.71));
                    }
                });
            }

            ctx.restore();

            if (!prefersReducedMotion) {
                frameId = requestAnimationFrame(renderFrame);
            }
        };

        frameId = requestAnimationFrame(renderFrame);

        window.addEventListener('resize', syncSize);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });

        return () => {
            if (frameId) cancelAnimationFrame(frameId);
            window.removeEventListener('resize', syncSize);
            window.removeEventListener('pointermove', handlePointerMove);
        };
    }, [darkMode, portalTarget]);

    const sceneNodes = (
        <>
            {/* Background Submerged Bottle Volume — Portaled directly to document.body (0,0 -> 100vw, 100dvh) */}
            <div
                aria-hidden="true"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100dvh',
                    margin: 0,
                    padding: 0,
                    border: 'none',
                    borderRadius: 0
                }}
                className="pointer-events-none overflow-hidden z-0 select-none"
            >
                <div
                    className="absolute inset-0 transition-colors duration-500"
                    style={{
                        background: darkMode
                            ? 'linear-gradient(180deg, #051827 0%, #041320 56%, #05192a 100%)'
                            : 'linear-gradient(180deg, #e3f5fe 0%, #cbeefe 56%, #bce7fd 100%)'
                    }}
                />

                <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />

                {/* Center-Channel Frosted Station Telemetry Pills */}
                <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/55 dark:bg-sky-950/35 backdrop-blur-md border border-white/80 dark:border-sky-300/20 shadow-[0_12px_30px_rgba(6,182,212,0.14)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] absolute top-[22%] left-[41%] animate-float-medium opacity-80">
                    <div className="w-6 h-6 rounded-lg bg-cyan-500/15 dark:bg-cyan-400/15 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
                        <AnimatedLandingIcon
                            name="droplet"
                            size={16}
                            strokeColor={darkMode ? '#7dd3fc' : '#0891b2'}
                            loop
                        />
                    </div>
                    <div className="leading-tight">
                        <span className="block text-[9px] font-black uppercase tracking-wider text-cyan-700 dark:text-sky-300">
                            21-Stage RO Filtration
                        </span>
                        <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300/80">
                            Chilled 99.9% Purified Water
                        </span>
                    </div>
                </div>

                <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/55 dark:bg-sky-950/35 backdrop-blur-md border border-white/80 dark:border-[#8DB600]/25 shadow-[0_12px_30px_rgba(141,182,0,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] absolute bottom-[18%] left-[41%] animate-float-slow opacity-80">
                    <div className="w-6 h-6 rounded-lg bg-[#8DB600]/15 flex items-center justify-center text-[#5f7d00] dark:text-[#a3d100]">
                        <AnimatedLandingIcon
                            name="activity"
                            size={16}
                            strokeColor={darkMode ? '#a3d100' : '#5f7d00'}
                            loop
                        />
                    </div>
                    <div className="leading-tight">
                        <span className="block text-[9px] font-black uppercase tracking-wider text-[#5f7d00] dark:text-[#a3d100]">
                            Station Live Sync
                        </span>
                        <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300/80">
                            POS • Refills • Delivery
                        </span>
                    </div>
                </div>
            </div>

            {/* Foreground Bottle-Glass Enclosure Over Footer & Outer Edges (100% click-through) */}
            <canvas
                ref={fgCanvasRef}
                aria-hidden="true"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100dvh',
                    margin: 0,
                    padding: 0,
                    border: 'none'
                }}
                className="pointer-events-none z-40 select-none block"
            />
        </>
    );

    if (portalTarget) {
        return createPortal(sceneNodes, portalTarget);
    }

    return sceneNodes;
}