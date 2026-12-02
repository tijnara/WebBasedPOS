// src/components/pages/DebtManagementPage.jsx
import React, { useState, useMemo, useEffect } from 'react';
import Head from 'next/head';
import { useDebts, useCreateDebt, useCreateDebtPayment } from '../../hooks/useDebts';
import { useCreateExpense } from '../../hooks/useExpenses';
import { useEmployees } from '../../hooks/useEmployees';
import { logActivity } from '../../hooks/useActivityLogs';
import { useStore } from '../../store/useStore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import currency from 'currency.js';
import { Landmark, Users, History } from 'lucide-react';
import { Card, CardContent } from '../ui';

import DebtMetricsCards from '../debts/DebtMetricsCards';
import CompanyDebtForm from '../debts/CompanyDebtForm';
import EmployeeDebtForm from '../debts/EmployeeDebtForm';
import DebtRegistryTable from '../debts/DebtRegistryTable';
import DebtPaymentModal from '../debts/DebtPaymentModal';
import EditDebtModal from '../debts/EditDebtModal';
import DebtLedgerHistoryModal from '../debts/DebtLedgerHistoryModal';
import DebtManagementTour from '../debts/DebtManagementTour';
import {
    getManilaDateStr,
    formatManilaDisplayDate,
    normalizeName,
    computeDebtMetrics,
    buildProcessedDebts,
} from '../debts/debtLedgerUtils';

