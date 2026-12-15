// src/components/customers/CustomerKpiCards.jsx
import React from 'react';
import { Users, DollarSign, AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatPeso } from './customerFormatters';

export default function CustomerKpiCards({ metrics }) {
    return (
        <div id="tour-customer-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                        Total Customers
                    </span>
                    <span className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white block mt-0.5 truncate">
                        {metrics.totalCustomers}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                        Outstanding Utang
                    </span>
                    <span className={`text-lg sm:text-2xl font-black font-mono block mt-0.5 truncate ${
                        metrics.totalDebt > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                    }`}>
                        {formatPeso(metrics.totalDebt)}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                        Accounts w/ Utang
                    </span>
                    <span className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">
                        {metrics.customersWithDebt}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                        Clean Accounts
                    </span>
                    <span className="text-lg sm:text-2xl font-black text-[#8DB600] dark:text-lime-400 block mt-0.5 truncate">
                        {metrics.cleanAccounts}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime-50 dark:bg-lime-950/50 text-[#8DB600] dark:text-lime-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>
        </div>
    );
}