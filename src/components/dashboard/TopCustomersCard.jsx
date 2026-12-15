// src/components/dashboard/TopCustomersCard.jsx
import React, { useMemo, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import './chartSetup';
import { useQuery } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { Card, CardHeader, CardContent } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { Users, CalendarRange, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center h-full">
            <InlineWaterLoader text="Loading Customers Chart..." variant="neon-ring" className="py-2 min-h-0" />
        </div>
    ),
});

const PAGE_SIZE = 1000;
const CUSTOMERS_PER_PAGE = 10;

const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

function isExcludedCustomerName(name) {
    if (!name) return true;
    const clean = String(name).trim().toLowerCase();
    return !clean || clean === 'n/a' || clean.includes('walk-in');
}

function isOrderOrDeliveryEligible(status) {
    const clean = String(status || '').trim().toLowerCase();
    if (!clean) return true;
    return clean !== 'voided' && clean !== 'cancelled' && clean !== 'canceled' && clean !== 'refunded';
}

async function fetchAllSalesInWindow(sinceIso) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        let query = supabase
            .from('sales')
            .select('customername, totalamount, saletimestamp, status')
            .range(from, from + PAGE_SIZE - 1);

        if (sinceIso) {
            query = query.gte('saletimestamp', sinceIso);
        }

        const { data, error } = await query;
        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

