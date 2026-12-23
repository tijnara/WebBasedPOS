// src/hooks/useDebtLedgerMutations.js
import { useState } from 'react';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import { getManilaDateStr, formatManilaDisplayDate } from './useDebtLedger';
import {
    assertDebtBelongsToStore,
    guardWritableAdmin,
    toNumericUserId,
    updateDebtRowScoped,
} from '../utils/debtGuards';

export function useDebtLedgerMutations({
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
                                       }) {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const [isLedgerMutating, setIsLedgerMutating] = useState(false);

    const guard = () => guardWritableAdmin({ user, isAdmin, isDemo, addToast });

    const handleAdminCreateLedgerEntry = async (e) => {
        e.preventDefault();
        if (!historyModalTarget || !ledgerAddMode) return;
        const ctx = guard();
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
            const numericDebtId = await assertDebtBelongsToStore(historyModalTarget.id, storeId);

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
        const ctx = guard();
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
        const cleanDate = String(editingLedgerEvent.eventDate || getManilaDateStr()).slice(0, 10);

        setIsLedgerMutating(true);
        try {
            const numericDebtId = await assertDebtBelongsToStore(historyModalTarget.id, storeId);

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
        const ctx = guard();
        if (!ctx) return;
        const { liveUser, storeId } = ctx;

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
            const numericDebtId = await assertDebtBelongsToStore(historyModalTarget.id, storeId);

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
        isLedgerMutating,
        handleAdminCreateLedgerEntry,
        handleAdminSaveLedgerEdit,
        handleAdminDeleteLedgerEvent,
    };
}