// src/components/scanned-logs/ScannedLogModals.jsx
import React, { useEffect } from 'react';
import {
    FileText,
    ZoomIn,
    ZoomOut,
    ChevronLeft,
    ChevronRight,
    X
} from 'lucide-react';
import ScannedLogComparisonView from './ScannedLogComparisonView';
import { formatPeso } from './scannedLogsGrouping';

export default function ScannedLogModals({
                                             selectedLog,
                                             onCloseDetail,
                                             lightboxOpen,
                                             onOpenLightbox,
                                             onCloseLightbox,
                                             zoomLevel,
                                             setZoomLevel,
                                             extractedItems,
                                             formattedSheetDate,
                                             orderedLogs,
                                             selectedLogIndex,
                                             prevLog,
                                             nextLog,
                                             onSelectAdjacentLog
                                         }) {
    const sheetSummarySubtitle = selectedLog
        ? `${formatPeso(selectedLog.total_amount)} • ${selectedLog.scanned_by_name || 'Staff'}`
        : '';

    useEffect(() => {
        if (!selectedLog) return;

        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft' && prevLog) {
                e.preventDefault();
                onSelectAdjacentLog(prevLog);
            } else if (e.key === 'ArrowRight' && nextLog) {
                e.preventDefault();
                onSelectAdjacentLog(nextLog);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedLog, prevLog, nextLog, onSelectAdjacentLog]);

    if (!selectedLog) return null;

    if (!lightboxOpen) {
        return (
            <div
                className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[130] flex items-center justify-center p-2 sm:p-5"
                onClick={onCloseDetail}
            >
                <div
                    className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-6xl w-full h-[90dvh] sm:h-[85vh] max-h-[820px] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0 pr-2">
                            <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate flex items-center gap-1.5">
                                <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[#8DB600] shrink-0" />
                                <span className="truncate">Scanned Sheet — {formattedSheetDate}</span>
                            </h3>
                            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                Recorded {selectedLog.items_count || extractedItems.length} transactions totaling{' '}
                                {formatPeso(selectedLog.total_amount)} • Uploaded by{' '}
                                {selectedLog.scanned_by_name || 'Staff'}
                            </p>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                            {orderedLogs.length > 1 && (
                                <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => onSelectAdjacentLog(prevLog)}
                                        disabled={!prevLog}
                                        aria-label="Previous scanned sheet"
                                        title="Previous scanned sheet"
                                        className="px-2 py-1 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                        <span>Prev</span>
                                    </button>
                                    <span className="px-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 select-none">
                                        {selectedLogIndex + 1}/{orderedLogs.length}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onSelectAdjacentLog(nextLog)}
                                        disabled={!nextLog}
                                        aria-label="Next scanned sheet"
                                        title="Next scanned sheet"
                                        className="px-2 py-1 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                    >
                                        <span>Next</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={onCloseDetail}
                                className="p-1.5 sm:p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer transition-colors shrink-0"
                                aria-label="Close modal"
                            >
                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden p-2.5 sm:p-4 bg-slate-50/60 dark:bg-slate-900">
                        <ScannedLogComparisonView
                            imageUrl={selectedLog.image_url}
                            title={`Scanned sheet ${selectedLog.delivery_date}`}
                            subtitle={sheetSummarySubtitle}
                            extractedOrders={extractedItems}
                            isFullScreen={false}
                            onToggleFullScreen={onOpenLightbox}
                        />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className="fixed inset-0 bg-slate-950 z-[150] flex flex-col h-[100dvh] w-screen overflow-hidden"
            onClick={onCloseLightbox}
        >
            <div
                className="px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2 border-b border-white/10 shrink-0 bg-slate-950/90 backdrop-blur-md z-20"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-xs sm:text-base font-black text-white tracking-tight truncate flex items-center gap-1.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#8DB600] shrink-0" />
                    <span className="truncate">Scanned Sheet — {formattedSheetDate}</span>
                </h3>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {orderedLogs.length > 1 && (
                        <div className="bg-slate-900 rounded-full p-0.5 border border-slate-700 flex items-center gap-0.5">
                            <button
                                type="button"
                                onClick={() => onSelectAdjacentLog(prevLog)}
                                disabled={!prevLog}
                                aria-label="Previous scanned sheet"
                                title="Previous scanned sheet"
                                className="px-2 py-1 text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                            >
                                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                <span className="hidden sm:inline">Prev</span>
                            </button>
                            <span className="text-slate-300 text-[10px] sm:text-xs font-mono font-bold px-1.5 select-none">
                                {selectedLogIndex + 1}/{orderedLogs.length}
                            </span>
                            <button
                                type="button"
                                onClick={() => onSelectAdjacentLog(nextLog)}
                                disabled={!nextLog}
                                aria-label="Next scanned sheet"
                                title="Next scanned sheet"
                                className="px-2 py-1 text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                            >
                                <span className="hidden sm:inline">Next</span>
                                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                        </div>
                    )}

                    <div className="bg-slate-900 rounded-full p-0.5 border border-slate-700 flex items-center gap-0.5">
                        <button
                            type="button"
                            onClick={() => setZoomLevel((prev) => Math.max(1, prev - 0.5))}
                            className="p-1.5 text-white hover:bg-slate-800 rounded-full cursor-pointer"
                            title="Zoom Out"
                        >
                            <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                        <span className="text-white text-[10px] sm:text-xs font-mono font-bold w-9 text-center select-none">
                            {Math.round(zoomLevel * 100)}%
                        </span>
                        <button
                            type="button"
                            onClick={() => setZoomLevel((prev) => Math.min(3, prev + 0.5))}
                            className="p-1.5 text-white hover:bg-slate-800 rounded-full cursor-pointer"
                            title="Zoom In"
                        >
                            <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={onCloseLightbox}
                        className="bg-white/10 hover:bg-white/20 text-white p-1.5 sm:p-2 rounded-full border border-white/15 transition-colors cursor-pointer"
                        aria-label="Close full screen"
                    >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                </div>
            </div>

            <div
                className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden bg-slate-950"
                onClick={(e) => e.stopPropagation()}
            >
                <ScannedLogComparisonView
                    imageUrl={selectedLog.image_url}
                    title={`Scanned sheet ${selectedLog.delivery_date}`}
                    subtitle={sheetSummarySubtitle}
                    extractedOrders={extractedItems}
                    isFullScreen={true}
                    zoomLevel={zoomLevel}
                    onToggleZoom={() => setZoomLevel((prev) => (prev > 1 ? 1 : 2))}
                    onToggleFullScreen={onCloseLightbox}
                />
            </div>
        </div>
    );
}