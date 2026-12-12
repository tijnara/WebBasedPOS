// src/hooks/useScanQuota.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import {
    FREE_TIER_DAILY_SCAN_LIMIT,
    PAID_TIER_DAILY_SCAN_LIMIT,
    normalizeSubscriptionTier,
    resolveDailyScanLimit,
} from './useStores';

const DEFAULT_RPM_LIMIT = Number(process.env.NEXT_PUBLIC_GEMINI_RPM_LIMIT) || 15;
const DEMO_STORE_ID = 900001;

let usageTableUnavailable = false;
let storeTierColumnsUnavailable = false;

function resolveValidStoreId(userObj) {
    if (!userObj || userObj.isDemo) return null;
    const parsed = Number(userObj.store_id);
    return Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID
        ? parsed
        : null;
}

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
        countdownText:
            hoursLeft > 0 ? `${hoursLeft}h ${minutesLeft}m` : `${minutesLeft}m`,
    };
}

async function fetchStoreScanQuotaConfig(storeId) {
    if (Number(storeId) === 1) {
        return {
            subscriptionTier: 'paid',
            isFreeTier: false,
            dailyLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        };
    }

    if (storeTierColumnsUnavailable) {
        const { data } = await supabase
            .from('stores')
            .select('id')
            .eq('id', storeId)
            .maybeSingle();
        const fallbackTier = data ? 'paid' : 'free';
        return {
            subscriptionTier: fallbackTier,
            isFreeTier: fallbackTier === 'free',
            dailyLimit: resolveDailyScanLimit(fallbackTier, null, storeId),
        };
    }

    const { data, error } = await supabase
        .from('stores')
        .select('id, subscription_tier, daily_scan_limit')
        .eq('id', storeId)
        .maybeSingle();

    if (error) {
        const msg = String(error.message || '');
        if (msg.includes('subscription_tier') || msg.includes('daily_scan_limit')) {
            storeTierColumnsUnavailable = true;
            return {
                subscriptionTier: 'paid',
                isFreeTier: false,
                dailyLimit: PAID_TIER_DAILY_SCAN_LIMIT,
            };
        }
    }

    const tier = normalizeSubscriptionTier(data?.subscription_tier, storeId);
    const customLimit =
        data?.daily_scan_limit != null && Number(data.daily_scan_limit) > 0
            ? Number(data.daily_scan_limit)
            : null;

    return {
        subscriptionTier: tier,
        isFreeTier: tier === 'free',
        dailyLimit: resolveDailyScanLimit(tier, customLimit, storeId),
    };
}

export function useScanQuota() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const storeId = resolveValidStoreId(user);

    return useQuery({
        queryKey: [
            'gemini-scan-quota',
            isDemo ? 'demo-sandbox' : (storeId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || storeId !== null,
        queryFn: async () => {
            const now = new Date();
            const windowMeta = getGeminiQuotaWindow(now);
            const rpmLimit = DEFAULT_RPM_LIMIT;

            if (isDemo || !storeId) {
                const dailyLimit = PAID_TIER_DAILY_SCAN_LIMIT;
                return {
                    subscriptionTier: 'paid',
                    isFreeTier: false,
                    dailyLimit,
                    freeTierLimit: FREE_TIER_DAILY_SCAN_LIMIT,
                    paidTierLimit: PAID_TIER_DAILY_SCAN_LIMIT,
                    rpmLimit,
                    usedToday: 0,
                    remainingToday: dailyLimit,
                    usedLastMinute: 0,
                    remainingThisMinute: rpmLimit,
                    percentUsed: 0,
                    isLimitReached: false,
                    exhaustedByGoogle429: false,
                    isNearLimit: false,
                    isMinuteThrottled: false,
                    cooldownSeconds: 0,
                    tokensToday: 0,
                    ...windowMeta,
                };
            }

            const { subscriptionTier, isFreeTier, dailyLimit } =
                await fetchStoreScanQuotaConfig(storeId);

            let apiRows = [];
            if (!usageTableUnavailable) {
                let usageQuery = supabase
                    .from('gemini_api_usage')
                    .select(
                        'id, store_id, model, status_code, total_tokens, retry_after_sec, created_at'
                    )
                    .gte('created_at', windowMeta.windowStartIso)
                    .order('created_at', { ascending: false });

                if (storeId === 1) {
                    usageQuery = usageQuery.or('store_id.eq.1,store_id.is.null');
                } else {
                    usageQuery = usageQuery.eq('store_id', storeId);
                }

                const { data, error } = await usageQuery;

                if (error) {
                    if (error.code === '42P01' || error.code === 'PGRST205') {
                        usageTableUnavailable = true;
                    }
                } else if (Array.isArray(data)) {
                    apiRows = data;
                }
            }

            let savedLogsCount = 0;
            let logsQuery = supabase
                .from('scanned_sales_logs')
                .select('id, created_at')
                .gte('created_at', windowMeta.windowStartIso);

            if (storeId === 1) {
                logsQuery = logsQuery.or('store_id.eq.1,store_id.is.null');
            } else {
                logsQuery = logsQuery.eq('store_id', storeId);
            }

            const { data: savedRows, error: savedErr } = await logsQuery;
            if (!savedErr && Array.isArray(savedRows)) {
                savedLogsCount = savedRows.length;
            }

            const api200Calls = apiRows.filter((r) => Number(r.status_code) === 200);
            const usedToday = Math.max(api200Calls.length, savedLogsCount);

            const exhaustedByGoogle429 = apiRows.some(
                (r) =>
                    Number(r.status_code) === 429 &&
                    String(r.model || '').endsWith(':rpd')
            );

            const oneMinuteAgoMs = now.getTime() - 60 * 1000;
            const usedLastMinute = apiRows.filter(
                (r) => new Date(r.created_at).getTime() >= oneMinuteAgoMs
            ).length;

            const latestMinute429 = apiRows.find(
                (r) =>
                    Number(r.status_code) === 429 &&
                    !String(r.model || '').endsWith(':rpd')
            );
            let cooldownSeconds = 0;
            if (latestMinute429) {
                const elapsedSec = Math.floor(
                    (now.getTime() - new Date(latestMinute429.created_at).getTime()) /
                    1000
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
                : Math.min(
                    100,
                    Math.round((usedToday / Math.max(1, dailyLimit)) * 100)
                );
            const isLimitReached = remainingToday <= 0;
            const isMinuteThrottled =
                !isLimitReached && (cooldownSeconds > 0 || remainingThisMinute <= 0);
            const isNearLimit = !isLimitReached && percentUsed >= 80;

            return {
                subscriptionTier,
                isFreeTier,
                dailyLimit,
                freeTierLimit: FREE_TIER_DAILY_SCAN_LIMIT,
                paidTierLimit: PAID_TIER_DAILY_SCAN_LIMIT,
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
        staleTime: isDemo ? Infinity : 10 * 1000,
        refetchInterval: !isDemo && storeId !== null ? 20 * 1000 : false,
        refetchOnWindowFocus: !isDemo && storeId !== null,
    });
}