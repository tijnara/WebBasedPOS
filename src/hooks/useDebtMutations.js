// src/hooks/useDebtMutations.js
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { useCreateDebt, useCreateDebtPayment } from './useDebts';
import { useCreateExpense } from './useExpenses';
import { logActivity } from './useActivityLogs';
import { getManilaDateStr, formatManilaDisplayDate } from './useDebtLedger';

function getManilaWeekdayName(dateStr) {
    const clean = String(dateStr || getManilaDateStr()).slice(0, 10);
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(clean)
        ? new Date(`${clean}T12:00:00+08:00`)
        : new Date(clean);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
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
            timeZone: 'Asia/Manila',
            day: '2-digit',
        }).format(parsed)
    );
}

function isScheduleDueOnDate({ frequency = 'Weekly', deductionDay = '', dateStr }) {
    if (frequency === 'Daily') return true;

    if (frequency === 'Monthly') {
        const targetDay = Number(deductionDay);
        if (!targetDay) return true;
        return getManilaDayOfMonth(dateStr) === targetDay;
    }

    if (!deductionDay) return true;
    const targetWeekday = String(deductionDay).replace(/^Every\s+/i, '').trim().toLowerCase();
    const actualWeekday = getManilaWeekdayName(dateStr).trim().toLowerCase();
    return actualWeekday === targetWeekday;
}

async function recordSalesDeduction({ storeId, amount, dateStr, description }) {
    const numericAmount = Math.abs(currency(amount).value);
    if (!numericAmount) return;

    const cleanDate = String(dateStr || getManilaDateStr()).slice(0, 10);
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
        ? new Date(`${cleanDate}T12:00:00+08:00`).toISOString()
        : new Date().toISOString();
    const resolvedStoreId = Number(storeId) || 1;
    const negativeAmount = -numericAmount;

    const candidates = [
        {
            store_id: resolvedStoreId,
            total_amount: negativeAmount,
            amount: negativeAmount,
            sale_date: isoDate,
            created_at: isoDate,
            payment_method: 'Debt Deduction',
            notes: description,
        },
        {
            store_id: resolvedStoreId,
            total_amount: negativeAmount,
            created_at: isoDate,
            notes: description,
        },
        {
            store_id: resolvedStoreId,
            amount: negativeAmount,
            created_at: isoDate,
        },
    ];

    for (const row of candidates) {
        const { error } = await supabase.from('sales').insert([row]);
        if (!error) return;
        const msg = String(error.message || '');
        const isSchemaMismatch =
            error.code === 'PGRST204' ||
            msg.includes('schema cache') ||
            msg.includes('column') ||
            msg.includes('does not exist');
        if (!isSchemaMismatch) {
            throw error;
        }
    }
}

