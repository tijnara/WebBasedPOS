// src/components/tracking/MaintenanceTrackingPage.jsx
import React from 'react';
import { Sliders, Droplets, Truck, AlertTriangle, FlaskConical } from 'lucide-react';
import { Button } from '../ui';
import { useMaintenanceTracking } from '../../hooks/useMaintenanceTracking';
import PendingPurchases from './PendingPurchases';
import FilterList from './FilterList';
import VehicleList from './VehicleList';
import WaterTestScheduleCard from './WaterTestScheduleCard';
import MaintenanceTrackingTour from './MaintenanceTrackingTour';
import WaterTestScheduleModal from './WaterTestScheduleModal';
import FilterLimitsModal from './FilterLimitsModal';
import MaintenanceRecordModal from './MaintenanceRecordModal';
import MaintenanceHistoryModal from './MaintenanceHistoryModal';
import ManageVehiclesModal from './ManageVehiclesModal';

export default function MaintenanceTrackingPage() {
    const m = useMaintenanceTracking();

    return (
        <div className="maintenance-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-4 transition-colors">
            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.maintenance-page) .main,
                    .app:has(.maintenance-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.maintenance-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.maintenance-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-3 border-b border-slate-200 dark:border-slate-800 pb-2.5 sm:pb-3 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                        Filter &amp; Maintenance Tracking
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                        Monitor water filtration lifespans, laboratory water test schedules, and delivery vehicle servicing.
                    </p>
                </div>
                {m.isAdmin && (
                    <div
                        id="tour-maint-admin-actions"
                        className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0"
                    >
                        <Button
                            type="button"
                            variant="outline"
                            onClick={m.handleOpenWaterTestModal}
                            className="w-full sm:w-auto h-9 px-3 sm:px-3.5 text-xs font-bold border-cyan-200 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 rounded-xl shadow-2xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        >
                            <FlaskConical className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                            <span className="truncate">Water Test Schedule</span>
                        </Button>

                        <Button
                            type="button"
                            variant="primary"
                            onClick={() => m.setManageVehiclesModal(true)}
                            className="w-full sm:w-auto h-9 px-3 sm:px-3.5 text-xs font-bold text-white rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        >
                            <Sliders className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Manage Vehicles</span>
                        </Button>
                    </div>
                )}
            </div>

            <div
                id="tour-maint-tabs"
                className="flex items-center gap-1.5 sm:gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl sm:rounded-2xl w-full sm:w-max border border-slate-200/80 dark:border-slate-700/60 select-none"
            >
                <button
                    type="button"
                    onClick={() => m.setActiveTab('filters')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                        m.activeTab === 'filters'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                    <Droplets className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="truncate">Water Filters</span>
                    <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded-full font-bold">
                        {m.processedFilters.length}
                    </span>
                    {m.overdueFilters.length > 0 && (
                        <span className="flex items-center gap-0.5 text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.2 rounded-full animate-pulse">
                            <AlertTriangle className="w-2.5 h-2.5" /> {m.overdueFilters.length}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => m.setActiveTab('fleet')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all duration-150 cursor-pointer ${
                        m.activeTab === 'fleet'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                    <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Fleet &amp; Logistics</span>
                    <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded-full font-bold">
                        {m.processedVehicles.length}
                    </span>
                    {m.overdueVehicles.length > 0 && (
                        <span className="flex items-center gap-0.5 text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.2 rounded-full animate-pulse">
                            <AlertTriangle className="w-2.5 h-2.5" /> {m.overdueVehicles.length}
                        </span>
                    )}
                </button>
            </div>

            {m.isLoading ? (
                <div className="text-center py-12 sm:py-16 text-slate-400 text-xs font-semibold bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800">
                    Loading maintenance records...
                </div>
            ) : (
                <div className="space-y-2.5 sm:space-y-4">
                    {m.activeTab === 'filters' && (
                        <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-5 items-start">
                            <div
                                id="tour-maint-filter-sidebar"
                                className="w-full lg:w-80 shrink-0 order-first lg:order-last space-y-2.5 sm:space-y-4"
                            >
                                <PendingPurchases
                                    overdueFilters={m.overdueFilters}
                                    totalOverdueCost={m.totalOverdueCost}
                                    handlePurchaseAndRecord={m.handlePurchaseAndRecord}
                                    isPurchasing={m.isPurchasing}
                                    isDemo={m.isDemo}
                                />

                                <WaterTestScheduleCard
                                    schedule={m.waterTestSchedule}
                                    isAdmin={m.isAdmin}
                                    isSaving={m.isSavingWaterTest}
                                    onOpenScheduleModal={m.handleOpenWaterTestModal}
                                    onRecordTestComplete={m.handleRecordWaterTestComplete}
                                    onViewHistory={() =>
                                        m.setHistoryModal({
                                            isOpen: true,
                                            itemId: 'water_test',
                                            itemName: m.waterTestSchedule?.test_type || 'Water Quality Test',
                                        })
                                    }
                                />
                            </div>

                            <div id="tour-maint-filter-list" className="flex-1 w-full order-last lg:order-first">
                                <FilterList
                                    processedFilters={m.processedFilters}
                                    handleReplace={(id) =>
                                        m.handleOpenRecordModal(
                                            id,
                                            m.filterConfigs.find((f) => f.id === id)?.name,
                                            'filter'
                                        )
                                    }
                                    handleViewHistory={(id) =>
                                        m.setHistoryModal({
                                            isOpen: true,
                                            itemId: id,
                                            itemName: m.filterConfigs.find((f) => f.id === id)?.name,
                                        })
                                    }
                                    handleEditFilter={m.handleOpenEditFilter}
                                    isAdmin={m.isAdmin}
                                    isPurchasing={m.isPurchasing}
                                />
                            </div>
                        </div>
                    )}

                    {m.activeTab === 'fleet' && (
                        <div id="tour-maint-vehicle-list" className="w-full">
                            <VehicleList
                                processedVehicles={m.processedVehicles}
                                handleReplace={(id) =>
                                    m.handleOpenRecordModal(
                                        id,
                                        m.dbVehicles.find((v) => v.id === id)?.name,
                                        'vehicle'
                                    )
                                }
                                handleViewHistory={(id) =>
                                    m.setHistoryModal({
                                        isOpen: true,
                                        itemId: id,
                                        itemName: m.dbVehicles.find((v) => v.id === id)?.name,
                                    })
                                }
                                handleEditVehicle={m.handleEditVehicleClick}
                                isAdmin={m.isAdmin}
                                isPurchasing={m.isPurchasing}
                            />
                        </div>
                    )}
                </div>
            )}

            <WaterTestScheduleModal
                modalState={m.waterTestModal}
                onClose={() => m.setWaterTestModal((prev) => ({ ...prev, isOpen: false }))}
                dropdownTestTypes={m.dropdownTestTypes}
                waterTestTypes={m.waterTestTypes}
                selectedTypeObj={m.selectedTypeObj}
                onSelectTestType={m.handleSelectTestType}
                onDeleteTestType={m.handleDeleteTestType}
                isAddingTestType={m.isAddingTestType}
                onToggleAddTestType={() => m.setIsAddingTestType((prev) => !prev)}
                newTestTypeName={m.newTestTypeName}
                onNewTestTypeNameChange={m.setNewTestTypeName}
                newTestTypeInterval={m.newTestTypeInterval}
                onNewTestTypeIntervalChange={m.setNewTestTypeInterval}
                onAddNewTestType={m.handleAddNewTestType}
                isSavingTestType={m.isSavingTestType}
                onChangeField={(field, value) => m.setWaterTestModal((prev) => ({ ...prev, [field]: value }))}
                onSaveSchedule={m.handleSaveWaterTestSchedule}
                isSavingWaterTest={m.isSavingWaterTest}
                isDemo={m.isDemo}
            />

            <FilterLimitsModal
                modalState={m.editFilterModal}
                onClose={() => m.setEditFilterModal((prev) => ({ ...prev, isOpen: false }))}
                onChangeField={(field, value) => m.setEditFilterModal((prev) => ({ ...prev, [field]: value }))}
                onSave={m.handleSaveFilterLimits}
            />

            <MaintenanceRecordModal
                modalState={m.recordModal}
                onClose={() => m.setRecordModal((prev) => ({ ...prev, isOpen: false }))}
                onChangeDate={(val) => m.setRecordModal((prev) => ({ ...prev, customDate: val }))}
                onConfirm={m.handleConfirmRecord}
            />

            <MaintenanceHistoryModal
                modalState={m.historyModal}
                onClose={() => m.setHistoryModal((prev) => ({ ...prev, isOpen: false }))}
                records={m.modalHistoryRecords}
                usersMap={m.usersMap}
                isAdmin={m.isAdmin}
                isDemo={m.isDemo}
                deletingHistoryId={m.deletingHistoryId}
                onDeleteRecord={m.handleDeleteHistoryRecord}
            />

            <ManageVehiclesModal
                isOpen={m.manageVehiclesModal}
                onClose={m.setManageVehiclesModal}
                vehicleForm={m.vehicleForm}
                onChangeVehicleForm={(patch) => m.setVehicleForm((prev) => ({ ...prev, ...patch }))}
                onSaveVehicle={m.handleSaveVehicle}
                onCancelEditVehicle={m.resetVehicleForm}
                dbVehicles={m.dbVehicles}
                onEditVehicleClick={m.handleEditVehicleClick}
                onDeleteVehicle={m.handleDeleteVehicle}
            />

            <MaintenanceTrackingTour
                isDataLoading={m.isLoading}
                activeTab={m.activeTab}
                isWaterTestModalOpen={m.waterTestModal.isOpen}
                isManageVehiclesModalOpen={m.manageVehiclesModal}
            />
        </div>
    );
}