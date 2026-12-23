// src/hooks/useReportPageData.js
import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfWeek, endOfWeek } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useSales } from './useSales';
import { useSalesSummary } from './useSalesSummary';
import { useProducts } from './useProducts';
import { useSettings } from './useSettings';
import { usePublicStore } from './usePublicStore';
import { useStorePermissions } from './useStores';
import { useWeeklyGrowth } from './useWeeklyGrowth';
import { useMonthlyGrowth } from './useMonthlyGrowth';
import { logActivity } from './useActivityLogs';
import {
    APPLE_GREEN_HEX,
    DEMO_STORE_ID,
    getManilaYmd,
} from '../components/reports/reportFormatters';

export const FREQUENT_PAGE_SIZE = 10;

export function useReportPageData({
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
                                      onBulkDeleteSuccess,
                                  }) {
    const queryClient = useQueryClient();

    const { data: businessSettings } = useSettings();
    const { data: publicStore } = usePublicStore();
    const { data: storePermissions } = useStorePermissions(storeId ?? undefined);

    const activeStoreName = useMemo(() => {
        if (isDemo) return 'GoodLedger Demo Station';
        const raw =
            businessSettings?.business_name ||
            publicStore?.name ||
            storePermissions?.name ||
            'GoodLedger';
        return String(raw).trim() || 'GoodLedger';
    }, [isDemo, businessSettings?.business_name, publicStore?.name, storePermissions?.name]);

    const activeBrandColor = useMemo(() => {
        if (isDemo || storeId === 1) return APPLE_GREEN_HEX;
        const candidate = String(user?.color || storePermissions?.brand_color || '').trim();
        if (/^#[0-9A-Fa-f]{6}$/.test(candidate)) return candidate;
        if (typeof document !== 'undefined') {
            const cssVar = getComputedStyle(document.documentElement)
                .getPropertyValue('--store-accent')
                .trim();
            if (/^#[0-9A-Fa-f]{6}$/.test(cssVar)) return cssVar;
        }
        return APPLE_GREEN_HEX;
    }, [isDemo, storeId, user?.color, storePermissions?.brand_color]);

    const { data: allProductsData } = useProducts({ fetchAll: true, excludeHidden: true });
    const availableProducts = allProductsData?.products || [];

    const interval = useMemo(() => {
        const start = fromDate ? new Date(`${fromDate}T00:00:00+08:00`) : null;
        const end = toDate ? new Date(`${toDate}T23:59:59.999+08:00`) : null;
        if (start && end && start > end) return { start: end, end: start };
        return { start, end };
    }, [fromDate, toDate]);

    const activeRangeLabel = useMemo(() => {
        if (!interval.start && !interval.end) return 'All Time';
        const startYmd = interval.start ? getManilaYmd(interval.start) : null;
        const endYmd = interval.end ? getManilaYmd(interval.end) : null;
        if (startYmd && endYmd && startYmd === endYmd) {
            return format(new Date(`${startYmd}T12:00:00+08:00`), 'MMM d, yyyy');
        }
        const startStr = startYmd ? format(new Date(`${startYmd}T12:00:00+08:00`), 'MMM d, yyyy') : 'Start';
        const endStr = endYmd ? format(new Date(`${endYmd}T12:00:00+08:00`), 'MMM d, yyyy') : 'Present';
        return `${startStr} — ${endStr}`;
    }, [interval]);

    const reportTitle = useMemo(() => {
        if (!interval.start && !interval.end) return 'Custom Report: All Time';
        const startYmd = interval.start ? getManilaYmd(interval.start) : null;
        const endYmd = interval.end ? getManilaYmd(interval.end) : null;
        if (startYmd && endYmd && startYmd === endYmd) {
            return `Daily Report: ${format(new Date(`${startYmd}T12:00:00+08:00`), 'MMMM d, yyyy')}`;
        }
        const startStr = startYmd ? format(new Date(`${startYmd}T12:00:00+08:00`), 'MMM d, yyyy') : 'Start';
        const endStr = endYmd ? format(new Date(`${endYmd}T12:00:00+08:00`), 'MMM d, yyyy') : 'Present';
        return `${startStr} — ${endStr}`;
    }, [interval]);

    const growthRefDate = useMemo(
        () => (toDate ? new Date(`${toDate}T12:00:00+08:00`) : new Date()),
        [toDate]
    );
    const { data: weeklyGrowthData, isLoading: isWeeklyGrowthLoading } = useWeeklyGrowth(growthRefDate);
    const { data: monthlyGrowthData, isLoading: isMonthlyGrowthLoading } = useMonthlyGrowth(growthRefDate);

    const { data: allSalesData, isLoading: isLoadingSales, error: salesError } = useSales({
        startDate: interval.start,
        endDate: interval.end,
        productId: selectedProductId,
        searchTerm: debouncedCustomerSearch,
        fetchAll: true,
    });

    const { data: summaryData, isLoading: isLoadingSummary, error: summaryError } = useSalesSummary({
        startDate: interval.start,
        endDate: interval.end,
        productId: selectedProductId,
    });

    const { data: frequentData, isLoading: isLoadingFrequent } = useQuery({
        queryKey: [
            'frequent-customers',
            isDemo ? 'demo-sandbox' : (storeId ?? 'unresolved'),
            isDemo,
            frequentMonth,
            frequentPage,
            frequentSortCol,
            frequentSortDesc,
            debouncedCustomerSearch,
        ],
        enabled: Boolean(user) && (isDemo || storeId !== null),
        queryFn: async () => {
            if (!frequentMonth) return { customers: [], totalPages: 0, totalCount: 0 };

            const [year, month] = frequentMonth.split('-');
            const lastDay = new Date(Number(year), Number(month), 0).getDate();
            const paddedMonth = String(month).padStart(2, '0');
            const paddedLastDay = String(lastDay).padStart(2, '0');

            const startDate = new Date(`${year}-${paddedMonth}-01T00:00:00+08:00`).toISOString();
            const endDate = new Date(`${year}-${paddedMonth}-${paddedLastDay}T23:59:59.999+08:00`).toISOString();

            const refNow = new Date(`${getManilaYmd(new Date())}T12:00:00+08:00`);
            const weekStartStr = format(startOfWeek(refNow, { weekStartsOn: 1 }), 'yyyy-MM-dd');
            const weekEndStr = format(endOfWeek(refNow, { weekStartsOn: 1 }), 'yyyy-MM-dd');
            const weekStartIso = new Date(`${weekStartStr}T00:00:00+08:00`).toISOString();
            const weekEndIso = new Date(`${weekEndStr}T23:59:59.999+08:00`).toISOString();

            const from = (frequentPage - 1) * FREQUENT_PAGE_SIZE;
            const to = from + FREQUENT_PAGE_SIZE - 1;

            if (isDemo || Number(storeId) === DEMO_STORE_ID) {
                let mockCustomers = [
                    { customername: 'Greenleaf Bakery (Demo)', monthly_order_count: 14, weekly_order_count: 4 },
                    { customername: 'Sunrise Eatery (Demo)', monthly_order_count: 11, weekly_order_count: 3 },
                    { customername: 'Casa Verde Residences (Demo)', monthly_order_count: 8, weekly_order_count: 2 },
                ];
                if (debouncedCustomerSearch) {
                    mockCustomers = mockCustomers.filter((c) =>
                        c.customername.toLowerCase().includes(debouncedCustomerSearch.toLowerCase())
                    );
                }
                mockCustomers.sort((a, b) => {
                    const valA = frequentSortCol === 'monthly' ? a.monthly_order_count : a.weekly_order_count;
                    const valB = frequentSortCol === 'monthly' ? b.monthly_order_count : b.weekly_order_count;
                    return frequentSortDesc ? valB - valA : valA - valB;
                });
                return {
                    customers: mockCustomers.slice(from, to + 1),
                    totalPages: Math.max(1, Math.ceil(mockCustomers.length / FREQUENT_PAGE_SIZE)),
                    totalCount: mockCustomers.length,
                };
            }

            if (!storeId) return { customers: [], totalPages: 0, totalCount: 0 };

            const { data, error, count } = await supabase
                .rpc(
                    'get_frequent_customers',
                    {
                        month_start: startDate,
                        month_end: endDate,
                        week_start: weekStartIso,
                        week_end: weekEndIso,
                        sort_column: frequentSortCol,
                        sort_desc: frequentSortDesc,
                        search_term: debouncedCustomerSearch || '',
                        p_store_id: storeId,
                    },
                    { count: 'exact' }
                )
                .range(from, to);

            if (error) throw error;
            return {
                customers: data || [],
                totalPages: Math.ceil((count || 0) / FREQUENT_PAGE_SIZE),
                totalCount: count || 0,
            };
        },
        staleTime: 1000 * 60 * 5,
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: async ({ targetSales, reason }) => {
            if (!canMutateSales) {
                throw new Error('Deleting transactions is disabled in Demo Mode or requires store admin privileges.');
            }
            if (!targetSales || targetSales.length === 0) return 0;

            const saleIds = targetSales.map((s) => s.id);
            const totalDeletedAmount = targetSales.reduce(
                (sum, s) => sum + (Number(s.totalAmount ?? s.totalamount) || 0),
                0
            );

            const { data: itemsToRestock } = await supabase
                .from('sale_items')
                .select('sale_id, product_id, quantity')
                .eq('store_id', storeId)
                .in('sale_id', saleIds);

            if (Array.isArray(itemsToRestock) && itemsToRestock.length > 0) {
                const restockMap = {};
                itemsToRestock.forEach((item) => {
                    if (item.product_id && Number(item.quantity) > 0) {
                        restockMap[item.product_id] = (restockMap[item.product_id] || 0) + Number(item.quantity);
                    }
                });

                for (const [prodIdStr, qtyToAdd] of Object.entries(restockMap)) {
                    const prodId = Number(prodIdStr);
                    const { data: prod } = await supabase
                        .from('products')
                        .select('*')
                        .eq('id', prodId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (prod && prod.track_stock !== false && prod.category !== 'Refills/Services') {
                        const stockField = ['stock_quantity', 'stock', 'quantity', 'inventory', 'current_stock'].find(
                            (field) => prod[field] !== undefined && prod[field] !== null
                        );
                        if (stockField) {
                            await supabase
                                .from('products')
                                .update({ [stockField]: Number(prod[stockField]) + qtyToAdd })
                                .eq('id', prodId)
                                .eq('store_id', storeId);
                        }
                    }
                }
            }

            const chargeSales = targetSales.filter(
                (s) =>
                    s.paymentMethod === 'Charge' ||
                    s.paymentMethod === 'Credit' ||
                    s.paymentmethod === 'Charge' ||
                    s.paymentmethod === 'Credit'
            );

            if (chargeSales.length > 0) {
                const chargeSaleIds = chargeSales.map((s) => s.id);
                await supabase.from('customer_debts').delete().eq('store_id', storeId).in('sale_id', chargeSaleIds);

                const debtDeductions = {};
                chargeSales.forEach((s) => {
                    const cId = s.customerId ?? s.customerid;
                    if (cId) {
                        debtDeductions[cId] =
                            (debtDeductions[cId] || 0) + (Number(s.totalAmount ?? s.totalamount) || 0);
                    }
                });

                for (const [custIdStr, deductAmt] of Object.entries(debtDeductions)) {
                    const custId = Number(custIdStr);
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', custId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(0, Number(cust.credit_balance || 0) - deductAmt);
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', custId)
                            .eq('store_id', storeId);
                    }
                }
            }

            const { error: itemsErr } = await supabase
                .from('sale_items')
                .delete()
                .eq('store_id', storeId)
                .in('sale_id', saleIds);
            if (itemsErr) throw itemsErr;

            const { error: salesErr } = await supabase
                .from('sales')
                .delete()
                .eq('store_id', storeId)
                .in('id', saleIds);
            if (salesErr) throw salesErr;

            const reasonSuffix = reason ? ` — Reason: ${reason}` : '';
            await logActivity({
                user: { ...user, store_id: storeId },
                action: saleIds.length > 1 ? 'BULK_DELETE_SALES' : 'DELETE_SALE',
                entity_type: 'SALE',
                description: `Admin ${user?.name || 'Admin'} deleted ${saleIds.length} transaction(s) (Total: ₱${totalDeletedAmount.toFixed(2)})${reasonSuffix}`,
            });

            return saleIds.length;
        },
        onSuccess: (deletedCount) => {
            if (isDemo) return;
            onBulkDeleteSuccess?.();
            ['sales', 'sales-summary', 'daily-sales', 'weekly-growth', 'monthly-growth', 'products', 'customers', 'customer_debts', 'customer-stats', 'activity-logs'].forEach((key) =>
                queryClient.invalidateQueries({ queryKey: [key] })
            );
            addToast?.({
                title: deletedCount > 1 ? 'Transactions Deleted' : 'Transaction Deleted',
                description: `Successfully removed ${deletedCount} transaction(s) and synchronized inventory.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!isDemo) {
                addToast?.({
                    title: 'Deletion Failed',
                    description: err.message || 'Could not delete selected transactions.',
                    variant: 'destructive',
                });
            }
        },
    });

    const allSales = allSalesData?.sales || [];
    const totalSalesCount = allSalesData?.totalCount ?? allSales.length;

    const { dateKeys, salesByDate } = useMemo(() => {
        if (!allSales.length) return { dateKeys: [], salesByDate: {} };
        const groups = {};
        const dates = [];
        const sortedSales = [...allSales].sort((a, b) => new Date(b.saleTimestamp) - new Date(a.saleTimestamp));

        sortedSales.forEach((sale) => {
            const dateKey = getManilaYmd(new Date(sale.saleTimestamp));
            if (!groups[dateKey]) {
                groups[dateKey] = [];
                dates.push(dateKey);
            }
            groups[dateKey].push({
                ...sale,
                staffName: sale.createdBy || 'N/A',
                status: sale.status || 'Unknown',
            });
        });

        return { dateKeys: dates, salesByDate: groups };
    }, [allSales]);

    const totalSalesPages = Math.max(1, dateKeys.length);
    const safeCurrentPage = Math.min(Math.max(1, currentPage), totalSalesPages);
    const currentDateKey = dateKeys[safeCurrentPage - 1] || null;
    const processedSales = currentDateKey ? salesByDate[currentDateKey] || [] : [];

    const monthComparisonRange =
        monthlyGrowthData?.thisMonthStart && monthlyGrowthData?.lastMonthStart
            ? `${format(new Date(monthlyGrowthData.thisMonthStart), 'MMM d')}–${format(new Date(monthlyGrowthData.thisMonthEnd), 'd')} vs ${format(new Date(monthlyGrowthData.lastMonthStart), 'MMM d')}–${format(new Date(monthlyGrowthData.lastMonthEnd), 'd')}`
            : undefined;

    const weekComparisonRange =
        weeklyGrowthData?.thisWeekStart && weeklyGrowthData?.lastWeekStart
            ? `${format(new Date(weeklyGrowthData.thisWeekStart), 'MMM d')}–${format(new Date(weeklyGrowthData.thisWeekEnd), 'd')} vs ${format(new Date(weeklyGrowthData.lastWeekStart), 'MMM d')}–${format(new Date(weeklyGrowthData.lastWeekEnd), 'd')}`
            : undefined;

    return {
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
        chartSalesData: allSales,
        totalSalesCount,
        summaryData,
        frequentData,
        isLoading: activeTab === 'sales' ? isLoadingSales || isLoadingSummary : isLoadingFrequent,
        isLoadingFrequent,
        error: activeTab === 'sales' ? salesError || summaryError : null,
        totalSalesPages,
        safeCurrentPage,
        currentDateKey,
        processedSales,
        totalPages: activeTab === 'sales' ? totalSalesPages : frequentData?.totalPages || 1,
        totalRevenue: summaryData?.totalRevenue || 0,
        totalGallonsSold: summaryData?.totalGallons || 0,
        bulkDeleteMutation,
    };
}