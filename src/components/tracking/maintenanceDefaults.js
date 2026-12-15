// src/components/tracking/maintenanceDefaults.js
import { addDays, format } from 'date-fns';

export const DEFAULT_WATER_TEST_TYPES = [
    { id: 'default-1', name: 'Monthly Bacteriological & Physico-Chemical Test', default_interval_days: 30 },
    { id: 'default-2', name: 'Monthly Bacteriological Water Test (HPC & Coliform)', default_interval_days: 30 },
    { id: 'default-3', name: 'Semi-Annual Physico-Chemical Water Analysis', default_interval_days: 180 },
    { id: 'default-4', name: 'Weekly TDS, pH & Residual Chlorine Check', default_interval_days: 7 }
];

export const DEFAULT_WATER_TEST_SCHEDULE = {
    id: 1,
    next_test_date: format(addDays(new Date(), 15), 'yyyy-MM-dd'),
    test_time: '09:00',
    interval_days: 30,
    test_type: 'Monthly Bacteriological & Physico-Chemical Test',
    notes: 'Water quality parameters are normal. Prepare sterile sample bottles prior to scheduled lab testing.',
    last_tested_at: null
};

export const DEMO_VEHICLES = [
    {
        id: 'demo-veh-1',
        name: 'Delivery Multicab #1',
        lifespan_days: 180,
        lifespan_months: 6,
        purpose: 'Change engine oil, brake check & tune-up',
        created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString()
    }
];

export const DEMO_HISTORY = [
    {
        id: 'demo-hist-1',
        item_id: '1',
        item_type: 'filter',
        replaced_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        replaced_by: 'demo-user'
    }
];

export function computeProcessedFilters(filterConfigs, trackingData, usageData) {
    const now = new Date();
    return filterConfigs.map((filter) => {
        const rawDate = trackingData[String(filter.id)];
        const lastReplaced = rawDate ? new Date(rawDate) : now;
        const daysPassed = Math.max(0, Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24)));
        const daysLeft = Math.max(0, filter.lifespanDays - daysPassed);
        const timePercent = Math.min(100, Math.max(0, (daysPassed / filter.lifespanDays) * 100));
        const isTimeOverdue = daysPassed >= filter.lifespanDays;

        const containersSold = usageData[filter.id] || 0;
        const containerLimit = Number(filter.containerLimit || 1500);
        const containersLeft = Math.max(0, containerLimit - containersSold);
        const usagePercent = Math.min(100, Math.max(0, (containersSold / containerLimit) * 100));

        return {
            ...filter,
            daysPassed,
            daysLeft,
            timePercent,
            isTimeOverdue,
            containersSold,
            containerLimit,
            containersLeft,
            usagePercent,
            isOverdue: isTimeOverdue
        };
    });
}

export function computeProcessedVehicles(dbVehicles, trackingData) {
    const now = new Date();
    return dbVehicles.map((vehicle) => {
        const rawDate = trackingData[String(vehicle.id)];
        const lastReplaced = rawDate ? new Date(rawDate) : new Date(vehicle.created_at || now);

        const totalLifespanDays =
            vehicle.lifespan_days || (vehicle.lifespan_months ? vehicle.lifespan_months * 30 : 180);
        const daysPassed = Math.max(0, Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24)));
        const daysLeft = Math.max(0, totalLifespanDays - daysPassed);
        const timePercent = Math.min(100, Math.max(0, (daysPassed / totalLifespanDays) * 100));
        const isTimeOverdue = daysPassed >= totalLifespanDays;

        return {
            ...vehicle,
            daysPassed,
            daysLeft,
            totalLifespanDays,
            timePercent,
            isTimeOverdue,
            isOverdue: isTimeOverdue
        };
    });
}