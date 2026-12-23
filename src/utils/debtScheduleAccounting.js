// src/utils/debtScheduleAccounting.js
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { getManilaDateStr } from '../hooks/useDebtLedger';
import { DEMO_STORE_ID, isLiveDemo, toNumericUserId } from './debtGuards';

export function getManilaWeekdayName(dateStr) {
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

export function getManilaDayOfMonth(dateStr) {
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

export function isScheduleDueOnDate({ frequency = 'Weekly', deductionDay = '', dateStr }) {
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

export function toManilaMiddayIso(dateStr) {
    const cleanDate = String(dateStr || getManilaDateStr()).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(cleanDate)
        ? new Date(`${cleanDate}T12:00:00+08:00`).toISOString()
        : new Date().toISOString();
}

export async function recordSalesDeduction({ storeId, staffId, amount, dateStr, description }) {
    if (isLiveDemo()) {
        throw new Error('Demo Mode is read-only. Sales deductions are not recorded.');
    }

    const resolvedStoreId = Number(storeId);
    if (!Number.isFinite(resolvedStoreId) || resolvedStoreId <= 0 || resolvedStoreId === DEMO_STORE_ID) {
        throw new Error('A valid store_id is required to record a sales deduction.');
    }

    const numericAmount = Math.abs(currency(amount).value);
    if (!numericAmount) return;

    const isoDate = toManilaMiddayIso(dateStr);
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

export async function applyAccountingSideEffects({
                                                     user,
                                                     isDemo,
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
                                                     createPaymentMutation,
                                                     createExpenseMutation,
                                                     queryClient,
                                                     addToast,
                                                 }) {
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

    const expenseIso = toManilaMiddayIso(cleanDate);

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
}