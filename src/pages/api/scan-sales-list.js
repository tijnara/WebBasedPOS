// src/pages/api/scan-sales-list.js
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

export const config = {
    maxDuration: 60,
    api: {
        bodyParser: {
            sizeLimit: '10mb',
        },
    },
};

const DEMO_STORE_ID = 900001;
const FREE_TIER_DAILY_LIMIT = 1;
const PAID_TIER_DAILY_LIMIT = 100;
const ALLOWED_IMAGE_MIMES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
]);

const GEMINI_SCAN_MODEL = process.env.GEMINI_SCAN_MODEL || 'gemini-3.1-flash-lite';
const FALLBACK_SCAN_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'].filter(
    (m) => m !== GEMINI_SCAN_MODEL
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getServerSupabase() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return null;

    return createClient(url, key, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}

function getPacificDayStartIso(referenceDate = new Date()) {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            timeZoneName: 'longOffset',
        }).formatToParts(referenceDate);

        const get = (type) => parts.find((p) => p.type === type)?.value;
        const match = String(get('timeZoneName') || 'GMT-08:00').match(
            /([+-])(\d{1,2})(?::?(\d{2}))?/
        );
        const offset = match
            ? `${match[1]}${match[2].padStart(2, '0')}:${(match[3] || '00').padStart(2, '0')}`
            : '-08:00';
        return new Date(
            `${get('year')}-${get('month')}-${get('day')}T00:00:00${offset}`
        ).toISOString();
    } catch {
        return new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    }
}

function parseErrorDetails(err) {
    const rawMsg = String(err?.message || err || '').trim();
    let statusCode = Number(err?.status || err?.code || err?.error?.code) || 0;
    let parsedMessage = rawMsg;
    let parsedStatus = String(err?.statusText || err?.error?.status || '');

    const jsonStart = rawMsg.indexOf('{');
    if (jsonStart !== -1) {
        try {
            const parsed = JSON.parse(rawMsg.slice(jsonStart));
            const errObj = parsed?.error || parsed;
            if (errObj?.code) statusCode = Number(errObj.code) || statusCode;
            if (errObj?.status) parsedStatus = String(errObj.status);
            if (errObj?.message) parsedMessage = String(errObj.message);
        } catch {
            // Keep raw message if not JSON
        }
    }

    return {
        rawMsg,
        statusCode,
        parsedStatus,
        parsedMessage: parsedMessage || 'Failed to analyze sales image',
    };
}

function isTransientOverloadError({ rawMsg, statusCode, parsedStatus }) {
    return (
        statusCode === 503 ||
        statusCode === 500 ||
        parsedStatus === 'UNAVAILABLE' ||
        /503|UNAVAILABLE|high demand|overloaded|try again later|temporarily unavailable/i.test(
            rawMsg
        )
    );
}

