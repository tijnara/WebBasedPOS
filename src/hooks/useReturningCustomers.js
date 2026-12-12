// src/hooks/useReturningCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);
const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

/**
 * Normalizes any YYYY-MM-DD string or Date object strictly to Asia/Manila (+08:00)
 * start/end of day without browser-local timezone drift.
 */
const normalizeManilaDate = (val, isEnd = false) => {
    if (!val) return null;
    let ymd = '';

    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
        ymd = val.trim();
    } else {
        const d = val instanceof Date ? val : new Date(val);
        if (Number.isNaN(d.getTime())) return null;
        ymd = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(d);
    }

    return new Date(`${ymd}T${isEnd ? '23:59:59.999' : '00:00:00.000'}+08:00`);
};

function getSyntheticReturningCustomers(missedStartIso, missedEndIso, endBoundDate) {
    const refOrderIso = new Date(
        Math.min(Date.now(), endBoundDate.getTime()) - 3 * 3600 * 1000
    ).toISOString();

    return [
        {
            customerName: 'Greenleaf Bakery (Demo)',
            currentTotal: 300,
            lastOrderDate: refOrderIso,
            missedPeriodStart: missedStartIso,
            missedPeriodEnd: missedEndIso,
        },
        {
            customerName: 'Southside Dental Clinic (Demo)',
            currentTotal: 180,
            lastOrderDate: refOrderIso,
            missedPeriodStart: missedStartIso,
            missedPeriodEnd: missedEndIso,
        },
    ];
}

export function useReturningCustomers(startDate, endDate, storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const currentPeriodStart = normalizeManilaDate(startDate, false);
    const currentPeriodEnd = normalizeManilaDate(endDate, true);

    const startIsoKey = currentPeriodStart ? currentPeriodStart.toISOString() : null;
    const endIsoKey = currentPeriodEnd ? currentPeriodEnd.toISOString() : null;

    return useQuery({
        queryKey: [
            'returning-customers',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            startIsoKey,
            endIsoKey,
        ],
        enabled:
            Boolean(currentPeriodStart) &&
            Boolean(currentPeriodEnd) &&
            (isDemo || targetStoreId !== null),
        queryFn: async () => {
            if (!currentPeriodStart || !currentPeriodEnd) return [];

            const twoWeeksBeforeStartIso = new Date(
                currentPeriodStart.getTime() - TWO_WEEKS_MS
            ).toISOString();
            const queryEndIso = currentPeriodEnd.toISOString();

            if (isDemo) {
                return getSyntheticReturningCustomers(
                    twoWeeksBeforeStartIso,
                    currentPeriodStart.toISOString(),
                    currentPeriodEnd
                );
            }

            if (!targetStoreId) return [];

            const { data: recentSales, error } = await supabase
                .from('sales')
                .select('customername, saletimestamp, totalamount, status, paymentmethod')
                .eq('store_id', targetStoreId)
                .gte('saletimestamp', twoWeeksBeforeStartIso)
                .lte('saletimestamp', queryEndIso);

            if (error) {
                console.error('Supabase Error in Returning Customers:', error.message);
                throw error;
            }

            const customerStats = new Map();

            (recentSales || []).forEach((sale) => {
                const status = String(sale.status || '').trim().toLowerCase();
                if (EXCLUDED_SALE_STATUSES.has(status)) return;
                if (String(sale.paymentmethod || '').toLowerCase() === 'debt deduction') return;

                const amount = Number(sale.totalamount) || 0;
                if (amount <= 0) return;

                const displayName = String(sale.customername || '').trim();
                if (!displayName) return;

                const normKey = displayName.toLowerCase().replace(/\s+/g, ' ');
                if (
                    normKey === 'walk-in' ||
                    normKey === 'walk in' ||
                    normKey === 'walk-in customer' ||
                    normKey === 'walk in customer'
                ) {
                    return;
                }

                if (!customerStats.has(normKey)) {
                    customerStats.set(normKey, {
                        displayName,
                        orderedCurrent: false,
                        orderedPrevious: false,
                        currentTotal: 0,
                        lastOrderDate: null,
                    });
                }

                const entry = customerStats.get(normKey);
                const saleDate = new Date(sale.saletimestamp);
                if (Number.isNaN(saleDate.getTime())) return;

                if (saleDate >= currentPeriodStart) {
                    entry.orderedCurrent = true;
                    entry.currentTotal += amount;

                    if (
                        !entry.lastOrderDate ||
                        saleDate > new Date(entry.lastOrderDate)
                    ) {
                        entry.lastOrderDate = saleDate.toISOString();
                    }
                } else {
                    entry.orderedPrevious = true;
                }
            });

            return Array.from(customerStats.values())
                .filter((stats) => stats.orderedCurrent && !stats.orderedPrevious)
                .sort((a, b) => b.currentTotal - a.currentTotal)
                .map((stats) => ({
                    customerName: stats.displayName,
                    currentTotal: stats.currentTotal,
                    lastOrderDate: stats.lastOrderDate,
                    missedPeriodStart: twoWeeksBeforeStartIso,
                    missedPeriodEnd: currentPeriodStart.toISOString(),
                }));
        },
    });
}