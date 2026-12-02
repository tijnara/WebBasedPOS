// src/components/tracking/FilterLimitsModal.jsx
import React from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Input, Label
} from '../ui';
import { Sliders } from 'lucide-react';
import { preventEnterReload } from './maintenanceConstants';

export default function FilterLimitsModal({
                                              modalState,
                                              onClose,
                                              onChangeField,
                                              onSave,
                                          }) {
    return (
        <Dialog
            open={modalState.isOpen}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                        <Sliders className="w-5 h-5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                        <span>Edit Filter Targets: {modalState.filterName}</span>
                    </DialogTitle>
                </DialogHeader>
                <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Lifespan (Days)</Label>
                        <Input
                            type="number"
                            min="1"
                            value={modalState.lifespanDays}
                            onChange={(e) => onChangeField('lifespanDays', e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                        />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Primary trigger for filter replacement.</p>
                    </div>

                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Volume Capacity Target (Containers)</Label>
                        <Input
                            type="number"
                            min="1"
                            value={modalState.containerLimit}
                            onChange={(e) => onChangeField('containerLimit', e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                        />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Calibrates the Gallon Volume Filtered monitoring bar.</p>
                    </div>

                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Cost per Piece (₱)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={modalState.cost}
                            onChange={(e) => onChangeField('cost', e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                        />
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={onSave}
                            className="text-white cursor-pointer"
                        >
                            Save Limits
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}