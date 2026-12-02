// src/components/debts/DebtLedgerHistoryModal.jsx
import React from 'react';
import { createPortal } from 'react-dom';
import currency from 'currency.js';
import {
    History,
    PlusCircle,
    ArrowDownLeft,
    X,
    Calendar,
    Pencil,
    Trash2,
    Check,
    Plus,
    ShieldCheck,
} from 'lucide-react';
import { formatManilaDisplayDate, getManilaDateStr } from './debtLedgerUtils';

export default function DebtLedgerHistoryModal({
                                                   mounted = false,
                                                   target,
                                                   isAdmin = false,
                                                   isDemo = false,
                                                   onClose,
                                                   onEditParentDebt,
                                                   onDeleteParentDebt,
                                                   ledgerAddMode,
                                                   onSetLedgerAddMode,
                                                   ledgerNewDate,
                                                   onLedgerNewDateChange,
                                                   ledgerNewAmount,
                                                   onLedgerNewAmountChange,
                                                   ledgerNewReason,
                                                   onLedgerNewReasonChange,
                                                   onCreateLedgerEntry,
                                                   editingLedgerEvent,
                                                   onSetEditingLedgerEvent,
                                                   onSaveLedgerEdit,
                                                   onDeleteLedgerEvent,
                                                   isLedgerMutating = false,
                                               }) {
    if (!mounted || !target || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="glass-modal w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                <div className="shrink-0 p-4 bg-white/45 dark:bg-slate-900/55 backdrop-blur-xl border-b border-white/75 dark:border-white/10 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                                {target.resolvedEmployeeName || target.description}
                            </h3>
                            {isAdmin && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>Admin Editable</span>
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Complete ledger of incurred debts (+₱) and deductions/payments (-₱)
                        </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        {isAdmin && !isDemo && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const currentTarget = target;
                                        onClose();
                                        onEditParentDebt(currentTarget);
                                    }}
                                    title="Edit parent account terms"
                                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const currentTarget = target;
                                        onClose();
                                        onDeleteParentDebt(currentTarget);
                                    }}
                                    title="Delete entire debt account"
                                    className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer"
                            aria-label="Close history modal"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="shrink-0 grid grid-cols-3 gap-2 p-3.5 border-b border-white/60 dark:border-white/10 bg-transparent text-center tabular-nums">
                    <div className="p-2 rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/75 dark:border-white/[0.08]">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                            Total Incurred
                        </span>
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                            {currency(target.total_debt_amount).format({ symbol: '₱' })}
                        </span>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-500/12 border border-emerald-500/25">
                        <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">
                            Total Paid
                        </span>
                        <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400">
                            {currency(target.totalPaid).format({ symbol: '₱' })}
                        </span>
                    </div>
                    <div className="p-2 rounded-xl bg-rose-500/12 border border-rose-500/25">
                        <span className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 block">
                            Remaining
                        </span>
                        <span className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400">
                            {currency(target.remainingDebt).format({ symbol: '₱' })}
                        </span>
                    </div>
                </div>

                {isAdmin && !isDemo && (
                    <div className="shrink-0 px-4 py-2.5 bg-white/35 dark:bg-slate-900/40 border-b border-white/60 dark:border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                Admin Ledger Actions:
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onSetEditingLedgerEvent(null);
                                        onLedgerNewDateChange(getManilaDateStr());
                                        onLedgerNewAmountChange('');
                                        onLedgerNewReasonChange('');
                                        onSetLedgerAddMode((prev) =>
                                            prev === 'DEBT_ADDED' ? null : 'DEBT_ADDED'
                                        );
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                                        ledgerAddMode === 'DEBT_ADDED'
                                            ? 'bg-rose-600 text-white border-rose-600'
                                            : 'bg-white/65 dark:bg-slate-900/75 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/15'
                                    }`}
                                >
                                    <Plus className="w-3 h-3" />
                                    <span>Add Debt (+₱)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onSetEditingLedgerEvent(null);
                                        onLedgerNewDateChange(getManilaDateStr());
                                        onLedgerNewAmountChange('');
                                        onLedgerNewReasonChange('');
                                        onSetLedgerAddMode((prev) =>
                                            prev === 'PAYMENT' ? null : 'PAYMENT'
                                        );
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                                        ledgerAddMode === 'PAYMENT'
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white/65 dark:bg-slate-900/75 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                                    }`}
                                >
                                    <Plus className="w-3 h-3" />
                                    <span>Add Payment (-₱)</span>
                                </button>
                            </div>
                        </div>

                        {ledgerAddMode && (
                            <form
                                onSubmit={onCreateLedgerEntry}
                                className="p-3 rounded-xl bg-white/75 dark:bg-slate-900/80 border border-white/85 dark:border-white/12 space-y-2.5"
                            >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                            Date (Manila)
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={ledgerNewDate}
                                            onChange={(e) => onLedgerNewDateChange(e.target.value)}
                                            className="w-full h-8 px-2.5 rounded-lg text-xs font-semibold text-slate-900 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                            Amount (₱)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            required
                                            placeholder="0.00"
                                            value={ledgerNewAmount}
                                            onChange={(e) => onLedgerNewAmountChange(e.target.value)}
                                            className="w-full h-8 px-2.5 rounded-lg text-xs font-bold text-slate-900 dark:text-white"
                                        />
                                    </div>
                                </div>

                                {ledgerAddMode === 'DEBT_ADDED' && (
                                    <div>
                                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                            Reason / Description
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g., Emergency Bale, Additional Cash Advance"
                                            value={ledgerNewReason}
                                            onChange={(e) => onLedgerNewReasonChange(e.target.value)}
                                            className="w-full h-8 px-2.5 rounded-lg text-xs text-slate-900 dark:text-white"
                                        />
                                    </div>
                                )}

                                <div className="flex justify-end gap-1.5 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => onSetLedgerAddMode(null)}
                                        className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-500 hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isLedgerMutating}
                                        className={`px-3 py-1 rounded-lg text-xs font-extrabold text-white cursor-pointer disabled:opacity-50 ${
                                            ledgerAddMode === 'DEBT_ADDED'
                                                ? 'bg-rose-600 hover:bg-rose-700'
                                                : 'bg-emerald-600 hover:bg-emerald-700'
                                        }`}
                                    >
                                        {isLedgerMutating
                                            ? 'Saving...'
                                            : ledgerAddMode === 'DEBT_ADDED'
                                                ? 'Save New Debt'
                                                : 'Save Payment'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                <div className="shrink-0 px-4 pt-3 pb-1 flex items-center justify-between bg-transparent">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Borrowing &amp; Repayment History
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                        {(target.ledgerHistory || []).length}{' '}
                        {(target.ledgerHistory || []).length === 1 ? 'record' : 'records'}
                    </span>
                </div>

                <div className="px-4 pb-4 pt-1.5 min-h-[220px] max-h-[45vh] overflow-y-auto modal-scrollbar space-y-2.5 bg-transparent">
                    {(target.ledgerHistory || []).length === 0 ? (
                        <div className="py-12 text-center text-xs font-semibold text-slate-400">
                            No debt or payment history entries recorded yet.
                        </div>
                    ) : (
                        (target.ledgerHistory || []).map((ev) => {
                            const isAdded = ev.entryType === 'DEBT_ADDED';
                            const isEditingThis = editingLedgerEvent?.uid === ev.uid;

                            if (isEditingThis && isAdmin) {
                                return (
                                    <div
                                        key={ev.uid}
                                        className="p-3 rounded-xl border-2 border-indigo-500/60 bg-white/70 dark:bg-slate-800/80 space-y-2.5 tabular-nums"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300">
                                                Editing {isAdded ? 'Debt Incurred (+₱)' : 'Payment Entry (-₱)'}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <div>
                                                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">
                                                    Date
                                                </label>
                                                <input
                                                    type="date"
                                                    value={editingLedgerEvent.eventDate}
                                                    onChange={(e) =>
                                                        onSetEditingLedgerEvent((prev) => ({
                                                            ...prev,
                                                            eventDate: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full h-8 px-2 rounded-lg text-xs font-semibold text-slate-900 dark:text-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">
                                                    Amount (₱)
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0.01"
                                                    value={editingLedgerEvent.amount}
                                                    onChange={(e) =>
                                                        onSetEditingLedgerEvent((prev) => ({
                                                            ...prev,
                                                            amount: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full h-8 px-2 rounded-lg text-xs font-bold text-slate-900 dark:text-white"
                                                />
                                            </div>
                                        </div>

                                        {isAdded && (
                                            <div>
                                                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">
                                                    Reason / Description
                                                </label>
                                                <input
                                                    type="text"
                                                    value={editingLedgerEvent.note}
                                                    onChange={(e) =>
                                                        onSetEditingLedgerEvent((prev) => ({
                                                            ...prev,
                                                            note: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full h-8 px-2 rounded-lg text-xs text-slate-900 dark:text-white"
                                                />
                                            </div>
                                        )}

                                        <div className="flex justify-end gap-1.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => onSetEditingLedgerEvent(null)}
                                                disabled={isLedgerMutating}
                                                className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={onSaveLedgerEdit}
                                                disabled={isLedgerMutating}
                                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
                                            >
                                                <Check className="w-3.5 h-3.5" />
                                                <span>{isLedgerMutating ? 'Updating...' : 'Update'}</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={ev.uid}
                                    className={`p-3 rounded-xl border backdrop-blur-md flex items-center justify-between gap-3 tabular-nums ${
                                        isAdded
                                            ? 'bg-rose-500/10 border-rose-500/25'
                                            : 'bg-emerald-500/10 border-emerald-500/25'
                                    }`}
                                >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                        <div
                                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                                isAdded
                                                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                            }`}
                                        >
                                            {isAdded ? (
                                                <PlusCircle className="w-4 h-4" />
                                            ) : (
                                                <ArrowDownLeft className="w-4 h-4" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span
                                                    className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                                                        isAdded
                                                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                    }`}
                                                >
                                                    {isAdded ? 'Debt Incurred' : 'Payment / Deduction'}
                                                </span>
                                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {formatManilaDisplayDate(ev.eventDate)}
                                                </span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 break-words">
                                                {ev.note}
                                            </p>
                                            {ev.recordedBy && (
                                                <p className="text-[10px] text-slate-400 mt-0.5">
                                                    Logged by {ev.recordedBy}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                        <div className="text-right">
                                            <span
                                                className={`text-xs sm:text-sm font-black block ${
                                                    isAdded
                                                        ? 'text-rose-600 dark:text-rose-400'
                                                        : 'text-emerald-600 dark:text-emerald-400'
                                                }`}
                                            >
                                                {isAdded ? '+' : '-'}
                                                {currency(ev.amount).format({ symbol: '₱' })}
                                            </span>
                                            <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                                                Bal: {currency(ev.runningBalance).format({ symbol: '₱' })}
                                            </span>
                                        </div>

                                        {isAdmin && !isDemo && (
                                            <div className="flex flex-col sm:flex-row items-center gap-1 pl-1.5 border-l border-slate-200/70 dark:border-white/10">
                                                <button
                                                    type="button"
                                                    disabled={isLedgerMutating}
                                                    onClick={() => {
                                                        onSetLedgerAddMode(null);
                                                        onSetEditingLedgerEvent({
                                                            uid: ev.uid,
                                                            rawId: ev.rawId,
                                                            entryType: ev.entryType,
                                                            isSyntheticInitial: ev.isSyntheticInitial,
                                                            eventDate: ev.eventDate,
                                                            amount: ev.amount,
                                                            note: ev.note,
                                                        });
                                                    }}
                                                    title="Edit this entry"
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isLedgerMutating}
                                                    onClick={() => onDeleteLedgerEvent(ev)}
                                                    title="Delete this entry"
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}