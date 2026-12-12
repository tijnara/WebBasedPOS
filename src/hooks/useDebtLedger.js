// src/hooks/useDebtLedger.js
import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { useDebts } from './useDebts';
import { useEmployees } from './useEmployees';

const DEMO_STORE_ID = 900001;

export const getManilaDateStr = (dateObj = new Date()) => {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(dateObj);
    } catch {
        return dateObj.toISOString().slice(0, 10);
    }
};

export const formatManilaDisplayDate = (rawDate) => {
    if (!rawDate) return '—';
    try {
        const str = String(rawDate).trim().slice(0, 10);
        const parsed = /^\d{4}-\d{2}-\d{2}$/.test(str)
            ? new Date(`${str}T12:00:00+08:00`)
            : new Date(rawDate);
        if (Number.isNaN(parsed.getTime())) return String(rawDate);
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(parsed);
    } catch {
        return String(rawDate);
    }
};

export const toManilaTimestampMs = (rawDate) => {
    if (!rawDate) return 0;
    const str = String(rawDate).trim().slice(0, 10);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(str)
        ? new Date(`${str}T00:00:00+08:00`)
        : new Date(rawDate);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

export const normalizeName = (val) => String(val || '').trim().toLowerCase();

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

const computeMetrics = (list) => {
    let original = currency(0);
    let paid = currency(0);
    let remaining = currency(0);

    list.forEach((d) => {
        original = original.add(d.total_debt_amount);
        paid = paid.add(d.totalPaid);
        remaining = remaining.add(d.remainingDebt);
    });

    return {
        original: original.format({ symbol: '₱' }),
        paid: paid.format({ symbol: '₱' }),
        remaining: remaining.format({ symbol: '₱' }),
        activeCount: list.filter((d) => d.remainingDebt > 0).length,
        clearedCount: list.filter((d) => d.remainingDebt <= 0).length,
        totalCount: list.length,
    };
};

export function useDebtLedger({
                                  userId = null,
                                  isDemo = false,
                                  activeTab = 'company',
                                  statusFilter = 'active',
                              }) {
    const queryClient = useQueryClient?.() || null;
    const sessionUser = useStore((s) => s.user);
    const effectiveIsDemo = Boolean(
        isDemo || sessionUser?.isDemo || Number(sessionUser?.store_id) === DEMO_STORE_ID
    );
    const parsedStoreId = Number(sessionUser?.store_id);
    const targetStoreId =
        !effectiveIsDemo && Number.isFinite(parsedStoreId) && parsedStoreId > 0
            ? parsedStoreId
            : null;

    const { data: debts = [], isLoading, refetch } = useDebts();
    const { data: employees = [] } = useEmployees();

    // Scope debt_additions strictly to this store's debt IDs so cross-tenant notes/creators never leak
    const storeDebtIds = useMemo(
        () =>
            Array.from(
                new Set(
                    (debts || [])
                        .map((d) => Number(d?.id))
                        .filter((id) => Number.isFinite(id) && id > 0)
                )
            ).sort((a, b) => a - b),
        [debts]
    );

    const storeDebtIdsSignature = storeDebtIds.join(',');

    const { data: debtAdditions = [], refetch: refetchAdditions } = useQuery({
        queryKey: [
            'debt-additions',
            effectiveIsDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            effectiveIsDemo,
            storeDebtIdsSignature,
        ],
        enabled: effectiveIsDemo || (targetStoreId !== null && storeDebtIds.length > 0),
        queryFn: async () => {
            if (effectiveIsDemo || !targetStoreId || storeDebtIds.length === 0) {
                return [];
            }

            const { data, error } = await supabase
                .from('debt_additions')
                .select(
                    'id, debt_id, date_incurred, amount_added, reason, created_by, created_at, creator:created_by(name)'
                )
                .in('debt_id', storeDebtIds)
                .order('date_incurred', { ascending: false })
                .order('id', { ascending: false });

            if (error) {
                console.warn('debt_additions lookup skipped:', error.message);
                return [];
            }
            return data || [];
        },
    });

    const employeeById = useMemo(() => {
        const map = {};
        (employees || []).forEach((emp) => {
            if (emp?.id !== undefined && emp?.id !== null) {
                map[String(emp.id)] = emp;
            }
        });
        return map;
    }, [employees]);

    const additionsByDebtId = useMemo(() => {
        const map = {};
        (debtAdditions || []).forEach((item) => {
            const key = String(item.debt_id);
            if (!map[key]) map[key] = [];
            map[key].push(item);
        });
        return map;
    }, [debtAdditions]);

    const { companyDebts, employeeDebts } = useMemo(() => {
        const processed = debts.map((debt) => {
            const rawPayments = debt.debt_payments || [];
            const debtPayments = rawPayments.filter((p) => {
                const pId = p.debt_id ?? p.company_debt_id ?? p.debtId;
                return pId !== undefined && pId !== null
                    ? String(pId) === String(debt.id)
                    : true;
            });

            const totalPaid = debtPayments.reduce(
                (sum, p) => sum.add(currency(p.amount_paid)),
                currency(0)
            ).value;
            const remainingDebt = Math.max(
                0,
                currency(debt.total_debt_amount).subtract(totalPaid).value
            );
            const sortedPayments = [...debtPayments].sort((a, b) => {
                const diff =
                    toManilaTimestampMs(b.date_paid) - toManilaTimestampMs(a.date_paid);
                return diff !== 0 ? diff : Number(b.id || 0) - Number(a.id || 0);
            });

            const matchedEmp = debt.employee_id ? employeeById[String(debt.employee_id)] : null;
            const resolvedEmployeeName =
                debt.employee?.name || debt.employee_name || matchedEmp?.name || null;

            const rawAdditions = additionsByDebtId[String(debt.id)] || [];
            const effectiveAdditions =
                rawAdditions.length > 0
                    ? rawAdditions
                    : Number(debt.total_debt_amount) > 0
                        ? [
                            {
                                id: 0,
                                debt_id: debt.id,
                                amount_added: Number(debt.total_debt_amount) || 0,
                                date_incurred: debt.debt_date || getManilaDateStr(),
                                reason: debt.description || 'Initial Debt Balance',
                                created_at: null,
                                isSyntheticInitial: true,
                            },
                        ]
                        : [];

            const sortedAdditions = [...effectiveAdditions].sort((a, b) => {
                const diff =
                    toManilaTimestampMs(b.date_incurred) -
                    toManilaTimestampMs(a.date_incurred);
                return diff !== 0 ? diff : Number(b.id || 0) - Number(a.id || 0);
            });

            const rawEvents = [
                ...effectiveAdditions.map((a) => ({
                    uid: `add-${a.id}-${a.date_incurred}`,
                    rawId: a.id,
                    isSyntheticInitial: Boolean(a.isSyntheticInitial),
                    sortOrderId: Number(a.id) || 0,
                    entryType: 'DEBT_ADDED',
                    amount: currency(a.amount_added).value,
                    eventDate: String(
                        a.date_incurred || debt.debt_date || getManilaDateStr()
                    ).slice(0, 10),
                    note: a.reason || 'Cash Advance / Debt Incurred',
                    recordedBy: a.creator?.name || null,
                })),
                ...debtPayments.map((p) => ({
                    uid: `pay-${p.id}-${p.date_paid}`,
                    rawId: p.id,
                    isSyntheticInitial: false,
                    sortOrderId: Number(p.id) || 0,
                    entryType: 'PAYMENT',
                    amount: currency(p.amount_paid).value,
                    eventDate: String(p.date_paid || getManilaDateStr()).slice(0, 10),
                    note:
                        debt.type === 'employee'
                            ? 'Salary Deduction / Payment'
                            : 'Debt Payment',
                    recordedBy: null,
                })),
            ];

            rawEvents.sort((a, b) => {
                const diff =
                    toManilaTimestampMs(a.eventDate) - toManilaTimestampMs(b.eventDate);
                if (diff !== 0) return diff;
                if (a.entryType !== b.entryType) {
                    return a.entryType === 'DEBT_ADDED' ? -1 : 1;
                }
                return a.sortOrderId - b.sortOrderId;
            });

            let running = currency(0);
            const timelineAsc = rawEvents.map((ev) => {
                running =
                    ev.entryType === 'DEBT_ADDED'
                        ? running.add(ev.amount)
                        : running.subtract(ev.amount);
                return {
                    ...ev,
                    runningBalance: Math.max(0, running.value),
                };
            });

            return {
                ...debt,
                resolvedEmployeeName,
                totalPaid,
                remainingDebt,
                sortedPayments,
                debt_additions: sortedAdditions,
                additionsCount: sortedAdditions.length,
                ledgerHistory: [...timelineAsc].reverse(),
            };
        });

        return {
            companyDebts: processed.filter((d) => !d.type || d.type === 'company'),
            employeeDebts: processed.filter((d) => d.type === 'employee'),
        };
    }, [debts, additionsByDebtId, employeeById]);

    const companyMetrics = useMemo(() => computeMetrics(companyDebts), [companyDebts]);
    const employeeMetrics = useMemo(() => computeMetrics(employeeDebts), [employeeDebts]);
    const currentMetrics = activeTab === 'company' ? companyMetrics : employeeMetrics;

    const displayedDebts = useMemo(() => {
        const source = activeTab === 'company' ? companyDebts : employeeDebts;
        if (statusFilter === 'active') return source.filter((d) => d.remainingDebt > 0);
        if (statusFilter === 'cleared') return source.filter((d) => d.remainingDebt <= 0);
        return source;
    }, [activeTab, companyDebts, employeeDebts, statusFilter]);

    const invalidateAllDebtQueries = async () => {
        if (effectiveIsDemo || useStore.getState()?.user?.isDemo) return;
        await Promise.all([
            refetch?.(),
            refetchAdditions?.(),
            queryClient?.invalidateQueries({ queryKey: ['debts'] }),
            queryClient?.invalidateQueries({ queryKey: ['debt-additions'] }),
            queryClient?.invalidateQueries({ queryKey: ['salary-records'] }),
            queryClient?.invalidateQueries({ queryKey: ['activity-logs'] }),
        ]);
    };

    const syncParentDebtTotalFromAdditions = async (debtId) => {
        if (effectiveIsDemo || useStore.getState()?.user?.isDemo || !targetStoreId) {
            throw new Error('Demo Mode is read-only. Debt updates are not recorded.');
        }

        const numericDebtId = parseInt(debtId, 10);
        if (Number.isNaN(numericDebtId)) {
            throw new Error('A valid debt ID is required.');
        }

        const { data: rows, error } = await supabase
            .from('debt_additions')
            .select('amount_added, date_incurred')
            .eq('debt_id', numericDebtId)
            .order('date_incurred', { ascending: false })
            .order('id', { ascending: false });

        if (error) throw error;

        if (!rows || rows.length === 0) {
            const { error: updErr } = await supabase
                .from('debts')
                .update({ total_debt_amount: 0 })
                .eq('id', numericDebtId)
                .eq('store_id', targetStoreId);
            if (updErr) throw updErr;
            return 0;
        }

        const newTotal = rows.reduce(
            (sum, r) => sum.add(currency(r.amount_added)),
            currency(0)
        ).value;
        const latestDate = rows[0]?.date_incurred || getManilaDateStr();

        const { error: updErr } = await supabase
            .from('debts')
            .update({
                total_debt_amount: newTotal,
                debt_date: latestDate,
            })
            .eq('id', numericDebtId)
            .eq('store_id', targetStoreId);

        if (updErr) throw updErr;
        return newTotal;
    };

    const findExistingActiveEmployeeDebt = (payload) => {
        if (payload?.type !== 'employee') return null;

        const incomingEmpId = payload.employee_id ?? payload.employeeId ?? null;
        const matchedEmpRecord =
            incomingEmpId !== null && incomingEmpId !== undefined && incomingEmpId !== ''
                ? employeeById[String(incomingEmpId)]
                : null;

        const incomingEmpName = normalizeName(
            payload.employee_name || payload.employeeName || matchedEmpRecord?.name || ''
        );

        const activeEmployeeDebts = employeeDebts.filter((d) => d.remainingDebt > 0);

        return (
            activeEmployeeDebts.find((d) => {
                if (
                    incomingEmpId !== null &&
                    incomingEmpId !== undefined &&
                    incomingEmpId !== '' &&
                    d.employee_id !== null &&
                    d.employee_id !== undefined &&
                    String(d.employee_id) === String(incomingEmpId)
                ) {
                    return true;
                }

                if (incomingEmpName) {
                    const debtEmpName = normalizeName(d.resolvedEmployeeName);
                    if (debtEmpName && debtEmpName === incomingEmpName) {
                        return true;
                    }

                    const descNorm = normalizeName(d.description);
                    if (
                        !d.employee_id &&
                        (descNorm === incomingEmpName ||
                            descNorm.startsWith(`${incomingEmpName} -`) ||
                            descNorm.startsWith(`${incomingEmpName}:`))
                    ) {
                        return true;
                    }
                }

                return false;
            }) || null
        );
    };

    const recordDebtAdditionRow = async ({
                                             debtRecordForBaseline = null,
                                             debtId,
                                             amountAdded,
                                             dateIncurred,
                                             reason,
                                         }) => {
        if (effectiveIsDemo || useStore.getState()?.user?.isDemo || !targetStoreId) {
            throw new Error('Demo Mode is read-only. Debt additions are not recorded.');
        }

        const numericDebtId = parseInt(debtId, 10);
        if (Number.isNaN(numericDebtId)) return;

        const creatorId = toNumericUserId(userId ?? sessionUser?.id);

        if (debtRecordForBaseline) {
            const existingRows = additionsByDebtId[String(numericDebtId)] || [];
            if (existingRows.length === 0 && Number(debtRecordForBaseline.total_debt_amount) > 0) {
                await supabase.from('debt_additions').insert([
                    {
                        debt_id: numericDebtId,
                        date_incurred: String(
                            debtRecordForBaseline.debt_date || getManilaDateStr()
                        ).slice(0, 10),
                        amount_added: currency(debtRecordForBaseline.total_debt_amount).value,
                        reason: debtRecordForBaseline.description || 'Initial Debt Balance',
                        created_by: creatorId,
                    },
                ]);
            }
        }

        const { error } = await supabase.from('debt_additions').insert([
            {
                debt_id: numericDebtId,
                date_incurred: String(dateIncurred || getManilaDateStr()).slice(0, 10),
                amount_added: currency(amountAdded).value,
                reason: reason || 'Cash Advance',
                created_by: creatorId,
            },
        ]);

        if (error) throw error;
    };

    return {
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
    };
}