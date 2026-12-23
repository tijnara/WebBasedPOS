// src/hooks/useMaintenanceTracking.js
import { useState, useEffect, useMemo, useCallback } from 'react';
import { addDays, format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import {
    DEFAULT_WATER_TEST_TYPES,
    DEFAULT_WATER_TEST_SCHEDULE,
} from '../components/tracking/maintenanceConstants';
import {
    buildDropdownTestTypes,
    buildProcessedFilters,
    buildProcessedVehicles,
} from '../components/tracking/maintenanceCalculations';
import { FILTER_CONFIG } from '../config/constants';

const EMPTY_VEHICLE_FORM = () => ({
    id: null,
    name: '',
    lifespanDays: 180,
    lifespanMonths: 6,
    purpose: '',
    lastMaintenanceDate: format(new Date(), 'yyyy-MM-dd'),
});

export function useMaintenanceTracking() {
    const { user, addToast } = useStore();
    const isDemo = Boolean(user?.isDemo);
    const queryClient = useQueryClient();

    const isAdmin = Boolean(
        user && (
            user.isadmin === true ||
            user.isAdmin === true ||
            user.isSuperAdmin === true ||
            String(user.role?.name || user.role || '').toLowerCase().includes('admin')
        )
    );

    const [activeTab, setActiveTab] = useState('filters');
    const [filterConfigs, setFilterConfigs] = useState(FILTER_CONFIG);
    const [trackingData, setTrackingData] = useState({});
    const [usageData, setUsageData] = useState({});
    const [dbVehicles, setDbVehicles] = useState([]);
    const [fullHistory, setFullHistory] = useState([]);
    const [usersMap, setUsersMap] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isPurchasing, setIsPurchasing] = useState(false);
    const [deletingHistoryId, setDeletingHistoryId] = useState(null);

    const [waterTestSchedule, setWaterTestSchedule] = useState(DEFAULT_WATER_TEST_SCHEDULE);
    const [waterTestTypes, setWaterTestTypes] = useState(DEFAULT_WATER_TEST_TYPES);
    const [isSavingWaterTest, setIsSavingWaterTest] = useState(false);
    const [isAddingTestType, setIsAddingTestType] = useState(false);
    const [newTestTypeName, setNewTestTypeName] = useState('');
    const [newTestTypeInterval, setNewTestTypeInterval] = useState(30);
    const [isSavingTestType, setIsSavingTestType] = useState(false);

    const [waterTestModal, setWaterTestModal] = useState({
        isOpen: false,
        nextTestDate: DEFAULT_WATER_TEST_SCHEDULE.next_test_date,
        testTime: '09:00',
        intervalDays: 30,
        testType: DEFAULT_WATER_TEST_SCHEDULE.test_type,
        notes: DEFAULT_WATER_TEST_SCHEDULE.notes,
    });

    const [recordModal, setRecordModal] = useState({
        isOpen: false,
        itemId: null,
        itemType: null,
        itemName: '',
        customDate: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    });
    const [historyModal, setHistoryModal] = useState({ isOpen: false, itemId: null, itemName: '' });
    const [manageVehiclesModal, setManageVehiclesModal] = useState(false);

    const [editFilterModal, setEditFilterModal] = useState({
        isOpen: false,
        filterId: '',
        filterName: '',
        lifespanDays: 28,
        containerLimit: 1000,
        cost: 0,
    });

    const [vehicleForm, setVehicleForm] = useState(EMPTY_VEHICLE_FORM);

    const invalidateMaintenanceCaches = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: ['dashboard-live-maintenance-lifespans'] });
        queryClient.invalidateQueries({ queryKey: ['overdue-vehicles'] });
        queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
    }, [queryClient]);

    const checkNotifications = useCallback((dates, filters) => {
        const now = new Date();
        const overdueItems = filters
            .filter((filter) => {
                const rawDate = dates[String(filter.id)];
                const lastReplaced = rawDate ? new Date(rawDate) : now;
                const daysPassed = Math.floor((now - lastReplaced) / (1000 * 60 * 60 * 24));
                return daysPassed >= filter.lifespanDays;
            })
            .map((filter) => filter.name);

        if (overdueItems.length > 0) {
            addToast({
                title: 'Filter Replacement Required!',
                description: `Filters overdue by time: ${overdueItems.join(', ')}`,
                variant: 'destructive',
            });
        }
    }, [addToast]);

    const fetchTrackingData = useCallback(async () => {
        setIsLoading(true);
        if (isDemo) {
            setIsLoading(false);
            return;
        }

        try {
            let activeFilters = FILTER_CONFIG;
            try {
                const { data: dbConfigs, error: configError } = await supabase
                    .from('filter_configs')
                    .select('*');

                if (!configError && dbConfigs && dbConfigs.length > 0) {
                    activeFilters = FILTER_CONFIG.map((defaultFilter) => {
                        const matched = dbConfigs.find((c) => String(c.id) === String(defaultFilter.id));
                        if (!matched) return defaultFilter;
                        return {
                            ...defaultFilter,
                            lifespanDays: matched.lifespan_days ?? defaultFilter.lifespanDays,
                            lifespanWeeks: Math.max(
                                1,
                                Math.ceil((matched.lifespan_days ?? defaultFilter.lifespanDays) / 7)
                            ),
                            containerLimit: matched.container_limit ?? defaultFilter.containerLimit,
                            containersText: Number(
                                matched.container_limit ?? defaultFilter.containerLimit
                            ).toLocaleString(),
                            cost: matched.cost ? Number(matched.cost) : defaultFilter.cost,
                        };
                    });
                }
            } catch (err) {
                console.warn('Using default filter config:', err.message);
            }
            setFilterConfigs(activeFilters);

            const [vehiclesRes, historyRes, usersRes, waterTestRes, testTypesRes] = await Promise.all([
                supabase.from('vehicles').select('*').order('created_at', { ascending: true }),
                supabase
                    .from('maintenance_history')
                    .select('*')
                    .order('replaced_at', { ascending: false })
                    .order('created_at', { ascending: false }),
                supabase.from('users').select('id, name'),
                supabase.from('water_test_schedules').select('*').eq('id', 1).maybeSingle(),
                supabase.from('water_test_types').select('*').order('created_at', { ascending: true }),
            ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            if (!usersRes.error && Array.isArray(usersRes.data)) {
                const map = {};
                usersRes.data.forEach((u) => {
                    if (u?.id != null) map[String(u.id)] = u.name || `Staff #${u.id}`;
                });
                setUsersMap(map);
            }

            if (!waterTestRes.error && waterTestRes.data) {
                setWaterTestSchedule(waterTestRes.data);
            } else if (typeof window !== 'undefined') {
                const cached = localStorage.getItem('seaside_water_test_schedule');
                if (cached) {
                    try {
                        setWaterTestSchedule(JSON.parse(cached));
                    } catch {
                        // Ignore parse errors
                    }
                }
            }

            if (!testTypesRes.error && Array.isArray(testTypesRes.data) && testTypesRes.data.length > 0) {
                setWaterTestTypes(testTypesRes.data);
            } else if (typeof window !== 'undefined') {
                const cachedTypes = localStorage.getItem('seaside_water_test_types');
                if (cachedTypes) {
                    try {
                        const parsed = JSON.parse(cachedTypes);
                        if (Array.isArray(parsed) && parsed.length > 0) setWaterTestTypes(parsed);
                    } catch {
                        // Ignore parse errors
                    }
                }
            }

            const vehiclesList = vehiclesRes.data || [];
            const historyList = historyRes.data || [];
            setDbVehicles(vehiclesList);
            setFullHistory(historyList);

            const latestDates = {};
            historyList.forEach((record) => {
                const key = String(record.item_id);
                if (!latestDates[key]) latestDates[key] = record.replaced_at;
            });
            setTrackingData(latestDates);

            const mappedUsage = {};
            for (const filter of activeFilters) {
                const latestFilterDate = latestDates[String(filter.id)];
                if (latestFilterDate) {
                    const { data: salesData, error: salesError } = await supabase
                        .from('sale_items')
                        .select('quantity, sales!inner(saletimestamp, status)')
                        .in('product_id', [2, 3, 30])
                        .eq('sales.status', 'Completed')
                        .gte('sales.saletimestamp', latestFilterDate);

                    if (salesError) throw salesError;
                    mappedUsage[filter.id] = salesData
                        ? salesData.reduce((sum, item) => sum + (item.quantity || 0), 0)
                        : 0;
                } else {
                    mappedUsage[filter.id] = 0;
                }
            }
            setUsageData(mappedUsage);

            checkNotifications(latestDates, activeFilters);
        } catch (error) {
            console.error('Error fetching data:', error);
            addToast({ title: 'Error', description: 'Failed to load tracking data.', variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }, [isDemo, addToast, checkNotifications]);

    useEffect(() => {
        fetchTrackingData();
    }, [fetchTrackingData]);

    const processedFilters = useMemo(
        () => buildProcessedFilters(filterConfigs, trackingData, usageData),
        [filterConfigs, trackingData, usageData]
    );
    const processedVehicles = useMemo(
        () => buildProcessedVehicles(dbVehicles, trackingData),
        [dbVehicles, trackingData]
    );
    const overdueFilters = useMemo(() => processedFilters.filter((f) => f.isOverdue), [processedFilters]);
    const totalOverdueCost = useMemo(
        () => overdueFilters.reduce((sum, f) => sum + Number(f.cost || 0) * Number(f.pcs || 1), 0),
        [overdueFilters]
    );
    const overdueVehicles = useMemo(() => processedVehicles.filter((v) => v.isOverdue), [processedVehicles]);

    const modalHistoryRecords = useMemo(() => {
        if (!historyModal.itemId) return [];
        return fullHistory.filter((h) => String(h.item_id) === String(historyModal.itemId));
    }, [fullHistory, historyModal.itemId]);

    const dropdownTestTypes = useMemo(
        () => buildDropdownTestTypes(waterTestTypes, waterTestModal.testType, waterTestModal.intervalDays),
        [waterTestTypes, waterTestModal.testType, waterTestModal.intervalDays]
    );
    const selectedTypeObj = useMemo(
        () => waterTestTypes.find((t) => t.name === waterTestModal.testType),
        [waterTestTypes, waterTestModal.testType]
    );

    const handleOpenWaterTestModal = () => {
        if (!isAdmin) return;
        setIsAddingTestType(false);
        setNewTestTypeName('');
        setNewTestTypeInterval(30);
        setWaterTestModal({
            isOpen: true,
            nextTestDate: waterTestSchedule?.next_test_date || format(addDays(new Date(), 15), 'yyyy-MM-dd'),
            testTime: waterTestSchedule?.test_time || '09:00',
            intervalDays: Number(waterTestSchedule?.interval_days || 30),
            testType:
                waterTestSchedule?.test_type ||
                waterTestTypes[0]?.name ||
                'Monthly Bacteriological & Physico-Chemical Test',
            notes: waterTestSchedule?.notes || '',
        });
    };

    const handleSelectTestType = (selectedName) => {
        const matched = waterTestTypes.find((t) => t.name === selectedName);
        setWaterTestModal((prev) => ({
            ...prev,
            testType: selectedName,
            intervalDays: matched?.default_interval_days
                ? Number(matched.default_interval_days)
                : prev.intervalDays,
        }));
    };

    const handleAddNewTestType = async () => {
        if (!isAdmin || isDemo) return;
        const cleanName = newTestTypeName.trim();
        if (!cleanName) {
            addToast({ title: 'Name Required', description: 'Please enter a water test type name.', variant: 'destructive' });
            return;
        }

        const existing = waterTestTypes.find((t) => t.name.toLowerCase() === cleanName.toLowerCase());
        if (existing) {
            setWaterTestModal((prev) => ({
                ...prev,
                testType: existing.name,
                intervalDays: Number(existing.default_interval_days || prev.intervalDays),
            }));
            setIsAddingTestType(false);
            setNewTestTypeName('');
            addToast({ title: 'Selected Existing Type', description: `"${existing.name}" is already in the list.`, variant: 'success' });
            return;
        }

        setIsSavingTestType(true);
        try {
            const defaultInterval = Math.max(1, parseInt(newTestTypeInterval, 10) || 30);
            const { data, error } = await supabase
                .from('water_test_types')
                .insert([{ name: cleanName, default_interval_days: defaultInterval, created_by: user?.id || null }])
                .select()
                .single();

            let createdItem = data;
            if (error) {
                if (error.code === '42P01' || error.code === 'PGRST205') {
                    createdItem = { id: `local-${Date.now()}`, name: cleanName, default_interval_days: defaultInterval };
                    addToast({ title: 'Added Locally (Run SQL Migration)', description: 'Run the water_test_types SQL in Supabase to persist across all devices.', variant: 'warning' });
                } else {
                    throw error;
                }
            } else {
                await logActivity({
                    user,
                    action: 'CREATE',
                    entity_type: 'MAINTENANCE',
                    description: `Added new water test type: "${cleanName}" (${defaultInterval}-day cycle)`,
                });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                addToast({ title: 'Test Type Saved', description: `"${cleanName}" saved to database and selected.`, variant: 'success' });
            }

            const updatedList = [...waterTestTypes, createdItem];
            setWaterTestTypes(updatedList);
            if (typeof window !== 'undefined') {
                localStorage.setItem('seaside_water_test_types', JSON.stringify(updatedList));
            }
            setWaterTestModal((prev) => ({ ...prev, testType: createdItem.name, intervalDays: defaultInterval }));
            setNewTestTypeName('');
            setIsAddingTestType(false);
        } catch (err) {
            console.error('Error saving water test type:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSavingTestType(false);
        }
    };

    const handleDeleteTestType = async (typeObj) => {
        if (!isAdmin || isDemo || !typeObj) return;
        if (!window.confirm(`Remove "${typeObj.name}" from saved water test types?`)) return;

        try {
            if (typeof typeObj.id === 'number') {
                const { error } = await supabase.from('water_test_types').delete().eq('id', typeObj.id);
                if (error) throw error;
            }
            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'MAINTENANCE',
                description: `Removed water test type: "${typeObj.name}"`,
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            const updatedList = waterTestTypes.filter((t) => t.name !== typeObj.name);
            const fallbackList = updatedList.length > 0 ? updatedList : DEFAULT_WATER_TEST_TYPES;
            setWaterTestTypes(fallbackList);
            if (typeof window !== 'undefined') {
                localStorage.setItem('seaside_water_test_types', JSON.stringify(fallbackList));
            }
            if (waterTestModal.testType === typeObj.name) {
                setWaterTestModal((prev) => ({
                    ...prev,
                    testType: fallbackList[0].name,
                    intervalDays: Number(fallbackList[0].default_interval_days || 30),
                }));
            }
            addToast({ title: 'Removed', description: `"${typeObj.name}" removed.`, variant: 'success' });
        } catch (err) {
            console.error('Error deleting water test type:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    const handleSaveWaterTestSchedule = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!isAdmin || isDemo) return;
        setIsSavingWaterTest(true);

        try {
            const payload = {
                id: 1,
                next_test_date: waterTestModal.nextTestDate,
                test_time: waterTestModal.testTime || '09:00',
                interval_days: Math.max(1, parseInt(waterTestModal.intervalDays, 10) || 30),
                test_type: waterTestModal.testType.trim() || 'Monthly Water Quality Test',
                notes: waterTestModal.notes.trim(),
                last_tested_at: waterTestSchedule?.last_tested_at || null,
                updated_by: user?.id || null,
                updated_at: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from('water_test_schedules')
                .upsert(payload, { onConflict: 'id' })
                .select()
                .single();

            if (error) {
                if (typeof window !== 'undefined') {
                    localStorage.setItem('seaside_water_test_schedule', JSON.stringify(payload));
                }
                setWaterTestSchedule(payload);
                if (error.code === '42P01' || error.code === 'PGRST205') {
                    addToast({ title: 'Saved Locally (Run SQL Migration)', description: 'Schedule saved in browser. Run the water_test_schedules SQL in Supabase to sync across all devices.', variant: 'warning' });
                } else {
                    throw error;
                }
            } else {
                setWaterTestSchedule(data);
                if (typeof window !== 'undefined') {
                    localStorage.setItem('seaside_water_test_schedule', JSON.stringify(data));
                }
                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'MAINTENANCE',
                    description: `Updated Water Test Schedule: "${payload.test_type}" set for ${payload.next_test_date} at ${payload.test_time}`,
                });
                invalidateMaintenanceCaches();
                addToast({
                    title: 'Water Test Scheduled',
                    description: `Countdown updated for ${format(new Date(`${payload.next_test_date}T00:00:00+08:00`), 'MMM d, yyyy')}.`,
                    variant: 'success',
                });
            }
            setWaterTestModal((prev) => ({ ...prev, isOpen: false }));
        } catch (err) {
            console.error('Water test schedule save error:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSavingWaterTest(false);
        }
    };

    const handleRecordWaterTestComplete = async () => {
        if (isDemo) return;
        setIsSavingWaterTest(true);

        try {
            const nowIso = new Date().toISOString();
            const intervalDays = Math.max(1, Number(waterTestSchedule?.interval_days || 30));
            const manilaTodayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
            const nextDateObj = addDays(new Date(`${manilaTodayStr}T12:00:00+08:00`), intervalDays);
            const nextDateStr = format(nextDateObj, 'yyyy-MM-dd');

            const { error: histErr } = await supabase.from('maintenance_history').insert({
                item_id: 'water_test',
                item_type: 'water_test',
                replaced_at: nowIso,
                replaced_by: user?.id || null,
            });
            if (histErr) throw histErr;

            const updatedSchedule = {
                id: 1,
                next_test_date: nextDateStr,
                test_time: waterTestSchedule?.test_time || '09:00',
                interval_days: intervalDays,
                test_type: waterTestSchedule?.test_type || 'Monthly Bacteriological & Physico-Chemical Test',
                notes: waterTestSchedule?.notes || 'Water quality parameters are normal. No immediate lab testing action required until scheduled date.',
                last_tested_at: nowIso,
                updated_by: user?.id || null,
                updated_at: nowIso,
            };

            const { data, error: schedErr } = await supabase
                .from('water_test_schedules')
                .upsert(updatedSchedule, { onConflict: 'id' })
                .select()
                .single();

            const finalSched = !schedErr && data ? data : updatedSchedule;
            setWaterTestSchedule(finalSched);
            if (typeof window !== 'undefined') {
                localStorage.setItem('seaside_water_test_schedule', JSON.stringify(finalSched));
            }
            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'MAINTENANCE',
                description: `Completed water quality test (${updatedSchedule.test_type}) — next test scheduled for ${nextDateStr}`,
            });
            invalidateMaintenanceCaches();
            addToast({ title: 'Water Test Logged', description: `Test recorded! Next water test scheduled for ${format(nextDateObj, 'MMM d, yyyy')}.`, variant: 'success' });
            await fetchTrackingData();
        } catch (err) {
            console.error('Error recording water test:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSavingWaterTest(false);
        }
    };

    const handleOpenEditFilter = (filter) => {
        if (!isAdmin) return;
        setEditFilterModal({
            isOpen: true,
            filterId: filter.id,
            filterName: filter.name,
            lifespanDays: filter.lifespanDays,
            containerLimit: filter.containerLimit || 1000,
            cost: filter.cost,
        });
    };

    const handleSaveFilterLimits = async () => {
        if (!isAdmin || isDemo) return;
        try {
            const lifespanDays = parseInt(editFilterModal.lifespanDays, 10) || 28;
            const containerLimit = parseInt(editFilterModal.containerLimit, 10) || 1000;
            const cost = parseFloat(editFilterModal.cost) || 0;

            const { error } = await supabase.from('filter_configs').upsert({
                id: editFilterModal.filterId,
                name: editFilterModal.filterName,
                lifespan_days: lifespanDays,
                container_limit: containerLimit,
                cost,
                updated_at: new Date().toISOString(),
            });
            if (error) throw error;

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'MAINTENANCE',
                description: `Admin updated limits for "${editFilterModal.filterName}": ${lifespanDays} days, ${containerLimit.toLocaleString()} containers`,
            });
            addToast({ title: 'Limits Updated', description: 'Filter lifespan and container target updated.', variant: 'success' });
            setEditFilterModal((prev) => ({ ...prev, isOpen: false }));
            invalidateMaintenanceCaches();
            await fetchTrackingData();
        } catch (err) {
            console.error('Filter limits save error:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    const handleOpenRecordModal = (id, name, type) => {
        setRecordModal({
            isOpen: true,
            itemId: id,
            itemName: name,
            itemType: type,
            customDate: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        });
    };

    const handleConfirmRecord = async () => {
        if (isDemo || !recordModal.customDate) return;
        const { error } = await supabase.from('maintenance_history').insert({
            item_id: String(recordModal.itemId),
            item_type: recordModal.itemType,
            replaced_at: new Date(recordModal.customDate).toISOString(),
            replaced_by: user?.id || null,
        });
        if (!error) {
            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'MAINTENANCE',
                description: `Recorded ${recordModal.itemType === 'vehicle' ? 'vehicle maintenance' : 'filter replacement'} for "${recordModal.itemName}"`,
            });
            addToast({ title: 'Replacement Recorded', description: 'Maintenance record saved. Please record the expense manually on the Expenses page.', variant: 'success' });
            setRecordModal({ isOpen: false, itemId: null, itemType: null, itemName: '', customDate: '' });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        } else {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDeleteHistoryRecord = async (record) => {
        if (!isAdmin || isDemo || !record?.id) return;
        if (!window.confirm('Delete this maintenance history log?')) return;
        setDeletingHistoryId(record.id);
        try {
            const { error } = await supabase.from('maintenance_history').delete().eq('id', record.id);
            if (error) throw error;
            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'MAINTENANCE',
                description: `Deleted maintenance history entry for "${historyModal.itemName}" (${format(new Date(record.replaced_at), 'MMM d, yyyy h:mm a')})`,
            });
            addToast({ title: 'Deleted', description: 'History record removed.', variant: 'success' });
            invalidateMaintenanceCaches();
            await fetchTrackingData();
        } catch (err) {
            console.error('Error deleting history record:', err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setDeletingHistoryId(null);
        }
    };

    const handlePurchaseAndRecord = async () => {
        if (isDemo || overdueFilters.length === 0) return;
        setIsPurchasing(true);
        try {
            const results = await Promise.all(
                overdueFilters.map((f) =>
                    supabase.from('maintenance_history').insert({
                        item_id: String(f.id),
                        item_type: 'filter',
                        replaced_at: new Date().toISOString(),
                        replaced_by: user?.id || null,
                    })
                )
            );
            for (const res of results) {
                if (res.error) throw res.error;
            }
            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'MAINTENANCE',
                description: `Recorded replacement for ${overdueFilters.length} overdue filter(s)`,
            });
            addToast({ title: 'Replacement Recorded', description: 'Filter counters reset. Please record the expense manually on the Expenses page.', variant: 'success' });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        } catch (error) {
            addToast({ title: 'Error', description: error.message || 'Failed to record filter replacement.', variant: 'destructive' });
        } finally {
            setIsPurchasing(false);
        }
    };

    const handleSaveVehicle = async () => {
        if (isDemo || !vehicleForm.name.trim()) return;
        try {
            let vehicleId = vehicleForm.id;
            const lifespanDays = parseInt(vehicleForm.lifespanDays, 10) || Math.max(1, (vehicleForm.lifespanMonths || 6) * 30);
            const lifespanMonths = Math.max(1, Math.round(lifespanDays / 30));

            if (vehicleId) {
                const { error } = await supabase.from('vehicles').update({
                    name: vehicleForm.name.trim(),
                    lifespan_days: lifespanDays,
                    lifespan_months: lifespanMonths,
                    purpose: vehicleForm.purpose.trim(),
                }).eq('id', vehicleId);
                if (error) throw error;
                await logActivity({ user, action: 'UPDATE', entity_type: 'MAINTENANCE', description: `Updated vehicle "${vehicleForm.name.trim()}" (${lifespanDays}-day maintenance interval)` });
                addToast({ title: 'Updated', description: 'Vehicle updated successfully.', variant: 'success' });
            } else {
                const { data, error } = await supabase.from('vehicles').insert({
                    name: vehicleForm.name.trim(),
                    lifespan_days: lifespanDays,
                    lifespan_months: lifespanMonths,
                    purpose: vehicleForm.purpose.trim(),
                }).select().single();
                if (error) throw error;
                vehicleId = data.id;
                await logActivity({ user, action: 'CREATE', entity_type: 'MAINTENANCE', description: `Added new vehicle "${vehicleForm.name.trim()}" (${lifespanDays}-day maintenance interval)` });
                addToast({ title: 'Added', description: 'New vehicle added.', variant: 'success' });
            }

            const currentTrackedDate = trackingData[String(vehicleId)]
                ? format(new Date(trackingData[String(vehicleId)]), 'yyyy-MM-dd')
                : null;
            if (!currentTrackedDate || currentTrackedDate !== vehicleForm.lastMaintenanceDate) {
                const dateObj = new Date(`${vehicleForm.lastMaintenanceDate}T12:00:00+08:00`);
                const { error: historyError } = await supabase.from('maintenance_history').insert({
                    item_id: String(vehicleId),
                    item_type: 'vehicle',
                    replaced_at: dateObj.toISOString(),
                    replaced_by: user?.id || null,
                });
                if (historyError) throw historyError;
            }

            setVehicleForm(EMPTY_VEHICLE_FORM());
            invalidateMaintenanceCaches();
            await fetchTrackingData();
        } catch (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDeleteVehicle = async (id) => {
        if (isDemo) return addToast({ title: 'Demo Mode', description: 'Deleting vehicles is disabled in demo mode.', variant: 'warning' });
        if (!window.confirm('Delete this vehicle? Its history will remain but detached.')) return;

        const targetVehicle = dbVehicles.find((v) => v.id === id);
        const { error } = await supabase.from('vehicles').delete().eq('id', id);
        if (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        } else {
            await logActivity({ user, action: 'DELETE', entity_type: 'MAINTENANCE', description: `Deleted vehicle "${targetVehicle?.name || `ID #${id}`}"` });
            addToast({ title: 'Deleted', description: 'Vehicle removed.', variant: 'success' });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        }
    };

    const handleEditVehicleClick = (v) => {
        const rawDate = trackingData[String(v.id)];
        const lastDate = rawDate ? format(new Date(rawDate), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
        const days = v.lifespan_days || (v.lifespan_months ? v.lifespan_months * 30 : 180);

        setVehicleForm({
            id: v.id,
            name: v.name,
            lifespanDays: days,
            lifespanMonths: v.lifespan_months || Math.round(days / 30),
            purpose: v.purpose || '',
            lastMaintenanceDate: lastDate,
        });
        setManageVehiclesModal(true);
    };

    return {
        isDemo,
        isAdmin,
        activeTab,
        setActiveTab,
        filterConfigs,
        dbVehicles,
        usersMap,
        isLoading,
        isPurchasing,
        deletingHistoryId,
        waterTestSchedule,
        waterTestTypes,
        isSavingWaterTest,
        isAddingTestType,
        setIsAddingTestType,
        newTestTypeName,
        setNewTestTypeName,
        newTestTypeInterval,
        setNewTestTypeInterval,
        isSavingTestType,
        waterTestModal,
        setWaterTestModal,
        recordModal,
        setRecordModal,
        historyModal,
        setHistoryModal,
        manageVehiclesModal,
        setManageVehiclesModal,
        editFilterModal,
        setEditFilterModal,
        vehicleForm,
        setVehicleForm,
        resetVehicleForm: () => setVehicleForm(EMPTY_VEHICLE_FORM()),
        processedFilters,
        processedVehicles,
        overdueFilters,
        totalOverdueCost,
        overdueVehicles,
        modalHistoryRecords,
        dropdownTestTypes,
        selectedTypeObj,
        handleOpenWaterTestModal,
        handleSelectTestType,
        handleAddNewTestType,
        handleDeleteTestType,
        handleSaveWaterTestSchedule,
        handleRecordWaterTestComplete,
        handleOpenEditFilter,
        handleSaveFilterLimits,
        handleOpenRecordModal,
        handleConfirmRecord,
        handleDeleteHistoryRecord,
        handlePurchaseAndRecord,
        handleSaveVehicle,
        handleDeleteVehicle,
        handleEditVehicleClick,
    };
}