// src/hooks/useDebts.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEBTS_KEY = ['debts'];

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useDebts(storeId = undefined) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: [...DEBTS_KEY, targetStoreId ?? 'unresolved', isDemo],
        enabled: Boolean(isDemo) || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        id: 101,
                        debt_date: '2026-04-10',
                        description: 'Delivery Truck Financing',
                        total_debt_amount: 250000.00,
                        weekly_payment_amount: 15000.00,
                        frequency: 'Weekly',
                        type: 'company',
                        debt_payments: [
                            { id: 1, amount_paid: 15000.00, date_paid: '2026-04-17' },
                            { id: 2, amount_paid: 15000.00, date_paid: '2026-04-24' }
                        ]
                    },
                    {
                        id: 102,
                        debt_date: '2026-06-01',
                        description: 'Office Renovation Materials',
                        total_debt_amount: 80000.00,
                        weekly_payment_amount: 5000.00,
                        frequency: 'Every 15 days',
                        type: 'company',
                        debt_payments: []
                    },
                    {
                        id: 103,
                        debt_date: '2026-07-01',
                        description: 'John Doe - Cash Advance',
                        total_debt_amount: 5000.00,
                        weekly_payment_amount: 500.00,
                        frequency: 'Weekly',
                        type: 'employee',
                        debt_payments: []
                    }
                ];
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('debts')
                .select('*, debt_payments(id, amount_paid, date_paid)')
                .eq('store_id', targetStoreId)
                .order('debt_date', { ascending: false });

            if (error) throw error;
            return data || [];
        }
    });
}

export function useCreateDebt() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newDebt) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only store administrators can create debt records.');
            }
            const storeId = resolveStoreId(newDebt?.store_id, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { store_id: _ignoredStoreId, ...cleanDebt } = newDebt || {};

            const { data, error } = await supabase
                .from('debts')
                .insert([{ ...cleanDebt, store_id: storeId }])
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'DEBT',
                description: `Created new debt record: ${cleanDebt.description} (₱${cleanDebt.total_debt_amount})`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
    });
}

export function useCreateDebtPayment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newPayment) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only store administrators can record debt payments.');
            }
            const storeId = resolveStoreId(newPayment?.store_id, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { store_id: _ignoredStoreId, ...cleanPayment } = newPayment || {};

            const { data, error } = await supabase
                .from('debt_payments')
                .insert([{ ...cleanPayment, store_id: storeId }])
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Recorded debt payment of ₱${cleanPayment.amount_paid}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
    });
}