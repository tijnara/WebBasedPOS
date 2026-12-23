// src/components/products/ProductCatalogKpis.jsx
import React from 'react';
import { Tags, EyeOff, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function ProductCatalogKpis({ kpiMetrics }) {
    return (
        <div id="tour-prod-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Catalog Items</span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">{kpiMetrics.total}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/12 dark:bg-lime-400/15 text-emerald-700 dark:text-lime-400 border border-emerald-500/20 dark:border-lime-400/20 flex items-center justify-center shrink-0">
                    <Tags className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Active in POS</span>
                    <span className="text-lg sm:text-xl font-black text-[#8DB600] dark:text-lime-400 block mt-0.5 truncate">{kpiMetrics.visible}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime-500/15 dark:bg-lime-950/50 text-[#8DB600] dark:text-lime-400 border border-lime-500/25 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Hidden Items</span>
                    <span className="text-lg sm:text-xl font-black text-slate-600 dark:text-slate-300 block mt-0.5 truncate">{kpiMetrics.hidden}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-500/10 dark:bg-slate-800 text-slate-500 dark:text-slate-300 border border-slate-400/20 flex items-center justify-center shrink-0">
                    <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Low / Out Stock</span>
                    <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">{kpiMetrics.lowStock}</span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>
        </div>
    );
}