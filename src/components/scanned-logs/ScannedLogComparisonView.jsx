// src/components/scanned-logs/ScannedLogComparisonView.jsx
import React from 'react';
import {
    Receipt,
    User,
    Package,
    Maximize2,
    Minimize2
} from 'lucide-react';
import { formatPeso } from './scannedLogsGrouping';

export default function ScannedLogComparisonView({
                                                     imageUrl,
                                                     title,
                                                     subtitle,
                                                     extractedOrders = [],
                                                     isFullScreen = false,
                                                     onToggleFullScreen,
                                                     zoomLevel = 1,
                                                     onToggleZoom
                                                 }) {
    const items = Array.isArray(extractedOrders) ? extractedOrders : [];

    return (
        <div
            className={`flex flex-col lg:grid lg:grid-cols-12 gap-3 sm:gap-4 w-full ${
                isFullScreen ? 'lg:h-full p-2.5 sm:p-4' : 'lg:h-full'
            }`}
        >
            <div
                className={`${
                    isFullScreen ? 'lg:col-span-7' : 'lg:col-span-6'
                } relative w-full rounded-2xl bg-slate-950 border border-slate-200/80 dark:border-slate-800 overflow-hidden shrink-0 ${
                    isFullScreen
                        ? 'h-[42dvh] sm:h-[46dvh] lg:h-full'
                        : 'h-[220px] sm:h-[270px] lg:h-full'
                }`}
            >
                <div
                    className={`w-full h-full flex items-center justify-center p-2 ${
                        zoomLevel > 1 ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
                    }`}
                    onClick={() => {
                        if (typeof onToggleZoom === 'function') {
                            onToggleZoom();
                        } else if (!isFullScreen && typeof onToggleFullScreen === 'function') {
                            onToggleFullScreen();
                        }
                    }}
                >
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={title || 'Scanned handwritten sheet'}
                            style={
                                zoomLevel > 1
                                    ? { transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }
                                    : undefined
                            }
                            className="max-w-full max-h-full w-auto h-auto object-contain select-none transition-transform duration-150"
                        />
                    ) : (
                        <span className="text-xs text-slate-400">No scanned image available</span>
                    )}
                </div>

                {typeof onToggleFullScreen === 'function' && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFullScreen();
                        }}
                        className="absolute bottom-2.5 right-2.5 z-10 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-white text-slate-900 dark:text-slate-100 text-[11px] font-bold shadow-md border border-slate-200/80 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                    >
                        {isFullScreen ? (
                            <>
                                <Minimize2 className="w-3.5 h-3.5 text-[#659000]" />
                                <span>Exit Full Screen</span>
                            </>
                        ) : (
                            <>
                                <Maximize2 className="w-3.5 h-3.5 text-[#659000]" />
                                <span>Full Screen</span>
                            </>
                        )}
                    </button>
                )}
            </div>

            <div
                className={`${
                    isFullScreen ? 'lg:col-span-5' : 'lg:col-span-6'
                } flex flex-col rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden lg:h-full lg:min-h-0`}
            >
                <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 shrink-0">
                        <Receipt className="w-3.5 h-3.5 text-[#8DB600]" />
                        <span>Extracted Orders ({items.length})</span>
                    </div>
                    {subtitle && (
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate text-right">
                            {subtitle}
                        </span>
                    )}
                </div>

                <div className="p-2.5 sm:p-3 space-y-2 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
                    {items.length === 0 ? (
                        <div className="text-center py-8 text-xs text-slate-400">
                            No extracted line items found for this scan.
                        </div>
                    ) : (
                        items.map((row, idx) => {
                            const customerName =
                                row.customer_name || row.customer || row.name || `Customer #${idx + 1}`;
                            const productName =
                                row.product_name || row.item_name || row.product || 'Purified Refill';
                            const qty = Number(row.quantity ?? row.qty ?? 1);
                            const amount = Number(row.total_amount ?? row.total ?? row.amount ?? 0);
                            const isUtang = row.payment_method === 'Credit';

                            return (
                                <div
                                    key={row.id || idx}
                                    className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2.5 shadow-2xs"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                                #{idx + 1}
                                            </span>
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                                                <User className="w-3 h-3 text-slate-400 shrink-0" />
                                                <span className="truncate">{customerName}</span>
                                            </span>
                                            {isUtang && (
                                                <span className="ml-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                                                    Utang
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                                            <Package className="w-3 h-3 shrink-0 text-[#659000] dark:text-lime-400" />
                                            <span className="truncate">
                                                {qty}× {productName}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="text-xs sm:text-sm font-black font-mono text-[#659000] dark:text-lime-400 shrink-0">
                                        {formatPeso(amount)}
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}