async function fetchAllCustomersStatus() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('customers')
            .select('name, is_active, status')
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export default function TopCustomersCard({ mode = 'last-1-month' }) {
    const isLastMonth = mode === 'last-1-month';
    const user = useStore((state) => state.user);
    const [selectedCustomerName, setSelectedCustomerName] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        const checkTheme = () => setIsDarkMode(root.classList.contains('dark'));
        checkTheme();

        const observer = new MutationObserver(checkTheme);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        setSelectedCustomerName(null);
        setCurrentPage(1);
    }, [mode]);

    const { data: allCustomerRows, isLoading } = useQuery({
        queryKey: ['top-customers', mode, user?.isDemo],
        queryFn: async () => {
            if (user?.isDemo) {
                if (isLastMonth) {
                    return [
                        { name: 'Demo Customer A', revenue: 24500.00, ordersCount: 9 },
                        { name: 'Demo Customer C', revenue: 19800.50, ordersCount: 7 },
                        { name: 'Demo Customer B', revenue: 16200.00, ordersCount: 6 },
                        { name: 'Demo Customer E', revenue: 14100.25, ordersCount: 5 },
                        { name: 'Demo Customer D', revenue: 11500.00, ordersCount: 4 },
                        { name: 'Demo Customer G', revenue: 9400.75, ordersCount: 3 },
                        { name: 'Demo Customer F', revenue: 8200.00, ordersCount: 3 },
                        { name: 'Demo Customer H', revenue: 6750.50, ordersCount: 2 },
                        { name: 'Demo Customer I', revenue: 5400.00, ordersCount: 2 },
                        { name: 'Demo Customer J', revenue: 4300.00, ordersCount: 2 },
                        { name: 'Demo Customer K', revenue: 3100.00, ordersCount: 1 },
                        { name: 'Demo Customer L', revenue: 2250.00, ordersCount: 1 },
                    ];
                }
                return [
                    { name: 'Demo Customer A', revenue: 125000.00, ordersCount: 42 },
                    { name: 'Demo Customer B', revenue: 98000.50, ordersCount: 35 },
                    { name: 'Demo Customer C', revenue: 85000.00, ordersCount: 31 },
                    { name: 'Demo Customer D', revenue: 76000.25, ordersCount: 28 },
                    { name: 'Demo Customer E', revenue: 68000.00, ordersCount: 24 },
                ];
            }

            let sinceIso = null;
            if (isLastMonth) {
                const oneMonthAgo = new Date();
                oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
                sinceIso = oneMonthAgo.toISOString();
            }

            const [salesRows, customerRows] = await Promise.all([
                fetchAllSalesInWindow(sinceIso),
                fetchAllCustomersStatus().catch((err) => {
                    console.warn('Could not load customer active status filter:', err?.message || err);
                    return [];
                }),
            ]);

            const inactiveNames = new Set();
            (customerRows || []).forEach((cust) => {
                const isActive =
                    cust.is_active !== false &&
                    String(cust.status || 'Active').toLowerCase() !== 'inactive';
                if (!isActive && cust.name) {
                    inactiveNames.add(String(cust.name).trim().toLowerCase());
                }
            });

            const statsByCustomer = {};
            (salesRows || []).forEach((sale) => {
                if (!isOrderOrDeliveryEligible(sale.status)) return;
                const rawName = sale.customername;
                if (isExcludedCustomerName(rawName)) return;

                const cleanName = String(rawName).trim();
                const normalizedKey = cleanName.toLowerCase();
                if (isLastMonth && inactiveNames.has(normalizedKey)) return;

                if (!statsByCustomer[normalizedKey]) {
                    statsByCustomer[normalizedKey] = {
                        name: cleanName,
                        revenue: 0,
                        ordersCount: 0,
                    };
                }
                statsByCustomer[normalizedKey].revenue += Number(sale.totalamount || 0);
                statsByCustomer[normalizedKey].ordersCount += 1;
            });

            const sorted = Object.values(statsByCustomer).sort((a, b) => b.revenue - a.revenue);
            return isLastMonth ? sorted : sorted.slice(0, 10);
        },
        staleTime: 1000 * 60 * 5,
    });

    const totalPages = useMemo(() => {
        const count = allCustomerRows?.length || 0;
        return Math.max(1, Math.ceil(count / CUSTOMERS_PER_PAGE));
    }, [allCustomerRows]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const visibleCustomers = useMemo(() => {
        if (!allCustomerRows || allCustomerRows.length === 0) return [];
        const startIdx = (currentPage - 1) * CUSTOMERS_PER_PAGE;
        return allCustomerRows
            .slice(startIdx, startIdx + CUSTOMERS_PER_PAGE)
            .map((item, idx) => ({
                ...item,
                rank: startIdx + idx + 1,
            }));
    }, [allCustomerRows, currentPage]);

    const customersTotal = useMemo(() => {
        if (!allCustomerRows || !allCustomerRows.length) return 0;
        return allCustomerRows.reduce((acc, c) => acc + (Number(c.revenue) || 0), 0);
    }, [allCustomerRows]);

    const selectedCustomer = useMemo(() => {
        if (!selectedCustomerName || !allCustomerRows) return null;
        const idx = allCustomerRows.findIndex((c) => c.name === selectedCustomerName);
        if (idx === -1) return null;
        const item = allCustomerRows[idx];
        const sharePct =
            customersTotal > 0 ? ((Number(item.revenue) / customersTotal) * 100).toFixed(1) : '0.0';
        return { ...item, rank: idx + 1, sharePct };
    }, [selectedCustomerName, allCustomerRows, customersTotal]);

    const barColor = isLastMonth ? '#0284c7' : '#10b981';
    const activeBarColor = isLastMonth ? '#10b981' : '#0284c7';
    const mutedBarColor = isLastMonth ? '#0284c755' : '#10b98155';

    const barChartData = useMemo(() => {
        if (!visibleCustomers.length) return { labels: [], datasets: [] };

        return {
            labels: visibleCustomers.map((c) => `${c.rank}. ${c.name}`),
            datasets: [
                {
                    label: isLastMonth ? '1-Month Spend' : 'Total Revenue',
                    data: visibleCustomers.map((c) => c.revenue),
                    backgroundColor: visibleCustomers.map((c) => {
                        if (!selectedCustomerName) return barColor;
                        return c.name === selectedCustomerName ? activeBarColor : mutedBarColor;
                    }),
                    borderRadius: 6,
                    barPercentage: 0.65,
                },
            ],
        };
    }, [visibleCustomers, selectedCustomerName, barColor, activeBarColor, mutedBarColor, isLastMonth]);

    const barChartOptions = useMemo(
        () => ({
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_event, elements) => {
                if (elements && elements.length > 0 && visibleCustomers[elements[0].index]) {
                    const clickedName = visibleCustomers[elements[0].index].name;
                    setSelectedCustomerName((prev) => (prev === clickedName ? null : clickedName));
                } else {
                    setSelectedCustomerName(null);
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#cbd5e1',
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: (context) => {
                            const row = visibleCustomers[context.dataIndex];
                            const ordersText = row?.ordersCount
                                ? ` (${row.ordersCount} order${row.ordersCount === 1 ? '' : 's'})`
                                : '';
                            return ` ${isLastMonth ? '1-Month Spend' : 'Total Spend'}: ₱${Number(
                                context.parsed.x
                            ).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}${ordersText}`;
                        },
                    },
                },
            },
            scales: {
                x: {
                    grid: {
                        color: isDarkMode ? 'rgba(51, 65, 85, 0.5)' : 'rgba(241, 245, 249, 0.8)',
                    },
                    border: { display: false },
                    ticks: {
                        callback: (value) => `₱${(value / 1000).toFixed(0)}k`,
                        color: '#94a3b8',
                        font: { size: 11, weight: '500' },
                    },
                },
                y: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: {
                        color: isDarkMode ? '#cbd5e1' : '#475569',
                        font: { size: 12, weight: '600' },
                    },
                },
            },
        }),
        [visibleCustomers, isDarkMode, isLastMonth]
    );

    const cardTitle = isLastMonth
        ? 'Active Customers (Last 1 Month)'
        : 'Top 10 All-Time Customers';

    return (
        <Card className="shadow-2xs min-h-[390px] flex flex-col bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
            <CardHeader className="bg-transparent pb-0 shrink-0 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <div
                        className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${
                            isLastMonth
                                ? 'bg-emerald-500/12 dark:bg-emerald-950/60 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                                : 'bg-sky-500/12 dark:bg-sky-950/60 border-sky-500/25 text-sky-600 dark:text-sky-400'
                        }`}
                    >
                        {isLastMonth ? (
                            <CalendarRange className="w-3.5 h-3.5" />
                        ) : (
                            <Users className="w-3.5 h-3.5" />
                        )}
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-base truncate">
                        {cardTitle}
                    </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {selectedCustomer && (
                        <button
                            type="button"
                            onClick={() => setSelectedCustomerName(null)}
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Reset customer selection"
                        >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Reset</span>
                        </button>
                    )}
                    {isLastMonth && !isLoading && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800 tabular-nums">
                            {allCustomerRows?.length || 0} Active
                        </span>
                    )}
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 tabular-nums">
                        ₱{(customersTotal / 1000).toFixed(0)}k {isLastMonth ? '1M Total' : 'Cumulative'}
                    </span>
                </div>
            </CardHeader>

            <CardContent className="p-4 pt-2 flex-1 flex flex-col w-full h-full gap-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                    <div className="flex items-center gap-2">
                        <div
                            className="w-2.5 h-2.5 rounded-xs"
                            style={{ backgroundColor: barColor }}
                        />
                        <span>{isLastMonth ? 'Last 1 Month Orders / Spend (₱)' : 'Total Revenue (₱)'}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Click a bar or pill to inspect
                    </span>
                </div>

                {selectedCustomer && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs">
                        <div className="min-w-0">
                            <span className="font-extrabold text-sky-700 dark:text-sky-300 mr-1.5">
                                #{selectedCustomer.rank}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                                {selectedCustomer.name}
                            </span>
                            {selectedCustomer.ordersCount > 0 && (
                                <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400">
                                    • {selectedCustomer.ordersCount} order{selectedCustomer.ordersCount === 1 ? '' : 's'}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/80 dark:bg-slate-900/80 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                {selectedCustomer.sharePct}% share
                            </span>
                            <span className="font-mono font-black text-sky-700 dark:text-sky-300">
                                {formatPeso(selectedCustomer.revenue)}
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex-1 w-full h-full min-h-[235px] relative flex items-center justify-center">
                    {isLoading ? (
                        <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
                    ) : visibleCustomers.length === 0 ? (
                        <div className="flex items-center justify-center w-full h-full text-slate-400 text-sm">
                            {isLastMonth
                                ? 'No active customer orders or deliveries in the last 1 month.'
                                : 'No sales data available.'}
                        </div>
                    ) : (
                        <Bar
                            key={`top-customers-bar-${mode}-${currentPage}`}
                            data={barChartData}
                            options={barChartOptions}
                        />
                    )}
                </div>

                {!isLoading && visibleCustomers.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap gap-1.5">
                            {visibleCustomers.slice(0, 5).map((c) => {
                                const active = selectedCustomerName === c.name;
                                return (
                                    <button
                                        key={c.name}
                                        type="button"
                                        onClick={() =>
                                            setSelectedCustomerName((prev) => (prev === c.name ? null : c.name))
                                        }
                                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                            active
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300'
                                        }`}
                                    >
                                        #{c.rank} {c.name}
                                    </button>
                                );
                            })}
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center gap-1.5 ml-auto text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    aria-label="Previous customer page"
                                    className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span>
                                    Page {currentPage} of {totalPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    aria-label="Next customer page"
                                    className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}