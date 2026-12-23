// src/components/reports/BulkDeleteSalesModal.jsx
import React, { useState, useEffect } from 'react';
import { Button, Input, Dialog, DialogContent, DialogTitle, DialogCloseButton, Label } from '../ui';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { formatReportCurrency } from './reportFormatters';

export default function BulkDeleteSalesModal({
                                                 salesToDelete = [],
                                                 isOpen,
                                                 onClose,
                                                 onConfirm,
                                                 isDeleting,
                                                 canEdit,
                                             }) {
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (isOpen) setReason('');
    }, [isOpen]);

    if (!isOpen || !salesToDelete.length) return null;

    const count = salesToDelete.length;
    const totalAmount = salesToDelete.reduce(
        (sum, s) => sum + (Number(s.totalAmount ?? s.totalamount) || 0),
        0
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!canEdit) return;
        onConfirm(reason.trim());
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl">
                <div className="px-6 py-4 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/50 flex items-center justify-between">
                    <DialogTitle className="text-base font-black text-rose-900 dark:text-rose-200 flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <span>
                            {count === 1 ? `Delete Transaction #${salesToDelete[0].id}` : `Delete ${count} Transactions`}
                        </span>
                    </DialogTitle>
                    <DialogCloseButton onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" />
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400 font-semibold">Transactions Selected:</span>
                                <span className="font-black text-slate-900 dark:text-white">{count}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400 font-semibold">Combined Amount:</span>
                                <span className="font-black font-mono text-rose-600 dark:text-rose-400">
                                    {formatReportCurrency(totalAmount)}
                                </span>
                            </div>
                            {count <= 6 && (
                                <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    Customers: {salesToDelete.map((s) => s.customerName || 'Walk-in').join(', ')}
                                </div>
                            )}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            This action will permanently remove {count === 1 ? 'this transaction' : 'these transactions'}, restore tracked product inventory, and reverse any unpaid Charge/Utang balances.
                        </p>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Reason for Deletion (Optional)
                            </Label>
                            <Input
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                disabled={!canEdit}
                                placeholder="e.g. Duplicate scan entry, test order..."
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                        </div>
                    </div>

                    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isDeleting}
                            className="h-10 px-4 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isDeleting || !canEdit}
                            className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                                {isDeleting
                                    ? 'Deleting...'
                                    : `Delete ${count === 1 ? 'Transaction' : `${count} Transactions`}`}
                            </span>
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}