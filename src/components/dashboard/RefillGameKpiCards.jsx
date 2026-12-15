// src/components/dashboard/RefillGameKpiCards.jsx
import React from 'react';
import { Users, Droplets, Trophy, Sparkles, Flame } from 'lucide-react';

export default function RefillGameKpiCards({ summary }) {
    const roundPct =
        summary.totalAttempts > 0
            ? Math.round((summary.roundCount / summary.totalAttempts) * 100)
            : 50;
    const slimPct = 100 - roundPct;

    return (
        <div id="tour-rg-kpis" className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        Total Players
                    </span>
                    <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                        <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                </div>
                <div className="mt-2 sm:mt-3">
                    <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                        {summary.totalPlayers}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mt-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-bold">
                            {summary.guestPlayersCount}{' '}
                            {summary.guestPlayersCount === 1 ? 'Guest' : 'Guests'}
                        </span>
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-lime-500/10 text-[#5f7d00] dark:text-lime-400 font-bold">
                            {summary.staffPlayersCount} Staff
                        </span>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        Refills Simulated
                    </span>
                    <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#659000] dark:text-lime-400 flex items-center justify-center shrink-0">
                        <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                </div>
                <div className="mt-2 sm:mt-3">
                    <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                        {summary.totalAttempts}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mt-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="text-[#659000] dark:text-lime-400 font-bold">
                            {summary.perfectRate}% Perfect
                        </span>
                        <span>•</span>
                        <span>Avg {summary.avgLiters.toFixed(2)} L</span>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        High Score
                    </span>
                    <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                </div>
                <div className="mt-2 sm:mt-3">
                    <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums truncate">
                        {summary.highestScore.toLocaleString()}{' '}
                        <span className="text-xs sm:text-sm font-bold text-slate-400">pts</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1.5 text-[10px] sm:text-[11px] font-bold text-amber-600 dark:text-amber-400 truncate">
                        <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span className="truncate">Best Streak: {summary.topStreak}x</span>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        Container Choice
                    </span>
                    <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                </div>
                <div className="mt-2 sm:mt-3 space-y-1.5 sm:space-y-2">
                    <div className="flex justify-between text-[10.5px] sm:text-xs font-bold gap-1">
                        <span className="text-sky-600 dark:text-sky-400 truncate">
                            Round ({summary.roundCount})
                        </span>
                        <span className="text-blue-600 dark:text-blue-400 truncate">
                            Slim ({summary.slimCount})
                        </span>
                    </div>
                    <div className="w-full h-2 sm:h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                        <div
                            className="h-full bg-sky-400 transition-all duration-300"
                            style={{ width: `${roundPct}%` }}
                        />
                        <div
                            className="h-full bg-blue-600 transition-all duration-300"
                            style={{ width: `${slimPct}%` }}
                        />
                    </div>
                    <div className="text-[9.5px] sm:text-[10px] font-semibold text-slate-400 truncate">
                        {roundPct}% Round vs {slimPct}% Slim
                    </div>
                </div>
            </div>
        </div>
    );
}