// src/components/pos/SavedScanImagesTab.jsx
import React from 'react';
import { Images, Eye, X } from 'lucide-react';
import { format } from 'date-fns';
import currency from 'currency.js';

export default function SavedScanImagesTab({
                                               savedLogs,
                                               isLoadingLogs,
                                               previewLog,
                                               setPreviewLog,
                                               tenantSoftPillStyle
                                           }) {
    return (
        <>
            <div className="p-5 max-h-[72vh] overflow-y-auto space-y-4">
                {isLoadingLogs ? (
                    <div className="py-12 text-center text-xs font-semibold text-slate-400">
                        Loading saved scan images...
                    </div>
                ) : savedLogs.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                        <Images className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                            No saved scan sheets yet
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                            Photos used in Scan Sales Sheet will automatically appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {savedLogs.map((log) => (
                            <div
                                key={log.id}
                                className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-800/50 shadow-2xs flex flex-col"
                            >
                                <div
                                    onClick={() => setPreviewLog(log)}
                                    className="relative h-40 bg-slate-100 dark:bg-slate-900 overflow-hidden group cursor-pointer"
                                >
                                    <img
                                        src={log.image_url}
                                        alt={`Delivery log ${log.delivery_date}`}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                        <span className="opacity-0 group-hover:opacity-100 bg-white/95 text-slate-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 transition-opacity">
                                            <Eye className="w-3.5 h-3.5" /> View Full Sheet
                                        </span>
                                    </div>
                                    <span className="absolute top-2.5 left-2.5 bg-slate-900/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                                        {log.delivery_date
                                            ? format(new Date(`${log.delivery_date}T00:00:00+08:00`), 'MMM d, yyyy')
                                            : '—'}
                                    </span>
                                </div>

                                <div className="p-3 flex items-center justify-between text-xs">
                                    <div>
                                        <div className="font-bold text-slate-800 dark:text-slate-100">
                                            {log.items_count} orders • {currency(log.total_amount, { symbol: '₱' }).format()}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                            By {log.scanned_by_name || 'Staff'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewLog(log)}
                                        style={tenantSoftPillStyle}
                                        className="px-2.5 py-1.5 rounded-lg border font-bold text-[11px] hover:brightness-95 cursor-pointer"
                                    >
                                        Inspect
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {previewLog && (
                <div
                    className="fixed inset-0 bg-black/80 z-[140] flex items-center justify-center p-4"
                    onClick={() => setPreviewLog(null)}
                >
                    <div
                        className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-slate-700 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <div>
                                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                    Delivery Log — {previewLog.delivery_date}
                                </h4>
                                <p className="text-xs text-slate-500">
                                    {previewLog.items_count} items ({currency(previewLog.total_amount, { symbol: '₱' }).format()}) • Scanned by {previewLog.scanned_by_name || 'Staff'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewLog(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto space-y-4">
                            <img
                                src={previewLog.image_url}
                                alt="Full scanned sheet"
                                className="w-full max-h-[55vh] object-contain rounded-xl bg-slate-950"
                            />
                            {Array.isArray(previewLog.items_snapshot) && previewLog.items_snapshot.length > 0 && (
                                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                                    <table className="w-full text-xs">
                                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                                        <tr>
                                            <th className="px-3 py-2 text-left">Customer</th>
                                            <th className="px-3 py-2 text-left">Product</th>
                                            <th className="px-3 py-2 text-center">Qty</th>
                                            <th className="px-3 py-2 text-center">Payment</th>
                                            <th className="px-3 py-2 text-right">Total</th>
                                        </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {previewLog.items_snapshot.map((row, i) => (
                                            <tr key={i}>
                                                <td className="px-3 py-1.5 font-bold">{row.customer_name}</td>
                                                <td className="px-3 py-1.5">{row.product_name}</td>
                                                <td className="px-3 py-1.5 text-center">{row.quantity}</td>
                                                <td className="px-3 py-1.5 text-center">{row.payment_method}</td>
                                                <td className="px-3 py-1.5 text-right font-mono font-bold">
                                                    {currency(row.total_amount, { symbol: '₱' }).format()}
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}