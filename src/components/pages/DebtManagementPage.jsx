// src/components/pages/DebtManagementPage.jsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Head from 'next/head';
import currency from 'currency.js';
import { useQuery } from '@tanstack/react-query';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import {
    Landmark, Users, Receipt, Calendar, Clock, Repeat,
    Wallet, CheckCircle2, Hash, FileText, History, Pencil
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { useDebtLedger, getManilaDateStr } from '../../hooks/useDebtLedger';
import { useDebtMutations } from '../../hooks/useDebtMutations';
import { useDueDayRecurringExpenses } from '../../hooks/useDueDayRecurringExpenses';
import { normalizeEmployeeDebtFrequency } from '../../hooks/useDebts';
import {
    Card, CardContent, Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, Button
} from '../ui';

import DebtMetricsCards from '../debts/DebtMetricsCards';
import CompanyDebtForm from '../debts/CompanyDebtForm';
import EmployeeDebtForm from '../debts/EmployeeDebtForm';
import DebtRegistryTable from '../debts/DebtRegistryTable';
import DebtPaymentModal from '../debts/DebtPaymentModal';
import EditDebtModal from '../debts/EditDebtModal';
import DebtManagementTour from '../debts/DebtManagementTour';
import DebtRegistryHeaderAndControls, {
    DebtDomainSwitcher,
} from '../debts/DebtRegistryHeaderAndControls';
import DebtHistoryLedgerModal from '../debts/DebtHistoryLedgerModal';

const TIME_ZONE = 'Asia/Manila';

const WEEKDAY_INDEX = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
};

const WEEKDAY_NAMES = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

const STOP_WORDS = new Set([
    'the', 'for', 'and', 'with', 'debt', 'payment', 'repayment', 'account',
    'weekly', 'monthly', 'daily', 'every', 'days', 'deduction', 'salary',
]);

const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

const normalizeMatchText = (val) =>
    String(val || '')
        .toLowerCase()
        .replace(/[^a-z0-9#]+/g, ' ')
        .trim();

const tokenizeMeaningful = (text) =>
    normalizeMatchText(text)
        .split(/\s+/)
        .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));

const parseManilaYmd = (rawVal) => {
    if (!rawVal) return null;
    const match = String(rawVal).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
    };
};

const ymdToManilaDate = ({ year, month, day }) =>
    new Date(
        `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T12:00:00+08:00`
    );

const toManilaYmdKey = (rawVal) => {
    const parsed = parseManilaYmd(rawVal);
    if (!parsed) return null;
    return formatInTimeZone(ymdToManilaDate(parsed), TIME_ZONE, 'yyyy-MM-dd');
};

const addDaysManila = (dateObj, days) => {
    const next = new Date(dateObj.getTime() + days * 86400000);
    const ymd = formatInTimeZone(next, TIME_ZONE, 'yyyy-MM-dd');
    const [y, m, d] = ymd.split('-').map(Number);
    return ymdToManilaDate({ year: y, month: m, day: d });
};

const getLastDayOfManilaMonth = (year, month) => {
    const last = new Date(Date.UTC(year, month, 0, 12, 0, 0));
    return last.getUTCDate();
};

const resolveMonthlyDay = (deductionDay, fallbackDay) => {
    const raw = String(deductionDay || '').trim().toLowerCase();
    if (!raw) return fallbackDay || 1;
    if (raw.includes('last') || raw === 'eom' || raw === 'end of month') return 'EOM';
    const numMatch = raw.match(/(\d{1,2})/);
    if (numMatch) {
        const n = Number(numMatch[1]);
        if (n >= 1 && n <= 31) return n;
    }
    return fallbackDay || 1;
};

const formatManilaDate = (rawVal, pattern = 'EEE, MMM dd, yyyy') => {
    if (!rawVal) return '—';
    try {
        const str = String(rawVal).trim();
        const ymdMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
        const candidate = ymdMatch ? `${ymdMatch[1]}T12:00:00+08:00` : str;
        const parsed = toDate(candidate, { timeZone: TIME_ZONE });
        if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) return str;
        return formatInTimeZone(parsed, TIME_ZONE, pattern);
    } catch {
        return String(rawVal);
    }
};

