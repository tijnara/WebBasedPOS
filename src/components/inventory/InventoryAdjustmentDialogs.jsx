// src/components/inventory/InventoryAdjustmentDialogs.jsx
import React from 'react';
import {
    Button, Input, Select, Label,
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '../ui';
import { Plus, Minus } from 'lucide-react';
import { preventEnterReload } from './inventoryHelpers';

export default function InventoryAdjustmentDialogs({
                                                       isDemo,
                                                       restockModal,
                                                       setRestockModal,
                                                       onConfirmRestock,
                                                       adjustModal,
                                                       setAdjustModal,
                                                       onConfirmAdjustment,
                                                   }) {
    return (
        <>
            <Dialog
                open={restockModal.isOpen && !isDemo}
                onOpenChange={(open) => !open && setRestockModal((prev) => ({ ...prev, isOpen: false }))}
            >
                <DialogContent className="w-[95vw] sm:w-full max-w-md rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <div
                                style={{
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                                    color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                                }}
                                className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0"
                            >
                                <Plus className="w-4 h-4 stroke-[3]" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            </div>
                            <span className="truncate">Restock Item: {restockModal.product?.name}</span>
                        </DialogTitle>
                    </DialogHeader>

                    <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Current Stock on Hand:</span>
                            <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-sm">
                                {restockModal.product?.stock} units
                            </span>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Quantity to Add</Label>
                            <Input
                                type="number"
                                min="1"
                                placeholder="e.g. 50"
                                value={restockModal.qty}
                                onChange={(e) => setRestockModal((prev) => ({ ...prev, qty: e.target.value }))}
                                autoFocus
                                className="h-10 mt-1 font-mono font-bold text-base"
                            />
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                                {[5, 10, 25, 50, 100].map((val) => (
                                    <button
                                        key={val}
                                        type="button"
                                        onClick={() => setRestockModal((prev) => ({ ...prev, qty: String(val) }))}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/65 dark:bg-slate-800/75 border border-white/80 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/90 transition-colors cursor-pointer"
                                    >
                                        +{val}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Expiry Date (Optional)</Label>
                            <Input
                                type="date"
                                value={restockModal.expiry}
                                onChange={(e) => setRestockModal((prev) => ({ ...prev, expiry: e.target.value }))}
                                className="h-10 mt-1 cursor-pointer"
                            />
                        </div>

                        <DialogFooter className="pt-2 px-0 pb-0 bg-transparent border-t border-slate-200/60 dark:border-white/10">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRestockModal((prev) => ({ ...prev, isOpen: false }))}
                                className="cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={onConfirmRestock}
                                className="font-bold cursor-pointer"
                            >
                                Confirm Restock
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog
                open={adjustModal.isOpen && !isDemo}
                onOpenChange={(open) => !open && setAdjustModal((prev) => ({ ...prev, isOpen: false }))}
            >
                <DialogContent className="w-[95vw] sm:w-full max-w-md rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <div className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                                <Minus className="w-4 h-4 stroke-[3]" />
                            </div>
                            <span className="truncate">Remove / Adjust Stock: {adjustModal.product?.name}</span>
                        </DialogTitle>
                    </DialogHeader>

                    <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Current Stock on Hand:</span>
                            <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-sm">
                                {adjustModal.product?.stock} units
                            </span>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Quantity to Deduct</Label>
                            <Input
                                type="number"
                                min="1"
                                max={adjustModal.product?.stock || 9999}
                                placeholder="e.g. 2"
                                value={adjustModal.qty}
                                onChange={(e) => setAdjustModal((prev) => ({ ...prev, qty: e.target.value }))}
                                autoFocus
                                className="h-10 mt-1 font-mono font-bold text-base"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Reason for Adjustment</Label>
                            <Select
                                value={adjustModal.reason}
                                onChange={(e) => setAdjustModal((prev) => ({ ...prev, reason: e.target.value }))}
                                className="h-10 mt-1 text-xs cursor-pointer"
                            >
                                <option value="damaged" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Damaged / Leaking Jug</option>
                                <option value="expired" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Expired Sealed Water</option>
                                <option value="theft" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Theft / Unaccounted Loss</option>
                                <option value="consumed" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Staff / Office Consumption</option>
                                <option value="correction" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Audit / Inventory Correction</option>
                            </Select>
                        </div>

                        <DialogFooter className="pt-2 px-0 pb-0 bg-transparent border-t border-slate-200/60 dark:border-white/10">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setAdjustModal((prev) => ({ ...prev, isOpen: false }))}
                                className="cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={onConfirmAdjustment}
                                className="font-bold cursor-pointer"
                            >
                                Confirm Removal
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}