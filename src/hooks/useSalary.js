// src/hooks/useSalary.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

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

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function getManilaDateYmd(dateObj = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(dateObj);
    } catch {
        return dateObj.toISOString().slice(0, 10);
    }
}

function toManilaBoundaryIso(rawVal, isEnd = false) {
    if (!rawVal) return null;
    let ymd = '';

    if (typeof rawVal === 'string') {
        const trimmed = rawVal.trim();
        if (!trimmed) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            ymd = trimmed;
        } else {
            const parsed = new Date(trimmed);
            if (Number.isNaN(parsed.getTime())) return null;
            ymd = getManilaDateYmd(parsed);
        }
    } else if (rawVal instanceof Date) {
        if (Number.isNaN(rawVal.getTime())) return null;
        ymd = getManilaDateYmd(rawVal);
    } else {
        return null;
    }

    const suffix = isEnd ? 'T23:59:59.999+08:00' : 'T00:00:00.000+08:00';
    return new Date(`${ymd}${suffix}`).toISOString();
}

function normalizeExpenseTimestampIso(rawDate) {
    if (!rawDate) return new Date().toISOString();
    if (rawDate instanceof Date) {
        return Number.isNaN(rawDate.getTime())
            ? new Date().toISOString()
            : rawDate.toISOString();
    }
    const trimmed = String(rawDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return new Date(`${trimmed}T12:00:00+08:00`).toISOString();
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime())
        ? new Date().toISOString()
        : parsed.toISOString();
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

function getSyntheticDemoSalaryRecords() {
    const now = Date.now();
    return [
        {
            id: 9681,
            store_id: DEMO_STORE_ID,
            amount: 550,
            category: 'Salary',
            description: 'Daily Station Cashier Payout (Demo)',
            employee_name: 'Demo Station Cashier (Demo)',
            expense_date: new Date(now - 6 * 3600 * 1000).toISOString(),
            created_by: 9401,
        },
        {
            id: 9682,
            store_id: DEMO_STORE_ID,
            amount: 450,
            category: 'Salary',
            description: 'Per-Container Delivery Payout — 150 Jugs (Demo)',
            employee_name: 'Sample Delivery Rider (Demo)',
            expense_date: new Date(now - 28 * 3600 * 1000).toISOString(),
            created_by: 9401,
        },
    ];
}

function assertWritableAdminSession(fallbackUser, actionLabel) {
    const currentUser = useStore.getState().user || fallbackUser;
    if (
        !currentUser ||
        currentUser.isDemo ||
        Number(currentUser.store_id) === DEMO_STORE_ID
    ) {
        throw new Error('Demo Mode is read-only. Salary records are not saved.');
    }
    if (!isSameStoreAdmin(currentUser)) {
        throw new Error(`Only store administrators can ${actionLabel}.`);
    }
    const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
    if (!storeId) {
        throw new Error(`A valid store_id is required to ${actionLabel}.`);
    }
    return { currentUser, storeId };
}

export function useSalaryRecords(startDate, endDate, storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const startUTC = toManilaBoundaryIso(startDate, false);
    const endUTC = toManilaBoundaryIso(endDate, true);

    return useQuery({
        queryKey: [
            'salary-records',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            startUTC,
            endUTC,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                let demoRows = getSyntheticDemoSalaryRecords();
                if (startUTC) {
                    const minMs = new Date(startUTC).getTime();
                    demoRows = demoRows.filter(
                        (r) => new Date(r.expense_date).getTime() >= minMs
                    );
                }
                if (endUTC) {
                    const maxMs = new Date(endUTC).getTime();
                    demoRows = demoRows.filter(
                        (r) => new Date(r.expense_date).getTime() <= maxMs
                    );
                }
                return demoRows;
            }

            if (!targetStoreId) return [];

            let query = supabase
                .from('expenses')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('category', 'Salary')
                .order('expense_date', { ascending: false });

            if (startUTC) {
                query = query.gte('expense_date', startUTC);
            }
            if (endUTC) {
                query = query.lte('expense_date', endUTC);
            }

            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        },
    });
}

