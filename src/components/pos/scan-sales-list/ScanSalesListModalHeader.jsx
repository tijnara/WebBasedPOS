// src/components/pos/scan-sales-list/ScanSalesListModalHeader.jsx
import React from 'react';
import Link from 'next/link';
import { Calendar, Camera, ExternalLink, Images } from 'lucide-react';
import DailyScanQuotaBadge from '../../scanned-logs/DailyScanQuotaBadge';

export default function ScanSalesListModalHeader({
    modalLogo,
    modalTab,
    deliveryDate,
    onDeliveryDateChange,
    onClose,
    isSaving,
    savedLogsCount,
    onTabChange,
}) {
    return (
        <>
            <div
                style={{
                    background:
                        'linear-gradient(135deg, var(--store-accent, #059669) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.88) 100%)',
                }}
                className="text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0"
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-1.5 shadow-sm overflow-hidden shrink-0">
                        <img
                            src={modalLogo}
                            alt="Store Logo"
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/logo-square.png';
                            }}
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <div>
                        <h2 className="text-base font-bold leading-tight tracking-tight">Scan Sales Sheet / Log</h2>
                        <p className="text-[11px] text-white/85 font-medium">
                            AI extracts orders &amp; saves sheet photos automatically
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-auto ml-auto">
                    {modalTab === 'scan' && (
                        <div
                            id="tour-scan-delivery-date"
                            className="flex items-center gap-2 bg-black/20 hover:bg-black/25 border border-white/25 rounded-xl px-2.5 py-1 text-xs shadow-inner transition-colors"
                        >
                            <Calendar className="w-3.5 h-3.5 text-white/85 shrink-0" />
                            <div className="flex flex-col">
                                <label className="text-[9px] uppercase tracking-wider font-bold text-white/80 leading-none">
                                    Delivery Date
                                </label>
                                <input
                                    type="date"
                                    value={deliveryDate}
                                    onChange={(e) => onDeliveryDateChange(e.target.value)}
                                    className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer [color-scheme:dark] py-0.5"
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        className="text-white/85 hover:text-white text-lg font-bold p-1 leading-none transition-colors cursor-pointer"
                        title="Close modal"
                    >
                        ✕
                    </button>
                </div>
            </div>

            <div
                id="tour-scan-sub-tabs"
                className="px-5 pt-3 pb-2.5 bg-slate-50 dark:bg-slate-850 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5"
            >
                <div className="flex bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                        type="button"
                        onClick={() => onTabChange('scan')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            modalTab === 'scan'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Camera
                            className="w-3.5 h-3.5"
                            style={{ color: 'var(--store-accent, #059669)' }}
                        />
                        <span>Scan New Sheet</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onTabChange('history')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            modalTab === 'history'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Images
                            className="w-3.5 h-3.5"
                            style={{ color: 'var(--store-accent, #059669)' }}
                        />
                        <span>Saved Scan Images ({savedLogsCount})</span>
                    </button>
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                    <DailyScanQuotaBadge variant="compact" />

                    <Link
                        href="/scanned-logs"
                        onClick={onClose}
                        style={{ color: 'var(--store-accent-text, var(--store-accent, #059669))' }}
                        className="text-xs font-bold dark:text-lime-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                        <span className="hidden sm:inline">Open Full Archive</span>
                        <span className="sm:hidden">Archive</span>
                        <ExternalLink className="w-3 h-3" />
                    </Link>
                </div>
            </div>
        </>
    );
}