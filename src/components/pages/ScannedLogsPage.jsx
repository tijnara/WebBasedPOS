// src/components/pages/ScannedLogsPage.jsx
import React, { useState, useMemo, useEffect, useRef, useCallback, startTransition } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import currency from 'currency.js';
import { useScannedLogs, useDeleteScannedLog } from '../../hooks/useScannedLogs';
import { useStore } from '../../store/useStore';
import { Button, Input } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import {
    Images, Search, Calendar, CalendarRange, Eye, Trash2, ArrowLeft,
    Receipt, User, Package, Maximize2, Minimize2, X, RotateCcw,
    FileText, ZoomIn, ZoomOut, ChevronDown, ChevronLeft, ChevronRight
} from 'lucide-react';
import ScannedLogsProductTour from '../scanned-logs/ScannedLogsProductTour';
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';

const MANILA_TIME_ZONE = 'Asia/Manila';
const MONTHS_PER_PAGE = 2;

const manilaDateFormatter =
    typeof Intl !== 'undefined'
        ? new Intl.DateTimeFormat('en-CA', {
            timeZone: MANILA_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        })
        : null;

const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

function createThrottledSetter(setter, delay = 150) {
    let lastCall = 0;
    let timerId = null;
    let latestValue = '';

    const schedule = (val) => {
        latestValue = val;
        const now = Date.now();
        const remaining = delay - (now - lastCall);

        if (remaining <= 0) {
            if (timerId) {
                clearTimeout(timerId);
                timerId = null;
            }
            lastCall = now;
            setter(latestValue);
        } else if (!timerId) {
            timerId = setTimeout(() => {
                lastCall = Date.now();
                timerId = null;
                setter(latestValue);
            }, remaining);
        }
    };

    schedule.cancel = () => {
        if (timerId) {
            clearTimeout(timerId);
            timerId = null;
        }
    };

    return schedule;
}

function toManilaDateStr(rawDate) {
    if (!rawDate) return null;
    const str = String(rawDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return null;

    if (manilaDateFormatter) {
        return manilaDateFormatter.format(parsed);
    }
    return format(parsed, 'yyyy-MM-dd');
}

function getMondaySundayBounds(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    const dayOfWeek = utcDate.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;

    const mondayUtc = new Date(Date.UTC(y, m - 1, d - daysSinceMonday));
    const sundayUtc = new Date(Date.UTC(y, m - 1, d - daysSinceMonday + 6));

    return {
        weekStartStr: mondayUtc.toISOString().slice(0, 10),
        weekEndStr: sundayUtc.toISOString().slice(0, 10)
    };
}

function getManilaWeekMeta(rawDeliveryDate, currentWeekStartStr, lastWeekStartStr) {
    const dateStr = toManilaDateStr(rawDeliveryDate);
    if (!dateStr) {
        return {
            key: 'unknown',
            weekStartStr: '',
            weekEndStr: '',
            label: 'Unknown Delivery Date',
            relativeTag: null
        };
    }

    const { weekStartStr, weekEndStr } = getMondaySundayBounds(dateStr);
    const startObj = new Date(`${weekStartStr}T12:00:00+08:00`);
    const endObj = new Date(`${weekEndStr}T12:00:00+08:00`);

    const sameYear = weekStartStr.slice(0, 4) === weekEndStr.slice(0, 4);
    const label = sameYear
        ? `${format(startObj, 'MMM d')} – ${format(endObj, 'MMM d, yyyy')}`
        : `${format(startObj, 'MMM d, yyyy')} – ${format(endObj, 'MMM d, yyyy')}`;

    let relativeTag = null;
    if (weekStartStr === currentWeekStartStr) {
        relativeTag = 'This Week';
    } else if (weekStartStr === lastWeekStartStr) {
        relativeTag = 'Last Week';
    }

    return {
        key: `${weekStartStr}_${weekEndStr}`,
        weekStartStr,
        weekEndStr,
        label,
        relativeTag
    };
}

function getManilaMonthMeta(weekStartStr, fallbackDateStr) {
    const sourceDate = weekStartStr || fallbackDateStr;
    if (!sourceDate || !/^\d{4}-\d{2}-\d{2}$/.test(sourceDate)) {
        return {
            monthKey: 'unknown',
            monthLabel: 'Unknown Month'
        };
    }

    const monthKey = sourceDate.slice(0, 7);
    const monthDateObj = new Date(`${monthKey}-01T12:00:00+08:00`);
    return {
        monthKey,
        monthLabel: format(monthDateObj, 'MMMM yyyy')
    };
}

function buildPageWindow(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];
    const windowStart = Math.max(2, currentPage - 1);
    const windowEnd = Math.min(totalPages - 1, currentPage + 1);

    if (windowStart > 2) {
        pages.push('ellipsis-left');
    }

    for (let p = windowStart; p <= windowEnd; p += 1) {
        pages.push(p);
    }

    if (windowEnd < totalPages - 1) {
        pages.push('ellipsis-right');
    }

    pages.push(totalPages);
    return pages;
}

