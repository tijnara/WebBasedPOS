// src/hooks/useRealtimeSync.js
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const REFRESH_DEBOUNCE_MS = 350;

export function useRealtimeSync() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const refreshTimerRef = useRef(null);
    const hiddenAtRef = useRef(null);

    useEffect(() => {
        if (!user?.id || user?.isDemo) return undefined;

        const scheduleRefresh = () => {
            if (refreshTimerRef.current) {
                clearTimeout(refreshTimerRef.current);
            }

            refreshTimerRef.current = setTimeout(() => {
                refreshTimerRef.current = null;
                queryClient.invalidateQueries({ refetchType: 'active' });
            }, REFRESH_DEBOUNCE_MS);
        };

        const channel = supabase
            .channel(`rt:pos-global-sync-${user.id}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public' },
                scheduleRefresh
            )
            .subscribe((status, error) => {
                if (status === 'SUBSCRIBED') {
                    scheduleRefresh();
                } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                    console.warn('[useRealtimeSync] Realtime subscription failed:', error?.message || status);
                }
            });

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                hiddenAtRef.current = Date.now();
            } else if (
                document.visibilityState === 'visible' &&
                hiddenAtRef.current
            ) {
                const awayMs = Date.now() - hiddenAtRef.current;
                hiddenAtRef.current = null;

                if (awayMs > 15000) {
                    scheduleRefresh();
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (refreshTimerRef.current) {
                clearTimeout(refreshTimerRef.current);
                refreshTimerRef.current = null;
            }
            supabase.removeChannel(channel);
        };
    }, [user?.id, user?.isDemo, queryClient]);
}