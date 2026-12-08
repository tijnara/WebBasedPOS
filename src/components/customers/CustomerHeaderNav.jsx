// src/components/customers/CustomerHeaderNav.jsx
import React from 'react';
import currency from 'currency.js';
import {
    Users,
    UserPlus,
    Landmark,
    Receipt,
    CreditCard,
    AlertCircle
} from 'lucide-react';
import { Button } from '../ui';

export default function CustomerHeaderNav({
                                              activeSection,
                                              onChangeSection,
                                              metrics,
                                              isStoreAdmin,
                                              isDemo,
                                              onOpenAddCustomer,
                                              onOpenAddDebt
                                          }) {
    const isUtangView = activeSection === 'utang';

    return (
        <>
            {/* Header & Contextual Primary Action */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div
                        style={
                            isUtangView
                                ? undefined
                                : {
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
                                    color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                                }
                        }
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border backdrop-blur-md flex items-center justify-center shrink-0 shadow-xs ${
                            isUtangView
                                ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400'
                                : ''
                        }`}
                    >
                        {isUtangView ? (
                            <Landmark className="w-5 h-5" />
                        ) : (
                            <Users className="w-5 h-5" />
                        )}
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            {isUtangView ? 'Customer Utang & Debt Manager' : 'Customer Management'}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isUtangView
                                ? 'Manage customer receivables, record new utang entries, and collect repayments.'
                                : 'Track customer records, delivery landmarks, last order dates, and account profiles.'}
                        </p>
                    </div>
                </div>

                <div id="tour-customer-actions" className="flex items-center gap-2 w-full sm:w-auto">
                    {isUtangView ? (
                        isStoreAdmin && (
                            <Button
                                type="button"
                                onClick={onOpenAddDebt}
                                disabled={isDemo}
                                className="w-full sm:w-auto h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                            >
                                <Receipt className="w-4 h-4 stroke-[2.2]" />
                                <span>Record New Utang</span>
                            </Button>
                        )
                    ) : (
                        <Button
                            type="button"
                            onClick={onOpenAddCustomer}
                            variant="primary"
                            className="w-full sm:w-auto h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            disabled={isDemo}
                        >
                            <UserPlus className="w-4 h-4 stroke-[2.5]" />
                            <span>Add Customer</span>
                        </Button>
                    )}
                </div>
            </div>

            {/* Sub-Page Switcher (Customer Directory vs. Utang & Debt Manager) */}
            <div className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
                    <button
                        type="button"
                        onClick={() => onChangeSection('directory')}
                        style={
                            !isUtangView
                                ? {
                                    background:
                                        'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.95) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
                                    boxShadow:
                                        '0 6px 16px -4px rgba(var(--store-accent-rgb, 106, 191, 69), 0.4)'
                                }
                                : undefined
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            !isUtangView
                                ? 'text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                        }`}
                    >
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Customer Directory</span>
                        <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                                !isUtangView
                                    ? 'bg-black/20 text-white'
                                    : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                            }`}
                        >
                            {metrics.totalCustomers}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onChangeSection('utang')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isUtangView
                                ? 'bg-rose-600 text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.45)]'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                        }`}
                    >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Utang &amp; Debt Manager</span>
                        <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                                isUtangView
                                    ? 'bg-black/25 text-white'
                                    : metrics.customersWithDebt > 0
                                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                            }`}
                        >
                            {metrics.customersWithDebt}
                        </span>
                    </button>
                </div>

                {metrics.totalDebt > 0 && !isUtangView && (
                    <button
                        type="button"
                        onClick={() => onChangeSection('utang')}
                        className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer"
                    >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                            {metrics.customersWithDebt} account
                            {metrics.customersWithDebt === 1 ? '' : 's'} with unpaid utang (
                            {currency(metrics.totalDebt, { symbol: '₱' }).format()}) — Open Manager →
                        </span>
                    </button>
                )}
            </div>
        </>
    );
}