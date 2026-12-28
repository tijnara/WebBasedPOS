// src/components/expenses/ExpenseModals.jsx
import React, { useEffect } from 'react';
import { X, Plus, Tag, AlertTriangle } from 'lucide-react';

const WEEKDAYS = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
];

export default function ExpenseModals({
                                          showCategoryModal,
                                          setShowCategoryModal,
                                          catForm,
                                          setCatForm,
                                          handleSaveCategory,
                                          isCategoryPending,
                                          isDemo,
                                          reasonModal,
                                          setReasonModal,
                                          reasonText,
                                          setReasonText,
                                          handleConfirmSkip,
                                          canEditDeleteRecords = true
                                      }) {
    const isCategoryOpen = Boolean(showCategoryModal);
    const isReasonOpen = Boolean(reasonModal?.show && canEditDeleteRecords);
    const canOpenCategoryModal = !catForm?.id || canEditDeleteRecords;

    useEffect(() => {
        if (!isCategoryOpen && !isReasonOpen) return;

        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (isReasonOpen) {
                    setReasonModal?.({ show: false, expense: null });
                } else if (isCategoryOpen) {
                    setShowCategoryModal?.(false);
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isCategoryOpen, isReasonOpen, setShowCategoryModal, setReasonModal]);

    const onCategoryFormSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo || isCategoryPending || (catForm?.id && !canEditDeleteRecords) || !catForm?.name?.trim()) return;
        handleSaveCategory?.();
    };

    const onSkipFormSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo || !canEditDeleteRecords || !reasonText?.trim()) return;
        handleConfirmSkip?.();
    };

    return (
        <>
            {/* Category Management Modal */}
            {isCategoryOpen && canOpenCategoryModal && (
                <div
                    className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[110] flex items-start justify-center p-3 sm:p-6 pt-[8vh] overflow-y-auto dark:[color-scheme:dark]"
                    onClick={() => setShowCategoryModal?.(false)}
                >
                    <div
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-lg animate-in fade-in slide-in-from-bottom-3 duration-200 overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/70 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                                    {catForm?.id ? <Tag className="w-4 h-4" /> : <Plus className="w-4 h-4 stroke-[2.5]" />}
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight truncate">
                                        {catForm?.id ? 'Edit Category' : 'New Category'}
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        Manage expense categories and recurring defaults
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCategoryModal?.(false)}
                                aria-label="Close category modal"
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 transition-colors shrink-0 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={onCategoryFormSubmit} className="p-5 space-y-4 text-xs sm:text-sm">
                            <div className="min-w-0">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Category Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={catForm?.name || ''}
                                    onChange={(e) => setCatForm?.((prev) => ({ ...prev, name: e.target.value }))}
                                    placeholder="e.g., Fuel, Electric Bill, Supplies"
                                    autoFocus
                                    disabled={isDemo || isCategoryPending}
                                    required
                                    className="w-full h-10 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] outline-none transition-colors"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="min-w-0">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Default Amount (₱)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={catForm?.default_amount ?? ''}
                                        onChange={(e) => setCatForm?.((prev) => ({ ...prev, default_amount: e.target.value }))}
                                        placeholder="0.00"
                                        disabled={isDemo || isCategoryPending}
                                        className="w-full h-10 px-3 rounded-xl text-xs sm:text-sm font-mono bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] outline-none transition-colors"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                        Default Description
                                    </label>
                                    <input
                                        type="text"
                                        value={catForm?.default_description ?? ''}
                                        onChange={(e) => setCatForm?.((prev) => ({ ...prev, default_description: e.target.value }))}
                                        placeholder="e.g., Payment for Electric Bill"
                                        disabled={isDemo || isCategoryPending}
                                        className="w-full h-10 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Recurring Auto-Add Rules (Manila Time)
                                </div>

                                {/* WEEKLY AUTO-ADD WITH DAY SELECTOR */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label
                                        htmlFor="is_recurring"
                                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none"
                                    >
                                        <input
                                            type="checkbox"
                                            id="is_recurring"
                                            checked={Boolean(catForm?.is_recurring)}
                                            onChange={(e) =>
                                                setCatForm?.((prev) => ({
                                                    ...prev,
                                                    is_recurring: e.target.checked,
                                                    is_recurring_daily: e.target.checked ? false : prev.is_recurring_daily
                                                }))
                                            }
                                            disabled={isDemo || isCategoryPending}
                                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                        />
                                        <span>Auto-add every</span>
                                    </label>

                                    <select
                                        value={catForm?.recurring_day ?? 1}
                                        onChange={(e) =>
                                            setCatForm?.((prev) => ({
                                                ...prev,
                                                recurring_day: parseInt(e.target.value, 10),
                                                is_recurring: true,
                                                is_recurring_daily: false
                                            }))
                                        }
                                        disabled={!catForm?.is_recurring || isDemo || isCategoryPending}
                                        className="h-9 px-3 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 outline-none focus:border-[#8DB600] disabled:opacity-50 cursor-pointer"
                                    >
                                        {WEEKDAYS.map((day) => (
                                            <option key={day.value} value={day.value} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                                                {day.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* DAILY AUTO-ADD */}
                                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                                    <label
                                        htmlFor="is_recurring_daily"
                                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none"
                                    >
                                        <input
                                            type="checkbox"
                                            id="is_recurring_daily"
                                            checked={Boolean(catForm?.is_recurring_daily)}
                                            onChange={(e) =>
                                                setCatForm?.((prev) => ({
                                                    ...prev,
                                                    is_recurring_daily: e.target.checked,
                                                    is_recurring: e.target.checked ? false : prev.is_recurring
                                                }))
                                            }
                                            disabled={isDemo || isCategoryPending}
                                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                        />
                                        <span>Auto-add everyday</span>
                                    </label>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowCategoryModal?.(false)}
                                    disabled={isCategoryPending}
                                    className="h-10 px-4 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCategoryPending || !catForm?.name?.trim() || isDemo}
                                    className="h-10 px-5 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isCategoryPending ? 'Saving...' : 'Save Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Skip Recurring Entry Modal */}
            {isReasonOpen && (
                <div
                    className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[110] flex items-center justify-center p-3 sm:p-4 dark:[color-scheme:dark]"
                    onClick={() => setReasonModal?.({ show: false, expense: null })}
                >
                    <div
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 bg-amber-50/80 dark:bg-amber-950/35 border-b border-amber-200/70 dark:border-amber-900/50 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                                    <AlertTriangle className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-base font-black text-slate-900 dark:text-slate-100 truncate">
                                        Skip Recurring Entry
                                    </h3>
                                    <p className="text-xs text-amber-800 dark:text-amber-300 truncate">
                                        Voids this item for the current period
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setReasonModal?.({ show: false, expense: null })}
                                aria-label="Close skip modal"
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors shrink-0 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={onSkipFormSubmit} className="p-5 space-y-4 text-xs sm:text-sm">
                            <p className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300 italic break-words">
                                &ldquo;{reasonModal?.expense?.description || 'Recurring Expense'}&rdquo;
                            </p>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Reason for Skipping <span className="text-rose-500">*</span>
                                </label>
                                <textarea
                                    value={reasonText || ''}
                                    onChange={(e) => setReasonText?.(e.target.value)}
                                    placeholder="e.g., Supplier out of stock, already paid in advance..."
                                    rows={3}
                                    autoFocus
                                    disabled={isDemo}
                                    required
                                    className="w-full p-3 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-amber-500 outline-none resize-none transition-colors"
                                />
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setReasonModal?.({ show: false, expense: null })}
                                    className="h-10 px-4 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!reasonText?.trim() || isDemo}
                                    className="h-10 px-5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Skip Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}