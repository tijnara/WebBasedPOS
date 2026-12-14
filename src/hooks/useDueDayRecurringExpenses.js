// src/hooks/useDueDayRecurringExpenses.js
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { getManilaDateStr } from './useDebtLedger';

const TIME_ZONE = 'Asia/Manila';

function getManilaWeekdayName(dateStr) {
    const clean = String(dateStr || getManilaDateStr()).slice(0, 10);
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(clean)
        ? new Date(`${clean}T12:00:00+08:00`)
        : new Date(clean);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        weekday: 'long',
    }).format(parsed);
}

function getManilaDayOfMonth(dateStr) {
    const clean = String(dateStr || getManilaDateStr()).slice(0, 10);
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(clean)
        ? new Date(`${clean}T12:00:00+08:00`)
        : new Date(clean);
    if (Number.isNaN(parsed.getTime())) return 0;
    return Number(
        new Intl.DateTimeFormat('en-CA', {
            timeZone: TIME_ZONE,
            day: '2-digit',
        }).format(parsed)
    );
}

function isDebtDueTodayManila(debt, todayManilaStr) {
    const freq = debt?.frequency || 'Weekly';
    const deductionDay = debt?.deduction_day || '';

    const debtStartStr = String(debt?.debt_date || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(debtStartStr) && debtStartStr > todayManilaStr) {
        return false;
    }

    if (freq === 'Daily') {
        return true;
    }

    if (freq === 'Monthly') {
        const targetDay = Number(deductionDay);
        if (!targetDay) return false;
        return getManilaDayOfMonth(todayManilaStr) === targetDay;
    }

    const targetWeekday = String(deductionDay).replace(/^Every\s+/i, '').trim().toLowerCase();
    if (!targetWeekday) return false;
    const actualWeekday = getManilaWeekdayName(todayManilaStr).trim().toLowerCase();
    return actualWeekday === targetWeekday;
}