function ScannedLogComparisonView({
                                      imageUrl,
                                      title,
                                      subtitle,
                                      extractedOrders = [],
                                      isFullScreen = false,
                                      onToggleFullScreen,
                                      zoomLevel = 1,
                                      onToggleZoom
                                  }) {
    const items = Array.isArray(extractedOrders) ? extractedOrders : [];

    return (
        <div
            className={`flex flex-col lg:grid lg:grid-cols-12 gap-3 sm:gap-4 w-full ${
                isFullScreen ? 'lg:h-full p-2.5 sm:p-4' : 'lg:h-full'
            }`}
        >
            <div
                className={`${
                    isFullScreen ? 'lg:col-span-7' : 'lg:col-span-6'
                } relative w-full rounded-2xl bg-slate-950 border border-slate-200/80 dark:border-slate-800 overflow-hidden shrink-0 ${
                    isFullScreen
                        ? 'h-[42dvh] sm:h-[46dvh] lg:h-full'
                        : 'h-[220px] sm:h-[270px] lg:h-full'
                }`}
            >
                <div
                    className={`w-full h-full flex items-center justify-center p-2 ${
                        zoomLevel > 1 ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
                    }`}
                    onClick={() => {
                        if (typeof onToggleZoom === 'function') {
                            onToggleZoom();
                        } else if (!isFullScreen && typeof onToggleFullScreen === 'function') {
                            onToggleFullScreen();
                        }
                    }}
                >
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={title || 'Scanned handwritten sheet'}
                            style={
                                zoomLevel > 1
                                    ? { transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }
                                    : undefined
                            }
                            className="max-w-full max-h-full w-auto h-auto object-contain select-none transition-transform duration-150"
                        />
                    ) : (
                        <span className="text-xs text-slate-400">No scanned image available</span>
                    )}
                </div>

                {typeof onToggleFullScreen === 'function' && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFullScreen();
                        }}
                        className="absolute bottom-2.5 right-2.5 z-10 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-white text-slate-900 dark:text-slate-100 text-[11px] font-bold shadow-md border border-slate-200/80 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                    >
                        {isFullScreen ? (
                            <>
                                <Minimize2 className="w-3.5 h-3.5 text-[#659000]" />
                                <span>Exit Full Screen</span>
                            </>
                        ) : (
                            <>
                                <Maximize2 className="w-3.5 h-3.5 text-[#659000]" />
                                <span>Full Screen</span>
                            </>
                        )}
                    </button>
                )}
            </div>

            <div
                className={`${
                    isFullScreen ? 'lg:col-span-5' : 'lg:col-span-6'
                } flex flex-col rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden lg:h-full lg:min-h-0`}
            >
                <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 shrink-0">
                        <Receipt className="w-3.5 h-3.5 text-[#8DB600]" />
                        <span>Extracted Orders ({items.length})</span>
                    </div>
                    {subtitle && (
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate text-right">
                            {subtitle}
                        </span>
                    )}
                </div>

                <div className="p-2.5 sm:p-3 space-y-2 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
                    {items.length === 0 ? (
                        <div className="text-center py-8 text-xs text-slate-400">
                            No extracted line items found for this scan.
                        </div>
                    ) : (
                        items.map((row, idx) => {
                            const customerName =
                                row.customer_name || row.customer || row.name || `Customer #${idx + 1}`;
                            const productName =
                                row.product_name || row.item_name || row.product || 'Purified Refill';
                            const qty = Number(row.quantity ?? row.qty ?? 1);
                            const amount = Number(row.total_amount ?? row.total ?? row.amount ?? 0);
                            const isUtang = row.payment_method === 'Credit';

                            return (
                                <div
                                    key={row.id || idx}
                                    className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2.5 shadow-2xs"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                                #{idx + 1}
                                            </span>
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                                                <User className="w-3 h-3 text-slate-400 shrink-0" />
                                                <span className="truncate">{customerName}</span>
                                            </span>
                                            {isUtang && (
                                                <span className="ml-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                                                    Utang
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                                            <Package className="w-3 h-3 shrink-0 text-[#659000] dark:text-lime-400" />
                                            <span className="truncate">
                                                {qty}× {productName}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="text-xs sm:text-sm font-black font-mono text-[#659000] dark:text-lime-400 shrink-0">
                                        {formatPeso(amount)}
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}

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

    const { totalArchivedSales, monthlyGroups, activeManilaMonthKey } = useMemo(() => {
        const todayManilaStr = toManilaDateStr(new Date()) || format(new Date(), 'yyyy-MM-dd');
        const currentMonthKey = todayManilaStr.slice(0, 7);

        if (!Array.isArray(logs) || logs.length === 0) {
            return {
                totalArchivedSales: 0,
                monthlyGroups: [],
                activeManilaMonthKey: currentMonthKey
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

            const meta = getManilaWeekMeta(
                log.delivery_date,
                currentWeekStartStr,
                lastWeekStartStr
            );

            let group = groupsMap.get(meta.key);
            if (!group) {
                group = {
                    ...meta,
                    items: [],
                    totalAmount: 0
                };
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
            const { monthKey, monthLabel } = getManilaMonthMeta(
                weekGroup.weekStartStr,
                firstLogDate
            );

            let monthEntry = monthsMap.get(monthKey);
            if (!monthEntry) {
                const isPastMonth = monthKey !== 'unknown' && monthKey < currentMonthKey;
                const isCurrentMonth = monthKey === currentMonthKey;
                monthEntry = {
                    monthKey,
                    monthLabel,
                    isPastMonth,
                    isCurrentMonth,
                    weeks: [],
                    totalSheets: 0,
                    totalAmount: 0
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
            activeManilaMonthKey: currentMonthKey
        };
    }, [logs]);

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
        if (!selectedLog) return;

        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft' && prevLog) {
                e.preventDefault();
                handleSelectAdjacentLog(prevLog);
            } else if (e.key === 'ArrowRight' && nextLog) {
                e.preventDefault();
                handleSelectAdjacentLog(nextLog);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedLog, prevLog, nextLog, handleSelectAdjacentLog]);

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

    const goToMonthPage = useCallback((nextPage) => {
        const clamped = Math.min(Math.max(1, nextPage), totalMonthPages);
        startTransition(() => {
            setCurrentMonthPage(clamped);
        });
        galleryTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    }, [totalMonthPages]);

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
        if (!confirm(`Delete scanned sheet from ${log.delivery_date}? (Note: Recorded sales transactions will remain in Reports.)`)) {
            return;
        }
        await deleteLogMutation.mutateAsync(log);
        if (selectedLog?.id === log.id) {
            setSelectedLog(null);
            setLightboxOpen(false);
        }
    };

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

    const formattedSheetDate = selectedLog?.delivery_date
        ? format(new Date(`${selectedLog.delivery_date}T00:00:00+08:00`), 'MMM d, yyyy')
        : '';

    const sheetSummarySubtitle = selectedLog
        ? `${formatPeso(selectedLog.total_amount)} • ${selectedLog.scanned_by_name || 'Staff'}`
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

            <div
                id="tour-scanned-filters"
                className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2 sm:space-y-3"
            >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 items-end">
                    <div className="col-span-2 md:col-span-2">
                        <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                            Search Customer, Product, or Staff
                        </label>
                        <div className="relative flex items-center">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                            <Input
                                type="text"
                                placeholder="Search customer name or staff..."
                                value={searchInput}
                                onChange={handleSearchChange}
                                style={{
                                    paddingLeft: '2.5rem',
                                    paddingRight: searchInput ? '2.25rem' : '0.875rem'
                                }}
                                className="h-9 sm:h-10 !pl-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        throttledSearchRef.current?.cancel();
                                        setSearchInput('');
                                        setSearchTerm('');
                                    }}
                                    aria-label="Clear search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="col-span-1">
                        <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                            <span className="hidden sm:inline">Delivery Date </span>From
                        </label>
                        <Input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="h-9 sm:h-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                        />
                    </div>

                    <div className="col-span-1">
                        <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                            <span className="hidden sm:inline">Delivery Date </span>To
                        </label>
                        <Input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="h-9 sm:h-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                        />
                    </div>
                </div>

                {(startDate || endDate || searchInput || searchTerm) && (
                    <div className="flex justify-end pt-1">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearAllFilters}
                            className="text-xs h-8 px-3 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Clear Filters</span>
                        </Button>
                    </div>
                )}
            </div>

            <div ref={galleryTopRef} />

            {isLoading ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <InlineWaterLoader text="Loading scanned delivery sheets..." variant="neon-ring" />
                </div>
            ) : logs.length === 0 ? (
                <div className="text-center py-12 sm:py-16 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <Images className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">No Scanned Sheets Found</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto px-4">
                        Whenever you scan and save a delivery log in the POS page, its photo and extracted rows will be archived here.
                    </p>
                </div>
            ) : (
                <div id="tour-scanned-gallery" className="space-y-6 sm:space-y-8">
                    {paginatedMonths.map((monthEntry) => {
                        const isMonthOpen = monthEntry.weeks.some((w) => !collapsedWeeks[w.key]);

                        return (
                            <div key={monthEntry.monthKey} className="space-y-3 sm:space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                            {monthEntry.monthLabel}
                                        </h2>
                                        {monthEntry.isCurrentMonth && (
                                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime-100 dark:bg-lime-950/80 text-[#5f7d00] dark:text-lime-400 border border-lime-200 dark:border-lime-800/70">
                                                Open • Current Month
                                            </span>
                                        )}
                                        {monthEntry.isPastMonth && (
                                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                                {isMonthOpen ? 'Past Month (Expanded)' : 'Closed • Past Month'}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 text-xs">
                                        <span className="font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                            {monthEntry.totalSheets} {monthEntry.totalSheets === 1 ? 'sheet' : 'sheets'}
                                        </span>
                                        <span className="font-mono font-black text-[#5f7d00] dark:text-lime-400">
                                            {formatPeso(monthEntry.totalAmount)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => toggleMonthCollapse(monthEntry)}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                                        >
                                            {isMonthOpen ? 'Close Month' : 'Open Month'}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-4 sm:space-y-6">
                                    {monthEntry.weeks.map((group) => {
                                        const isCollapsed = Boolean(collapsedWeeks[group.key]);

                                        return (
                                            <section
                                                key={group.key}
                                                className="bg-white/70 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => toggleWeekCollapse(group.key)}
                                                    aria-expanded={!isCollapsed}
                                                    className="w-full px-3.5 sm:px-5 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50/90 dark:hover:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-8 h-8 rounded-xl bg-lime-50 dark:bg-lime-950/60 border border-lime-200/80 dark:border-lime-800/60 flex items-center justify-center shrink-0">
                                                            <CalendarRange className="w-4 h-4 text-[#5f7d00] dark:text-lime-400" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                                                    {group.label}
                                                                </h3>
                                                                {group.relativeTag && (
                                                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime-100 dark:bg-lime-950/80 text-[#5f7d00] dark:text-lime-400 border border-lime-200 dark:border-lime-800/70">
                                                                        {group.relativeTag}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                                                                Weekly Group • Monday to Sunday
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
                                                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                            {group.items.length} {group.items.length === 1 ? 'sheet' : 'sheets'}
                                                        </span>
                                                        <span className="text-xs sm:text-sm font-black font-mono text-[#5f7d00] dark:text-lime-400">
                                                            {formatPeso(group.totalAmount)}
                                                        </span>
                                                        <ChevronDown
                                                            className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                                                                isCollapsed ? '-rotate-90' : 'rotate-0'
                                                            }`}
                                                        />
                                                    </div>
                                                </button>

                                                {!isCollapsed && (
                                                    <div className="p-2.5 sm:p-3.5 space-y-2">
                                                        {group.items.map((log) => (
                                                            <div
                                                                key={log.id}
                                                                onClick={() => {
                                                                    setSelectedLog(log);
                                                                    setZoomLevel(1);
                                                                }}
                                                                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 hover:border-[#8DB600]/60 dark:hover:border-lime-500/50 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer px-3 py-2.5 flex items-center justify-between gap-3 group"
                                                            >
                                                                <div className="flex items-center gap-3 min-w-0">
                                                                    <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-slate-950 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                                                                        <img
                                                                            src={log.image_url}
                                                                            alt={`Scanned sheet ${log.delivery_date}`}
                                                                            loading="lazy"
                                                                            decoding="async"
                                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                                                                        />
                                                                    </div>

                                                                    <div className="min-w-0 space-y-0.5">
                                                                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                            <Calendar className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
                                                                            <span className="truncate">
                                                                                {log.delivery_date
                                                                                    ? format(new Date(`${log.delivery_date}T00:00:00+08:00`), 'EEE, MMM d, yyyy')
                                                                                    : 'Unknown Date'}
                                                                            </span>
                                                                        </div>

                                                                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                                            <span className="inline-flex items-center gap-1 truncate">
                                                                                <User className="w-3 h-3 shrink-0" />
                                                                                <span className="truncate">
                                                                                    Scanned by <strong className="text-slate-700 dark:text-slate-200">{log.scanned_by_name || 'Staff'}</strong>
                                                                                </span>
                                                                            </span>
                                                                            <span className="text-slate-300 dark:text-slate-700">•</span>
                                                                            <span className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                                                                                {log.items_count || log.items_snapshot?.length || 0} orders
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                                                                    <span className="text-xs sm:text-sm font-black font-mono text-[#5f7d00] dark:text-lime-400">
                                                                        {formatPeso(log.total_amount)}
                                                                    </span>

                                                                    <span className="hidden sm:inline-flex text-xs text-[#5f7d00] dark:text-lime-400 font-bold items-center gap-1 px-2.5 py-1 rounded-lg bg-lime-50/80 dark:bg-lime-950/50 border border-lime-200/70 dark:border-lime-800/60">
                                                                        <Eye className="w-3.5 h-3.5" /> View
                                                                    </span>

                                                                    {isAdmin && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => handleDelete(e, log)}
                                                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                                                            title="Delete scan image"
                                                                            aria-label="Delete scan image"
                                                                        >
                                                                            <Trash2 className="w-4 h-4" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </section>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}

                    {totalMonthPages > 1 && (
                        <nav
                            aria-label="Monthly archive pagination"
                            className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs"
                        >
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span>
                                    Months <strong className="text-slate-900 dark:text-slate-100">{rangeStartMonth}–{rangeEndMonth}</strong> of{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">{monthlyGroups.length}</strong>
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span>
                                    Page <strong className="text-slate-900 dark:text-slate-100">{safeMonthPage}</strong> of{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">{totalMonthPages}</strong>
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => goToMonthPage(safeMonthPage - 1)}
                                    disabled={safeMonthPage <= 1}
                                    aria-label="Previous month page"
                                    className="h-8 px-2.5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                    <span>Prev</span>
                                </Button>

                                <div className="flex items-center gap-1">
                                    {pageWindow.map((item) => {
                                        if (typeof item === 'string') {
                                            return (
                                                <span
                                                    key={item}
                                                    className="h-8 min-w-[24px] px-1 inline-flex items-center justify-center text-xs font-bold text-slate-400 select-none"
                                                >
                                                    …
                                                </span>
                                            );
                                        }

                                        const isCurrent = item === safeMonthPage;
                                        return (
                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() => goToMonthPage(item)}
                                                aria-label={`Go to page ${item}`}
                                                aria-current={isCurrent ? 'page' : undefined}
                                                className={`h-8 min-w-[32px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                                    isCurrent
                                                        ? 'bg-[#8DB600] text-white shadow-2xs'
                                                        : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                {item}
                                            </button>
                                        );
                                    })}
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => goToMonthPage(safeMonthPage + 1)}
                                    disabled={safeMonthPage >= totalMonthPages}
                                    aria-label="Next month page"
                                    className="h-8 px-2.5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <span>Next</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Button>

                                <label className="sr-only" htmlFor="scanned-logs-month-select">
                                    Jump to month
                                </label>
                                <select
                                    id="scanned-logs-month-select"
                                    value={safeMonthPage}
                                    onChange={(e) => goToMonthPage(Number(e.target.value))}
                                    className="h-8 ml-1 px-2.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer outline-none focus:border-[#8DB600]"
                                >
                                    {Array.from({ length: totalMonthPages }, (_, idx) => {
                                        const pageNum = idx + 1;
                                        const firstMonth = monthlyGroups[(pageNum - 1) * MONTHS_PER_PAGE]?.monthLabel;
                                        return (
                                            <option key={pageNum} value={pageNum}>
                                                P.{pageNum}{firstMonth ? ` • ${firstMonth}` : ''}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                        </nav>
                    )}
                </div>
            )}

            {selectedLog && !lightboxOpen && (
                <div
                    className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[130] flex items-center justify-center p-2 sm:p-5"
                    onClick={() => setSelectedLog(null)}
                >
                    <div
                        className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-6xl w-full h-[90dvh] sm:h-[85vh] max-h-[820px] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                            <div className="min-w-0 pr-2">
                                <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate flex items-center gap-1.5">
                                    <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[#8DB600] shrink-0" />
                                    <span className="truncate">Scanned Sheet — {formattedSheetDate}</span>
                                </h3>
                                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                    Recorded {selectedLog.items_count || extractedItems.length} transactions totaling{' '}
                                    {formatPeso(selectedLog.total_amount)} • Uploaded by{' '}
                                    {selectedLog.scanned_by_name || 'Staff'}
                                </p>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                                {orderedLogs.length > 1 && (
                                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => handleSelectAdjacentLog(prevLog)}
                                            disabled={!prevLog}
                                            aria-label="Previous scanned sheet"
                                            title="Previous scanned sheet"
                                            className="px-2 py-1 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                        >
                                            <ChevronLeft className="w-3.5 h-3.5" />
                                            <span>Prev</span>
                                        </button>
                                        <span className="px-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 select-none">
                                            {selectedLogIndex + 1}/{orderedLogs.length}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleSelectAdjacentLog(nextLog)}
                                            disabled={!nextLog}
                                            aria-label="Next scanned sheet"
                                            title="Next scanned sheet"
                                            className="px-2 py-1 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                        >
                                            <span>Next</span>
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setSelectedLog(null)}
                                    className="p-1.5 sm:p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer transition-colors shrink-0"
                                    aria-label="Close modal"
                                >
                                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden p-2.5 sm:p-4 bg-slate-50/60 dark:bg-slate-900">
                            <ScannedLogComparisonView
                                imageUrl={selectedLog.image_url}
                                title={`Scanned sheet ${selectedLog.delivery_date}`}
                                subtitle={sheetSummarySubtitle}
                                extractedOrders={extractedItems}
                                isFullScreen={false}
                                onToggleFullScreen={() => {
                                    setZoomLevel(1);
                                    setLightboxOpen(true);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {selectedLog && lightboxOpen && (
                <div
                    className="fixed inset-0 bg-slate-950 z-[150] flex flex-col h-[100dvh] w-screen overflow-hidden"
                    onClick={() => {
                        setLightboxOpen(false);
                        setZoomLevel(1);
                    }}
                >
                    <div
                        className="px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2 border-b border-white/10 shrink-0 bg-slate-950/90 backdrop-blur-md z-20"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-xs sm:text-base font-black text-white tracking-tight truncate flex items-center gap-1.5 min-w-0">
                            <FileText className="w-4 h-4 text-[#8DB600] shrink-0" />
                            <span className="truncate">Scanned Sheet — {formattedSheetDate}</span>
                        </h3>

                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            {orderedLogs.length > 1 && (
                                <div className="bg-slate-900 rounded-full p-0.5 border border-slate-700 flex items-center gap-0.5">
                                    <button
                                        type="button"
                                        onClick={() => handleSelectAdjacentLog(prevLog)}
                                        disabled={!prevLog}
                                        aria-label="Previous scanned sheet"
                                        title="Previous scanned sheet"
                                        className="px-2 py-1 text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span className="hidden sm:inline">Prev</span>
                                    </button>
                                    <span className="text-slate-300 text-[10px] sm:text-xs font-mono font-bold px-1.5 select-none">
                                        {selectedLogIndex + 1}/{orderedLogs.length}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectAdjacentLog(nextLog)}
                                        disabled={!nextLog}
                                        aria-label="Next scanned sheet"
                                        title="Next scanned sheet"
                                        className="px-2 py-1 text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                        <span className="hidden sm:inline">Next</span>
                                        <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    </button>
                                </div>
                            )}

                            <div className="bg-slate-900 rounded-full p-0.5 border border-slate-700 flex items-center gap-0.5">
                                <button
                                    type="button"
                                    onClick={() => setZoomLevel((prev) => Math.max(1, prev - 0.5))}
                                    className="p-1.5 text-white hover:bg-slate-800 rounded-full cursor-pointer"
                                    title="Zoom Out"
                                >
                                    <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </button>
                                <span className="text-white text-[10px] sm:text-xs font-mono font-bold w-9 text-center select-none">
                                    {Math.round(zoomLevel * 100)}%
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setZoomLevel((prev) => Math.min(3, prev + 0.5))}
                                    className="p-1.5 text-white hover:bg-slate-800 rounded-full cursor-pointer"
                                    title="Zoom In"
                                >
                                    <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setLightboxOpen(false);
                                    setZoomLevel(1);
                                }}
                                className="bg-white/10 hover:bg-white/20 text-white p-1.5 sm:p-2 rounded-full border border-white/15 transition-colors cursor-pointer"
                                aria-label="Close full screen"
                            >
                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>
                    </div>

                    <div
                        className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden bg-slate-950"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ScannedLogComparisonView
                            imageUrl={selectedLog.image_url}
                            title={`Scanned sheet ${selectedLog.delivery_date}`}
                            subtitle={sheetSummarySubtitle}
                            extractedOrders={extractedItems}
                            isFullScreen={true}
                            zoomLevel={zoomLevel}
                            onToggleZoom={() => setZoomLevel((prev) => (prev > 1 ? 1 : 2))}
                            onToggleFullScreen={() => {
                                setLightboxOpen(false);
                                setZoomLevel(1);
                            }}
                        />
                    </div>
                </div>
            )}

            <ScannedLogsProductTour
                isLogsLoading={isLoading}
                hasLogs={logs.length > 0}
                isAdmin={isAdmin}
            />
        </div>
    );
}