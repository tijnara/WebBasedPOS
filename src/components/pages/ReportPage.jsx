// src/components/pages/ReportPage.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSales } from '../../hooks/useSales';
import { useSalesSummary } from '../../hooks/useSalesSummary';
import { useProducts } from '../../hooks/useProducts';
import { useDebounce } from '../../hooks/useDebounce';
import { useStore } from '../../store/useStore';
import {
    format,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    subDays,
    subWeeks
} from 'date-fns';
import { useWeeklyGrowth } from '../../hooks/useWeeklyGrowth';
import { useMonthlyGrowth } from '../../hooks/useMonthlyGrowth';
import { BarChart3, Calendar } from 'lucide-react';

import SalesTab from '../reports/SalesTab';
import FrequentOrdersTab from '../reports/FrequentOrdersTab';
import LapsedCustomersTab from '../reports/LapsedCustomersTab';
import ReportProductTour from '../reports/ReportProductTour';
import {
    SaleDetailsModal,
    EditSaleModal,
    BulkDeleteSalesModal
} from '../reports/ReportModals';
import ReportKpiAndTabs from '../reports/ReportKpiAndTabs';
import { throttle } from '../reports/reportPageHelpers';
import { useFrequentCustomersQuery } from '../reports/useFrequentCustomersQuery';
import { useBulkDeleteSalesMutation } from '../reports/useBulkDeleteSalesMutation';

const FREQUENT_PAGE_SIZE = 10;

