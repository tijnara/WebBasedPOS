// src/components/pos/EditCartItemModal.jsx
import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogCloseButton,
    Button, Input, Label, Select
} from '../ui';
import { useStore } from '../../store/useStore';
import currency from 'currency.js';

export default function EditCartItemModal({ isOpen, onClose, item, onSave, isDemo }) {
    const addToast = useStore((s) => s.addToast);
    const [quantity, setQuantity] = useState(1);
    const [discountType, setDiscountType] = useState('none');
    const [discountValue, setDiscountValue] = useState(0);
    const [note, setNote] = useState('');

    useEffect(() => {
        if (isOpen && item) {
            setQuantity(item.quantity || 1);
            setDiscountType(item.discountType || 'none');
            setDiscountValue(item.discountValue || 0);
            setNote(item.note || '');
        }
    }, [isOpen, item]);

    const basePrice = item ? (item.basePrice !== undefined ? item.basePrice : item.price) : 0;

    const calculatedPrice = (() => {
        const cleanDiscVal = Number.isFinite(parseFloat(discountValue))
            ? Math.max(0, parseFloat(discountValue))
            : 0;
        let price = currency(basePrice);
        if (discountType === 'fixed') {
            price = price.subtract(cleanDiscVal);
        } else if (discountType === 'percent') {
            const percent = currency(Math.min(100, cleanDiscVal)).divide(100);
            const discountAmount = price.multiply(percent);
            price = price.subtract(discountAmount);
        }
        return Math.max(0, price.value);
    })();

    const handleSave = (e) => {
        e.preventDefault();
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Editing cart items is disabled in Demo Mode.',
                variant: 'warning',
            });
            return;
        }

        const parsedQty = Math.max(1, parseInt(quantity, 10) || 1);
        const parsedDisc = Number.isFinite(parseFloat(discountValue))
            ? Math.max(0, parseFloat(discountValue))
            : 0;

        onSave?.({
            ...item,
            quantity: parsedQty,
            discountType,
            discountValue: discountType === 'none' ? 0 : parsedDisc,
            price: calculatedPrice,
            basePrice,
            note: note.trim(),
        });
        onClose?.();
    };

    return (
        <Dialog
            open={isOpen}
            onOpenChange={onClose}
            style={{ zIndex: 200 }}
        >
            <DialogContent className="sm:max-w-md responsive-page bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]">
                <DialogHeader>
                    <DialogTitle>Edit Item: {item?.name}</DialogTitle>
                    <DialogCloseButton onClick={onClose} />
                </DialogHeader>
                <form onSubmit={handleSave} className="space-y-4 p-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="edit-quantity">Quantity</Label>
                        <Input
                            id="edit-quantity"
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            className="h-11"
                            required
                            disabled={isDemo}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="discount-type">Discount Type</Label>
                            <Select
                                id="discount-type"
                                value={discountType}
                                onChange={(e) => setDiscountType(e.target.value)}
                                className="h-11"
                                disabled={isDemo}
                            >
                                <option value="none">None</option>
                                <option value="fixed">Fixed Amount (₱)</option>
                                <option value="percent">Percentage (%)</option>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="discount-value">Discount Value</Label>
                            <Input
                                id="discount-value"
                                type="number"
                                min="0"
                                step="0.01"
                                value={discountValue}
                                onChange={(e) => setDiscountValue(e.target.value)}
                                disabled={discountType === 'none' || isDemo}
                                className="h-11"
                            />
                        </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200/80 dark:border-slate-700/80 flex justify-between items-center text-sm">
                        <span className="text-slate-600 dark:text-slate-300">New Unit Price:</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                            {currency(calculatedPrice, { symbol: '₱' }).format()}
                            {basePrice !== calculatedPrice && (
                                <span className="text-xs text-slate-400 line-through ml-2">
                                    {currency(basePrice, { symbol: '₱' }).format()}
                                </span>
                            )}
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="item-note">Note (Optional)</Label>
                        <Input
                            id="item-note"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="e.g. Damaged, Employee Meal"
                            className="h-11"
                            disabled={isDemo}
                        />
                    </div>

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                        <Button type="submit" variant="primary" disabled={isDemo}>Update Item</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}