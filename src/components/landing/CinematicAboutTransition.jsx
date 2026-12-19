// src/components/landing/CinematicAboutTransition.jsx
import React, { useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/router';
import CinematicTransition from '../transitions/CinematicTransition';

export function CinematicAboutTransition({ onComplete, isRouteLoading = false }) {
    const router = useRouter();
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;
        router.prefetch?.('/about')?.catch(() => {});

        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
        }

        return () => {
            mountedRef.current = false;
        };
    }, [router]);

    const handleComplete = useCallback(() => {
        if (typeof window !== 'undefined') {
            window.__SEASIDE_SKIP_NEXT_CINEMATIC__ = Date.now();
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }

        if (!mountedRef.current) return;

        if (onComplete) {
            onComplete();
        } else {
            router.push('/about');
        }
    }, [onComplete, router]);

    return (
        <CinematicTransition
            isRouteLoading={isRouteLoading}
            onComplete={handleComplete}
        />
    );
}

export default CinematicAboutTransition;