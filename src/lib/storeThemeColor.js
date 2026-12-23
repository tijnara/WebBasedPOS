// src/lib/storeThemeColor.js
import { APPLE_GREEN_HEX, APPLE_GREEN_RGB } from '../constants/appShellConfig';

export function normalizeHexColor(raw, fallback = APPLE_GREEN_HEX) {
    const val = String(raw || '').trim();
    return /^#[0-9A-Fa-f]{6}$/.test(val) ? val.toUpperCase() : fallback;
}

export function hexToRgb(hex) {
    const clean = normalizeHexColor(hex);
    return {
        r: parseInt(clean.slice(1, 3), 16),
        g: parseInt(clean.slice(3, 5), 16),
        b: parseInt(clean.slice(5, 7), 16),
    };
}

export function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((x) => x.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

export function rgbToHsl({ r, g, b }) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));
        if (max === rn) h = ((gn - bn) / delta) % 6;
        else if (max === gn) h = (bn - rn) / delta + 2;
        else h = (rn - gn) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }
    return { h, s, l };
}

export function hslToRgb({ h, s, l }) {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(1, s));
    const light = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hue < 60) { r1 = c; g1 = x; }
    else if (hue < 120) { r1 = x; g1 = c; }
    else if (hue < 180) { g1 = c; b1 = x; }
    else if (hue < 240) { g1 = x; b1 = c; }
    else if (hue < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

export function getRelativeLuminance({ r, g, b }) {
    const toLin = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function adaptOwnerColor(rawHex, { isDark = false } = {}) {
    const cleanHex = normalizeHexColor(rawHex, APPLE_GREEN_HEX);
    const rgb = hexToRgb(cleanHex);
    const hsl = rgbToHsl(rgb);
    const lum = getRelativeLuminance(rgb);

    const maxL = isDark ? 0.56 : 0.42;
    const minL = isDark ? 0.44 : 0.26;
    const maxS = isDark ? 0.78 : 0.72;

    let adjL = hsl.l;
    const adjS = Math.min(hsl.s, maxS);

    if (lum > 0.42 || hsl.l > maxL) {
        adjL = Math.min(hsl.l, maxL);
    } else if (hsl.l < minL) {
        adjL = minL;
    }

    const accentRgb = hslToRgb({ h: hsl.h, s: adjS, l: adjL });
    const accentHex = rgbToHex(accentRgb);

    const textRgb = hslToRgb({
        h: hsl.h,
        s: Math.min(adjS, 0.75),
        l: isDark ? Math.max(adjL, 0.66) : Math.min(adjL, 0.32),
    });

    const r = Math.round(accentRgb.r);
    const g = Math.round(accentRgb.g);
    const b = Math.round(accentRgb.b);

    return {
        accentHex,
        textHex: rgbToHex(textRgb),
        rgbTuple: `${r}, ${g}, ${b}` || APPLE_GREEN_RGB,
    };
}