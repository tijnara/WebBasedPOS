// src/components/expenses/ExpenseOperationsHeader.jsx
import React from 'react';
import { Receipt, FileDown, Loader2, CheckSquare } from 'lucide-react';
import { formatPeso } from '../../utils/expenseHelpers';

export default function ExpenseOperationsHeader({
                                                    dateFrom,
                                                    initialDateFrom,
                                                    grossRevenue,
                                                    weekNetSales,
                                                    localTotalSum,
                                                    selectedMonth,
                                                    setSelectedMonth,
                                                    monthlyTotal,
                                                    grandTotal,
                                                    isExportingPdf,
                                                    isLoading,
                                                    isDemo,
                                                    onDownloadPdf,
                                                    onOpenSelectPdfModal
                                                }) {
    const disablePdf = isExportingPdf || Boolean(isLoading && !isDemo);

    return (
        <div
            id="tour-exp-summary"
            className="bg-surface text-text p-3 sm:p-6 lg:p-8 rounded-xl sm:rounded-none sm:rounded-br-[3rem] shadow-xs sm:shadow-sm z-10 border border-slate-200/80 dark:border-slate-800 sm:border-0 sm:border-b"
        >
            <div className="flex justify-between items-start gap-2 mb-2.5 sm:mb-4">
                <div className="min-w-0">
                    <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2 text-text">
                        <Receipt className="text-emerald-600 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                        <span>Expense Operations</span>
                    </h1>
                    <p className="text-xs text-text-muted mt-0.5">
                        Record payouts, daily operations, and recurring utilities
                    </p>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-text-muted text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        {dateFrom === initialDateFrom ? 'Week Gross' : 'Period Gross'}
                    </p>
                    <p className="text-sm sm:text-lg font-bold text-emerald-600 font-mono">
                        {formatPeso(grossRevenue || 0)}
                    </p>
                    <p className="text-text-muted text-[9px] sm:text-[10px] font-bold uppercase tracking-wider mt-1">
                        {dateFrom === initialDateFrom ? 'Week Net' : 'Period Net'}
                    </p>
                    <p
                        className="text-base sm:text-xl font-black font-mono"
                        style={{
                            color: weekNetSales >= 0 ? '#10b981' : '#dc2626',
                        }}
                    >
                        {weekNetSales >= 0 ? '+' : ''}
                        {formatPeso(weekNetSales)}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-text-muted text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
                    Selected Period Expenses
                </p>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onDownloadPdf}
                        disabled={disablePdf}
                        className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                        title="Download All Counted Expenses as PDF"
                    >
                        {isExportingPdf ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                                <span>PDF...</span>
                            </>
                        ) : (
                            <>
                                <FileDown className="w-3.5 h-3.5 text-emerald-600" />
                                <span>PDF</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onOpenSelectPdfModal}
                        disabled={disablePdf}
                        className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                        title="Choose Expenses to Include in PDF"
                    >
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Select PDF</span>
                    </button>
                </div>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-mono mb-2.5 sm:mb-4 text-red-600">
                {formatPeso(localTotalSum || 0)}
            </h2>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-8 border-t border-slate-100 dark:border-slate-800 pt-2.5 sm:pt-3 items-start sm:items-end">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted">
                            Monthly Filter
                        </p>
                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:[color-scheme:dark]"
                        />
                    </div>
                    <p className="text-sm sm:text-base font-bold font-mono text-text">
                        {formatPeso(monthlyTotal || 0)}
                    </p>
                </div>
                <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted mb-1 pb-0.5 sm:pb-1">
                        All-Time Expenses
                    </p>
                    <p className="text-sm sm:text-base font-bold font-mono text-text">
                        {formatPeso(grandTotal || 0)}
                    </p>
                </div>
            </div>
        </div>
    );
}