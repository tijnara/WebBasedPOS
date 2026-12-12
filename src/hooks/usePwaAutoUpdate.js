// src/hooks/usePwaAutoUpdate.js
import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';

const RELOADED_BUILD_KEY = 'goodledger_pwa_reloaded_build_id';
const CURRENT_BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID || 'local-dev';
const MIN_CHECK_INTERVAL_MS = 60 * 1000;

function isUserEditingField() {
    if (typeof document === 'undefined') return false;
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName?.toLowerCase();
    return (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        active.isContentEditable === true
    );
}

async function syncServiceWorkerBeforeReload() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
        return;
    }
    try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
            registrations.map(async (reg) => {
                try {
                    await reg.update();
                    if (reg.waiting) {
                        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                    }
                } catch {
                    // Ignore SW update errors on offline/dev environments
                }
            })
        );
    } catch {
        // Ignore SW inspection errors
    }
}

export function usePwaAutoUpdate() {
    const isReloadingRef = useRef(false);
    const lastCheckAtRef = useRef(0);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        if (CURRENT_BUILD_ID === 'local-dev') return undefined;

        let cancelled = false;

        const checkForNewDeployment = async () => {
            if (cancelled || isReloadingRef.current) return;
            if (useStore.getState()?.user?.isDemo) return;
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
            if (isUserEditingField()) return;

            const now = Date.now();
            if (now - lastCheckAtRef.current < MIN_CHECK_INTERVAL_MS) return;
            lastCheckAtRef.current = now;

            try {
                const response = await fetch(`/api/version?_t=${now}`, {
                    cache: 'no-store',
                    headers: {
                        'Cache-Control': 'no-store',
                        Pragma: 'no-cache',
                    },
                });

                if (!response.ok) return;
                const data = await response.json();
                const remoteBuildId = data?.buildId;

                if (!remoteBuildId || remoteBuildId === 'local-dev') return;
                if (remoteBuildId === CURRENT_BUILD_ID) return;
                if (useStore.getState()?.user?.isDemo) return;

                let alreadyReloadedForBuild = null;
                try {
                    alreadyReloadedForBuild = sessionStorage.getItem(RELOADED_BUILD_KEY);
                } catch {
                    alreadyReloadedForBuild = null;
                }
                if (alreadyReloadedForBuild === remoteBuildId) return;

                isReloadingRef.current = true;
                try {
                    sessionStorage.setItem(RELOADED_BUILD_KEY, remoteBuildId);
                } catch {
                    // Ignore storage restrictions
                }

                await syncServiceWorkerBeforeReload();
                window.location.reload();
            } catch {
                // Network error or offline PWA: skip silently
            }
        };

        checkForNewDeployment();

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                checkForNewDeployment();
            }
        };

        const handleWindowFocus = () => {
            checkForNewDeployment();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleWindowFocus);

        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleWindowFocus);
        };
    }, []);
}