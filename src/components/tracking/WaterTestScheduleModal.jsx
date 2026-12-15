// src/components/tracking/WaterTestScheduleModal.jsx
import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Button,
    Input,
    Label,
    Textarea,
    Select
} from '../ui';
import { FlaskConical, Plus, Check, Trash2 } from 'lucide-react';

export default function WaterTestScheduleModal({
                                                   waterTestModal,
                                                   setWaterTestModal,
                                                   dropdownTestTypes,
                                                   selectedTypeObj,
                                                   waterTestTypes,
                                                   isAddingTestType,
                                                   setIsAddingTestType,
                                                   newTestTypeName,
                                                   setNewTestTypeName,
                                                   newTestTypeInterval,
                                                   setNewTestTypeInterval,
                                                   isSavingTestType,
                                                   isSavingWaterTest,
                                                   isDemo,
                                                   onSelectTestType,
                                                   onAddNewTestType,
                                                   onDeleteTestType,
                                                   onSaveWaterTestSchedule,
                                                   preventEnterReload
                                               }) {
    return (
        <Dialog
            open={waterTestModal.isOpen}
            onOpenChange={(open) => !open && setWaterTestModal((prev) => ({ ...prev, isOpen: false }))}
        >
            <DialogContent className="w-[95vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                        <FlaskConical className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                        <span>Set Water Test Schedule</span>
                    </DialogTitle>
                </DialogHeader>
                <div onKeyDown={preventEnterReload} className="p-4 space-y-4">
                    <div id="tour-wt-type-section" className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-0">
                                Test Title / Laboratory Type
                            </Label>
                            <button
                                type="button"
                                onClick={() => setIsAddingTestType((prev) => !prev)}
                                className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                                <Plus className="w-3 h-3" />
                                <span>{isAddingTestType ? 'Cancel' : 'Add New Type'}</span>
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <Select
                                value={waterTestModal.testType}
                                onChange={(e) => onSelectTestType(e.target.value)}
                                className="h-10 text-xs font-bold bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl flex-1 cursor-pointer"
                            >
                                {dropdownTestTypes.map((t) => (
                                    <option key={t.id || t.name} value={t.name} className="bg-white dark:bg-slate-900">
                                        {t.name} ({t.default_interval_days}d)
                                    </option>
                                ))}
                            </Select>

                            {selectedTypeObj && typeof selectedTypeObj.id === 'number' && waterTestTypes.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => onDeleteTestType(selectedTypeObj)}
                                    disabled={isDemo}
                                    className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
                                    title="Delete this saved test type"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        {isAddingTestType && (
                            <div className="p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/70 space-y-2.5 animate-in fade-in duration-150">
                                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-800 dark:text-cyan-300 block">
                                    Save New Water Test Type to Database
                                </span>
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="col-span-2">
                                        <Input
                                            type="text"
                                            value={newTestTypeName}
                                            onChange={(e) => setNewTestTypeName(e.target.value)}
                                            placeholder="e.g. Monthly HPC Lab Test"
                                            className="h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={newTestTypeInterval}
                                            onChange={(e) => setNewTestTypeInterval(e.target.value)}
                                            placeholder="Days"
                                            title="Default cycle interval (days)"
                                            className="h-9 text-xs font-mono bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={onAddNewTestType}
                                        disabled={isSavingTestType || isDemo}
                                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer disabled:opacity-50"
                                    >
                                        <Check className="w-3 h-3" />
                                        <span>{isSavingTestType ? 'Saving...' : 'Save & Select Type'}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div id="tour-wt-schedule-fields" className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Next Scheduled Date
                                </Label>
                                <Input
                                    type="date"
                                    value={waterTestModal.nextTestDate}
                                    onChange={(e) => setWaterTestModal((prev) => ({ ...prev, nextTestDate: e.target.value }))}
                                    className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Scheduled Time (Manila)
                                </Label>
                                <Input
                                    type="time"
                                    value={waterTestModal.testTime}
                                    onChange={(e) => setWaterTestModal((prev) => ({ ...prev, testTime: e.target.value }))}
                                    className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Recurring Cycle Interval (Days)
                            </Label>
                            <Input
                                type="number"
                                min="1"
                                value={waterTestModal.intervalDays}
                                onChange={(e) => setWaterTestModal((prev) => ({ ...prev, intervalDays: e.target.value }))}
                                className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                Automatically advances the next test date by this many days when &ldquo;Log Test Done&rdquo; is clicked.
                            </p>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Status Note / Instructions
                            </Label>
                            <Textarea
                                rows={3}
                                value={waterTestModal.notes}
                                onChange={(e) => setWaterTestModal((prev) => ({ ...prev, notes: e.target.value }))}
                                placeholder="e.g. Water quality parameters are normal. Prepare sterile sample bottles prior to scheduled lab testing."
                                className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                        </div>
                    </div>

                    <DialogFooter id="tour-wt-footer" className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setWaterTestModal((prev) => ({ ...prev, isOpen: false }))}
                            className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={onSaveWaterTestSchedule}
                            disabled={isSavingWaterTest || isDemo}
                            className="bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 text-white cursor-pointer"
                        >
                            {isSavingWaterTest ? 'Saving...' : 'Save Schedule'}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}