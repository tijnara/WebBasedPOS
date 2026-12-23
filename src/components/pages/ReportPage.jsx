// src/components/pages/ReportPage.jsx
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, subWeeks } from 'date-fns';
import { BarChart3, Droplets, TrendingUp, Calendar, Receipt, Repeat, UserX } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useDebounce } from '../../hooks/useDebounce';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import { DEMO_STORE_ID, formatReportCurrency, getManilaYmd } from '../reports/reportFormatters';
import { FREQUENT_PAGE_SIZE, useReportPageData } from '../../hooks/useReportPageData';
import ExecutiveKpiCard from '../reports/ExecutiveKpiCard';
import EditSaleModal from '../reports/EditSaleModal';
import BulkDeleteSalesModal from '../reports/BulkDeleteSalesModal';
import SalesTab from '../reports/SalesTab';
import FrequentOrdersTab from '../reports/FrequentOrdersTab';
import LapsedCustomersTab from '../reports/LapsedCustomersTab';
import ReportProductTour from '../reports/ReportProductTour';

export default function ReportPage() {
    const searchParams = useSearchParams();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const parsedStoreId = Number(user?.store_id);
    const storeId = isDemo
        ? DEMO_STORE_ID
        : Number.isFinite(parsedStoreId) && parsedStoreId > 0 && parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;

    const isAdmin = useMemo(() => isSameStoreAdmin(user), [user]);
    const canMutateSales = Boolean(isAdmin && !isDemo && storeId);

    const manilaNowYmd = getManilaYmd(new Date());
    const [_weekFrom, _weekTo] = useMemo(() => {
        const ref = new Date(`${manilaNowYmd}T12:00:00+08:00`);
        return [
            format(startOfWeek(ref, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
            format(endOfWeek(ref, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
        ];
    }, [manilaNowYmd]);

    const [activeTab, setActiveTab] = useState('sales');
    const [currentPage, setCurrentPage] = useState(1);
    const [frequentPage, setFrequentPage] = useState(1);
    const [frequentMonth, setFrequentMonth] = useState(manilaNowYmd.slice(0, 7));
    const [frequentSortCol, setFrequentSortCol] = useState('monthly');
    const [frequentSortDesc, setFrequentSortDesc] = useState(true);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [customerSearch, setCustomerSearch] = useState('');
    const [fromDate, setFromDate] = useState(_weekFrom);
    const [toDate, setToDate] = useState(_weekTo);
    const [elevated, setElevated] = useState(false);
    const [selectedSaleIds, setSelectedSaleIds] = useState([]);
    const [salesToDelete, setSalesToDelete] = useState([]);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingSale, setEditingSale] = useState(null);

    const debouncedCustomerSearch = useDebounce(customerSearch, 300);

    const {
        activeStoreName,
        activeBrandColor,
        availableProducts,
        interval,
        activeRangeLabel,
        reportTitle,
        weeklyGrowthData,
        monthlyGrowthData,
        isWeeklyGrowthLoading,
        isMonthlyGrowthLoading,
        monthComparisonRange,
        weekComparisonRange,
        allSales,
        chartSalesData,
        totalSalesCount,
        summaryData,
        frequentData,
        isLoading,
        isLoadingFrequent,
        error,
        totalSalesPages,
        safeCurrentPage,
        currentDateKey,
        processedSales,
        totalPages,
        totalRevenue,
        totalGallonsSold,
        bulkDeleteMutation,
    } = useReportPageData({
        user,
        addToast,
        isDemo,
        storeId,
        canMutateSales,
        activeTab,
        currentPage,
        frequentPage,
        frequentMonth,
        frequentSortCol,
        frequentSortDesc,
        selectedProductId,
        debouncedCustomerSearch,
        fromDate,
        toDate,
        onBulkDeleteSuccess: () => {
            setSelectedSaleIds([]);
            setIsDeleteModalOpen(false);
            setSalesToDelete([]);
        },
    });

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab === 'frequent' || tab === 'inactive' || tab === 'sales') setActiveTab(tab);
    }, [searchParams]);

    useEffect(() => {
        const onScroll = () => setElevated(window.scrollY > 8);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        setSelectedSaleIds([]);
    }, [fromDate, toDate, selectedProductId, debouncedCustomerSearch, activeTab]);

    useEffect(() => {
        if (currentPage > totalSalesPages && totalSalesPages > 0) setCurrentPage(totalSalesPages);
    }, [currentPage, totalSalesPages]);

    const handleToggleSelectSale = (saleId) => {
        if (!canMutateSales) return;
        setSelectedSaleIds((prev) =>
            prev.includes(saleId) ? prev.filter((id) => id !== saleId) : [...prev, saleId]
        );
    };

    const handleSelectAllDay = () => {
        if (!canMutateSales) return;
        const dayIds = processedSales.map((s) => s.id);
        const allSelected = dayIds.length > 0 && dayIds.every((id) => selectedSaleIds.includes(id));
        setSelectedSaleIds((prev) =>
            allSelected ? prev.filter((id) => !dayIds.includes(id)) : Array.from(new Set([...prev, ...dayIds]))
        );
    };

    const openDeleteModal = (saleOrId) => {
        if (!canMutateSales) return;
        const saleObj =
            typeof saleOrId === 'object'
                ? saleOrId
                : allSales.find((s) => s.id === saleOrId) || { id: saleOrId, totalAmount: 0 };
        setSalesToDelete([saleObj]);
        setIsDeleteModalOpen(true);
    };

    const openBulkDeleteModal = () => {
        if (!canMutateSales) return;
        const selectedObjects = allSales.filter((s) => selectedSaleIds.includes(s.id));
        if (!selectedObjects.length) return;
        setSalesToDelete(selectedObjects);
        setIsDeleteModalOpen(true);
    };

    const handlePresetRange = (preset) => {
        const today = new Date(`${getManilaYmd(new Date())}T12:00:00+08:00`);
        setCurrentPage(1);
        if (preset === 'today') {
            const d = format(today, 'yyyy-MM-dd');
            setFromDate(d);
            setToDate(d);
        } else if (preset === 'yesterday') {
            const y = format(subDays(today, 1), 'yyyy-MM-dd');
            setFromDate(y);
            setToDate(y);
        } else if (preset === 'this_week') {
            setFromDate(format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
            setToDate(format(endOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        } else if (preset === 'last_week') {
            const lastWeekDate = subWeeks(today, 1);
            setFromDate(format(startOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
            setToDate(format(endOfWeek(lastWeekDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        } else if (preset === 'this_month') {
            setFromDate(format(startOfMonth(today), 'yyyy-MM-dd'));
            setToDate(format(endOfMonth(today), 'yyyy-MM-dd'));
        }
    };

    const handleFrequentSort = (col) => {
        if (frequentSortCol === col) setFrequentSortDesc((d) => !d);
        else {
            setFrequentSortCol(col);
            setFrequentSortDesc(true);
        }
        setFrequentPage(1);
    };

    const activeTabButtonStyle = { backgroundColor: 'var(--store-accent, #6abf45)' };

    return (
        <div className="report-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 md:pb-8 space-y-3 sm:space-y-5 transition-colors">
            <style>{`
                @media (max-width: 767px) {
                    .app:has(.report-page) .main,
                    .app:has(.report-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.report-page) .container {
                        max-width: 100% !important; width: 100% !important;
                        padding-left: 0 !important; padding-right: 0 !important;
                        margin-left: 0 !important; margin-right: 0 !important;
                    }
                    .app:has(.report-page) .main { padding-left: 0 !important; padding-right: 0 !important; }
                }
                .report-page input[class*="pl-9"],
                .report-page input[class*="pl-10"] {
                    padding-left: 2.5rem !important;
                }
            `}</style>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5 sm:px-0">
                <div className="flex items-start sm:items-center gap-3">
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            color: 'var(--store-accent, #6abf45)',
                        }}
                        className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                    >
                        <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                            Reports &amp; Analytics
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Revenue performance, gallon volume trends, and customer retention insights.
                        </p>
                    </div>
                </div>

                <div
                    id="tour-report-range"
                    className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                    <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                    <span className="truncate">{activeRangeLabel}</span>
                </div>
            </div>

            <div id="tour-report-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <ExecutiveKpiCard
                    title="Monthly Sales"
                    isLoading={isMonthlyGrowthLoading}
                    value={formatReportCurrency(monthlyGrowthData?.thisMonthSales || 0)}
                    previousValue={formatReportCurrency(monthlyGrowthData?.lastMonthSales || 0)}
                    comparisonRange={monthComparisonRange}
                    percentage={Math.abs(monthlyGrowthData?.salesGrowth || 0)}
                    isPositive={(monthlyGrowthData?.thisMonthSales || 0) >= (monthlyGrowthData?.lastMonthSales || 0)}
                    icon={TrendingUp}
                    accent="lime"
                />
                <ExecutiveKpiCard
                    title="Monthly Volume"
                    isLoading={isMonthlyGrowthLoading}
                    value={`${(monthlyGrowthData?.thisMonthGallons || 0).toLocaleString()} gal`}
                    previousValue={`${(monthlyGrowthData?.lastMonthGallons || 0).toLocaleString()} gal`}
                    comparisonRange={monthComparisonRange}
                    percentage={Math.abs(monthlyGrowthData?.gallonsGrowth || 0)}
                    isPositive={(monthlyGrowthData?.thisMonthGallons || 0) >= (monthlyGrowthData?.lastMonthGallons || 0)}
                    icon={Droplets}
                    accent="cyan"
                />
                <ExecutiveKpiCard
                    title="Weekly Sales"
                    isLoading={isWeeklyGrowthLoading}
                    value={formatReportCurrency(weeklyGrowthData?.thisWeekSales || 0)}
                    previousValue={formatReportCurrency(weeklyGrowthData?.lastWeekSales || 0)}
                    comparisonRange={weekComparisonRange}
                    percentage={Math.abs(weeklyGrowthData?.salesGrowth || 0)}
                    isPositive={(weeklyGrowthData?.thisWeekSales || 0) >= (weeklyGrowthData?.lastWeekSales || 0)}
                    icon={BarChart3}
                    accent="emerald"
                />
                <ExecutiveKpiCard
                    title="Weekly Volume"
                    isLoading={isWeeklyGrowthLoading}
                    value={`${(weeklyGrowthData?.thisWeekGallons || 0).toLocaleString()} gal`}
                    previousValue={`${(weeklyGrowthData?.lastWeekGallons || 0).toLocaleString()} gal`}
                    comparisonRange={weekComparisonRange}
                    percentage={Math.abs(weeklyGrowthData?.gallonsGrowth || 0)}
                    isPositive={(weeklyGrowthData?.thisWeekGallons || 0) >= (weeklyGrowthData?.lastWeekGallons || 0)}
                    icon={Droplets}
                    accent="blue"
                />
            </div>

            <div
                id="tour-report-tabs"
                className="flex bg-white dark:bg-slate-900 p-1 rounded-2xl w-full sm:w-max border border-slate-200 dark:border-slate-800 shadow-2xs"
            >
                {[
                    { id: 'sales', label: 'Sales Report', icon: Receipt, badge: totalSalesCount },
                    { id: 'frequent', label: 'Frequent Orders', icon: Repeat },
                    { id: 'inactive', label: 'Dropped Off', icon: UserX },
                ].map(({ id, label, icon: Icon, badge }) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => {
                            setActiveTab(id);
                            setCurrentPage(1);
                            setFrequentPage(1);
                        }}
                        style={activeTab === id ? activeTabButtonStyle : undefined}
                        className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === id
                                ? 'text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{label}</span>
                        {badge !== undefined && (
                            <span
                                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                                    activeTab === id
                                        ? 'bg-black/20 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                {badge}
                            </span>
                        )}
                    </button>
                ))}
            </div>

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
                        activeRangeLabel={activeRangeLabel}
                        fromDate={fromDate}
                        handleFromDateChange={(e) => {
                            setFromDate(e.target.value);
                            setCurrentPage(1);
                        }}
                        toDate={toDate}
                        handleToDateChange={(e) => {
                            setToDate(e.target.value);
                            setCurrentPage(1);
                        }}
                        handlePresetRange={handlePresetRange}
                        selectedProductId={selectedProductId}
                        setSelectedProductId={setSelectedProductId}
                        availableProducts={availableProducts}
                        customerSearch={customerSearch}
                        setCustomerSearch={setCustomerSearch}
                        handleClearRange={() => {
                            setFromDate('');
                            setToDate('');
                            setCurrentPage(1);
                            setSelectedProductId('');
                            setCustomerSearch('');
                        }}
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
                        openEditModal={(sale) => canMutateSales && setEditingSale(sale)}
                        onEditSale={(sale) => canMutateSales && setEditingSale(sale)}
                        isAdmin={canMutateSales}
                        currentDateKey={currentDateKey}
                        selectedSaleIds={selectedSaleIds}
                        onToggleSelectSale={handleToggleSelectSale}
                        onSelectAllDay={handleSelectAllDay}
                        onClearSelection={() => setSelectedSaleIds([])}
                        onOpenBulkDelete={openBulkDeleteModal}
                        businessName={activeStoreName}
                        brandColor={activeBrandColor}
                    />
                )}

                {activeTab === 'inactive' && <LapsedCustomersTab enabled={activeTab === 'inactive'} />}
            </div>

            <BulkDeleteSalesModal
                salesToDelete={salesToDelete}
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setSalesToDelete([]);
                }}
                onConfirm={(reason) => canMutateSales && salesToDelete.length > 0 && bulkDeleteMutation.mutate({ targetSales: salesToDelete, reason })}
                isDeleting={bulkDeleteMutation.isPending}
                canEdit={canMutateSales}
            />

            <EditSaleModal
                sale={editingSale}
                isOpen={Boolean(editingSale)}
                onClose={() => setEditingSale(null)}
                canEdit={canMutateSales}
            />

            <ReportProductTour isDataLoading={isLoading} isAdmin={isAdmin} activeTab={activeTab} />
        </div>
    );
}