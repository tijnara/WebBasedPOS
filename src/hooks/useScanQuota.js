// src/hooks/useScanQuota.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

// Matches gemini-3.1-flash-lite Free Tier defaults (500 RPD / 15 RPM) unless overridden in .env.local
const DEFAULT_DAILY_LIMIT = Number(process.env.NEXT_PUBLIC_GEMINI_DAILY_LIMIT) || 500;
const DEFAULT_RPM_LIMIT = Number(process.env.NEXT_PUBLIC_GEMINI_RPM_LIMIT) || 15;

let usageTableUnavailable = false;

function parseGmtOffset(tzName = 'GMT-08:00') {
    const match = String(tzName).match(/([+-])(\d{1,2})(?::?(\d{2}))?/);
    if (!match) return '-08:00';
    const sign = match[1];
    const hh = match[2].padStart(2, '0');
    const mm = (match[3] || '00').padStart(2, '0');
    return `${sign}${hh}:${mm}`;
}

function getPacificDayStart(referenceDate = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZoneName: 'longOffset',
    }).formatToParts(referenceDate);

    const get = (type) => parts.find((p) => p.type === type)?.value;
    const offset = parseGmtOffset(get('timeZoneName'));
    return new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00${offset}`);
}

export function getGeminiQuotaWindow(now = new Date()) {
    const windowStart = getPacificDayStart(now);
    const tomorrowProbe = new Date(windowStart.getTime() + 26 * 60 * 60 * 1000);
    const nextReset = getPacificDayStart(tomorrowProbe);

    const msUntilReset = Math.max(0, nextReset.getTime() - now.getTime());
    const hoursLeft = Math.floor(msUntilReset / (1000 * 60 * 60));
    const minutesLeft = Math.floor((msUntilReset % (1000 * 60 * 60)) / (1000 * 60));

    const manilaResetTime = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).format(nextReset);

    return {
        windowStartIso: windowStart.toISOString(),
        nextResetIso: nextReset.toISOString(),
        manilaResetTime,
        countdownText: hoursLeft > 0 ? `${hoursLeft}h ${minutesLeft}m` : `${minutesLeft}m`,
    };
}

export function useScanQuota() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);
    const storeId = Number(user?.store_id) || 1;

    return useQuery({
        queryKey: ['gemini-scan-quota', storeId, isDemo],
        queryFn: async () => {
            const now = new Date();
            const windowMeta = getGeminiQuotaWindow(now);
            const dailyLimit = DEFAULT_DAILY_LIMIT;
            const rpmLimit = DEFAULT_RPM_LIMIT;

            if (isDemo) {
                const demoUsed = 13;
                return {
                    dailyLimit,
                    rpmLimit,
                    usedToday: demoUsed,
                    remainingToday: Math.max(0, dailyLimit - demoUsed),
                    usedLastMinute: 0,
                    remainingThisMinute: rpmLimit,
                    percentUsed: Math.round((demoUsed / dailyLimit) * 100),
                    isLimitReached: false,
                    exhaustedByGoogle429: false,
                    isNearLimit: false,
                    isMinuteThrottled: false,
                    cooldownSeconds: 0,
                    tokensToday: 21450,
                    ...windowMeta,
                };
            }

            let apiRows = [];
            if (!usageTableUnavailable) {
                const { data, error } = await supabase
                    .from('gemini_api_usage')
                    .select('id, store_id, model, status_code, total_tokens, retry_after_sec, created_at')
                    .gte('created_at', windowMeta.windowStartIso)
                    .order('created_at', { ascending: false });

                if (error) {
                    if (error.code === '42P01' || error.code === 'PGRST205') {
                        usageTableUnavailable = true;
                    }
                } else if (Array.isArray(data)) {
                    apiRows = data;
                }
            }

            // Branch-safe fallback count from saved scanned_sales_logs in the current Pacific quota day
            let savedLogsCount = 0;
            const { data: savedRows, error: savedErr } = await supabase
                .from('scanned_sales_logs')
                .select('id, created_at')
                .gte('created_at', windowMeta.windowStartIso);

            if (!savedErr && Array.isArray(savedRows)) {
                savedLogsCount = savedRows.length;
            }

            const api200Calls = apiRows.filter((r) => Number(r.status_code) === 200);
            const usedToday = Math.max(api200Calls.length, savedLogsCount);

            // Check if Google explicitly returned a 429 Daily Quota (RPD) exhaustion today
            const exhaustedByGoogle429 = apiRows.some(
                (r) => Number(r.status_code) === 429 && String(r.model || '').endsWith(':rpd')
            );

            const oneMinuteAgoMs = now.getTime() - 60 * 1000;
            const usedLastMinute = apiRows.filter(
                (r) => new Date(r.created_at).getTime() >= oneMinuteAgoMs
            ).length;

            // Check active 1-minute RPM cooldown from any recent 429
            const latestMinute429 = apiRows.find(
                (r) => Number(r.status_code) === 429 && !String(r.model || '').endsWith(':rpd')
            );
            let cooldownSeconds = 0;
            if (latestMinute429) {
                const elapsedSec = Math.floor(
                    (now.getTime() - new Date(latestMinute429.created_at).getTime()) / 1000
                );
                const waitTarget = Number(latestMinute429.retry_after_sec) || 60;
                if (elapsedSec < waitTarget) {
                    cooldownSeconds = waitTarget - elapsedSec;
                }
            }

            const tokensToday = apiRows.reduce(
                (sum, r) => sum + (Number(r.total_tokens) || 0),
                0
            );

            const remainingToday = exhaustedByGoogle429
                ? 0
                : Math.max(0, dailyLimit - usedToday);
            const remainingThisMinute = Math.max(0, rpmLimit - usedLastMinute);
            const percentUsed = exhaustedByGoogle429
                ? 100
                : Math.min(100, Math.round((usedToday / dailyLimit) * 100));
            const isLimitReached = remainingToday <= 0;
            const isMinuteThrottled = !isLimitReached && (cooldownSeconds > 0 || remainingThisMinute <= 0);
            const isNearLimit = !isLimitReached && percentUsed >= 80;

            return {
                dailyLimit,
                rpmLimit,
                usedToday,
                remainingToday,
                usedLastMinute,
                remainingThisMinute,
                percentUsed,
                isLimitReached,
                exhaustedByGoogle429,
                isNearLimit,
                isMinuteThrottled,
                cooldownSeconds,
                tokensToday,
                ...windowMeta,
            };
        },
        staleTime: 10 * 1000,
        refetchInterval: 20 * 1000,
        refetchOnWindowFocus: true,
    });
}