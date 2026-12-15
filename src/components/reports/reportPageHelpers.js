// src/components/reports/reportPageHelpers.js
import React from 'react';
import currency from 'currency.js';
import { TrendingUp, TrendingDown } from 'lucide-react';
import InlineWaterLoader from '../ui/InlineWaterLoader';

export const formatCurrency = (amount) =>
    currency(amount, { symbol: '₱', precision: 2 }).format();

export function throttle(callback, delay = 200) {
    let lastCall = 0;
    let timerId = null;

    const throttled = (...args) => {
        const now = Date.now();
        const remaining = delay - (now - lastCall);

        if (remaining <= 0) {
            if (timerId) {
                clearTimeout(timerId);
                timerId = null;
            }
            lastCall = now;
            callback(...args);
        } else if (!timerId) {
            timerId = setTimeout(() => {
                lastCall = Date.now();
                timerId = null;
                callback(...args);
            }, remaining);
        }
    };

    throttled.cancel = () => {
        if (timerId) {
            clearTimeout(timerId);
            timerId = null;
        }
    };

    return throttled;
}

export const ExecutiveKpiCard = ({
                                     title,
                                     value,
                                     previousValue,
                                     comparisonRange,
                                     percentage = 0,
                                     isPositive = true,
                                     isLoading = false,
                                     isDemo = false,
                                     icon: Icon,
                                     accent = 'lime'
                                 }) => {
    const showLoader = Boolean(isLoading && !isDemo);

    const accentStyles = {
        lime: 'bg-lime-50 dark:bg-lime-950/50 text-[#659000] dark:text-lime-400 border-lime-200/70 dark:border-lime-800/50',
        cyan: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 border-cyan-200/70 dark:border-cyan-800/50',
        emerald:
            'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/50',
        blue: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/50'
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between gap-2 min-w-0">
            <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">
                    {title}
                </span>
                {Icon && (
                    <div
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                            accentStyles[accent] || accentStyles.lime
                        }`}
                    >
                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                )}
            </div>

            {showLoader ? (
                <InlineWaterLoader text="" variant="neon-ring" className="py-3 min-h-0" />
            ) : (
                <>
                    <div className="space-y-1 min-w-0">
                        <div className="text-lg sm:text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-white truncate">
                            {value}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono ${
                                    isPositive
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60'
                                        : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/60'
                                }`}
                            >
                                {isPositive ? (
                                    <TrendingUp className="w-2.5 h-2.5 shrink-0" />
                                ) : (
                                    <TrendingDown className="w-2.5 h-2.5 shrink-0" />
                                )}
                                <span>{Number(percentage || 0).toFixed(1)}%</span>
                            </span>

                            {comparisonRange && (
                                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate">
                                    {comparisonRange}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">Prev:</span>
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300 truncate">
                            {previousValue}
                        </span>
                    </div>
                </>
            )}
        </div>
    );
};