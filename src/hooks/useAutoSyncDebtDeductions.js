// src/hooks/useAutoSyncDebtDeductions.js
import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { logActivity } from './useActivityLogs';
import { getManilaDateStr } from './useDebtLedger';

const STORAGE_PREFIX = 'seaside_debt_autosync_v1:';
const MANILA_TIME_ZONE = 'Asia/Manila';

export function getManilaCutoffWindow(dateStr) {
    const clean = String(dateStr || getManilaDateStr()).trim().slice(0, 10);
    const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const mm = String(month).padStart(2, '0');
    // UTC day 0 of next month avoids browser local-TZ drift
    const lastDay = String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0');

    if (day <= 15) {
        return {
            year,
            month,
            day,
            startStr: `${year}-${mm}-01`,
            endStr: `${year}-${mm}-15`,
            ordinal: year * 24 + month * 2 - 1,
        };
    }

    return {
        year,
        month,
        day,
        startStr: `${year}-${mm}-16`,
        endStr: `${year}-${mm}-${lastDay}`,
        ordinal: year * 24 + month * 2,
    };
}

function getScheduledDeductionForDebt(debt, remainingDebt, isNewInCurrentCutoff) {
    let scheduled = Number(debt?.weekly_payment_amount || 0);
    if (isNewInCurrentCutoff) {
        const payments = Array.isArray(debt?.debt_payments) ? debt.debt_payments : [];
        const lastPayment = payments[payments.length - 1];
        scheduled = Number(lastPayment?.amount_paid || 0);
    } else if (debt?.frequency === 'Weekly') {
        scheduled = scheduled * 2;
    }

    if (scheduled <= 0) {
        scheduled = remainingDebt;
    }

    return Math.max(0, Math.min(scheduled, remainingDebt));
}

function hasMarker(key) {
    if (typeof window === 'undefined') return false;
    try {
        return window.localStorage.getItem(`${STORAGE_PREFIX}${key}`) === '1';
    } catch {
        return false;
    }
}

function setMarker(key) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, '1');
    } catch {
        // Ignore storage restrictions
    }
}

function clearMarker(key) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch {
        // Ignore storage restrictions
    }
}

async function hasPaymentInCutoffWindow(debtId, startStr, endStr, fallbackPayments = []) {
    const inMemoryMatch = (fallbackPayments || []).some((p) => {
        const pId = p?.debt_id ?? p?.company_debt_id ?? p?.debtId;
        if (pId !== undefined && pId !== null && String(pId) !== String(debtId)) {
            return false;
        }
        const paidDate = String(p?.date_paid || '').slice(0, 10);
        return paidDate >= startStr && paidDate <= endStr && Number(p?.amount_paid || 0) > 0;
    });

    if (inMemoryMatch) return true;

    const numericDebtId = Number(debtId);
    if (!Number.isFinite(numericDebtId)) return false;

    const { data, error } = await supabase
        .from('debt_payments')
        .select('id, amount_paid, date_paid')
        .eq('debt_id', numericDebtId)
        .gte('date_paid', startStr)
        .lte('date_paid', endStr)
        .limit(1);

    if (error) throw error;
    return Array.isArray(data) && data.length > 0;
}

