// src/components/tracking/maintenanceConstants.js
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

export function preventEnterReload(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
    }
}