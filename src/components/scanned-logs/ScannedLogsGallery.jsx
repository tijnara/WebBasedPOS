// src/components/scanned-logs/ScannedLogsGallery.jsx
import React from 'react';
import { format } from 'date-fns';
import { Button, Input } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import {
    Images,
    Search,
    Calendar,
    CalendarRange,
    Eye,
    Trash2,
    User,
    X,
    RotateCcw,
    ChevronDown,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import { MONTHS_PER_PAGE, formatPeso } from './scannedLogsGrouping';

export default function ScannedLogsGallery({
                                               searchInput,
                                               onSearchChange,
                                               onClearSearch,
                                               startDate,
                                               setStartDate,
                                               endDate,
                                               setEndDate,
                                               searchTerm,
                                               onClearAllFilters,
                                               galleryTopRef,
                                               isLoading,
                                               logsCount,
                                               monthlyGroups,
                                               paginatedMonths,
                                               collapsedWeeks,
                                               onToggleMonthCollapse,
                                               onToggleWeekCollapse,
                                               onOpenLog,
                                               isAdmin,
                                               onDeleteLog,
                                               totalMonthPages,
                                               safeMonthPage,
                                               rangeStartMonth,
                                               rangeEndMonth,
                                               pageWindow,
                                               onGoToMonthPage
                                           }) {
    return (
        <>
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
                                onChange={onSearchChange}
                                style={{
                                    paddingLeft: '2.5rem',
                                    paddingRight: searchInput ? '2.25rem' : '0.875rem'
                                }}
                                className="h-9 sm:h-10 !pl-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={onClearSearch}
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
                            onClick={onClearAllFilters}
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
            ) : logsCount === 0 ? (
                <div className="text-center py-12 sm:py-16 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <Images className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                        No Scanned Sheets Found
                    </h3>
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
                                            onClick={() => onToggleMonthCollapse(monthEntry)}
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
                                                    onClick={() => onToggleWeekCollapse(group.key)}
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
                                                                onClick={() => onOpenLog(log)}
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
                                                                                    Scanned by{' '}
                                                                                    <strong className="text-slate-700 dark:text-slate-200">
                                                                                        {log.scanned_by_name || 'Staff'}
                                                                                    </strong>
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
                                                                            onClick={(e) => onDeleteLog(e, log)}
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
                                    Months{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">
                                        {rangeStartMonth}–{rangeEndMonth}
                                    </strong>{' '}
                                    of{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">
                                        {monthlyGroups.length}
                                    </strong>
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span>
                                    Page{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">
                                        {safeMonthPage}
                                    </strong>{' '}
                                    of{' '}
                                    <strong className="text-slate-900 dark:text-slate-100">
                                        {totalMonthPages}
                                    </strong>
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onGoToMonthPage(safeMonthPage - 1)}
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
                                                onClick={() => onGoToMonthPage(item)}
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
                                    onClick={() => onGoToMonthPage(safeMonthPage + 1)}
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
                                    onChange={(e) => onGoToMonthPage(Number(e.target.value))}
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
        </>
    );
}