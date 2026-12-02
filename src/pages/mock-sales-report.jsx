// src/pages/mock-sales-report.jsx
import React, { useState, useEffect, useMemo } from 'react';
import Head from 'next/head';
import { format, subWeeks } from 'date-fns';
import { Shuffle, FileSpreadsheet } from 'lucide-react';
import { useSales } from '../hooks/useSales';
import { useProducts } from '../hooks/useProducts';
import { useStore } from '../store/useStore';

const TARGET_TOTAL = 3845;

const FALLBACK_CUSTOMERS = ["Wendy", "John", "Alice", "Bob", "Charlie"];
const ADDRESSES = ["Labrador", "Lingayen"];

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
    return function() {
        state = (state * 9301 + 49297) % 233280;
        return state / 233280;
    };
}

export default function MockSalesReportPage() {
    const user = useStore((s) => s.user);
    const targetStoreId = Number(user?.store_id) || 1;

    const [transactions, setTransactions] = useState([]);
    const [seed, setSeed] = useState(null);

    const { monday: currentMonday } = useMemo(() => getWeekBounds(), []);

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
        storeId: targetStoreId,
        startDate: prevMonday,
        endDate: prevSunday,
        fetchAll: true
    });

    const { data: productsData, isLoading: isLoadingProducts } = useProducts({
        storeId: targetStoreId,
        fetchAll: true
    });

    useEffect(() => {
        if (seed === null || isLoadingPrevSales || isLoadingProducts) return;

        const realSales = prevSalesData?.sales || [];
        const allProducts = productsData?.products || [];

        const customerSet = new Set();
        realSales.forEach(sale => {
            if (sale.customer_id && sale.customers) {
                const customerName = sale.customers.first_name
                    ? `${sale.customers.first_name} ${sale.customers.last_name}`.trim()
                    : 'Walk-in';
                if (customerName !== 'N/A') customerSet.add(customerName);
            } else if (sale.customerName && sale.customerName !== 'N/A') {
                customerSet.add(sale.customerName);
            }
        });

        const activeCustomers = customerSet.size > 0 ? Array.from(customerSet) : FALLBACK_CUSTOMERS;

        let remaining = TARGET_TOTAL;
        const generated = [];

        const random = createSeededRandom(seed);

        const itemForLingayen = allProducts.find(p => p.id === 2);
        const itemForLabrador = allProducts.find(p => p.id === 3);

        while (remaining > 200) {
            const transactionTotal = Math.floor(random() * (500 - 200 + 1)) + 200;

            if (remaining - transactionTotal < 0 && remaining > 200) {
                if (remaining > 500) {
                    continue;
                }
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

            const qty = Math.max(1, Math.round(finalTransactionTotal / item.price));
            const total = item.price * qty;

            generated.push({
                id: random().toString(36).substr(2, 9),
                date: txDate,
                customer: activeCustomers[Math.floor(random() * activeCustomers.length)],
                address: randomAddress,
                item: item.name,
                quantity: qty,
                costPerItem: item.price,
                total: total
            });

            remaining -= total;
        }

        generated.sort((a, b) => a.date - b.date);
        setTransactions(generated);
    }, [prevSalesData, productsData, isLoadingPrevSales, isLoadingProducts, currentMonday, seed]);

    const actualTotal = transactions.reduce((sum, tx) => sum + tx.total, 0);

    const handleReshuffle = () => {
        setSeed(Date.now());
    };

    return (
        <div className="mock-sales-page w-full max-w-5xl mx-auto px-2 py-3 sm:p-6 space-y-4 sm:space-y-6 transition-colors">
            <Head>
                <title>Mock Sales Report | GoodLedger</title>
            </Head>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-lime-500/15 dark:bg-lime-400/15 border border-lime-500/30 dark:border-lime-400/25 backdrop-blur-md text-emerald-800 dark:text-lime-400 flex items-center justify-center shrink-0 shadow-xs">
                        <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            Mock Weekly Sales Report
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Using actual items and customers from the <span className="font-semibold text-slate-700 dark:text-slate-200">previous week</span> to generate a total close to ₱3,845.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="bg-lime-500/15 dark:bg-lime-400/15 backdrop-blur-md text-emerald-800 dark:text-lime-300 px-3.5 py-2 rounded-xl font-black font-mono text-sm sm:text-base border border-lime-500/30 shadow-2xs">
                        Total: ₱{actualTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                    <button
                        type="button"
                        onClick={handleReshuffle}
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(141, 182, 0, 0.92) 0%, rgba(16, 185, 129, 0.86) 100%)',
                            boxShadow:
                                '0 8px 20px -4px rgba(132, 204, 22, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.5)',
                        }}
                        className="h-10 px-4 rounded-xl text-xs sm:text-sm font-black text-white border border-white/45 hover:brightness-105 active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Re-shuffle</span>
                    </button>
                </div>
            </div>

            <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                        <tr className="bg-white/45 dark:bg-slate-800/50 border-b border-white/75 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider">
                            <th className="py-3 px-2.5 sm:px-3 font-bold">Date</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold">Customer</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold">Address</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold">Item</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold text-right whitespace-nowrap">Cost/Item</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold text-center whitespace-nowrap">Qty</th>
                            <th className="py-3 px-2.5 sm:px-3 font-bold text-right whitespace-nowrap">Total</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.07] text-xs sm:text-sm">
                        {isLoadingPrevSales || isLoadingProducts || seed === null ? (
                            <tr>
                                <td colSpan="7" className="p-10 text-center text-slate-500 dark:text-slate-400 font-medium">
                                    Loading data...
                                </td>
                            </tr>
                        ) : transactions.map((tx) => (
                            <tr key={tx.id} className="hover:bg-white/50 dark:hover:bg-white/[0.04] transition-colors">
                                <td className="py-2.5 px-2.5 sm:px-3 text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                    <div>
                                        {format(tx.date, 'MM/dd/yy')}
                                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono">{format(tx.date, 'hh:mm a')}</span>
                                    </div>
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 font-bold text-slate-900 dark:text-white">
                                    {tx.customer}
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 text-slate-600 dark:text-slate-300">
                                    {tx.address}
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 text-slate-600 dark:text-slate-300">
                                    {tx.item}
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 text-right font-mono text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                    ₱{tx.costPerItem.toFixed(2)}
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 text-center font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                    {tx.quantity}
                                </td>
                                <td className="py-2.5 px-2.5 sm:px-3 text-right font-mono font-black text-slate-900 dark:text-white whitespace-nowrap">
                                    ₱{tx.total.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                        <tfoot>
                        <tr className="bg-white/45 dark:bg-slate-800/50 font-bold border-t border-white/75 dark:border-white/10 text-xs sm:text-sm">
                            <td colSpan="6" className="py-3 px-2.5 sm:px-3 text-right text-slate-700 dark:text-slate-200">Grand Total:</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-black text-emerald-700 dark:text-lime-400 text-sm sm:text-base whitespace-nowrap">
                                ₱{actualTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                        </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}