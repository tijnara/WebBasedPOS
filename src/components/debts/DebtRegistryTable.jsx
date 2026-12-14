// src/components/debts/DebtRegistryTable.jsx
import React, { useState } from 'react';
import currency from 'currency.js';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import { CheckCircle2, ChevronUp, ChevronDown, Edit2, Trash2, Receipt, History } from 'lucide-react';
import InlineWaterLoader from '../ui/InlineWaterLoader';

const TIME_ZONE = 'Asia/Manila';

const formatDateSafe = (dateStr, formatPattern = 'MMM dd, yyyy') => {
    if (!dateStr) return 'N/A';
    try {
        const str = String(dateStr).trim();
        const ymdMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
        const candidate = ymdMatch ? `${ymdMatch[1]}T12:00:00+08:00` : str;
        const parsed = toDate(candidate, { timeZone: TIME_ZONE });
        if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) {
            return str;
        }
        return formatInTimeZone(parsed, TIME_ZONE, formatPattern);
    } catch {
        return String(dateStr);
    }
};

const isEmployee15DayDebt = (debt) => {
    const isEmployee = String(debt?.type || '').toLowerCase() === 'employee';
    const normalizedFreq = String(debt?.frequency || '').toLowerCase().trim();
    return (
        debt?.frequencyLabel === '/ 15d' ||
        isEmployee ||
        normalizedFreq === 'every 15 days' ||
        normalizedFreq === 'every_15_days' ||
        normalizedFreq === '15_days' ||
        normalizedFreq === 'semi_monthly' ||
        normalizedFreq === 'semi-monthly'
    );
};

const formatFrequencySuffix = (debt) => {
    if (isEmployee15DayDebt(debt)) return ' / 15d';
    const frequency = debt?.frequency;
    if (frequency === 'Daily') return ' / day';
    if (frequency === 'Monthly') return ' / mo';
    return ' / wk';
};

const formatDeductionDayLabel = (debt) => {
    if (isEmployee15DayDebt(debt)) return 'Every 15d';
    if (!debt?.deduction_day || debt.frequency === 'Daily') return null;
    if (debt.frequency === 'Monthly') return `Day ${debt.deduction_day}`;
    return debt.deduction_day;
};

