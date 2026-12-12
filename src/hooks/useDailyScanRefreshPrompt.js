// src/hooks/useDailyScanRefreshPrompt.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';

const MANILA_TIME_ZONE = 'Asia/Manila';
const STORAGE_KEY_PREFIX = 'seaside_wrs_scan_quota_reset_dismissed';
const DEMO_STORE_ID = 900001;

export function getManilaDateKey(dateObj = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: MANILA_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(dateObj);
    } catch {
        return dateObj.toISOString().slice(0, 10);
    }
}

export function useDailyScanRefreshPrompt({
                                              userId = 'guest',
                                              dailyLimit = 500,
                                              remainingScans = null,
                                              usedScans = null,
                                              windowStartIso = null,
                                              nextResetIso = null,
                                              isQuotaLoading = false,
                                          } = {}) {
    const addToast = useStore((s) => s.addToast);
    const sessionUser = useStore((s) => s.user);
    const isDemo = Boolean(
        sessionUser?.isDemo || Number(sessionUser?.store_id) === DEMO_STORE_ID
    );
    const storeId = Number(sessionUser?.store_id) || 0;

    const [showPrompt, setShowPrompt] = useState(false);
    const [refreshKey, setRefreshKey] = useState('');

    const prevQuotaRef = useRef({
        remaining: null,
        used: null,
        windowStartIso: null,
        nextResetIso: null,
        dateKey: null,
    });

    const storageKey = `${STORAGE_KEY_PREFIX}_s${storeId}_u${userId || 'guest'}`;

    useEffect(() => {
        if (isDemo) {
            setShowPrompt(false);
            return;
        }
        if (isQuotaLoading) return;

        const manilaDate = getManilaDateKey();
        const computedUsed =
            typeof usedScans === 'number'
                ? usedScans
                : typeof remainingScans === 'number'
                    ? Math.max(0, dailyLimit - remainingScans)
                    : null;

        const prev = prevQuotaRef.current;
        const cycleMarker = windowStartIso || nextResetIso || manilaDate;
        const currentResetKey = `${manilaDate}__${String(cycleMarker)}`;

        const windowChanged =
            Boolean(windowStartIso) &&
            Boolean(prev.windowStartIso) &&
            String(prev.windowStartIso) !== String(windowStartIso);

        const nextResetChanged =
            Boolean(nextResetIso) &&
            Boolean(prev.nextResetIso) &&
            String(prev.nextResetIso) !== String(nextResetIso);

        const usageResetToZero =
            typeof prev.used === 'number' &&
            prev.used > 0 &&
            typeof computedUsed === 'number' &&
            computedUsed === 0;

        const remainingRefilled =
            typeof prev.remaining === 'number' &&
            typeof remainingScans === 'number' &&
            remainingScans > prev.remaining &&
            prev.dateKey &&
            prev.dateKey !== manilaDate;

        const didQuotaRefresh =
            windowChanged || nextResetChanged || usageResetToZero || remainingRefilled;

        prevQuotaRef.current = {
            remaining: typeof remainingScans === 'number' ? remainingScans : prev.remaining,
            used: typeof computedUsed === 'number' ? computedUsed : prev.used,
            windowStartIso: windowStartIso || prev.windowStartIso,
            nextResetIso: nextResetIso || prev.nextResetIso,
            dateKey: manilaDate,
        };

        if (!didQuotaRefresh) return;

        let alreadyDismissed = false;
        if (typeof window !== 'undefined') {
            try {
                alreadyDismissed = window.localStorage.getItem(storageKey) === currentResetKey;
            } catch {
                alreadyDismissed = false;
            }
        }

        if (!alreadyDismissed) {
            setRefreshKey(currentResetKey);
            setShowPrompt(true);

            if (typeof addToast === 'function') {
                const countDetail =
                    typeof remainingScans === 'number'
                        ? ` (${remainingScans}/${dailyLimit} scans left)`
                        : ` (${dailyLimit} daily scans available)`;

                addToast({
                    title: 'Scan Limit Refreshed',
                    description: `Your daily scan quota has reset for ${manilaDate}${countDetail}.`,
                    variant: 'success',
                });
            }
        }
    }, [
        isDemo,
        isQuotaLoading,
        dailyLimit,
        remainingScans,
        usedScans,
        windowStartIso,
        nextResetIso,
        storageKey,
        addToast,
    ]);

    const dismissPrompt = useCallback(() => {
        setShowPrompt(false);
        if (typeof window === 'undefined' || !refreshKey || isDemo) return;
        try {
            window.localStorage.setItem(storageKey, refreshKey);
        } catch {
            // Ignore storage quota or privacy-mode errors
        }
    }, [storageKey, refreshKey, isDemo]);

    return {
        manilaDateKey: getManilaDateKey(),
        showPrompt: isDemo ? false : showPrompt,
        dismissPrompt,
    };
}