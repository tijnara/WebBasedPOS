// src/components/pages/ScannedLogsPage.jsx
import React from 'react';
import Link from 'next/link';
import { Images, ArrowLeft } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import { useScannedLogsArchive } from '../../hooks/useScannedLogsArchive';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import ScannedLogsProductTour from '../scanned-logs/ScannedLogsProductTour';
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';
import ScannedLogsFilterBar from '../scanned-logs/ScannedLogsFilterBar';
import ScannedLogsGallery from '../scanned-logs/ScannedLogsGallery';
import ScannedLogViewerModals from '../scanned-logs/ScannedLogViewerModals';
import { DEMO_STORE_ID, formatPeso } from '../scanned-logs/scannedLogsHelpers';

export default function ScannedLogsPage() {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const canDeleteLogs = Boolean(user && !isDemo && isSameStoreAdmin(user));

    const {
        logs,
        isLoading,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        searchInput,
        hasActiveFilters,
        handleSearchChange,
        handleClearSearch,
        handleClearAllFilters,
        totalArchivedSales,
        monthlyGroups,
        paginatedMonths,
        totalMonthPages,
        safeMonthPage,
        goToMonthPage,
        collapsedWeeks,
        toggleWeekCollapse,
        toggleMonthCollapse,
        selectedLog,
        setSelectedLog,
        lightboxOpen,
        setLightboxOpen,
        zoomLevel,
        setZoomLevel,
        extractedItems,
        handleDelete,
        galleryTopRef,
    } = useScannedLogsArchive({ isDemo, canDeleteLogs, addToast });

    return (
        <div className="scanned-logs-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-6 space-y-2.5 sm:space-y-6 transition-colors pb-28 md:pb-8">
            <style>{`
                @media (max-width: 639px) {
                    .app:has(.scanned-logs-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.scanned-logs-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-0.5 sm:px-0">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Link
                            href="/pos"
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#5f7d00] dark:hover:text-lime-400 transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" /> Back to POS
                        </Link>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                        Scanned Delivery Sheets
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Archive of all handwritten sheets scanned in POS grouped weekly (Monday to Sunday). Past months close automatically; current month opens automatically.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    <DailyScanQuotaBadge variant="card" />

                    <div
                        id="tour-scanned-summary"
                        className="flex items-center gap-2.5 bg-white dark:bg-slate-900 p-3 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs"
                    >
                        <Images
                            className="w-5 h-5 shrink-0"
                            style={{ color: 'var(--store-accent, #8DB600)' }}
                        />
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Archived Sheets ({monthlyGroups.length} {monthlyGroups.length === 1 ? 'month' : 'months'})
                            </span>
                            <span className="text-sm font-black text-slate-900 dark:text-white">
                                {logs.length} {logs.length === 1 ? 'sheet' : 'sheets'}{' '}
                                <span
                                    style={{ color: 'var(--store-accent-text, #5f7d00)' }}
                                    className="font-mono dark:text-lime-400 font-bold ml-1"
                                >
                                    ({formatPeso(totalArchivedSales)})
                                </span>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <ScannedLogsFilterBar
                searchInput={searchInput}
                onSearchChange={handleSearchChange}
                onClearSearch={handleClearSearch}
                startDate={startDate}
                onStartDateChange={setStartDate}
                endDate={endDate}
                onEndDateChange={setEndDate}
                hasActiveFilters={hasActiveFilters}
                onClearAllFilters={handleClearAllFilters}
            />

            <div ref={galleryTopRef} />

            {isLoading ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <InlineWaterLoader text="Loading scanned delivery sheets..." variant="neon-ring" />
                </div>
            ) : logs.length === 0 ? (
                <div className="text-center py-12 sm:py-16 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <Images className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">No Scanned Sheets Found</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto px-4">
                        Whenever you scan and save a delivery log in the POS page, its photo and extracted rows will be archived here.
                    </p>
                </div>
            ) : (
                <ScannedLogsGallery
                    monthlyGroups={monthlyGroups}
                    paginatedMonths={paginatedMonths}
                    totalMonthPages={totalMonthPages}
                    safeMonthPage={safeMonthPage}
                    goToMonthPage={goToMonthPage}
                    collapsedWeeks={collapsedWeeks}
                    onToggleWeekCollapse={toggleWeekCollapse}
                    onToggleMonthCollapse={toggleMonthCollapse}
                    onSelectLog={(log) => {
                        setSelectedLog(log);
                        setZoomLevel(1);
                    }}
                    canDeleteLogs={canDeleteLogs}
                    onDeleteLog={handleDelete}
                />
            )}

            <ScannedLogViewerModals
                selectedLog={selectedLog}
                onCloseSelected={() => {
                    setSelectedLog(null);
                    setLightboxOpen(false);
                    setZoomLevel(1);
                }}
                lightboxOpen={lightboxOpen}
                onOpenLightbox={() => {
                    setZoomLevel(1);
                    setLightboxOpen(true);
                }}
                onCloseLightbox={() => {
                    setLightboxOpen(false);
                    setZoomLevel(1);
                }}
                zoomLevel={zoomLevel}
                onZoomIn={() => setZoomLevel((prev) => Math.min(3, prev + 0.5))}
                onZoomOut={() => setZoomLevel((prev) => Math.max(1, prev - 0.5))}
                onToggleZoom={() => setZoomLevel((prev) => (prev > 1 ? 1 : 2))}
                extractedItems={extractedItems}
            />

            <ScannedLogsProductTour
                isLogsLoading={isLoading}
                hasLogs={logs.length > 0}
                isAdmin={canDeleteLogs}
            />
        </div>
    );
}