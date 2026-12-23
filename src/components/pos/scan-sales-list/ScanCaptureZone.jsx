// src/components/pos/scan-sales-list/ScanCaptureZone.jsx
import React from 'react';
import { Camera, FileImage } from 'lucide-react';

export default function ScanCaptureZone({
    isScanBlocked,
    isDemo,
    cooldownSec,
    isDailyExhausted,
    cameraInputRef,
    uploadInputRef,
    onFileChange,
    modalLogo,
    tenantPrimaryBtnStyle,
}) {
    return (
        <div
            id="tour-scan-capture-zone"
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-colors ${
                isScanBlocked
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-800/30 opacity-80'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50'
            }`}
        >
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                disabled={isScanBlocked}
                onChange={onFileChange}
            />
            <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isScanBlocked}
                onChange={onFileChange}
            />

            <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm border border-slate-100 dark:border-slate-700 p-2 overflow-hidden">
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
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
                Scan or Upload Delivery Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
                Point your camera at a notebook list or upload a photo to auto-record orders, sync inventory, and archive the sheet image.
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                    type="button"
                    disabled={isScanBlocked}
                    onClick={() => cameraInputRef.current?.click()}
                    style={!isScanBlocked ? tenantPrimaryBtnStyle : undefined}
                    className="px-4 py-2.5 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm hover:brightness-95 transition-all active:scale-95 cursor-pointer"
                >
                    <Camera className="w-4 h-4" />
                    <span>
                        {isDemo
                            ? 'Read-Only in Demo'
                            : cooldownSec > 0
                                ? `Wait ${cooldownSec}s...`
                                : isDailyExhausted
                                    ? 'Daily Limit Reached'
                                    : 'Take Photo'}
                    </span>
                </button>
                <button
                    type="button"
                    disabled={isScanBlocked}
                    onClick={() => uploadInputRef.current?.click()}
                    className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                    <FileImage
                        className="w-4 h-4"
                        style={{ color: 'var(--store-accent, #059669)' }}
                    />
                    <span>
                        {cooldownSec > 0 ? `Locked (${cooldownSec}s)` : 'Upload Image'}
                    </span>
                </button>
            </div>
        </div>
    );
}
