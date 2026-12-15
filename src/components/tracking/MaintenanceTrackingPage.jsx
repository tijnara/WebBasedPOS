// src/components/tracking/MaintenanceTrackingPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { logActivity } from '../../hooks/useActivityLogs';
import { addDays, format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { Sliders, Droplets, Truck, AlertTriangle, FlaskConical } from 'lucide-react';

import PendingPurchases from './PendingPurchases';
import FilterList from './FilterList';
import VehicleList from './VehicleList';
import WaterTestScheduleCard from './WaterTestScheduleCard';
import MaintenanceTrackingTour from './MaintenanceTrackingTour';
import WaterTestScheduleModal from './WaterTestScheduleModal';
import MaintenanceRecordModals from './MaintenanceRecordModals';
import ManageVehiclesModal from './ManageVehiclesModal';
import { FILTER_CONFIG } from '../../config/constants';
import {
    DEFAULT_WATER_TEST_TYPES,
    DEFAULT_WATER_TEST_SCHEDULE,
    DEMO_VEHICLES,
    DEMO_HISTORY,
    computeProcessedFilters,
    computeProcessedVehicles
} from './maintenanceDefaults';

export default function MaintenanceTrackingPage({ isDemo: propIsDemo }) {
    const { user, addToast } = useStore();
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);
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

    const showPageLoader = Boolean(isLoading && !isDemo);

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
        notes: DEFAULT_WATER_TEST_SCHEDULE.notes
    });

    const [recordModal, setRecordModal] = useState({
        isOpen: false,
        itemId: null,
        itemType: null,
        itemName: '',
        customDate: format(new Date(), "yyyy-MM-dd'T'HH:mm")
    });
    const [historyModal, setHistoryModal] = useState({ isOpen: false, itemId: null, itemName: '' });
    const [manageVehiclesModal, setManageVehiclesModal] = useState(false);

    const [editFilterModal, setEditFilterModal] = useState({
        isOpen: false,
        filterId: '',
        filterName: '',
        lifespanDays: 28,
        containerLimit: 1000,
        cost: 0
    });

    const [vehicleForm, setVehicleForm] = useState({
        id: null,
        name: '',
        lifespanDays: 180,
        lifespanMonths: 6,
        purpose: '',
        lastMaintenanceDate: format(new Date(), 'yyyy-MM-dd')
    });

    const guardLiveAction = useCallback(
        (actionLabel = 'Maintenance changes') => {
            if (isDemo) {
                addToast({
                    title: 'Demo Mode',
                    description: `${actionLabel} are disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            return true;
        },
        [isDemo, addToast]
    );

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const invalidateMaintenanceCaches = () => {
        if (isDemo) return;
        queryClient.invalidateQueries({ queryKey: ['dashboard-live-maintenance-lifespans'] });
        queryClient.invalidateQueries({ queryKey: ['overdue-vehicles'] });
        queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
    };

    const checkNotifications = useCallback(
        (dates, filters) => {
            if (isDemo) return;
            const overdueItems = [];

            filters.forEach((filter) => {
                const rawDate = dates[String(filter.id)];
                const lastReplaced = rawDate ? new Date(rawDate) : new Date();
                const daysPassed = Math.floor((new Date() - lastReplaced) / (1000 * 60 * 60 * 24));
                if (daysPassed >= filter.lifespanDays) {
                    overdueItems.push(filter.name);
                }
            });

            if (overdueItems.length > 0) {
                addToast({
                    title: 'Filter Replacement Required!',
                    description: `Filters overdue by time: ${overdueItems.join(', ')}`,
                    variant: 'destructive'
                });
            }
        },
        [isDemo, addToast]
    );

    const fetchTrackingData = useCallback(async () => {
        setIsLoading(true);
        if (isDemo) {
            setFilterConfigs(FILTER_CONFIG);
            setDbVehicles(DEMO_VEHICLES);
            setFullHistory(DEMO_HISTORY);
            setUsersMap({ 'demo-user': 'Demo User' });
            setTrackingData({
                1: DEMO_HISTORY[0].replaced_at,
                'demo-veh-1': DEMO_VEHICLES[0].created_at
            });
            setUsageData({ 1: 120 });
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
                            lifespanWeeks: Math.max(1, Math.ceil((matched.lifespan_days ?? defaultFilter.lifespanDays) / 7)),
                            containerLimit: matched.container_limit ?? defaultFilter.containerLimit,
                            containersText: Number(matched.container_limit ?? defaultFilter.containerLimit).toLocaleString(),
                            cost: matched.cost ? Number(matched.cost) : defaultFilter.cost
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
                supabase.from('water_test_types').select('*').order('created_at', { ascending: true })
            ]);

            if (vehiclesRes.error) throw vehiclesRes.error;
            if (historyRes.error) throw historyRes.error;

            if (!usersRes.error && Array.isArray(usersRes.data)) {
                const map = {};
                usersRes.data.forEach((u) => {
                    if (u?.id != null) {
                        map[String(u.id)] = u.name || `Staff #${u.id}`;
                    }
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
                if (!latestDates[key]) {
                    latestDates[key] = record.replaced_at;
                }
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
                    mappedUsage[filter.id] = salesData ? salesData.reduce((sum, item) => sum + (item.quantity || 0), 0) : 0;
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
        () => computeProcessedFilters(filterConfigs, trackingData, usageData),
        [filterConfigs, trackingData, usageData]
    );

    const processedVehicles = useMemo(
        () => computeProcessedVehicles(dbVehicles, trackingData),
        [dbVehicles, trackingData]
    );

    const overdueFilters = processedFilters.filter((f) => f.isOverdue);
    const totalOverdueCost = overdueFilters.reduce((sum, f) => sum + Number(f.cost || 0) * Number(f.pcs || 1), 0);
    const overdueVehicles = processedVehicles.filter((v) => v.isOverdue);

    const modalHistoryRecords = useMemo(() => {
        if (!historyModal.itemId) return [];
        return fullHistory.filter((h) => String(h.item_id) === String(historyModal.itemId));
    }, [fullHistory, historyModal.itemId]);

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
            testType: waterTestSchedule?.test_type || waterTestTypes[0]?.name || 'Monthly Bacteriological & Physico-Chemical Test',
            notes: waterTestSchedule?.notes || ''
        });
    };

    const handleSelectTestType = (selectedName) => {
        const matched = waterTestTypes.find((t) => t.name === selectedName);
        setWaterTestModal((prev) => ({
            ...prev,
            testType: selectedName,
            intervalDays: matched?.default_interval_days ? Number(matched.default_interval_days) : prev.intervalDays
        }));
    };

    const handleAddNewTestType = async () => {
        if (!isAdmin || !guardLiveAction('Adding water test types')) return;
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
                intervalDays: Number(existing.default_interval_days || prev.intervalDays)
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
                .insert([{
                    name: cleanName,
                    default_interval_days: defaultInterval,
                    created_by: user?.id || null
                }])
                .select()
                .single();

            let createdItem = data;
            if (error) {
                if (error.code === '42P01' || error.code === 'PGRST205') {
                    createdItem = {
                        id: `local-${Date.now()}`,
                        name: cleanName,
                        default_interval_days: defaultInterval
                    };
                    addToast({
                        title: 'Added Locally (Run SQL Migration)',
                        description: 'Run the water_test_types SQL in Supabase to persist across all devices.',
                        variant: 'warning'
                    });
                } else {
                    throw error;
                }
            } else {
                await logActivity({
                    user,
                    action: 'CREATE',
                    entity_type: 'MAINTENANCE',
                    description: `Added new water test type: "${cleanName}" (${defaultInterval}-day cycle)`
                });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

                addToast({
                    title: 'Test Type Saved',
                    description: `"${cleanName}" saved to database and selected.`,
                    variant: 'success'
                });
            }

            const updatedList = [...waterTestTypes, createdItem];
            setWaterTestTypes(updatedList);
            if (typeof window !== 'undefined') {
                localStorage.setItem('seaside_water_test_types', JSON.stringify(updatedList));
            }

            setWaterTestModal((prev) => ({
                ...prev,
                testType: createdItem.name,
                intervalDays: defaultInterval
            }));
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
        if (!isAdmin || !guardLiveAction('Deleting water test types') || !typeObj) return;
        if (!window.confirm(`Remove "${typeObj.name}" from saved water test types?`)) return;

        try {
            if (typeof typeObj.id === 'number') {
                const { error } = await supabase
                    .from('water_test_types')
                    .delete()
                    .eq('id', typeObj.id);
                if (error) throw error;
            }

            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'MAINTENANCE',
                description: `Removed water test type: "${typeObj.name}"`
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
                    intervalDays: Number(fallbackList[0].default_interval_days || 30)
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
        if (!isAdmin || !guardLiveAction('Saving water test schedules')) return;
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
                updated_at: new Date().toISOString()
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
                    addToast({
                        title: 'Saved Locally (Run SQL Migration)',
                        description: 'Schedule saved in browser. Run the water_test_schedules SQL in Supabase to sync across all devices.',
                        variant: 'warning'
                    });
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
                    description: `Updated Water Test Schedule: "${payload.test_type}" set for ${payload.next_test_date} at ${payload.test_time}`
                });
                invalidateMaintenanceCaches();

                addToast({
                    title: 'Water Test Scheduled',
                    description: `Countdown updated for ${format(new Date(`${payload.next_test_date}T00:00:00+08:00`), 'MMM d, yyyy')}.`,
                    variant: 'success'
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
        if (!guardLiveAction('Logging water tests')) return;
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
                replaced_by: user?.id || null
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
                updated_at: nowIso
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
                description: `Completed water quality test (${updatedSchedule.test_type}) — next test scheduled for ${nextDateStr}`
            });
            invalidateMaintenanceCaches();

            addToast({
                title: 'Water Test Logged',
                description: `Test recorded! Next water test scheduled for ${format(nextDateObj, 'MMM d, yyyy')}.`,
                variant: 'success'
            });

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
            cost: filter.cost
        });
    };

    const handleSaveFilterLimits = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!isAdmin || !guardLiveAction('Updating filter targets')) return;

        try {
            const lifespanDays = parseInt(editFilterModal.lifespanDays, 10) || 28;
            const containerLimit = parseInt(editFilterModal.containerLimit, 10) || 1000;
            const cost = parseFloat(editFilterModal.cost) || 0;

            const { error } = await supabase
                .from('filter_configs')
                .upsert({
                    id: editFilterModal.filterId,
                    name: editFilterModal.filterName,
                    lifespan_days: lifespanDays,
                    container_limit: containerLimit,
                    cost,
                    updated_at: new Date().toISOString()
                });

            if (error) throw error;

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'MAINTENANCE',
                description: `Admin updated limits for "${editFilterModal.filterName}": ${lifespanDays} days, ${containerLimit.toLocaleString()} containers`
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
            customDate: format(new Date(), "yyyy-MM-dd'T'HH:mm")
        });
    };

    const handleConfirmRecord = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!guardLiveAction('Recording maintenance') || !recordModal.customDate) return;

        const { error } = await supabase.from('maintenance_history').insert({
            item_id: String(recordModal.itemId),
            item_type: recordModal.itemType,
            replaced_at: new Date(recordModal.customDate).toISOString(),
            replaced_by: user?.id || null
        });

        if (!error) {
            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'MAINTENANCE',
                description: `Recorded ${recordModal.itemType === 'vehicle' ? 'vehicle maintenance' : 'filter replacement'} for "${recordModal.itemName}"`
            });

            addToast({
                title: 'Replacement Recorded',
                description: 'Maintenance record saved. Please record the expense manually on the Expenses page.',
                variant: 'success'
            });
            setRecordModal({ isOpen: false, itemId: null, itemType: null, itemName: '', customDate: '' });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        } else {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDeleteHistoryRecord = async (record) => {
        if (!isAdmin || !guardLiveAction('Deleting history records') || !record?.id) return;
        if (!window.confirm('Delete this maintenance history log?')) return;

        setDeletingHistoryId(record.id);
        try {
            const { error } = await supabase
                .from('maintenance_history')
                .delete()
                .eq('id', record.id);

            if (error) throw error;

            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'MAINTENANCE',
                description: `Deleted maintenance history entry for "${historyModal.itemName}" (${format(new Date(record.replaced_at), 'MMM d, yyyy h:mm a')})`
            });

            addToast({ title: 'Deleted', description: 'History record removed.', variant: 'success' });
            invalidateMaintenanceCaches();
            await fetchTrackingData();
        } catch (err) {
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setDeletingHistoryId(null);
        }
    };

    const handlePurchaseAndRecord = async () => {
        if (!guardLiveAction('Recording filter replacements') || overdueFilters.length === 0) return;
        setIsPurchasing(true);
        try {
            const historyPromises = overdueFilters.map((f) => supabase.from('maintenance_history').insert({
                item_id: String(f.id),
                item_type: 'filter',
                replaced_at: new Date().toISOString(),
                replaced_by: user?.id || null
            }));
            const results = await Promise.all(historyPromises);

            for (const res of results) {
                if (res.error) throw res.error;
            }

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'MAINTENANCE',
                description: `Recorded replacement for ${overdueFilters.length} overdue filter(s)`
            });

            addToast({
                title: 'Replacement Recorded',
                description: 'Filter counters reset. Please record the expense manually on the Expenses page.',
                variant: 'success'
            });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        } catch (error) {
            addToast({ title: 'Error', description: error.message || 'Failed to record filter replacement.', variant: 'destructive' });
        } finally {
            setIsPurchasing(false);
        }
    };

    const handleSaveVehicle = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!guardLiveAction('Saving vehicles') || !vehicleForm.name.trim()) return;

        try {
            let vehicleId = vehicleForm.id;
            const lifespanDays = parseInt(vehicleForm.lifespanDays, 10) || Math.max(1, (vehicleForm.lifespanMonths || 6) * 30);
            const lifespanMonths = Math.max(1, Math.round(lifespanDays / 30));

            if (vehicleId) {
                const { error } = await supabase.from('vehicles').update({
                    name: vehicleForm.name.trim(),
                    lifespan_days: lifespanDays,
                    lifespan_months: lifespanMonths,
                    purpose: vehicleForm.purpose.trim()
                }).eq('id', vehicleId);

                if (error) throw error;
                await logActivity({
                    user,
                    action: 'UPDATE',
                    entity_type: 'MAINTENANCE',
                    description: `Updated vehicle "${vehicleForm.name.trim()}" (${lifespanDays}-day maintenance interval)`
                });
                addToast({ title: 'Updated', description: 'Vehicle updated successfully.', variant: 'success' });
            } else {
                const { data, error } = await supabase.from('vehicles').insert({
                    name: vehicleForm.name.trim(),
                    lifespan_days: lifespanDays,
                    lifespan_months: lifespanMonths,
                    purpose: vehicleForm.purpose.trim()
                }).select().single();

                if (error) throw error;
                vehicleId = data.id;
                await logActivity({
                    user,
                    action: 'CREATE',
                    entity_type: 'MAINTENANCE',
                    description: `Added new vehicle "${vehicleForm.name.trim()}" (${lifespanDays}-day maintenance interval)`
                });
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
                    replaced_by: user?.id || null
                });
                if (historyError) throw historyError;
            }

            setVehicleForm({
                id: null,
                name: '',
                lifespanDays: 180,
                lifespanMonths: 6,
                purpose: '',
                lastMaintenanceDate: format(new Date(), 'yyyy-MM-dd')
            });
            invalidateMaintenanceCaches();
            await fetchTrackingData();
        } catch (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleDeleteVehicle = async (id) => {
        if (!guardLiveAction('Deleting vehicles')) return;
        if (!window.confirm('Delete this vehicle? Its history will remain but detached.')) return;

        const targetVehicle = dbVehicles.find((v) => v.id === id);
        const { error } = await supabase.from('vehicles').delete().eq('id', id);
        if (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        } else {
            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'MAINTENANCE',
                description: `Deleted vehicle "${targetVehicle?.name || `ID #${id}`}"`
            });
            addToast({ title: 'Deleted', description: 'Vehicle removed.', variant: 'success' });
            invalidateMaintenanceCaches();
            fetchTrackingData();
        }
    };

    const handleEditVehicleClick = (v) => {
        const rawDate = trackingData[String(v.id)];
        const lastDate = rawDate
            ? format(new Date(rawDate), 'yyyy-MM-dd')
            : format(new Date(), 'yyyy-MM-dd');

        const days = v.lifespan_days || (v.lifespan_months ? v.lifespan_months * 30 : 180);

        setVehicleForm({
            id: v.id,
            name: v.name,
            lifespanDays: days,
            lifespanMonths: v.lifespan_months || Math.round(days / 30),
            purpose: v.purpose || '',
            lastMaintenanceDate: lastDate
        });
        setManageVehiclesModal(true);
    };

    const dropdownTestTypes = useMemo(() => {
        const list = [...waterTestTypes];
        if (
            waterTestModal.testType &&
            !list.some((t) => t.name.toLowerCase() === waterTestModal.testType.toLowerCase())
        ) {
            list.unshift({
                id: 'current-active',
                name: waterTestModal.testType,
                default_interval_days: waterTestModal.intervalDays || 30
            });
        }
        return list;
    }, [waterTestTypes, waterTestModal.testType, waterTestModal.intervalDays]);

    const selectedTypeObj = waterTestTypes.find((t) => t.name === waterTestModal.testType);

    return (
        <div className="maintenance-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-4 transition-colors">
            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.maintenance-page) .main,
                    .app:has(.maintenance-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.maintenance-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.maintenance-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-3 border-b border-slate-200 dark:border-slate-800 pb-2.5 sm:pb-3 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <span>Filter &amp; Maintenance Tracking</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                        {isDemo
                            ? 'Viewing sample filter, water test, and fleet records in read-only demo mode.'
                            : 'Monitor water filtration lifespans, laboratory water test schedules, and delivery vehicle servicing.'}
                    </p>
                </div>
                {isAdmin && (
                    <div
                        id="tour-maint-admin-actions"
                        className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0"
                    >
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleOpenWaterTestModal}
                            className="w-full sm:w-auto h-9 px-3 sm:px-3.5 text-xs font-bold border-cyan-200 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 rounded-xl shadow-2xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        >
                            <FlaskConical className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                            <span className="truncate">Water Test Schedule</span>
                        </Button>

                        <Button
                            type="button"
                            variant="primary"
                            onClick={() => setManageVehiclesModal(true)}
                            className="w-full sm:w-auto h-9 px-3 sm:px-3.5 text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        >
                            <Sliders className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Manage Vehicles</span>
                        </Button>
                    </div>
                )}
            </div>

            <div
                id="tour-maint-tabs"
                className="flex items-center gap-1.5 sm:gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl sm:rounded-2xl w-full sm:w-max border border-slate-200/80 dark:border-slate-700/60 select-none"
            >
                <button
                    type="button"
                    onClick={() => setActiveTab('filters')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                        activeTab === 'filters'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                    <Droplets className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="truncate">Water Filters</span>
                    <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded-full font-bold">
                        {processedFilters.length}
                    </span>
                    {overdueFilters.length > 0 && (
                        <span className="flex items-center gap-0.5 text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.2 rounded-full animate-pulse">
                            <AlertTriangle className="w-2.5 h-2.5" /> {overdueFilters.length}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('fleet')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                        activeTab === 'fleet'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                    <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Fleet &amp; Logistics</span>
                    <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded-full font-bold">
                        {processedVehicles.length}
                    </span>
                    {overdueVehicles.length > 0 && (
                        <span className="flex items-center gap-0.5 text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.2 rounded-full animate-pulse">
                            <AlertTriangle className="w-2.5 h-2.5" /> {overdueVehicles.length}
                        </span>
                    )}
                </button>
            </div>

            {showPageLoader ? (
                <div className="py-12 sm:py-16 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800">
                    <InlineWaterLoader text="Loading maintenance records..." variant="neon-ring" />
                </div>
            ) : (
                <div className="space-y-2.5 sm:space-y-4">
                    {activeTab === 'filters' && (
                        <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-5 items-start">
                            <div
                                id="tour-maint-filter-sidebar"
                                className="w-full lg:w-80 shrink-0 order-first lg:order-last space-y-2.5 sm:space-y-4"
                            >
                                <PendingPurchases
                                    overdueFilters={overdueFilters}
                                    totalOverdueCost={totalOverdueCost}
                                    handlePurchaseAndRecord={handlePurchaseAndRecord}
                                    isPurchasing={isPurchasing}
                                    isDemo={isDemo}
                                />

                                <WaterTestScheduleCard
                                    schedule={waterTestSchedule}
                                    isAdmin={isAdmin && !isDemo}
                                    isSaving={isSavingWaterTest}
                                    onOpenScheduleModal={handleOpenWaterTestModal}
                                    onRecordTestComplete={handleRecordWaterTestComplete}
                                    onViewHistory={() =>
                                        setHistoryModal({
                                            isOpen: true,
                                            itemId: 'water_test',
                                            itemName: waterTestSchedule?.test_type || 'Water Quality Test'
                                        })
                                    }
                                />
                            </div>

                            <div
                                id="tour-maint-filter-list"
                                className="flex-1 w-full order-last lg:order-first"
                            >
                                <FilterList
                                    processedFilters={processedFilters}
                                    handleReplace={(id) => handleOpenRecordModal(id, filterConfigs.find((f) => f.id === id)?.name, 'filter')}
                                    handleViewHistory={(id) => setHistoryModal({ isOpen: true, itemId: id, itemName: filterConfigs.find((f) => f.id === id)?.name })}
                                    handleEditFilter={handleOpenEditFilter}
                                    isAdmin={isAdmin && !isDemo}
                                    isPurchasing={isPurchasing}
                                    isDemo={isDemo}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === 'fleet' && (
                        <div id="tour-maint-vehicle-list" className="w-full">
                            <VehicleList
                                processedVehicles={processedVehicles}
                                handleReplace={(id) => handleOpenRecordModal(id, dbVehicles.find((v) => v.id === id)?.name, 'vehicle')}
                                handleViewHistory={(id) => setHistoryModal({ isOpen: true, itemId: id, itemName: dbVehicles.find((v) => v.id === id)?.name })}
                                handleEditVehicle={handleEditVehicleClick}
                                isAdmin={isAdmin && !isDemo}
                                isPurchasing={isPurchasing}
                                isDemo={isDemo}
                            />
                        </div>
                    )}
                </div>
            )}

            <WaterTestScheduleModal
                waterTestModal={waterTestModal}
                setWaterTestModal={setWaterTestModal}
                dropdownTestTypes={dropdownTestTypes}
                selectedTypeObj={selectedTypeObj}
                waterTestTypes={waterTestTypes}
                isAddingTestType={isAddingTestType}
                setIsAddingTestType={setIsAddingTestType}
                newTestTypeName={newTestTypeName}
                setNewTestTypeName={setNewTestTypeName}
                newTestTypeInterval={newTestTypeInterval}
                setNewTestTypeInterval={setNewTestTypeInterval}
                isSavingTestType={isSavingTestType}
                isSavingWaterTest={isSavingWaterTest}
                isDemo={isDemo}
                onSelectTestType={handleSelectTestType}
                onAddNewTestType={handleAddNewTestType}
                onDeleteTestType={handleDeleteTestType}
                onSaveWaterTestSchedule={handleSaveWaterTestSchedule}
                preventEnterReload={preventEnterReload}
            />

            <MaintenanceRecordModals
                editFilterModal={editFilterModal}
                setEditFilterModal={setEditFilterModal}
                onSaveFilterLimits={handleSaveFilterLimits}
                recordModal={recordModal}
                setRecordModal={setRecordModal}
                onConfirmRecord={handleConfirmRecord}
                historyModal={historyModal}
                setHistoryModal={setHistoryModal}
                modalHistoryRecords={modalHistoryRecords}
                usersMap={usersMap}
                isAdmin={isAdmin}
                isDemo={isDemo}
                deletingHistoryId={deletingHistoryId}
                onDeleteHistoryRecord={handleDeleteHistoryRecord}
                preventEnterReload={preventEnterReload}
            />

            <ManageVehiclesModal
                isOpen={manageVehiclesModal}
                onOpenChange={setManageVehiclesModal}
                vehicleForm={vehicleForm}
                setVehicleForm={setVehicleForm}
                dbVehicles={dbVehicles}
                isDemo={isDemo}
                onSaveVehicle={handleSaveVehicle}
                onEditVehicleClick={handleEditVehicleClick}
                onDeleteVehicle={handleDeleteVehicle}
                preventEnterReload={preventEnterReload}
            />

            <MaintenanceTrackingTour
                isDataLoading={showPageLoader}
                activeTab={activeTab}
                isWaterTestModalOpen={waterTestModal.isOpen}
                isManageVehiclesModalOpen={manageVehiclesModal}
                isDemo={isDemo}
            />
        </div>
    );
}