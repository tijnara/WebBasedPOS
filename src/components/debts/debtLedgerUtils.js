// src/components/debts/debtLedgerUtils.js
import currency from 'currency.js';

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

export function computeDebtMetrics(list = []) {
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
}

export function buildProcessedDebts(debts = [], additionsByDebtId = {}, employeeById = {}) {
    const processed = debts.map((debt) => {
        const rawPayments = debt.debt_payments || [];
        const debtPayments = rawPayments.filter((p) => {
            const pId = p.debt_id ?? p.company_debt_id ?? p.debtId;
            return pId !== undefined && pId !== null ? String(pId) === String(debt.id) : true;
        });

        const totalPaid = debtPayments
            .reduce((sum, p) => sum.add(currency(p.amount_paid)), currency(0))
            .value;
        const remainingDebt = Math.max(
            0,
            currency(debt.total_debt_amount).subtract(totalPaid).value
        );
        const sortedPayments = [...debtPayments].sort((a, b) => {
            const diff = toManilaTimestampMs(b.date_paid) - toManilaTimestampMs(a.date_paid);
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
                toManilaTimestampMs(b.date_incurred) - toManilaTimestampMs(a.date_incurred);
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
                eventDate: String(a.date_incurred || debt.debt_date || getManilaDateStr()).slice(
                    0,
                    10
                ),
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
            const diff = toManilaTimestampMs(a.eventDate) - toManilaTimestampMs(b.eventDate);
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
}