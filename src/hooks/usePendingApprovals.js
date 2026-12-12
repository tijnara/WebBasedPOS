// src/hooks/usePendingApprovals.js
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';

const DEMO_STORE_ID = 900001;

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return null;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

export function usePendingApprovals(storeId = undefined) {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const isAdmin = Boolean(user && !isDemo && isSameStoreAdmin(user));
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const { data: pendingUsers = [], isLoading, refetch } = useQuery({
        queryKey: [
            'pending-approvals-count',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isAdmin,
        ],
        queryFn: async () => {
            if (isDemo || !isAdmin || !targetStoreId) return [];

            const { data, error } = await supabase
                .from('users')
                .select('id, name, email, dateadded')
                .eq('store_id', targetStoreId)
                .eq('is_approved', false)
                .eq('isadmin', false);

            if (error) {
                console.warn('Error fetching pending approvals:', error.message);
                return [];
            }
            return data || [];
        },
        enabled: !isDemo && isAdmin && targetStoreId !== null,
        refetchInterval: !isDemo && isAdmin && targetStoreId !== null ? 30000 : false,
        staleTime: 10000,
    });

    const pendingCount = isDemo ? 0 : pendingUsers.length;

    useEffect(() => {
        if (isDemo || !isAdmin || !targetStoreId) return undefined;

        const channel = supabase
            .channel(`realtime:pending-users:${targetStoreId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'users',
                    filter: `store_id=eq.${targetStoreId}`,
                },
                (payload) => {
                    if (useStore.getState()?.user?.isDemo) return;

                    queryClient.invalidateQueries({
                        queryKey: ['pending-approvals-count', targetStoreId],
                    });

                    if (
                        payload.eventType === 'INSERT' &&
                        payload.new?.is_approved === false &&
                        Number(payload.new?.store_id) === targetStoreId
                    ) {
                        addToast?.({
                            title: 'New Staff Registration',
                            description: `${payload.new.name || 'A new user'} is awaiting administrator approval.`,
                            variant: 'info',
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [isDemo, isAdmin, targetStoreId, queryClient, addToast]);

    return {
        pendingCount,
        pendingUsers: isDemo ? [] : pendingUsers,
        isLoading: isDemo ? false : isLoading,
        refetch,
    };
}