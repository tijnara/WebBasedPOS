// src/components/pages/SalaryMonitoringPage.jsx
import React, { useState, useMemo, useEffect } from 'react';
import Head from 'next/head';
import { Button } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { useSalaryRecords, useCreateSalary, useProcessDeductions } from '../../hooks/useSalary';
import { useEmployees, useManageEmployee } from '../../hooks/useEmployees';
import { useDebts } from '../../hooks/useDebts';
import { useSalesSummary } from '../../hooks/useSalesSummary';
import { format as formatDate, endOfMonth, subMonths, addMonths, startOfDay, endOfDay } from 'date-fns';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import { Users, Calculator, History, ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useQueryClient } from '@tanstack/react-query';
import { canUserEditOrDeleteRecords } from '../../utils/rolePermissions';

import AutoPayrollCard from '../salary/AutoPayrollCard';
import ManualSalaryCard from '../salary/ManualSalaryCard';
import SalaryHistoryCard from '../salary/SalaryHistoryCard';
import EmployeeManagementModal from '../salary/EmployeeManagementModal';
import SalaryMonitoringTour from '../salary/SalaryMonitoringTour';
import EmployeeManagementModalTour from '../salary/EmployeeManagementModalTour';

const TIME_ZONE = 'Asia/Manila';

const DEMO_EMPLOYEES = [
    {
        id: 'demo-emp-1',
        name: 'Demo Rider #1',
        default_salary: 450,
        salary_type: 'per_day',
        container_multiplier: null
    },
    {
        id: 'demo-emp-2',
        name: 'Demo Refiller #2',
        default_salary: 0,
        salary_type: 'per_container',
        container_multiplier: 3
    }
];

const DEMO_SALARY_RECORDS = [
    {
        id: 'demo-sal-1',
        employee_name: 'Demo Rider #1',
        amount: 450,
        description: 'Demo Salary Payout',
        created_at: '2026-12-14T08:00:00+08:00'
    }
];

const getInitialPeriod = () => {
    const today = toDate(new Date(), { timeZone: TIME_ZONE });
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    if (day <= 15) {
        return {
            start: formatDate(startOfDay(new Date(year, month, 1)), 'yyyy-MM-dd'),
            end: formatDate(endOfDay(new Date(year, month, 15)), 'yyyy-MM-dd'),
        };
    }
    return {
        start: formatDate(startOfDay(new Date(year, month, 16)), 'yyyy-MM-dd'),
        end: formatDate(endOfDay(endOfMonth(today)), 'yyyy-MM-dd'),
    };
};

const getPrevPeriod = (currentStartStr) => {
    const currentStart = toDate(currentStartStr, { timeZone: TIME_ZONE });
    const year = currentStart.getFullYear();
    const month = currentStart.getMonth();
    const day = currentStart.getDate();

    if (day === 16) {
        return {
            start: formatDate(startOfDay(new Date(year, month, 1)), 'yyyy-MM-dd'),
            end: formatDate(endOfDay(new Date(year, month, 15)), 'yyyy-MM-dd'),
        };
    }
    const prevMonthDate = subMonths(currentStart, 1);
    return {
        start: formatDate(
            startOfDay(new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), 16)),
            'yyyy-MM-dd'
        ),
        end: formatDate(endOfDay(endOfMonth(prevMonthDate)), 'yyyy-MM-dd'),
    };
};

const getNextPeriod = (currentStartStr) => {
    const currentStart = toDate(currentStartStr, { timeZone: TIME_ZONE });
    const year = currentStart.getFullYear();
    const month = currentStart.getMonth();
    const day = currentStart.getDate();

    if (day === 1) {
        return {
            start: formatDate(startOfDay(new Date(year, month, 16)), 'yyyy-MM-dd'),
            end: formatDate(endOfDay(endOfMonth(currentStart)), 'yyyy-MM-dd'),
        };
    }
    const nextMonthDate = addMonths(currentStart, 1);
    return {
        start: formatDate(
            startOfDay(new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), 1)),
            'yyyy-MM-dd'
        ),
        end: formatDate(
            endOfDay(new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), 15)),
            'yyyy-MM-dd'
        ),
    };
};