const getDebtCadenceSummary = (debt) => {
    if (!debt) return '—';
    const isEmployee = String(debt.type || '').toLowerCase() === 'employee';
    if (isEmployee || debt.frequencyLabel === '/ 15d') {
        return `${formatPeso(debt.weekly_payment_amount || 0)} / 15d (Every 15 Days)`;
    }
    const freq = debt.frequency || 'Weekly';
    const suffix =
        freq === 'Daily' ? '/ day' : freq === 'Monthly' ? '/ mo' : '/ wk';
    const dayPart = debt.deduction_day ? ` • ${debt.deduction_day}` : '';
    return `${formatPeso(debt.weekly_payment_amount || 0)} ${suffix} (${freq}${dayPart})`;
};

const getLatestPaymentInfo = (debt) => {
    const payments = Array.isArray(debt?.sortedPayments)
        ? debt.sortedPayments
        : Array.isArray(debt?.debt_payments)
            ? debt.debt_payments
            : [];
    if (!payments.length) return null;

    const sorted = [...payments].sort((a, b) => {
        const da = toManilaYmdKey(a?.payment_date || a?.paid_at || a?.created_at) || '';
        const db = toManilaYmdKey(b?.payment_date || b?.paid_at || b?.created_at) || '';
        return db.localeCompare(da);
    });

    const latest = sorted[0];
    const rawDate = latest?.payment_date || latest?.paid_at || latest?.created_at;
    if (!rawDate) return null;

    return {
        dateLabel: formatManilaDate(rawDate, 'MMM dd, yyyy'),
        amount: Number(latest?.amount ?? latest?.payment_amount ?? 0),
    };
};

