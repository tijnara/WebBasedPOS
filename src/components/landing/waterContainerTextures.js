// src/components/landing/waterContainerTextures.js
import * as THREE from 'three';

export function normalizeStationBrand(stationName = 'SEASIDE') {
    const raw = String(stationName || 'SEASIDE').trim();
    if (/seaside/i.test(raw)) {
        return 'SEASIDE';
    }
    const stripped = raw
        .replace(/purified\s+water\s+refilling\s+station/i, '')
        .replace(/water\s+refilling\s+station/i, '')
        .trim();
    return (stripped || 'SEASIDE').toUpperCase();
}

export function drawFittedText(
    ctx,
    text,
    x,
    y,
    maxWidth,
    baseSize,
    weight = '900',
    family = 'sans-serif'
) {
    let fontSize = baseSize;
    ctx.font = `${weight} ${fontSize}px ${family}`;
    while (fontSize > 12 && ctx.measureText(text).width > maxWidth) {
        fontSize -= 2;
        ctx.font = `${weight} ${fontSize}px ${family}`;
    }
    ctx.fillText(text, x, y, maxWidth);
}

/**
 * Procedural micro-pebbled frosted texture for the 3 raised
 * bumper rings & base heel of the 20L Round Polycarbonate Carboy.
 */
export function createFrostedPolycarbonateTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 6500; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = Math.random() * 1.6 + 0.4;
        const shade = Math.floor(105 + Math.random() * 55);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    tex.needsUpdate = true;
    return tex;
}

/**
 * Transparent-backed "SEASIDE Water Refilling Station" coastal-wave decal
 * printed on the lower-middle clear panel of the Round Carboy.
 */
export function createRoundJugPrintTexture(stationTitle = 'SEASIDE') {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const brand = normalizeStationBrand(stationTitle);

    const drawWaveBand = (yCenter, color) => {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 125, yCenter - 10);
        ctx.bezierCurveTo(cx - 80, yCenter - 34, cx - 38, yCenter + 12, cx, yCenter - 10);
        ctx.bezierCurveTo(cx + 38, yCenter - 34, cx + 80, yCenter + 12, cx + 125, yCenter - 10);
        ctx.lineTo(cx + 125, yCenter + 16);
        ctx.bezierCurveTo(cx + 80, yCenter + 38, cx + 38, yCenter - 6, cx, yCenter + 16);
        ctx.bezierCurveTo(cx - 38, yCenter + 38, cx - 80, yCenter - 6, cx - 125, yCenter + 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };

    drawWaveBand(76, '#38bdf8');
    drawWaveBand(118, '#0284c7');
    drawWaveBand(160, '#8DB600');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    drawFittedText(ctx, brand, cx, 250, canvas.width - 72, 74, '900');

    ctx.fillStyle = '#0369a1';
    drawFittedText(ctx, 'WATER REFILLING STATION', cx, 294, canvas.width - 64, 28, '900');

    ctx.fillStyle = '#4d7c0f';
    drawFittedText(ctx, 'PURIFIED DRINKING WATER • 20L', cx, 328, canvas.width - 80, 18, '800');

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

/**
 * Waterproof "PROPERTY OF SEASIDE WATER REFILLING STATION"
 * sticker placed on the narrow front chest of the 20L Slim Container.
 */
export function createSlimJugPropertyStickerTexture({
                                                        stationTitle = 'SEASIDE',
                                                        tdsLabel = 'TDS: 002 PPM • 21-STAGE'
                                                    }) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    const brand = normalizeStationBrand(stationTitle);
    let isDisposed = false;

    const drawRoundedRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    };

    const renderSticker = (logoImg = null) => {
        if (isDisposed) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        ctx.save();
        drawRoundedRect(10, 10, w - 20, h - 20, 26);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#e2e8f0';
        ctx.stroke();
        ctx.clip();

        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, 0, w, 86);
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        drawFittedText(ctx, 'PROPERTY OF', w / 2, 62, w - 48, 38, '900');

        const logoY = 172;
        ctx.save();
        ctx.beginPath();
        ctx.arc(w / 2, logoY, 56, 0, Math.PI * 2);
        ctx.fillStyle = '#f7fee7';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#8DB600';
        ctx.stroke();

        if (logoImg) {
            ctx.beginPath();
            ctx.arc(w / 2, logoY, 50, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(logoImg, w / 2 - 44, logoY - 44, 88, 88);
        } else {
            ctx.fillStyle = '#0284c7';
            ctx.beginPath();
            ctx.arc(w / 2, logoY + 8, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#8DB600';
            ctx.beginPath();
            ctx.arc(w / 2, logoY - 10, 15, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#0369a1';
        ctx.textAlign = 'center';
        drawFittedText(ctx, brand, w / 2, 304, w - 56, 76, '900');

        ctx.fillStyle = '#659000';
        ctx.fillRect(26, 326, w - 52, 48);
        ctx.fillStyle = '#ffffff';
        drawFittedText(ctx, 'WATER REFILLING STATION', w / 2, 358, w - 76, 25, '900');

        ctx.fillStyle = '#0f172a';
        drawFittedText(ctx, 'Purified Drinking Water', w / 2, 412, w - 64, 22, '800');

        ctx.fillStyle = '#475569';
        drawFittedText(ctx, 'Laois, Labrador, Pangasinan', w / 2, 444, w - 64, 19, '700');

        ctx.fillStyle = '#0284c7';
        drawFittedText(ctx, tdsLabel, w / 2, 478, w - 64, 18, '800', 'monospace');

        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, h - 84, w, 84);
        ctx.fillStyle = '#b91c1c';
        drawFittedText(ctx, 'DO NOT REMOVE THIS STICKER', w / 2, h - 34, w - 48, 23, '900');

        ctx.restore();
    };

    renderSticker(null);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    const origDispose = texture.dispose.bind(texture);
    texture.dispose = () => {
        isDisposed = true;
        origDispose();
    };

    if (typeof window !== 'undefined') {
        const img = new window.Image();
        img.decoding = 'async';
        img.src = '/seaside.png';
        img.onload = () => {
            if (isDisposed) return;
            renderSticker(img);
            texture.needsUpdate = true;
        };
    }

    return texture;
}

export function createRoundedBoxShape(width, depth, radius) {
    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -depth / 2;
    const r = Math.min(radius, width / 2, depth / 2);

    shape.moveTo(x + r, y);
    shape.lineTo(x + width - r, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + r);
    shape.lineTo(x + width, y + depth - r);
    shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
    shape.lineTo(x + r, y + depth);
    shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
}

export function createSlimBaseWithAlcoveShape(width, depth, radius, cutW, cutD) {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const hd = depth / 2;
    const r = Math.min(radius, hw, hd);
    const cr = 0.08;

    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - cutW - cr, -hd);
    shape.quadraticCurveTo(hw - cutW, -hd, hw - cutW, -hd + cr);
    shape.lineTo(hw - cutW, -hd + cutD - cr);
    shape.quadraticCurveTo(hw - cutW, -hd + cutD, hw - cutW + cr, -hd + cutD);
    shape.lineTo(hw - cr, -hd + cutD);
    shape.quadraticCurveTo(hw, -hd + cutD, hw, -hd + cutD + cr);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    return shape;
}