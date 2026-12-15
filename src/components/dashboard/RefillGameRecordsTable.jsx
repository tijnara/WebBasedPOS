// src/components/dashboard/RefillGameRecordsTable.jsx
import React from 'react';
import { Award } from 'lucide-react';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { formatManilaDateTime, GradeBadge } from './refillGameAnalyticsHelpers';

function RankBadge({ index }) {
    if (index === 0) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs">
                <Award className="w-3.5 h-3.5" /> #1
            </span>
        );
    }
    if (index === 1) {
        return (
            <span className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs">
                #2
            </span>
        );
    }
    if (index === 2) {
        return (
            <span className="px-2 py-0.5 rounded-lg bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 text-xs">
                #3
            </span>
        );
    }
    return <span className="text-slate-400">#{index + 1}</span>;
}

export default function RefillGameRecordsTable({
                                                   isLoading,
                                                   activeTab,
                                                   filteredPlayers,
                                                   filteredLogs
                                               }) {
    return (
        <>
            <div id="tour-rg-mobile-records" className="block md:hidden space-y-2">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading simulator records..." variant="neon-ring" />
                    </div>
                ) : activeTab === 'leaderboard' ? (
                    filteredPlayers.length === 0 ? (
                        <div className="p-8 text-center text-xs font-semibold text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                            No player records found matching your filters.
                        </div>
                    ) : (
                        filteredPlayers.map((player, idx) => (
                            <div
                                key={player.id || player.player_key}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-2"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="font-mono font-black shrink-0">
                                            <RankBadge index={idx} />
                                        </span>
                                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                            {player.player_name}
                                        </span>
                                        <span
                                            className={`text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${
                                                player.is_guest
                                                    ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/50'
                                                    : 'bg-lime-50 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-200/80 dark:border-lime-800/50'
                                            }`}
                                        >
                                            {player.is_guest ? 'Guest' : 'Staff'}
                                        </span>
                                    </div>

                                    <span className="font-mono font-black text-sm text-[#659000] dark:text-lime-400 shrink-0">
                                        {Number(player.total_score || 0).toLocaleString()} pts
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                                    <div>
                                        <span className="text-[9.5px] text-slate-400 uppercase font-bold block">
                                            Jugs
                                        </span>
                                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                            {player.jugs_completed || 0}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[9.5px] text-slate-400 uppercase font-bold block">
                                            Perfect
                                        </span>
                                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                            {player.perfect_seals || 0}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[9.5px] text-slate-400 uppercase font-bold block">
                                            Best Streak
                                        </span>
                                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                                            {player.best_streak || 0}x
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-[10.5px] text-slate-400 pt-1">
                                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                                        {player.last_jug_type === 'slim' ? 'Slim w/ Faucet' : 'Round 20L'}
                                    </span>
                                    <span>{formatManilaDateTime(player.updated_at)}</span>
                                </div>
                            </div>
                        ))
                    )
                ) : filteredLogs.length === 0 ? (
                    <div className="p-8 text-center text-xs font-semibold text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No refill simulation logs found matching your filters.
                    </div>
                ) : (
                    filteredLogs.map((log) => (
                        <div
                            key={log.id}
                            className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-2"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                        {log.player_name}
                                    </span>
                                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                        {log.is_guest ? 'Guest' : 'Staff'}
                                    </span>
                                </div>

                                <span className="font-mono font-black text-sm text-[#659000] dark:text-lime-400 shrink-0">
                                    +{log.points_earned || 0} pts
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <GradeBadge grade={log.grade} />
                                <div className="flex items-center gap-2 text-xs font-mono font-bold">
                                    <span className="text-slate-800 dark:text-slate-200">
                                        {Number(log.liters_filled || 0).toFixed(2)} L
                                    </span>
                                    {log.streak_count > 0 && (
                                        <span className="text-amber-600 dark:text-amber-400">
                                            {log.streak_count}x
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-[10.5px] text-slate-400 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">
                                    {log.jug_type === 'slim' ? 'Slim w/ Faucet' : 'Round 20L'}
                                </span>
                                <span>{formatManilaDateTime(log.created_at)}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div
                id="tour-rg-desktop-records"
                className="hidden md:block bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
            >
                {isLoading ? (
                    <div className="py-12">
                        <InlineWaterLoader text="Loading simulator records..." variant="neon-ring" />
                    </div>
                ) : activeTab === 'leaderboard' ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                            <tr className="bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                <th className="py-3.5 px-4">Rank</th>
                                <th className="py-3.5 px-4">Player / Guest Alias</th>
                                <th className="py-3.5 px-4">Type</th>
                                <th className="py-3.5 px-4 text-right">Total Score</th>
                                <th className="py-3.5 px-4 text-right">Jugs Filled</th>
                                <th className="py-3.5 px-4 text-right">Perfect Seals</th>
                                <th className="py-3.5 px-4 text-right">Best Streak</th>
                                <th className="py-3.5 px-4">Last Container</th>
                                <th className="py-3.5 px-4">Last Played (Manila)</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                            {filteredPlayers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className="py-12 text-center text-slate-400 text-xs font-semibold"
                                    >
                                        No player records found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                filteredPlayers.map((player, idx) => (
                                    <tr
                                        key={player.id || player.player_key}
                                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                                    >
                                        <td className="py-3.5 px-4 font-mono font-black">
                                            <RankBadge index={idx} />
                                        </td>
                                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                            {player.player_name}
                                        </td>
                                        <td className="py-3.5 px-4">
                                                <span
                                                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                                        player.is_guest
                                                            ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/50'
                                                            : 'bg-lime-50 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-200/80 dark:border-lime-800/50'
                                                    }`}
                                                >
                                                    {player.is_guest ? 'Guest' : 'Staff'}
                                                </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-black text-[#659000] dark:text-lime-400">
                                            {Number(player.total_score || 0).toLocaleString()} pts
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-700 dark:text-slate-300">
                                            {player.jugs_completed || 0}
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                            {player.perfect_seals || 0}
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                                            {player.best_streak || 0}x
                                        </td>
                                        <td className="py-3.5 px-4 text-xs font-bold text-slate-600 dark:text-slate-300">
                                            {player.last_jug_type === 'slim'
                                                ? 'Slim w/ Faucet'
                                                : 'Round 20L'}
                                        </td>
                                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                            {formatManilaDateTime(player.updated_at)}
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                            <tr className="bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                <th className="py-3.5 px-4">Date &amp; Time (Manila)</th>
                                <th className="py-3.5 px-4">Player / Guest</th>
                                <th className="py-3.5 px-4">3D Container</th>
                                <th className="py-3.5 px-4 text-right">Liters Filled</th>
                                <th className="py-3.5 px-4">Result Grade</th>
                                <th className="py-3.5 px-4 text-right">Streak</th>
                                <th className="py-3.5 px-4 text-right">Points</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                            {filteredLogs.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="py-12 text-center text-slate-400 text-xs font-semibold"
                                    >
                                        No refill simulation logs found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                filteredLogs.map((log) => (
                                    <tr
                                        key={log.id}
                                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                                    >
                                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                            {formatManilaDateTime(log.created_at)}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-white">
                                                        {log.player_name}
                                                    </span>
                                                <span className="text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                                        {log.is_guest ? 'Guest' : 'Staff'}
                                                    </span>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                                            {log.jug_type === 'slim'
                                                ? 'Slim w/ Faucet'
                                                : 'Round 20L'}
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                                            {Number(log.liters_filled || 0).toFixed(2)} L
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <GradeBadge grade={log.grade} />
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                                            {log.streak_count > 0 ? `${log.streak_count}x` : '—'}
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-mono font-black text-[#659000] dark:text-lime-400">
                                            +{log.points_earned || 0}
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}