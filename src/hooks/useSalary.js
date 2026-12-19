// src/hooks/useSalary.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { toDate } from 'date-fns-tz';
import { logActivity } from './useActivityLogs';

const TIME_ZONE = 'Asia/Manila';

const toNum = (val) => {
    const n = currency(val ?? 0).value;
    return Number.isFinite(n) ? n : 0;
};

function addDaysToDateStr(dateStr, deltaDays) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().slice(0, 10);
}

function normalizeManilaExpenseDate(rawDate) {
    const str = String(rawDate || '').trim();
    if (!str) return new Date().toISOString();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        return toDate(`${str}T12:00:00`, { timeZone: TIME_ZONE }).toISOString();
    }
    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function buildDemoSalaryRecords(startDate, endDate) {
    const now = new Date();
    const d0 = format(now, 'yyyy-MM-dd');
    const d2 = format(subDays(now, 2), 'yyyy-MM-dd');
    const d7 = format(subDays(now, 7), 'yyyy-MM-dd');

    const rows = [
        {
            id: 'demo-sal-1',
            amount: 1200,
            category: 'Salary',
            description: 'Delivery Crew Daily Wage (Laois & Labrador Routes)',
            expense_date: `${d0}T17:00:00+08:00`,
            employee_name: 'Demo Staff (Read-Only)',
            dateStr: d0
        },
        {
            id: 'demo-sal-2',
            amount: -500,
            category: 'Salary',
            description: 'Payroll Deduction - Cash Advance Installment',
            expense_date: `${d2}T17:00:00+08:00`,
            employee_name: 'Demo Staff (Read-Only)',
            dateStr: d2
        },
        {
            id: 'demo-sal-3',
            amount: 2400,
            category: 'Salary',
            description: 'Station & Refill Bay Crew Weekly Payout',
            expense_date: `${d7}T17:00:00+08:00`,
            employee_name: 'Demo Staff (Read-Only)',
            dateStr: d7
        }
    ];

    return rows.filter((r) => {
        if (startDate && r.dateStr < startDate) return false;
        if (endDate && r.dateStr > endDate) return false;
        return true;
    });
}

export function useSalaryRecords(startDate, endDate) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['salary-records', isDemo, startDate, endDate],
        queryFn: async () => {
            if (isDemo) return buildDemoSalaryRecords(startDate, endDate);

            const startUTC = startDate
                ? toDate(`${startDate}T00:00:00`, { timeZone: TIME_ZONE }).toISOString()
                : null;
            const endExclusiveUTC = endDate
                ? toDate(`${addDaysToDateStr(endDate, 1)}T00:00:00`, { timeZone: TIME_ZONE }).toISOString()
                : null;

            let query = supabase
                .from('expenses')
                .select('*')
                .eq('category', 'Salary')
                .order('expense_date', { ascending: false });

            if (startUTC) query = query.gte('expense_date', startUTC);
            if (endExclusiveUTC) query = query.lt('expense_date', endExclusiveUTC);

            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        },
    });
}

export function useCreateSalary() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ employeeName, amount, description, date }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Recording salary payouts is disabled.');
            }

            const numericAmount = toNum(amount);
            const normalizedDate = normalizeManilaExpenseDate(date);

            const { error: expenseError } = await supabase.from('expenses').insert([
                {
                    amount: numericAmount,
                    category: 'Salary',
                    description: description || 'Salary Payout',
                    expense_date: normalizedDate,
                    created_by: user?.id || null,
                    employee_name: employeeName,
                },
            ]);

            if (expenseError) throw expenseError;

            await supabase.from('employees').upsert(
                { name: employeeName, default_salary: numericAmount },
                { onConflict: 'name', ignoreDuplicates: true }
            );

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'SALARY',
                description: `Recorded salary payout of ₱${numericAmount.toFixed(2)} for ${employeeName}`,
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['salary-records'] });
                queryClient.invalidateQueries({ queryKey: ['expenses'] });
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
                queryClient.invalidateQueries({ queryKey: ['employees'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useProcessDeductions() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ employeeName, date, deductions = [] }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Processing deductions is disabled.');
            }
            if (!deductions || deductions.length === 0) return;

            const normalizedDate = normalizeManilaExpenseDate(date);
            const dateOnly = normalizedDate.slice(0, 10);
            const expensesToInsert = [];

            for (const ded of deductions) {
                const dedAmount = Math.abs(toNum(ded.amount));
                if (dedAmount <= 0) continue;

                const paymentSyncKey = `payroll-deduction:${ded.debt_id}:${dateOnly}:${dedAmount.toFixed(2)}`;
                const paymentPayload = {
                    debt_id: ded.debt_id,
                    amount_paid: dedAmount,
                    date_paid: dateOnly,
                    sync_key: paymentSyncKey,
                };

                let { error: paymentError } = await supabase
                    .from('debt_payments')
                    .insert([paymentPayload]);

                if (paymentError && /sync_key/i.test(paymentError.message || '')) {
                    const { sync_key: _omit, ...fallbackPayment } = paymentPayload;
                    ({ error: paymentError } = await supabase
                        .from('debt_payments')
                        .insert([fallbackPayment]));
                }
                if (paymentError && paymentError.code !== '23505') {
                    throw paymentError;
                }

                expensesToInsert.push({
                    amount: -dedAmount,
                    category: 'Salary',
                    description: `Payroll Deduction - ${ded.description || 'Employee Debt'}`,
                    expense_date: normalizedDate,
                    created_by: user?.id || null,
                    employee_name: employeeName,
                });
            }

            if (expensesToInsert.length > 0) {
                const { error: expenseError } = await supabase
                    .from('expenses')
                    .insert(expensesToInsert);

                if (expenseError) throw expenseError;

                const totalDeducted = expensesToInsert.reduce(
                    (sum, row) => sum + Math.abs(toNum(row.amount)),
                    0
                );
                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'SALARY',
                    description: `Processed ₱${totalDeducted.toFixed(2)} in debt deductions for ${employeeName}`,
                });
            }
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['salary-records'] });
                queryClient.invalidateQueries({ queryKey: ['debts'] });
                queryClient.invalidateQueries({ queryKey: ['expenses'] });
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}