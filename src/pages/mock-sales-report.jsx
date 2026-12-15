// src/pages/mock-sales-report.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import TabBar from '../components/TabBar';
import InlineWaterLoader from '../components/ui/InlineWaterLoader';
import { format, subWeeks } from 'date-fns';
import { useSales } from '../hooks/useSales';
import { useProducts } from '../hooks/useProducts';
import { useStore } from '../store/useStore';
import {
    Shuffle,
    FlaskConical,
    Copy,
    Check,
    Download,
    Receipt,
    Target,
    TrendingUp
} from 'lucide-react';

const TARGET_TOTAL = 3845;

const FALLBACK_CUSTOMERS = ['Wendy', 'John', 'Alice', 'Bob', 'Charlie'];
const FALLBACK_PRODUCTS = [
    { id: 2, name: '20L Purified Refill', price: 25 },
    { id: 3, name: '5-Gal Alkaline Refill', price: 30 }
];
const ADDRESSES = ['Labrador', 'Lingayen'];

const formatPhp = (amount) =>
    `₱${Number(amount || 0).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

function getWeekBounds(date = new Date()) {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1);

    const monday = new Date(start.setDate(diff));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    return { monday, sunday };
}

function createSeededRandom(seed) {
    let state = seed;
    return function () {
        state = (state * 9301 + 49297) % 233280;
        return state / 233280;
    };
}

export default function MockSalesReportPage() {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);

    const [transactions, setTransactions] = useState([]);
    const [seed, setSeed] = useState(null);
    const [copied, setCopied] = useState(false);

    const { monday: currentMonday, sunday: currentSunday } = useMemo(() => getWeekBounds(), []);

    useEffect(() => {
        if (seed === null) {
            setSeed(currentMonday.getTime());
        }
    }, [currentMonday, seed]);

    const { monday: prevMonday, sunday: prevSunday } = useMemo(() => {
        const lastWeek = subWeeks(new Date(), 1);
        return getWeekBounds(lastWeek);
    }, []);

    const { data: prevSalesData, isLoading: isLoadingPrevSales } = useSales({
        startDate: prevMonday,
        endDate: prevSunday,
        fetchAll: true,
        enabled: !isDemo
    });

    const { data: productsData, isLoading: isLoadingProducts } = useProducts({
        fetchAll: true,
        enabled: !isDemo
    });

    useEffect(() => {
        if (seed === null) return;
        if (!isDemo && (isLoadingPrevSales || isLoadingProducts)) return;

        const realSales = isDemo ? [] : prevSalesData?.sales || [];
        const allProducts = isDemo
            ? FALLBACK_PRODUCTS
            : (productsData?.products || []).length > 0
                ? productsData.products
                : FALLBACK_PRODUCTS;

        const customerSet = new Set();
        realSales.forEach((sale) => {
            if (sale.customer_id && sale.customers) {
                const customerName = sale.customers.first_name
                    ? `${sale.customers.first_name} ${sale.customers.last_name}`.trim()
                    : 'Walk-in';
                if (customerName !== 'N/A') customerSet.add(customerName);
            } else if (sale.customerName && sale.customerName !== 'N/A') {
                customerSet.add(sale.customerName);
            }
        });

        const activeCustomers =
            customerSet.size > 0 ? Array.from(customerSet) : FALLBACK_CUSTOMERS;

        let remaining = TARGET_TOTAL;
        const generated = [];

        const random = createSeededRandom(seed);

        const itemForLingayen = allProducts.find((p) => p.id === 2);
        const itemForLabrador = allProducts.find((p) => p.id === 3);

        while (remaining > 200) {
            const transactionTotal = Math.floor(random() * (500 - 200 + 1)) + 200;

            if (remaining - transactionTotal < 0 && remaining > 200 && remaining > 500) {
                continue;
            }

            const finalTransactionTotal = Math.min(transactionTotal, remaining);

            const dayOffset = Math.floor(random() * 7);
            const txDate = new Date(currentMonday);
            txDate.setDate(txDate.getDate() + dayOffset);
            txDate.setHours(8 + Math.floor(random() * 10), Math.floor(random() * 60));

            const randomAddress = ADDRESSES[Math.floor(random() * ADDRESSES.length)];

            let item;
            if (randomAddress === 'Lingayen' && itemForLingayen) {
                item = itemForLingayen;
            } else if (randomAddress === 'Labrador' && itemForLabrador) {
                item = itemForLabrador;
            } else {
                item = allProducts[Math.floor(random() * allProducts.length)];
            }

            if (!item || !Number(item.price)) continue;

            const qty = Math.max(1, Math.round(finalTransactionTotal / Number(item.price)));
            const total = Number(item.price) * qty;

            generated.push({
                id: random().toString(36).substr(2, 9),
                date: txDate,
                customer: activeCustomers[Math.floor(random() * activeCustomers.length)],
                address: randomAddress,
                item: item.name,
                quantity: qty,
                costPerItem: Number(item.price),
                total
            });

            remaining -= total;
        }

        generated.sort((a, b) => a.date - b.date);
        setTransactions(generated);
    }, [
        isDemo,
        prevSalesData,
        productsData,
        isLoadingPrevSales,
        isLoadingProducts,
        currentMonday,
        seed
    ]);

    const actualTotal = useMemo(
        () => transactions.reduce((sum, tx) => sum + tx.total, 0),
        [transactions]
    );

    const diffFromTarget = actualTotal - TARGET_TOTAL;
    const isLoadingData = (!isDemo && (isLoadingPrevSales || isLoadingProducts)) || seed === null;

    const handleReshuffle = () => {
        setSeed(Date.now());
    };

    const handleCopySummary = useCallback(() => {
        if (!transactions.length) return;
        const lines = transactions.map(
            (tx) =>
                `${format(tx.date, 'MM/dd/yy hh:mm a')} | ${tx.customer} | ${tx.address} | ${tx.item} | ${tx.quantity} x ₱${tx.costPerItem.toFixed(2)} = ₱${tx.total.toFixed(2)}`
        );
        lines.push(`Grand Total: ${formatPhp(actualTotal)}`);
        navigator.clipboard?.writeText(lines.join('\n'));
        setCopied(true);
        addToast?.({
            title: 'Copied to Clipboard',
            description: 'Mock weekly sales rows copied.',
            variant: 'success'
        });
        setTimeout(() => setCopied(false), 1800);
    }, [transactions, actualTotal, addToast]);

    const handleExportCsv = useCallback(() => {
        if (!transactions.length) return;
        const headers = ['Date', 'Time', 'Customer', 'Address', 'Item', 'Cost/Item', 'Qty', 'Total'];
        const rows = transactions.map((tx) => [
            format(tx.date, 'yyyy-MM-dd'),
            format(tx.date, 'HH:mm'),
            `"${String(tx.customer || '').replace(/"/g, '""')}"`,
            `"${String(tx.address || '').replace(/"/g, '""')}"`,
            `"${String(tx.item || '').replace(/"/g, '""')}"`,
            tx.costPerItem.toFixed(2),
            tx.quantity,
            tx.total.toFixed(2)
        ]);
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `mock-sales-${format(currentMonday, 'yyyy-MM-dd')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, [transactions, currentMonday]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0b111e] pb-24 md:pb-8 pt-16 md:pt-0 md:pl-64 transition-colors">
            <Head>
                <title>Mock Sales Report | Seaside WRS</title>
            </Head>
            <Navbar />

            <main className="p-3 sm:p-5 md:p-8 max-w-6xl mx-auto space-y-4 sm:space-y-6">
                {/* Page Header & Actions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-lime-50 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-200/80 dark:border-lime-800/60">
                                <FlaskConical className="w-3.5 h-3.5" />
                                <span>Simulation Sandbox</span>
                            </span>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {format(currentMonday, 'MMM d')} – {format(currentSunday, 'MMM d, yyyy')}
                            </span>
                            {isDemo && (
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Demo Mode
                                </span>
                            )}
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
                            Mock Weekly Sales Report
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            {isDemo
                                ? 'Previewing simulated weekly transactions in demo mode without querying live sales.'
                                : 'Uses actual items and customers from the previous week to build a realistic weekly sample near ₱3,845.00.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleCopySummary}
                            disabled={isLoadingData || transactions.length === 0}
                            className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                            {copied ? (
                                <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-lime-400" />
                                    <span>Copied</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy</span>
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleExportCsv}
                            disabled={isLoadingData || transactions.length === 0}
                            className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>CSV</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleReshuffle}
                            className="h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                        >
                            <Shuffle className="w-3.5 h-3.5 shrink-0" />
                            <span>Re-shuffle</span>
                        </button>
                    </div>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                Generated Total
                            </span>
                            <span className="text-xl sm:text-2xl font-black font-mono text-[#659000] dark:text-lime-400 mt-0.5 block">
                                {formatPhp(actualTotal)}
                            </span>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#659000] dark:text-lime-400 flex items-center justify-center shrink-0">
                            <TrendingUp className="w-4 h-4" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                Target Benchmark
                            </span>
                            <div className="flex items-baseline gap-2 mt-0.5">
                                <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
                                    {formatPhp(TARGET_TOTAL)}
                                </span>
                                <span
                                    className={`text-[11px] font-mono font-bold ${
                                        diffFromTarget === 0
                                            ? 'text-emerald-600 dark:text-lime-400'
                                            : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                >
                                    ({diffFromTarget >= 0 ? '+' : ''}
                                    {formatPhp(diffFromTarget)})
                                </span>
                            </div>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                            <Target className="w-4 h-4" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                Simulated Orders
                            </span>
                            <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                                {transactions.length}
                            </span>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                            <Receipt className="w-4 h-4" />
                        </div>
                    </div>
                </div>

                {/* Transactions Table */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/90 dark:border-slate-800 overflow-hidden transition-colors">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                                <th className="py-3 px-3 sm:px-4">Date &amp; Time</th>
                                <th className="py-3 px-3 sm:px-4">Customer</th>
                                <th className="py-3 px-3 sm:px-4">Address</th>
                                <th className="py-3 px-3 sm:px-4">Item</th>
                                <th className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">Cost / Item</th>
                                <th className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">Qty</th>
                                <th className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">Total</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                            {isLoadingData ? (
                                <tr>
                                    <td colSpan={7} className="py-10">
                                        <InlineWaterLoader
                                            text="Generating weekly mock sales..."
                                            variant="neon-ring"
                                        />
                                    </td>
                                </tr>
                            ) : transactions.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs"
                                    >
                                        No mock transactions generated. Click Re-shuffle to try again.
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((tx) => (
                                    <tr
                                        key={tx.id}
                                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <td className="py-2.5 px-3 sm:px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                                <span className="font-semibold">
                                                    {format(tx.date, 'MM/dd/yy')}
                                                </span>
                                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                                    {format(tx.date, 'hh:mm a')}
                                                </span>
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4 font-bold text-slate-900 dark:text-slate-100">
                                            {tx.customer}
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
                                                    {tx.address}
                                                </span>
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4 text-slate-700 dark:text-slate-300 font-medium">
                                            {tx.item}
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4 text-right font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                            {formatPhp(tx.costPerItem)}
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4 text-center font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                            {tx.quantity}
                                        </td>
                                        <td className="py-2.5 px-3 sm:px-4 text-right font-mono font-black text-slate-900 dark:text-white whitespace-nowrap">
                                            {formatPhp(tx.total)}
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                            <tfoot>
                            <tr className="bg-slate-50 dark:bg-slate-800/80 font-bold border-t border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                                <td
                                    colSpan={6}
                                    className="py-3 px-3 sm:px-4 text-right text-slate-700 dark:text-slate-200"
                                >
                                    Grand Total:
                                </td>
                                <td className="py-3 px-3 sm:px-4 text-right font-mono font-black text-[#659000] dark:text-lime-400 text-sm sm:text-base whitespace-nowrap">
                                    {formatPhp(actualTotal)}
                                </td>
                            </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </main>

            <TabBar />
        </div>
    );
}