// src/components/pos/scan-sales-list/scanSalesListUtils.js
import { format } from 'date-fns';

export const DEMO_STORE_ID = 900001;

export const getManilaTodayStr = () => {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());
    } catch {
        return format(new Date(), 'yyyy-MM-dd');
    }
};

export const getManilaTimeStr = (date = new Date()) => {
    try {
        return new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).format(date);
    } catch {
        return format(date, 'HH:mm:ss');
    }
};

export const extractReadableErrorMessage = (rawErr) => {
    const text =
        typeof rawErr === 'string'
            ? rawErr
            : rawErr?.error?.message || rawErr?.message || 'Failed to extract sales';

    const trimmed = String(text).trim();
    const jsonStart = trimmed.indexOf('{');
    if (jsonStart !== -1) {
        try {
            const parsed = JSON.parse(trimmed.slice(jsonStart));
            const nested = parsed?.error?.message || parsed?.message;
            if (nested) return String(nested);
        } catch {
            // Keep original text if not valid JSON
        }
    }
    return trimmed || 'Failed to extract sales';
};

export const compressImage = (file, maxDimension = 1200, quality = 0.8) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    } else {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);

                const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedBase64);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
};

export const dataUrlToBlob = (dataUrl) => {
    const [header, base64] = dataUrl.split(',');
    const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
    const binary = atob(base64);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        array[i] = binary.charCodeAt(i);
    }
    return new Blob([array], { type: mime });
};

export const normalize = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const getLevenshteinDistance = (a, b) => {
    const matrix = [];
    for (let i = 0; i <= b.length; i += 1) matrix[i] = [i];
    for (let j = 0; j <= a.length; j += 1) matrix[0][j] = j;

    for (let i = 1; i <= b.length; i += 1) {
        for (let j = 1; j <= a.length; j += 1) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    return matrix[b.length][a.length];
};

export const matchCustomerAccount = (rawName, customerList = []) => {
    if (!rawName || !customerList.length) return null;
    const cleanRaw = normalize(rawName);
    if (cleanRaw.length < 2 || cleanRaw === 'walkin' || cleanRaw.includes('walkin')) return null;

    const exact = customerList.find((c) => normalize(c.name) === cleanRaw);
    if (exact) return exact;

    const substring = customerList.find((c) => {
        const normC = normalize(c.name);
        return (
            (normC.includes(cleanRaw) || cleanRaw.includes(normC)) &&
            Math.min(normC.length, cleanRaw.length) >= 3
        );
    });
    if (substring) return substring;

    let best = null;
    let minDistance = 999;
    for (const c of customerList) {
        const normC = normalize(c.name);
        const dist = getLevenshteinDistance(cleanRaw, normC);
        const maxDist = cleanRaw.length <= 4 ? 1 : 2;
        if (dist <= maxDist && dist < minDistance) {
            minDistance = dist;
            best = c;
        }
    }
    return best;
};
