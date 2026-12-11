// src/components/debts/EditDebtModal.jsx
import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton,
    Button,
    Input,
    Label,
    Select
} from '../ui';
import { Edit2 } from 'lucide-react';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => String(i + 1));

const PERIODS_PER_WEEK = {
    Daily: 7,
    Weekly: 1,
    Monthly: 1 / 4.3333,
};

function calcPeriodsFromWeeks(weeks, frequency) {
    const w = Number(weeks);
    if (!Number.isFinite(w) || w <= 0) return 0;
    const rate = PERIODS_PER_WEEK[frequency] || 1;
    return Math.max(1, Math.round(w * rate));
}

function calcWeeksFromPeriods(periods, frequency) {
    const p = Number(periods);
    if (!Number.isFinite(p) || p <= 0) return '';
    const rate = PERIODS_PER_WEEK[frequency] || 1;
    return String(Math.max(1, Math.round(p / rate)));
}

function getDefaultDeductionDay(freq) {
    if (freq === 'Monthly') return '15';
    if (freq === 'Daily') return 'Daily';
    return 'Friday';
}

export default function EditDebtModal({
                                          debt,
                                          isOpen,
                                          onClose,
                                          onSave,
                                          isUpdating = false
                                      }) {
    const [description, setDescription] = useState('');
    const [totalAmount, setTotalAmount] = useState('');
    const [payoffWeeks, setPayoffWeeks] = useState('');
    const [installmentAmount, setInstallmentAmount] = useState('');
    const [frequency, setFrequency] = useState('Weekly');
    const [deductionDay, setDeductionDay] = useState('Friday');
    const [debtDate, setDebtDate] = useState('');
    const [autoPostExpense, setAutoPostExpense] = useState(false);
    const [deductFromSales, setDeductFromSales] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (!debt || !isOpen) return;
        const resolvedFreq = ['Daily', 'Weekly', 'Monthly'].includes(debt.frequency)
            ? debt.frequency
            : 'Weekly';
        const principal = Number(debt.total_debt_amount || 0);
        const installment = Number(debt.weekly_payment_amount || 0);
        const initialWeeks = debt.payoff_weeks
            ? String(debt.payoff_weeks)
            : principal > 0 && installment > 0
                ? calcWeeksFromPeriods(Math.ceil(principal / installment), resolvedFreq)
                : '';

        setDescription(debt.description || '');
        setTotalAmount(debt.total_debt_amount != null ? String(debt.total_debt_amount) : '');
        setPayoffWeeks(initialWeeks);
        setInstallmentAmount(debt.weekly_payment_amount != null ? String(debt.weekly_payment_amount) : '');
        setFrequency(resolvedFreq);
        setDeductionDay(debt.deduction_day || getDefaultDeductionDay(resolvedFreq));
        setDebtDate(debt.debt_date ? String(debt.debt_date).slice(0, 10) : '');
        setAutoPostExpense(Boolean(debt.auto_post_expense));
        setDeductFromSales(Boolean(debt.deduct_from_sales));
        setErrorMsg('');
    }, [debt, isOpen]);

    if (!debt) return null;

    const recalcInstallment = (principalVal, weeksVal, freqVal) => {
        const principal = parseFloat(principalVal);
        const weeks = parseFloat(weeksVal);
        if (Number.isFinite(principal) && principal > 0 && Number.isFinite(weeks) && weeks > 0) {
            const periods = calcPeriodsFromWeeks(weeks, freqVal);
            setInstallmentAmount((principal / periods).toFixed(2));
        }
    };

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const handleSubmit = () => {
        setErrorMsg('');
        const parsedTotal = parseFloat(totalAmount);
        const parsedInstallment = parseFloat(installmentAmount) || 0;
        const parsedWeeks = payoffWeeks
            ? Math.max(1, parseInt(payoffWeeks, 10))
            : parsedInstallment > 0 && parsedTotal > 0
                ? Number(calcWeeksFromPeriods(Math.ceil(parsedTotal / parsedInstallment), frequency)) || null
                : null;

        if (!description.trim()) {
            setErrorMsg('Account title is required.');
            return;
        }
        if (isNaN(parsedTotal) || parsedTotal <= 0) {
            setErrorMsg('Total principal must be greater than ₱0.00.');
            return;
        }
        if (!debtDate) {
            setErrorMsg('Date of initiation is required.');
            return;
        }

        onSave?.({
            ...debt,
            description: description.trim(),
            total_debt_amount: parsedTotal,
            payoff_weeks: parsedWeeks,
            weekly_payment_amount: parsedInstallment,
            frequency,
            deduction_day: frequency === 'Daily' ? 'Daily' : deductionDay,
            debt_date: debtDate,
            auto_post_expense: autoPostExpense,
            deduct_from_sales: deductFromSales,
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
            <DialogContent className="p-0 w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl dark:[color-scheme:dark]">
                <DialogHeader className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                    <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <Edit2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>Edit Account Details (#{debt.id})</span>
                    </DialogTitle>
                    <DialogCloseButton
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    />
                </DialogHeader>

                <div onKeyDown={preventEnterReload} className="p-5 space-y-4 bg-white dark:bg-slate-900">
                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Account Title
                        </Label>
                        <Input
                            type="text"
                            value={description}
                            onChange={(e) => {
                                setDescription(e.target.value);
                                setErrorMsg('');
                            }}
                            className="h-10 mt-1 text-sm bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Total Principal (₱)
                            </Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={totalAmount}
                                onChange={(e) => {
                                    setTotalAmount(e.target.value);
                                    recalcInstallment(e.target.value, payoffWeeks, frequency);
                                    setErrorMsg('');
                                }}
                                className="h-10 mt-1 font-mono font-bold text-sm bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl tabular-nums"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Weeks to Pay Full
                            </Label>
                            <Input
                                type="number"
                                min="1"
                                step="1"
                                value={payoffWeeks}
                                onChange={(e) => {
                                    setPayoffWeeks(e.target.value);
                                    recalcInstallment(totalAmount, e.target.value, frequency);
                                }}
                                placeholder="e.g. 12"
                                className="h-10 mt-1 font-mono font-bold text-sm bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl tabular-nums"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Installment (₱)
                            </Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={installmentAmount}
                                onChange={(e) => {
                                    setInstallmentAmount(e.target.value);
                                    const p = parseFloat(totalAmount);
                                    const inst = parseFloat(e.target.value);
                                    if (Number.isFinite(p) && p > 0 && Number.isFinite(inst) && inst > 0) {
                                        setPayoffWeeks(calcWeeksFromPeriods(Math.ceil(p / inst), frequency));
                                    }
                                }}
                                className="h-10 mt-1 font-mono font-bold text-sm bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl tabular-nums"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Deduction Frequency
                            </Label>
                            <Select
                                value={frequency}
                                onChange={(e) => {
                                    const nextFreq = e.target.value;
                                    setFrequency(nextFreq);
                                    setDeductionDay(getDefaultDeductionDay(nextFreq));
                                    recalcInstallment(totalAmount, payoffWeeks, nextFreq);
                                }}
                                className="h-10 mt-1 text-xs font-bold bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl cursor-pointer"
                            >
                                <option value="Weekly" className="bg-white dark:bg-slate-900">Weekly</option>
                                <option value="Daily" className="bg-white dark:bg-slate-900">Daily</option>
                                <option value="Monthly" className="bg-white dark:bg-slate-900">Monthly</option>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                {frequency === 'Monthly' ? 'Deduction Day of Month' : 'Deduction Day'}
                            </Label>
                            {frequency === 'Daily' ? (
                                <div className="h-10 mt-1 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center">
                                    Every day
                                </div>
                            ) : frequency === 'Monthly' ? (
                                <Select
                                    value={deductionDay}
                                    onChange={(e) => setDeductionDay(e.target.value)}
                                    className="h-10 mt-1 text-xs font-bold bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl cursor-pointer"
                                >
                                    {MONTH_DAYS.map((dayNum) => (
                                        <option key={dayNum} value={dayNum} className="bg-white dark:bg-slate-900">
                                            Day {dayNum}
                                        </option>
                                    ))}
                                </Select>
                            ) : (
                                <Select
                                    value={deductionDay}
                                    onChange={(e) => setDeductionDay(e.target.value)}
                                    className="h-10 mt-1 text-xs font-bold bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl cursor-pointer"
                                >
                                    {WEEKDAYS.map((dayName) => (
                                        <option key={dayName} value={dayName} className="bg-white dark:bg-slate-900">
                                            Every {dayName}
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Date of Initiation
                            </Label>
                            <Input
                                type="date"
                                value={debtDate}
                                onChange={(e) => {
                                    setDebtDate(e.target.value);
                                    setErrorMsg('');
                                }}
                                className="h-10 mt-1 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl cursor-pointer tabular-nums"
                            />
                        </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
                        <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={autoPostExpense}
                                onChange={(e) => setAutoPostExpense(e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                            />
                            <span>Automatically post to Expenses</span>
                        </label>

                        <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={deductFromSales}
                                onChange={(e) => setDeductFromSales(e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 text-rose-600 cursor-pointer"
                            />
                            <span>Deduct from Sales</span>
                        </label>
                    </div>

                    {errorMsg && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-600 dark:text-rose-300">
                            {errorMsg}
                        </div>
                    )}
                </div>

                <DialogFooter className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-end gap-2.5">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isUpdating}
                        className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isUpdating}
                        className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer active:scale-95 transition-all"
                    >
                        {isUpdating ? 'Saving...' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}