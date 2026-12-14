// src/hooks/usePendingApprovals.js
import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function usePendingApprovals() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);
    const isAdmin = Boolean(!isDemo && user?.isadmin);
    const addToastRef = useRef(addToast);

    useEffect(() => {
        addToastRef.current = addToast;
    }, [addToast]);

    const { data: pendingUsers = [], isLoading, refetch } = useQuery({
        queryKey: ['pending-approvals-count', isAdmin],
        queryFn: async () => {
            if (!isAdmin) return [];

            const { data, error } = await supabase
                .from('users')
                .select('id, name, email, dateadded')
                .eq('is_approved', false)
                .eq('isadmin', false);

            if (error) {
                console.warn('Error fetching pending approvals:', error.message);
                return [];
            }
            return data || [];
        },
        enabled: isAdmin,
        refetchInterval: 30000,
        staleTime: 10000,
    });

    const pendingCount = pendingUsers.length;

    useEffect(() => {
        if (!isAdmin) return undefined;

        const channel = supabase
            .channel('realtime:pending-users')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'users',
                },
                (payload) => {
                    queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });

                    if (payload.eventType === 'INSERT' && payload.new?.is_approved === false) {
                        addToastRef.current?.({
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
    }, [isAdmin, queryClient]);

    return {
        pendingCount,
        pendingUsers,
        isLoading,
        refetch,
    };
}