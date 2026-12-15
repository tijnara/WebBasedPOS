// src/components/expenses/SelectExpensesPdfModal.jsx
import React from 'react';
import { format } from 'date-fns';
import { CheckSquare } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Button
} from '../ui';
import { formatPeso, normalizeManilaDate } from '../../utils/expenseHelpers';

export default function SelectExpensesPdfModal({
                                                   isOpen,
                                                   onOpenChange,
                                                   countedExpenses,
                                                   pdfChosenIds,
                                                   allCountedChecked,
                                                   selectedPdfExpenses,
                                                   selectedPdfTotal,
                                                   isExportingPdf,
                                                   onToggleAll,
                                                   onToggleItem,
                                                   onDownloadSelected
                                               }) {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95vw] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Choose Expenses for PDF</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto text-xs sm:text-sm">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                        <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={allCountedChecked}
                                onChange={onToggleAll}
                                className="w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                            />
                            <span>Select All ({countedExpenses.length})</span>
                        </label>
                        <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                            {selectedPdfExpenses.length} selected • {formatPeso(selectedPdfTotal)}
                        </span>
                    </div>

                    {countedExpenses.length === 0 ? (
                        <p className="text-center py-6 text-xs text-slate-500">
                            No counted expenses available in this period.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {countedExpenses.map((exp) => {
                                const checked = pdfChosenIds.includes(exp.id);
                                const expDate = normalizeManilaDate(exp.expense_date);
                                return (
                                    <label
                                        key={exp.id}
                                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => onToggleItem(exp.id)}
                                                className="w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer shrink-0"
                                            />
                                            <span className="min-w-0">
                                                <span className="font-bold text-slate-800 dark:text-slate-100 block truncate text-xs">
                                                    {exp.employee_name
                                                        ? `${exp.employee_name} - ${exp.description || ''}`
                                                        : exp.description || exp.category}
                                                </span>
                                                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                    {exp.category} • {expDate ? format(expDate, 'MMM d, yyyy') : '—'}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100 shrink-0">
                                            {formatPeso(exp.amount || 0)}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>

                <DialogFooter className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={onDownloadSelected}
                        disabled={isExportingPdf || selectedPdfExpenses.length === 0}
                        className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer disabled:opacity-50"
                    >
                        {isExportingPdf
                            ? 'Exporting...'
                            : `Download PDF (${selectedPdfExpenses.length})`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}