const getUpcomingExpensePostingDates = (debt, maxItems = 6, postedDates = []) => {
    if (!debt) {
        return {
            dates: [],
            note: '',
            hasPostedToday: false,
            hasPaidToday: false,
            totalInstallmentsLeft: 0,
            estimatedPayoffYmd: null,
        };
    }

    const totalPrincipal = Number(debt.total_debt_amount || 0);
    const totalPaid = Number(debt.totalPaid || 0);
    const remainingDebt = Number(
        debt.remainingDebt ?? Math.max(0, totalPrincipal - totalPaid)
    );
    if (remainingDebt <= 0) {
        return {
            dates: [],
            note: 'Cleared — no further expense postings scheduled.',
            hasPostedToday: false,
            hasPaidToday: false,
            totalInstallmentsLeft: 0,
            estimatedPayoffYmd: null,
        };
    }

    const installment = Number(debt.weekly_payment_amount || 0);
    const isEmployee = String(debt.type || '').toLowerCase() === 'employee';
    const freq =
        isEmployee || debt.frequencyLabel === '/ 15d'
            ? 'Every 15 Days'
            : debt.frequency || 'Weekly';

    const todayStr = getManilaDateStr();
    const todayYmd = parseManilaYmd(todayStr);
    const todayDate = ymdToManilaDate(todayYmd);

    const initYmd = parseManilaYmd(debt.debt_date) || todayYmd;
    const payments = Array.isArray(debt.sortedPayments)
        ? debt.sortedPayments
        : Array.isArray(debt.debt_payments)
            ? debt.debt_payments
            : [];

    const postedYmdSet = new Set();
    (postedDates || []).forEach((raw) => {
        const key = toManilaYmdKey(raw);
        if (key) postedYmdSet.add(key);
    });

    const paidYmdSet = new Set();
    payments.forEach((p) => {
        const key = toManilaYmdKey(p?.payment_date || p?.paid_at || p?.created_at);
        if (key) paidYmdSet.add(key);
    });

    const hasPostedToday = postedYmdSet.has(todayStr);
    const hasPaidToday = paidYmdSet.has(todayStr);

    const latestPaymentDate = payments
        .map((p) => p?.payment_date || p?.paid_at || p?.created_at)
        .filter(Boolean)
        .sort()
        .at(-1);
    const lastPayYmd = parseManilaYmd(latestPaymentDate);

    const entries = [];
    let projectedRemaining = remainingDebt;
    let totalInstallmentsLeft = 0;
    let estimatedPayoffYmd = null;

    const recordProjection = (dateObj) => {
        if (projectedRemaining <= 0) return;
        const amount =
            installment > 0
                ? Math.min(installment, projectedRemaining)
                : projectedRemaining;
        const ymd = formatInTimeZone(dateObj, TIME_ZONE, 'yyyy-MM-dd');
        const isFinal = projectedRemaining - amount <= 0.009;
        const isToday = ymd === todayStr;

        totalInstallmentsLeft += 1;
        if (isFinal) {
            estimatedPayoffYmd = ymd;
        }

        if (entries.length < maxItems) {
            entries.push({
                ymd,
                formatted: formatManilaDate(ymd),
                amount,
                isToday,
                isPosted: postedYmdSet.has(ymd),
                isPaidToday: isToday && hasPaidToday,
                isFinal,
            });
        }

        projectedRemaining = Math.max(0, +(projectedRemaining - amount).toFixed(2));
    };

    const maxHorizon = 240;

    if (freq === 'Every 15 Days') {
        let cursor = ymdToManilaDate(lastPayYmd || initYmd);
        if (lastPayYmd) {
            cursor = addDaysManila(cursor, 15);
        }
        while (cursor < todayDate) {
            cursor = addDaysManila(cursor, 15);
        }
        let guards = 0;
        while (projectedRemaining > 0 && guards < maxHorizon) {
            guards += 1;
            recordProjection(cursor);
            cursor = addDaysManila(cursor, 15);
        }
        return {
            dates: entries,
            note: 'Every 15 days (Asia/Manila) • Posts to Expenses / payroll cutoff',
            hasPostedToday,
            hasPaidToday,
            totalInstallmentsLeft,
            estimatedPayoffYmd,
        };
    }

    if (freq === 'Daily') {
        let cursor = todayDate;
        let guards = 0;
        while (projectedRemaining > 0 && guards < maxHorizon) {
            guards += 1;
            recordProjection(cursor);
            cursor = addDaysManila(cursor, 1);
        }
        return {
            dates: entries,
            note: 'Daily schedule (Asia/Manila) • Auto-posts on due day',
            hasPostedToday,
            hasPaidToday,
            totalInstallmentsLeft,
            estimatedPayoffYmd,
        };
    }

    if (freq === 'Monthly') {
        const targetDay = resolveMonthlyDay(debt.deduction_day, initYmd.day);
        let year = todayYmd.year;
        let month = todayYmd.month;
        let guards = 0;

        while (projectedRemaining > 0 && guards < maxHorizon) {
            guards += 1;
            const lastDay = getLastDayOfManilaMonth(year, month);
            const day = targetDay === 'EOM' ? lastDay : Math.min(targetDay, lastDay);
            const candidate = ymdToManilaDate({ year, month, day });

            if (candidate >= todayDate) {
                recordProjection(candidate);
            }

            month += 1;
            if (month > 12) {
                month = 1;
                year += 1;
            }
        }
        return {
            dates: entries,
            note: `Monthly on ${targetDay === 'EOM' ? 'last day' : `day ${targetDay}`} (Asia/Manila)`,
            hasPostedToday,
            hasPaidToday,
            totalInstallmentsLeft,
            estimatedPayoffYmd,
        };
    }

    const dayKey = String(debt.deduction_day || '').trim().toLowerCase();
    const initDate = ymdToManilaDate(initYmd);
    const fallbackDow = Number(formatInTimeZone(initDate, TIME_ZONE, 'i')) % 7;
    const targetDow = dayKey in WEEKDAY_INDEX ? WEEKDAY_INDEX[dayKey] : fallbackDow;

    let cursor = todayDate;
    let guards = 0;
    while (projectedRemaining > 0 && guards < maxHorizon) {
        guards += 1;
        const currentDow = Number(formatInTimeZone(cursor, TIME_ZONE, 'i')) % 7;
        if (currentDow === targetDow) {
            recordProjection(cursor);
        }
        cursor = addDaysManila(cursor, 1);
    }

    const weekdayLabel = debt.deduction_day || WEEKDAY_NAMES[targetDow];
    return {
        dates: entries,
        note: `Weekly every ${weekdayLabel} (Asia/Manila)`,
        hasPostedToday,
        hasPaidToday,
        totalInstallmentsLeft,
        estimatedPayoffYmd,
    };
};

