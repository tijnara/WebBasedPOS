// src/hooks/useWorkspaceIntroSequence.js
import { useEffect, useRef, useState } from 'react';

const INTRO_STORAGE_PREFIX = 'goodledger_ws_intro_done_';

export function useWorkspaceIntroSequence({
                                              enabled,
                                              sessionKey,
                                              setSidebarCollapsed,
                                          }) {
    const [phase, setPhase] = useState('idle'); // 'idle' | 'opening' | 'spinning' | 'waving' | 'holding' | 'done'
    const timersRef = useRef([]);
    const cancelledRef = useRef(false);

    const clearTimers = () => {
        timersRef.current.forEach((id) => clearTimeout(id));
        timersRef.current = [];
    };

    useEffect(() => {
        cancelledRef.current = false;
        clearTimers();

        if (!enabled || !sessionKey || typeof window === 'undefined') {
            setPhase('idle');
            return undefined;
        }

        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const storageKey = `${INTRO_STORAGE_PREFIX}${sessionKey}`;

        try {
            if (sessionStorage.getItem(storageKey) === '1') {
                setPhase('done');
                return undefined;
            }
            sessionStorage.setItem(storageKey, '1');
        } catch {
            // Ignore sessionStorage restrictions
        }

        if (reducedMotion) {
            setPhase('done');
            return undefined;
        }

        const schedule = (fn, delayMs) => {
            const id = setTimeout(() => {
                if (!cancelledRef.current) fn();
            }, delayMs);
            timersRef.current.push(id);
        };

        // 1. Open sidebar
        setPhase('opening');
        setSidebarCollapsed(false);

        // 2. Spin logo after drawer starts opening
        schedule(() => setPhase('spinning'), 260);

        // 3. Wave "GoodLedger" after logo spin
        schedule(() => setPhase('waving'), 980);

        // 4. Hold for 1 second after wave
        schedule(() => setPhase('holding'), 1650);

        // 5. Collapse sidebar after the 1s hold
        schedule(() => {
            setSidebarCollapsed(true);
            setPhase('done');
        }, 2650);

        return () => {
            cancelledRef.current = true;
            clearTimers();
        };
    }, [enabled, sessionKey, setSidebarCollapsed]);

    const cancelIntro = () => {
        cancelledRef.current = true;
        clearTimers();
        setPhase('done');
    };

    return {
        introPhase: phase,
        isIntroActive: phase !== 'idle' && phase !== 'done',
        logoSpinning: phase === 'spinning',
        wordmarkWaving: phase === 'waving',
        cancelIntro,
    };
}