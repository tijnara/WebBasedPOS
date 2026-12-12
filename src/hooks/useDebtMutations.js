// src/hooks/useDebtMutations.js
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { useCreateDebt, useCreateDebtPayment } from './useDebts';
import { useCreateExpense } from './useExpenses';
import { logActivity } from './useActivityLogs';
import { getManilaDateStr, formatManilaDisplayDate } from './useDebtLedger';

const DEMO_STORE_ID = 900001;

function isLiveDemo(userObj, isDemoProp = false) {
    const storeUser = useStore.getState()?.user;
    return Boolean(
        isDemoProp ||
        userObj?.isDemo ||
        storeUser?.isDemo ||
        Number(userObj?.store_id) === DEMO_STORE_ID ||
        Number(storeUser?.store_id) === DEMO_STORE_ID
    );
}

function resolveValidStoreId(userObj) {
    const parsed = Number(userObj?.store_id);
    return Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID ? parsed : null;
}

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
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

async function assertDebtBelongsToStore(debtId, storeId) {
    const numericDebtId = parseInt(debtId, 10);
    if (Number.isNaN(numericDebtId) || !storeId) {
        throw new Error('Invalid debt account or store context.');
    }

    const { data, error } = await supabase
        .from('debts')
        .select('id')
        .eq('id', numericDebtId)
        .eq('store_id', storeId)
        .maybeSingle();

    if (error) {
        if (isMissingStoreIdColumnError(error) && storeId === 1) {
            const fallback = await supabase
                .from('debts')
                .select('id')
                .eq('id', numericDebtId)
                .maybeSingle();
            if (fallback.error || !fallback.data) {
                throw new Error('Debt account not found.');
            }
            return numericDebtId;
        }
        throw error;
    }

    if (!data) {
        throw new Error('Debt account does not belong to your store.');
    }

    return numericDebtId;
}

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