function toNumericIdOrNull(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

async function verifyStoreAndDailyQuota(numericStoreId) {
    const supabase = getServerSupabase();
    if (!supabase) return { allowed: true };

    if (numericStoreId !== 1) {
        const { data: storeRow, error: storeErr } = await supabase
            .from('stores')
            .select('id, is_active, subscription_tier, daily_scan_limit')
            .eq('id', numericStoreId)
            .maybeSingle();

        if (!storeErr && (!storeRow || storeRow.is_active === false)) {
            return {
                allowed: false,
                status: 403,
                error: 'Store workspace is inactive or awaiting activation.',
            };
        }

        const tier = String(storeRow?.subscription_tier || 'paid')
            .trim()
            .toLowerCase();
        const dailyLimit =
            Number(storeRow?.daily_scan_limit) > 0
                ? Number(storeRow.daily_scan_limit)
                : tier === 'free'
                    ? FREE_TIER_DAILY_LIMIT
                    : PAID_TIER_DAILY_LIMIT;

        const windowStartIso = getPacificDayStartIso();
        const { count: usedCount, error: usageErr } = await supabase
            .from('gemini_api_usage')
            .select('id', { count: 'exact', head: true })
            .eq('store_id', numericStoreId)
            .eq('status_code', 200)
            .gte('created_at', windowStartIso);

        if (!usageErr && Number(usedCount || 0) >= dailyLimit) {
            return {
                allowed: false,
                status: 429,
                error: `Daily AI sheet scan limit (${dailyLimit}/day) reached for your plan.`,
            };
        }
    }

    return { allowed: true };
}

async function logServerGeminiUsage({
                                        storeId,
                                        staffId = null,
                                        staffName = null,
                                        model = GEMINI_SCAN_MODEL,
                                        statusCode = 200,
                                        totalTokens = 0,
                                        retryAfterSec = null,
                                    } = {}) {
    const numericStoreId = Number(storeId);
    if (
        !Number.isFinite(numericStoreId) ||
        numericStoreId <= 0 ||
        numericStoreId === DEMO_STORE_ID
    ) {
        return;
    }

    try {
        const supabase = getServerSupabase();
        if (!supabase) return;

        await supabase.from('gemini_api_usage').insert({
            store_id: numericStoreId,
            scanned_by_id: toNumericIdOrNull(staffId),
            scanned_by_name: staffName ? String(staffName).slice(0, 120) : null,
            model,
            status_code: statusCode,
            total_tokens: Number(totalTokens) || 0,
            retry_after_sec: retryAfterSec ? Number(retryAfterSec) : null,
        });
    } catch {
        // Non-blocking: scanning continues even if gemini_api_usage table is not created yet
    }
}

function parseOcrOutput(rawText) {
    let clean = (rawText || '').trim();
    clean = clean
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

    try {
        const parsed = JSON.parse(clean);
        const arr = Array.isArray(parsed)
            ? parsed
            : parsed.sales || parsed.items || parsed.rows || parsed.data || [];
        if (arr.length > 0) {
            return arr
                .map((item) => ({
                    name: (item.name || item.customer_name || '').trim(),
                    qty: Math.max(1, parseInt(item.qty || item.quantity || 1, 10)),
                    total: parseFloat(item.total || item.total_amount || 0),
                    pd: item.pd !== false,
                }))
                .filter(
                    (r) =>
                        r.name &&
                        !/^(date|feb|jan|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(
                            r.name
                        )
                );
        }
    } catch {
        // Fall back to line-by-line parsing
    }

    const lines = clean
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
    const results = [];

    for (const line of lines) {
        if (/^[|\s\-:]+$/.test(line)) continue;

        let parts = [];
        if (line.includes('|')) {
            const stripped = line.replace(/^\|/, '').replace(/\|$/, '');
            parts = stripped.split('|').map((p) => p.trim());
        } else if (line.includes('\t')) {
            parts = line.split('\t').map((p) => p.trim());
        } else if (line.includes(',')) {
            parts = line.split(',').map((p) => p.trim());
        }

        if (parts.length >= 3) {
            const rawName = parts[0];

            if (/^(customer|name|item|qty|total|price|status)$/i.test(rawName)) {
                continue;
            }
            if (
                /^(date|feb|jan|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(
                    rawName
                )
            ) {
                continue;
            }

            const qMatch = parts[1].match(/\d+/);
            const tMatch = parts[2].match(/[\d.]+/);

            if (qMatch && tMatch) {
                const qty = parseInt(qMatch[0], 10);
                const total = parseFloat(tMatch[0]);
                const isPaid =
                    parts.length < 4 || !/utang|credit|unpaid/i.test(parts[3]);

                results.push({
                    name: rawName || 'Walk-in',
                    qty: qty || 1,
                    total: total || 0,
                    pd: isPaid,
                });
            }
        }
    }

    if (
        results.length > 1 &&
        results[0].name.toLowerCase() === 'walk-in' &&
        results[1].name.toLowerCase() !== 'walk-in'
    ) {
        results.shift();
    }

    if (results.length > 0) return results;

    throw new Error(
        'Could not detect readable sales rows. Please ensure the paper is well-lit.'
    );
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const {
        imageBase64,
        mimeType = 'image/jpeg',
        products = [],
        storeId,
        store_id,
        staffId = null,
        staffName = null,
        isDemo = false,
    } = req.body || {};

    const numericStoreId = Number(storeId ?? store_id);

    // Hard server-side Demo Mode firewall: zero Gemini calls, zero DB usage logs
    if (
        isDemo === true ||
        numericStoreId === DEMO_STORE_ID ||
        String(staffId || '').includes('demo')
    ) {
        return res.status(403).json({
            error: 'Demo Mode is read-only. AI sheet scanning and transaction logging are disabled.',
        });
    }

    if (!Number.isFinite(numericStoreId) || numericStoreId <= 0) {
        return res.status(400).json({
            error: 'A valid store workspace ID is required to scan delivery sheets.',
        });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({
            error: 'GEMINI_API_KEY environment variable is not configured.',
        });
    }

    if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Missing image data' });
    }

    const normalizedMime = String(mimeType || 'image/jpeg').trim().toLowerCase();
    const safeMimeType = ALLOWED_IMAGE_MIMES.has(normalizedMime)
        ? normalizedMime === 'image/jpg'
            ? 'image/jpeg'
            : normalizedMime
        : 'image/jpeg';

    const quotaCheck = await verifyStoreAndDailyQuota(numericStoreId);
    if (!quotaCheck.allowed) {
        return res
            .status(quotaCheck.status || 429)
            .json({ error: quotaCheck.error, rateLimited: quotaCheck.status === 429 });
    }

    try {
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
You are an expert handwriting transcriber for a Philippine water refilling station delivery notebook.
Look at this notebook page.

COLUMN STRUCTURE:
- Left Column: Ordered list of customer or store names written from top to bottom.
- Middle Column: Quantity of water containers.
- Right Column: Total price in Pesos.
- Far Right Column: Payment indicator ("pd" = paid, "utang"/"credit"/blank unpaid marker = unpaid).

CRITICAL INSTRUCTIONS TO PREVENT ROW SHIFTING:
1. DATE HEADER IS NOT A TRANSACTION:
  - At the top, text like "Feb 13" or "Oct 12" is ONLY the date of the notebook page. Completely ignore it.
  - DO NOT create a transaction row for the date header.

2. DO NOT INVENT A "Walk-in" ROW AT THE TOP:
  - The first numbers on the right (e.g., "2" and "50") belong to the FIRST customer name written on the left.
  - Even if the first numbers sit slightly higher on the paper than the first name, they belong to Row 1's customer.
  - NEVER start the list with an invented "Walk-in" row.

3. SEQUENTIAL 1-TO-1 COLUMN PAIRING:
   Match the N-th customer name on the left strictly with the N-th quantity/total on the right from top to bottom:
  - Row 1 name -> Row 1 quantity, total, payment status (e.g., Store A | 2 | 50 | pd)
  - Row 2 name -> Row 2 quantity, total, payment status (e.g., Eatery B | 11 | 220 | pd)
  - Row 3 name -> Row 3 quantity, total, payment status (e.g., Bakery C | 12 | 240 | utang)
  Continue 1-to-1 down the page without skipping or merging rows, and transcribe ONLY names actually visible in the image.

4. OUTPUT FORMAT:
   Return ONLY lines separated by pipes (|) in this exact format:
   Customer Name | Quantity | Total Amount | Paid Status

   Do NOT include conversational text, notes, or markdown formatting.
`;

        const cleanBase64 = imageBase64.replace(
            /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
            ''
        );
        const contents = [
            {
                role: 'user',
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType: safeMimeType, data: cleanBase64 } },
                ],
            },
        ];

        const candidateModels = [
            { model: GEMINI_SCAN_MODEL, delayBeforeMs: 0 },
            { model: GEMINI_SCAN_MODEL, delayBeforeMs: 900 },
            ...FALLBACK_SCAN_MODELS.map((m, idx) => ({
                model: m,
                delayBeforeMs: 600 + idx * 500,
            })),
        ];

        let response = null;
        let usedModel = GEMINI_SCAN_MODEL;

        for (let i = 0; i < candidateModels.length; i += 1) {
            const attempt = candidateModels[i];
            if (attempt.delayBeforeMs > 0) {
                await sleep(attempt.delayBeforeMs);
            }

            try {
                response = await ai.models.generateContent({
                    model: attempt.model,
                    contents,
                    config: {
                        temperature: 0.1,
                        maxOutputTokens: 2500,
                    },
                });
                usedModel = attempt.model;
                break;
            } catch (geminiErr) {
                const info = parseErrorDetails(geminiErr);

                const isRateLimited =
                    info.statusCode === 429 ||
                    info.parsedStatus === 'RESOURCE_EXHAUSTED' ||
                    /429|RESOURCE_EXHAUSTED|quota|rate limit|too many requests/i.test(
                        info.rawMsg
                    );

                if (isRateLimited) {
                    const isDailyQuota =
                        /PerDay|RequestsPerDay|daily/i.test(info.rawMsg) &&
                        !/PerMinute/i.test(info.rawMsg);
                    const retryMatch =
                        info.rawMsg.match(/retry in\s+(\d+(?:\.\d+)?)\s*s/i) ||
                        info.rawMsg.match(/"retryDelay"\s*:\s*"(\d+)(?:\.\d+)?s"/i);
                    const retryAfterSec = retryMatch
                        ? Math.max(1, Math.ceil(parseFloat(retryMatch[1])))
                        : isDailyQuota
                            ? 3600
                            : 60;

                    await logServerGeminiUsage({
                        storeId: numericStoreId,
                        staffId,
                        staffName,
                        model: isDailyQuota ? `${attempt.model}:rpd` : attempt.model,
                        statusCode: 429,
                        totalTokens: 0,
                        retryAfterSec,
                    });

                    const friendlyError = isDailyQuota
                        ? 'Daily Gemini scan upload limit reached for today. Quota resets at 4:00 PM Manila Time.'
                        : `Scan speed limit reached. Please wait ${retryAfterSec}s before scanning another sheet.`;

                    return res.status(429).json({
                        error: friendlyError,
                        rateLimited: true,
                        quotaType: isDailyQuota ? 'RPD' : 'RPM',
                        retryAfterSec,
                    });
                }

                if (
                    isTransientOverloadError(info) &&
                    i < candidateModels.length - 1
                ) {
                    console.warn(
                        `Transient Gemini overload on ${attempt.model} (attempt ${i + 1}): ${info.parsedMessage}`
                    );
                    continue;
                }

                if (isTransientOverloadError(info)) {
                    return res.status(503).json({
                        error: 'Gemini AI is temporarily experiencing high demand. Please tap Retry Scan in a moment.',
                        serviceBusy: true,
                    });
                }

                return res.status(500).json({ error: info.parsedMessage });
            }
        }

        const usageMeta = response?.usageMetadata || {};
        const promptTokens = Number(usageMeta.promptTokenCount) || 0;
        const outputTokens = Number(usageMeta.candidatesTokenCount) || 0;
        const totalTokens =
            Number(usageMeta.totalTokenCount) || promptTokens + outputTokens;

        await logServerGeminiUsage({
            storeId: numericStoreId,
            staffId,
            staffName,
            model: usedModel,
            statusCode: 200,
            totalTokens,
            retryAfterSec: null,
        });

        const rawText = response?.text || '';
        const rawRows = parseOcrOutput(rawText);
        const safeProducts = Array.isArray(products) ? products : [];

        const safeData = rawRows.map((row) => {
            const rawName = (row.name || '').trim();
            const customerName = rawName || 'Walk-in';
            const qty = Math.max(1, Number(row.qty) || 1);
            const total = Number(row.total) || 0;
            const unitPrice = total > 0 ? total / qty : 0;

            let matchedProduct = null;
            if (unitPrice > 0 && safeProducts.length > 0) {
                matchedProduct = safeProducts.find(
                    (p) => Math.abs(Number(p.price) - unitPrice) < 0.01
                );

                if (!matchedProduct) {
                    const refillProducts = safeProducts.filter((p) =>
                        (p.name || '').toLowerCase().includes('refill')
                    );
                    const candidates =
                        refillProducts.length > 0 ? refillProducts : safeProducts;
                    matchedProduct = candidates.reduce((prev, curr) =>
                        Math.abs(Number(curr.price) - unitPrice) <
                        Math.abs(Number(prev.price) - unitPrice)
                            ? curr
                            : prev
                    );
                }
            }

            if (!matchedProduct && safeProducts.length > 0) {
                matchedProduct =
                    safeProducts.find((p) =>
                        (p.name || '').toLowerCase().includes('refill')
                    ) || safeProducts[0];
            }

            const finalPrice = matchedProduct
                ? Number(matchedProduct.price)
                : unitPrice || 20;
            const finalTotal = total > 0 ? total : qty * finalPrice;

            return {
                customer_name: customerName,
                product_id: matchedProduct?.id || null,
                product_name: matchedProduct?.name || 'Water Refill',
                quantity: qty,
                unit_price: finalPrice,
                total_amount: finalTotal,
                payment_method: row.pd === false ? 'Credit' : 'Cash',
            };
        });

        return res.status(200).json({
            success: true,
            data: safeData,
            usage: {
                model: usedModel,
                promptTokens,
                outputTokens,
                totalTokens,
            },
        });
    } catch (err) {
        const info = parseErrorDetails(err);
        console.error('Scan sales list error:', info.parsedMessage);
        return res.status(500).json({ error: info.parsedMessage });
    }
}