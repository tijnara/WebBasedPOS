// src/components/reports/SalesTab.jsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import currency from 'currency.js';
import {
    format,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    subDays,
    subWeeks
} from 'date-fns';
import { Button, Input, Select } from '../ui';
import WeeklySalesChart from '../charts/WeeklySalesChart';
import SalesReportDisplay from './SalesReportDisplay';
import MissedCustomersTable from './MissedCustomersTable';
import ReturningCustomersSection from './ReturningCustomersSection';
import { exportSalesToPDF, exportSalesToCSV } from '../../utils/exportSalesReport';
import {
    Calendar,
    ChevronDown,
    ChevronUp,
    Users,
    RotateCcw,
    FileDown,
    FileSpreadsheet,
    Loader2,
    Trash2,
    CheckSquare,
    X,
    Search,
    Droplets,
    Receipt
} from 'lucide-react';

const formatCurrency = (amount) => {
    const numericAmount = typeof amount === 'number' ? amount : currency(amount || 0).value;
    if (isNaN(numericAmount)) {
        return '₱0.00';
    }
    return currency(numericAmount, { symbol: '₱', precision: 2 }).format();
};

function createThrottledSetter(setter, delay = 200) {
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

const SalesTab = ({
                      elevated,
                      totalRevenue,
                      isLoading,
                      activeRangeLabel,
                      fromDate,
                      handleFromDateChange,
                      toDate,
                      handleToDateChange,
                      handlePresetRange,
                      selectedProductId,
                      setSelectedProductId,
                      availableProducts = [],
                      customerSearch,
                      setCustomerSearch,
                      handleClearRange,
                      chartSalesData = [],
                      interval = {},
                      reportTitle,
                      totalSalesCount,
                      totalGallonsSold,
                      summaryData,
                      error,
                      processedSales = [],
                      safeCurrentPage,
                      totalPages,
                      setCurrentPage,
                      openDeleteModal,
                      openEditModal,
                      onEditSale,
                      onSelectSale,
                      onItemClick,
                      isAdmin,
                      currentDateKey,
                      selectedSaleIds = [],
                      onToggleSelectSale,
                      onSelectAllDay,
                      onClearSelection,
                      onOpenBulkDelete
                  }) => {
    const handleEdit = openEditModal || onEditSale;
    const handleSaleItemSelect = onSelectSale || onItemClick;
    const [showRetentionInsights, setShowRetentionInsights] = useState(false);
    const [isExportingPDF, setIsExportingPDF] = useState(false);
    const [localSearch, setLocalSearch] = useState(customerSearch || '');

    const throttledParentSearchRef = useRef(null);
    useEffect(() => {
        throttledParentSearchRef.current = createThrottledSetter((val) => {
            setCustomerSearch(val);
            setCurrentPage(1);
        }, 200);

        return () => {
            throttledParentSearchRef.current?.cancel();
        };
    }, [setCustomerSearch, setCurrentPage]);

    useEffect(() => {
        setLocalSearch(customerSearch || '');
    }, [customerSearch]);

    const handleCustomerSearchInput = (e) => {
        const nextVal = e.target.value;
        setLocalSearch(nextVal);
        throttledParentSearchRef.current?.(nextVal);
    };

    const handleClearCustomerSearch = () => {
        throttledParentSearchRef.current?.cancel();
        setLocalSearch('');
        setCustomerSearch('');
        setCurrentPage(1);
    };

    const presets = [
        { label: 'Today', key: 'today' },
        { label: 'Yesterday', key: 'yesterday' },
        { label: 'This Week', key: 'this_week' },
        { label: 'Last Week', key: 'last_week' },
        { label: 'This Month', key: 'this_month' }
    ];

    const activePresetKey = useMemo(() => {
        if (!fromDate || !toDate) return null;
        const today = new Date();
        const todayStr = format(today, 'yyyy-MM-dd');
        const yesterdayStr = format(subDays(today, 1), 'yyyy-MM-dd');
        const thisWeekFrom = format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const thisWeekTo = format(endOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const lastWeekDate = subWeeks(today, 1);
        const lastWeekFrom = format(startOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const lastWeekTo = format(endOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const thisMonthFrom = format(startOfMonth(today), 'yyyy-MM-dd');
        const thisMonthTo = format(endOfMonth(today), 'yyyy-MM-dd');

        if (fromDate === todayStr && toDate === todayStr) return 'today';
        if (fromDate === yesterdayStr && toDate === yesterdayStr) return 'yesterday';
        if (fromDate === thisWeekFrom && toDate === thisWeekTo) return 'this_week';
        if (fromDate === lastWeekFrom && toDate === lastWeekTo) return 'last_week';
        if (fromDate === thisMonthFrom && toDate === thisMonthTo) return 'this_month';
        return null;
    }, [fromDate, toDate]);

    const isAnyFilterActive = Boolean(
        fromDate || toDate || selectedProductId || customerSearch || localSearch
    );

    const handleExportPDF = async () => {
        setIsExportingPDF(true);
        try {
            await exportSalesToPDF({
                sales: chartSalesData || [],
                totalRevenue,
                totalGallons: totalGallonsSold,
                activeRangeLabel,
                productSummary: summaryData?.productQuantities || {}
            });
        } catch (err) {
            console.error('PDF generation error:', err);
            alert('Failed to generate PDF. Make sure jspdf is installed.');
        } finally {
            setIsExportingPDF(false);
        }
    };

    const handleExportCSV = () => {
        exportSalesToCSV({
            sales: chartSalesData || [],
            activeRangeLabel
        });
    };

    const activeStartDate = interval?.start || fromDate;
    const activeEndDate = interval?.end || toDate;

    const selectedTotalAmount = useMemo(() => {
        if (!selectedSaleIds.length || !chartSalesData?.length) return 0;
        const selectedSet = new Set(selectedSaleIds);
        return chartSalesData
            .filter((s) => selectedSet.has(s.id))
            .reduce((sum, s) => sum + (Number(s.totalAmount || s.totalamount) || 0), 0);
    }, [chartSalesData, selectedSaleIds]);

    const allDaySelected =
        processedSales.length > 0 &&
        processedSales.every((s) => selectedSaleIds.includes(s.id));

    const productQuantitiesList = summaryData?.productQuantities
        ? Object.values(summaryData.productQuantities)
        : [];

    return (
        <div className="space-y-3 sm:space-y-4 transition-colors">
            <div
                className={`filter-bar bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 transition-all space-y-3.5 sm:space-y-4 ${
                    elevated ? 'shadow-md' : 'shadow-2xs'
                }`}
            >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10.5px] sm:text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                Period Sales Summary
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-lime-100/80 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-200/80 dark:border-lime-900/60">
                                {activeRangeLabel || reportTitle}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <div className="text-2xl sm:text-3xl font-black text-[#5f7d00] dark:text-lime-400 tracking-tight font-mono">
                                {isLoading ? '...' : formatCurrency(totalRevenue)}
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">
                                    <Receipt className="w-3 h-3 text-slate-400" />
                                    <span>{totalSalesCount || 0} sales</span>
                                </span>

                                {totalGallonsSold > 0 && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200/80 dark:border-cyan-800/60 px-2 py-0.5 rounded-lg">
                                        <Droplets className="w-3 h-3" />
                                        <span>{Number(totalGallonsSold).toLocaleString()} gal</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleExportPDF}
                            disabled={isExportingPDF || isLoading || !chartSalesData?.length}
                            className="h-9 px-3 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer"
                            title="Download PDF Summary Report"
                        >
                            {isExportingPDF ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                                    <span>Exporting...</span>
                                </>
                            ) : (
                                <>
                                    <FileDown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>Export PDF</span>
                                </>
                            )}
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleExportCSV}
                            disabled={isLoading || !chartSalesData?.length}
                            className="h-9 px-3 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer"
                            title="Export Raw CSV for Excel"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>CSV</span>
                        </Button>
                    </div>
                </div>

                {productQuantitiesList.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">
                            Breakdown:
                        </span>
                        {productQuantitiesList.map((p, idx) => {
                            const matchedProd = availableProducts.find(
                                (prod) => prod.name === p.name
                            );
                            const prodId = p.id || p.productId || matchedProd?.id;
                            const isSelected =
                                selectedProductId && String(selectedProductId) === String(prodId);

                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                        if (prodId) {
                                            setSelectedProductId(isSelected ? '' : String(prodId));
                                            setCurrentPage(1);
                                        }
                                    }}
                                    className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border transition-all active:scale-95 cursor-pointer select-none ${
                                        isSelected
                                            ? 'bg-[#8DB600] text-white border-[#8DB600] shadow-2xs'
                                            : 'text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/90 border-slate-200/80 dark:border-slate-700 hover:border-[#8DB600]/60'
                                    }`}
                                    title={prodId ? `Click to filter by ${p.name}` : undefined}
                                >
                                    <span>{p.name}:</span>{' '}
                                    <span className="font-mono font-black">{p.quantity}</span>
                                    {isSelected && <span className="ml-1 text-[10px]">✕</span>}
                                </button>
                            );
                        })}
                    </div>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-0.5 flex items-center gap-1 shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Range:</span>
                        </span>
                        {presets.map((preset) => {
                            const isCurrentPreset = activePresetKey === preset.key;
                            return (
                                <button
                                    key={preset.key}
                                    type="button"
                                    onClick={() => handlePresetRange && handlePresetRange(preset.key)}
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all active:scale-95 cursor-pointer select-none whitespace-nowrap shrink-0 ${
                                        isCurrentPreset
                                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-2xs'
                                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-lime-50 dark:hover:bg-lime-950/40 hover:border-lime-300 dark:hover:border-lime-800/80 hover:text-[#5f7d00] dark:hover:text-lime-400 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>

                    {isAnyFilterActive && (
                        <button
                            type="button"
                            onClick={() => {
                                throttledParentSearchRef.current?.cancel();
                                setLocalSearch('');
                                handleClearRange();
                            }}
                            className="text-xs font-bold text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    <div className="col-span-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Date From
                        </label>
                        <Input
                            type="date"
                            className="h-9 sm:h-10 text-xs w-full rounded-xl bg-slate-50/80 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 dark:[color-scheme:dark] cursor-pointer"
                            value={fromDate || ''}
                            onChange={handleFromDateChange}
                        />
                    </div>

                    <div className="col-span-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Date To
                        </label>
                        <Input
                            type="date"
                            className="h-9 sm:h-10 text-xs w-full rounded-xl bg-slate-50/80 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 dark:[color-scheme:dark] cursor-pointer"
                            value={toDate || ''}
                            onChange={handleToDateChange}
                        />
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Filter by Product
                        </label>
                        <Select
                            value={selectedProductId}
                            onChange={(e) => {
                                setSelectedProductId(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="h-9 sm:h-10 text-xs w-full rounded-xl bg-slate-50/80 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold cursor-pointer"
                        >
                            <option
                                value=""
                                className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            >
                                All Products
                            </option>
                            {availableProducts.map((p) => (
                                <option
                                    key={p.id}
                                    value={p.id}
                                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                >
                                    {p.name}
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Search Customer
                        </label>
                        <div className="relative flex items-center">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                            <Input
                                type="text"
                                placeholder="Customer name..."
                                value={localSearch}
                                onChange={handleCustomerSearchInput}
                                style={{
                                    paddingLeft: '2.5rem',
                                    paddingRight: localSearch ? '2.25rem' : '0.875rem'
                                }}
                                className="h-9 sm:h-10 !pl-10 text-xs w-full rounded-xl bg-slate-50/80 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900"
                            />
                            {localSearch && (
                                <button
                                    type="button"
                                    onClick={handleClearCustomerSearch}
                                    aria-label="Clear customer search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-0.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
                <WeeklySalesChart
                    salesData={chartSalesData}
                    startDate={interval.start}
                    endDate={interval.end}
                />
            </div>

            <div className="border border-slate-200/90 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden shadow-2xs transition-colors">
                <button
                    type="button"
                    onClick={() => setShowRetentionInsights((prev) => !prev)}
                    className="w-full flex items-center justify-between p-3.5 sm:p-4 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 truncate">
                            Customer Retention &amp; Activity Insights
                        </span>
                        <span className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-full hidden sm:inline-block">
                            Dropped-off &amp; Returning
                        </span>
                    </div>
                    <span className="text-xs font-bold text-[#5f7d00] dark:text-lime-400 flex items-center gap-1 shrink-0 ml-2">
                        <span>{showRetentionInsights ? 'Hide' : 'Show'}</span>
                        {showRetentionInsights ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
                    </span>
                </button>

                {showRetentionInsights && (
                    <div className="p-3.5 sm:p-6 space-y-6 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-200">
                        <MissedCustomersTable
                            startDate={activeStartDate}
                            endDate={activeEndDate}
                            currentSales={chartSalesData}
                        />

                        <ReturningCustomersSection
                            startDate={activeStartDate}
                            endDate={activeEndDate}
                            currentSales={chartSalesData}
                        />
                    </div>
                )}
            </div>

            {isAdmin && selectedSaleIds.length > 0 && (
                <div className="sticky top-14 md:top-16 z-20 bg-rose-50/95 dark:bg-rose-950/90 backdrop-blur-md border border-rose-200 dark:border-rose-800 rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-md flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in duration-150">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-lg">
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>{selectedSaleIds.length} Selected</span>
                        </span>
                        <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
                            Total:{' '}
                            <span className="font-mono font-black">
                                {formatCurrency(selectedTotalAmount)}
                            </span>
                        </span>
                        {processedSales.length > 0 && (
                            <button
                                type="button"
                                onClick={onSelectAllDay}
                                className="text-[11px] font-bold text-rose-700 dark:text-rose-300 underline hover:text-rose-900 cursor-pointer ml-1"
                            >
                                {allDaySelected
                                    ? 'Deselect Day'
                                    : `Select Day (${processedSales.length})`}
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                        <button
                            type="button"
                            onClick={onClearSelection}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Clear</span>
                        </button>
                        <Button
                            type="button"
                            onClick={onOpenBulkDelete}
                            className="h-8 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete ({selectedSaleIds.length})</span>
                        </Button>
                    </div>
                </div>
            )}

            {isLoading && (
                <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
                    Loading sales transactions...
                </div>
            )}

            {error && (
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-4 rounded-2xl">
                    Error loading sales: {error.message}
                </div>
            )}

            {!isLoading && !error && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
                    <SalesReportDisplay
                        salesList={processedSales}
                        currentPage={safeCurrentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => setCurrentPage(page)}
                        onDelete={openDeleteModal}
                        onEdit={handleEdit}
                        onSelectSale={handleSaleItemSelect}
                        onItemClick={handleSaleItemSelect}
                        isAdmin={isAdmin}
                        currentDate={currentDateKey}
                        customerSearch={customerSearch}
                        selectedSaleIds={selectedSaleIds}
                        onToggleSelectSale={onToggleSelectSale}
                        onSelectAllDay={onSelectAllDay}
                    />
                </div>
            )}
        </div>
    );
};

export default SalesTab;