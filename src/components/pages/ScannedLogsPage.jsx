// src/components/pages/ScannedLogsPage.jsx
import React, { useState, useMemo, useEffect, useRef, useCallback, startTransition } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useScannedLogs, useDeleteScannedLog } from '../../hooks/useScannedLogs';
import { useStore } from '../../store/useStore';
import { Images, ArrowLeft } from 'lucide-react';
import ScannedLogsProductTour from '../scanned-logs/ScannedLogsProductTour';
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';
import ScannedLogsGallery from '../scanned-logs/ScannedLogsGallery';
import ScannedLogModals from '../scanned-logs/ScannedLogModals';
import {
    MONTHS_PER_PAGE,
    formatPeso,
    createThrottledSetter,
    buildPageWindow,
    groupLogsByMonthAndWeek,
    parseExtractedSnapshot
} from '../scanned-logs/scannedLogsGrouping';

export default function ScannedLogsPage() {
    const user = useStore((s) => s.user);
    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.is_admin || user.isSuperAdmin) return true;
        const role = String(user.role?.name || user.role || user.position || '').toLowerCase();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager'].some((k) => role.includes(k));
    }, [user]);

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
        searchTerm
    });

    const deleteLogMutation = useDeleteScannedLog();

    const { totalArchivedSales, monthlyGroups, activeManilaMonthKey } = useMemo(
        () => groupLogsByMonthAndWeek(logs),
        [logs]
    );

    const orderedLogs = useMemo(() => {
        const flat = [];
        for (let m = 0; m < monthlyGroups.length; m += 1) {
            const month = monthlyGroups[m];
            for (let w = 0; w < month.weeks.length; w += 1) {
                const week = month.weeks[w];
                for (let i = 0; i < week.items.length; i += 1) {
                    flat.push(week.items[i]);
                }
            }
        }
        return flat;
    }, [monthlyGroups]);

    const selectedLogIndex = useMemo(() => {
        if (!selectedLog) return -1;
        return orderedLogs.findIndex((item) => String(item.id) === String(selectedLog.id));
    }, [selectedLog, orderedLogs]);

    const prevLog = selectedLogIndex > 0 ? orderedLogs[selectedLogIndex - 1] : null;
    const nextLog =
        selectedLogIndex >= 0 && selectedLogIndex < orderedLogs.length - 1
            ? orderedLogs[selectedLogIndex + 1]
            : null;

    const handleSelectAdjacentLog = useCallback((targetLog) => {
        if (!targetLog) return;
        setZoomLevel(1);
        setSelectedLog(targetLog);
    }, []);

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

    const pageWindow = useMemo(
        () => buildPageWindow(safeMonthPage, totalMonthPages),
        [safeMonthPage, totalMonthPages]
    );

    const goToMonthPage = useCallback(
        (nextPage) => {
            const clamped = Math.min(Math.max(1, nextPage), totalMonthPages);
            startTransition(() => {
                setCurrentMonthPage(clamped);
            });
            galleryTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        },
        [totalMonthPages]
    );

    const toggleWeekCollapse = useCallback((weekKey) => {
        setCollapsedWeeks((prev) => ({
            ...prev,
            [weekKey]: !prev[weekKey]
        }));
    }, []);

    const toggleMonthCollapse = useCallback((monthEntry) => {
        const weekKeys = (monthEntry?.weeks || []).map((w) => w.key);
        if (weekKeys.length === 0) return;

        setCollapsedWeeks((prev) => {
            const allClosed = weekKeys.every((key) => Boolean(prev[key]));
            const nextOpenState = allClosed;
            const updated = { ...prev };
            for (let i = 0; i < weekKeys.length; i += 1) {
                updated[weekKeys[i]] = !nextOpenState;
            }
            return updated;
        });
    }, []);

    const handleDelete = async (e, log) => {
        e.stopPropagation();
        if (
            !confirm(
                `Delete scanned sheet from ${log.delivery_date}? (Note: Recorded sales transactions will remain in Reports.)`
            )
        ) {
            return;
        }
        await deleteLogMutation.mutateAsync(log);
        if (selectedLog?.id === log.id) {
            setSelectedLog(null);
            setLightboxOpen(false);
        }
    };

    const extractedItems = useMemo(
        () => parseExtractedSnapshot(selectedLog?.items_snapshot),
        [selectedLog]
    );

    const formattedSheetDate = selectedLog?.delivery_date
        ? format(new Date(`${selectedLog.delivery_date}T00:00:00+08:00`), 'MMM d, yyyy')
        : '';

    const rangeStartMonth = (safeMonthPage - 1) * MONTHS_PER_PAGE + 1;
    const rangeEndMonth = Math.min(monthlyGroups.length, safeMonthPage * MONTHS_PER_PAGE);

    return (
        <div className="scanned-logs-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-6 space-y-2.5 sm:space-y-6 transition-colors pb-28 md:pb-8">
            <style jsx global>{`
                @media (max-width: 639px) {
                    .app:has(.scanned-logs-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.scanned-logs-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-0.5 sm:px-0">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Link
                            href="/pos"
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#5f7d00] dark:hover:text-lime-400 transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" /> Back to POS
                        </Link>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                        Scanned Delivery Sheets
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Archive of all handwritten sheets scanned in POS grouped weekly (Monday to Sunday). Past months close automatically; current month opens automatically.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    <DailyScanQuotaBadge variant="card" />

                    <div
                        id="tour-scanned-summary"
                        className="flex items-center gap-2.5 bg-white dark:bg-slate-900 p-3 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs"
                    >
                        <Images
                            className="w-5 h-5 shrink-0"
                            style={{ color: 'var(--store-accent, #8DB600)' }}
                        />
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Archived Sheets ({monthlyGroups.length} {monthlyGroups.length === 1 ? 'month' : 'months'})
                            </span>
                            <span className="text-sm font-black text-slate-900 dark:text-white">
                                {logs.length} {logs.length === 1 ? 'sheet' : 'sheets'}{' '}
                                <span
                                    style={{ color: 'var(--store-accent-text, #5f7d00)' }}
                                    className="font-mono dark:text-lime-400 font-bold ml-1"
                                >
                                    ({formatPeso(totalArchivedSales)})
                                </span>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <ScannedLogsGallery
                searchInput={searchInput}
                onSearchChange={handleSearchChange}
                onClearSearch={() => {
                    throttledSearchRef.current?.cancel();
                    setSearchInput('');
                    setSearchTerm('');
                }}
                startDate={startDate}
                setStartDate={setStartDate}
                endDate={endDate}
                setEndDate={setEndDate}
                searchTerm={searchTerm}
                onClearAllFilters={handleClearAllFilters}
                galleryTopRef={galleryTopRef}
                isLoading={isLoading}
                logsCount={logs.length}
                monthlyGroups={monthlyGroups}
                paginatedMonths={paginatedMonths}
                collapsedWeeks={collapsedWeeks}
                onToggleMonthCollapse={toggleMonthCollapse}
                onToggleWeekCollapse={toggleWeekCollapse}
                onOpenLog={(log) => {
                    setSelectedLog(log);
                    setZoomLevel(1);
                }}
                isAdmin={isAdmin}
                onDeleteLog={handleDelete}
                totalMonthPages={totalMonthPages}
                safeMonthPage={safeMonthPage}
                rangeStartMonth={rangeStartMonth}
                rangeEndMonth={rangeEndMonth}
                pageWindow={pageWindow}
                onGoToMonthPage={goToMonthPage}
            />

            <ScannedLogModals
                selectedLog={selectedLog}
                onCloseDetail={() => setSelectedLog(null)}
                lightboxOpen={lightboxOpen}
                onOpenLightbox={() => {
                    setZoomLevel(1);
                    setLightboxOpen(true);
                }}
                onCloseLightbox={() => {
                    setLightboxOpen(false);
                    setZoomLevel(1);
                }}
                zoomLevel={zoomLevel}
                setZoomLevel={setZoomLevel}
                extractedItems={extractedItems}
                formattedSheetDate={formattedSheetDate}
                orderedLogs={orderedLogs}
                selectedLogIndex={selectedLogIndex}
                prevLog={prevLog}
                nextLog={nextLog}
                onSelectAdjacentLog={handleSelectAdjacentLog}
            />

            <ScannedLogsProductTour
                isLogsLoading={isLoading}
                hasLogs={logs.length > 0}
                isAdmin={isAdmin}
            />
        </div>
    );
}