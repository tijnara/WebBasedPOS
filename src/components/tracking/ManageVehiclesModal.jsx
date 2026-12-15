// src/components/tracking/ManageVehiclesModal.jsx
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
import { Edit2, Trash2 } from 'lucide-react';

export default function ManageVehiclesModal({
                                                isOpen,
                                                onOpenChange,
                                                vehicleForm,
                                                setVehicleForm,
                                                dbVehicles,
                                                isDemo,
                                                onSaveVehicle,
                                                onEditVehicleClick,
                                                onDeleteVehicle,
                                                preventEnterReload
                                            }) {
    const resetVehicleForm = () =>
        setVehicleForm({
            id: null,
            name: '',
            lifespanDays: 180,
            lifespanMonths: 6,
            purpose: '',
            lastMaintenanceDate: format(new Date(), 'yyyy-MM-dd')
        });

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95vw] sm:w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-slate-100">Manage Vehicles</DialogTitle>
                </DialogHeader>
                <div className="p-4 space-y-5 max-h-[80vh] overflow-y-auto">
                    <div
                        id="tour-veh-form"
                        onKeyDown={preventEnterReload}
                        className="space-y-4 bg-slate-50 dark:bg-slate-800/60 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Vehicle Name</Label>
                                <Input
                                    value={vehicleForm.name}
                                    onChange={(e) => setVehicleForm((prev) => ({ ...prev, name: e.target.value }))}
                                    placeholder="e.g. Delivery Multicab #1"
                                    className="mt-1 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Maintenance Interval (Days)</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={vehicleForm.lifespanDays}
                                    onChange={(e) => {
                                        const days = parseInt(e.target.value, 10) || 1;
                                        setVehicleForm((prev) => ({
                                            ...prev,
                                            lifespanDays: days,
                                            lifespanMonths: Math.max(1, Math.round(days / 30))
                                        }));
                                    }}
                                    className="mt-1 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Last Maintained Date</Label>
                                <Input
                                    type="date"
                                    value={vehicleForm.lastMaintenanceDate}
                                    onChange={(e) => setVehicleForm((prev) => ({ ...prev, lastMaintenanceDate: e.target.value }))}
                                    className="mt-1 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Maintenance Purpose / Note</Label>
                                <Input
                                    value={vehicleForm.purpose}
                                    onChange={(e) => setVehicleForm((prev) => ({ ...prev, purpose: e.target.value }))}
                                    placeholder="e.g. Change engine oil, tune-up, filter check"
                                    className="mt-1 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            {vehicleForm.id && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={resetVehicleForm}
                                    className="text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                    Cancel Edit
                                </Button>
                            )}
                            <Button
                                type="button"
                                onClick={onSaveVehicle}
                                disabled={isDemo}
                                className="bg-[#8DB600] hover:bg-[#7ca000] disabled:opacity-40 text-white font-bold cursor-pointer"
                            >
                                {vehicleForm.id ? 'Update Vehicle' : 'Add Vehicle'}
                            </Button>
                        </div>
                    </div>

                    <div id="tour-veh-list" className="max-h-80 overflow-y-auto space-y-2">
                        {dbVehicles.length === 0 ? (
                            <p className="text-center text-xs text-slate-400 py-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                                No vehicles registered yet.
                            </p>
                        ) : (
                            dbVehicles.map((v) => (
                                <div
                                    key={v.id}
                                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                                >
                                    <div className="min-w-0">
                                        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                            {v.name}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                            Every {v.lifespan_days || (v.lifespan_months ? v.lifespan_months * 30 : 180)} Days
                                            {v.purpose ? ` • ${v.purpose}` : ''}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => onEditVehicleClick(v)}
                                            disabled={isDemo}
                                            className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40 rounded-lg cursor-pointer"
                                            title="Edit Vehicle"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteVehicle(v.id)}
                                            disabled={isDemo}
                                            className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 disabled:opacity-40 rounded-lg cursor-pointer"
                                            title="Delete Vehicle"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
                <DialogFooter className="p-4 border-t border-slate-100 dark:border-slate-800">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}