export default function DebtManagementPage() {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);
    const targetStoreId = Number(user?.store_id) || 1;
    const queryClient = useQueryClient?.() || null;

    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        const roleStr = String(user?.role?.name || user?.role || '').trim().toLowerCase();
        return (
            roleStr === 'admin' ||
            roleStr === 'administrator' ||
            roleStr === 'superadmin' ||
            Boolean(user?.is_admin) ||
            Boolean(user?.isAdmin)
        );
    }, [user]);

    const [activeTab, setActiveTab] = useState('company');
    const [statusFilter, setStatusFilter] = useState('active');

    const { data: debts = [], isLoading, refetch } = useDebts();
    const { data: employees = [] } = useEmployees();

    const { data: debtAdditions = [], refetch: refetchAdditions } = useQuery({
        queryKey: ['debt-additions', targetStoreId, isDemo],
        enabled: Boolean(user),
        queryFn: async () => {
            if (isDemo) return [];
            let query = supabase
                .from('debt_additions')
                .select(
                    'id, debt_id, date_incurred, amount_added, reason, created_by, created_at, creator:created_by(name)'
                )
                .order('date_incurred', { ascending: false })
                .order('id', { ascending: false });

            if (targetStoreId !== 1) {
                query = query.eq('store_id', targetStoreId);
            }

            const { data, error } = await query;
            if (error && String(error.message || '').includes('store_id')) {
                const { data: fallbackData, error: fallbackErr } = await supabase
                    .from('debt_additions')
                    .select(
                        'id, debt_id, date_incurred, amount_added, reason, created_by, created_at, creator:created_by(name)'
                    )
                    .order('date_incurred', { ascending: false })
                    .order('id', { ascending: false });
                if (fallbackErr) return [];
                return fallbackData || [];
            }

            if (error) {
                console.warn('debt_additions lookup skipped:', error.message);
                return [];
            }
            return data || [];
        },
    });

    const createDebtMutation = useCreateDebt();
    const createPaymentMutation = useCreateDebtPayment();
    const createExpenseMutation = useCreateExpense();

    const [paymentModalTarget, setPaymentModalTarget] = useState(null);
    const [editingDebt, setEditingDebt] = useState(null);
    const [historyModalDebtId, setHistoryModalDebtId] = useState(null);
    const [isUpdatingDebt, setIsUpdatingDebt] = useState(false);
    const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
    const [isConsolidatingDebt, setIsConsolidatingDebt] = useState(false);

    const [ledgerAddMode, setLedgerAddMode] = useState(null);
    const [ledgerNewDate, setLedgerNewDate] = useState(getManilaDateStr);
    const [ledgerNewAmount, setLedgerNewAmount] = useState('');
    const [ledgerNewReason, setLedgerNewReason] = useState('');
    const [editingLedgerEvent, setEditingLedgerEvent] = useState(null);
    const [isLedgerMutating, setIsLedgerMutating] = useState(false);

    const employeeById = useMemo(() => {
        const map = {};
        (employees || []).forEach((emp) => {
            if (emp?.id !== undefined && emp?.id !== null) {
                map[String(emp.id)] = emp;
            }
        });
        return map;
    }, [employees]);

    const additionsByDebtId = useMemo(() => {
        const map = {};
        (debtAdditions || []).forEach((item) => {
            const key = String(item.debt_id);
            if (!map[key]) map[key] = [];
            map[key].push(item);
        });
        return map;
    }, [debtAdditions]);

    const { companyDebts, employeeDebts } = useMemo(
        () => buildProcessedDebts(debts, additionsByDebtId, employeeById),
        [debts, additionsByDebtId, employeeById]
    );

    const historyModalTarget = useMemo(() => {
        if (!historyModalDebtId) return null;
        return (
            [...employeeDebts, ...companyDebts].find(
                (d) => String(d.id) === String(historyModalDebtId)
            ) || null
        );
    }, [historyModalDebtId, employeeDebts, companyDebts]);

    const companyMetrics = useMemo(() => computeDebtMetrics(companyDebts), [companyDebts]);
    const employeeMetrics = useMemo(() => computeDebtMetrics(employeeDebts), [employeeDebts]);
    const currentMetrics = activeTab === 'company' ? companyMetrics : employeeMetrics;

    const displayedDebts = useMemo(() => {
        const source = activeTab === 'company' ? companyDebts : employeeDebts;
        if (statusFilter === 'active') return source.filter((d) => d.remainingDebt > 0);
        if (statusFilter === 'cleared') return source.filter((d) => d.remainingDebt <= 0);
        return source;
    }, [activeTab, companyDebts, employeeDebts, statusFilter]);

    const invalidateAllDebtQueries = async () => {
        await Promise.all([
            refetch?.(),
            refetchAdditions?.(),
            queryClient?.invalidateQueries({ queryKey: ['debts'] }),
            queryClient?.invalidateQueries({ queryKey: ['debt-additions'] }),
            queryClient?.invalidateQueries({ queryKey: ['salary-records'] }),
            queryClient?.invalidateQueries({ queryKey: ['activity-logs'] }),
        ]);
    };

    const syncParentDebtTotalFromAdditions = async (debtId) => {
        const numericDebtId = parseInt(debtId, 10);
        const { data: rows, error } = await supabase
            .from('debt_additions')
            .select('amount_added, date_incurred')
            .eq('debt_id', numericDebtId)
            .order('date_incurred', { ascending: false })
            .order('id', { ascending: false });

        if (error) throw error;

        if (!rows || rows.length === 0) {
            const { error: updErr } = await supabase
                .from('debts')
                .update({ total_debt_amount: 0 })
                .eq('id', numericDebtId);
            if (updErr) throw updErr;
            return 0;
        }

        const newTotal = rows
            .reduce((sum, r) => sum.add(currency(r.amount_added)), currency(0))
            .value;
        const latestDate = rows[0]?.date_incurred || getManilaDateStr();

        const { error: updErr } = await supabase
            .from('debts')
            .update({
                total_debt_amount: newTotal,
                debt_date: latestDate,
            })
            .eq('id', numericDebtId);

        if (updErr) throw updErr;
        return newTotal;
    };

    const findExistingActiveEmployeeDebt = (payload) => {
        if (payload?.type !== 'employee') return null;

        const incomingEmpId = payload.employee_id ?? payload.employeeId ?? null;
        const matchedEmpRecord =
            incomingEmpId !== null && incomingEmpId !== undefined && incomingEmpId !== ''
                ? employeeById[String(incomingEmpId)]
                : null;

        const incomingEmpName = normalizeName(
            payload.employee_name ||
            payload.employeeName ||
            matchedEmpRecord?.name ||
            ''
        );

        const activeEmployeeDebts = employeeDebts.filter((d) => d.remainingDebt > 0);

        return (
            activeEmployeeDebts.find((d) => {
                if (
                    incomingEmpId !== null &&
                    incomingEmpId !== undefined &&
                    incomingEmpId !== '' &&
                    d.employee_id !== null &&
                    d.employee_id !== undefined &&
                    String(d.employee_id) === String(incomingEmpId)
                ) {
                    return true;
                }

                if (incomingEmpName) {
                    const debtEmpName = normalizeName(d.resolvedEmployeeName);
                    if (debtEmpName && debtEmpName === incomingEmpName) {
                        return true;
                    }

                    const descNorm = normalizeName(d.description);
                    if (
                        !d.employee_id &&
                        (descNorm === incomingEmpName ||
                            descNorm.startsWith(`${incomingEmpName} -`) ||
                            descNorm.startsWith(`${incomingEmpName}:`))
                    ) {
                        return true;
                    }
                }

                return false;
            }) || null
        );
    };

    const recordDebtAdditionRow = async ({
                                             debtRecordForBaseline = null,
                                             debtId,
                                             amountAdded,
                                             dateIncurred,
                                             reason,
                                         }) => {
        const numericDebtId = parseInt(debtId, 10);
        if (Number.isNaN(numericDebtId)) return;

        if (debtRecordForBaseline) {
            const existingRows = additionsByDebtId[String(numericDebtId)] || [];
            if (existingRows.length === 0 && Number(debtRecordForBaseline.total_debt_amount) > 0) {
                await supabase.from('debt_additions').insert([
                    {
                        debt_id: numericDebtId,
                        date_incurred: String(
                            debtRecordForBaseline.debt_date || getManilaDateStr()
                        ).slice(0, 10),
                        amount_added: currency(debtRecordForBaseline.total_debt_amount).value,
                        reason: debtRecordForBaseline.description || 'Initial Debt Balance',
                        created_by: user?.id || null,
                    },
                ]);
            }
        }

        const { error } = await supabase.from('debt_additions').insert([
            {
                debt_id: numericDebtId,
                date_incurred: String(dateIncurred || getManilaDateStr()).slice(0, 10),
                amount_added: currency(amountAdded).value,
                reason: reason || 'Cash Advance',
                created_by: user?.id || null,
            },
        ]);

        if (error) throw error;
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
                };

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

                const { error } = await supabase
                    .from('debts')
                    .update(updateFields)
                    .eq('id', existingActiveDebt.id);

                if (error) throw error;

                const empLabel =
                    existingActiveDebt.resolvedEmployeeName ||
                    (payload.employee_id
                        ? employeeById[String(payload.employee_id)]?.name
                        : null) ||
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
                    description: `+₱${addedAmount.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })} added to ${empLabel}'s debt history. New remaining balance: ₱${newRemainingBalance.toLocaleString(
                        'en-US',
                        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                    )}.`,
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
                    .eq('store_id', targetStoreId)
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

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'DEBT',
                description: `Logged ${
                    payload.type === 'company' ? 'company liability' : 'employee advance'
                }: "${payload.description}" (₱${addedAmount.toFixed(2)})`,
            });

            addToast({
                title: 'Success',
                description: `${
                    payload.type === 'company' ? 'Company liability' : 'Employee advance'
                } logged with history.`,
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
                description: `Recorded ₱${numericAmount.toFixed(2)} payment for "${
                    debt.description || `Account #${debt.id}`
                }"${shouldLogExpense ? ' (also logged to Expenses)' : ' (debt deduction only)'}`,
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

            const { error } = await supabase
                .from('debts')
                .update({
                    description: updatedDebt.description,
                    total_debt_amount: newTotal,
                    weekly_payment_amount: updatedDebt.weekly_payment_amount ?? 0,
                    frequency: updatedDebt.frequency,
                    debt_date: updatedDebt.debt_date,
                })
                .eq('id', updatedDebt.id);

            if (error) throw error;

            const existingRows = additionsByDebtId[String(updatedDebt.id)] || [];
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

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'DEBT',
                description: `Updated debt account #${updatedDebt.id}: "${updatedDebt.description}" (₱${newTotal.toFixed(2)})`,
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
                const updatedTotal = await syncParentDebtTotalFromAdditions(
                    historyModalTarget.id
                );

                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'DEBT',
                    description: `Admin added ₱${numericAmt.toFixed(2)} loan entry to "${
                        historyModalTarget.resolvedEmployeeName ||
                        historyModalTarget.description
                    }" (#${historyModalTarget.id}). Total Incurred: ₱${updatedTotal.toFixed(2)}`,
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
                    description: `Admin recorded ₱${numericAmount.toFixed(2)} payment in ledger for "${
                        historyModalTarget.resolvedEmployeeName ||
                        historyModalTarget.description
                    }" (#${historyModalTarget.id})`,
                });

                addToast({
                    title: 'Payment Entry Added',
                    description: `Recorded -₱${numericAmount.toFixed(2)} payment in history.`,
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
                            reason:
                                String(editingLedgerEvent.note || '').trim() ||
                                'Initial Debt Balance',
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
                            reason:
                                String(editingLedgerEvent.note || '').trim() || 'Cash Advance',
                        })
                        .eq('id', editingLedgerEvent.rawId);
                    if (error) throw error;
                }

                const newTotal = await syncParentDebtTotalFromAdditions(
                    historyModalTarget.id
                );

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

        const label =
            ev.entryType === 'DEBT_ADDED' ? 'debt incurred entry' : 'payment entry';
        if (
            !window.confirm(
                `Delete this ${label} of ₱${Number(ev.amount).toFixed(2)} (${formatManilaDisplayDate(
                    ev.eventDate
                )})? The account balance will update automatically.`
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

    const closeHistoryModal = () => {
        setHistoryModalDebtId(null);
        setLedgerAddMode(null);
        setEditingLedgerEvent(null);
    };

    const isFormSubmitting = createDebtMutation.isPending || isConsolidatingDebt;

    return (
        <div className="debt-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-6 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <Head>
                <title>Debt Management | GoodLedger</title>
            </Head>

            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.debt-page) .main,
                    .app:has(.debt-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.debt-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.debt-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                    .debt-page .grid.grid-cols-3 {
                        gap: 0.375rem !important;
                    }
                    .debt-page .grid.grid-cols-3 > div {
                        padding: 0.625rem !important;
                        border-radius: 0.75rem !important;
                    }
                    .debt-page .rounded-3xl {
                        border-radius: 0.875rem !important;
                    }
                }
                .debt-page .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .debt-page .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            color: 'var(--store-accent, #6abf45)',
                        }}
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border backdrop-blur-md flex items-center justify-center shrink-0 shadow-xs"
                    >
                        {activeTab === 'company' ? (
                            <Landmark className="w-5 h-5" />
                        ) : (
                            <Users className="w-5 h-5" />
                        )}
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                            {activeTab === 'company'
                                ? 'Company Debt Management'
                                : 'Employee Debt Management'}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {activeTab === 'company'
                                ? 'Log capital liabilities and track real-time amortization balances.'
                                : 'New advances stack onto existing balances while preserving a full editable Admin debt & payment history.'}
                        </p>
                    </div>
                </div>

                <div
                    id="tour-debt-switcher"
                    className="flex bg-white/55 dark:bg-slate-900/55 backdrop-blur-md p-1 rounded-xl sm:rounded-2xl w-full sm:w-auto border border-white/80 dark:border-white/12 shadow-xs"
                >
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('company');
                            setStatusFilter('active');
                        }}
                        className={`flex-1 sm:flex-initial px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
                            activeTab === 'company'
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        <Landmark
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: 'var(--store-accent, #6abf45)' }}
                        />
                        <span>Company ({companyMetrics.activeCount})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('employee');
                            setStatusFilter('active');
                        }}
                        className={`flex-1 sm:flex-initial px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
                            activeTab === 'employee'
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>Employees ({employeeMetrics.activeCount})</span>
                    </button>
                </div>
            </div>

            <div id="tour-debt-metrics">
                <DebtMetricsCards metrics={currentMetrics} activeTab={activeTab} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-6 items-start">
                {isAdmin && (
                    <div id="tour-debt-form" className="lg:col-span-4 space-y-2.5 sm:space-y-4">
                        {activeTab === 'company' ? (
                            <CompanyDebtForm
                                onSubmit={handleCreateDebt}
                                isSubmitting={isFormSubmitting}
                                isDemo={isDemo}
                            />
                        ) : (
                            <EmployeeDebtForm
                                employees={employees}
                                activeEmployeeDebts={employeeDebts.filter(
                                    (d) => d.remainingDebt > 0
                                )}
                                onSubmit={handleCreateDebt}
                                isSubmitting={isFormSubmitting}
                                isDemo={isDemo}
                            />
                        )}
                    </div>
                )}

                <div
                    className={`${
                        isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'
                    } space-y-2.5 sm:space-y-4`}
                >
                    <div
                        id="tour-debt-filters"
                        className="glass-panel flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl transition-colors"
                    >
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            {activeTab === 'company'
                                ? 'Company Liability Registry'
                                : 'Employee Liability Registry'}
                        </div>

                        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar py-0.5">
                            <button
                                type="button"
                                onClick={() => setStatusFilter('active')}
                                style={
                                    statusFilter === 'active'
                                        ? { backgroundColor: 'var(--store-accent, #6abf45)' }
                                        : undefined
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer select-none shrink-0 ${
                                    statusFilter === 'active'
                                        ? 'text-white shadow-xs'
                                        : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                                }`}
                            >
                                <span>Active</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                        statusFilter === 'active'
                                            ? 'bg-rose-500 text-white'
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                >
                                    {currentMetrics.activeCount}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('cleared')}
                                style={
                                    statusFilter === 'cleared'
                                        ? { backgroundColor: 'var(--store-accent, #6abf45)' }
                                        : undefined
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer select-none shrink-0 ${
                                    statusFilter === 'cleared'
                                        ? 'text-white shadow-xs'
                                        : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                                }`}
                            >
                                <span>Cleared</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                        statusFilter === 'cleared'
                                            ? 'bg-slate-900/25 text-white'
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                >
                                    {currentMetrics.clearedCount}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('all')}
                                style={
                                    statusFilter === 'all'
                                        ? { backgroundColor: 'var(--store-accent, #6abf45)' }
                                        : undefined
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer select-none shrink-0 ${
                                    statusFilter === 'all'
                                        ? 'text-white shadow-xs'
                                        : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                                }`}
                            >
                                All ({currentMetrics.totalCount})
                            </button>
                        </div>
                    </div>

                    {displayedDebts.length > 0 && (
                        <div
                            id="tour-debt-ledgers"
                            className="glass-panel p-2.5 sm:p-3 rounded-xl sm:rounded-2xl flex flex-wrap items-center gap-1.5"
                        >
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300 mr-1">
                                <History className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                    {isAdmin
                                        ? 'Manage Debt History Ledgers:'
                                        : 'Debt History Ledgers:'}
                                </span>
                            </span>
                            {displayedDebts.map((d) => {
                                const label =
                                    d.resolvedEmployeeName ||
                                    d.description ||
                                    `Account #${d.id}`;
                                return (
                                    <button
                                        key={`ledger-btn-${d.id}`}
                                        type="button"
                                        onClick={() => {
                                            setHistoryModalDebtId(d.id);
                                            setLedgerAddMode(null);
                                            setEditingLedgerEvent(null);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/65 dark:bg-slate-800/75 text-slate-800 dark:text-slate-200 border border-white/85 dark:border-white/12 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-2xs transition-colors cursor-pointer"
                                    >
                                        <span className="truncate max-w-[140px]">{label}</span>
                                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                                            {d.additionsCount}{' '}
                                            {d.additionsCount === 1 ? 'loan' : 'loans'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <Card
                        id="tour-debt-registry"
                        className="rounded-xl sm:rounded-2xl overflow-hidden transition-colors"
                    >
                        <CardContent className="p-0">
                            <DebtRegistryTable
                                data={displayedDebts}
                                isLoading={isLoading}
                                emptyMessage={
                                    statusFilter === 'active'
                                        ? 'No active debts found. All cleared!'
                                        : 'No debt records found.'
                                }
                                onPay={isAdmin ? setPaymentModalTarget : undefined}
                                onEdit={isAdmin ? setEditingDebt : undefined}
                                onDelete={isAdmin ? handleDeleteDebt : undefined}
                                onViewHistory={(debt) => {
                                    setHistoryModalDebtId(debt.id);
                                    setLedgerAddMode(null);
                                    setEditingLedgerEvent(null);
                                }}
                                isDemo={isDemo || !isAdmin}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>

            <DebtPaymentModal
                targetDebt={paymentModalTarget}
                isOpen={!!paymentModalTarget}
                onClose={() => setPaymentModalTarget(null)}
                onConfirm={handleConfirmPayment}
                isSubmitting={isSubmittingPayment}
            />

            <EditDebtModal
                debt={editingDebt}
                isOpen={!!editingDebt}
                onClose={() => setEditingDebt(null)}
                onSave={handleUpdateDebt}
                isUpdating={isUpdatingDebt}
            />

            <DebtLedgerHistoryModal
                mounted={mounted}
                target={historyModalTarget}
                isAdmin={isAdmin}
                isDemo={isDemo}
                onClose={closeHistoryModal}
                onEditParentDebt={(debt) => setEditingDebt(debt)}
                onDeleteParentDebt={handleDeleteDebt}
                ledgerAddMode={ledgerAddMode}
                onSetLedgerAddMode={setLedgerAddMode}
                ledgerNewDate={ledgerNewDate}
                onLedgerNewDateChange={setLedgerNewDate}
                ledgerNewAmount={ledgerNewAmount}
                onLedgerNewAmountChange={setLedgerNewAmount}
                ledgerNewReason={ledgerNewReason}
                onLedgerNewReasonChange={setLedgerNewReason}
                onCreateLedgerEntry={handleAdminCreateLedgerEntry}
                editingLedgerEvent={editingLedgerEvent}
                onSetEditingLedgerEvent={setEditingLedgerEvent}
                onSaveLedgerEdit={handleAdminSaveLedgerEdit}
                onDeleteLedgerEvent={handleAdminDeleteLedgerEvent}
                isLedgerMutating={isLedgerMutating}
            />

            <DebtManagementTour isDataLoading={isLoading} isAdmin={isAdmin} />
        </div>
    );
}