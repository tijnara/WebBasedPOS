// src/hooks/useVehicles.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { addMonths, addDays } from 'date-fns';
import { useStore } from '../store/useStore';
import { FILTER_CONFIG } from '../config/constants';

const DEMO_STORE_ID = 900001;
const DAY_MS = 24 * 60 * 60 * 1000;

function getManilaDateYmd(dateObj) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(dateObj);
    } catch {
        return new Date(dateObj).toISOString().slice(0, 10);
    }
}

export const isWithin24HoursOfDate = (now, targetDate) => {
    if (!targetDate) return false;
    const nowDate = now instanceof Date ? now : new Date(now);
    const target = targetDate instanceof Date ? targetDate : new Date(targetDate);
    if (Number.isNaN(nowDate.getTime()) || Number.isNaN(target.getTime())) {
        return false;
    }

    // Align same-day check strictly to Asia/Manila calendar days
    if (getManilaDateYmd(nowDate) === getManilaDateYmd(target)) {
        return true;
    }

    const diffMs = nowDate.getTime() - target.getTime();
    return diffMs >= 0 && diffMs <= DAY_MS;
};

function buildManilaTargetDate(dateStr, timeStr = '09:00') {
    const cleanDate = String(dateStr || '').trim().slice(0, 10);
    const cleanTime = /^\d{2}:\d{2}/.test(String(timeStr || '').trim())
        ? String(timeStr).trim().slice(0, 5)
        : '09:00';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;
    const target = new Date(`${cleanDate}T${cleanTime}:00+08:00`);
    return Number.isNaN(target.getTime()) ? null : target;
}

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

const EMPTY_MAINTENANCE_ALERTS = {
    dueVehicles: [],
    dueFilters: [],
    goodFilters: [],
    notDueFilters: [],
    overdueVehicles: [],
    overdueFilters: [],
    dueSoonFilters: [],
    dueSoonVehicles: [],
    allVehicles: [],
    allFilters: [],
    waterTestAlert: null,
    hasDueAlerts: false,
    hasOverdue: false,
};

function getSyntheticDemoVehicles() {
    const now = new Date();
    const replaced40DaysAgo = new Date(now.getTime() - 40 * DAY_MS);
    const replaced84DaysAgo = new Date(now.getTime() - 84 * DAY_MS);

    return [
        {
            id: 9921,
            store_id: DEMO_STORE_ID,
            name: 'Delivery Trike #1 — Engine Oil & Brake Check (Demo)',
            plate_number: 'DEMO-101',
            lifespan_days: 90,
            lifespan_months: 3,
            created_at: replaced40DaysAgo.toISOString(),
            lastReplaced: replaced40DaysAgo,
            dueDate: addDays(replaced40DaysAgo, 90),
            daysPassed: 40,
            daysLeft: 50,
            totalLifespanDays: 90,
            isOverdue: false,
            isDueSoon: false,
            isDueWithin24h: false,
        },
        {
            id: 9922,
            store_id: DEMO_STORE_ID,
            name: 'Route Van #2 — Tire & Suspension Service (Demo)',
            plate_number: 'DEMO-202',
            lifespan_days: 90,
            lifespan_months: 3,
            created_at: replaced84DaysAgo.toISOString(),
            lastReplaced: replaced84DaysAgo,
            dueDate: addDays(replaced84DaysAgo, 90),
            daysPassed: 84,
            daysLeft: 6,
            totalLifespanDays: 90,
            isOverdue: false,
            isDueSoon: true,
            isDueWithin24h: false,
        },
    ];
}