export default function DebtRegistryTable({
                                              data = [],
                                              isLoading,
                                              emptyMessage,
                                              onPay,
                                              onEdit,
                                              onDelete,
                                              onViewHistory,
                                              onItemClick,
                                              isDemo,
                                          }) {
    const [expandedRows, setExpandedRows] = useState(new Set());

    const toggleRow = (id) => {
        const next = new Set(expandedRows);
        next.has(id) ? next.delete(id) : next.add(id);
        setExpandedRows(next);
    };

    if (isLoading) {
        return <InlineWaterLoader text="Loading records..." variant="neon-ring" />;
    }

    if (!Array.isArray(data) || data.length === 0) {
        return (
            <div className="text-center py-16 text-slate-400 font-medium text-xs space-y-1">
                <p>{emptyMessage}</p>
                <p className="text-[11px] text-slate-400">Use the form on the left to log a new entry.</p>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="hidden md:block w-full overflow-x-auto">
                <table className="w-full min-w-[680px] table-fixed text-xs divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                        <th className="w-[25%] py-3 px-3.5 text-left">Account Details</th>
                        <th className="w-[15%] py-3 px-3 text-left">Terms</th>
                        <th className="w-[17%] py-3 px-3 text-left">Progress</th>
                        <th className="w-[15%] py-3 px-3 text-right">Remaining</th>
                        <th className="w-[28%] py-3 pl-3 pr-4 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {data.map((debt) => {
                        const isExpanded = expandedRows.has(debt.id);
                        const totalPrincipal = Number(debt.total_debt_amount || 0);
                        const totalPaid = Number(debt.totalPaid || 0);
                        const remainingDebt = Number(debt.remainingDebt || 0);
                        const sortedPayments = Array.isArray(debt.sortedPayments)
                            ? debt.sortedPayments
                            : [];
                        const progressPct =
                            totalPrincipal > 0
                                ? Math.min(100, (totalPaid / totalPrincipal) * 100)
                                : 0;
                        const isFullyPaid = remainingDebt <= 0;
                        const deductionDayLabel = formatDeductionDayLabel(debt);

                        return (
                            <React.Fragment key={debt.id}>
                                <tr
                                    onClick={() => onItemClick?.(debt)}
                                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                                        onItemClick ? 'cursor-pointer' : ''
                                    } ${
                                        isFullyPaid
                                            ? 'bg-slate-50/40 dark:bg-slate-800/20 opacity-75'
                                            : ''
                                    }`}
                                >
                                    <td className="py-3.5 px-3.5 align-middle">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span
                                                className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate max-w-[185px]"
                                                title={debt.description}
                                            >
                                                {debt.description}
                                            </span>
                                            {isFullyPaid && (
                                                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                                    <CheckCircle2 className="w-2.5 h-2.5" /> Cleared
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono mt-0.5 whitespace-nowrap">
                                            <span>#{debt.id}</span>
                                            <span>•</span>
                                            <span>{formatDateSafe(debt.debt_date)}</span>
                                            {debt.payoff_weeks ? (
                                                <>
                                                    <span>•</span>
                                                    <span>{debt.payoff_weeks}w</span>
                                                </>
                                            ) : null}
                                            {deductionDayLabel ? (
                                                <>
                                                    <span>•</span>
                                                    <span>{deductionDayLabel}</span>
                                                </>
                                            ) : null}
                                        </div>
                                    </td>

                                    <td className="py-3.5 px-3 align-middle tabular-nums whitespace-nowrap">
                                        <div className="font-bold text-slate-800 dark:text-slate-200">
                                            {currency(totalPrincipal, { symbol: '₱' }).format()}
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                            {currency(debt.weekly_payment_amount || 0, {
                                                symbol: '₱',
                                            }).format()}
                                            {formatFrequencySuffix(debt)}
                                        </div>
                                    </td>

                                    <td className="py-3.5 px-3 align-middle tabular-nums">
                                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden flex">
                                            <div
                                                className={`h-2 rounded-full transition-all duration-500 ${
                                                    isFullyPaid ? 'bg-emerald-500' : 'bg-[#8DB600]'
                                                }`}
                                                style={{ width: `${progressPct}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between items-center gap-1 mt-1 text-[10px] font-bold whitespace-nowrap">
                                            <span className="text-emerald-700 dark:text-emerald-400 font-mono">
                                                {currency(totalPaid, { symbol: '₱' }).format()} PAID
                                            </span>
                                            <span className="text-slate-400">
                                                {Math.round(progressPct)}%
                                            </span>
                                        </div>
                                    </td>

                                    <td className="py-3.5 px-3 text-right align-middle tabular-nums whitespace-nowrap">
                                        <div
                                            className={`font-black text-xs sm:text-sm ${
                                                isFullyPaid
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-rose-600 dark:text-rose-500'
                                            }`}
                                        >
                                            {currency(remainingDebt, { symbol: '₱' }).format()}
                                        </div>
                                    </td>

                                    <td
                                        className="py-3.5 pl-3 pr-4 text-right align-middle whitespace-nowrap"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="inline-flex items-center justify-end gap-1.5 shrink-0">
                                            {!isFullyPaid && typeof onPay === 'function' && (
                                                <button
                                                    type="button"
                                                    onClick={() => onPay(debt)}
                                                    className="px-2.5 py-1 text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white rounded-lg transition-colors shadow-2xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Record Payment"
                                                    disabled={isDemo}
                                                >
                                                    Pay
                                                </button>
                                            )}

                                            {typeof onViewHistory === 'function' && (
                                                <button
                                                    type="button"
                                                    onClick={() => onViewHistory(debt)}
                                                    className="h-7 px-2 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                                                    title="Open Full Debt & Payment Ledger"
                                                >
                                                    <History className="w-3.5 h-3.5" />
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => toggleRow(debt.id)}
                                                className={`h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-bold border transition-colors cursor-pointer tabular-nums ${
                                                    isExpanded
                                                        ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-700'
                                                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                }`}
                                                title={
                                                    isExpanded
                                                        ? 'Hide Payments'
                                                        : 'Toggle Payment Rows'
                                                }
                                            >
                                                <span>{sortedPayments.length}</span>
                                                {isExpanded ? (
                                                    <ChevronUp className="w-3 h-3" />
                                                ) : (
                                                    <ChevronDown className="w-3 h-3" />
                                                )}
                                            </button>

                                            {typeof onEdit === 'function' && (
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(debt)}
                                                    className="w-7 h-7 flex items-center justify-center text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Edit Account Details"
                                                    disabled={isDemo}
                                                >
                                                    <Edit2 className="w-3 h-3" />
                                                </button>
                                            )}

                                            {typeof onDelete === 'function' && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDelete(debt)}
                                                    className="w-7 h-7 flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Delete Liability Account"
                                                    disabled={isDemo}
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>

                                {isExpanded && (
                                    <tr
                                        className="bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <td colSpan={5} className="p-0">
                                            <div className="p-4 border-l-4 border-l-[#8DB600] bg-white dark:bg-slate-900 m-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                                        <Receipt className="w-4 h-4 text-[#8DB600]" />
                                                        <span>
                                                            Payment History ({sortedPayments.length})
                                                        </span>
                                                    </div>
                                                    {!isFullyPaid && typeof onPay === 'function' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onPay(debt)}
                                                            disabled={isDemo}
                                                            className="text-xs font-bold text-[#8DB600] hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            + Add Payment
                                                        </button>
                                                    )}
                                                </div>

                                                {sortedPayments.length > 0 ? (
                                                    <div className="overflow-hidden border border-slate-100 dark:border-slate-800 rounded-lg">
                                                        <table className="w-full text-xs">
                                                            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-400 text-[10px] uppercase font-bold">
                                                            <tr>
                                                                <th className="py-2 px-3 text-left">
                                                                    Date Paid
                                                                </th>
                                                                <th className="py-2 px-3 text-left">
                                                                    Reference
                                                                </th>
                                                                <th className="py-2 px-3 text-right">
                                                                    Amount Paid
                                                                </th>
                                                            </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                                                            {sortedPayments.map((p, idx) => (
                                                                <tr
                                                                    key={p.id || idx}
                                                                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                                                                >
                                                                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                                                                        {formatDateSafe(
                                                                            p.date_paid || p.payment_date
                                                                        )}
                                                                    </td>
                                                                    <td className="py-2 px-3 text-slate-400">
                                                                        TXN #{p.id || idx + 1}
                                                                    </td>
                                                                    <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                                                        +
                                                                        {currency(p.amount_paid, {
                                                                            symbol: '₱',
                                                                        }).format()}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4 text-xs text-slate-400 italic">
                                                        No payments recorded for this account yet.
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {data.map((debt) => {
                    const isExpanded = expandedRows.has(debt.id);
                    const totalPrincipal = Number(debt.total_debt_amount || 0);
                    const totalPaid = Number(debt.totalPaid || 0);
                    const remainingDebt = Number(debt.remainingDebt || 0);
                    const sortedPayments = Array.isArray(debt.sortedPayments)
                        ? debt.sortedPayments
                        : [];
                    const progressPct =
                        totalPrincipal > 0
                            ? Math.min(100, (totalPaid / totalPrincipal) * 100)
                            : 0;
                    const isFullyPaid = remainingDebt <= 0;
                    const deductionDayLabel = formatDeductionDayLabel(debt);

                    return (
                        <div
                            key={debt.id}
                            onClick={() => onItemClick?.(debt)}
                            className={`p-4 space-y-3 bg-white dark:bg-slate-900 transition-colors ${
                                onItemClick ? 'cursor-pointer active:bg-slate-50/80 dark:active:bg-slate-800/40' : ''
                            }`}
                        >
                            <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                                        <span className="truncate">{debt.description}</span>
                                        {isFullyPaid && (
                                            <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                                Cleared
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-400 font-mono mt-0.5">
                                        #{debt.id} • {formatDateSafe(debt.debt_date)}
                                        {debt.payoff_weeks ? ` • ${debt.payoff_weeks}w` : ''}
                                        {deductionDayLabel ? ` • ${deductionDayLabel}` : ''}
                                    </div>
                                </div>
                                <div className="text-right shrink-0 tabular-nums">
                                    <div
                                        className={`font-black text-sm ${
                                            isFullyPaid
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-rose-600 dark:text-rose-500'
                                        }`}
                                    >
                                        {currency(remainingDebt, { symbol: '₱' }).format()}
                                    </div>
                                    <div className="text-[10px] text-slate-400">remaining</div>
                                </div>
                            </div>

                            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 tabular-nums">
                                <span>
                                    Principal:{' '}
                                    <strong>
                                        {currency(totalPrincipal, { symbol: '₱' }).format()}
                                    </strong>
                                </span>
                                <span>
                                    Terms:{' '}
                                    <strong>
                                        {currency(debt.weekly_payment_amount || 0, {
                                            symbol: '₱',
                                        }).format()}
                                        {formatFrequencySuffix(debt)}
                                    </strong>
                                </span>
                            </div>

                            <div>
                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden flex">
                                    <div
                                        className={`h-2 rounded-full transition-all duration-500 ${
                                            isFullyPaid ? 'bg-emerald-500' : 'bg-[#8DB600]'
                                        }`}
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                                <div className="flex justify-between items-center mt-1 text-[10px] font-bold tabular-nums">
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                        {currency(totalPaid, { symbol: '₱' }).format()} PAID
                                    </span>
                                    <span className="text-slate-400">{Math.round(progressPct)}%</span>
                                </div>
                            </div>

                            <div
                                className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => toggleRow(debt.id)}
                                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                            isExpanded
                                                ? 'bg-slate-900 dark:bg-slate-700 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                                        }`}
                                    >
                                        <History className="w-3.5 h-3.5" />
                                        <span>({sortedPayments.length})</span>
                                        {isExpanded ? (
                                            <ChevronUp className="w-3.5 h-3.5" />
                                        ) : (
                                            <ChevronDown className="w-3.5 h-3.5" />
                                        )}
                                    </button>

                                    {typeof onViewHistory === 'function' && (
                                        <button
                                            type="button"
                                            onClick={() => onViewHistory(debt)}
                                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 cursor-pointer"
                                        >
                                            Ledger
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                    {!isFullyPaid && typeof onPay === 'function' && (
                                        <button
                                            type="button"
                                            onClick={() => onPay(debt)}
                                            disabled={isDemo}
                                            className="px-3 py-1.5 text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Pay
                                        </button>
                                    )}
                                    {typeof onEdit === 'function' && (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(debt)}
                                            disabled={isDemo}
                                            className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-blue-600 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            title="Edit Details"
                                        >
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                    {typeof onDelete === 'function' && (
                                        <button
                                            type="button"
                                            onClick={() => onDelete(debt)}
                                            disabled={isDemo}
                                            className="w-8 h-8 flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            title="Delete Account"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {isExpanded && (
                                <div
                                    className="mt-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {sortedPayments.length > 0 ? (
                                        sortedPayments.map((p, idx) => (
                                            <div
                                                key={p.id || idx}
                                                className="flex justify-between items-center text-xs bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700"
                                            >
                                                <div>
                                                    <span className="font-bold text-slate-800 dark:text-slate-200">
                                                        {formatDateSafe(p.date_paid || p.payment_date)}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 block font-mono">
                                                        TXN #{p.id || idx + 1}
                                                    </span>
                                                </div>
                                                <span className="font-black text-emerald-600 dark:text-emerald-400">
                                                    +
                                                    {currency(p.amount_paid, {
                                                        symbol: '₱',
                                                    }).format()}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-2 text-xs text-slate-400 italic">
                                            No payments recorded yet.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}