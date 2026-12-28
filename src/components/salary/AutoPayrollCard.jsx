// src/components/salary/AutoPayrollCard.jsx
import React from 'react';
import currency from 'currency.js';
import { Card, CardHeader, CardContent, Button, Input, Label, Select } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { Calculator } from 'lucide-react';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import { useStore } from '../../store/useStore';

const TIME_ZONE = 'Asia/Manila';

const toNum = (val) => {
    const n = currency(val ?? 0).value;
    return Number.isFinite(n) ? n : 0;
};

const formatPeso = (val) => currency(toNum(val), { symbol: '₱' }).format();

const formatManilaShortDate = (rawDate) => {
    if (!rawDate) return 'N/A';
    const str = String(rawDate).trim();
    const ymdMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
    const candidate = ymdMatch ? `${ymdMatch[1]}T12:00:00+08:00` : str;
    const parsed = toDate(candidate, { timeZone: TIME_ZONE });
    if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) {
        return 'N/A';
    }
    return formatInTimeZone(parsed, TIME_ZONE, 'MMM d, yyyy');
};

export default function AutoPayrollCard({
                                            payrollEmpId,
                                            setPayrollEmpId,
                                            payrollDate,
                                            setPayrollDate,
                                            employees = [],
                                            activeDeductions = [],
                                            payrollGross = 0,
                                            payrollTotalDeductions = 0,
                                            payrollNet = 0,
                                            handleProcessPayroll,
                                            isPending,
                                            isLoading = false,
                                        }) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    const safeGross = toNum(payrollGross);
    const safeDeductionsTotal = toNum(payrollTotalDeductions);
    const safeNet = toNum(payrollNet);

    const deductionStackSummary =
        activeDeductions.length > 1
            ? `${activeDeductions
                .map((d) => formatPeso(d?.amount))
                .join(' + ')} = ${formatPeso(safeDeductionsTotal)}`
            : null;

    return (
        <Card className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 shadow-2xs bg-white dark:bg-slate-900 overflow-hidden">
            <CardHeader className="bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50 p-4 sm:p-5">
                <h3 className="font-bold text-sm sm:text-base text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                    <Calculator className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Auto-Deduct Payroll</span>
                </h3>
                <p className="text-[11px] sm:text-xs text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                    Calculates gross from the Salary History below and applies debts on cutoffs.
                </p>
            </CardHeader>
            <CardContent className="p-3.5 sm:p-5">
                <form onSubmit={handleProcessPayroll} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                Select Employee
                            </Label>
                            <Select
                                value={payrollEmpId}
                                onChange={(e) => setPayrollEmpId(e.target.value)}
                                required
                                className="h-10 sm:h-11 mt-1 text-xs sm:text-sm rounded-xl w-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                            >
                                <option value="" disabled>
                                    Select Staff...
                                </option>
                                {(employees || []).map((emp) => (
                                    <option key={emp.id} value={emp.id}>
                                        {emp.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                Payout Date
                            </Label>
                            <Input
                                type="date"
                                value={payrollDate}
                                onChange={(e) => setPayrollDate(e.target.value)}
                                required
                                className="h-10 sm:h-11 mt-1 text-xs sm:text-sm rounded-xl w-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold dark:[color-scheme:dark]"
                            />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/90 rounded-xl shadow-2xs overflow-hidden mt-2">
                        <div className="bg-slate-50 dark:bg-slate-800 px-3.5 py-2 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            Salary Computation
                        </div>

                        {isLoading && !isDemo ? (
                            <div className="py-4 flex justify-center">
                                <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
                            </div>
                        ) : (
                            <>
                                {activeDeductions.length > 0 ? (
                                    <div className="px-3.5 py-3 border-b border-rose-100 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30">
                                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                                            <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wide">
                                                Active Debt Deductions ({activeDeductions.length}):
                                            </p>
                                            {deductionStackSummary && (
                                                <span className="text-[10px] font-mono font-bold text-rose-700 dark:text-rose-200">
                                                    {deductionStackSummary}
                                                </span>
                                            )}
                                        </div>
                                        <ul className="text-xs space-y-1.5">
                                            {activeDeductions.map((d, idx) => {
                                                const baseVal = toNum(d?.baseAmount);
                                                const hasRemaining =
                                                    d?.remaining !== undefined &&
                                                    d?.remaining !== null &&
                                                    Number.isFinite(Number(d.remaining));

                                                return (
                                                    <li
                                                        key={d?.debt_id ?? idx}
                                                        className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1"
                                                    >
                                                        <span className="flex-1 text-slate-800 dark:text-slate-200 break-words font-medium">
                                                            {d?.description || 'Employee Debt'}
                                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block sm:inline sm:ml-2">
                                                                (₱{baseVal.toFixed(2)} / {d?.frequency || 'Weekly'} •{' '}
                                                                {formatManilaShortDate(d?.debtDate)}
                                                                {hasRemaining
                                                                    ? ` • Bal: ${formatPeso(d.remaining)}`
                                                                    : ''}
                                                                )
                                                            </span>
                                                        </span>
                                                        <span className="font-bold text-rose-600 dark:text-rose-300 shrink-0 font-mono">
                                                            -{formatPeso(d?.amount)}
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                ) : (
                                    <div className="px-3.5 py-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 italic">
                                        No active auto-deductions found for the selected date.
                                    </div>
                                )}

                                <div className="p-3.5 sm:p-4 bg-indigo-50/40 dark:bg-indigo-950/30 flex flex-col sm:flex-row justify-between gap-3 sm:gap-4">
                                    <div className="flex justify-between sm:flex-col sm:justify-start">
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
                                            History Gross
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base font-mono">
                                            {formatPeso(safeGross)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between sm:flex-col sm:justify-start">
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
                                            Total Deduction
                                        </span>
                                        <span className="font-bold text-rose-600 dark:text-rose-300 text-sm sm:text-base font-mono">
                                            -{formatPeso(safeDeductionsTotal)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between sm:flex-col sm:text-right border-t border-indigo-100 dark:border-indigo-900/60 sm:border-0 pt-2 sm:pt-0">
                                        <span className="text-[10px] text-indigo-700 dark:text-indigo-300 uppercase font-black tracking-wider">
                                            Net Payout
                                        </span>
                                        <span className="font-black text-xl sm:text-2xl text-indigo-600 dark:text-indigo-300 font-mono">
                                            {formatPeso(safeNet)}
                                        </span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <Button
                        type="submit"
                        disabled={isPending || isDemo || activeDeductions.length === 0}
                        className={`w-full h-11 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all active:scale-[0.99] disabled:opacity-50 ${
                            isPending || isDemo || activeDeductions.length === 0
                                ? 'cursor-not-allowed'
                                : 'cursor-pointer'
                        }`}
                    >
                        {isDemo
                            ? 'Read-Only in Demo Mode'
                            : isPending
                                ? 'Processing Deductions...'
                                : 'Process Deductions'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}