async function recordSalesDeduction({ storeId, staffId, amount, dateStr, description }) {
    if (isLiveDemo()) {
        throw new Error('Demo Mode is read-only. Sales deductions are not recorded.');
    }

    const resolvedStoreId = Number(storeId);
    if (!Number.isFinite(resolvedStoreId) || resolvedStoreId <= 0 || resolvedStoreId === DEMO_STORE_ID) {
        throw new Error('A valid store_id is required to record a sales deduction.');
    }

    const numericAmount = Math.abs(currency(amount).value);
    if (!numericAmount) return;

    const cleanDate = String(dateStr || getManilaDateStr()).slice(0, 10);
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
        ? new Date(`${cleanDate}T12:00:00+08:00`).toISOString()
        : new Date().toISOString();
    const negativeAmount = -numericAmount;

    const candidates = [
        {
            store_id: resolvedStoreId,
            saletimestamp: isoDate,
            totalamount: negativeAmount,
            customerid: null,
            customername: description || 'Debt Deduction',
            paymentmethod: 'Debt Deduction',
            amountreceived: negativeAmount,
            changegiven: 0,
            status: 'Completed',
            created_by: toNumericUserId(staffId),
        },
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
    ];

    for (const row of candidates) {
        const { error } = await supabase.from('sales').insert([row]);
        if (!error) return;
        const msg = String(error.message || '');
        const isSchemaMismatch =
            error.code === 'PGRST204' ||
            error.code === '42703' ||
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

    const guardWritableAdmin = () => {
        const liveUser = useStore.getState()?.user || user;
        if (isLiveDemo(liveUser, isDemo)) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Debt transactions and ledger edits are disabled in Demo Mode.',
                variant: 'warning',
            });
            return null;
        }
        if (!isAdmin || !isSameStoreAdmin(liveUser)) {
            addToast({
                title: 'Admin Only',
                description: 'Only store administrators can modify debt records.',
                variant: 'destructive',
            });
            return null;
        }
        const storeId = resolveValidStoreId(liveUser);
        if (!storeId) {
            addToast({
                title: 'Invalid Store Session',
                description: 'A valid store workspace is required.',
                variant: 'destructive',
            });
            return null;
        }
        return { liveUser, storeId };
    };

    const updateDebtRowScoped = async (debtId, fields, storeId) => {
        const res = await supabase
            .from('debts')
            .update(fields)
            .eq('id', debtId)
            .eq('store_id', storeId);

        if (res.error && isMissingStoreIdColumnError(res.error) && storeId === 1) {
            return supabase.from('debts').update(fields).eq('id', debtId);
        }
        return res;
    };

    const applyAccountingSideEffects = async ({
                                                  storeId,
                                                  staffId,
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
        if (isLiveDemo(user, isDemo)) return { applied: false };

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
                store_id: storeId,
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
                storeId,
                staffId,
                amount: effectiveAmount,
                dateStr: cleanDate,
                description: `Debt Deduction (${frequency}) - ${description || 'Account'}`,
            });
            queryClient?.invalidateQueries({ queryKey: ['sales'] });
            queryClient?.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient?.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient?.invalidateQueries({ queryKey: ['dashboard'] });
        }

        return { applied: true, amount: effectiveAmount };
    };

    const handleCreateDebt = async (payload) => {
        const ctx = guardWritableAdmin();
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

                const previousTotalAmount = currency(
                    existingActiveDebt.total_debt_amount || 0
                ).value;
                const previousRemaining = currency(existingActiveDebt.remainingDebt || 0).value;
                const newTotalDebtAmount = currency(previousTotalAmount).add(addedAmount).value;
                const newRemainingBalance = currency(previousRemaining).add(addedAmount).value;

                await recordDebtAdditionRow({
                    debtRecordForBaseline: existingActiveDebt,
                    debtId: existingActiveDebt.id,
                    amountAdded: addedAmount,
                    dateIncurred: effectiveDateStr,
                    reason:
                        String(payload.description || '').trim() || 'Additional Cash Advance',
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
                    updateFields.weekly_payment_amount = currency(
                        payload.weekly_payment_amount
                    ).value;
                }
                if (payload.frequency) {
                    updateFields.frequency = payload.frequency;
                }
                if (!existingActiveDebt.employee_id && payload.employee_id) {
                    updateFields.employee_id = Number(payload.employee_id);
                }

                const { error } = await updateDebtRowScoped(
                    existingActiveDebt.id,
                    updateFields,
                    storeId
                );

                if (error) {
                    const { error: fallbackErr } = await updateDebtRowScoped(
                        existingActiveDebt.id,
                        {
                            total_debt_amount: newTotalDebtAmount,
                            debt_date: effectiveDateStr,
                            ...(updateFields.weekly_payment_amount !== undefined
                                ? { weekly_payment_amount: updateFields.weekly_payment_amount }
                                : {}),
                            ...(updateFields.frequency
                                ? { frequency: updateFields.frequency }
                                : {}),
                        },
                        storeId
                    );
                    if (fallbackErr) throw fallbackErr;
                }

                await applyAccountingSideEffects({
                    storeId,
                    staffId: liveUser?.id,
                    debtId: existingActiveDebt.id,
                    amount: addedAmount,
                    installmentAmount:
                        payload.weekly_payment_amount ??
                        existingActiveDebt.weekly_payment_amount,
                    frequency: payload.frequency || existingActiveDebt.frequency || 'Weekly',
                    deductionDay:
                        payload.deduction_day || existingActiveDebt.deduction_day || '',
                    dateStr: effectiveDateStr,
                    description:
                        existingActiveDebt.resolvedEmployeeName ||
                        existingActiveDebt.description,
                    postToExpense,
                    deductSales,
                    recordPaymentEntry: true,
                });

                const empLabel =
                    existingActiveDebt.resolvedEmployeeName ||
                    (payload.employee_id
                        ? employeeById[String(payload.employee_id)]?.name
                        : null) ||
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
                    reason:
                        String(payload.description || '').trim() || 'Initial Debt / Advance',
                });
            }

            await applyAccountingSideEffects({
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
        const ctx = guardWritableAdmin();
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
                const manilaExpenseIso = /^\d{4}-\d{2}-\d{2}$/.test(cleanDateStr)
                    ? new Date(`${cleanDateStr}T12:00:00+08:00`).toISOString()
                    : new Date(date).toISOString();

                await createExpenseMutation.mutateAsync({
                    store_id: storeId,
                    expense_date: manilaExpenseIso,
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
            addToast({
                title: 'Payment Error',
                description: error.message,
                variant: 'destructive',
            });
        } finally {
            setIsSubmittingPayment(false);
        }
    };

    const handleUpdateDebt = async (updatedDebt) => {
        const ctx = guardWritableAdmin();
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

            const { error } = await updateDebtRowScoped(
                numericDebtId,
                extendedPayload,
                storeId
            );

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
                        date_incurred: String(
                            updatedDebt.debt_date || getManilaDateStr()
                        ).slice(0, 10),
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
                await applyAccountingSideEffects({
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
                        Boolean(updatedDebt.auto_post_expense) &&
                        (!prevDebt?.auto_post_expense || diff > 0),
                    deductSales:
                        Boolean(updatedDebt.deduct_from_sales) &&
                        (!prevDebt?.deduct_from_sales || diff > 0),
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
            addToast({
                title: 'Update Error',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsUpdatingDebt(false);
        }
    };

    const handleDeleteDebt = async (debt) => {
        const ctx = guardWritableAdmin();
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
            addToast({
                title: 'Delete Error',
                description: err.message,
                variant: 'destructive',
            });
        }
    };

    const handleAdminCreateLedgerEntry = async (e) => {
        e.preventDefault();
        if (!historyModalTarget || !ledgerAddMode) return;
        const ctx = guardWritableAdmin();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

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
            const numericDebtId = await assertDebtBelongsToStore(
                historyModalTarget.id,
                storeId
            );

            if (ledgerAddMode === 'DEBT_ADDED') {
                await recordDebtAdditionRow({
                    debtRecordForBaseline: historyModalTarget,
                    debtId: numericDebtId,
                    amountAdded: numericAmt,
                    dateIncurred: cleanDate,
                    reason: String(ledgerNewReason || '').trim() || 'Additional Cash Advance',
                });
                const updatedTotal = await syncParentDebtTotalFromAdditions(numericDebtId);

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin added ₱${numericAmt.toFixed(2)} loan entry to "${historyModalTarget.resolvedEmployeeName || historyModalTarget.description}" (#${numericDebtId}). Total Incurred: ₱${updatedTotal.toFixed(2)}`,
                });

                addToast({
                    title: 'Debt Entry Added',
                    description: `Added +₱${numericAmt.toFixed(2)} to history and updated balance.`,
                    variant: 'success',
                });
            } else {
                await createPaymentMutation.mutateAsync({
                    debt_id: numericDebtId,
                    amount_paid: numericAmt,
                    date_paid: cleanDate,
                });

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin recorded ₱${numericAmt.toFixed(2)} payment in ledger for "${historyModalTarget.resolvedEmployeeName || historyModalTarget.description}" (#${numericDebtId})`,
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
        if (!historyModalTarget || !editingLedgerEvent) return;
        const ctx = guardWritableAdmin();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

        const numericAmt = currency(editingLedgerEvent.amount).value;
        if (numericAmt <= 0) {
            return addToast({
                title: 'Invalid Amount',
                description: 'Amount must be greater than ₱0.00.',
                variant: 'destructive',
            });
        }
        const cleanDate = String(editingLedgerEvent.eventDate || getManilaDateStr()).slice(
            0,
            10
        );

        setIsLedgerMutating(true);
        try {
            const numericDebtId = await assertDebtBelongsToStore(
                historyModalTarget.id,
                storeId
            );

            if (editingLedgerEvent.entryType === 'DEBT_ADDED') {
                if (editingLedgerEvent.isSyntheticInitial) {
                    const { error } = await supabase.from('debt_additions').insert([
                        {
                            debt_id: numericDebtId,
                            date_incurred: cleanDate,
                            amount_added: numericAmt,
                            reason:
                                String(editingLedgerEvent.note || '').trim() ||
                                'Initial Debt Balance',
                            created_by: toNumericUserId(liveUser?.id),
                        },
                    ]);
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('debt_additions')
                        .update({
                            date_incurred: cleanDate,
                            amount_added: numericAmt,
                            reason:
                                String(editingLedgerEvent.note || '').trim() || 'Cash Advance',
                        })
                        .eq('id', editingLedgerEvent.rawId)
                        .eq('debt_id', numericDebtId);
                    if (error) throw error;
                }

                const newTotal = await syncParentDebtTotalFromAdditions(numericDebtId);

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin updated loan history entry on account #${numericDebtId} to ₱${numericAmt.toFixed(2)} (${cleanDate}). New Total Incurred: ₱${newTotal.toFixed(2)}`,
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
                    .eq('id', editingLedgerEvent.rawId)
                    .eq('debt_id', numericDebtId);
                if (error) throw error;

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin updated payment entry #${editingLedgerEvent.rawId} on account #${numericDebtId} to ₱${numericAmt.toFixed(2)} (${cleanDate})`,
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
            addToast({
                title: 'Update Failed',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLedgerMutating(false);
        }
    };

    const handleAdminDeleteLedgerEvent = async (ev) => {
        if (!historyModalTarget) return;
        const ctx = guardWritableAdmin();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

        const label =
            ev.entryType === 'DEBT_ADDED' ? 'debt incurred entry' : 'payment entry';
        if (
            !window.confirm(
                `Delete this ${label} of ₱${Number(ev.amount).toFixed(2)} (${formatManilaDisplayDate(ev.eventDate)})? The account balance will update automatically.`
            )
        ) {
            return;
        }

        setIsLedgerMutating(true);
        try {
            const numericDebtId = await assertDebtBelongsToStore(
                historyModalTarget.id,
                storeId
            );

            if (ev.entryType === 'DEBT_ADDED') {
                if (ev.isSyntheticInitial) {
                    const { error } = await updateDebtRowScoped(
                        numericDebtId,
                        { total_debt_amount: 0 },
                        storeId
                    );
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('debt_additions')
                        .delete()
                        .eq('id', ev.rawId)
                        .eq('debt_id', numericDebtId);
                    if (error) throw error;

                    await syncParentDebtTotalFromAdditions(numericDebtId);
                }

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'DEBT',
                    description: `Admin deleted ₱${Number(ev.amount).toFixed(2)} loan entry from account #${numericDebtId}`,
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
                    .eq('id', ev.rawId)
                    .eq('debt_id', numericDebtId);
                if (error) throw error;

                await logActivity({
                    user: { ...liveUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'DEBT',
                    description: `Admin deleted ₱${Number(ev.amount).toFixed(2)} payment entry from account #${numericDebtId}`,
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
            addToast({
                title: 'Delete Failed',
                description: err.message,
                variant: 'destructive',
            });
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