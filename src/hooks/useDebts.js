// src/hooks/useDebts.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const DEBTS_KEY = ['debts'];

const CORE_DEBT_FIELDS = [
    'debt_date',
    'description',
    'total_debt_amount',
    'weekly_payment_amount',
    'frequency',
    'type',
    'employee_id',
];

function pickCoreDebtFields(debtObj = {}) {
    const picked = {};
    for (const key of CORE_DEBT_FIELDS) {
        if (debtObj[key] !== undefined) {
            picked[key] = debtObj[key];
        }
    }
    return picked;
}

export function normalizeEmployeeDebtFrequency(freq, debtType = 'employee') {
    if (String(debtType || '').toLowerCase() !== 'employee') {
        return freq || 'Weekly';
    }
    const normalized = String(freq || '').toLowerCase().trim();
    if (
        !normalized ||
        normalized === 'weekly' ||
        normalized === 'every_15_days' ||
        normalized === 'every 15 days' ||
        normalized === '15_days' ||
        normalized === 'semi_monthly' ||
        normalized === 'semi-monthly'
    ) {
        return 'Every 15 Days';
    }
    return freq;
}

export function useDebts(options = {}) {
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const isDemo = Boolean(options.isDemo ?? storeIsDemo);

    return useQuery({
        queryKey: [...DEBTS_KEY, isDemo],
        enabled: options.enabled !== undefined ? options.enabled : true,
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        id: 101,
                        debt_date: '2026-04-10',
                        description: 'Delivery Truck Financing',
                        total_debt_amount: 250000.0,
                        weekly_payment_amount: 15000.0,
                        payoff_weeks: 17,
                        frequency: 'Weekly',
                        deduction_day: 'Friday',
                        auto_post_expense: false,
                        deduct_from_sales: false,
                        type: 'company',
                        debt_payments: [
                            { id: 1, amount_paid: 15000.0, date_paid: '2026-04-17' },
                            { id: 2, amount_paid: 15000.0, date_paid: '2026-04-24' },
                        ],
                    },
                    {
                        id: 102,
                        debt_date: '2026-06-01',
                        description: 'Office Renovation Materials',
                        total_debt_amount: 80000.0,
                        weekly_payment_amount: 5000.0,
                        payoff_weeks: 16,
                        frequency: 'Weekly',
                        deduction_day: 'Monday',
                        auto_post_expense: false,
                        deduct_from_sales: false,
                        type: 'company',
                        debt_payments: [],
                    },
                    {
                        id: 103,
                        debt_date: '2026-07-01',
                        description: 'John Doe - Cash Advance',
                        total_debt_amount: 5000.0,
                        weekly_payment_amount: 500.0,
                        payoff_weeks: 10,
                        frequency: 'Every 15 Days',
                        deduction_day: '15th & End',
                        auto_post_expense: false,
                        deduct_from_sales: false,
                        type: 'employee',
                        debt_payments: [],
                    },
                ];
            }

            const { data, error } = await supabase
                .from('debts')
                .select('*, debt_payments(id, amount_paid, date_paid)')
                .order('debt_date', { ascending: false });

            if (error) throw error;
            return (data || []).map((row) =>
                String(row?.type || '').toLowerCase() === 'employee'
                    ? { ...row, frequency: normalizeEmployeeDebtFrequency(row.frequency, 'employee') }
                    : row
            );
        },
    });
}

export function useCreateDebt() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async (newDebt) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating debt records is disabled.');
            }

            const normalizedDebt =
                String(newDebt?.type || '').toLowerCase() === 'employee'
                    ? { ...newDebt, frequency: normalizeEmployeeDebtFrequency(newDebt.frequency, 'employee') }
                    : newDebt;

            let { data, error } = await supabase
                .from('debts')
                .insert([normalizedDebt])
                .select()
                .single();

            if (error) {
                const fallbackRow = pickCoreDebtFields(normalizedDebt);
                const retry = await supabase
                    .from('debts')
                    .insert([fallbackRow])
                    .select()
                    .single();
                data = retry.data;
                error = retry.error;
            }

            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'DEBT',
                description: `Created new debt record: ${normalizedDebt.description} (₱${normalizedDebt.total_debt_amount})`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useCreateDebtPayment() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async (newPayment) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Recording debt payments is disabled.');
            }

            const { data, error } = await supabase
                .from('debt_payments')
                .insert([newPayment])
                .select()
                .single();

            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Recorded debt payment of ₱${newPayment.amount_paid}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}