// src/hooks/useDebts.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEBTS_KEY = ['debts'];
const DEMO_STORE_ID = 900001;

const CORE_DEBT_FIELDS = [
    'store_id',
    'debt_date',
    'description',
    'total_debt_amount',
    'weekly_payment_amount',
    'frequency',
    'type',
    'employee_id',
];

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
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

function isMissingStoreIdColumnError(error) {
    const msg = String(error?.message || '').toLowerCase();
    return (
        msg.includes('store_id') &&
        (error?.code === '42703' ||
            error?.code === 'PGRST204' ||
            msg.includes('does not exist') ||
            msg.includes('schema cache'))
    );
}

function pickCoreDebtFields(debtObj = {}, includeStoreId = true) {
    const picked = {};
    for (const key of CORE_DEBT_FIELDS) {
        if (!includeStoreId && key === 'store_id') continue;
        if (debtObj[key] !== undefined) {
            picked[key] = debtObj[key];
        }
    }
    return picked;
}

function getSyntheticDemoDebts() {
    return [
        {
            id: 9751,
            store_id: DEMO_STORE_ID,
            debt_date: '2026-10-10',
            description: 'Delivery Trike Fleet Financing (Demo)',
            total_debt_amount: 120000.0,
            weekly_payment_amount: 6000.0,
            payoff_weeks: 20,
            frequency: 'Weekly',
            deduction_day: 'Friday',
            auto_post_expense: false,
            deduct_from_sales: false,
            type: 'company',
            debt_payments: [
                { id: 9761, debt_id: 9751, amount_paid: 6000.0, date_paid: '2026-10-17' },
                { id: 9762, debt_id: 9751, amount_paid: 6000.0, date_paid: '2026-10-24' },
            ],
        },
        {
            id: 9752,
            store_id: DEMO_STORE_ID,
            debt_date: '2026-11-03',
            description: '21-Stage RO Membrane Upgrade (Demo)',
            total_debt_amount: 45000.0,
            weekly_payment_amount: 3000.0,
            payoff_weeks: 15,
            frequency: 'Weekly',
            deduction_day: 'Monday',
            auto_post_expense: false,
            deduct_from_sales: false,
            type: 'company',
            debt_payments: [],
        },
        {
            id: 9753,
            store_id: DEMO_STORE_ID,
            debt_date: '2026-11-20',
            description: 'Sample Delivery Rider (Demo) - Cash Advance',
            employee_id: 9402,
            total_debt_amount: 3000.0,
            weekly_payment_amount: 500.0,
            payoff_weeks: 6,
            frequency: 'Weekly',
            deduction_day: 'Saturday',
            auto_post_expense: false,
            deduct_from_sales: false,
            type: 'employee',
            debt_payments: [
                { id: 9763, debt_id: 9753, amount_paid: 500.0, date_paid: '2026-11-27' },
            ],
        },
    ];
}

export function useDebts(storeIdOverride = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeIdOverride, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            ...DEBTS_KEY,
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return getSyntheticDemoDebts();
            }

            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('debts')
                .select('*, debt_payments(id, debt_id, amount_paid, date_paid)')
                .eq('store_id', targetStoreId)
                .order('debt_date', { ascending: false });

            if (error) {
                // Safe legacy single-store fallback ONLY for Store #1; never expose rows to other tenant IDs
                if (isMissingStoreIdColumnError(error)) {
                    if (targetStoreId !== 1) return [];
                    const legacyRes = await supabase
                        .from('debts')
                        .select('*, debt_payments(id, debt_id, amount_paid, date_paid)')
                        .order('debt_date', { ascending: false });
                    if (legacyRes.error) throw legacyRes.error;
                    return legacyRes.data || [];
                }
                throw error;
            }

            return data || [];
        },
    });
}

export function useCreateDebt() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newDebt) => {
            const currentUser = useStore.getState().user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(currentUser)
            ) {
                throw new Error(
                    'Only store administrators can create debt records (disabled in Demo Mode).'
                );
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
            if (!storeId) {
                throw new Error('A valid store_id is required to create a debt record.');
            }

            const { id: _ignoredId, store_id: _ignoredStoreId, ...cleanInput } = newDebt || {};
            const rowWithStore = { ...cleanInput, store_id: storeId };

            let { data, error } = await supabase
                .from('debts')
                .insert([rowWithStore])
                .select()
                .single();

            if (error) {
                const allowStripStoreId = isMissingStoreIdColumnError(error) && storeId === 1;
                const fallbackRow = pickCoreDebtFields(rowWithStore, !allowStripStoreId);
                const retry = await supabase
                    .from('debts')
                    .insert([fallbackRow])
                    .select()
                    .single();
                data = retry.data;
                error = retry.error;
            }

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'DEBT',
                description: `Created new debt record: ${cleanInput.description} (₱${cleanInput.total_debt_amount})`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useCreateDebtPayment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newPayment) => {
            const currentUser = useStore.getState().user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(currentUser)
            ) {
                throw new Error(
                    'Only store administrators can record debt payments (disabled in Demo Mode).'
                );
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
            if (!storeId) {
                throw new Error('A valid store_id is required to record a debt payment.');
            }

            const numericDebtId = parseInt(newPayment?.debt_id, 10);
            if (Number.isNaN(numericDebtId)) {
                throw new Error('A valid debt_id is required.');
            }

            // Verify parent debt belongs to this tenant store before inserting payment
            const parentCheck = await supabase
                .from('debts')
                .select('id')
                .eq('id', numericDebtId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (parentCheck.error) {
                if (!(isMissingStoreIdColumnError(parentCheck.error) && storeId === 1)) {
                    throw parentCheck.error;
                }
            } else if (!parentCheck.data) {
                throw new Error('Target debt account does not belong to your store.');
            }

            const paymentPayload = {
                debt_id: numericDebtId,
                amount_paid: Number(newPayment.amount_paid) || 0,
                date_paid: newPayment.date_paid,
            };

            const { data, error } = await supabase
                .from('debt_payments')
                .insert([paymentPayload])
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Recorded debt payment of ₱${paymentPayload.amount_paid}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: DEBTS_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}