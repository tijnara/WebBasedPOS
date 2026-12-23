// src/components/tracking/maintenanceCalculations.js
export function buildProcessedFilters(filterConfigs, trackingData, usageData) {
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
            isOverdue: isTimeOverdue,
        };
    });
}

export function buildProcessedVehicles(dbVehicles, trackingData) {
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
            isOverdue: isTimeOverdue,
        };
    });
}

export function buildDropdownTestTypes(waterTestTypes, currentTestType, currentIntervalDays) {
    const list = [...waterTestTypes];
    if (
        currentTestType &&
        !list.some((t) => t.name.toLowerCase() === currentTestType.toLowerCase())
    ) {
        list.unshift({
            id: 'current-active',
            name: currentTestType,
            default_interval_days: currentIntervalDays || 30,
        });
    }
    return list;
}