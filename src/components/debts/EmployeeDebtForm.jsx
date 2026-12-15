// src/components/debts/EmployeeDebtForm.jsx
import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardContent, Button, Input, Label, Select } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { PlusCircle } from 'lucide-react';

const EMPLOYEE_FREQUENCY = 'Every 15 days';

const getTodayString = () => {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
};

function getNextSalaryPeriodLabel(dateStr) {
    const clean = String(dateStr || '').slice(0, 10);
    const parts = clean.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Next salary period';
    const [year, month, day] = parts;
    const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];

    if (day <= 15) {
        const lastDay = new Date(year, month, 0).getDate();
        return `${monthNames[month - 1]} 16–${lastDay}, ${year}`;
    }

    const nextMonthDate = new Date(year, month, 1);
    return `${monthNames[nextMonthDate.getMonth()]} 1–15, ${nextMonthDate.getFullYear()}`;
}

export default function EmployeeDebtForm({
                                             employees = [],
                                             activeEmployeeDebts = [],
                                             defaultFrequency = EMPLOYEE_FREQUENCY,
                                             onSubmit,
                                             isSubmitting,
                                             isDemo,
                                             isLoading = false,
                                         }) {
    const [empDebtDate, setEmpDebtDate] = useState(getTodayString());
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [empReason, setEmpReason] = useState('');
    const [empTotalDebtAmount, setEmpTotalDebtAmount] = useState('');
    const [empWeeklyPaymentAmount, setEmpWeeklyPaymentAmount] = useState('');
    const [empDebtFrequency, setEmpDebtFrequency] = useState(defaultFrequency || EMPLOYEE_FREQUENCY);

    const showLoader = Boolean(isLoading && !isDemo);

    const employeeUnpaidDebts = useMemo(() => {
        if (!selectedEmployeeId) return [];
        const selectedEmp = employees.find(
            (emp) => String(emp.id) === String(selectedEmployeeId)
        );
        const cleanEmpName = String(selectedEmp?.name || '').trim().toLowerCase();

        return (activeEmployeeDebts || []).filter((d) => {
            if (Number(d.remainingDebt ?? d.total_debt_amount ?? 0) <= 0) return false;
            if (d.employee_id && String(d.employee_id) === String(selectedEmployeeId)) {
                return true;
            }
            const desc = String(d.description || '').toLowerCase();
            return Boolean(cleanEmpName && desc.includes(cleanEmpName));
        });
    }, [activeEmployeeDebts, employees, selectedEmployeeId]);

    const matchingActiveDebt = employeeUnpaidDebts[0] || null;
    const existingDebtsDeductionSum = employeeUnpaidDebts.reduce(
        (sum, d) => sum + Number(d.weekly_payment_amount || 0),
        0
    );
    const newPaymentInput = parseFloat(empWeeklyPaymentAmount) || 0;
    const combinedPaymentPreview = existingDebtsDeductionSum + newPaymentInput;
    const nextSalaryWindow = useMemo(
        () => getNextSalaryPeriodLabel(empDebtDate),
        [empDebtDate]
    );

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isDemo) return;

        const employee = employees.find(
            (emp) => String(emp.id) === String(selectedEmployeeId)
        );
        const employeeName = employee ? employee.name : 'Unknown Employee';
        const finalDescription = empReason.trim()
            ? `${employeeName} - ${empReason.trim()}`
            : employeeName;

        await onSubmit({
            debt_date: empDebtDate,
            description: finalDescription,
            total_debt_amount: parseFloat(empTotalDebtAmount),
            weekly_payment_amount: newPaymentInput,
            frequency: empDebtFrequency || EMPLOYEE_FREQUENCY,
            type: 'employee',
            employee_id: selectedEmployeeId ? parseInt(selectedEmployeeId, 10) : null,
        });

        setSelectedEmployeeId('');
        setEmpReason('');
        setEmpTotalDebtAmount('');
        setEmpWeeklyPaymentAmount('');
        setEmpDebtFrequency(defaultFrequency || EMPLOYEE_FREQUENCY);
    };

    return (
        <Card className="border border-indigo-100 dark:border-slate-800 shadow-2xs rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <CardHeader className="px-5 py-4 border-b border-indigo-50 dark:border-slate-800 bg-indigo-50/40 dark:bg-slate-800/60">
                <h3 className="font-bold text-xs uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Log Employee Advance (Bale)</span>
                </h3>
            </CardHeader>
            <CardContent className="p-5">
                {showLoader ? (
                    <div className="py-8 flex justify-center">
                        <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Date of Advance
                            </Label>
                            <Input
                                type="date"
                                value={empDebtDate}
                                onChange={(e) => setEmpDebtDate(e.target.value)}
                                disabled={isDemo}
                                required
                                className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
                                Effectivity: Next salary period ({nextSalaryWindow}) • Every 15 days
                            </p>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Employee Name
                            </Label>
                            <Select
                                value={selectedEmployeeId}
                                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                disabled={isDemo}
                                required
                                className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            >
                                <option value="" disabled>
                                    -- Select Staff Member --
                                </option>
                                {employees.map((emp) => (
                                    <option key={emp.id} value={emp.id}>
                                        {emp.name}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Reason (Optional)
                            </Label>
                            <Input
                                type="text"
                                value={empReason}
                                onChange={(e) => setEmpReason(e.target.value)}
                                disabled={isDemo}
                                placeholder="e.g., Medical Emergency, Motor Repair"
                                className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Total Advance Amount (₱)
                            </Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={empTotalDebtAmount}
                                onChange={(e) => setEmpTotalDebtAmount(e.target.value)}
                                disabled={isDemo}
                                placeholder="0.00"
                                required
                                className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    {matchingActiveDebt ? 'Additional Deduction (₱)' : 'Deduction / 15d (₱)'}
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={empWeeklyPaymentAmount}
                                    onChange={(e) => setEmpWeeklyPaymentAmount(e.target.value)}
                                    disabled={isDemo}
                                    placeholder="0.00"
                                    className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono"
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Frequency
                                </Label>
                                <Select
                                    value={empDebtFrequency}
                                    onChange={(e) => setEmpDebtFrequency(e.target.value)}
                                    disabled={isDemo}
                                    required
                                    className="h-10 mt-1 text-xs rounded-xl border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    <option value="Every 15 days">Every 15 days</option>
                                </Select>
                            </div>
                        </div>

                        {employeeUnpaidDebts.length > 0 && (
                            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 space-y-1 font-mono">
                                <div className="font-bold">
                                    Unpaid Debts ({employeeUnpaidDebts.length}):{' '}
                                    {employeeUnpaidDebts
                                        .map((d) => `₱${Number(d.weekly_payment_amount || 0).toFixed(2)}`)
                                        .join(' + ')}
                                    {newPaymentInput > 0 ? ` + ₱${newPaymentInput.toFixed(2)} (new)` : ''}
                                </div>
                                <div className="font-extrabold pt-0.5 border-t border-amber-200/80 dark:border-amber-800/60">
                                    Total Scheduled Deduction: ₱{combinedPaymentPreview.toFixed(2)} / 15d ({nextSalaryWindow})
                                </div>
                            </div>
                        )}

                        <Button
                            type="submit"
                            disabled={isSubmitting || isDemo}
                            className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer"
                        >
                            {isSubmitting ? 'Logging...' : 'Save Employee Debt'}
                        </Button>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}