const ReportPage = ({ isDemo: propIsDemo }) => {
    const searchParams = useSearchParams();
    const { user, addToast } = useStore();
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.is_admin || user.isSuperAdmin) return true;

        const role = String(
            user.role?.name || user.role || user.position || user.user_type || user.type || ''
        )
            .toLowerCase()
            .trim();
        if (
            ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
                role.includes(k)
            )
        ) {
            return true;
        }

        if (user.role_id === 1 || user.roleId === 1) return true;

        const name = String(user.name || '').toLowerCase();
        const username = String(user.username || '').toLowerCase();
        if (
            name.includes('aranjit') ||
            name.includes('admin') ||
            username.includes('admin') ||
            username.includes('aranjit')
        ) {
            return true;
        }

        if (role && !['staff', 'cashier', 'crew', 'employee'].includes(role)) {
            return true;
        }

        return false;
    }, [user]);

    const handleBlockDemo = useCallback(
        (actionLabel = 'Modifying report data') => {
            addToast?.({
                title: 'Demo Mode',
                description: `${actionLabel} is disabled in demo mode.`,
                variant: 'warning'
            });
        },
        [addToast]
    );

    const [activeTab, setActiveTab] = useState('sales');
    const [currentPage, setCurrentPage] = useState(1);
    const [frequentPage, setFrequentPage] = useState(1);

    const [frequentMonth, setFrequentMonth] = useState(format(new Date(), 'yyyy-MM'));
    const [frequentSortCol, setFrequentSortCol] = useState('monthly');
    const [frequentSortDesc, setFrequentSortDesc] = useState(true);

    const [selectedProductId, setSelectedProductId] = useState('');
    const [customerSearch, setCustomerSearch] = useState('');
    const debouncedCustomerSearch = useDebounce(customerSearch, 300);

    const { data: allProductsData } = useProducts({ fetchAll: true, excludeHidden: true });
    const availableProducts = allProductsData?.products || [];

    const now = new Date();
    const initialWeekFrom = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const initialWeekTo = format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd');

    const [fromDate, setFromDate] = useState(initialWeekFrom);
    const [toDate, setToDate] = useState(initialWeekTo);
    const [elevated, setElevated] = useState(false);

    const [selectedSaleIds, setSelectedSaleIds] = useState([]);
    const [salesToDelete, setSalesToDelete] = useState([]);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingSale, setEditingSale] = useState(null);
    const [detailSale, setDetailSale] = useState(null);

    const weeklyGrowthDate = useMemo(
        () => (toDate ? new Date(`${toDate}T12:00:00+08:00`) : new Date()),
        [toDate]
    );
    const { data: weeklyGrowthData, isLoading: isWeeklyGrowthRawLoading } =
        useWeeklyGrowth(weeklyGrowthDate);
    const { data: monthlyGrowthData, isLoading: isMonthlyGrowthRawLoading } =
        useMonthlyGrowth(weeklyGrowthDate);

    const isWeeklyGrowthLoading = Boolean(isWeeklyGrowthRawLoading && !isDemo);
    const isMonthlyGrowthLoading = Boolean(isMonthlyGrowthRawLoading && !isDemo);

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab === 'frequent' || tab === 'inactive' || tab === 'sales') {
            setActiveTab(tab);
        }
    }, [searchParams]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const handleScroll = throttle(() => {
            setElevated(window.scrollY > 8);
        }, 200);

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            handleScroll.cancel();
        };
    }, []);

    useEffect(() => {
        setSelectedSaleIds([]);
    }, [fromDate, toDate, selectedProductId, debouncedCustomerSearch, activeTab]);

    const interval = useMemo(() => {
        const start = fromDate ? new Date(`${fromDate}T00:00:00+08:00`) : null;
        const end = toDate ? new Date(`${toDate}T23:59:59.999+08:00`) : null;

        if (start && end && start > end) return { start: end, end: start };
        return { start, end };
    }, [fromDate, toDate]);

    const activeRangeLabel = useMemo(() => {
        if (!interval.start && !interval.end) return 'All Time';
        if (
            interval.start &&
            interval.end &&
            format(interval.start, 'yyyy-MM-dd') === format(interval.end, 'yyyy-MM-dd')
        ) {
            return format(interval.start, 'MMM d, yyyy');
        }
        const startStr = interval.start ? format(interval.start, 'MMM d, yyyy') : 'Start';
        const endStr = interval.end ? format(interval.end, 'MMM d, yyyy') : 'Present';
        return `${startStr} — ${endStr}`;
    }, [interval]);

    const {
        data: allSalesData,
        isLoading: isLoadingSalesRaw,
        error: salesError
    } = useSales({
        startDate: interval.start,
        endDate: interval.end,
        productId: selectedProductId,
        searchTerm: debouncedCustomerSearch,
        fetchAll: true
    });

    const {
        data: summaryData,
        isLoading: isLoadingSummaryRaw,
        error: summaryError
    } = useSalesSummary({
        startDate: interval.start,
        endDate: interval.end,
        productId: selectedProductId
    });

    const isLoadingSales = Boolean(isLoadingSalesRaw && !isDemo);
    const isLoadingSummary = Boolean(isLoadingSummaryRaw && !isDemo);

    const { data: frequentData, isLoading: isLoadingFrequentRaw } = useFrequentCustomersQuery({
        isDemo,
        frequentMonth,
        frequentPage,
        frequentSortCol,
        frequentSortDesc,
        debouncedCustomerSearch,
        pageSize: FREQUENT_PAGE_SIZE
    });
    const isLoadingFrequent = Boolean(isLoadingFrequentRaw && !isDemo);

    const bulkDeleteMutation = useBulkDeleteSalesMutation({
        isDemo,
        user,
        addToast,
        onClearedSelection: () => {
            setSelectedSaleIds([]);
            setIsDeleteModalOpen(false);
            setSalesToDelete([]);
        }
    });

    const isLoading =
        activeTab === 'sales' ? isLoadingSales || isLoadingSummary : isLoadingFrequent;

    const error = activeTab === 'sales' ? salesError || summaryError : null;

    const allSales = allSalesData?.sales || [];
    const chartSalesData = allSales;
    const totalSalesCount = allSalesData?.totalCount ?? allSales.length;

    const { dateKeys, salesByDate } = useMemo(() => {
        if (!allSales || allSales.length === 0) {
            return { dateKeys: [], salesByDate: {} };
        }

        const groups = {};
        const dates = [];

        const sortedSales = [...allSales].sort(
            (a, b) => new Date(b.saleTimestamp) - new Date(a.saleTimestamp)
        );

        sortedSales.forEach((sale) => {
            const dateObj = new Date(sale.saleTimestamp);
            const dateKey = format(dateObj, 'yyyy-MM-dd');
            if (!groups[dateKey]) {
                groups[dateKey] = [];
                dates.push(dateKey);
            }
            groups[dateKey].push({
                ...sale,
                staffName: sale.createdBy || 'N/A',
                status: sale.status || 'Unknown'
            });
        });

        return { dateKeys: dates, salesByDate: groups };
    }, [allSales]);

    const totalSalesPages = Math.max(1, dateKeys.length);
    const safeCurrentPage = Math.min(Math.max(1, currentPage), totalSalesPages);
    const currentDateKey = dateKeys[safeCurrentPage - 1] || null;
    const processedSales = currentDateKey ? salesByDate[currentDateKey] || [] : [];

    useEffect(() => {
        if (currentPage > totalSalesPages && totalSalesPages > 0) {
            setCurrentPage(totalSalesPages);
        }
    }, [currentPage, totalSalesPages]);

    const totalPages =
        activeTab === 'sales' ? totalSalesPages : frequentData?.totalPages || 1;

    const totalRevenue = summaryData?.totalRevenue || 0;
    const totalGallonsSold = summaryData?.totalGallons || 0;

    const reportTitle = useMemo(() => {
        if (!interval.start && !interval.end) return 'Custom Report: All Time';
        if (
            interval.start &&
            interval.end &&
            format(interval.start, 'yyyy-MM-dd') === format(interval.end, 'yyyy-MM-dd')
        ) {
            return `Daily Report: ${format(interval.start, 'MMMM d, yyyy')}`;
        }
        const startStr = interval.start ? format(interval.start, 'MMM d, yyyy') : 'Start';
        const endStr = interval.end ? format(interval.end, 'MMM d, yyyy') : 'Present';
        return `${startStr} — ${endStr}`;
    }, [interval]);

    const handleToggleSelectSale = (saleId) => {
        setSelectedSaleIds((prev) =>
            prev.includes(saleId) ? prev.filter((id) => id !== saleId) : [...prev, saleId]
        );
    };

    const handleSelectAllDay = () => {
        const dayIds = processedSales.map((s) => s.id);
        const allSelected =
            dayIds.length > 0 && dayIds.every((id) => selectedSaleIds.includes(id));
        if (allSelected) {
            setSelectedSaleIds((prev) => prev.filter((id) => !dayIds.includes(id)));
        } else {
            setSelectedSaleIds((prev) => Array.from(new Set([...prev, ...dayIds])));
        }
    };

    const handleClearSelection = () => {
        setSelectedSaleIds([]);
    };

    const openDeleteModal = (saleOrId) => {
        if (isDemo) {
            handleBlockDemo('Deleting transactions');
            return;
        }
        const saleObj =
            typeof saleOrId === 'object'
                ? saleOrId
                : allSales.find((s) => s.id === saleOrId) || { id: saleOrId, totalAmount: 0 };
        setSalesToDelete([saleObj]);
        setIsDeleteModalOpen(true);
    };

    const openBulkDeleteModal = () => {
        if (isDemo) {
            handleBlockDemo('Deleting transactions');
            return;
        }
        const selectedObjects = allSales.filter((s) => selectedSaleIds.includes(s.id));
        if (selectedObjects.length === 0) return;
        setSalesToDelete(selectedObjects);
        setIsDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        setIsDeleteModalOpen(false);
        setSalesToDelete([]);
    };

    const handleConfirmDelete = (reason) => {
        if (isDemo) {
            handleBlockDemo('Deleting transactions');
            return;
        }
        if (salesToDelete.length > 0) {
            bulkDeleteMutation.mutate({ targetSales: salesToDelete, reason });
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setCurrentPage(1);
        setFrequentPage(1);
    };

    const handleFromDateChange = (e) => {
        setFromDate(e.target.value);
        setCurrentPage(1);
    };

    const handleToDateChange = (e) => {
        setToDate(e.target.value);
        setCurrentPage(1);
    };

    const handlePresetRange = (preset) => {
        const today = new Date();
        setCurrentPage(1);

        switch (preset) {
            case 'today': {
                const d = format(today, 'yyyy-MM-dd');
                setFromDate(d);
                setToDate(d);
                break;
            }
            case 'yesterday': {
                const y = format(subDays(today, 1), 'yyyy-MM-dd');
                setFromDate(y);
                setToDate(y);
                break;
            }
            case 'this_week': {
                setFromDate(format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
                setToDate(format(endOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
                break;
            }
            case 'last_week': {
                const lastWeekDate = subWeeks(today, 1);
                setFromDate(
                    format(startOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
                );
                setToDate(
                    format(endOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
                );
                break;
            }
            case 'this_month': {
                setFromDate(format(startOfMonth(today), 'yyyy-MM-dd'));
                setToDate(format(endOfMonth(today), 'yyyy-MM-dd'));
                break;
            }
            default:
                break;
        }
    };

    const handleClearRange = () => {
        setFromDate('');
        setToDate('');
        setCurrentPage(1);
        setSelectedProductId('');
        setCustomerSearch('');
    };

    const handleFrequentSort = (col) => {
        if (frequentSortCol === col) {
            setFrequentSortDesc(!frequentSortDesc);
        } else {
            setFrequentSortCol(col);
            setFrequentSortDesc(true);
        }
        setFrequentPage(1);
    };

    const openEditModal = (sale) => {
        if (isDemo) {
            handleBlockDemo('Editing transactions');
            return;
        }
        setEditingSale(sale);
    };

    const closeEditModal = () => {
        setEditingSale(null);
    };

    const monthComparisonRange =
        monthlyGrowthData?.thisMonthStart && monthlyGrowthData?.lastMonthStart
            ? `${format(new Date(monthlyGrowthData.thisMonthStart), 'MMM d')}–${format(
                new Date(monthlyGrowthData.thisMonthEnd),
                'd'
            )} vs ${format(new Date(monthlyGrowthData.lastMonthStart), 'MMM d')}–${format(
                new Date(monthlyGrowthData.lastMonthEnd),
                'd'
            )}`
            : undefined;

    const weekComparisonRange =
        weeklyGrowthData?.thisWeekStart && weeklyGrowthData?.lastWeekStart
            ? `${format(new Date(weeklyGrowthData.thisWeekStart), 'MMM d')}–${format(
                new Date(weeklyGrowthData.thisWeekEnd),
                'd'
            )} vs ${format(new Date(weeklyGrowthData.lastWeekStart), 'MMM d')}–${format(
                new Date(weeklyGrowthData.lastWeekEnd),
                'd'
            )}`
            : undefined;

    return (
        <div className="report-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 md:pb-8 space-y-3 sm:space-y-5 transition-colors">
            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.report-page) .main,
                    .app:has(.report-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.report-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.report-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
                .report-page input[class*="pl-9"],
                .report-page input[class*="pl-10"] {
                    padding-left: 2.5rem !important;
                }
            `}</style>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5 sm:px-0">
                <div className="flex items-start sm:items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#8DB600]/15 border border-[#8DB600]/30 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                        <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight flex items-center gap-2">
                            <span>Reports &amp; Analytics</span>
                            {isDemo && (
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Demo Mode
                                </span>
                            )}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isDemo
                                ? 'Viewing analytics in read-only demo mode.'
                                : 'Revenue performance, gallon volume trends, and customer retention insights.'}
                        </p>
                    </div>
                </div>

                <div
                    id="tour-report-range"
                    className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                    <Calendar className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
                    <span className="truncate">{activeRangeLabel}</span>
                </div>
            </div>

            <ReportKpiAndTabs
                monthlyGrowthData={monthlyGrowthData}
                isMonthlyGrowthLoading={isMonthlyGrowthLoading}
                monthComparisonRange={monthComparisonRange}
                weeklyGrowthData={weeklyGrowthData}
                isWeeklyGrowthLoading={isWeeklyGrowthLoading}
                weekComparisonRange={weekComparisonRange}
                isDemo={isDemo}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                totalSalesCount={totalSalesCount}
            />

            <div id="tour-report-content">
                {activeTab === 'frequent' && (
                    <FrequentOrdersTab
                        customerSearch={customerSearch}
                        setCustomerSearch={setCustomerSearch}
                        frequentMonth={frequentMonth}
                        setFrequentMonth={setFrequentMonth}
                        frequentPage={frequentPage}
                        setFrequentPage={setFrequentPage}
                        isLoadingFrequent={isLoadingFrequent}
                        frequentData={frequentData}
                        handleFrequentSort={handleFrequentSort}
                        frequentSortCol={frequentSortCol}
                        frequentSortDesc={frequentSortDesc}
                        FREQUENT_PAGE_SIZE={FREQUENT_PAGE_SIZE}
                    />
                )}

                {activeTab === 'sales' && (
                    <SalesTab
                        elevated={elevated}
                        totalRevenue={totalRevenue}
                        isLoading={isLoading}
                        isDemo={isDemo}
                        activeRangeLabel={activeRangeLabel}
                        fromDate={fromDate}
                        handleFromDateChange={handleFromDateChange}
                        toDate={toDate}
                        handleToDateChange={handleToDateChange}
                        handlePresetRange={handlePresetRange}
                        selectedProductId={selectedProductId}
                        setSelectedProductId={setSelectedProductId}
                        availableProducts={availableProducts}
                        customerSearch={customerSearch}
                        setCustomerSearch={setCustomerSearch}
                        handleClearRange={handleClearRange}
                        chartSalesData={chartSalesData}
                        interval={interval}
                        reportTitle={reportTitle}
                        totalSalesCount={totalSalesCount}
                        totalGallonsSold={totalGallonsSold}
                        summaryData={summaryData}
                        error={error}
                        processedSales={processedSales}
                        safeCurrentPage={safeCurrentPage}
                        totalPages={totalPages}
                        setCurrentPage={setCurrentPage}
                        openDeleteModal={openDeleteModal}
                        openEditModal={openEditModal}
                        onEditSale={openEditModal}
                        onSelectSale={setDetailSale}
                        onItemClick={setDetailSale}
                        isAdmin={isAdmin && !isDemo}
                        currentDateKey={currentDateKey}
                        selectedSaleIds={selectedSaleIds}
                        onToggleSelectSale={handleToggleSelectSale}
                        onSelectAllDay={handleSelectAllDay}
                        onClearSelection={handleClearSelection}
                        onOpenBulkDelete={openBulkDeleteModal}
                    />
                )}

                {activeTab === 'inactive' && (
                    <LapsedCustomersTab enabled={activeTab === 'inactive'} />
                )}
            </div>

            <SaleDetailsModal
                sale={detailSale}
                isOpen={Boolean(detailSale)}
                onClose={() => setDetailSale(null)}
                onEdit={openEditModal}
                canEdit={isAdmin && !isDemo}
            />

            <BulkDeleteSalesModal
                salesToDelete={salesToDelete}
                isOpen={isDeleteModalOpen}
                onClose={closeDeleteModal}
                onConfirm={handleConfirmDelete}
                isDeleting={bulkDeleteMutation.isPending}
                isDemo={isDemo}
            />

            <EditSaleModal
                sale={editingSale}
                isOpen={Boolean(editingSale)}
                onClose={closeEditModal}
                isDemo={isDemo}
                onBlockDemo={handleBlockDemo}
            />

            <ReportProductTour
                isDataLoading={isLoading}
                isAdmin={isAdmin}
                activeTab={activeTab}
            />
        </div>
    );
};

export default ReportPage;