function buildSyntheticDemoMaintenanceAlerts() {
    const now = new Date();
    const allVehicles = getSyntheticDemoVehicles();
    const dueSoonVehicles = allVehicles.filter((v) => v.isDueSoon);

    const baseFilters =
        Array.isArray(FILTER_CONFIG) && FILTER_CONFIG.length > 0
            ? FILTER_CONFIG
            : [
                {
                    id: 'sediment-1',
                    name: '5-Micron Sediment Pre-Filter',
                    lifespanDays: 30,
                    containerLimit: 1500,
                    containersText: '1,500',
                    cost: 250,
                },
                {
                    id: 'carbon-1',
                    name: 'CTO Carbon Block Filter',
                    lifespanDays: 90,
                    containerLimit: 4500,
                    containersText: '4,500',
                    cost: 480,
                },
            ];

    const allFilters = baseFilters.map((f, idx) => {
        const lifespanDays = Number(f.lifespanDays) || 30;
        const containerLimit = Number(f.containerLimit) || 1500;
        const isFirst = idx === 0;
        const daysLeft = isFirst
            ? Math.min(3, Math.max(2, lifespanDays - 2))
            : Math.max(12, lifespanDays - 10);
        const daysPassed = Math.max(0, lifespanDays - daysLeft);
        const lastReplaced = new Date(now.getTime() - daysPassed * DAY_MS);
        const timeDueDate = addDays(lastReplaced, lifespanDays);
        const containersSold = isFirst
            ? Math.round(containerLimit * 0.78)
            : Math.round(containerLimit * 0.35);
        const containersLeft = Math.max(0, containerLimit - containersSold);
        const isDueSoon = isFirst && daysLeft <= 3;

        return {
            ...f,
            lastReplaced,
            timeDueDate,
            limitReachedAt: null,
            daysPassed,
            daysLeft,
            containersSold,
            containersLeft,
            isTimeOverdue: false,
            isUsageOverdue: false,
            isOverdue: false,
            isDueSoon,
            isTimeDueWithin24h: false,
            isUsageDueWithin24h: false,
            isDueWithin24h: false,
            reason: isDueSoon ? `${daysLeft} days remaining` : '',
        };
    });

    const dueSoonFilters = allFilters.filter((f) => f.isDueSoon);
    const fiveDaysOut = new Date(now.getTime() + 5 * DAY_MS);
    const formattedTestDate = fiveDaysOut.toLocaleDateString('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });

    return {
        dueVehicles: [],
        dueFilters: [],
        goodFilters: allFilters,
        notDueFilters: allFilters,
        overdueVehicles: [],
        overdueFilters: [],
        dueSoonFilters,
        dueSoonVehicles,
        allVehicles,
        allFilters,
        waterTestAlert: {
            id: 'demo-water-test-schedule',
            testType: 'Monthly Water Microbiology Test (Demo)',
            notes: 'Synthetic schedule inside read-only Demo Sandbox',
            formattedDate: `${formattedTestDate} • 9:00 AM`,
            isOverdue: false,
            isDueSoon: true,
            daysLeft: 5,
            statusLabel: '5d left',
        },
        hasDueAlerts: false,
        hasOverdue: false,
    };
}

export function useVehicles(storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'vehicles',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            user?.id ?? null,
            isDemo,
        ],
        queryFn: async () => {
            if (!user) return [];
            if (isDemo) {
                return getSyntheticDemoVehicles().map(
                    ({
                         lastReplaced: _lr,
                         dueDate: _dd,
                         daysPassed: _dp,
                         daysLeft: _dl,
                         totalLifespanDays: _tl,
                         isOverdue: _io,
                         isDueSoon: _ids,
                         isDueWithin24h: _id24,
                         ...raw
                     }) => raw
                );
            }
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('vehicles')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('created_at', { ascending: true });
            if (error) throw error;
            return data || [];
        },
        enabled: Boolean(user) && (isDemo || targetStoreId !== null),
        refetchOnWindowFocus: false,
    });
}