export function useDebtMutations({
                                     isAdmin,
                                     isDemo,
                                     employeeById,
                                     additionsByDebtId,
                                     companyDebts,
                                     employeeDebts,
                                     historyModalTarget,
                                     ledgerAddMode,
                                     ledgerNewDate,
                                     ledgerNewAmount,
                                     ledgerNewReason,
                                     editingLedgerEvent,
                                     setPaymentModalTarget,
                                     setEditingDebt,
                                     setLedgerAddMode,
                                     setLedgerNewAmount,
                                     setLedgerNewReason,
                                     setLedgerNewDate,
                                     setEditingLedgerEvent,
                                     invalidateAllDebtQueries,
                                     syncParentDebtTotalFromAdditions,
                                     findExistingActiveEmployeeDebt,
                                     recordDebtAdditionRow,
                                 }) {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const queryClient = useQueryClient?.() || null;

    const createDebtMutation = useCreateDebt();
    const createPaymentMutation = useCreateDebtPayment();
    const createExpenseMutation = useCreateExpense();

    const [isUpdatingDebt, setIsUpdatingDebt] = useState(false);
    const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
    const [isConsolidatingDebt, setIsConsolidatingDebt] = useState(false);
    const [isLedgerMutating, setIsLedgerMutating] = useState(false);

    const applyAccountingSideEffects = async ({
                                                  debtId = null,
                                                  amount,
                                                  installmentAmount = 0,
                                                  frequency = 'Weekly',
                                                  deductionDay = '',
                                                  dateStr,
                                                  description,
                                                  postToExpense,
                                                  deductSales,
                                                  recordPaymentEntry = false,
                                              }) => {
        const cleanDate = String(dateStr || getManilaDateStr()).slice(0, 10);
        const parsedInstallment = currency(installmentAmount).value;
        const fallbackAmount = currency(amount).value;
        const effectiveAmount = parsedInstallment > 0 ? parsedInstallment : fallbackAmount;

        if (effectiveAmount <= 0) return { applied: false };

        if (!isScheduleDueOnDate({ frequency, deductionDay, dateStr: cleanDate })) {
            const expectedLabel =
                frequency === 'Monthly'
                    ? `Day ${deductionDay}`
                    : deductionDay || frequency;
            const actualLabel =
                frequency === 'Monthly'
                    ? `Day ${getManilaDayOfMonth(cleanDate)}`
                    : getManilaWeekdayName(cleanDate);

            addToast({
                title: 'Schedule Day Mismatch',
                description: `Skipped auto-posting ₱${effectiveAmount.toFixed(2)} on ${cleanDate} (${actualLabel}) because this ${frequency} deduction is set for ${expectedLabel}.`,
                variant: 'warning',
            });
            return { applied: false };
        }

        const expenseIso = /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
            ? new Date(`${cleanDate}T12:00:00+08:00`).toISOString()
            : new Date().toISOString();

        if (recordPaymentEntry && debtId && (postToExpense || deductSales)) {
            await createPaymentMutation.mutateAsync({
                debt_id: parseInt(debtId, 10),
                amount_paid: effectiveAmount,
                date_paid: cleanDate,
            });
        }

        if (postToExpense) {
            await createExpenseMutation.mutateAsync({
                expense_date: expenseIso,
                category: 'Debt Repayment',
                description: `Debt (${frequency}) - ${description || 'Account'}`,
                amount: effectiveAmount,
            });
            queryClient?.invalidateQueries({ queryKey: ['expenses'] });
            queryClient?.invalidateQueries({ queryKey: ['expense-summary'] });
        }

        if (deductSales) {
            await recordSalesDeduction({
                storeId: user?.store_id,
                amount: effectiveAmount,
                dateStr: cleanDate,
                description: `Debt Deduction (${frequency}) - ${description || 'Account'}`,
            });
            queryClient?.invalidateQueries({ queryKey: ['sales'] });
            queryClient?.invalidateQueries({ queryKey: ['dashboard'] });
        }

        return { applied: true, amount: effectiveAmount };
    };

    const handleCreateDebt = async (payload) => {
        if (isDemo) {
            return addToast({
                title: 'Demo Mode',
                description: 'Adding records is disabled in demo mode.',
                variant: 'warning',
            });
        }
        if (!isAdmin) {
            return addToast({
                title: 'Admin Only',
                description: 'Only administrators can create or modify debt records.',
                variant: 'destructive',
            });
        }

        try {
            const addedAmount = currency(payload.total_debt_amount || 0).value;
            if (addedAmount <= 0) {
                return addToast({
                    title: 'Invalid Amount',
                    description: 'Debt amount must be greater than zero.',
                    variant: 'destructive',
                });
            }

            const effectiveDateStr = String(payload.debt_date || getManilaDateStr()).slice(0, 10);
            const postToExpense = Boolean(payload.auto_post_expense);
            const deductSales = Boolean(payload.deduct_from_sales);
            const existingActiveDebt = findExistingActiveEmployeeDebt(payload);

            if (existingActiveDebt) {
                setIsConsolidatingDebt(true);

                const previousTotalAmount = currency(existingActiveDebt.total_debt_amount || 0).value;
                const previousRemaining = currency(existingActiveDebt.remainingDebt || 0).value;
                const newTotalDebtAmount = currency(previousTotalAmount).add(addedAmount).value;
                const newRemainingBalance = currency(previousRemaining).add(addedAmount).value;

                await recordDebtAdditionRow({
                    debtRecordForBaseline: existingActiveDebt,
                    debtId: existingActiveDebt.id,
                    amountAdded: addedAmount,
                    dateIncurred: effectiveDateStr,
                    reason: String(payload.description || '').trim() || 'Additional Cash Advance',
                });

                const updateFields = {
                    total_debt_amount: newTotalDebtAmount,
                    debt_date: effectiveDateStr,
                    auto_post_expense: postToExpense,
                    deduct_from_sales: deductSales,
                };

                if (payload.payoff_weeks) {
                    updateFields.payoff_weeks = Number(payload.payoff_weeks);
                }

                if (payload.deduction_day) {
                    updateFields.deduction_day = payload.deduction_day;
                }

                if (
                    payload.weekly_payment_amount !== undefined &&
                    payload.weekly_payment_amount !== null &&
                    payload.weekly_payment_amount !== '' &&
                    Number(payload.weekly_payment_amount) > 0
                ) {
                    updateFields.weekly_payment_amount = currency(payload.weekly_payment_amount).value;
                }

                if (payload.frequency) {
                    updateFields.frequency = payload.frequency;
                }

                if (!existingActiveDebt.employee_id && payload.employee_id) {
                    updateFields.employee_id = Number(payload.employee_id);
                }

                const { error } = await supabase
                    .from('debts')
                    .update(updateFields)
                    .eq('id', existingActiveDebt.id);

                if (error) {
                    const { error: fallbackErr } = await supabase
                        .from('debts')
                        .update({
                            total_debt_amount: newTotalDebtAmount,
                            debt_date: effectiveDateStr,
                            ...(updateFields.weekly_payment_amount !== undefined
                                ? { weekly_payment_amount: updateFields.weekly_payment_amount }
                                : {}),
                            ...(updateFields.frequency ? { frequency: updateFields.frequency } : {}),
                        })
                        .eq('id', existingActiveDebt.id);
                    if (fallbackErr) throw fallbackErr;
                }

                await applyAccountingSideEffects({
                    debtId: existingActiveDebt.id,
                    amount: addedAmount,
                    installmentAmount: payload.weekly_payment_amount ?? existingActiveDebt.weekly_payment_amount,
                    frequency: payload.frequency || existingActiveDebt.frequency || 'Weekly',
                    deductionDay: payload.deduction_day || existingActiveDebt.deduction_day || '',
                    dateStr: effectiveDateStr,
                    description: existingActiveDebt.resolvedEmployeeName || existingActiveDebt.description,
                    postToExpense,
                    deductSales,
                    recordPaymentEntry: true,
                });

                const empLabel =
                    existingActiveDebt.resolvedEmployeeName ||
                    (payload.employee_id ? employeeById[String(payload.employee_id)]?.name : null) ||
                    existingActiveDebt.description ||
                    `Account #${existingActiveDebt.id}`;

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Added ₱${addedAmount.toFixed(2)} to ${empLabel}'s active debt (#${existingActiveDebt.id}) on ${effectiveDateStr}. Remaining balance: ₱${previousRemaining.toFixed(2)} → ₱${newRemainingBalance.toFixed(2)}`,
                });

                addToast({
                    title: 'Added to Existing Debt & History',
                    description: `+₱${addedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} added to ${empLabel}'s debt history. New remaining balance: ₱${newRemainingBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`,
                    variant: 'success',
                });

                await invalidateAllDebtQueries();
                return;
            }

            const createdDebt = await createDebtMutation.mutateAsync(payload);

            let newDebtId =
                createdDebt?.id ?? (Array.isArray(createdDebt) ? createdDebt[0]?.id : null);
            if (!newDebtId) {
                let lookupQuery = supabase
                    .from('debts')
                    .select('id')
                    .eq('type', payload.type || 'company')
                    .order('id', { ascending: false })
                    .limit(1);

                if (payload.employee_id) {
                    lookupQuery = lookupQuery.eq('employee_id', payload.employee_id);
                }

                const { data: latestRow } = await lookupQuery.maybeSingle();
                newDebtId = latestRow?.id || null;
            }

            if (newDebtId) {
                await recordDebtAdditionRow({
                    debtId: newDebtId,
                    amountAdded: addedAmount,
                    dateIncurred: effectiveDateStr,
                    reason: String(payload.description || '').trim() || 'Initial Debt / Advance',
                });
            }

            await applyAccountingSideEffects({
                debtId: newDebtId,
                amount: addedAmount,
                installmentAmount: payload.weekly_payment_amount,
                frequency: payload.frequency || 'Weekly',
                deductionDay: payload.deduction_day || '',
                dateStr: effectiveDateStr,
                description: payload.description,
                postToExpense,
                deductSales,
                recordPaymentEntry: true,
            });

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'DEBT',
                description: `Logged ${payload.type === 'company' ? 'company liability' : 'employee advance'}: "${payload.description}" (₱${addedAmount.toFixed(2)}, ${payload.frequency || 'Weekly'}${payload.deduction_day && payload.frequency !== 'Daily' ? `, ${payload.deduction_day}` : ''}${payload.payoff_weeks ? `, ${payload.payoff_weeks} wks` : ''})`,
            });

            addToast({
                title: 'Success',
                description: `${payload.type === 'company' ? 'Company liability' : 'Employee advance'} logged with history.`,
                variant: 'success',
            });

            await invalidateAllDebtQueries();
        } catch (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        } finally {
            setIsConsolidatingDebt(false);
        }
    };

    const handleConfirmPayment = async ({ debt, amount, date, recordToExpense = false }) => {
        if (isDemo) {
            return addToast({
                title: 'Demo Mode',
                description: 'Recording payments is disabled in demo mode.',
                variant: 'warning',
            });
        }
        if (!isAdmin) {
            return addToast({
                title: 'Admin Only',
                description: 'Only administrators can record debt payments.',
                variant: 'destructive',
            });
        }

        setIsSubmittingPayment(true);
        try {
            const numericAmount = currency(amount).value;
            const cleanDateStr = String(date || getManilaDateStr()).trim().slice(0, 10);

            await createPaymentMutation.mutateAsync({
                debt_id: parseInt(debt.id, 10),
                amount_paid: numericAmount,
                date_paid: cleanDateStr,
            });

            const isCompanyDebt = !debt.type || debt.type === 'company';
            const shouldLogExpense = isCompanyDebt && Boolean(recordToExpense);

            if (shouldLogExpense) {
                const manilaExpenseIso = /^\d{4}-\d{2}-\d{2}$/.test(cleanDateStr)
                    ? new Date(`${cleanDateStr}T12:00:00+08:00`).toISOString()
                    : date;

                await createExpenseMutation.mutateAsync({
                    expense_date: manilaExpenseIso,
                    category: 'Debt Repayment',
                    description: `Debt Payment - ${debt.description || `Account #${debt.id}`}`,
                    amount: numericAmount,
                });
            }

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Recorded ₱${numericAmount.toFixed(2)} payment for "${debt.description || `Account #${debt.id}`}"${shouldLogExpense ? ' (also logged to Expenses)' : ' (debt deduction only)'}`,
            });

            addToast({
                title: 'Payment Recorded',
                description: shouldLogExpense
                    ? `Deducted ₱${numericAmount.toFixed(2)} from ${debt.description} and recorded to Expenses.`
                    : `Deducted ₱${numericAmount.toFixed(2)} from ${debt.description}.`,
                variant: 'success',
            });

            setPaymentModalTarget(null);
            await invalidateAllDebtQueries();
            if (shouldLogExpense) {
                queryClient?.invalidateQueries({ queryKey: ['expenses'] });
                queryClient?.invalidateQueries({ queryKey: ['expense-summary'] });
            }
        } catch (error) {
            addToast({ title: 'Payment Error', description: error.message, variant: 'destructive' });
        } finally {
            setIsSubmittingPayment(false);
        }
    };

    const handleUpdateDebt = async (updatedDebt) => {
        if (isDemo) {
            return addToast({
                title: 'Demo Mode',
                description: 'Editing records is disabled in demo mode.',
                variant: 'warning',
            });
        }
        if (!isAdmin) {
            return addToast({
                title: 'Admin Only',
                description: 'Only administrators can edit debt accounts.',
                variant: 'destructive',
            });
        }

        setIsUpdatingDebt(true);
        try {
            const newTotal = currency(updatedDebt.total_debt_amount || 0).value;
            const prevDebt = [...employeeDebts, ...companyDebts].find(
                (d) => String(d.id) === String(updatedDebt.id)
            );
            const prevTotal = currency(prevDebt?.total_debt_amount || 0).value;
            const diff = currency(newTotal).subtract(prevTotal).value;

            const basePayload = {
                description: updatedDebt.description,
                total_debt_amount: newTotal,
                weekly_payment_amount: updatedDebt.weekly_payment_amount ?? 0,
                frequency: updatedDebt.frequency,
                debt_date: updatedDebt.debt_date,
            };

            const extendedPayload = {
                ...basePayload,
                payoff_weeks: updatedDebt.payoff_weeks ?? null,
                deduction_day: updatedDebt.deduction_day || null,
                auto_post_expense: Boolean(updatedDebt.auto_post_expense),
                deduct_from_sales: Boolean(updatedDebt.deduct_from_sales),
            };

            const { error } = await supabase
                .from('debts')
                .update(extendedPayload)
                .eq('id', updatedDebt.id);

            if (error) {
                const { error: fallbackErr } = await supabase
                    .from('debts')
                    .update(basePayload)
                    .eq('id', updatedDebt.id);
                if (fallbackErr) throw fallbackErr;
            }

            const existingRows = additionsByDebtId[String(updatedDebt.id)] || [];
            if (existingRows.length === 1) {
                await supabase
                    .from('debt_additions')
                    .update({
                        amount_added: newTotal,
                        date_incurred: String(updatedDebt.debt_date || getManilaDateStr()).slice(0, 10),
                        reason: updatedDebt.description || existingRows[0].reason,
                    })
                    .eq('id', existingRows[0].id);
            } else if (diff > 0) {
                await recordDebtAdditionRow({
                    debtRecordForBaseline: existingRows.length === 0 ? prevDebt : null,
                    debtId: updatedDebt.id,
                    amountAdded: diff,
                    dateIncurred: updatedDebt.debt_date || getManilaDateStr(),
                    reason: 'Admin Manual Balance Adjustment (+)',
                });
            }

            const accountingAmount = diff > 0 ? diff : newTotal;
            if (
                (updatedDebt.auto_post_expense && (!prevDebt?.auto_post_expense || diff > 0)) ||
                (updatedDebt.deduct_from_sales && (!prevDebt?.deduct_from_sales || diff > 0))
            ) {
                await applyAccountingSideEffects({
                    debtId: updatedDebt.id,
                    amount: accountingAmount,
                    installmentAmount: updatedDebt.weekly_payment_amount,
                    frequency: updatedDebt.frequency || 'Weekly',
                    deductionDay: updatedDebt.deduction_day || '',
                    dateStr: updatedDebt.debt_date || getManilaDateStr(),
                    description: updatedDebt.description,
                    postToExpense: Boolean(updatedDebt.auto_post_expense) && (!prevDebt?.auto_post_expense || diff > 0),
                    deductSales: Boolean(updatedDebt.deduct_from_sales) && (!prevDebt?.deduct_from_sales || diff > 0),
                    recordPaymentEntry: true,
                });
            }

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Updated debt account #${updatedDebt.id}: "${updatedDebt.description}" (₱${newTotal.toFixed(2)}, ${updatedDebt.frequency || 'Weekly'}${updatedDebt.deduction_day && updatedDebt.frequency !== 'Daily' ? `, ${updatedDebt.deduction_day}` : ''}${updatedDebt.payoff_weeks ? `, ${updatedDebt.payoff_weeks} wks` : ''})`,
            });

            addToast({
                title: 'Updated',
                description: `Account #${updatedDebt.id} updated.`,
                variant: 'success',
            });
            setEditingDebt(null);
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Update Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsUpdatingDebt(false);
        }
    };

    const handleDeleteDebt = async (debt) => {
        if (isDemo) {
            return addToast({
                title: 'Demo Mode',
                description: 'Deleting records is disabled in demo mode.',
                variant: 'warning',
            });
        }
        if (!isAdmin) {
            return addToast({
                title: 'Admin Only',
                description: 'Only administrators can delete debt accounts.',
                variant: 'destructive',
            });
        }
        if (
            !window.confirm(
                `Are you sure you want to delete "${debt.description}" (#${debt.id})? All recorded debt history and payments will also be deleted.`
            )
        ) {
            return;
        }

        try {
            await supabase.from('debt_additions').delete().eq('debt_id', debt.id);
            await supabase.from('debt_payments').delete().eq('debt_id', debt.id);
            const { error } = await supabase.from('debts').delete().eq('id', debt.id);
            if (error) throw error;

            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'DEBT',
                description: `Deleted debt account #${debt.id}: "${debt.description}"`,
            });

            addToast({
                title: 'Deleted',
                description: `Account #${debt.id} removed.`,
                variant: 'success',
            });
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Delete Error', description: err.message, variant: 'destructive' });
        }
    };

    const handleAdminCreateLedgerEntry = async (e) => {
        e.preventDefault();
        if (!historyModalTarget || !ledgerAddMode || isDemo || !isAdmin) return;

        const numericAmt = currency(ledgerNewAmount).value;
        if (numericAmt <= 0) {
            return addToast({
                title: 'Invalid Amount',
                description: 'Enter an amount greater than ₱0.00.',
                variant: 'destructive',
            });
        }

        const cleanDate = String(ledgerNewDate || getManilaDateStr()).slice(0, 10);
        setIsLedgerMutating(true);
        try {
            if (ledgerAddMode === 'DEBT_ADDED') {
                await recordDebtAdditionRow({
                    debtRecordForBaseline: historyModalTarget,
                    debtId: historyModalTarget.id,
                    amountAdded: numericAmt,
                    dateIncurred: cleanDate,
                    reason: String(ledgerNewReason || '').trim() || 'Additional Cash Advance',
                });
                const updatedTotal = await syncParentDebtTotalFromAdditions(historyModalTarget.id);

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin added ₱${numericAmt.toFixed(2)} loan entry to "${historyModalTarget.resolvedEmployeeName || historyModalTarget.description}" (#${historyModalTarget.id}). Total Incurred: ₱${updatedTotal.toFixed(2)}`,
                });

                addToast({
                    title: 'Debt Entry Added',
                    description: `Added +₱${numericAmt.toFixed(2)} to history and updated balance.`,
                    variant: 'success',
                });
            } else {
                await createPaymentMutation.mutateAsync({
                    debt_id: parseInt(historyModalTarget.id, 10),
                    amount_paid: numericAmt,
                    date_paid: cleanDate,
                });

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin recorded ₱${numericAmt.toFixed(2)} payment in ledger for "${historyModalTarget.resolvedEmployeeName || historyModalTarget.description}" (#${historyModalTarget.id})`,
                });

                addToast({
                    title: 'Payment Entry Added',
                    description: `Recorded -₱${numericAmt.toFixed(2)} payment in history.`,
                    variant: 'success',
                });
            }

            setLedgerAddMode(null);
            setLedgerNewAmount('');
            setLedgerNewReason('');
            setLedgerNewDate(getManilaDateStr());
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
        } finally {
            setIsLedgerMutating(false);
        }
    };

    const handleAdminSaveLedgerEdit = async () => {
        if (!historyModalTarget || !editingLedgerEvent || isDemo || !isAdmin) return;

        const numericAmt = currency(editingLedgerEvent.amount).value;
        if (numericAmt <= 0) {
            return addToast({
                title: 'Invalid Amount',
                description: 'Amount must be greater than ₱0.00.',
                variant: 'destructive',
            });
        }
        const cleanDate = String(editingLedgerEvent.eventDate || getManilaDateStr()).slice(0, 10);

        setIsLedgerMutating(true);
        try {
            if (editingLedgerEvent.entryType === 'DEBT_ADDED') {
                if (editingLedgerEvent.isSyntheticInitial) {
                    const { error } = await supabase.from('debt_additions').insert([
                        {
                            debt_id: parseInt(historyModalTarget.id, 10),
                            date_incurred: cleanDate,
                            amount_added: numericAmt,
                            reason: String(editingLedgerEvent.note || '').trim() || 'Initial Debt Balance',
                            created_by: user?.id || null,
                        },
                    ]);
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('debt_additions')
                        .update({
                            date_incurred: cleanDate,
                            amount_added: numericAmt,
                            reason: String(editingLedgerEvent.note || '').trim() || 'Cash Advance',
                        })
                        .eq('id', editingLedgerEvent.rawId);
                    if (error) throw error;
                }

                const newTotal = await syncParentDebtTotalFromAdditions(historyModalTarget.id);

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin updated loan history entry on account #${historyModalTarget.id} to ₱${numericAmt.toFixed(2)} (${cleanDate}). New Total Incurred: ₱${newTotal.toFixed(2)}`,
                });

                addToast({
                    title: 'Loan Entry Updated',
                    description: 'Debt history and balance recalculated.',
                    variant: 'success',
                });
            } else {
                const { error } = await supabase
                    .from('debt_payments')
                    .update({
                        date_paid: cleanDate,
                        amount_paid: numericAmt,
                    })
                    .eq('id', editingLedgerEvent.rawId);
                if (error) throw error;

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin updated payment entry #${editingLedgerEvent.rawId} on account #${historyModalTarget.id} to ₱${numericAmt.toFixed(2)} (${cleanDate})`,
                });

                addToast({
                    title: 'Payment Updated',
                    description: 'Payment history and remaining balance updated.',
                    variant: 'success',
                });
            }

            setEditingLedgerEvent(null);
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
        } finally {
            setIsLedgerMutating(false);
        }
    };

    const handleAdminDeleteLedgerEvent = async (ev) => {
        if (!historyModalTarget || isDemo || !isAdmin) return;

        const label = ev.entryType === 'DEBT_ADDED' ? 'debt incurred entry' : 'payment entry';
        if (
            !window.confirm(
                `Delete this ${label} of ₱${Number(ev.amount).toFixed(2)} (${formatManilaDisplayDate(ev.eventDate)})? The account balance will update automatically.`
            )
        ) {
            return;
        }

        setIsLedgerMutating(true);
        try {
            if (ev.entryType === 'DEBT_ADDED') {
                if (ev.isSyntheticInitial) {
                    await supabase
                        .from('debts')
                        .update({ total_debt_amount: 0 })
                        .eq('id', historyModalTarget.id);
                } else {
                    const { error } = await supabase
                        .from('debt_additions')
                        .delete()
                        .eq('id', ev.rawId);
                    if (error) throw error;

                    await syncParentDebtTotalFromAdditions(historyModalTarget.id);
                }

                await logActivity({
                    user,
                    action: 'DELETE',
                    entity_type: 'DEBT',
                    description: `Admin deleted ₱${Number(ev.amount).toFixed(2)} loan entry from account #${historyModalTarget.id}`,
                });

                addToast({
                    title: 'Loan Entry Deleted',
                    description: 'Removed loan entry and recalculated total debt.',
                    variant: 'success',
                });
            } else {
                const { error } = await supabase
                    .from('debt_payments')
                    .delete()
                    .eq('id', ev.rawId);
                if (error) throw error;

                await logActivity({
                    user,
                    action: 'DELETE',
                    entity_type: 'DEBT',
                    description: `Admin deleted ₱${Number(ev.amount).toFixed(2)} payment entry from account #${historyModalTarget.id}`,
                });

                addToast({
                    title: 'Payment Deleted',
                    description: 'Removed payment entry and updated remaining balance.',
                    variant: 'success',
                });
            }

            if (editingLedgerEvent?.uid === ev.uid) {
                setEditingLedgerEvent(null);
            }
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
        } finally {
            setIsLedgerMutating(false);
        }
    };

    return {
        isFormSubmitting: createDebtMutation.isPending || isConsolidatingDebt,
        isSubmittingPayment,
        isUpdatingDebt,
        isLedgerMutating,
        handleCreateDebt,
        handleConfirmPayment,
        handleUpdateDebt,
        handleDeleteDebt,
        handleAdminCreateLedgerEntry,
        handleAdminSaveLedgerEdit,
        handleAdminDeleteLedgerEvent,
    };
}