function getCutoffWindowForDate(dateStr) {
    const clean = String(dateStr || '').trim().slice(0, 10);
    const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const mm = String(month).padStart(2, '0');
    const lastDay = String(new Date(year, month, 0).getDate()).padStart(2, '0');

    if (day <= 15) {
        return {
            startStr: `${year}-${mm}-01`,
            endStr: `${year}-${mm}-15`,
            ordinal: year * 24 + month * 2 - 1,
        };
    }

    return {
        startStr: `${year}-${mm}-16`,
        endStr: `${year}-${mm}-${lastDay}`,
        ordinal: year * 24 + month * 2,
    };
}

export default function SalaryMonitoringPage({ isDemo: propIsDemo }) {
    useEffect(() => {
        document.title = 'Salary Monitoring | Seaside WRS';
    }, []);

    const queryClient = useQueryClient?.() || null;
    const { user, addToast } = useStore();
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin) return true;

        const role = String(
            user.role?.name || user.role || user.position || user.user_type || user.type || ''
        )
            .toLowerCase()
            .trim();
        if (
            ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
                role.includes(k)
            )
        ) {
            return true;
        }

        if (user.role_id === 1 || user.roleId === 1) return true;

        const name = String(user.name || '').toLowerCase();
        const username = String(user.username || '').toLowerCase();
        if (
            name.includes('aranjit') ||
            name.includes('admin') ||
            username.includes('admin') ||
            username.includes('aranjit')
        ) {
            return true;
        }

        if (role && !['staff', 'cashier', 'crew', 'employee'].includes(role)) {
            return true;
        }

        return false;
    }, [user]);
    const canEditDeleteRecords = canUserEditOrDeleteRecords(user);

    const [mobileTab, setMobileTab] = useState('payroll');

    const [period, setPeriod] = useState(getInitialPeriod());
    const [filterEmployee, setFilterEmployee] = useState('all');

    const [customStartDate, setCustomStartDate] = useState(
        formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd')
    );
    const [customEndDate, setCustomEndDate] = useState(
        formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd')
    );
    const [isCustomRangeActive, setIsCustomRangeActive] = useState(false);

    const [payrollEmpId, setPayrollEmpId] = useState('');
    const [payrollDate, setPayrollDate] = useState(
        formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd')
    );

    const [employeeName, setEmployeeName] = useState('');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('Salary Payout');
    const [payoutDate, setPayoutDate] = useState(
        formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd')
    );
    const [excessMultiplier, setExcessMultiplier] = useState('1');

    const [isManageModalOpen, setIsManageModalOpen] = useState(false);
    const [editingEmpId, setEditingEmpId] = useState(null);
    const [empFormName, setEmpFormName] = useState('');
    const [empFormSalary, setEmpFormSalary] = useState('');
    const [empFormSalaryType, setEmpFormSalaryType] = useState('per_day');
    const [empFormMultiplier, setEmpFormMultiplier] = useState('');

    useEffect(() => {
        if (!canEditDeleteRecords && editingEmpId) {
            setEditingEmpId(null);
            setEmpFormName('');
            setEmpFormSalary('');
            setEmpFormSalaryType('per_day');
            setEmpFormMultiplier('');
        }
    }, [canEditDeleteRecords, editingEmpId]);

    const { data: liveSalaryRecords, isLoading: isLiveSalaryLoading } = useSalaryRecords(
        period.start,
        period.end,
        { enabled: !isDemo && isAdmin }
    );
    const { data: liveEmployees = [], isLoading: isLiveEmpLoading } = useEmployees({
        enabled: !isDemo && isAdmin
    });
    const { data: liveDebts = [] } = useDebts({ enabled: !isDemo && isAdmin });

    const salaryRecords = isDemo ? DEMO_SALARY_RECORDS : liveSalaryRecords;
    const employees = isDemo ? DEMO_EMPLOYEES : liveEmployees;
    const debts = isDemo ? [] : liveDebts;
    const isSalaryLoading = isDemo ? false : isLiveSalaryLoading;
    const isEmpLoading = isDemo ? false : isLiveEmpLoading;
    const showPageLoader = Boolean((isSalaryLoading || isEmpLoading) && !isDemo);

    const memoizedPayoutStart = useMemo(
        () => (payoutDate ? startOfDay(toDate(payoutDate, { timeZone: TIME_ZONE })) : null),
        [payoutDate]
    );
    const memoizedPayoutEnd = useMemo(
        () => (payoutDate ? endOfDay(toDate(payoutDate, { timeZone: TIME_ZONE })) : null),
        [payoutDate]
    );

    const { data: dailySummary } = useSalesSummary({
        startDate: memoizedPayoutStart,
        endDate: memoizedPayoutEnd,
        enabled: !isDemo && isAdmin
    });
    const dailyGallons = isDemo ? 120 : (dailySummary?.totalGallons || 0);
    const createSalary = useCreateSalary();
    const processDeductionsMutation = useProcessDeductions();
    const manageEmployee = useManageEmployee();

    const selectedPayrollEmp = employees?.find((e) => String(e.id) === String(payrollEmpId));
    const payrollEmpName = selectedPayrollEmp?.name || '';

    const payrollGross = useMemo(() => {
        if (!payrollEmpName || !salaryRecords) return 0;
        return salaryRecords
            .filter((r) => r.employee_name === payrollEmpName && Number(r.amount) > 0)
            .reduce((sum, r) => sum + Number(r.amount), 0);
    }, [payrollEmpName, salaryRecords]);

    const activeDeductions = useMemo(() => {
        if (isDemo || !payrollEmpId || !payrollDate) return [];

        const payrollCutoff = getCutoffWindowForDate(payrollDate);
        if (!payrollCutoff) return [];

        const cleanEmpName = (payrollEmpName || '').trim().toLowerCase();
        const firstName = cleanEmpName.split(' ')[0];

        const empDebts = debts.filter((d) => {
            const isEmployeeType = d.type?.toLowerCase() === 'employee';
            if (!isEmployeeType) return false;

            const isIdMatch = d.employee_id && String(d.employee_id) === String(payrollEmpId);
            const debtDesc = (d.description || '').toLowerCase();
            const isNameMatch =
                cleanEmpName &&
                (debtDesc.includes(cleanEmpName) ||
                    cleanEmpName.includes(debtDesc.split(/[-•:]/)[0].trim()) ||
                    (firstName.length >= 2 && debtDesc.includes(firstName)));

            return isIdMatch || isNameMatch;
        });

        return empDebts
            .map((debt) => {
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

                if (remainingDebt <= 0) return null;

                const paymentsInPeriod = debtPayments.filter((p) => {
                    const paidDateStr = String(p?.date_paid || '').slice(0, 10);
                    return (
                        paidDateStr >= payrollCutoff.startStr &&
                        paidDateStr <= payrollCutoff.endStr &&
                        Number(p?.amount_paid || 0) > 0
                    );
                });

                const amountPaidInPeriod = paymentsInPeriod.reduce(
                    (sum, p) => sum + Number(p.amount_paid || 0),
                    0
                );
                if (amountPaidInPeriod > 0) return null;

                const debtCutoff = getCutoffWindowForDate(debt.debt_date);
                const isNewInCurrentCutoff = Boolean(
                    debtCutoff && debtCutoff.ordinal >= payrollCutoff.ordinal
                );
                if (isNewInCurrentCutoff) return null;

                let scheduledDeduction = Number(debt.weekly_payment_amount || 0);
                if (debt.frequency === 'Weekly') {
                    scheduledDeduction = scheduledDeduction * 2;
                }
                if (scheduledDeduction <= 0) {
                    scheduledDeduction = remainingDebt;
                }

                const finalDeduction = Math.min(scheduledDeduction, remainingDebt);
                if (finalDeduction <= 0) return null;

                return {
                    debt_id: debt.id,
                    description: debt.description,
                    amount: finalDeduction,
                    remaining: remainingDebt,
                    frequency: debt.frequency,
                    baseAmount: Number(debt.weekly_payment_amount || 0),
                    debtDate: debt.debt_date,
                };
            })
            .filter(Boolean);
    }, [isDemo, debts, payrollEmpId, payrollEmpName, payrollDate]);

    const payrollTotalDeductions = activeDeductions.reduce((sum, d) => sum + d.amount, 0);
    const payrollNet = Math.max(0, payrollGross - payrollTotalDeductions);

    const filteredRecords = useMemo(() => {
        if (!salaryRecords) return [];
        if (filterEmployee === 'all') {
            return salaryRecords;
        }
        return salaryRecords.filter((r) => r.employee_name === filterEmployee);
    }, [salaryRecords, filterEmployee]);

    const groupedRecords = useMemo(() => {
        if (!filteredRecords) return {};
        return filteredRecords.reduce((acc, record) => {
            const key = record.employee_name || 'N/A';
            if (!acc[key]) {
                acc[key] = [];
            }
            acc[key].push(record);
            return acc;
        }, {});
    }, [filteredRecords]);

    const periodTotal = useMemo(() => {
        return filteredRecords.reduce((sum, record) => sum + Number(record.amount || 0), 0);
    }, [filteredRecords]);

    useEffect(() => {
        if (!employeeName) return;
        const emp = employees?.find((e) => e.name === employeeName);
        if (emp) {
            let baseAmount = 0;
            let bonusAmount = 0;
            let breakdown = '';

            if (emp.salary_type === 'per_container') {
                const multiplier = Number(emp.container_multiplier || 1);
                baseAmount = dailyGallons * multiplier;
                breakdown = `(${dailyGallons} gal x${multiplier} = ${baseAmount})`;
            } else {
                baseAmount = Number(emp.default_salary || 0);
            }

            if (dailyGallons > 100) {
                const excess = dailyGallons - 100;
                const bonus = excess * Number(excessMultiplier);
                bonusAmount = bonus;
                breakdown +=
                    (breakdown ? ' + ' : ' ') +
                    `Excess Bonus (${excess} gal x${excessMultiplier} = ${bonus})`;
            }

            setAmount((baseAmount + bonusAmount).toFixed(2));
            setDescription(`Salary Payout${breakdown ? ' ' + breakdown : ''}`);
        }
    }, [employeeName, dailyGallons, employees, excessMultiplier]);

    if (!isDemo && !isAdmin) {
        return (
            <div className="max-w-md mx-auto my-12 p-6 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 text-center space-y-2.5 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                    <ShieldAlert className="w-5 h-5" />
                </div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                    Administrator Access Required
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    Salary monitoring and payroll processing are restricted to administrators.
                </p>
            </div>
        );
    }

    const buildManilaTimestamp = (dateStr) => {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        return new Date(`${dateStr}T${hours}:${minutes}:${seconds}+08:00`).toISOString();
    };

    const handleApplyCustomDate = () => {
        if (customStartDate && customEndDate) {
            setPeriod({
                start: customStartDate,
                end: customEndDate,
            });
            setIsCustomRangeActive(true);
        }
    };

    const handleSetPeriod = (newPeriod) => {
        setPeriod(newPeriod);
        setIsCustomRangeActive(false);
    };

    const handleProcessPayroll = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Processing payroll is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        if (!payrollEmpName || !payrollDate) return;

        if (activeDeductions.length === 0) {
            addToast?.({
                title: 'Notice',
                description: 'No active deductions found for this employee in this period.',
                variant: 'warning',
            });
            return;
        }

        try {
            const manilaIso = buildManilaTimestamp(payrollDate);

            await processDeductionsMutation.mutateAsync({
                employeeName: payrollEmpName,
                date: manilaIso,
                deductions: activeDeductions,
            });

            addToast?.({
                title: 'Deductions Processed',
                description: `Recorded -₱${payrollTotalDeductions.toFixed(2)} in Salary History and updated Employee Debt Management.`,
                variant: 'success',
            });

            setPayrollEmpId('');
            setPayrollDate(formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd'));
            queryClient?.invalidateQueries({ queryKey: ['debts'] });
            queryClient?.invalidateQueries({ queryKey: ['salary-records'] });
            queryClient?.invalidateQueries({ queryKey: ['expenses'] });
            queryClient?.invalidateQueries({ queryKey: ['expense-summary'] });
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast?.({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    const handleEmployeeSelect = (e) => {
        setEmployeeName(e.target.value);
        setExcessMultiplier('1');
    };

    const handleAddSalary = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Recording salary payouts is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        if (!employeeName || !amount || !payoutDate) return;

        try {
            await createSalary.mutateAsync({
                employeeName,
                amount,
                description,
                date: buildManilaTimestamp(payoutDate),
            });
            addToast?.({
                title: 'Success',
                description: 'Salary recorded successfully',
                variant: 'success',
            });

            setAmount('');
            setEmployeeName('');
            setDescription('Salary Payout');
            setPayoutDate(formatInTimeZone(new Date(), TIME_ZONE, 'yyyy-MM-dd'));
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast?.({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    const handleSaveEmployee = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (editingEmpId && !canEditDeleteRecords) return;
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Managing staff profiles is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        if (!empFormName.trim()) return;

        try {
            if (editingEmpId) {
                await manageEmployee.mutateAsync({
                    action: 'EDIT',
                    employee: {
                        id: editingEmpId,
                        name: empFormName.trim(),
                        default_salary: empFormSalary,
                        salary_type: empFormSalaryType,
                        container_multiplier:
                            empFormSalaryType === 'per_container' ? empFormMultiplier : null,
                    },
                });
                addToast?.({ title: 'Updated', description: 'Employee updated.', variant: 'success' });
            } else {
                await manageEmployee.mutateAsync({
                    action: 'ADD',
                    employee: {
                        name: empFormName.trim(),
                        default_salary: empFormSalary,
                        salary_type: empFormSalaryType,
                        container_multiplier:
                            empFormSalaryType === 'per_container' ? empFormMultiplier : null,
                    },
                });
                addToast?.({ title: 'Added', description: 'New employee added.', variant: 'success' });
            }
            setEditingEmpId(null);
            setEmpFormName('');
            setEmpFormSalary('');
            setEmpFormSalaryType('per_day');
            setEmpFormMultiplier('');
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast?.({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    const handleEditClick = (emp) => {
        if (!canEditDeleteRecords) return;
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Editing staff profiles is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        setEditingEmpId(emp.id);
        setEmpFormName(emp.name);
        setEmpFormSalary(emp.default_salary);
        setEmpFormSalaryType(emp.salary_type || 'per_day');
        setEmpFormMultiplier(emp.container_multiplier || '');
    };

    const handleDeleteEmployee = async (id) => {
        if (!canEditDeleteRecords) return;
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Deleting staff profiles is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        if (!window.confirm('Delete this employee profile? Past salaries will still show in history.'))
            return;
        try {
            await manageEmployee.mutateAsync({ action: 'DELETE', employee: { id } });
            addToast?.({ title: 'Deleted', description: 'Employee removed.', variant: 'success' });
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast?.({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    return (
        <div className="salary-page w-full max-w-7xl mx-auto overflow-x-clip px-2 py-2.5 sm:p-6 space-y-3 sm:space-y-6 pb-28 md:pb-8 transition-colors dark:[color-scheme:dark]">
            <Head>
                <title>Salary Monitoring | Seaside POS</title>
            </Head>

            <style jsx global>{`
                @media (max-width: 639px) {
                    .app:has(.salary-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.salary-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                    .salary-page .rounded-3xl {
                        border-radius: 0.875rem !important;
                    }
                    .salary-page .p-5,
                    .salary-page .p-6 {
                        padding: 0.75rem !important;
                    }
                }
            `}</style>

            <div className="flex flex-wrap sm:flex-nowrap justify-between items-start sm:items-center gap-2.5 px-0.5 sm:px-0">
                <div className="min-w-0 flex-1">
                    <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                        <span>Salary Monitoring</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
                        {isDemo
                            ? 'Viewing sample payroll and salary records in read-only demo mode.'
                            : 'Manage staff salaries, scheduled payroll deductions, and manual records.'}
                    </p>
                </div>
                <Button
                    id="tour-sal-manage-staff"
                    type="button"
                    onClick={() => setIsManageModalOpen(true)}
                    variant="outline"
                    className="h-9 px-3 text-xs font-bold rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-2xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                    <Users className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                    <span>Manage Staff</span>
                </Button>
            </div>

            {showPageLoader && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex justify-center shadow-2xs">
                    <InlineWaterLoader
                        text="Loading salary data..."
                        variant="neon-ring"
                        className="py-2 min-h-0"
                    />
                </div>
            )}

            <div
                id="tour-sal-mobile-tabs"
                className="flex xl:hidden bg-slate-100 dark:bg-slate-900 p-1 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs gap-1"
            >
                <button
                    type="button"
                    onClick={() => setMobileTab('payroll')}
                    className={`flex-1 py-2.5 px-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        mobileTab === 'payroll'
                            ? 'bg-[#8DB600] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <Calculator className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Process &amp; Log</span>
                </button>
                <button
                    type="button"
                    onClick={() => setMobileTab('history')}
                    className={`flex-1 py-2.5 px-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        mobileTab === 'history'
                            ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <History className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Payout History</span>
                </button>
            </div>

            <div
                className={
                    mobileTab === 'payroll'
                        ? 'grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-6 items-start'
                        : 'hidden xl:grid xl:grid-cols-2 gap-3 sm:gap-6 items-start'
                }
            >
                <div id="tour-sal-auto-payroll" className="min-w-0">
                    <AutoPayrollCard
                        payrollEmpId={payrollEmpId}
                        setPayrollEmpId={setPayrollEmpId}
                        payrollDate={payrollDate}
                        setPayrollDate={setPayrollDate}
                        employees={employees}
                        activeDeductions={activeDeductions}
                        payrollGross={payrollGross}
                        payrollTotalDeductions={payrollTotalDeductions}
                        payrollNet={payrollNet}
                        handleProcessPayroll={handleProcessPayroll}
                        isPending={processDeductionsMutation.isPending || isDemo}
                        isDemo={isDemo}
                    />
                </div>

                <div id="tour-sal-manual-salary" className="min-w-0">
                    <ManualSalaryCard
                        employeeName={employeeName}
                        handleEmployeeSelect={handleEmployeeSelect}
                        employees={employees}
                        amount={amount}
                        setAmount={setAmount}
                        payoutDate={payoutDate}
                        setPayoutDate={setPayoutDate}
                        description={description}
                        setDescription={setDescription}
                        dailyGallons={dailyGallons}
                        excessMultiplier={excessMultiplier}
                        setExcessMultiplier={setExcessMultiplier}
                        handleAddSalary={handleAddSalary}
                        isPending={createSalary.isPending || isDemo}
                        isDemo={isDemo}
                    />
                </div>
            </div>

            <div
                id="tour-sal-history"
                className={mobileTab === 'history' ? 'block min-w-0' : 'hidden xl:block min-w-0'}
            >
                <SalaryHistoryCard
                    period={period}
                    filterEmployee={filterEmployee}
                    setFilterEmployee={setFilterEmployee}
                    employees={employees}
                    periodTotal={periodTotal}
                    customStartDate={customStartDate}
                    setCustomStartDate={setCustomStartDate}
                    customEndDate={customEndDate}
                    setCustomEndDate={setCustomEndDate}
                    handleApplyCustomDate={handleApplyCustomDate}
                    isSalaryLoading={isSalaryLoading}
                    groupedRecords={groupedRecords}
                    filteredRecords={filteredRecords}
                    handleSetPeriod={handleSetPeriod}
                    getPrevPeriod={getPrevPeriod}
                    getNextPeriod={getNextPeriod}
                    isCustomRangeActive={isCustomRangeActive}
                    isDemo={isDemo}
                />
            </div>

            <EmployeeManagementModal
                isManageModalOpen={isManageModalOpen}
                setIsManageModalOpen={setIsManageModalOpen}
                handleSaveEmployee={handleSaveEmployee}
                empFormName={empFormName}
                setEmpFormName={setEmpFormName}
                empFormSalaryType={empFormSalaryType}
                setEmpFormSalaryType={setEmpFormSalaryType}
                empFormSalary={empFormSalary}
                setEmpFormSalary={setEmpFormSalary}
                empFormMultiplier={empFormMultiplier}
                setEmpFormMultiplier={setEmpFormMultiplier}
                editingEmpId={editingEmpId}
                setEditingEmpId={setEditingEmpId}
                isPending={manageEmployee.isPending || isDemo}
                isEmpLoading={isEmpLoading}
                employees={employees}
                handleEditClick={handleEditClick}
                handleDeleteEmployee={handleDeleteEmployee}
                isDemo={isDemo}
                canEditDeleteRecords={canEditDeleteRecords}
            />

            <EmployeeManagementModalTour isModalOpen={isManageModalOpen} />

            <SalaryMonitoringTour
                isDataLoading={showPageLoader}
                mobileTab={mobileTab}
                onSwitchMobileTab={setMobileTab}
                isManageModalOpen={isManageModalOpen}
                isDemo={isDemo}
            />
        </div>
    );
}