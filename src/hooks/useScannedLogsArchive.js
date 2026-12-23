// src/hooks/useScannedLogsArchive.js
import { useState, useMemo, useEffect, useRef, useCallback, startTransition } from 'react';
import { format } from 'date-fns';
import { useScannedLogs, useDeleteScannedLog } from './useScannedLogs';
import {
    MONTHS_PER_PAGE,
    createThrottledSetter,
    getManilaMonthMeta,
    getManilaWeekMeta,
    getMondaySundayBounds,
    toManilaDateStr,
} from '../components/scanned-logs/scannedLogsHelpers';

export function useScannedLogsArchive({ isDemo, canDeleteLogs, addToast }) {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [zoomLevel, setZoomLevel] = useState(1);
    const [collapsedWeeks, setCollapsedWeeks] = useState({});
    const [currentMonthPage, setCurrentMonthPage] = useState(1);

    const galleryTopRef = useRef(null);
    const syncedMonthKeyRef = useRef('');
    const throttledSearchRef = useRef(null);

    useEffect(() => {
        throttledSearchRef.current = createThrottledSetter((val) => {
            startTransition(() => {
                setSearchTerm(val);
            });
        }, 150);

        return () => {
            throttledSearchRef.current?.cancel();
        };
    }, []);

    useEffect(() => {
        setCurrentMonthPage(1);
    }, [searchTerm, startDate, endDate]);

    const handleSearchChange = useCallback((e) => {
        const nextVal = e.target.value;
        setSearchInput(nextVal);
        throttledSearchRef.current?.(nextVal);
    }, []);

    const handleClearSearch = useCallback(() => {
        throttledSearchRef.current?.cancel();
        setSearchInput('');
        setSearchTerm('');
    }, []);

    const handleClearAllFilters = useCallback(() => {
        throttledSearchRef.current?.cancel();
        setStartDate('');
        setEndDate('');
        setSearchInput('');
        setSearchTerm('');
        setCurrentMonthPage(1);
    }, []);

    const { data: logs = [], isLoading } = useScannedLogs({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        searchTerm,
    });

    const deleteLogMutation = useDeleteScannedLog();

    const { totalArchivedSales, monthlyGroups, activeManilaMonthKey } = useMemo(() => {
        const todayManilaStr = toManilaDateStr(new Date()) || format(new Date(), 'yyyy-MM-dd');
        const currentMonthKey = todayManilaStr.slice(0, 7);

        if (!Array.isArray(logs) || logs.length === 0) {
            return {
                totalArchivedSales: 0,
                monthlyGroups: [],
                activeManilaMonthKey: currentMonthKey,
            };
        }

        const { weekStartStr: currentWeekStartStr } = getMondaySundayBounds(todayManilaStr);
        const [cy, cm, cd] = currentWeekStartStr.split('-').map(Number);
        const lastWeekStartStr = new Date(Date.UTC(cy, cm - 1, cd - 7))
            .toISOString()
            .slice(0, 10);

        let totalSales = 0;
        const groupsMap = new Map();

        for (let i = 0; i < logs.length; i += 1) {
            const log = logs[i];
            const amt = Number(log.total_amount) || 0;
            totalSales += amt;

            const meta = getManilaWeekMeta(log.delivery_date, currentWeekStartStr, lastWeekStartStr);
            let group = groupsMap.get(meta.key);
            if (!group) {
                group = { ...meta, items: [], totalAmount: 0 };
                groupsMap.set(meta.key, group);
            }
            group.items.push(log);
            group.totalAmount += amt;
        }

        const sortedWeeks = Array.from(groupsMap.values()).sort((a, b) => {
            if (a.key === 'unknown') return 1;
            if (b.key === 'unknown') return -1;
            return b.weekStartStr.localeCompare(a.weekStartStr);
        });

        const monthsMap = new Map();

        for (let i = 0; i < sortedWeeks.length; i += 1) {
            const weekGroup = sortedWeeks[i];
            weekGroup.items.sort((a, b) => {
                const dateA = toManilaDateStr(a.delivery_date) || '';
                const dateB = toManilaDateStr(b.delivery_date) || '';
                if (dateB !== dateA) return dateB.localeCompare(dateA);
                return Number(b.id || 0) - Number(a.id || 0);
            });

            const firstLogDate = weekGroup.items[0]?.delivery_date
                ? toManilaDateStr(weekGroup.items[0].delivery_date)
                : null;
            const { monthKey, monthLabel } = getManilaMonthMeta(weekGroup.weekStartStr, firstLogDate);

            let monthEntry = monthsMap.get(monthKey);
            if (!monthEntry) {
                monthEntry = {
                    monthKey,
                    monthLabel,
                    isPastMonth: monthKey !== 'unknown' && monthKey < currentMonthKey,
                    isCurrentMonth: monthKey === currentMonthKey,
                    weeks: [],
                    totalSheets: 0,
                    totalAmount: 0,
                };
                monthsMap.set(monthKey, monthEntry);
            }

            monthEntry.weeks.push(weekGroup);
            monthEntry.totalSheets += weekGroup.items.length;
            monthEntry.totalAmount += weekGroup.totalAmount;
        }

        const sortedMonths = Array.from(monthsMap.values()).sort((a, b) => {
            if (a.monthKey === 'unknown') return 1;
            if (b.monthKey === 'unknown') return -1;
            return b.monthKey.localeCompare(a.monthKey);
        });

        return {
            totalArchivedSales: totalSales,
            monthlyGroups: sortedMonths,
            activeManilaMonthKey: currentMonthKey,
        };
    }, [logs]);

    useEffect(() => {
        if (monthlyGroups.length === 0) return;
        if (syncedMonthKeyRef.current === activeManilaMonthKey) return;
        syncedMonthKeyRef.current = activeManilaMonthKey;

        const nextCollapsed = {};
        for (let m = 0; m < monthlyGroups.length; m += 1) {
            const month = monthlyGroups[m];
            const shouldCloseMonth = month.monthKey !== 'unknown' && month.monthKey < activeManilaMonthKey;
            for (let w = 0; w < month.weeks.length; w += 1) {
                nextCollapsed[month.weeks[w].key] = shouldCloseMonth;
            }
        }
        setCollapsedWeeks(nextCollapsed);
    }, [monthlyGroups, activeManilaMonthKey]);

    const totalMonthPages = Math.max(1, Math.ceil(monthlyGroups.length / MONTHS_PER_PAGE));
    const safeMonthPage = Math.min(currentMonthPage, totalMonthPages);

    const paginatedMonths = useMemo(() => {
        const startIdx = (safeMonthPage - 1) * MONTHS_PER_PAGE;
        return monthlyGroups.slice(startIdx, startIdx + MONTHS_PER_PAGE);
    }, [monthlyGroups, safeMonthPage]);

    const goToMonthPage = useCallback((nextPage) => {
        const clamped = Math.min(Math.max(1, nextPage), totalMonthPages);
        startTransition(() => {
            setCurrentMonthPage(clamped);
        });
        galleryTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    }, [totalMonthPages]);

    const toggleWeekCollapse = useCallback((weekKey) => {
        setCollapsedWeeks((prev) => ({ ...prev, [weekKey]: !prev[weekKey] }));
    }, []);

    const toggleMonthCollapse = useCallback((monthEntry) => {
        const weekKeys = (monthEntry?.weeks || []).map((w) => w.key);
        if (weekKeys.length === 0) return;

        setCollapsedWeeks((prev) => {
            const allClosed = weekKeys.every((key) => Boolean(prev[key]));
            const updated = { ...prev };
            for (let i = 0; i < weekKeys.length; i += 1) {
                updated[weekKeys[i]] = !allClosed;
            }
            return updated;
        });
    }, []);

    const handleDelete = useCallback(async (e, log) => {
        e.stopPropagation();
        if (isDemo || !canDeleteLogs) {
            addToast?.({
                title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
                description: isDemo
                    ? 'Deleting scanned logs is disabled in the Demo Sandbox.'
                    : 'Only store administrators can delete scanned sheets.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }
        if (!window.confirm(`Delete scanned sheet from ${log.delivery_date}? (Note: Recorded sales transactions will remain in Reports.)`)) {
            return;
        }
        await deleteLogMutation.mutateAsync(log);
        if (selectedLog?.id === log.id) {
            setSelectedLog(null);
            setLightboxOpen(false);
        }
    }, [isDemo, canDeleteLogs, addToast, deleteLogMutation, selectedLog?.id]);

    const extractedItems = useMemo(() => {
        const raw = selectedLog?.items_snapshot;
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            } catch {
                return [];
            }
        }
        return [];
    }, [selectedLog]);

    const hasActiveFilters = Boolean(startDate || endDate || searchInput || searchTerm);

    return {
        logs,
        isLoading,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        searchInput,
        searchTerm,
        hasActiveFilters,
        handleSearchChange,
        handleClearSearch,
        handleClearAllFilters,
        totalArchivedSales,
        monthlyGroups,
        paginatedMonths,
        totalMonthPages,
        safeMonthPage,
        goToMonthPage,
        collapsedWeeks,
        toggleWeekCollapse,
        toggleMonthCollapse,
        selectedLog,
        setSelectedLog,
        lightboxOpen,
        setLightboxOpen,
        zoomLevel,
        setZoomLevel,
        extractedItems,
        handleDelete,
        galleryTopRef,
    };
}