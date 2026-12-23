// src/components/pos/scan-sales-list/ScanImagePreviewBanner.jsx
import React from 'react';
import { RotateCw, Loader2 } from 'lucide-react';

export default function ScanImagePreviewBanner({
    imagePreview,
    isAnalyzing,
    parsedItemsCount,
    cooldownSec,
    isDailyExhausted,
    isDemo,
    isSaving,
    onRetry,
    onRetake,
    tenantSoftPillStyle,
}) {
    if (!imagePreview) return null;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                <div className="flex items-center gap-3 min-w-0">
                    <img
                        src={imagePreview}
                        alt="Log preview"
                        className="w-12 h-12 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {isAnalyzing
                                ? 'Analyzing photo...'
                                : parsedItemsCount > 0
                                    ? `Extracted ${parsedItemsCount} transactions`
                                    : 'Photo ready to scan'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {isAnalyzing
                                ? 'Reading handwriting & linking customer accounts'
                                : parsedItemsCount > 0
                                    ? 'Photo will be saved to Scanned Logs upon confirmation'
                                    : cooldownSec > 0
                                        ? `Cooldown active — you can retry this photo in ${cooldownSec}s`
                                        : 'Tap Retry Scan to re-analyze without taking a new photo'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 ml-auto shrink-0">
                    {!isAnalyzing && parsedItemsCount === 0 && !isDailyExhausted && !isDemo && (
                        <button
                            type="button"
                            disabled={cooldownSec > 0 || isSaving}
                            onClick={onRetry}
                            style={cooldownSec <= 0 ? tenantSoftPillStyle : undefined}
                            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                        >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>
                                {cooldownSec > 0 ? `Retry in ${cooldownSec}s` : 'Retry Scan'}
                            </span>
                        </button>
                    )}

                    <button
                        type="button"
                        disabled={isAnalyzing || isSaving}
                        onClick={onRetake}
                        className="text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 font-bold px-2 py-1 transition-colors cursor-pointer"
                    >
                        Retake
                    </button>
                </div>
            </div>

            {isAnalyzing && (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                    <Loader2
                        className="w-8 h-8 animate-spin"
                        style={{ color: 'var(--store-accent, #059669)' }}
                    />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">AI is parsing the delivery log...</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">Transcribing names, matching products &amp; checking registered customers</p>
                </div>
            )}
        </div>
    );
}
