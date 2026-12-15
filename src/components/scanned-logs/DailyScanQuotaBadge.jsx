// src/components/scanned-logs/DailyScanQuotaBadge.jsx
import React from 'react';
import { ScanLine, AlertTriangle, Ban, Clock } from 'lucide-react';
import { useScanQuota } from '../../hooks/useScanQuota';
import { useStore } from '../../store/useStore';
import { useDailyScanRefreshPrompt } from '../../hooks/useDailyScanRefreshPrompt';
import DailyScanRefreshNotice from './DailyScanRefreshNotice';
import InlineWaterLoader from '../ui/InlineWaterLoader';

export default function DailyScanQuotaBadge({
                                                variant = 'card',
                                                className = '',
                                                showRefreshBanner = true,
                                                isDemo: propIsDemo
                                            }) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);
    const { data: quota, isLoading: isQuotaRawLoading } = useScanQuota();
    const isLoading = Boolean(isQuotaRawLoading && !isDemo);

    const dailyLimit =
        quota?.dailyLimit ?? (Number(process.env.NEXT_PUBLIC_GEMINI_DAILY_LIMIT) || 500);
    const remaining = quota?.remainingToday ?? dailyLimit;
    const used = quota?.usedToday ?? 0;
    const percentRemaining = Math.max(
        0,
        Math.min(100, Math.round((remaining / dailyLimit) * 100))
    );
    const isLimitReached = Boolean(quota?.isLimitReached);
    const isThrottled = Boolean(quota?.isMinuteThrottled);
    const isNearLimit = Boolean(quota?.isNearLimit);

    const { manilaDateKey, showPrompt, dismissPrompt } = useDailyScanRefreshPrompt({
        userId: user?.id || 'guest',
        dailyLimit,
        remainingScans: isLoading ? null : remaining,
        usedScans: isLoading ? null : used,
        windowStartIso: quota?.windowStartIso ?? null,
        nextResetIso: quota?.nextResetIso ?? null,
        isQuotaLoading: isLoading,
    });

    let statusLabel = 'Available';
    if (isLimitReached) {
        statusLabel = 'Limit Reached';
    } else if (isThrottled) {
        statusLabel = quota?.cooldownSeconds
            ? `Wait ${quota.cooldownSeconds}s`
            : '1-Min Cap';
    } else if (isNearLimit) {
        statusLabel = 'Low Quota';
    }

    const isDanger = isLimitReached || isThrottled;
    const isWarning = !isDanger && isNearLimit;

    if (variant === 'compact') {
        const compactNormalStyle =
            !isDanger && !isWarning
                ? {
                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.12)',
                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                    color: 'var(--store-accent-text, #5f7d00)',
                }
                : undefined;

        return (
            <div className="flex flex-col items-end gap-1.5 shrink-0">
                <div
                    style={compactNormalStyle}
                    title={
                        quota
                            ? `${remaining} of ${dailyLimit} daily Gemini scan uploads available (${used} used) • Resets ${quota.manilaResetTime} PHT (in ${quota.countdownText})`
                            : 'Checking daily scan upload quota...'
                    }
                    className={`h-9 sm:h-10 px-2.5 rounded-xl text-[10.5px] sm:text-xs font-extrabold border inline-flex items-center gap-1.5 select-none shrink-0 ${
                        isDanger
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300'
                            : isWarning
                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300'
                                : 'dark:text-lime-300'
                    } ${className}`}
                >
                    <span
                        style={
                            !isDanger && !isWarning
                                ? { backgroundColor: 'var(--store-accent, #8DB600)' }
                                : undefined
                        }
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isDanger
                                ? 'bg-rose-500 animate-pulse'
                                : isWarning
                                    ? 'bg-amber-500'
                                    : ''
                        }`}
                    />
                    {isLoading ? (
                        <InlineWaterLoader text="" variant="neon-ring" className="py-0 min-h-0" />
                    ) : (
                        <span className="font-mono">{`${remaining}/${dailyLimit}`}</span>
                    )}
                    <span className="hidden lg:inline font-semibold opacity-85">
                        {isLimitReached ? 'limit hit' : 'scans left'}
                    </span>
                </div>

                {showRefreshBanner && (
                    <DailyScanRefreshNotice
                        isOpen={showPrompt}
                        onDismiss={dismissPrompt}
                        manilaDateKey={manilaDateKey}
                        dailyLimit={dailyLimit}
                        remainingScans={isLoading ? null : remaining}
                        compact
                    />
                )}
            </div>
        );
    }

    return (
        <div className="space-y-2 shrink-0">
            {showRefreshBanner && (
                <DailyScanRefreshNotice
                    isOpen={showPrompt}
                    onDismiss={dismissPrompt}
                    manilaDateKey={manilaDateKey}
                    dailyLimit={dailyLimit}
                    remainingScans={isLoading ? null : remaining}
                    compact
                />
            )}

            <div
                id="tour-scanned-quota"
                className={`bg-white dark:bg-slate-900 p-3 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs min-w-[240px] sm:min-w-[275px] space-y-1.5 ${className}`}
            >
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        {isDanger ? (
                            <Ban className="w-4 h-4 text-rose-500 shrink-0" />
                        ) : isWarning ? (
                            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                        ) : (
                            <ScanLine
                                className="w-4 h-4 shrink-0"
                                style={{ color: 'var(--store-accent, #8DB600)' }}
                            />
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                            Daily Scan Uploads
                        </span>
                    </div>

                    <span
                        style={
                            !isDanger && !isWarning
                                ? {
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
                                    color: 'var(--store-accent-text, #5f7d00)',
                                }
                                : undefined
                        }
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider border shrink-0 ${
                            isDanger
                                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                : isWarning
                                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                                    : 'dark:text-lime-400'
                        }`}
                    >
                        <span
                            style={
                                !isDanger && !isWarning
                                    ? { backgroundColor: 'var(--store-accent, #8DB600)' }
                                    : undefined
                            }
                            className={`w-1.5 h-1.5 rounded-full ${
                                isDanger
                                    ? 'bg-rose-500 animate-pulse'
                                    : isWarning
                                        ? 'bg-amber-500'
                                        : ''
                            }`}
                        />
                        <span>{statusLabel}</span>
                    </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                    <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        {isLoading ? (
                            <InlineWaterLoader text="" variant="neon-ring" className="py-0 min-h-0" />
                        ) : (
                            <>
                                <span
                                    style={
                                        !isDanger && !isWarning
                                            ? { color: 'var(--store-accent-text, #5f7d00)' }
                                            : undefined
                                    }
                                    className={`font-mono ${
                                        isDanger
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : isWarning
                                                ? 'text-amber-600 dark:text-amber-400'
                                                : 'dark:text-lime-400'
                                    }`}
                                >
                                    {remaining}
                                </span>
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                    {' '}
                                    / {dailyLimit} left today
                                </span>
                            </>
                        )}
                    </div>

                    {!isLoading && (
                        <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 shrink-0">
                            {used} used
                        </span>
                    )}
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                        style={
                            !isDanger && !isWarning
                                ? {
                                    width: `${percentRemaining}%`,
                                    backgroundColor: 'var(--store-accent, #8DB600)',
                                }
                                : { width: `${percentRemaining}%` }
                        }
                        className={`h-full rounded-full transition-all duration-300 ${
                            isDanger ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : ''
                        }`}
                    />
                </div>

                {quota && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 dark:text-slate-500 font-semibold pt-0.5">
                        <span className="inline-flex items-center gap-1 truncate">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                                Resets {quota.manilaResetTime} PHT ({quota.countdownText})
                            </span>
                        </span>
                        <span className="font-mono shrink-0" title="Rolling 1-minute burst capacity">
                            {quota.remainingThisMinute}/{quota.rpmLimit} RPM
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}