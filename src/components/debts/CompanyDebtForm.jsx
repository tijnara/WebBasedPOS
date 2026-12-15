// src/components/debts/CompanyDebtForm.jsx
import React, { useState } from 'react';
import { Card, CardHeader, CardContent, Button, Input, Label, Select } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { PlusCircle } from 'lucide-react';

const getTodayString = () => {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
};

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

export default function CompanyDebtForm({ onSubmit, isSubmitting, isDemo, isLoading = false }) {
    const [debtDate, setDebtDate] = useState(getTodayString());
    const [description, setDescription] = useState('');
    const [totalDebtAmount, setTotalDebtAmount] = useState('');
    const [payoffWeeks, setPayoffWeeks] = useState('');
    const [weeklyPaymentAmount, setWeeklyPaymentAmount] = useState('');
    const [debtFrequency, setDebtFrequency] = useState('Weekly');
    const [deductionDay, setDeductionDay] = useState('Friday');
    const [autoPostExpense, setAutoPostExpense] = useState(false);
    const [deductFromSales, setDeductFromSales] = useState(false);

    const showLoader = Boolean(isLoading && !isDemo);

    const recalculateFromPrincipalAndWeeks = (principalVal, weeksVal, freqVal) => {
        const principal = parseFloat(principalVal);
        const weeks = parseFloat(weeksVal);
        if (Number.isFinite(principal) && principal > 0 && Number.isFinite(weeks) && weeks > 0) {
            const periods = calcPeriodsFromWeeks(weeks, freqVal);
            setWeeklyPaymentAmount((principal / periods).toFixed(2));
        }
    };

    const handlePrincipalChange = (val) => {
        setTotalDebtAmount(val);
        recalculateFromPrincipalAndWeeks(val, payoffWeeks, debtFrequency);
    };

    const handleWeeksChange = (val) => {
        setPayoffWeeks(val);
        recalculateFromPrincipalAndWeeks(totalDebtAmount, val, debtFrequency);
    };

    const handleInstallmentChange = (val) => {
        setWeeklyPaymentAmount(val);
        const principal = parseFloat(totalDebtAmount);
        const installment = parseFloat(val);
        if (Number.isFinite(principal) && principal > 0 && Number.isFinite(installment) && installment > 0) {
            const periods = Math.max(1, Math.ceil(principal / installment));
            setPayoffWeeks(calcWeeksFromPeriods(periods, debtFrequency));
        }
    };

    const handleFrequencyChange = (nextFreq) => {
        setDebtFrequency(nextFreq);
        setDeductionDay(getDefaultDeductionDay(nextFreq));
        const principal = parseFloat(totalDebtAmount);
        const weeks = parseFloat(payoffWeeks);
        if (Number.isFinite(principal) && principal > 0 && Number.isFinite(weeks) && weeks > 0) {
            const periods = calcPeriodsFromWeeks(weeks, nextFreq);
            setWeeklyPaymentAmount((principal / periods).toFixed(2));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isDemo) return;

        const principal = parseFloat(totalDebtAmount) || 0;
        const installment = parseFloat(weeklyPaymentAmount) || 0;
        const parsedWeeks = payoffWeeks
            ? Math.max(1, parseInt(payoffWeeks, 10))
            : installment > 0 && principal > 0
                ? Number(calcWeeksFromPeriods(Math.ceil(principal / installment), debtFrequency)) || null
                : null;

        await onSubmit({
            debt_date: debtDate,
            description,
            total_debt_amount: principal,
            weekly_payment_amount: installment,
            payoff_weeks: parsedWeeks,
            frequency: debtFrequency,
            deduction_day: debtFrequency === 'Daily' ? 'Daily' : deductionDay,
            auto_post_expense: autoPostExpense,
            deduct_from_sales: deductFromSales,
            type: 'company',
        });

        setDescription('');
        setTotalDebtAmount('');
        setPayoffWeeks('');
        setWeeklyPaymentAmount('');
        setDebtFrequency('Weekly');
        setDeductionDay('Friday');
        setAutoPostExpense(false);
        setDeductFromSales(false);
    };

    return (
        <Card className="border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <CardHeader className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-[#8DB600]" />
                    <span>Log Company Debt</span>
                </h3>
            </CardHeader>

            <CardContent className="p-4 sm:p-5">
                {showLoader ? (
                    <div className="py-8 flex justify-center">
                        <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Date of Initiation</Label>
                            <Input
                                type="date"
                                value={debtDate}
                                onChange={(e) => setDebtDate(e.target.value)}
                                required
                                className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white tabular-nums"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Account Description</Label>
                            <Input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="e.g., Solar Dryer Repair, Vehicle Registration"
                                required
                                className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Principal (₱)</Label>
                                <div className="relative mt-1.5">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-xs font-bold text-slate-400">
                                        ₱
                                    </span>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        inputMode="decimal"
                                        value={totalDebtAmount}
                                        onChange={(e) => handlePrincipalChange(e.target.value)}
                                        placeholder="0.00"
                                        required
                                        className="h-10 pl-7 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono tabular-nums"
                                    />
                                </div>
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Weeks to Pay Full</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    step="1"
                                    inputMode="numeric"
                                    value={payoffWeeks}
                                    onChange={(e) => handleWeeksChange(e.target.value)}
                                    placeholder="e.g. 12"
                                    className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono tabular-nums"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Installment (₱)</Label>
                                <div className="relative mt-1.5">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-xs font-bold text-slate-400">
                                        ₱
                                    </span>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        inputMode="decimal"
                                        value={weeklyPaymentAmount}
                                        onChange={(e) => handleInstallmentChange(e.target.value)}
                                        placeholder="0.00"
                                        className="h-10 pl-7 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono tabular-nums"
                                    />
                                </div>
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Deduction Frequency</Label>
                                <Select
                                    value={debtFrequency}
                                    onChange={(e) => handleFrequencyChange(e.target.value)}
                                    required
                                    className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    <option value="Weekly">Weekly</option>
                                    <option value="Daily">Daily</option>
                                    <option value="Monthly">Monthly</option>
                                </Select>
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                {debtFrequency === 'Monthly' ? 'Deduction Day of Month' : 'Deduction Day'}
                            </Label>
                            {debtFrequency === 'Daily' ? (
                                <div className="h-10 mt-1.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center">
                                    Every day (Daily schedule)
                                </div>
                            ) : debtFrequency === 'Monthly' ? (
                                <Select
                                    value={deductionDay}
                                    onChange={(e) => setDeductionDay(e.target.value)}
                                    className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    {MONTH_DAYS.map((dayNum) => (
                                        <option key={dayNum} value={dayNum}>
                                            Day {dayNum} of every month
                                        </option>
                                    ))}
                                </Select>
                            ) : (
                                <Select
                                    value={deductionDay}
                                    onChange={(e) => setDeductionDay(e.target.value)}
                                    className="h-10 mt-1.5 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    {WEEKDAYS.map((dayName) => (
                                        <option key={dayName} value={dayName}>
                                            Every {dayName}
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
                            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={autoPostExpense}
                                    onChange={(e) => setAutoPostExpense(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                />
                                <span>Automatically post to Expenses (when due today)</span>
                            </label>

                            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={deductFromSales}
                                    onChange={(e) => setDeductFromSales(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                                />
                                <span>Deduct from Sales (when due today)</span>
                            </label>
                        </div>

                        <Button
                            type="submit"
                            disabled={isSubmitting || isDemo}
                            className="w-full h-10 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md active:scale-[0.99] transition-transform cursor-pointer"
                        >
                            {isDemo ? 'Read-Only in Demo Mode' : isSubmitting ? 'Logging...' : 'Save Company Debt'}
                        </Button>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}