export function useMaintenanceAlerts(storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'maintenance-alerts',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            user?.id ?? null,
            isDemo,
        ],
        queryFn: async () => {
            if (!user) {
                return EMPTY_MAINTENANCE_ALERTS;
            }
            if (isDemo) {
                return buildSyntheticDemoMaintenanceAlerts();
            }
            if (!targetStoreId) {
                return EMPTY_MAINTENANCE_ALERTS;
            }

            const [vehiclesRes, historyRes, configsRes, waterTestRes] =
                await Promise.all([
                    supabase
                        .from('vehicles')
                        .select('*')
                        .eq('store_id', targetStoreId)
                        .order('created_at', { ascending: true }),
                    supabase
                        .from('maintenance_history')
                        .select('*')
                        .eq('store_id', targetStoreId)
                        .order('replaced_at', { ascending: false }),
                    supabase
                        .from('filter_configs')
                        .select('*')
                        .eq('store_id', targetStoreId),
                    supabase
                        .from('water_test_schedules')
                        .select('*')
                        .eq('store_id', targetStoreId)
                        .limit(1)
                        .maybeSingle(),
                ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            const dbVehicles = vehiclesRes.data || [];
            const history = historyRes.data || [];
            const dbConfigs =
                !configsRes.error && Array.isArray(configsRes.data)
                    ? configsRes.data
                    : [];

            const latestDates = {};
            history.forEach((record) => {
                if (!latestDates[record.item_id]) {
                    latestDates[record.item_id] = record.replaced_at;
                }
            });

            const now = new Date();

            const processedVehicles = dbVehicles.map((vehicle) => {
                const lastReplaced = latestDates[vehicle.id]
                    ? new Date(latestDates[vehicle.id])
                    : new Date(vehicle.created_at || now);
                const totalLifespanDays = Math.max(
                    1,
                    Number(
                        vehicle.lifespan_days ||
                        (vehicle.lifespan_months
                            ? vehicle.lifespan_months * 30
                            : 180)
                    ) || 180
                );
                const dueDate = addDays(lastReplaced, totalLifespanDays);
                const daysPassed = Math.max(
                    0,
                    Math.floor((now - lastReplaced) / DAY_MS)
                );
                const daysLeft = Math.max(0, totalLifespanDays - daysPassed);
                const isOverdue = daysLeft === 0;
                const isDueSoon = !isOverdue && daysLeft <= 7;
                const isDueWithin24h =
                    isOverdue && isWithin24HoursOfDate(now, dueDate);

                return {
                    ...vehicle,
                    lastReplaced,
                    dueDate,
                    daysPassed,
                    daysLeft,
                    totalLifespanDays,
                    isOverdue,
                    isDueSoon,
                    isDueWithin24h,
                };
            });

            const overdueVehicles = processedVehicles.filter((v) => v.isOverdue);
            const dueSoonVehicles = processedVehicles.filter((v) => v.isDueSoon);
            const dueVehicles = processedVehicles.filter((v) => v.isDueWithin24h);

            const baseFilterList = Array.isArray(FILTER_CONFIG) ? FILTER_CONFIG : [];
            const activeFilters = baseFilterList.map((defaultFilter) => {
                const matched = dbConfigs.find(
                    (c) => String(c.id) === String(defaultFilter.id)
                );
                if (!matched) return defaultFilter;
                const resolvedLimit =
                    matched.container_limit ?? defaultFilter.containerLimit;
                return {
                    ...defaultFilter,
                    name: matched.name || defaultFilter.name,
                    lifespanDays:
                        matched.lifespan_days ?? defaultFilter.lifespanDays,
                    containerLimit: resolvedLimit,
                    containersText: Number(resolvedLimit).toLocaleString(),
                    cost: matched.cost ? Number(matched.cost) : defaultFilter.cost,
                };
            });

            // Single batched refill-sales query across all tracked filters (eliminates 21x N+1 queries)
            const filterReplacementTimestamps = activeFilters
                .map((f) => latestDates[f.id])
                .filter(Boolean)
                .map((ts) => new Date(ts).getTime())
                .filter((ms) => !Number.isNaN(ms));

            let sortedRefillSales = [];
            if (filterReplacementTimestamps.length > 0) {
                const earliestIso = new Date(
                    Math.min(...filterReplacementTimestamps)
                ).toISOString();

                const { data: salesData, error: salesError } = await supabase
                    .from('sale_items')
                    .select(
                        'quantity, product_id, product_name, products(name, category), sales!inner(saletimestamp, status, store_id)'
                    )
                    .eq('store_id', targetStoreId)
                    .eq('sales.store_id', targetStoreId)
                    .eq('sales.status', 'Completed')
                    .gte('sales.saletimestamp', earliestIso);

                if (salesError) throw salesError;

                if (Array.isArray(salesData) && salesData.length > 0) {
                    const refillSales = salesData.filter((item) => {
                        if ([2, 3, 30].includes(Number(item.product_id))) return true;
                        const pName = String(
                            item.products?.name || item.product_name || ''
                        ).toLowerCase();
                        const pCat = String(
                            item.products?.category || ''
                        ).toLowerCase();
                        return pName.includes('refill') || pCat.includes('refill');
                    });

                    sortedRefillSales = refillSales
                        .map((item) => ({
                            quantity: Number(item.quantity) || 0,
                            timestampMs: new Date(
                                item.sales?.saletimestamp || 0
                            ).getTime(),
                        }))
                        .filter((item) => !Number.isNaN(item.timestampMs))
                        .sort((a, b) => a.timestampMs - b.timestampMs);
                }
            }

            const processedFilters = activeFilters.map((filter) => {
                const replacedRaw = latestDates[filter.id];
                const lastReplaced = replacedRaw ? new Date(replacedRaw) : new Date();
                const lifespanDays = Math.max(1, Number(filter.lifespanDays) || 30);
                const containerLimit = Math.max(
                    1,
                    Number(filter.containerLimit) || 1500
                );

                const timeDueDate = addDays(lastReplaced, lifespanDays);
                const daysPassed = Math.max(
                    0,
                    Math.floor((now - lastReplaced) / DAY_MS)
                );
                const daysLeft = Math.max(0, lifespanDays - daysPassed);
                const isTimeOverdue = daysLeft === 0;
                const isTimeDueSoon = !isTimeOverdue && daysLeft <= 3;
                const isTimeDueWithin24h =
                    isTimeOverdue && isWithin24HoursOfDate(now, timeDueDate);

                let containersSold = 0;
                let limitReachedAt = null;

                if (replacedRaw && sortedRefillSales.length > 0) {
                    const replacedMs = lastReplaced.getTime();
                    let runningTotal = 0;

                    for (const saleItem of sortedRefillSales) {
                        if (saleItem.timestampMs < replacedMs) continue;
                        runningTotal += saleItem.quantity;
                        if (runningTotal >= containerLimit && !limitReachedAt) {
                            limitReachedAt = new Date(saleItem.timestampMs);
                        }
                    }
                    containersSold = runningTotal;
                }

                const isUsageOverdue = containersSold >= containerLimit;
                const isUsageDueWithin24h =
                    isUsageOverdue &&
                    (limitReachedAt
                        ? isWithin24HoursOfDate(now, limitReachedAt)
                        : isWithin24HoursOfDate(now, lastReplaced));

                const isOverdue = isTimeOverdue || isUsageOverdue;
                const isDueSoon = !isOverdue && isTimeDueSoon;
                const isDueWithin24h = isTimeDueWithin24h || isUsageDueWithin24h;
                const containersLeft = Math.max(0, containerLimit - containersSold);

                let reason = '';
                if (isTimeOverdue && isUsageOverdue) {
                    reason = `Time & usage limit reached (${containersSold}/${filter.containersText} containers)`;
                } else if (isUsageOverdue) {
                    reason = `Limit reached (${containersSold}/${filter.containersText} containers)`;
                } else if (isTimeOverdue) {
                    reason = `Lifespan reached (${lifespanDays} days)`;
                } else if (isTimeDueSoon) {
                    reason = `${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`;
                }

                return {
                    ...filter,
                    lastReplaced,
                    timeDueDate,
                    limitReachedAt,
                    daysPassed,
                    daysLeft,
                    containersSold,
                    containersLeft,
                    isTimeOverdue,
                    isUsageOverdue,
                    isOverdue,
                    isDueSoon,
                    isTimeDueWithin24h,
                    isUsageDueWithin24h,
                    isDueWithin24h,
                    reason,
                };
            });

            const overdueFilters = processedFilters.filter((f) => f.isOverdue);
            const dueSoonFilters = processedFilters.filter((f) => f.isDueSoon);
            const dueFilters = processedFilters.filter((f) => f.isDueWithin24h);
            const goodFilters = processedFilters.filter(
                (f) => !f.isDueWithin24h && !f.isOverdue
            );
            const notDueFilters = processedFilters.filter((f) => !f.isDueWithin24h);

            let waterTestSchedule =
                !waterTestRes.error && waterTestRes.data ? waterTestRes.data : null;

            if (!waterTestSchedule && typeof window !== 'undefined' && !isDemo) {
                try {
                    const cached =
                        localStorage.getItem(
                            `goodledger_water_test_schedule_${targetStoreId}`
                        ) ||
                        localStorage.getItem(
                            `seaside_water_test_schedule_${targetStoreId}`
                        ) ||
                        (targetStoreId === 1
                            ? localStorage.getItem('seaside_water_test_schedule')
                            : null);
                    if (cached) waterTestSchedule = JSON.parse(cached);
                } catch {
                    // Ignore parse error
                }
            }

            let waterTestAlert = null;
            if (waterTestSchedule?.next_test_date) {
                const targetDate = buildManilaTargetDate(
                    waterTestSchedule.next_test_date,
                    waterTestSchedule.test_time || '09:00'
                );

                if (targetDate) {
                    const diffMs = targetDate.getTime() - now.getTime();
                    const isTestOverdue = diffMs <= 0;
                    const daysLeft = isTestOverdue
                        ? 0
                        : Math.ceil(diffMs / DAY_MS);
                    const isTestDueSoon = !isTestOverdue && daysLeft <= 7;

                    if (isTestOverdue || isTestDueSoon) {
                        const formattedDate = targetDate.toLocaleDateString('en-US', {
                            timeZone: 'Asia/Manila',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                        });
                        const formattedTime = targetDate.toLocaleTimeString('en-US', {
                            timeZone: 'Asia/Manila',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                        });

                        waterTestAlert = {
                            id: 'water-test-schedule',
                            testType:
                                waterTestSchedule.test_type ||
                                'Monthly Water Quality Test',
                            notes: waterTestSchedule.notes || '',
                            formattedDate: `${formattedDate} • ${formattedTime}`,
                            isOverdue: isTestOverdue,
                            isDueSoon: isTestDueSoon,
                            daysLeft,
                            statusLabel: isTestOverdue
                                ? 'OVERDUE'
                                : daysLeft <= 1
                                    ? 'DUE TODAY'
                                    : `${daysLeft}d left`,
                        };
                    }
                }
            }

            return {
                dueVehicles,
                dueFilters,
                goodFilters,
                notDueFilters,
                overdueVehicles,
                overdueFilters,
                dueSoonFilters,
                dueSoonVehicles,
                allVehicles: processedVehicles,
                allFilters: processedFilters,
                waterTestAlert,
                hasDueAlerts: dueVehicles.length > 0 || dueFilters.length > 0,
                hasOverdue:
                    overdueVehicles.length > 0 ||
                    overdueFilters.length > 0 ||
                    Boolean(waterTestAlert?.isOverdue),
            };
        },
        enabled: Boolean(user) && (isDemo || targetStoreId !== null),
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    });
}