export function useAutoSyncDebtDeductions({
                                              debts = [],
                                              user = null,
                                              isAdmin = false,
                                              isFetching = false,
                                              queryClient = null,
                                              addToast = null,
                                          }) {
    const isSyncingRef = useRef(false);
    const debtsRef = useRef(debts);
    const queryClientRef = useRef(queryClient);
    const addToastRef = useRef(addToast);
    const userRef = useRef(user);

    useEffect(() => {
        debtsRef.current = debts;
        queryClientRef.current = queryClient;
        addToastRef.current = addToast;
        userRef.current = user;
    }, [debts, queryClient, addToast, user]);

    const isDemo = Boolean(user?.isDemo);
    const userId = user?.id ?? null;

    const debtsSignature = Array.isArray(debts)
        ? debts
            .map((d) => {
                const payments = Array.isArray(d?.debt_payments) ? d.debt_payments : [];
                const paidSum = payments.reduce((s, p) => s + Number(p?.amount_paid || 0), 0);
                return `${d?.id}:${d?.debt_date}:${d?.total_debt_amount}:${d?.weekly_payment_amount}:${d?.frequency}:${payments.length}:${paidSum}`;
            })
            .join('|')
        : '';

    useEffect(() => {
        if (isDemo || !isAdmin || !userId || isFetching || isSyncingRef.current) {
            return undefined;
        }

        const todayManilaStr = getManilaDateStr(new Date());
        const cutoff = getManilaCutoffWindow(todayManilaStr);
        if (!cutoff) return undefined;

        if (cutoff.day !== 14 && cutoff.day !== 29) {
            return undefined;
        }

        isSyncingRef.current = true;
        let cancelled = false;

        const runAutoDeductions = async () => {
            try {
                const candidateDebts = (debtsRef.current || []).filter(
                    (d) => String(d?.type || '').toLowerCase() === 'employee'
                );

                const expenseTimestampIso = new Date(
                    `${todayManilaStr}T12:00:00+08:00`
                ).toISOString();

                let recordedCount = 0;
                let totalAutoDeducted = 0;

                for (const debt of candidateDebts) {
                    if (cancelled) break;

                    const numericDebtId = Number(debt?.id);
                    if (!Number.isFinite(numericDebtId)) continue;

                    const debtPayments = (debt.debt_payments || []).filter(
                        (p) => !p.debt_id || String(p.debt_id) === String(debt.id)
                    );
                    const totalPaid = debtPayments.reduce(
                        (sum, p) => sum + Number(p.amount_paid || 0),
                        0
                    );
                    const remainingDebt = Math.max(
                        0,
                        Number(debt.total_debt_amount || 0) - totalPaid
                    );
                    if (remainingDebt <= 0) continue;

                    const debtCutoff = getManilaCutoffWindow(debt.debt_date);
                    const isNewInCurrentCutoff = Boolean(
                        debtCutoff && debtCutoff.ordinal >= cutoff.ordinal
                    );
                    if (isNewInCurrentCutoff) continue;

                    const markerKey = `auto:${todayManilaStr}:${debt.id}`;
                    if (hasMarker(markerKey)) continue;

                    const alreadyPaidManually = await hasPaymentInCutoffWindow(
                        numericDebtId,
                        cutoff.startStr,
                        cutoff.endStr,
                        debtPayments
                    );
                    if (alreadyPaidManually) {
                        setMarker(markerKey);
                        continue;
                    }

                    const deductionAmount = getScheduledDeductionForDebt(
                        debt,
                        remainingDebt,
                        false
                    );
                    if (deductionAmount <= 0) continue;

                    const paymentSyncKey = `auto-deduction:${numericDebtId}:${todayManilaStr}`;
                    const expenseSyncKey = `auto-payroll-deduction:${numericDebtId}:${todayManilaStr}`;

                    try {
                        let paymentPayload = {
                            debt_id: numericDebtId,
                            amount_paid: deductionAmount,
                            date_paid: todayManilaStr,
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

                        const employeeLabel =
                            debt.description?.split(/[-•:]/)[0]?.trim() || 'Employee';

                        let expensePayload = {
                            amount: -Math.abs(deductionAmount),
                            category: 'Salary',
                            description: `Auto Payroll Deduction (${todayManilaStr}) - ${debt.description || 'Employee Debt'}`,
                            expense_date: expenseTimestampIso,
                            created_by: userId,
                            employee_name: employeeLabel,
                            sync_key: expenseSyncKey,
                        };
                        let { error: expenseError } = await supabase
                            .from('expenses')
                            .insert([expensePayload]);

                        if (expenseError && /sync_key/i.test(expenseError.message || '')) {
                            const { sync_key: _omit, ...fallbackExpense } = expensePayload;
                            ({ error: expenseError } = await supabase
                                .from('expenses')
                                .insert([fallbackExpense]));
                        }
                        if (expenseError && expenseError.code !== '23505') {
                            throw expenseError;
                        }

                        setMarker(markerKey);
                        recordedCount += 1;
                        totalAutoDeducted += deductionAmount;
                    } catch (err) {
                        clearMarker(markerKey);
                        throw err;
                    }
                }

                if (!cancelled && recordedCount > 0) {
                    await logActivity({
                        user: userRef.current,
                        action: 'UPDATE',
                        entity_type: 'SALARY',
                        description: `Auto-recorded ₱${totalAutoDeducted.toFixed(2)} across ${recordedCount} employee debt deduction(s) on ${todayManilaStr}`,
                    });

                    await Promise.all([
                        queryClientRef.current?.invalidateQueries({ queryKey: ['debts'] }),
                        queryClientRef.current?.invalidateQueries({ queryKey: ['salary-records'] }),
                        queryClientRef.current?.invalidateQueries({ queryKey: ['expenses'] }),
                        queryClientRef.current?.invalidateQueries({ queryKey: ['expense-summary'] }),
                        queryClientRef.current?.invalidateQueries({ queryKey: ['activity-logs'] }),
                    ]);

                    addToastRef.current?.({
                        title: 'Auto Debt Deduction Recorded',
                        description: `Recorded ₱${totalAutoDeducted.toFixed(2)} across ${recordedCount} unpaid debt(s) for ${todayManilaStr}.`,
                        variant: 'success',
                    });
                }
            } catch (err) {
                console.warn('14th/29th auto debt deduction skipped/failed:', err?.message || err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        runAutoDeductions();

        return () => {
            cancelled = true;
        };
    }, [debtsSignature, isDemo, isAdmin, userId, isFetching]);
}