// src/components/customers/RepaymentModal.jsx
import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogCloseButton,
    Button, Input, Label
} from '../ui';
import currency from 'currency.js';

export default function RepaymentModal({ isOpen, onClose, customer, onRepay, isMutating, isDemo }) {
    const [amount, setAmount] = useState('');
    const balance = Number(customer?.credit_balance ?? customer?.remaining_balance ?? 0);

    useEffect(() => {
        if (!isOpen) {
            setAmount('');
        }
    }, [isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const val = currency(amount).value;
        if (!val || val <= 0 || isDemo) return;
        onRepay(customer.id, val, customer?.debt_id || null);
        setAmount('');
    };

    const parsedAmt = currency(amount || 0).value;
    const remainingAfter = Math.max(0, currency(balance).subtract(parsedAmt).value);

    return (
        <Dialog open={isOpen} onOpenChange={onClose} className="flex items-center justify-center">
            <DialogContent className="glass-modal sm:max-w-sm p-0 rounded-3xl overflow-hidden" style={{ zIndex: 100 }}>
                <DialogHeader className="px-5 py-3.5 bg-white/45 dark:bg-slate-900/50 backdrop-blur-xl border-b border-white/75 dark:border-white/10">
                    <DialogTitle>Repay Credit (Utang)</DialogTitle>
                    <DialogCloseButton onClick={onClose} />
                </DialogHeader>
                <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
                    <div className="bg-rose-500/12 dark:bg-rose-950/40 backdrop-blur-md p-4 rounded-2xl border border-rose-500/30 text-center">
                        <div className="text-xs text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider">
                            Current Balance
                        </div>
                        <div className="text-3xl font-black font-mono text-rose-700 dark:text-rose-300 mt-1">
                            {currency(balance, { symbol: '₱' }).format()}
                        </div>
                        {customer?.name && (
                            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1 truncate">
                                {customer.name}
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="repayAmount">Payment Amount (₱)</Label>
                        <Input
                            id="repayAmount"
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount"
                            className="text-lg py-3 h-12 font-mono font-bold rounded-xl"
                            autoFocus
                            required
                            disabled={isDemo}
                        />
                        {amount !== '' && !Number.isNaN(parseFloat(amount)) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 text-right font-semibold">
                                Remaining:{' '}
                                <span className="font-mono font-black text-slate-800 dark:text-slate-100">
                                    {currency(remainingAfter, { symbol: '₱' }).format()}
                                </span>
                            </p>
                        )}
                    </div>

                    <DialogFooter className="px-0 pb-0 pt-3 bg-transparent border-t border-slate-200/60 dark:border-white/10">
                        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl cursor-pointer">
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="success"
                            disabled={isMutating || !amount || parseFloat(amount) <= 0 || isDemo}
                            className="rounded-xl font-bold cursor-pointer"
                        >
                            {isMutating ? 'Processing...' : 'Confirm Payment'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}