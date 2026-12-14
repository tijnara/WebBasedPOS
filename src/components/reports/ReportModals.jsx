// src/components/reports/ReportModals.jsx
import React, { useState, useEffect } from 'react';
import currency from 'currency.js';
import { useUpdateSale } from '../../hooks/useSales';
import {
    Button, Input, Select, Dialog, DialogContent,
    DialogTitle, DialogCloseButton, Label
} from '../ui';
import {
    Pencil,
    Trash2,
    AlertTriangle,
    Clock,
    User,
    CreditCard,
    Hash,
    Receipt,
    Package
} from 'lucide-react';

const formatCurrency = (amount) => {
    return currency(amount, { symbol: '₱', precision: 2 }).format();
};

const formatManilaTimestamp = (rawVal) => {
    if (!rawVal) return '—';
    try {
        const d = new Date(rawVal);
        if (Number.isNaN(d.getTime())) return String(rawVal);
        return new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        }).format(d);
    } catch {
        return String(rawVal);
    }
};

export function SaleDetailsModal({ sale, isOpen, onClose, onEdit, canEdit }) {
    if (!isOpen || !sale) return null;

    const totalAmount = Number(sale.totalAmount ?? sale.totalamount ?? 0);
    const amountReceived = Number(sale.amountReceived ?? sale.amountreceived ?? totalAmount);
    const changeGiven = Number(sale.changeGiven ?? sale.change_given ?? 0);
    const paymentMethod = sale.paymentMethod ?? sale.paymentmethod ?? 'Cash';
    const customerName = sale.customerName ?? sale.customername ?? 'Walk-in';
    const status = sale.status ?? 'Completed';
    const staffName = sale.staffName ?? sale.createdBy ?? sale.created_by_name ?? 'N/A';
    const timestamp = sale.saleTimestamp ?? sale.sale_timestamp ?? sale.created_at;
    const lineItems = Array.isArray(sale.items)
        ? sale.items
        : Array.isArray(sale.sale_items)
            ? sale.sale_items
            : [];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="p-0 sm:max-w-lg w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl dark:[color-scheme:dark] transition-colors">
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                            <Receipt className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <span className="truncate">Transaction Details #{sale.id}</span>
                    </DialogTitle>
                    <DialogCloseButton
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    />
                </div>

                <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                Total Amount
                            </span>
                            <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                                {formatCurrency(totalAmount)}
                            </span>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400 border border-lime-300/60 dark:border-lime-800/50 shrink-0">
                            {status}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <User className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Customer</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {customerName}
                            </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Payment Method</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {paymentMethod}
                            </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Clock className="w-3.5 h-3.5 text-sky-600" />
                                <span>Date &amp; Time (Manila)</span>
                            </div>
                            <div className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                                {formatManilaTimestamp(timestamp)}
                            </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                <Hash className="w-3.5 h-3.5 text-slate-500" />
                                <span>Processed By</span>
                            </div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {staffName}
                            </div>
                        </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                        <div>
                            <span className="text-slate-400 dark:text-slate-500 font-semibold block">
                                Amount Received
                            </span>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                {formatCurrency(amountReceived)}
                            </span>
                        </div>
                        <div className="text-right">
                            <span className="text-slate-400 dark:text-slate-500 font-semibold block">
                                Change Given
                            </span>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                {formatCurrency(changeGiven)}
                            </span>
                        </div>
                    </div>

                    {lineItems.length > 0 && (
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                <Package className="w-3.5 h-3.5" />
                                <span>Items ({lineItems.length})</span>
                            </div>
                            <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                                {lineItems.map((item, idx) => {
                                    const itemName =
                                        item.productName ||
                                        item.product_name ||
                                        item.name ||
                                        `Item #${idx + 1}`;
                                    const qty = Number(item.quantity ?? 1);
                                    const subtotal = Number(
                                        item.subtotal ??
                                        item.total ??
                                        Number(item.price || item.unit_price || 0) * qty
                                    );
                                    return (
                                        <div
                                            key={item.id || idx}
                                            className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900"
                                        >
                                            <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                                {itemName}{' '}
                                                <span className="text-slate-400 font-mono">
                                                    x{qty}
                                                </span>
                                            </span>
                                            <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                                                {formatCurrency(subtotal)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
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
                        Close
                    </Button>
                    {canEdit && (
                        <Button
                            type="button"
                            onClick={() => {
                                const target = sale;
                                onClose?.();
                                onEdit?.(target);
                            }}
                            className="h-10 px-5 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer"
                        >
                            Edit Transaction
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export function EditSaleModal({ sale, isOpen, onClose, isDemo, onBlockDemo }) {
    const updateSaleMutation = useUpdateSale();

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
        if (isDemo) {
            onBlockDemo?.('Editing transactions');
            return;
        }
        const amt = parseFloat(amountReceived);
        const change =
            paymentMethod === 'Cash' && amt >= sale.totalAmount ? amt - sale.totalAmount : 0;

        await updateSaleMutation.mutateAsync({
            saleId: sale.id,
            originalSale: sale,
            updates: {
                status,
                paymentMethod,
                customerName: customerName.trim(),
                amountReceived: isNaN(amt) ? sale.totalAmount : amt,
                changeGiven: change
            }
        });
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl dark:[color-scheme:dark] transition-colors">
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center">
                            <Pencil className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <span>Edit Transaction #{sale.id}</span>
                    </DialogTitle>
                    <DialogCloseButton
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    />
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 flex justify-between items-center text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                Total Amount:
                            </span>
                            <span className="text-base font-black text-slate-900 dark:text-slate-100 font-mono">
                                {formatCurrency(sale.totalAmount)}
                            </span>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Customer Name
                            </Label>
                            <Input
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                required
                                disabled={isDemo}
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Payment Method
                                </Label>
                                <Select
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-[#8DB600] cursor-pointer"
                                >
                                    <option
                                        value="Cash"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Cash
                                    </option>
                                    <option
                                        value="GCash"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        GCash
                                    </option>
                                    <option
                                        value="Charge"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Charge (Utang)
                                    </option>
                                </Select>
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Status
                                </Label>
                                <Select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-[#8DB600] cursor-pointer"
                                >
                                    <option
                                        value="Completed"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Completed
                                    </option>
                                    <option
                                        value="Unpaid"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Unpaid
                                    </option>
                                    <option
                                        value="Pending"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Pending
                                    </option>
                                    <option
                                        value="Cancelled"
                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    >
                                        Cancelled
                                    </option>
                                </Select>
                            </div>
                        </div>

                        {paymentMethod === 'Cash' && (
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Amount Received (₱)
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={amountReceived}
                                    onChange={(e) => setAmountReceived(e.target.value)}
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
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
                            disabled={updateSaleMutation.isPending || isDemo}
                            className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] disabled:opacity-40 text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                        >
                            {updateSaleMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function BulkDeleteSalesModal({
                                         salesToDelete = [],
                                         isOpen,
                                         onClose,
                                         onConfirm,
                                         isDeleting,
                                         isDemo
                                     }) {
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (isOpen) setReason('');
    }, [isOpen]);

    if (!isOpen || !salesToDelete.length) return null;

    const count = salesToDelete.length;
    const totalAmount = salesToDelete.reduce(
        (sum, s) => sum + (Number(s.totalAmount || s.totalamount) || 0),
        0
    );

    const handleSubmit = (e) => {
        e.preventDefault();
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
                            {count === 1
                                ? `Delete Transaction #${salesToDelete[0].id}`
                                : `Delete ${count} Transactions`}
                        </span>
                    </DialogTitle>
                    <DialogCloseButton
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    />
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                    Transactions Selected:
                                </span>
                                <span className="font-black text-slate-900 dark:text-white">
                                    {count}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                    Combined Amount:
                                </span>
                                <span className="font-black font-mono text-rose-600 dark:text-rose-400">
                                    {formatCurrency(totalAmount)}
                                </span>
                            </div>
                            {count <= 6 && (
                                <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    Customers:{' '}
                                    {salesToDelete.map((s) => s.customerName || 'Walk-in').join(', ')}
                                </div>
                            )}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            This action will permanently remove{' '}
                            {count === 1 ? 'this transaction' : 'these transactions'}, restore
                            tracked product inventory, and reverse any unpaid Charge/Utang balances.
                        </p>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Reason for Deletion (Optional)
                            </Label>
                            <Input
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                disabled={isDemo}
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
                            disabled={isDeleting || isDemo}
                            className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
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