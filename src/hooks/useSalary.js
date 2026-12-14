// src/hooks/useSalary.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { toDate } from 'date-fns-tz';
import { logActivity } from './useActivityLogs';

const TIME_ZONE = 'Asia/Manila';

const toNum = (val) => {
    const n = currency(val ?? 0).value;
    return Number.isFinite(n) ? n : 0;
};

export function useSalaryRecords(startDate, endDate) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['salary-records', isDemo, startDate, endDate],
        queryFn: async () => {
            if (isDemo) return [];

            const startUTC = startDate
                ? toDate(`${startDate}T00:00:00`, { timeZone: TIME_ZONE }).toISOString()
                : null;
            const endUTC = endDate
                ? toDate(`${endDate}T23:59:59.999`, { timeZone: TIME_ZONE }).toISOString()
                : null;

            let query = supabase
                .from('expenses')
                .select('*')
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
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ employeeName, amount, description, date }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Recording salary payouts is disabled.');
            }

            const numericAmount = toNum(amount);

            const { error: expenseError } = await supabase.from('expenses').insert([
                {
                    amount: numericAmount,
                    category: 'Salary',
                    description: description || 'Salary Payout',
                    expense_date: date,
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

            const dateOnly = String(date || '').split('T')[0];
            const expensesToInsert = [];

            for (const ded of deductions) {
                const dedAmount = Math.abs(toNum(ded.amount));
                if (dedAmount <= 0) continue;

                const { error: paymentError } = await supabase
                    .from('debt_payments')
                    .insert([
                        {
                            debt_id: ded.debt_id,
                            amount_paid: dedAmount,
                            date_paid: dateOnly,
                        },
                    ]);

                if (paymentError) throw paymentError;

                expensesToInsert.push({
                    amount: -dedAmount,
                    category: 'Salary',
                    description: `Payroll Deduction - ${ded.description || 'Employee Debt'}`,
                    expense_date: date,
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