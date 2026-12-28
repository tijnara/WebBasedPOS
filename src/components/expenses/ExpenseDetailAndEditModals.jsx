// src/components/expenses/ExpenseDetailAndEditModals.jsx
import React from 'react';
import {
    Receipt, Calendar, Clock, User, FileText, Hash, Pencil
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Input, Label, Select
} from '../ui';
import {
    formatPeso,
    formatManilaDateLong,
    formatManilaTime,
} from '../../utils/expenseHelpers';

const isCounted = (expense) => {
    if (!expense) return true;
    const raw = expense.count_to_expenses ?? expense.countToExpenses;
    return raw === undefined || raw === null ? true : Boolean(raw);
};

export default function ExpenseDetailAndEditModals({
                                                       detailExpense,
                                                       onCloseDetail,
                                                       onRequestEditFromDetail,
                                                       currentUserName,
                                                       modalEditExpense,
                                                       onCloseEdit,
                                                       onSaveEdit,
                                                       editAmount,
                                                       setEditAmount,
                                                       editCategory,
                                                       setEditCategory,
                                                       editExpenseDate,
                                                       setEditExpenseDate,
                                                       editEmployeeName,
                                                       setEditEmployeeName,
                                                       editDescription,
                                                       setEditDescription,
                                                       editCountToExpenses = true,
                                                       setEditCountToExpenses,
                                                       categories = [],
                                                       employees = [],
                                                       isUpdating = false,
                                                       isDemo = false,
                                                       canEditDeleteRecords = true,
                                                   }) {
    const detailLoggedBy =
        detailExpense?.staff_name ||
        detailExpense?.user_name ||
        detailExpense?.created_by_name ||
        currentUserName ||
        'Staff';

    const detailCounted = isCounted(detailExpense);

    return (
        <>
            {/* Expense Item Full Details Modal */}
            <Dialog
                open={Boolean(detailExpense)}
                onOpenChange={(open) => {
                    if (!open) onCloseDetail?.();
                }}
            >
                <DialogContent className="w-[95vw] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                    <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Expense Item Details</span>
                        </DialogTitle>
                    </DialogHeader>

                    {detailExpense && (
                        <div className="p-5 space-y-4 text-xs sm:text-sm">
                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                        Amount
                                    </span>
                                    <span
                                        className={`text-xl sm:text-2xl font-black font-mono ${
                                            detailCounted
                                                ? 'text-rose-600 dark:text-rose-400'
                                                : 'text-slate-400 dark:text-slate-500 line-through'
                                        }`}
                                    >
                                        {formatPeso(detailExpense.amount || 0)}
                                    </span>
                                </div>
                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                                        {detailExpense.category || 'Uncategorized'}
                                    </span>
                                    {!detailCounted && (
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                            Not counted in expenses
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Full Description</span>
                                </div>
                                <p className="p-3 rounded-xl bg-white dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-medium break-words">
                                    {detailExpense.description || '—'}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Expense Date</span>
                                    </div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                                        {formatManilaDateLong(detailExpense.expense_date)}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                                        <span>Time Inputted (Manila)</span>
                                    </div>
                                    <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                        {formatManilaTime(detailExpense.created_at || detailExpense.expense_date)}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <User className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>{detailExpense.employee_name ? 'Employee / Logged By' : 'Logged By'}</span>
                                    </div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                        {detailExpense.employee_name
                                            ? `${detailExpense.employee_name} (by ${detailLoggedBy})`
                                            : detailLoggedBy}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Hash className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Record ID</span>
                                    </div>
                                    <div className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                                        #{detailExpense.id}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex flex-wrap items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onCloseDetail?.()}
                            className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Close
                        </Button>
                        {detailExpense && !isDemo && canEditDeleteRecords && onRequestEditFromDetail && (
                            <Button
                                type="button"
                                onClick={() => onRequestEditFromDetail?.(detailExpense)}
                                className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer"
                            >
                                Edit Expense
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Expense Modal */}
            <Dialog
                open={Boolean(modalEditExpense)}
                onOpenChange={(open) => {
                    if (!open) onCloseEdit?.();
                }}
            >
                <DialogContent className="w-[95vw] sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                    <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between gap-2">
                            <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                <Pencil className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                                <span>Edit Expense #{modalEditExpense?.id}</span>
                            </DialogTitle>
                            {!editCountToExpenses && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Not counted in expenses
                                </span>
                            )}
                        </div>
                    </DialogHeader>

                    <form onSubmit={onSaveEdit} className="p-5 space-y-4 text-xs sm:text-sm">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Amount (₱)
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={editAmount}
                                    onChange={(e) => setEditAmount?.(e.target.value)}
                                    disabled={isDemo || isUpdating}
                                    required
                                    className="h-10 mt-1 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Expense Date
                                </Label>
                                <Input
                                    type="date"
                                    value={editExpenseDate}
                                    onChange={(e) => setEditExpenseDate?.(e.target.value)}
                                    disabled={isDemo || isUpdating}
                                    required
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Category
                            </Label>
                            <Select
                                value={editCategory}
                                onChange={(e) => setEditCategory?.(e.target.value)}
                                disabled={isDemo || isUpdating}
                                required
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            >
                                <option value="" disabled>
                                    Select Category
                                </option>
                                {categories.map((cat) => (
                                    <option key={cat.id || cat.name} value={cat.name}>
                                        {cat.name}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        {editCategory === 'Salary' && (
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Employee
                                </Label>
                                <Select
                                    value={editEmployeeName}
                                    onChange={(e) => setEditEmployeeName?.(e.target.value)}
                                    disabled={isDemo || isUpdating}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                >
                                    <option value="">-- Select Employee --</option>
                                    {employees.map((emp) => (
                                        <option key={emp.id} value={emp.name}>
                                            {emp.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        )}

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Description
                            </Label>
                            <Input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription?.(e.target.value)}
                                disabled={isDemo || isUpdating}
                                required
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                        </div>

                        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={Boolean(editCountToExpenses)}
                                onChange={(e) => setEditCountToExpenses?.(e.target.checked)}
                                disabled={isDemo || isUpdating}
                                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer shrink-0"
                            />
                            <span className="text-xs leading-snug">
                                <span className="font-bold text-slate-800 dark:text-slate-100 block">
                                    Count toward expense totals
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {editCountToExpenses
                                        ? 'Included in expense totals.'
                                        : 'Listed in expenses only; not counted toward expense totals.'}
                                </span>
                            </span>
                        </label>

                        <DialogFooter className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onCloseEdit?.()}
                                disabled={isUpdating}
                                className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isDemo || isUpdating}
                                className="h-9 px-5 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer disabled:opacity-50"
                            >
                                {isUpdating ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}