function DebtItemDetailsModal({
                                  debt,
                                  postedExpenseDates = [],
                                  onClose,
                                  onOpenLedger,
                                  onPay,
                                  onEdit,
                                  isAdmin,
                                  isDemo,
                              }) {
    if (!debt) return null;

    const isEmployee = String(debt.type || '').toLowerCase() === 'employee';
    const totalPrincipal = Number(debt.total_debt_amount || 0);
    const totalPaid = Number(debt.totalPaid || 0);
    const remainingDebt = Number(debt.remainingDebt ?? Math.max(0, totalPrincipal - totalPaid));
    const isCleared = remainingDebt <= 0;
    const progressPct =
        totalPrincipal > 0 ? Math.min(100, Math.round((totalPaid / totalPrincipal) * 100)) : 0;
    const paymentsCount = Array.isArray(debt.sortedPayments)
        ? debt.sortedPayments.length
        : Array.isArray(debt.debt_payments)
            ? debt.debt_payments.length
            : 0;

    const latestPayment = getLatestPaymentInfo(debt);
    const schedule = getUpcomingExpensePostingDates(debt, 6, postedExpenseDates);

    return (
        <Dialog
            open={Boolean(debt)}
            onOpenChange={(open) => {
                if (!open) onClose?.();
            }}
        >
            <DialogContent className="w-[95vw] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden shadow-2xl dark:[color-scheme:dark]">
                <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/70">
                    <div className="flex items-center justify-between gap-2">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 min-w-0">
                            {isEmployee ? (
                                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            ) : (
                                <Landmark className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                            )}
                            <span className="truncate">
                                {isEmployee ? 'Employee Debt Details' : 'Company Debt Details'}
                            </span>
                        </DialogTitle>
                        <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                                isCleared
                                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                            }`}
                        >
                            {isCleared ? 'Cleared' : 'Active'}
                        </span>
                    </div>
                </DialogHeader>

                <div className="p-5 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                {isEmployee ? 'Total Advance' : 'Principal'}
                            </span>
                            <span className="text-sm sm:text-base font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5 block truncate">
                                {formatPeso(totalPrincipal)}
                            </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                                Paid ({progressPct}%)
                            </span>
                            <span className="text-sm sm:text-base font-black font-mono text-emerald-700 dark:text-emerald-300 mt-0.5 block truncate">
                                {formatPeso(totalPaid)}
                            </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 block">
                                Remaining
                            </span>
                            <span className="text-sm sm:text-base font-black font-mono text-rose-600 dark:text-rose-400 mt-0.5 block truncate">
                                {formatPeso(remainingDebt)}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            <FileText className="w-3.5 h-3.5" />
                            <span>{isEmployee ? 'Account / Advance Reason' : 'Account Description'}</span>
                        </div>
                        <p className="p-3 rounded-xl bg-white dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-semibold break-words">
                            {debt.description || '—'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{isEmployee ? 'Date of Advance' : 'Date Initiated'}</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {formatManilaDate(debt.debt_date)}
                            </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Repeat className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Payment Terms &amp; Schedule</span>
                            </div>
                            <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                                {getDebtCadenceSummary(debt)}
                            </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Receipt className="w-3.5 h-3.5 text-sky-600" />
                                <span>Recorded Payments</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {paymentsCount} {paymentsCount === 1 ? 'payment' : 'payments'}
                                {debt.payoff_weeks ? ` • ${debt.payoff_weeks}w term` : ''}
                            </div>
                            {latestPayment && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                    Last: {latestPayment.dateLabel}
                                    {latestPayment.amount > 0 ? ` (${formatPeso(latestPayment.amount)})` : ''}
                                </div>
                            )}
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Hash className="w-3.5 h-3.5 text-slate-500" />
                                <span>Record ID &amp; Type</span>
                            </div>
                            <div className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                                #{debt.id} • {isEmployee ? 'Employee' : 'Company'}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                    <span>Upcoming Expenses Posting Dates</span>
                                </div>
                                <span
                                    className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                                        debt.auto_post_expense
                                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Auto-Post: {debt.auto_post_expense ? 'ON' : 'OFF'}
                                </span>
                            </div>
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                {schedule.note}
                            </span>
                        </div>

                        {schedule.dates.length === 0 ? (
                            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>{schedule.note}</span>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-950/40 overflow-hidden">
                                {schedule.dates.map((item, idx) => (
                                    <div
                                        key={item.ymd}
                                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                    >
                                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                #{idx + 1}
                                            </span>
                                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                                {item.formatted}
                                            </span>
                                            {item.isToday && item.isPosted ? (
                                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                                                    Today • Posted
                                                </span>
                                            ) : item.isToday ? (
                                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                                                    Today • Due
                                                </span>
                                            ) : idx === 0 ? (
                                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300">
                                                    Next
                                                </span>
                                            ) : null}
                                            {item.isPaidToday && (
                                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                                                    Paid today
                                                </span>
                                            )}
                                            {item.isFinal && (
                                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                                                    Final
                                                </span>
                                            )}
                                        </div>
                                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 shrink-0">
                                            {formatPeso(item.amount)}
                                        </span>
                                    </div>
                                ))}

                                {schedule.totalInstallmentsLeft > 0 && (
                                    <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                                        <span>
                                            Est. remaining postings:{' '}
                                            <strong className="font-mono text-slate-900 dark:text-slate-100">
                                                {schedule.totalInstallmentsLeft}
                                            </strong>
                                        </span>
                                        {schedule.estimatedPayoffYmd && (
                                            <span>
                                                Est. payoff:{' '}
                                                <strong className="text-slate-900 dark:text-slate-100">
                                                    {formatManilaDate(schedule.estimatedPayoffYmd, 'MMM dd, yyyy')}
                                                </strong>
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {debt.notes && (
                        <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/30 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-bold uppercase text-[10px] text-slate-400 block mb-0.5">
                                Notes
                            </span>
                            {debt.notes}
                        </div>
                    )}
                </div>

                <DialogFooter className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenLedger?.(debt)}
                        className="h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        <History className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Full Ledger</span>
                    </Button>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onClose?.()}
                            className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Close
                        </Button>

                        {isAdmin && !isDemo && (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onEdit?.(debt)}
                                    className="h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                </Button>

                                {!isCleared && (
                                    <Button
                                        type="button"
                                        onClick={() => onPay?.(debt)}
                                        className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Wallet className="w-3.5 h-3.5" />
                                        <span>Pay</span>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function DebtManagementPage({ isDemo: propIsDemo }) {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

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

    const {
        employees,
        employeeById,
        additionsByDebtId,
        companyDebts,
        employeeDebts,
        companyMetrics,
        employeeMetrics,
        currentMetrics,
        displayedDebts,
        isLoading,
        invalidateAllDebtQueries,
        syncParentDebtTotalFromAdditions,
        findExistingActiveEmployeeDebt,
        recordDebtAdditionRow,
    } = useDebtLedger({
        userId: user?.id || null,
        isDemo,
        activeTab,
        statusFilter,
    });

    const normalizedEmployeeDebts = useMemo(
        () =>
            (employeeDebts || []).map((debt) => ({
                ...debt,
                frequency: normalizeEmployeeDebtFrequency(debt.frequency, 'employee'),
                frequencyLabel: '/ 15d',
            })),
        [employeeDebts]
    );

    const normalizedDisplayedDebts = useMemo(() => {
        if (activeTab !== 'employee') return displayedDebts || [];
        return (displayedDebts || []).map((debt) => ({
            ...debt,
            frequency: normalizeEmployeeDebtFrequency(debt.frequency, 'employee'),
            frequencyLabel: '/ 15d',
        }));
    }, [activeTab, displayedDebts]);

    const handleDueDayEntriesPosted = useCallback(
        (result, legacyDateStr) => {
            if (isDemo) return;
            const isObj = result && typeof result === 'object';
            const manilaDateStr = isObj ? result.manilaDateStr : legacyDateStr || getManilaDateStr();
            const expenseCount = isObj ? Number(result.expenseCount || 0) : Number(result) || 0;
            const salesCount = isObj ? Number(result.salesCount || 0) : 0;

            const parts = [];
            if (expenseCount > 0) parts.push(`${expenseCount} expense(s)`);
            if (salesCount > 0) parts.push(`${salesCount} sales deduction(s)`);

            if (parts.length > 0) {
                addToast?.({
                    title: 'Scheduled Entries Posted',
                    description: `Posted ${parts.join(' and ')} for ${manilaDateStr}.`,
                    variant: 'success',
                });
            }
            invalidateAllDebtQueries?.();
        },
        [isDemo, addToast, invalidateAllDebtQueries]
    );

    const allDebtsForDueCheck = useMemo(
        () => [...(companyDebts || []), ...normalizedEmployeeDebts],
        [companyDebts, normalizedEmployeeDebts]
    );

    useDueDayRecurringExpenses({
        debts: allDebtsForDueCheck,
        isAdmin: isAdmin && !isDemo,
        isDemo,
        onPosted: handleDueDayEntriesPosted,
    });

    const [detailModalDebt, setDetailModalDebt] = useState(null);
    const [paymentModalTarget, setPaymentModalTarget] = useState(null);
    const [editingDebt, setEditingDebt] = useState(null);
    const [historyModalDebtId, setHistoryModalDebtId] = useState(null);

    const { data: recentExpenseRows = [] } = useQuery({
        queryKey: ['debt-posted-expenses', Boolean(detailModalDebt), isDemo],
        enabled: Boolean(detailModalDebt) && !isDemo,
        staleTime: 60 * 1000,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('expenses')
                .select('id, expense_date, category, description, amount')
                .order('expense_date', { ascending: false })
                .limit(500);
            if (error) throw error;
            return data || [];
        },
    });

    const postedExpenseDatesForDetailDebt = useMemo(() => {
        if (!detailModalDebt) return [];

        const debtId = String(detailModalDebt.id ?? '').trim();
        const isEmployee = String(detailModalDebt.type || '').toLowerCase() === 'employee';
        const rawDesc = String(detailModalDebt.description || '').trim();
        const normDesc = normalizeMatchText(rawDesc);
        const tokens = tokenizeMeaningful(rawDesc);
        const installment = Number(detailModalDebt.weekly_payment_amount || 0);

        const matchesDebtExpense = (row) => {
            if (!row) return false;

            const expDescRaw = String(row.description || '');
            const expDescNorm = normalizeMatchText(expDescRaw);
            const expCatNorm = normalizeMatchText(row.category || '');
            const rowAmt = Number(row.amount);

            if (normDesc && expDescNorm.includes('debt') && expDescNorm.includes(normDesc)) {
                return true;
            }

            if (debtId) {
                const idRegex = new RegExp(`(?:^|[^0-9])#?${debtId}(?:$|[^0-9])`);
                if (
                    (expDescNorm.includes('debt') || expCatNorm.includes('debt') || expDescRaw.includes('#')) &&
                    idRegex.test(expDescNorm)
                ) {
                    return true;
                }
            }

            if (normDesc && expDescNorm.includes(normDesc)) {
                return true;
            }

            if (tokens.length > 0) {
                const matchedTokens = tokens.filter((t) => expDescNorm.includes(t));
                const needed = tokens.length === 1 ? 1 : Math.min(2, tokens.length);
                if (matchedTokens.length >= needed) {
                    const looksLikeDebtOrPayroll =
                        expCatNorm.includes('debt') ||
                        expCatNorm.includes('loan') ||
                        expCatNorm.includes('liability') ||
                        expDescNorm.includes('debt') ||
                        expDescNorm.includes('installment') ||
                        expDescNorm.includes('amortization') ||
                        (isEmployee && (expCatNorm.includes('salary') || expCatNorm.includes('payroll')));
                    if (looksLikeDebtOrPayroll || matchedTokens.length === tokens.length) {
                        return true;
                    }
                }
            }

            if (
                installment > 0 &&
                Number.isFinite(rowAmt) &&
                Math.abs(rowAmt - installment) < 0.01 &&
                (expCatNorm.includes('debt') || expCatNorm.includes('loan') || expDescNorm.includes('debt'))
            ) {
                return true;
            }

            return false;
        };

        return (recentExpenseRows || [])
            .filter(matchesDebtExpense)
            .map((row) => row.expense_date)
            .filter(Boolean);
    }, [detailModalDebt, recentExpenseRows]);

    const [ledgerAddMode, setLedgerAddMode] = useState(null);
    const [ledgerNewDate, setLedgerNewDate] = useState(getManilaDateStr);
    const [ledgerNewAmount, setLedgerNewAmount] = useState('');
    const [ledgerNewReason, setLedgerNewReason] = useState('');
    const [editingLedgerEvent, setEditingLedgerEvent] = useState(null);

    const historyModalTarget = useMemo(() => {
        if (!historyModalDebtId) return null;
        return (
            [...normalizedEmployeeDebts, ...(companyDebts || [])].find(
                (d) => String(d.id) === String(historyModalDebtId)
            ) || null
        );
    }, [historyModalDebtId, normalizedEmployeeDebts, companyDebts]);

    const {
        isFormSubmitting,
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
    } = useDebtMutations({
        isAdmin: isAdmin && !isDemo,
        isDemo,
        employeeById,
        additionsByDebtId,
        companyDebts,
        employeeDebts: normalizedEmployeeDebts,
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
    });

    const handleEmployeeDebtSubmit = useCallback(
        (payload) => {
            return handleCreateDebt({
                ...payload,
                type: 'employee',
                frequency: normalizeEmployeeDebtFrequency(payload?.frequency, 'employee'),
            });
        },
        [handleCreateDebt]
    );

    const openLedgerForDebt = useCallback((debt) => {
        if (!debt) return;
        setHistoryModalDebtId(debt.id);
        setLedgerAddMode(null);
        setEditingLedgerEvent(null);
    }, []);

    const closeHistoryModal = () => {
        setHistoryModalDebtId(null);
        setLedgerAddMode(null);
        setEditingLedgerEvent(null);
    };

    return (
        <div className="debt-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-6 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <Head>
                <title>Debt Management | Seaside WRS</title>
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
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        {activeTab === 'company' ? (
                            <>
                                <Landmark className="text-[#8DB600] dark:text-lime-400 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                                <span>Company Debt Management</span>
                            </>
                        ) : (
                            <>
                                <Users className="text-indigo-600 dark:text-indigo-400 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                                <span>Employee Debt Management</span>
                            </>
                        )}
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {activeTab === 'company'
                            ? 'Log capital liabilities and track real-time amortization balances.'
                            : 'Employee advance deductions run every 15 days across cutoffs while preserving full Admin debt & payment history.'}
                    </p>
                </div>

                <DebtDomainSwitcher
                    activeTab={activeTab}
                    companyActiveCount={companyMetrics.activeCount}
                    employeeActiveCount={employeeMetrics.activeCount}
                    onSelectTab={(tab) => {
                        setActiveTab(tab);
                        setStatusFilter('active');
                    }}
                />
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
                                activeEmployeeDebts={normalizedEmployeeDebts.filter((d) => d.remainingDebt > 0)}
                                defaultFrequency="Every 15 Days"
                                frequencyLabel="/ 15d"
                                onSubmit={handleEmployeeDebtSubmit}
                                isSubmitting={isFormSubmitting}
                                isDemo={isDemo}
                            />
                        )}
                    </div>
                )}

                <div className={`${isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2.5 sm:space-y-4`}>
                    <DebtRegistryHeaderAndControls
                        activeTab={activeTab}
                        statusFilter={statusFilter}
                        onStatusFilterChange={setStatusFilter}
                        metrics={currentMetrics}
                        displayedDebts={normalizedDisplayedDebts}
                        isAdmin={isAdmin}
                        onOpenHistory={openLedgerForDebt}
                    />

                    <Card
                        id="tour-debt-registry"
                        className="border border-slate-200/90 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl overflow-hidden transition-colors"
                    >
                        <CardContent className="p-0">
                            <DebtRegistryTable
                                data={normalizedDisplayedDebts}
                                isLoading={isLoading}
                                emptyMessage={
                                    statusFilter === 'active'
                                        ? 'No active debts found. All cleared!'
                                        : 'No debt records found.'
                                }
                                onPay={isAdmin && !isDemo ? setPaymentModalTarget : undefined}
                                onEdit={isAdmin && !isDemo ? setEditingDebt : undefined}
                                onDelete={isAdmin && !isDemo ? handleDeleteDebt : undefined}
                                onViewHistory={openLedgerForDebt}
                                onItemClick={setDetailModalDebt}
                                isDemo={isDemo || !isAdmin}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>

            <DebtItemDetailsModal
                debt={detailModalDebt}
                postedExpenseDates={postedExpenseDatesForDetailDebt}
                onClose={() => setDetailModalDebt(null)}
                onOpenLedger={(target) => {
                    setDetailModalDebt(null);
                    openLedgerForDebt(target);
                }}
                onPay={(target) => {
                    setDetailModalDebt(null);
                    setPaymentModalTarget(target);
                }}
                onEdit={(target) => {
                    setDetailModalDebt(null);
                    setEditingDebt(target);
                }}
                isAdmin={isAdmin}
                isDemo={isDemo}
            />

            <DebtPaymentModal
                targetDebt={paymentModalTarget}
                isOpen={!!paymentModalTarget}
                onClose={() => setPaymentModalTarget(null)}
                onConfirm={handleConfirmPayment}
                isSubmitting={isSubmittingPayment}
                isDemo={isDemo || !isAdmin}
            />

            <EditDebtModal
                debt={editingDebt}
                isOpen={!!editingDebt}
                onClose={() => setEditingDebt(null)}
                onSave={handleUpdateDebt}
                isUpdating={isUpdatingDebt}
                isDemo={isDemo || !isAdmin}
            />

            <DebtHistoryLedgerModal
                mounted={mounted}
                target={historyModalTarget}
                isAdmin={isAdmin}
                isDemo={isDemo}
                ledgerAddMode={ledgerAddMode}
                setLedgerAddMode={setLedgerAddMode}
                ledgerNewDate={ledgerNewDate}
                setLedgerNewDate={setLedgerNewDate}
                ledgerNewAmount={ledgerNewAmount}
                setLedgerNewAmount={setLedgerNewAmount}
                ledgerNewReason={ledgerNewReason}
                setLedgerNewReason={setLedgerNewReason}
                editingLedgerEvent={editingLedgerEvent}
                setEditingLedgerEvent={setEditingLedgerEvent}
                isLedgerMutating={isLedgerMutating}
                onClose={closeHistoryModal}
                onEditParentDebt={(target) => {
                    closeHistoryModal();
                    setEditingDebt(target);
                }}
                onDeleteParentDebt={(target) => {
                    closeHistoryModal();
                    handleDeleteDebt(target);
                }}
                onCreateEntry={handleAdminCreateLedgerEntry}
                onSaveEdit={handleAdminSaveLedgerEdit}
                onDeleteEvent={handleAdminDeleteLedgerEvent}
            />

            <DebtManagementTour isDataLoading={isLoading} isAdmin={isAdmin} />
        </div>
    );
}