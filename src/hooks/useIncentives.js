// src/hooks/useIncentives.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

function buildDemoIncentivesHistory() {
    const now = new Date();
    const d0 = format(now, 'yyyy-MM-dd');
    const d2 = format(subDays(now, 2), 'yyyy-MM-dd');
    const d5 = format(subDays(now, 5), 'yyyy-MM-dd');

    return [
        {
            id: 'demo-inc-1',
            employee_name: 'Demo Staff (Read-Only)',
            payout_date: `${d0}T17:00:00+08:00`,
            gallons_delivered: 112,
            rate_per_gallon: 2,
            amount: 224,
            notes: 'Laois & Dulacac route refill bonus',
            created_at: `${d0}T17:00:00+08:00`
        },
        {
            id: 'demo-inc-2',
            employee_name: 'Demo Staff (Read-Only)',
            payout_date: `${d2}T17:00:00+08:00`,
            gallons_delivered: 145,
            rate_per_gallon: 2,
            amount: 290,
            notes: 'Poblacion & RHU Clinic delivery incentive',
            created_at: `${d2}T17:00:00+08:00`
        },
        {
            id: 'demo-inc-3',
            employee_name: 'Demo Staff (Read-Only)',
            payout_date: `${d5}T17:00:00+08:00`,
            gallons_delivered: 96,
            rate_per_gallon: 2,
            amount: 192,
            notes: 'Weekend high-volume refill incentive',
            created_at: `${d5}T17:00:00+08:00`
        }
    ];
}

export function useIncentives({ startDate, endDate, page = 1, pageSize = 10 } = {}) {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    const { data, isLoading } = useQuery({
        queryKey: ['incentives-history', isDemo, startDate, endDate, page, pageSize],
        queryFn: async () => {
            if (isDemo) {
                const list = buildDemoIncentivesHistory();
                const from = (page - 1) * pageSize;
                return {
                    history: list.slice(from, from + pageSize),
                    totalCount: list.length
                };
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