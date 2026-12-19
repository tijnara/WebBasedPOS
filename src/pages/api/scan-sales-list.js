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

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const GEMINI_SCAN_MODEL = process.env.GEMINI_SCAN_MODEL || 'gemini-3.1-flash-lite';
const FALLBACK_SCAN_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'].filter(
    (m) => m !== GEMINI_SCAN_MODEL
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isDemoRequest(req) {
    const body = req?.body || {};
    const headerDemo = String(req?.headers?.['x-demo-mode'] || '').toLowerCase() === 'true';
    return Boolean(body.isDemo || body.demoMode || headerDemo);
}

function getServerSupabase() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return null;

    return createClient(url, key, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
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
        /503|UNAVAILABLE|high demand|overloaded|try again later|temporarily unavailable/i.test(rawMsg)
    );
}

async function logServerGeminiUsage({
                                        storeId = 1,
                                        staffId = null,
                                        staffName = null,
                                        model = GEMINI_SCAN_MODEL,
                                        statusCode = 200,
                                        totalTokens = 0,
                                        retryAfterSec = null,
                                    } = {}) {
    try {
        const supabase = getServerSupabase();
        if (!supabase) return;

        await supabase.from('gemini_api_usage').insert({
            store_id: Number(storeId) || 1,
            scanned_by_id: staffId ? Number(staffId) : null,
            scanned_by_name: staffName || null,
            model,
            status_code: statusCode,
            total_tokens: Number(totalTokens) || 0,
            retry_after_sec: retryAfterSec ? Number(retryAfterSec) : null,
        });
    } catch {
        // Non-blocking
    }
}

