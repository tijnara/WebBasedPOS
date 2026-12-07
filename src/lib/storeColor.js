const APPLE_GREEN_HEX = '#6abf45';
const APPLE_GREEN_RGB = '106, 191, 69';

export function normalizeHexColor(raw, fallback = APPLE_GREEN_HEX) {
    const clean = String(raw || '').trim();
    return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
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
        if (max === rn) {
            h = ((gn - bn) / delta) % 6;
        } else if (max === gn) {
            h = (bn - rn) / delta + 2;
        } else {
            h = (rn - gn) / delta + 4;
        }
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

    let r1 = 0;
    let g1 = 0;
    let b1 = 0;

    if (hue < 60) {
        r1 = c; g1 = x; b1 = 0;
    } else if (hue < 120) {
        r1 = x; g1 = c; b1 = 0;
    } else if (hue < 180) {
        r1 = 0; g1 = c; b1 = x;
    } else if (hue < 240) {
        r1 = 0; g1 = x; b1 = c;
    } else if (hue < 300) {
        r1 = x; g1 = 0; b1 = c;
    } else {
        r1 = c; g1 = 0; b1 = x;
    }

    return {
        r: (r1 + m) * 255,
        g: (g1 + m) * 255,
        b: (b1 + m) * 255,
    };
}

// Relative luminance (0 = black, 1 = white)
export function getRelativeLuminance({ r, g, b }) {
    const toLinear = (v) => {
        const srgb = v / 255;
        return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Tames overly bright / neon owner colors so fills, pills, and text stay balanced
 * across both light and dark modes while preserving the owner's chosen hue.
 */
export function adaptOwnerColor(rawHex, { isDark = false } = {}) {
    const cleanHex = normalizeHexColor(rawHex, APPLE_GREEN_HEX);
    const baseRgb = hexToRgb(cleanHex);
    const hsl = rgbToHsl(baseRgb);
    const luminance = getRelativeLuminance(baseRgb);

    // Light mode: tame bright/high-luminance colors so pills & accents aren't glaring
    // Dark mode: allow slightly brighter tones while preventing harsh neon blowout
    const maxLightness = isDark ? 0.56 : 0.42;
    const minLightness = isDark ? 0.44 : 0.26;
    const maxSaturation = isDark ? 0.78 : 0.72;

    let adjustedL = hsl.l;
    let adjustedS = hsl.s;

    if (luminance > 0.42 || hsl.l > maxLightness) {
        adjustedL = Math.min(hsl.l, maxLightness);
    } else if (hsl.l < minLightness) {
        adjustedL = minLightness;
    }

    if (adjustedS > maxSaturation) {
        adjustedS = maxSaturation;
    }

    const accentRgb = hslToRgb({ h: hsl.h, s: adjustedS, l: adjustedL });
    const accentHex = rgbToHex(accentRgb);

    // Text-safe tone for labels/badges
    const textRgb = hslToRgb({
        h: hsl.h,
        s: Math.min(adjustedS, 0.75),
        l: isDark ? Math.max(adjustedL, 0.66) : Math.min(adjustedL, 0.32),
    });
    const textHex = rgbToHex(textRgb);

    const r = Math.round(accentRgb.r);
    const g = Math.round(accentRgb.g);
    const b = Math.round(accentRgb.b);

    return {
        rawHex: cleanHex,
        accentHex,
        textHex,
        rgbTuple: `${r}, ${g}, ${b}` || APPLE_GREEN_RGB,
    };
}