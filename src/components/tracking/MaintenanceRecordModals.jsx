// src/components/tracking/MaintenanceRecordModals.jsx
import React from 'react';
import { format } from 'date-fns';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Button,
    Input,
    Label
} from '../ui';
import { Sliders, History, Calendar, User, Trash2 } from 'lucide-react';

export default function MaintenanceRecordModals({
                                                    editFilterModal,
                                                    setEditFilterModal,
                                                    onSaveFilterLimits,
                                                    recordModal,
                                                    setRecordModal,
                                                    onConfirmRecord,
                                                    historyModal,
                                                    setHistoryModal,
                                                    modalHistoryRecords,
                                                    usersMap,
                                                    isAdmin,
                                                    isDemo,
                                                    deletingHistoryId,
                                                    onDeleteHistoryRecord,
                                                    preventEnterReload
                                                }) {
    return (
        <>
            <Dialog
                open={editFilterModal.isOpen}
                onOpenChange={(open) => !open && setEditFilterModal((prev) => ({ ...prev, isOpen: false }))}
            >
                <DialogContent className="w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <Sliders className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            <span>Edit Filter Targets: {editFilterModal.filterName}</span>
                        </DialogTitle>
                    </DialogHeader>
                    <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Lifespan (Days)</Label>
                            <Input
                                type="number"
                                min="1"
                                value={editFilterModal.lifespanDays}
                                onChange={(e) => setEditFilterModal((prev) => ({ ...prev, lifespanDays: e.target.value }))}
                                className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Primary trigger for filter replacement.</p>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Volume Capacity Target (Containers)</Label>
                            <Input
                                type="number"
                                min="1"
                                value={editFilterModal.containerLimit}
                                onChange={(e) => setEditFilterModal((prev) => ({ ...prev, containerLimit: e.target.value }))}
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
                                value={editFilterModal.cost}
                                onChange={(e) => setEditFilterModal((prev) => ({ ...prev, cost: e.target.value }))}
                                className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditFilterModal((prev) => ({ ...prev, isOpen: false }))}
                                className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={onSaveFilterLimits}
                                disabled={isDemo}
                                className="bg-[#8DB600] hover:bg-[#7ca000] disabled:opacity-40 text-white cursor-pointer"
                            >
                                Save Limits
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog
                open={recordModal.isOpen}
                onOpenChange={(open) => !open && setRecordModal((prev) => ({ ...prev, isOpen: false }))}
            >
                <DialogContent className="w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader>
                        <DialogTitle className="text-slate-900 dark:text-slate-100">
                            Record Maintenance: {recordModal.itemName}
                        </DialogTitle>
                    </DialogHeader>
                    <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Date of Replacement / Maintenance
                            </Label>
                            <Input
                                type="datetime-local"
                                value={recordModal.customDate}
                                onChange={(e) => setRecordModal((prev) => ({ ...prev, customDate: e.target.value }))}
                                className="mt-1 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRecordModal((prev) => ({ ...prev, isOpen: false }))}
                                className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={onConfirmRecord}
                                disabled={isDemo}
                                className="bg-[#8DB600] hover:bg-[#7ca000] disabled:opacity-40 text-white cursor-pointer"
                            >
                                Save Record
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog
                open={historyModal.isOpen}
                onOpenChange={(open) => !open && setHistoryModal((prev) => ({ ...prev, isOpen: false }))}
            >
                <DialogContent className="w-[95vw] sm:w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100 pr-6">
                            <span className="flex items-center gap-2 truncate">
                                <History className="w-4 h-4 text-[#8DB600] shrink-0" />
                                <span className="truncate">History: {historyModal.itemName}</span>
                            </span>
                            {modalHistoryRecords.length > 0 && (
                                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                    {modalHistoryRecords.length} {modalHistoryRecords.length === 1 ? 'log' : 'logs'}
                                </span>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="p-4 max-h-96 overflow-y-auto space-y-2.5">
                        {modalHistoryRecords.length === 0 ? (
                            <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    No replacement history found for this item yet.
                                </p>
                            </div>
                        ) : (
                            modalHistoryRecords.map((record, idx) => {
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
                                                    <Calendar className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
                                                    <span>{format(replacedDate, 'MMM d, yyyy • h:mm a')}</span>
                                                </span>
                                                {idx === 0 && (
                                                    <span className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400 border border-lime-200 dark:border-lime-800/60">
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
                                                onClick={() => onDeleteHistoryRecord(record)}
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
                            onClick={() => setHistoryModal((prev) => ({ ...prev, isOpen: false }))}
                            className="w-full sm:w-auto border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}