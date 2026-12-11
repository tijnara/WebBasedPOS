// src/components/scanned-logs/DailyScanRefreshNotice.jsx
import React from 'react';
import { Sparkles, X } from 'lucide-react';

export default function DailyScanRefreshNotice({
                                                   isOpen,
                                                   onDismiss,
                                                   manilaDateKey,
                                                   dailyLimit = 500,
                                                   remainingScans = null,
                                                   compact = false,
                                               }) {
    if (!isOpen) return null;

    const countText =
        typeof remainingScans === 'number'
            ? `${remainingScans}/${dailyLimit} scans left`
            : `${dailyLimit} daily scans available`;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border border-lime-200 dark:border-lime-800/70 bg-lime-50/90 dark:bg-lime-950/50 text-slate-900 dark:text-slate-100 flex items-center justify-between gap-2.5 shadow-2xs ${
                compact ? 'px-3 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'
            }`}
        >
            <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-[#5f7d00] dark:text-lime-400 shrink-0" />
                <p className="font-semibold truncate">
                    <span className="font-black text-[#5f7d00] dark:text-lime-400">
                        Scan limit refreshed!
                    </span>{' '}
                    <span>
                        {countText} for {manilaDateKey}.
                    </span>
                </p>
            </div>

            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss scan limit refresh notice"
                className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>
    );
}