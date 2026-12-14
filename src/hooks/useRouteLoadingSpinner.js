// src/hooks/useRouteLoadingSpinner.js
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export function useRouteLoadingSpinner() {
    const router = useRouter();
    const [isRouteLoading, setIsRouteLoading] = useState(false);

    useEffect(() => {
        if (!router?.events) return undefined;

        const handleStart = (url) => {
            if (url !== router.asPath) {
                setIsRouteLoading(true);
            }
        };
        const handleDone = () => {
            setIsRouteLoading(false);
        };

        router.events.on('routeChangeStart', handleStart);
        router.events.on('routeChangeComplete', handleDone);
        router.events.on('routeChangeError', handleDone);

        return () => {
            router.events.off('routeChangeStart', handleStart);
            router.events.off('routeChangeComplete', handleDone);
            router.events.off('routeChangeError', handleDone);
        };
    }, [router]);

    return isRouteLoading;
}