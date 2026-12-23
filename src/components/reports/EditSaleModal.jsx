// src/components/reports/EditSaleModal.jsx
import React, { useState, useEffect } from 'react';
import { Button, Input, Select, Dialog, DialogContent, DialogTitle, DialogCloseButton, Label } from '../ui';
import { useUpdateSale } from '../../hooks/useSales';
import { useStore } from '../../store/useStore';
import { Pencil } from 'lucide-react';
import { formatReportCurrency } from './reportFormatters';

export default function EditSaleModal({ sale, isOpen, onClose, canEdit }) {
    const updateSaleMutation = useUpdateSale();
    const addToast = useStore((s) => s.addToast);

    const [status, setStatus] = useState(sale?.status || 'Completed');
    const [paymentMethod, setPaymentMethod] = useState(sale?.paymentMethod || 'Cash');
    const [customerName, setCustomerName] = useState(sale?.customerName || '');
    const [amountReceived, setAmountReceived] = useState(
        String(sale?.amountReceived || sale?.totalAmount || 0)
    );

    useEffect(() => {
        if (sale) {
            setStatus(sale.status || 'Completed');
            setPaymentMethod(sale.paymentMethod || 'Cash');
            setCustomerName(sale.customerName || '');
            setAmountReceived(String(sale.amountReceived || sale.totalAmount || 0));
        }
    }, [sale]);

    if (!sale) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canEdit) {
            addToast?.({
                title: 'Read-Only Mode',
                description: 'Editing transactions is disabled in Demo Mode or for non-admin users.',
                variant: 'warning',
            });
            return;
        }
        const amt = parseFloat(amountReceived);
        const change =
            paymentMethod === 'Cash' && amt >= sale.totalAmount
                ? amt - sale.totalAmount
                : 0;

        await updateSaleMutation.mutateAsync({
            saleId: sale.id,
            originalSale: sale,
            updates: {
                status,
                paymentMethod,
                customerName: customerName.trim(),
                amountReceived: Number.isNaN(amt) ? sale.totalAmount : amt,
                changeGiven: change,
            },
        });
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl dark:[color-scheme:dark] transition-colors">
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                color: 'var(--store-accent, #6abf45)',
                            }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center"
                        >
                            <Pencil className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <span>Edit Transaction #{sale.id}</span>
                    </DialogTitle>
                    <DialogCloseButton onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" />
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 flex justify-between items-center text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Total Amount:</span>
                            <span className="text-base font-black text-slate-900 dark:text-slate-100 font-mono">
                                {formatReportCurrency(sale.totalAmount)}
                            </span>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Customer Name</Label>
                            <Input
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                required
                                disabled={!canEdit}
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 cursor-pointer"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Payment Method</Label>
                                <Select
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                    disabled={!canEdit}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
                                >
                                    <option value="Cash" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Cash</option>
                                    <option value="GCash" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">GCash</option>
                                    <option value="Charge" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Charge (Utang)</option>
                                </Select>
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Status</Label>
                                <Select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    disabled={!canEdit}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
                                >
                                    <option value="Completed" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Completed</option>
                                    <option value="Unpaid" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Unpaid</option>
                                    <option value="Pending" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Pending</option>
                                    <option value="Cancelled" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Cancelled</option>
                                </Select>
                            </div>
                        </div>

                        {paymentMethod === 'Cash' && (
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Amount Received (₱)</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={amountReceived}
                                    onChange={(e) => setAmountReceived(e.target.value)}
                                    disabled={!canEdit}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono focus:bg-white dark:focus:bg-slate-900"
                                />
                            </div>
                        )}
                    </div>

                    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2.5">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={onClose}
                            className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={updateSaleMutation.isPending || !canEdit}
                            className="h-10 px-6 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                        >
                            {updateSaleMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}