// src/components/tracking/MaintenanceHistoryModal.jsx
import React from 'react';
import { format } from 'date-fns';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button
} from '../ui';
import { History, Calendar, User, Trash2 } from 'lucide-react';

export default function MaintenanceHistoryModal({
                                                    modalState,
                                                    onClose,
                                                    records = [],
                                                    usersMap = {},
                                                    isAdmin = false,
                                                    isDemo = false,
                                                    deletingHistoryId,
                                                    onDeleteRecord,
                                                }) {
    return (
        <Dialog open={modalState.isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-[95vw] sm:w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 pr-6">
                        <span className="flex items-center gap-2 truncate">
                            <History className="w-4 h-4 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            <span className="truncate">History: {modalState.itemName}</span>
                        </span>
                        {records.length > 0 && (
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                {records.length} {records.length === 1 ? 'log' : 'logs'}
                            </span>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <div className="p-4 max-h-96 overflow-y-auto space-y-2.5">
                    {records.length === 0 ? (
                        <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                No replacement history found for this item yet.
                            </p>
                        </div>
                    ) : (
                        records.map((record, idx) => {
                            const replacedDate = new Date(record.replaced_at);
                            const recordedByName =
                                record.replaced_by != null
                                    ? usersMap[String(record.replaced_by)] || `Staff #${record.replaced_by}`
                                    : 'System User';

                            return (
                                <div
                                    key={record.id}
                                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                                                <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                                <span>{format(replacedDate, 'MMM d, yyyy • h:mm a')}</span>
                                            </span>
                                            {idx === 0 && (
                                                <span
                                                    className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                                                    style={{
                                                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                                        color: 'var(--store-accent, #6abf45)',
                                                    }}
                                                >
                                                    Latest
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                            <User className="w-3 h-3 shrink-0" />
                                            <span>Recorded by {recordedByName}</span>
                                        </div>
                                    </div>

                                    {isAdmin && !isDemo && (
                                        <button
                                            type="button"
                                            onClick={() => onDeleteRecord(record)}
                                            disabled={deletingHistoryId === record.id}
                                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer disabled:opacity-40"
                                            title="Delete this history record"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <DialogFooter className="p-4 border-t border-slate-100 dark:border-slate-800">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="w-full sm:w-auto border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}