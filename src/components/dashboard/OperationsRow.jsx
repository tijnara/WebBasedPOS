// src/components/dashboard/OperationsRow.jsx
import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { format } from 'date-fns';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { useDebts } from '../../hooks/useDebts';
import { useSettings } from '../../hooks/useSettings';
import { usePublicStore } from '../../hooks/usePublicStore';
import { useStorePermissions } from '../../hooks/useStores';
import { FILTER_CONFIG } from '../../config/constants';
import { Filter, Truck, ChevronRight, Users, UserPlus, MapPin, Wrench, CheckCircle2, MinusCircle } from 'lucide-react';

const LEGACY_FILTER_ALIASES = {
    '10_micron': ['10_micron', 'stage_1', '1', 'stage1'],
    '5_micron': ['5_micron', 'stage_2', '2', 'stage2'],
    '1_micron': ['1_micron', 'stage_3', '3', 'stage3'],
    'carbon_block': ['carbon_block', 'stage_4', '4', 'stage4']
};

export default function OperationsRow() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const user = useStore((state) => state.user);
    const [deductionsByEmployee, setDeductionsByEmployee] = useState({});

    const storeId = Number(user?.store_id) || 1;
    const { data: businessSettings } = useSettings();
    const { data: publicStore } = usePublicStore();
    const { data: storePermissions } = useStorePermissions(storeId);

    const activeStoreName = useMemo(() => {
        const rawName =
            businessSettings?.business_name ||
            publicStore?.name ||
            storePermissions?.name ||
            'Store';
        const cleaned = String(rawName).trim();
        return cleaned || 'Store';
    }, [businessSettings?.business_name, publicStore?.name, storePermissions?.name]);

    const tenantIconBadgeStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    const tenantOkPillStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    useEffect(() => {
        if (!user || user.isDemo) return;

        const channel = supabase
            .channel(`rt:dashboard-maintenance-${Date.now()}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'maintenance_history' }, () => {
                queryClient.invalidateQueries({ queryKey: ['dashboard-live-maintenance-lifespans'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'filter_configs' }, () => {
                queryClient.invalidateQueries({ queryKey: ['dashboard-live-maintenance-lifespans'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, () => {
                queryClient.invalidateQueries({ queryKey: ['dashboard-live-maintenance-lifespans'] });
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, queryClient]);

    const { data: maintenanceData, isLoading: isMaintenanceLoading } = useQuery({
        queryKey: ['dashboard-live-maintenance-lifespans', user?.isDemo],
        queryFn: async () => {
            if (user?.isDemo) {
                return {
                    filters: [
                        { id: '10_micron', name: '10 Micron Sediment', currentDays: 10, totalDays: 28, daysLeft: 18, percentUsed: 36, isOverdue: false },
                        { id: '5_micron', name: '5 Micron Sediment', currentDays: 10, totalDays: 28, daysLeft: 18, percentUsed: 36, isOverdue: false },
                        { id: '1_micron', name: '1 Micron Sediment (2 pcs)', currentDays: 10, totalDays: 28, daysLeft: 18, percentUsed: 36, isOverdue: false },
                        { id: 'carbon_block', name: 'Carbon Block (CTO) (2 pcs)', currentDays: 10, totalDays: 60, daysLeft: 50, percentUsed: 17, isOverdue: false }
                    ],
                    vehicles: [
                        { id: 'v1', name: 'Utility Tricycle (Russi/Chariot)', currentDays: 42, totalDays: 180, daysLeft: 138, percentPassed: 23, isOverdue: false },
                        { id: 'v2', name: 'Utility Van', currentDays: 42, totalDays: 180, daysLeft: 138, percentPassed: 23, isOverdue: false }
                    ],
                    minDaysLeft: 18,
                    overdueFiltersCount: 0,
                    overdueVehiclesCount: 0
                };
            }

            const [configsRes, vehiclesRes, historyRes] = await Promise.all([
                supabase.from('filter_configs').select('*'),
                supabase.from('vehicles').select('*').order('created_at', { ascending: true }),
                supabase.from('maintenance_history').select('*').order('replaced_at', { ascending: false })
            ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            const dbConfigs = !configsRes.error && Array.isArray(configsRes.data) ? configsRes.data : [];
            const vehiclesList = vehiclesRes.data || [];
            const historyList = historyRes.data || [];

            const latestDates = {};
            historyList.forEach((record) => {
                const key = String(record.item_id ?? '').trim();
                if (key && !latestDates[key] && record.replaced_at) {
                    latestDates[key] = record.replaced_at;
                }
            });

            const now = new Date();
            let minDays = Infinity;
            let overdueFiltersCount = 0;

            const processedFilters = FILTER_CONFIG.map((defaultFilter) => {
                const matchedConfig = dbConfigs.find((c) => String(c.id) === String(defaultFilter.id));
                const totalDays = Number(matchedConfig?.lifespan_days ?? defaultFilter.lifespanDays);
                const baseName = matchedConfig?.name || defaultFilter.name;
                const displayName =
                    defaultFilter.pcs > 1 && !baseName.includes('pcs')
                        ? `${baseName} (${defaultFilter.pcs} pcs)`
                        : baseName;

                const aliases = LEGACY_FILTER_ALIASES[defaultFilter.id] || [defaultFilter.id];
                let lastReplacedStr = null;
                for (const alias of aliases) {
                    if (latestDates[alias]) {
                        lastReplacedStr = latestDates[alias];
                        break;
                    }
                }

                const lastReplaced = lastReplacedStr ? new Date(lastReplacedStr) : now;
                const daysPassed = Math.max(
                    0,
                    Math.floor((now.getTime() - lastReplaced.getTime()) / (1000 * 60 * 60 * 24))
                );
                const currentDays = Math.min(daysPassed, totalDays);
                const daysLeft = Math.max(0, totalDays - daysPassed);
                const percentUsed = Math.min(100, Math.max(0, Math.round((daysPassed / totalDays) * 100)));
                const isOverdue = daysPassed >= totalDays;

                if (isOverdue) overdueFiltersCount += 1;
                if (daysLeft < minDays) minDays = daysLeft;

                return {
                    id: defaultFilter.id,
                    name: displayName,
                    currentDays,
                    totalDays,
                    daysLeft,
                    percentUsed,
                    isOverdue
                };
            });

            let overdueVehiclesCount = 0;
            const processedVehicles = vehiclesList.map((v) => {
                const totalDays = Number(v.lifespan_days || (v.lifespan_months ? v.lifespan_months * 30 : 180));
                const lastReplacedStr = latestDates[String(v.id)];
                const lastReplaced = lastReplacedStr
                    ? new Date(lastReplacedStr)
                    : new Date(v.last_serviced_at || v.created_at || now);

                const daysPassed = Math.max(
                    0,
                    Math.floor((now.getTime() - lastReplaced.getTime()) / (1000 * 60 * 60 * 24))
                );
                const currentDays = Math.min(daysPassed, totalDays);
                const daysLeft = Math.max(0, totalDays - daysPassed);
                const percentPassed = Math.min(100, Math.max(0, Math.round((daysPassed / totalDays) * 100)));
                const isOverdue = daysPassed >= totalDays;

                if (isOverdue) overdueVehiclesCount += 1;

                return {
                    id: v.id,
                    name: v.name,
                    currentDays,
                    totalDays,
                    daysLeft,
                    percentPassed,
                    isOverdue
                };
            });

            return {
                filters: processedFilters,
                vehicles: processedVehicles,
                minDaysLeft: minDays === Infinity ? 0 : minDays,
                overdueFiltersCount,
                overdueVehiclesCount
            };
        },
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        staleTime: 0
    });

    const { data: rawDebts = [], isLoading: isDebtsLoading } = useDebts();

    const handleApplyPayrollDeduction = useCallback(async (emp) => {
        const currentRemaining = Math.max(
            0,
            Number(emp.remainingDebt) - (Number(deductionsByEmployee[emp.name]) || 0)
        );
        if (currentRemaining <= 0) return;

        const applied = Math.min(500, currentRemaining);
        setDeductionsByEmployee((prev) => ({
            ...prev,
            [emp.name]: (Number(prev[emp.name]) || 0) + applied
        }));

        if (emp.primaryDebtId && user && !user.isDemo) {
            try {
                await supabase.from('debt_payments').insert([
                    {
                        debt_id: emp.primaryDebtId,
                        amount_paid: applied,
                        payment_method: 'Payroll Deduction',
                        notes: 'Dashboard live ₱500 payroll deduction'
                    }
                ]);
                queryClient.invalidateQueries({ queryKey: ['debts'] });
            } catch (err) {
                console.error('Payroll deduction persist failed:', err);
            }
        }
    }, [deductionsByEmployee, user, queryClient]);

    const { employeeDebtsList, employeeDebtMetrics } = useMemo(() => {
        const baseList = [];
        if (!rawDebts || !rawDebts.length) {
            if (user?.isDemo) {
                baseList.push(
                    { name: 'Mark Santos', remainingDebt: 4500, totalPaid: 5500, primaryDebtId: null },
                    { name: 'Jayson Ramos', remainingDebt: 6000, totalPaid: 2000, primaryDebtId: null },
                    { name: 'Arnel Dizon', remainingDebt: 4000, totalPaid: 3000, primaryDebtId: null }
                );
            }
        } else {
            const rawEmployeeDebts = rawDebts.filter((d) => d.type === 'employee');
            const employeeMap = {};

            rawEmployeeDebts.forEach((debt) => {
                const rawPayments = debt.debt_payments || [];
                const debtPayments = rawPayments.filter((p) => {
                    const pId = p.debt_id ?? p.company_debt_id ?? p.debtId;
                    return pId !== undefined && pId !== null ? String(pId) === String(debt.id) : true;
                });

                const totalPaid = debtPayments.reduce(
                    (sum, p) => sum.add(currency(p.amount_paid || 0)),
                    currency(0)
                ).value;
                const remainingDebt = currency(debt.total_debt_amount || 0).subtract(totalPaid).value;

                const empName =
                    debt.employee?.name || debt.employee_name || debt.description || `Staff #${debt.id}`;
                if (!employeeMap[empName]) {
                    employeeMap[empName] = {
                        name: empName,
                        remainingDebt: currency(0),
                        totalPaid: currency(0),
                        primaryDebtId: debt.id
                    };
                }
                employeeMap[empName].remainingDebt = employeeMap[empName].remainingDebt.add(remainingDebt);
                employeeMap[empName].totalPaid = employeeMap[empName].totalPaid.add(totalPaid);
            });

            Object.values(employeeMap).forEach((e) => {
                baseList.push({
                    name: e.name,
                    remainingDebt: e.remainingDebt.value,
                    totalPaid: e.totalPaid.value,
                    primaryDebtId: e.primaryDebtId
                });
            });
        }

        const adjusted = baseList
            .map((e) => {
                const extraDed = Number(deductionsByEmployee[e.name]) || 0;
                const nextRemaining = Math.max(0, currency(e.remainingDebt).subtract(extraDed).value);
                const nextPaid = currency(e.totalPaid).add(extraDed).value;
                return {
                    ...e,
                    remainingDebt: nextRemaining,
                    totalPaid: nextPaid
                };
            })
            .filter((e) => e.remainingDebt > 0)
            .sort((a, b) => b.remainingDebt - a.remainingDebt);

        const totalRemaining = adjusted.reduce(
            (sum, e) => sum.add(currency(e.remainingDebt)),
            currency(0)
        ).value;
        const totalPaid = adjusted.reduce(
            (sum, e) => sum.add(currency(e.totalPaid)),
            currency(0)
        ).value;

        return {
            employeeDebtsList: adjusted,
            employeeDebtMetrics: {
                totalRemaining,
                totalPaid,
                activeCount: adjusted.length
            }
        };
    }, [rawDebts, user?.isDemo, deductionsByEmployee]);

    const { data: customerAnalytics, isLoading: isCustomersLoading } = useQuery({
        queryKey: ['dashboard-customers-analytics-oct2025', user?.isDemo],
        queryFn: async () => {
            if (user?.isDemo) {
                return {
                    thisMonthAdded: 14,
                    lastMonthAdded: 9,
                    totalSinceOct2025: 186,
                    recentCustomers: [
                        { id: 101, name: 'Jimmy Dela Cruz', address: 'Laois, Labrador', created_at: '2026-10-28', phone: '0912 345 6789' },
                        { id: 102, name: 'Bombay Store', address: 'Poblacion, Labrador', created_at: '2026-10-24', phone: '0920 123 4567' },
                        { id: 103, name: 'Medel Carinderia', address: 'Bangan Necca, Labrador', created_at: '2026-10-18', phone: '0933 987 6543' }
                    ]
                };
            }

            try {
                const { data, error } = await supabase
                    .from('customers')
                    .select('id, name, phone, address, created_at')
                    .gte('created_at', '2025-10-01')
                    .order('created_at', { ascending: false });

                if (error) throw error;
                if (!data || !data.length) {
                    return { thisMonthAdded: 0, lastMonthAdded: 0, totalSinceOct2025: 0, recentCustomers: [] };
                }

                const now = new Date();
                const curYearMonth = format(now, 'yyyy-MM');
                const lastYearMonth = format(new Date(now.getFullYear(), now.getMonth() - 1, 1), 'yyyy-MM');

                let thisMonthCount = 0;
                let lastMonthCount = 0;

                data.forEach((c) => {
                    if (!c.created_at) return;
                    const ym = String(c.created_at).slice(0, 7);
                    if (ym === curYearMonth) thisMonthCount++;
                    if (ym === lastYearMonth) lastMonthCount++;
                });

                return {
                    thisMonthAdded: thisMonthCount,
                    lastMonthAdded: lastMonthCount,
                    totalSinceOct2025: data.length,
                    recentCustomers: data.slice(0, 3)
                };
            } catch (err) {
                console.error('Error loading customer acquisition:', err);
                return { thisMonthAdded: 0, lastMonthAdded: 0, totalSinceOct2025: 0, recentCustomers: [] };
            }
        },
        staleTime: 1000 * 60 * 5
    });

    const overdueFiltersCount = maintenanceData?.overdueFiltersCount || 0;
    const overdueVehiclesCount = maintenanceData?.overdueVehiclesCount || 0;
    const minDaysLeft = maintenanceData?.minDaysLeft ?? 0;
    const hasAnyIssue = overdueFiltersCount > 0 || overdueVehiclesCount > 0;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {/* 1. FILTER & FLEET LIFESPAN */}
            <div className="seaside-lift-card bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <div
                                style={tenantIconBadgeStyle}
                                className="w-8 h-8 rounded-xl flex items-center justify-center border"
                            >
                                <Filter className="w-4 h-4 stroke-[2.2]" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            </div>
                            <div>
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-none">
                                    Filter &amp; Fleet Lifespan
                                </h4>
                                <span className="text-[10px] text-slate-400 font-medium">Time Lifespan Countdown</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => router.push('/maintenance')}
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-[10px] font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                            Manage <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>

                    <div className="space-y-2 mt-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            <span>Filtration Stages</span>
                            {isMaintenanceLoading ? (
                                <span className="text-[10px] text-slate-400">Syncing...</span>
                            ) : overdueFiltersCount > 0 ? (
                                <span className="text-[10px] font-black px-1.5 py-0.5 rounded border text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 animate-pulse">
                                    {overdueFiltersCount} Overdue
                                </span>
                            ) : (
                                <span
                                    style={minDaysLeft > 7 ? tenantOkPillStyle : undefined}
                                    className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                                        minDaysLeft <= 7
                                            ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60'
                                            : ''
                                    }`}
                                >
                                    {minDaysLeft} Days Left
                                </span>
                            )}
                        </div>

                        {isMaintenanceLoading ? (
                            <div className="space-y-2 py-2">
                                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                            </div>
                        ) : (
                            (maintenanceData?.filters || []).map((f) => (
                                <div key={f.id || f.name} data-row-hover="true" className="space-y-0.5 rounded-lg py-0.5">
                                    <div className="flex justify-between items-center text-[10px] sm:text-[11px]">
                                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate pr-1">{f.name}</span>
                                        <span className={`font-bold shrink-0 ${
                                            f.isOverdue
                                                ? 'text-rose-600 dark:text-rose-400'
                                                : 'text-slate-600 dark:text-slate-400'
                                        }`}>
                                            {f.currentDays}/{f.totalDays}d ({f.percentUsed}%)
                                        </span>
                                    </div>
                                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                                        <div
                                            style={
                                                !f.isOverdue && f.percentUsed < 85
                                                    ? {
                                                        width: `${f.percentUsed}%`,
                                                        background: 'linear-gradient(90deg, var(--store-accent, #6abf45), rgba(var(--store-accent-rgb, 106, 191, 69), 0.72))',
                                                    }
                                                    : { width: `${f.percentUsed}%` }
                                            }
                                            className={`h-full rounded-full transition-all duration-300 ${
                                                f.isOverdue
                                                    ? 'bg-rose-500'
                                                    : f.percentUsed >= 85
                                                        ? 'bg-amber-500'
                                                        : ''
                                            }`}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="pt-2.5 mt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                Vehicle Fleet Maintenance
                            </span>
                            {overdueVehiclesCount > 0 ? (
                                <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                                    {overdueVehiclesCount} Service Due
                                </span>
                            ) : (
                                <span
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                    className="text-[9px] font-semibold"
                                >
                                    Good Condition
                                </span>
                            )}
                        </div>

                        {isMaintenanceLoading ? (
                            <div className="space-y-2 py-1">
                                <div className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                            </div>
                        ) : !(maintenanceData?.vehicles || []).length ? (
                            <div className="text-[11px] text-slate-400 py-2 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                No vehicles registered.
                            </div>
                        ) : (
                            <div className="space-y-2 mt-1 max-h-[155px] overflow-y-auto pr-0.5 [scrollbar-width:thin]">
                                {maintenanceData.vehicles.map((v) => {
                                    const cycleMonths = Math.round(v.totalDays / 30);
                                    const cycleLabel = v.totalDays % 30 === 0 && cycleMonths > 0
                                        ? `${cycleMonths}-month cycle`
                                        : `${v.totalDays}-day cycle`;

                                    return (
                                        <div key={v.id || v.name} data-row-hover="true" className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center justify-between text-[10px] mb-1">
                                                <span className="font-bold text-slate-800 dark:text-slate-200 truncate pr-1">{v.name}</span>
                                                <span
                                                    style={
                                                        !v.isOverdue
                                                            ? { color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }
                                                            : undefined
                                                    }
                                                    className={`font-black shrink-0 ${
                                                        v.isOverdue
                                                            ? 'text-rose-600 dark:text-rose-400'
                                                            : ''
                                                    }`}
                                                >
                                                    {v.isOverdue ? 'Service Due' : `${v.daysLeft} days left`}
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1 rounded-full overflow-hidden flex">
                                                <div
                                                    style={
                                                        !v.isOverdue
                                                            ? {
                                                                width: `${v.percentPassed}%`,
                                                                backgroundColor: 'var(--store-accent, #6abf45)',
                                                            }
                                                            : { width: `${v.percentPassed}%` }
                                                    }
                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                        v.isOverdue ? 'bg-rose-500' : ''
                                                    }`}
                                                />
                                            </div>
                                            <div className="flex justify-between items-center text-[9px] text-slate-400 mt-1">
                                                <span>{v.currentDays} / {v.totalDays} Days ({v.percentPassed}% passed)</span>
                                                <span className="truncate pl-1">{cycleLabel}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                        <Wrench className="w-3 h-3 text-slate-400" />
                        Station Readiness
                    </span>
                    <span
                        style={
                            !hasAnyIssue
                                ? { color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }
                                : undefined
                        }
                        className={`font-bold ${
                            hasAnyIssue
                                ? 'text-rose-600 dark:text-rose-400'
                                : ''
                        }`}
                    >
                        {hasAnyIssue ? 'Attention Required' : 'All Good Condition'}
                    </span>
                </div>
            </div>

            {/* 2. EMPLOYEE DEBT TO ACTIVE STORE (WITH LIVE ₱500 PAYROLL DEDUCTION) */}
            <div className="seaside-lift-card bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <div
                                style={tenantIconBadgeStyle}
                                className="w-8 h-8 rounded-xl flex items-center justify-center border"
                            >
                                <Users className="w-4 h-4 stroke-[2.2]" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            </div>
                            <div>
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-none">
                                    Employee Debt to{' '}
                                    <span style={tenantOkPillStyle} className="px-1.5 py-0.5 rounded-md border">
                                        {activeStoreName}
                                    </span>
                                </h4>
                                <span className="text-[10px] text-slate-400 font-medium">Cash Advances &amp; Payroll Balances</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => router.push('/debt-management')}
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-[10px] font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                            Manage <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-2.5">
                        <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50">
                            <span className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 block tracking-wider">Total Unpaid</span>
                            {isDebtsLoading ? (
                                <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse mt-0.5" />
                            ) : (
                                <div className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5">
                                    ₱{Number(employeeDebtMetrics.totalRemaining).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            )}
                            <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold block mt-0.5">
                                {employeeDebtMetrics.activeCount} Active {employeeDebtMetrics.activeCount === 1 ? 'Debtor' : 'Debtors'}
                            </span>
                        </div>

                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.1)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.28)',
                            }}
                            className="p-2.5 rounded-xl border"
                        >
                            <span
                                style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                className="text-[10px] font-bold uppercase block tracking-wider"
                            >
                                Total Paid
                            </span>
                            {isDebtsLoading ? (
                                <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse mt-0.5" />
                            ) : (
                                <div
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                    className="text-base sm:text-lg font-black mt-0.5"
                                >
                                    ₱{Number(employeeDebtMetrics.totalPaid).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            )}
                            <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold block mt-0.5">Amortized to Date</span>
                        </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">
                            <span>Active Debtors</span>
                            <span>Balance &amp; Payroll</span>
                        </div>

                        {isDebtsLoading ? (
                            <div className="space-y-1.5 py-1">
                                <div className="h-7 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
                            </div>
                        ) : !employeeDebtsList.length ? (
                            <div
                                style={tenantOkPillStyle}
                                className="py-3 text-center text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>All employee debts cleared!</span>
                            </div>
                        ) : (
                            <div className="space-y-1.5 max-h-[140px] sm:max-h-[155px] overflow-y-auto pr-1 [scrollbar-width:thin]">
                                {employeeDebtsList.map((emp) => (
                                    <div key={emp.name} data-row-hover="true" className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                                        <div className="min-w-0">
                                            <span className="font-bold text-slate-800 dark:text-slate-200 block truncate leading-tight">{emp.name}</span>
                                            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                                                Paid: ₱{Number(emp.totalPaid).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <div className="text-right">
                                                <span className="font-black text-rose-600 dark:text-rose-400 text-xs block">
                                                    ₱{Number(emp.remainingDebt).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </span>
                                                <span className="text-[9px] text-slate-400 font-semibold block">Unpaid</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleApplyPayrollDeduction(emp)}
                                                style={tenantOkPillStyle}
                                                title={`Deduct ₱500 from ${emp.name}'s balance`}
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:brightness-95 border text-[10px] font-extrabold transition-all cursor-pointer"
                                            >
                                                <MinusCircle className="w-3 h-3 shrink-0" />
                                                <span>-₱500</span>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Salary Deductions: ₱500 Live</span>
                    <span style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }} className="font-semibold">Staff Advances</span>
                </div>
            </div>

            {/* 3. CUSTOMER ACQUISITION (Since Oct 2025) */}
            <div className="seaside-lift-card bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between md:col-span-2 lg:col-span-1">
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <div
                                style={tenantIconBadgeStyle}
                                className="w-8 h-8 rounded-xl flex items-center justify-center border"
                            >
                                <UserPlus className="w-4 h-4 stroke-[2.2]" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            </div>
                            <div>
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-none">
                                    Customer Acquisition
                                </h4>
                                <span className="text-[10px] text-slate-400 font-medium">New Customers Since Oct 2025</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => router.push('/customer-management')}
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-[10px] font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                            Manage <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-2.5">
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">Added This Month</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                                <span
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                    className="text-xl font-black"
                                >
                                    +{customerAnalytics?.thisMonthAdded || 0}
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">clients</span>
                            </div>
                            <span className="text-[9px] text-slate-400 block mt-0.5">Prior Month: {customerAnalytics?.lastMonthAdded || 0}</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">Total Customer Base</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                                <span className="text-xl font-black text-slate-800 dark:text-slate-100">
                                    {customerAnalytics?.totalSinceOct2025 || 0}
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">registered</span>
                            </div>
                            <span className="text-[9px] text-slate-400 block mt-0.5">Since Oct 2025</span>
                        </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider mb-1.5">
                            Recently Registered
                        </span>

                        {isCustomersLoading ? (
                            <div className="space-y-1.5 py-1">
                                <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                            </div>
                        ) : !customerAnalytics?.recentCustomers?.length ? (
                            <div className="text-[11px] text-slate-400 py-2 text-center">No customer records found.</div>
                        ) : (
                            <div className="space-y-1.5">
                                {customerAnalytics.recentCustomers.map((c) => (
                                    <div key={c.id} data-row-hover="true" className="flex items-center justify-between p-1.5 px-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-[11px]">
                                        <div className="min-w-0 pr-2">
                                            <span className="font-bold text-slate-800 dark:text-slate-200 block truncate leading-tight">{c.name}</span>
                                            <span className="text-[9px] text-slate-400 flex items-center gap-0.5 truncate mt-0.5">
                                                <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                                {c.address || c.phone || 'Labrador Customer'}
                                            </span>
                                        </div>
                                        <span className="text-[9px] font-semibold text-slate-400 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                                            {c.created_at ? format(new Date(c.created_at), 'MMM d') : 'New'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Station CRM Database</span>
                    <span style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }} className="font-semibold">Live Sync</span>
                </div>
            </div>
        </div>
    );
}