// src/hooks/useVehicles.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { addMonths, addDays, subDays, isSameDay } from 'date-fns';
import { useStore } from '../store/useStore';
import { FILTER_CONFIG } from '../config/constants';

export const isWithin24HoursOfDate = (now, targetDate) => {
    if (!targetDate) return false;
    const target = new Date(targetDate);
    if (Number.isNaN(target.getTime())) return false;

    if (isSameDay(now, target)) return true;

    const diffMs = now.getTime() - target.getTime();
    if (diffMs >= 0 && diffMs <= 24 * 60 * 60 * 1000) return true;

    return false;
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

function buildDemoVehiclesAndAlerts(now = new Date()) {
    const demoVehicles = [
        {
            id: 'demo-veh-1',
            name: 'Delivery Multicab #1 (Laois / Labrador)',
            lifespan_days: 180,
            lifespan_months: 6,
            purpose: 'Oil change, brake inspection & tire rotation',
            created_at: subDays(now, 45).toISOString(),
            lastReplaced: subDays(now, 45),
            dueDate: addDays(subDays(now, 45), 180),
            daysPassed: 45,
            daysLeft: 135,
            totalLifespanDays: 180,
            isOverdue: false,
            isDueSoon: false,
            isDueWithin24h: false
        },
        {
            id: 'demo-veh-2',
            name: 'Tricycle Dispatch #2 (Poblacion / Dulacac)',
            lifespan_days: 90,
            lifespan_months: 3,
            purpose: 'Spark plug, chain & suspension check',
            created_at: subDays(now, 30).toISOString(),
            lastReplaced: subDays(now, 30),
            dueDate: addDays(subDays(now, 30), 90),
            daysPassed: 30,
            daysLeft: 60,
            totalLifespanDays: 90,
            isOverdue: false,
            isDueSoon: false,
            isDueWithin24h: false
        }
    ];

    const demoFilters = (FILTER_CONFIG || []).map((filter, idx) => {
        const daysPassed = 8 + idx * 4;
        const lifespanDays = Number(filter.lifespanDays || 28);
        const containerLimit = Number(filter.containerLimit || 1000);
        const containersSold = 240 + idx * 110;
        const lastReplaced = subDays(now, daysPassed);
        return {
            ...filter,
            lastReplaced,
            timeDueDate: addDays(lastReplaced, lifespanDays),
            limitReachedAt: null,
            daysPassed,
            daysLeft: Math.max(0, lifespanDays - daysPassed),
            containersSold,
            containersLeft: Math.max(0, containerLimit - containersSold),
            isTimeOverdue: false,
            isUsageOverdue: false,
            isOverdue: false,
            isDueSoon: false,
            isTimeDueWithin24h: false,
            isUsageDueWithin24h: false,
            isDueWithin24h: false,
            reason: ''
        };
    });

    const nextTestTarget = addDays(now, 10);
    const waterTestAlert = {
        id: 'water-test-schedule',
        testType: 'Monthly Bacteriological & Physico-Chemical Test',
        notes: 'TDS 002 PPM • Sterile sample bottles ready for station testing.',
        formattedDate: `${nextTestTarget.toLocaleDateString('en-US', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        })} • 9:00 AM`,
        isOverdue: false,
        isDueSoon: false,
        daysLeft: 10,
        statusLabel: '10d left'
    };

    return {
        demoVehicles,
        alerts: {
            dueVehicles: [],
            dueFilters: [],
            goodFilters: demoFilters,
            notDueFilters: demoFilters,
            overdueVehicles: [],
            overdueFilters: [],
            dueSoonFilters: [],
            dueSoonVehicles: [],
            allVehicles: demoVehicles,
            allFilters: demoFilters,
            waterTestAlert,
            hasDueAlerts: false,
            hasOverdue: false
        }
    };
}

export function useVehicles() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useQuery({
        queryKey: ['vehicles', user?.id, isDemo],
        queryFn: async () => {
            if (isDemo) return buildDemoVehiclesAndAlerts().demoVehicles;
            if (!user) return [];
            const { data, error } = await supabase
                .from('vehicles')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) throw error;
            return data || [];
        },
        enabled: Boolean(user),
        refetchOnWindowFocus: false
    });
}

