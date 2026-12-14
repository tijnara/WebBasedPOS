// src/hooks/useSalary.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { toDate } from 'date-fns-tz';
import { logActivity } from './useActivityLogs';

const TIME_ZONE = 'Asia/Manila';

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
        }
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

            const { error: expenseError } = await supabase.from('expenses').insert([
                {
                    amount: parseFloat(amount),
                    category: 'Salary',
                    description: description || 'Salary Payout',
                    expense_date: date,
                    created_by: user?.id || null,
                    employee_name: employeeName
                }
            ]);

            if (expenseError) throw expenseError;

            await supabase.from('employees').upsert(
                { name: employeeName, default_salary: parseFloat(amount) },
                { onConflict: 'name', ignoreDuplicates: true }
            );

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'SALARY',
                description: `Recorded salary payout of ₱${amount} for ${employeeName}`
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
                const { error: paymentError } = await supabase
                    .from('debt_payments')
                    .insert([
                        {
                            debt_id: ded.debt_id,
                            amount_paid: Number(ded.amount),
                            date_paid: dateOnly
                        }
                    ]);

                if (paymentError) throw paymentError;

                expensesToInsert.push({
                    amount: -Math.abs(Number(ded.amount)),
                    category: 'Salary',
                    description: `Payroll Deduction - ${ded.description || 'Employee Debt'}`,
                    expense_date: date,
                    created_by: user?.id || null,
                    employee_name: employeeName
                });
            }

            if (expensesToInsert.length > 0) {
                const { error: expenseError } = await supabase
                    .from('expenses')
                    .insert(expensesToInsert);

                if (expenseError) throw expenseError;

                const totalDeducted = deductions.reduce((sum, d) => sum + Number(d.amount), 0);
                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'SALARY',
                    description: `Processed ₱${totalDeducted.toFixed(2)} in automated debt deductions for ${employeeName}`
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