export const useDueMaintenance = useMaintenanceAlerts;

export function useOverdueVehicles(storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'overdue-vehicles',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            user?.id ?? null,
            isDemo,
        ],
        queryFn: async () => {
            if (!user || isDemo || !targetStoreId) return [];

            const [vehiclesRes, historyRes] = await Promise.all([
                supabase
                    .from('vehicles')
                    .select('*')
                    .eq('store_id', targetStoreId)
                    .order('created_at', { ascending: true }),
                supabase
                    .from('maintenance_history')
                    .select('*')
                    .eq('store_id', targetStoreId)
                    .order('replaced_at', { ascending: false }),
            ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            const dbVehicles = vehiclesRes.data || [];
            const history = historyRes.data || [];

            const latestDates = {};
            history.forEach((record) => {
                if (!latestDates[record.item_id]) {
                    latestDates[record.item_id] = record.replaced_at;
                }
            });

            const now = new Date();
            const processedVehicles = dbVehicles.map((vehicle) => {
                const lastReplaced = latestDates[vehicle.id]
                    ? new Date(latestDates[vehicle.id])
                    : new Date(vehicle.created_at || now);
                const totalLifespanDays = Math.max(
                    1,
                    Number(
                        vehicle.lifespan_days ||
                        (vehicle.lifespan_months
                            ? vehicle.lifespan_months * 30
                            : 180)
                    ) || 180
                );
                const dueDate = vehicle.lifespan_days
                    ? addDays(lastReplaced, Number(vehicle.lifespan_days))
                    : addMonths(lastReplaced, Number(vehicle.lifespan_months) || 6);
                const daysPassed = Math.max(
                    0,
                    Math.floor((now - lastReplaced) / DAY_MS)
                );
                const daysLeft = Math.max(0, totalLifespanDays - daysPassed);
                const timePercent = Math.min(
                    100,
                    (daysPassed / totalLifespanDays) * 100
                );

                return {
                    ...vehicle,
                    dueDate,
                    daysPassed,
                    daysLeft,
                    timePercent,
                    isOverdue: daysLeft === 0,
                    totalLifespanDays,
                };
            });

            return processedVehicles.filter((v) => v.isOverdue);
        },
        enabled: Boolean(user) && (isDemo || targetStoreId !== null),
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    });
}