export function useMaintenanceAlerts() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useQuery({
        queryKey: ['maintenance-alerts', user?.id, isDemo],
        queryFn: async () => {
            if (isDemo) {
                return buildDemoVehiclesAndAlerts().alerts;
            }
            if (!user) {
                return {
                    dueVehicles: [],
                    dueFilters: [],
                    overdueVehicles: [],
                    overdueFilters: [],
                    dueSoonFilters: [],
                    dueSoonVehicles: [],
                    allVehicles: [],
                    allFilters: [],
                    waterTestAlert: null,
                    hasDueAlerts: false,
                    hasOverdue: false
                };
            }

            const [vehiclesRes, historyRes, configsRes, waterTestRes] = await Promise.all([
                supabase.from('vehicles').select('*').order('created_at', { ascending: true }),
                supabase.from('maintenance_history').select('*').order('replaced_at', { ascending: false }),
                supabase.from('filter_configs').select('*'),
                supabase.from('water_test_schedules').select('*').eq('id', 1).maybeSingle()
            ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            const dbVehicles = vehiclesRes.data || [];
            const history = historyRes.data || [];
            const dbConfigs = !configsRes.error && Array.isArray(configsRes.data) ? configsRes.data : [];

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
                const totalLifespanDays = Number(
                    vehicle.lifespan_days ||
                    (vehicle.lifespan_months ? vehicle.lifespan_months * 30 : 180)
                );
                const dueDate = addDays(lastReplaced, totalLifespanDays);
                const daysPassed = Math.max(
                    0,
                    Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24))
                );
                const daysLeft = Math.max(0, totalLifespanDays - daysPassed);
                const isOverdue = daysLeft === 0;
                const isDueSoon = !isOverdue && daysLeft <= 7;
                const isDueWithin24h = isOverdue && isWithin24HoursOfDate(now, dueDate);

                return {
                    ...vehicle,
                    lastReplaced,
                    dueDate,
                    daysPassed,
                    daysLeft,
                    totalLifespanDays,
                    isOverdue,
                    isDueSoon,
                    isDueWithin24h
                };
            });

            const overdueVehicles = processedVehicles.filter((v) => v.isOverdue);
            const dueSoonVehicles = processedVehicles.filter((v) => v.isDueSoon);
            const dueVehicles = processedVehicles.filter((v) => v.isDueWithin24h);

            const activeFilters = FILTER_CONFIG.map((defaultFilter) => {
                const matched = dbConfigs.find((c) => String(c.id) === String(defaultFilter.id));
                if (!matched) return defaultFilter;
                return {
                    ...defaultFilter,
                    name: matched.name || defaultFilter.name,
                    lifespanDays: matched.lifespan_days ?? defaultFilter.lifespanDays,
                    containerLimit: matched.container_limit ?? defaultFilter.containerLimit,
                    containersText: Number(
                        matched.container_limit ?? defaultFilter.containerLimit
                    ).toLocaleString(),
                    cost: matched.cost ? Number(matched.cost) : defaultFilter.cost
                };
            });

            const filterPromises = activeFilters.map(async (filter) => {
                const lastReplaced = latestDates[filter.id]
                    ? new Date(latestDates[filter.id])
                    : new Date();
                const timeDueDate = addDays(lastReplaced, filter.lifespanDays);
                const daysPassed = Math.max(
                    0,
                    Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24))
                );
                const daysLeft = Math.max(0, filter.lifespanDays - daysPassed);
                const isTimeOverdue = daysLeft === 0;
                const isTimeDueSoon = !isTimeOverdue && daysLeft <= 3;
                const isTimeDueWithin24h = isTimeOverdue && isWithin24HoursOfDate(now, timeDueDate);

                let containersSold = 0;
                let limitReachedAt = null;

                if (latestDates[filter.id]) {
                    const { data: salesData, error: salesError } = await supabase
                        .from('sale_items')
                        .select('quantity, sales!inner(saletimestamp, status)')
                        .in('product_id', [2, 3, 30])
                        .eq('sales.status', 'Completed')
                        .gte('sales.saletimestamp', latestDates[filter.id]);

                    if (salesError) throw salesError;

                    if (salesData && salesData.length > 0) {
                        const sortedSales = [...salesData].sort(
                            (a, b) =>
                                new Date(a.sales?.saletimestamp || 0) -
                                new Date(b.sales?.saletimestamp || 0)
                        );
                        let runningTotal = 0;
                        for (const item of sortedSales) {
                            runningTotal += item.quantity || 0;
                            if (runningTotal >= filter.containerLimit && !limitReachedAt) {
                                limitReachedAt = new Date(item.sales?.saletimestamp || Date.now());
                            }
                        }
                        containersSold = runningTotal;
                    }
                }

                const isUsageOverdue = containersSold >= filter.containerLimit;
                const isUsageDueWithin24h =
                    isUsageOverdue &&
                    (limitReachedAt
                        ? isWithin24HoursOfDate(now, limitReachedAt)
                        : isWithin24HoursOfDate(now, lastReplaced));

                const isOverdue = isTimeOverdue || isUsageOverdue;
                const isDueSoon = !isOverdue && isTimeDueSoon;
                const isDueWithin24h = isTimeDueWithin24h || isUsageDueWithin24h;
                const containersLeft = Math.max(0, filter.containerLimit - containersSold);

                let reason = '';
                if (isTimeOverdue && isUsageOverdue) {
                    reason = `Time & usage limit reached (${containersSold}/${filter.containersText} containers)`;
                } else if (isUsageOverdue) {
                    reason = `Limit reached (${containersSold}/${filter.containersText} containers)`;
                } else if (isTimeOverdue) {
                    reason = `Lifespan reached (${filter.lifespanDays} days)`;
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
                    reason
                };
            });

            const processedFilters = await Promise.all(filterPromises);
            const overdueFilters = processedFilters.filter((f) => f.isOverdue);
            const dueSoonFilters = processedFilters.filter((f) => f.isDueSoon);
            const dueFilters = processedFilters.filter((f) => f.isDueWithin24h);
            const goodFilters = processedFilters.filter((f) => !f.isDueWithin24h && !f.isOverdue);
            const notDueFilters = processedFilters.filter((f) => !f.isDueWithin24h);

            let waterTestSchedule =
                !waterTestRes.error && waterTestRes.data ? waterTestRes.data : null;
            if (!waterTestSchedule && typeof window !== 'undefined') {
                try {
                    const cached = localStorage.getItem('seaside_water_test_schedule');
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
                        : Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                    const isTestDueSoon = !isTestOverdue && daysLeft <= 7;

                    if (isTestOverdue || isTestDueSoon) {
                        const formattedDate = targetDate.toLocaleDateString('en-US', {
                            timeZone: 'Asia/Manila',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        });
                        const formattedTime = targetDate.toLocaleTimeString('en-US', {
                            timeZone: 'Asia/Manila',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                        });

                        waterTestAlert = {
                            id: 'water-test-schedule',
                            testType: waterTestSchedule.test_type || 'Monthly Water Quality Test',
                            notes: waterTestSchedule.notes || '',
                            formattedDate: `${formattedDate} • ${formattedTime}`,
                            isOverdue: isTestOverdue,
                            isDueSoon: isTestDueSoon,
                            daysLeft,
                            statusLabel: isTestOverdue
                                ? 'OVERDUE'
                                : daysLeft <= 1
                                    ? 'DUE TODAY'
                                    : `${daysLeft}d left`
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
                    Boolean(waterTestAlert?.isOverdue)
            };
        },
        enabled: Boolean(user),
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false
    });
}

export const useDueMaintenance = useMaintenanceAlerts;

export function useOverdueVehicles() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useQuery({
        queryKey: ['overdue-vehicles', user?.id, isDemo],
        queryFn: async () => {
            if (isDemo || !user) return [];

            const [vehiclesRes, historyRes] = await Promise.all([
                supabase.from('vehicles').select('*').order('created_at', { ascending: true }),
                supabase.from('maintenance_history').select('*').order('replaced_at', { ascending: false })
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
                const totalLifespanDays = Number(
                    vehicle.lifespan_days ||
                    (vehicle.lifespan_months ? vehicle.lifespan_months * 30 : 180)
                );
                const dueDate = addMonths(lastReplaced, vehicle.lifespan_months || 6);
                const daysPassed = Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24));
                const daysLeft = Math.max(0, totalLifespanDays - daysPassed);
                const timePercent = Math.min(100, (daysPassed / totalLifespanDays) * 100);

                return {
                    ...vehicle,
                    dueDate,
                    daysPassed,
                    daysLeft,
                    timePercent,
                    isOverdue: daysLeft === 0,
                    totalLifespanDays
                };
            });

            return processedVehicles.filter((v) => v.isOverdue);
        },
        enabled: Boolean(user && !isDemo),
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false
    });
}