export function useCreateSalary() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ employeeName, amount, description, date }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'record salary payouts'
            );

            const cleanEmpName = String(employeeName || '').trim();
            if (!cleanEmpName) throw new Error('Employee name is required.');

            const parsedAmount = parseFloat(amount);
            if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
                throw new Error('A valid positive salary amount is required.');
            }

            const normalizedExpenseIso = normalizeExpenseTimestampIso(date);

            const { error: expenseError } = await supabase.from('expenses').insert([
                {
                    store_id: storeId,
                    amount: parsedAmount,
                    category: 'Salary',
                    description: String(description || '').trim() || 'Salary Payout',
                    expense_date: normalizedExpenseIso,
                    created_by: toNumericUserId(currentUser?.id),
                    employee_name: cleanEmpName,
                },
            ]);

            if (expenseError) throw expenseError;

            const { data: existingEmp } = await supabase
                .from('employees')
                .select('id')
                .eq('store_id', storeId)
                .eq('name', cleanEmpName)
                .maybeSingle();

            if (!existingEmp) {
                await supabase.from('employees').insert([
                    {
                        store_id: storeId,
                        name: cleanEmpName,
                        default_salary: parsedAmount,
                        is_active: true,
                    },
                ]);
            }

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'SALARY',
                description: `Recorded salary payout of ₱${parsedAmount.toFixed(2)} for ${cleanEmpName}`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['salary-records'] });
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
            queryClient.invalidateQueries({ queryKey: ['employees'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useProcessDeductions() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ employeeName, date, deductions = [] }) => {
            if (!Array.isArray(deductions) || deductions.length === 0) return;

            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'process salary deductions'
            );

            const normalizedExpenseIso = normalizeExpenseTimestampIso(date);
            const dateOnly = getManilaDateYmd(new Date(normalizedExpenseIso));
            const numericCreatorId = toNumericUserId(currentUser?.id);
            const cleanEmpName = String(employeeName || '').trim() || null;
            const expensesToInsert = [];

            for (const ded of deductions) {
                const numericDebtId = parseInt(ded?.debt_id, 10);
                const numericAmount = Math.abs(Number(ded?.amount) || 0);
                if (Number.isNaN(numericDebtId) || numericAmount <= 0) continue;

                // Verify debt account belongs to this store before recording payment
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
                    throw new Error(
                        `Debt account #${numericDebtId} does not belong to your store.`
                    );
                }

                let { error: paymentError } = await supabase
                    .from('debt_payments')
                    .insert([
                        {
                            store_id: storeId,
                            debt_id: numericDebtId,
                            amount_paid: numericAmount,
                            date_paid: dateOnly,
                        },
                    ]);

                if (paymentError && isMissingStoreIdColumnError(paymentError)) {
                    const retry = await supabase.from('debt_payments').insert([
                        {
                            debt_id: numericDebtId,
                            amount_paid: numericAmount,
                            date_paid: dateOnly,
                        },
                    ]);
                    paymentError = retry.error;
                }

                if (paymentError) throw paymentError;

                expensesToInsert.push({
                    store_id: storeId,
                    amount: -numericAmount,
                    category: 'Salary',
                    description: `Payroll Deduction - ${ded.description || 'Employee Debt'}`,
                    expense_date: normalizedExpenseIso,
                    created_by: numericCreatorId,
                    employee_name: cleanEmpName,
                });
            }

            if (expensesToInsert.length > 0) {
                const { error: expenseError } = await supabase
                    .from('expenses')
                    .insert(expensesToInsert);

                if (expenseError) throw expenseError;

                const totalDeducted = expensesToInsert.reduce(
                    (sum, row) => sum + Math.abs(Number(row.amount) || 0),
                    0
                );
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'SALARY',
                    description: `Processed ₱${totalDeducted.toFixed(2)} in automated debt deductions for ${cleanEmpName || 'Staff'}`,
                });
            }
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['salary-records'] });
            queryClient.invalidateQueries({ queryKey: ['debts'] });
            queryClient.invalidateQueries({ queryKey: ['debt-additions'] });
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}