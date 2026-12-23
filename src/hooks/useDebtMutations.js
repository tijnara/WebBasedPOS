// src/hooks/useDebtMutations.js
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { useCreateDebt, useCreateDebtPayment } from './useDebts';
import { useCreateExpense } from './useExpenses';
import { logActivity } from './useActivityLogs';
import { getManilaDateStr } from './useDebtLedger';
import {
    assertDebtBelongsToStore,
    guardWritableAdmin,
    isMissingStoreIdColumnError,
    updateDebtRowScoped,
} from '../utils/debtGuards';
import {
    applyAccountingSideEffects,
    toManilaMiddayIso,
} from '../utils/debtScheduleAccounting';
import { useDebtLedgerMutations } from './useDebtLedgerMutations';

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

    const guard = () => guardWritableAdmin({ user, isAdmin, isDemo, addToast });

    const runAccounting = (params) =>
        applyAccountingSideEffects({
            ...params,
            user,
            isDemo,
            createPaymentMutation,
            createExpenseMutation,
            queryClient,
            addToast,
        });

    const ledgerMutations = useDebtLedgerMutations({
        isAdmin,
        isDemo,
        historyModalTarget,
        ledgerAddMode,
        ledgerNewDate,
        ledgerNewAmount,
        ledgerNewReason,
        editingLedgerEvent,
        setLedgerAddMode,
        setLedgerNewAmount,
        setLedgerNewReason,
        setLedgerNewDate,
        setEditingLedgerEvent,
        createPaymentMutation,
        recordDebtAdditionRow,
        syncParentDebtTotalFromAdditions,
        invalidateAllDebtQueries,
    });

    const handleCreateDebt = async (payload) => {
        const ctx = guard();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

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
                await assertDebtBelongsToStore(existingActiveDebt.id, storeId);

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

                if (payload.payoff_weeks) updateFields.payoff_weeks = Number(payload.payoff_weeks);
                if (payload.deduction_day) updateFields.deduction_day = payload.deduction_day;
                if (
                    payload.weekly_payment_amount !== undefined &&
                    payload.weekly_payment_amount !== null &&
                    payload.weekly_payment_amount !== '' &&
                    Number(payload.weekly_payment_amount) > 0
                ) {
                    updateFields.weekly_payment_amount = currency(payload.weekly_payment_amount).value;
                }
                if (payload.frequency) updateFields.frequency = payload.frequency;
                if (!existingActiveDebt.employee_id && payload.employee_id) {
                    updateFields.employee_id = Number(payload.employee_id);
                }

                const { error } = await updateDebtRowScoped(existingActiveDebt.id, updateFields, storeId);
                if (error) {
                    const { error: fallbackErr } = await updateDebtRowScoped(
                        existingActiveDebt.id,
                        {
                            total_debt_amount: newTotalDebtAmount,
                            debt_date: effectiveDateStr,
                            ...(updateFields.weekly_payment_amount !== undefined
                                ? { weekly_payment_amount: updateFields.weekly_payment_amount }
                                : {}),
                            ...(updateFields.frequency ? { frequency: updateFields.frequency } : {}),
                        },
                        storeId
                    );
                    if (fallbackErr) throw fallbackErr;
                }

                await runAccounting({
                    storeId,
                    staffId: liveUser?.id,
                    debtId: existingActiveDebt.id,
                    amount: addedAmount,
                    installmentAmount:
                        payload.weekly_payment_amount ?? existingActiveDebt.weekly_payment_amount,
                    frequency: payload.frequency || existingActiveDebt.frequency || 'Weekly',
                    deductionDay: payload.deduction_day || existingActiveDebt.deduction_day || '',
                    dateStr: effectiveDateStr,
                    description:
                        existingActiveDebt.resolvedEmployeeName || existingActiveDebt.description,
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
                    user: { ...liveUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Added ₱${addedAmount.toFixed(2)} to ${empLabel}'s active debt (#${existingActiveDebt.id}) on ${effectiveDateStr}. Remaining balance: ₱${previousRemaining.toFixed(2)} to ₱${newRemainingBalance.toFixed(2)}`,
                });

                addToast({
                    title: 'Added to Existing Debt & History',
                    description: `+₱${addedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} added to ${empLabel}'s debt history. New remaining balance: ₱${newRemainingBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`,
                    variant: 'success',
                });

                await invalidateAllDebtQueries();
                return;
            }

            const createdDebt = await createDebtMutation.mutateAsync({
                ...payload,
                store_id: storeId,
            });

            let newDebtId =
                createdDebt?.id ?? (Array.isArray(createdDebt) ? createdDebt[0]?.id : null);

            if (!newDebtId) {
                let lookupQuery = supabase
                    .from('debts')
                    .select('id')
                    .eq('store_id', storeId)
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

            await runAccounting({
                storeId,
                staffId: liveUser?.id,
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
                user: { ...liveUser, store_id: storeId },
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
        const ctx = guard();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

        setIsSubmittingPayment(true);
        try {
            const numericDebtId = await assertDebtBelongsToStore(debt?.id, storeId);
            const numericAmount = currency(amount).value;
            if (numericAmount <= 0) {
                throw new Error('Payment amount must be greater than zero.');
            }
            const cleanDateStr = String(date || getManilaDateStr()).trim().slice(0, 10);

            await createPaymentMutation.mutateAsync({
                debt_id: numericDebtId,
                amount_paid: numericAmount,
                date_paid: cleanDateStr,
            });

            const isCompanyDebt = !debt.type || debt.type === 'company';
            const shouldLogExpense = isCompanyDebt && Boolean(recordToExpense);

            if (shouldLogExpense) {
                await createExpenseMutation.mutateAsync({
                    store_id: storeId,
                    expense_date: toManilaMiddayIso(cleanDateStr),
                    category: 'Debt Repayment',
                    description: `Debt Payment - ${debt.description || `Account #${numericDebtId}`}`,
                    amount: numericAmount,
                });
            }

            await logActivity({
                user: { ...liveUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Recorded ₱${numericAmount.toFixed(2)} payment for "${debt.description || `Account #${numericDebtId}`}"${shouldLogExpense ? ' (also logged to Expenses)' : ' (debt deduction only)'}`,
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
        const ctx = guard();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

        setIsUpdatingDebt(true);
        try {
            const numericDebtId = await assertDebtBelongsToStore(updatedDebt?.id, storeId);
            const newTotal = currency(updatedDebt.total_debt_amount || 0).value;
            const prevDebt = [...employeeDebts, ...companyDebts].find(
                (d) => String(d.id) === String(numericDebtId)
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

            const { error } = await updateDebtRowScoped(numericDebtId, extendedPayload, storeId);
            if (error) {
                const { error: fallbackErr } = await updateDebtRowScoped(
                    numericDebtId,
                    basePayload,
                    storeId
                );
                if (fallbackErr) throw fallbackErr;
            }

            const existingRows = additionsByDebtId[String(numericDebtId)] || [];
            if (existingRows.length === 1) {
                await supabase
                    .from('debt_additions')
                    .update({
                        amount_added: newTotal,
                        date_incurred: String(updatedDebt.debt_date || getManilaDateStr()).slice(0, 10),
                        reason: updatedDebt.description || existingRows[0].reason,
                    })
                    .eq('id', existingRows[0].id)
                    .eq('debt_id', numericDebtId);
            } else if (diff > 0) {
                await recordDebtAdditionRow({
                    debtRecordForBaseline: existingRows.length === 0 ? prevDebt : null,
                    debtId: numericDebtId,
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
                await runAccounting({
                    storeId,
                    staffId: liveUser?.id,
                    debtId: numericDebtId,
                    amount: accountingAmount,
                    installmentAmount: updatedDebt.weekly_payment_amount,
                    frequency: updatedDebt.frequency || 'Weekly',
                    deductionDay: updatedDebt.deduction_day || '',
                    dateStr: updatedDebt.debt_date || getManilaDateStr(),
                    description: updatedDebt.description,
                    postToExpense:
                        Boolean(updatedDebt.auto_post_expense) && (!prevDebt?.auto_post_expense || diff > 0),
                    deductSales:
                        Boolean(updatedDebt.deduct_from_sales) && (!prevDebt?.deduct_from_sales || diff > 0),
                    recordPaymentEntry: true,
                });
            }

            await logActivity({
                user: { ...liveUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Updated debt account #${numericDebtId}: "${updatedDebt.description}" (₱${newTotal.toFixed(2)}, ${updatedDebt.frequency || 'Weekly'}${updatedDebt.deduction_day && updatedDebt.frequency !== 'Daily' ? `, ${updatedDebt.deduction_day}` : ''}${updatedDebt.payoff_weeks ? `, ${updatedDebt.payoff_weeks} wks` : ''})`,
            });

            addToast({
                title: 'Updated',
                description: `Account #${numericDebtId} updated.`,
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
        const ctx = guard();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

        if (
            !window.confirm(
                `Are you sure you want to delete "${debt.description}" (#${debt.id})? All recorded debt history and payments will also be deleted.`
            )
        ) {
            return;
        }

        try {
            const numericDebtId = await assertDebtBelongsToStore(debt?.id, storeId);

            await supabase.from('debt_additions').delete().eq('debt_id', numericDebtId);
            await supabase.from('debt_payments').delete().eq('debt_id', numericDebtId);

            let delRes = await supabase
                .from('debts')
                .delete()
                .eq('id', numericDebtId)
                .eq('store_id', storeId);

            if (delRes.error && isMissingStoreIdColumnError(delRes.error) && storeId === 1) {
                delRes = await supabase.from('debts').delete().eq('id', numericDebtId);
            }
            if (delRes.error) throw delRes.error;

            await logActivity({
                user: { ...liveUser, store_id: storeId },
                action: 'DELETE',
                entity_type: 'DEBT',
                description: `Deleted debt account #${numericDebtId}: "${debt.description}"`,
            });

            addToast({
                title: 'Deleted',
                description: `Account #${numericDebtId} removed.`,
                variant: 'success',
            });
            await invalidateAllDebtQueries();
        } catch (err) {
            addToast({ title: 'Delete Error', description: err.message, variant: 'destructive' });
        }
    };

    return {
        isFormSubmitting: createDebtMutation.isPending || isConsolidatingDebt,
        isSubmittingPayment,
        isUpdatingDebt,
        isLedgerMutating: ledgerMutations.isLedgerMutating,
        handleCreateDebt,
        handleConfirmPayment,
        handleUpdateDebt,
        handleDeleteDebt,
        handleAdminCreateLedgerEntry: ledgerMutations.handleAdminCreateLedgerEntry,
        handleAdminSaveLedgerEdit: ledgerMutations.handleAdminSaveLedgerEdit,
        handleAdminDeleteLedgerEvent: ledgerMutations.handleAdminDeleteLedgerEvent,
    };
}