function parseOcrOutput(rawText) {
    let clean = (rawText || '').trim();
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();

    try {
        const parsed = JSON.parse(clean);
        const arr = Array.isArray(parsed)
            ? parsed
            : (parsed.sales || parsed.items || parsed.rows || parsed.data || []);
        if (arr.length > 0) {
            return arr
                .map((item) => ({
                    name: (item.name || item.customer_name || '').trim(),
                    qty: Math.max(1, parseInt(item.qty || item.quantity || 1, 10)),
                    total: parseFloat(item.total || item.total_amount || 0),
                    pd: item.pd !== false,
                }))
                .filter(
                    (r) => r.name && !/^(date|feb|jan|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(r.name)
                );
        }
    } catch {
        // Fall back to line-by-line parsing
    }

    const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
    const results = [];

    for (const line of lines) {
        if (/^[\|\s\-:]+$/.test(line)) continue;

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
            if (/^(customer|name|item|qty|total|price|status)$/i.test(rawName)) continue;
            if (/^(date|feb|jan|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(rawName)) continue;

            const qMatch = parts[1].match(/\d+/);
            const tMatch = parts[2].match(/[\d\.]+/);

            if (qMatch && tMatch) {
                const qty = parseInt(qMatch[0], 10);
                const total = parseFloat(tMatch[0]);
                const isPaid = parts.length < 4 || !/utang|credit|unpaid/i.test(parts[3]);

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

    throw new Error('Could not detect readable sales rows. Please ensure the paper is well-lit.');
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const {
        imageBase64,
        mimeType = 'image/jpeg',
        products = [],
        storeId = 1,
        staffId = null,
        staffName = null,
    } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Missing image data' });
    }

    const cleanMime = ALLOWED_MIME_TYPES.has(mimeType) ? mimeType : 'image/jpeg';

    if (isDemoRequest(req)) {
        const fallbackProd =
            products.find((p) => (p.name || '').toLowerCase().includes('refill')) ||
            products[0] || { id: 1, name: 'Water Refill', price: 25 };
        const demoPrice = Number(fallbackProd.price) || 25;

        return res.status(200).json({
            success: true,
            demo: true,
            data: [
                {
                    customer_name: 'Demo Customer A',
                    product_id: fallbackProd.id || null,
                    product_name: fallbackProd.name || 'Water Refill',
                    quantity: 2,
                    unit_price: demoPrice,
                    total_amount: demoPrice * 2,
                    payment_method: 'Cash',
                },
                {
                    customer_name: 'Demo Customer B',
                    product_id: fallbackProd.id || null,
                    product_name: fallbackProd.name || 'Water Refill',
                    quantity: 3,
                    unit_price: demoPrice,
                    total_amount: demoPrice * 3,
                    payment_method: 'Credit',
                },
            ],
            usage: {
                model: 'demo-mock-ocr',
                promptTokens: 0,
                outputTokens: 0,
                totalTokens: 0,
            },
        });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured.' });
    }

    try {
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
You are an expert handwriting transcriber for a Philippine water refilling station delivery notebook.
Look at this notebook page.

COLUMN STRUCTURE:
- Left Column: Ordered list of customer names written from top to bottom.
- Middle Column: Quantity of water containers.
- Right Column: Total price in Pesos.
- Far Right Column: Payment indicator ("pd" = paid).

CRITICAL INSTRUCTIONS TO PREVENT ROW SHIFTING:
1. DATE HEADER IS NOT A TRANSACTION:
  - At the top, text like "Feb 13" is ONLY the date of the notebook page. Completely ignore it.
  - DO NOT create a transaction row for the date header.

2. DO NOT INVENT A "Walk-in" ROW AT THE TOP:
- The first numbers on the right (e.g., "2" and "50") belong to the FIRST customer name written on the left (e.g., "Danny").
  - Even if the first numbers sit slightly higher on the paper than the word "Danny", they are part of Danny's order.
  - Row 1 MUST BE the first customer name (e.g., "Danny | 2 | 50 | pd").
  - NEVER start the list with "Walk-in".

3. SEQUENTIAL 1-TO-1 COLUMN PAIRING:
   Match the N-th customer name on the left with the N-th quantity/total on the right:
- 1st customer (e.g., Danny) -> 1st numbers (2, 50, pd)
- 2nd customer (e.g., Gaslin) -> 2nd numbers (11, 220, pd)
- 3rd customer (e.g., Ramos) -> 3rd numbers (12, 240, pd)
- 4th customer (e.g., JCA) -> 4th numbers (5, 100, pd)
- 5th customer (e.g., Myra) -> 5th numbers (8, 160, pd)
- 6th customer (e.g., Japon) -> 6th numbers (12, 240, pd)
- 7th customer (e.g., Coria) -> 7th numbers (1, 20, pd)
- 8th customer (e.g., Doro) -> 8th numbers (9, 180, pd)
- 9th customer (e.g., Isidra) -> 9th numbers (5, 100, pd)
- 10th customer (e.g., Medy) -> 10th numbers (5, 100, pd)
- 11th customer (e.g., Cecila) -> 11th numbers (3, 60, pd)

4. OUTPUT FORMAT:
   Return ONLY lines separated by pipes (|) in this exact format:
   Customer Name | Quantity | Total Amount | Paid Status

   Do NOT include conversational text, notes, or markdown formatting.
`;

        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const contents = [
            {
                role: 'user',
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType: cleanMime, data: cleanBase64 } },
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
                    /429|RESOURCE_EXHAUSTED|quota|rate limit|too many requests/i.test(info.rawMsg);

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
                        storeId,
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

                if (isTransientOverloadError(info) && i < candidateModels.length - 1) {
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
        const totalTokens = Number(usageMeta.totalTokenCount) || promptTokens + outputTokens;

        await logServerGeminiUsage({
            storeId,
            staffId,
            staffName,
            model: usedModel,
            statusCode: 200,
            totalTokens,
            retryAfterSec: null,
        });

        const rawText = response?.text || '';
        const rawRows = parseOcrOutput(rawText);

        const safeData = rawRows.map((row) => {
            const rawName = (row.name || '').trim();
            const customerName = rawName || 'Walk-in';
            const qty = Math.max(1, Number(row.qty) || 1);
            const total = Number(row.total) || 0;
            const unitPrice = total > 0 ? total / qty : 0;

            let matchedProduct = null;
            if (unitPrice > 0 && products.length > 0) {
                matchedProduct = products.find((p) => Math.abs(Number(p.price) - unitPrice) < 0.01);

                if (!matchedProduct) {
                    const refillProducts = products.filter((p) =>
                        (p.name || '').toLowerCase().includes('refill')
                    );
                    const candidates = refillProducts.length > 0 ? refillProducts : products;
                    matchedProduct = candidates.reduce((prev, curr) =>
                        Math.abs(Number(curr.price) - unitPrice) < Math.abs(Number(prev.price) - unitPrice)
                            ? curr
                            : prev
                    );
                }
            }

            if (!matchedProduct && products.length > 0) {
                matchedProduct =
                    products.find((p) => (p.name || '').toLowerCase().includes('refill')) || products[0];
            }

            const finalPrice = matchedProduct ? Number(matchedProduct.price) : unitPrice || 20;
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
            demo: false,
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