export function useDueDayRecurringExpenses({
                                               debts = [],
                                               isAdmin = false,
                                               isDemo = false,
                                               onPosted,
                                           }) {
    const user = useStore((s) => s.user);
    const queryClient = useQueryClient?.() || null;
    const processedRunKeyRef = useRef(null);

    useEffect(() => {
        if (isDemo || !isAdmin || !Array.isArray(debts) || debts.length === 0) {
            return;
        }

        const todayManilaStr = getManilaDateStr();
        const eligibleDebts = debts.filter((debt) => {
            const hasAutoExpense = Boolean(debt?.auto_post_expense);
            const hasDeductSales = Boolean(debt?.deduct_from_sales);
            const remaining = currency(debt?.remainingDebt ?? debt?.total_debt_amount ?? 0).value;
            const installment = currency(debt?.weekly_payment_amount || 0).value;
            return (
                (hasAutoExpense || hasDeductSales) &&
                remaining > 0 &&
                installment > 0 &&
                isDebtDueTodayManila(debt, todayManilaStr)
            );
        });

        if (eligibleDebts.length === 0) {
            return;
        }

        const runKey = `${todayManilaStr}:${eligibleDebts
            .map(
                (d) =>
                    `${d.id}:${currency(d.weekly_payment_amount || 0).value}:${Boolean(d.auto_post_expense)}:${Boolean(d.deduct_from_sales)}`
            )
            .sort()
            .join(',')}`;

        if (processedRunKeyRef.current === runKey) {
            return;
        }
        processedRunKeyRef.current = runKey;

        let cancelled = false;

        const runDueDayPosting = async () => {
            const startOfDayIso = new Date(`${todayManilaStr}T00:00:00+08:00`).toISOString();
            const endOfDayIso = new Date(`${todayManilaStr}T23:59:59.999+08:00`).toISOString();
            const scheduledTimestampIso = new Date(`${todayManilaStr}T12:00:00+08:00`).toISOString();

            const needsExpenses = eligibleDebts.some((d) => Boolean(d?.auto_post_expense));
            const needsSales = eligibleDebts.some((d) => Boolean(d?.deduct_from_sales));

            let existingExpenseRows = [];
            if (needsExpenses) {
                const { data: todayExpenses, error: expenseLookupError } = await supabase
                    .from('expenses')
                    .select('id, description, amount, expense_date')
                    .gte('expense_date', startOfDayIso)
                    .lte('expense_date', endOfDayIso);

                if (expenseLookupError || cancelled) {
                    return;
                }
                existingExpenseRows = Array.isArray(todayExpenses) ? [...todayExpenses] : [];
            }

            let existingSalesRows = [];
            if (needsSales) {
                const { data: todaySales, error: salesLookupError } = await supabase
                    .from('sales')
                    .select('id, customername, totalamount, paymentmethod, saletimestamp')
                    .eq('paymentmethod', 'Debt Deduction')
                    .gte('saletimestamp', startOfDayIso)
                    .lte('saletimestamp', endOfDayIso);

                if (salesLookupError || cancelled) {
                    return;
                }
                existingSalesRows = Array.isArray(todaySales) ? [...todaySales] : [];
            }

            let expenseInsertedCount = 0;
            let salesInsertedCount = 0;

            for (const debt of eligibleDebts) {
                if (cancelled) return;

                const freq = debt.frequency || 'Weekly';
                const remaining = currency(debt.remainingDebt ?? debt.total_debt_amount ?? 0).value;
                const scheduledAmt = currency(debt.weekly_payment_amount || 0).value;
                const postAmount = Math.min(scheduledAmt, remaining);
                if (postAmount <= 0) continue;

                if (debt.auto_post_expense) {
                    const expectedDescription = `Debt (${freq}) - ${debt.description || 'Account'}`;
                    const alreadyPostedExpense = existingExpenseRows.some(
                        (row) =>
                            String(row?.description || '').trim() === expectedDescription &&
                            Math.abs(currency(row?.amount || 0).value - postAmount) < 0.01
                    );

                    if (!alreadyPostedExpense) {
                        const { error: insertExpenseError } = await supabase.from('expenses').insert([
                            {
                                expense_date: scheduledTimestampIso,
                                category: 'Debt Repayment',
                                description: expectedDescription,
                                amount: postAmount,
                                created_by: user?.id ?? null,
                            },
                        ]);

                        if (!insertExpenseError) {
                            expenseInsertedCount += 1;
                            existingExpenseRows.push({
                                description: expectedDescription,
                                amount: postAmount,
                                expense_date: scheduledTimestampIso,
                            });
                        }
                    }
                }

                if (debt.deduct_from_sales) {
                    const expectedCustomerName = `Debt Deduction (${freq}) - ${debt.description || 'Account'}`;
                    const expectedNegativeAmount = -Math.abs(postAmount);
                    const alreadyPostedSales = existingSalesRows.some(
                        (row) =>
                            String(row?.customername || '').trim() === expectedCustomerName &&
                            Math.abs(currency(row?.totalamount || 0).value - expectedNegativeAmount) <
                            0.01
                    );

                    if (!alreadyPostedSales) {
                        const { error: insertSalesError } = await supabase.from('sales').insert([
                            {
                                saletimestamp: scheduledTimestampIso,
                                totalamount: expectedNegativeAmount,
                                customername: expectedCustomerName,
                                paymentmethod: 'Debt Deduction',
                                status: 'Completed',
                                created_by: user?.id ?? null,
                            },
                        ]);

                        if (!insertSalesError) {
                            salesInsertedCount += 1;
                            existingSalesRows.push({
                                customername: expectedCustomerName,
                                totalamount: expectedNegativeAmount,
                                paymentmethod: 'Debt Deduction',
                                saletimestamp: scheduledTimestampIso,
                            });
                        }
                    }
                }
            }

            if (!cancelled && (expenseInsertedCount > 0 || salesInsertedCount > 0)) {
                if (expenseInsertedCount > 0) {
                    queryClient?.invalidateQueries({ queryKey: ['expenses'] });
                    queryClient?.invalidateQueries({ queryKey: ['expense-summary'] });
                }
                if (salesInsertedCount > 0) {
                    queryClient?.invalidateQueries({ queryKey: ['sales'] });
                    queryClient?.invalidateQueries({ queryKey: ['dashboard'] });
                }
                onPosted?.({
                    expenseCount: expenseInsertedCount,
                    salesCount: salesInsertedCount,
                    totalCount: expenseInsertedCount + salesInsertedCount,
                    manilaDateStr: todayManilaStr,
                });
            }
        };

        runDueDayPosting();

        return () => {
            cancelled = true;
        };
    }, [debts, isAdmin, isDemo, user?.id, queryClient, onPosted]);
}