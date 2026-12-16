// src/components/landing/CinematicAboutTransition.jsx
import React, { useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import CinematicTransition from '../transitions/CinematicTransition';

export function CinematicAboutTransition({ onComplete, isRouteLoading = false }) {
    const router = useRouter();

    useEffect(() => {
        // Preload the /about bundle while the 20L apple-green container fills
        router.prefetch?.('/about')?.catch(() => {});

        if (typeof window !== 'undefined') {
            window.__SEASIDE_CINEMATIC_ACTIVE__ = true;
        }
    }, [router]);

    const handleComplete = useCallback(() => {
        if (typeof window !== 'undefined') {
            // Prevent _app.js routeChangeStart from playing a second back-to-back dive
            window.__SEASIDE_SKIP_NEXT_CINEMATIC__ = Date.now();
            window.__SEASIDE_CINEMATIC_ACTIVE__ = false;
            window.dispatchEvent(new Event('seaside-cinematic-done'));
        }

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