// src/components/inventory/InventoryKpiGrid.jsx
import React from 'react';
import { Boxes, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

export default function InventoryKpiGrid({
                                             totalSKUs,
                                             healthyStockCount,
                                             lowStockCount,
                                             outOfStockCount,
                                         }) {
    return (
        <div id="tour-inv-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Total SKUs</span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">{totalSKUs}</span>
                </div>
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.28)',
                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                    }}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0"
                >
                    <Boxes className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Healthy / Service</span>
                    <span
                        style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                        className="text-lg sm:text-xl font-black block mt-0.5 truncate"
                    >
                        {healthyStockCount}
                    </span>
                </div>
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                    }}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0"
                >
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Low Stock</span>
                    <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">{lowStockCount}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Out of Stock</span>
                    <span className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 block mt-0.5 truncate">{outOfStockCount}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center shrink-0">
                    <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>
        </div>
    );
}