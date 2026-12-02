// src/components/tracking/MaintenanceRecordModal.jsx
import React from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Input, Label
} from '../ui';
import { preventEnterReload } from './maintenanceConstants';

export default function MaintenanceRecordModal({
                                                   modalState,
                                                   onClose,
                                                   onChangeDate,
                                                   onConfirm,
                                               }) {
    return (
        <Dialog open={modalState.isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-slate-100">
                        Record Maintenance: {modalState.itemName}
                    </DialogTitle>
                </DialogHeader>
                <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Date of Replacement / Maintenance
                        </Label>
                        <Input
                            type="datetime-local"
                            value={modalState.customDate}
                            onChange={(e) => onChangeDate(e.target.value)}
                            className="mt-1 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                        />
                    </div>
                    <DialogFooter>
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
                            onClick={onConfirm}
                            className="text-white cursor-pointer"
                        >
                            Save Record
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}