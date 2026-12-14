// src/hooks/useIncentives.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function useIncentives({ startDate, endDate, page = 1, pageSize = 10 } = {}) {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    const { data, isLoading } = useQuery({
        queryKey: ['incentives-history', isDemo, startDate, endDate, page, pageSize],
        queryFn: async () => {
            if (isDemo) {
                return { history: [], totalCount: 0 };
            }

            let query = supabase
                .from('incentives')
                .select('*', { count: 'exact' });

            if (startDate) {
                query = query.gte('payout_date', `${startDate}T00:00:00.000+08:00`);
            }
            if (endDate) {
                query = query.lte('payout_date', `${endDate}T23:59:59.999+08:00`);
            }

            const from = (page - 1) * pageSize;
            const to = from + pageSize - 1;

            const { data: rows, error, count } = await query
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) throw error;
            return { history: rows || [], totalCount: count || 0 };
        },
    });

    const createIncentive = useMutation({
        mutationFn: async (payload) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating incentives is disabled.');
            }
            const { error } = await supabase.from('incentives').insert([
                {
                    ...payload,
                    created_by: user?.id ?? null,
                },
            ]);
            if (error) throw error;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['incentives-history'] });
            }
        },
    });

    return {
        history: data?.history || [],
        totalCount: data?.totalCount || 0,
        isLoading,
        createIncentive,
    };
}