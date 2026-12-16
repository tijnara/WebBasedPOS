// src/components/dashboard/RefillGameAnalyticsPage.jsx
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
    Droplets,
    RefreshCw,
    Trash2,
    ExternalLink
} from 'lucide-react';
import {
    useRefillGameDashboardData,
    useResetRefillGameData
} from '../../hooks/useRefillGame';
import { useStore } from '../../store/useStore';
import RefillGameAnalyticsTour from './RefillGameAnalyticsTour';
import RefillGameKpiCards from './RefillGameKpiCards';
import RefillGameFiltersBar from './RefillGameFiltersBar';
import RefillGameRecordsTable from './RefillGameRecordsTable';
import { DEMO_REFILL_GAME_DATA } from './refillGameAnalyticsHelpers';

export default function RefillGameAnalyticsPage({ isDemo: propIsDemo }) {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin) return true;
        const role = String(
            user.role?.name || user.role || user.position || user.user_type || ''
        )
            .toLowerCase()
            .trim();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager'].some((k) =>
            role.includes(k)
        );
    }, [user]);

    const [activeTab, setActiveTab] = useState('leaderboard');
    const [searchQuery, setSearchQuery] = useState('');
    const [playerTypeFilter, setPlayerTypeFilter] = useState('all');
    const [jugFilter, setJugFilter] = useState('all');
    const [gradeFilter, setGradeFilter] = useState('all');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const searchInputRef = useRef(null);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const { data: liveData, isLoading: isLiveLoading, isFetching, refetch } =
        useRefillGameDashboardData({
            dateFrom,
            dateTo,
            enabled: !isDemo
        });
    const resetGameData = useResetRefillGameData();

    const data = isDemo ? DEMO_REFILL_GAME_DATA : liveData;
    const isLoading = Boolean(isLiveLoading && !isDemo);

    const summary = data?.summary || {
        totalPlayers: 0,
        guestPlayersCount: 0,
        staffPlayersCount: 0,
        totalAttempts: 0,
        perfectCount: 0,
        goodCount: 0,
        underfilledCount: 0,
        overflowCount: 0,
        perfectRate: 0,
        roundCount: 0,
        slimCount: 0,
        avgLiters: 0,
        highestScore: 0,
        topStreak: 0
    };

    const filteredPlayers = useMemo(() => {
        const list = data?.players || [];
        return list.filter((p) => {
            if (playerTypeFilter === 'guest' && !p.is_guest) return false;
            if (playerTypeFilter === 'staff' && p.is_guest) return false;
            if (jugFilter !== 'all' && p.last_jug_type !== jugFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchName = String(p.player_name || '').toLowerCase().includes(q);
                const matchKey = String(p.player_key || '').toLowerCase().includes(q);
                if (!matchName && !matchKey) return false;
            }
            return true;
        });
    }, [data?.players, playerTypeFilter, jugFilter, searchQuery]);

    const filteredLogs = useMemo(() => {
        const list = data?.logs || [];
        return list.filter((l) => {
            if (playerTypeFilter === 'guest' && !l.is_guest) return false;
            if (playerTypeFilter === 'staff' && l.is_guest) return false;
            if (jugFilter !== 'all' && l.jug_type !== jugFilter) return false;
            if (gradeFilter !== 'all' && l.grade !== gradeFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!String(l.player_name || '').toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [data?.logs, playerTypeFilter, jugFilter, gradeFilter, searchQuery]);

    const handleResetAll = useCallback(async () => {
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Resetting simulator data is disabled in demo mode.',
                variant: 'warning'
            });
            return;
        }
        if (!isAdmin) {
            addToast?.({
                title: 'Access Denied',
                description: 'Administrator privileges are required.',
                variant: 'destructive'
            });
            return;
        }
        const confirmed = window.confirm(
            'Reset all stored simulator session scores and logs? This cannot be undone.'
        );
        if (!confirmed) return;

        try {
            await resetGameData.mutateAsync();
            addToast?.({
                title: 'Simulator Data Cleared',
                description: 'All stored session records and logs have been reset.',
                variant: 'success'
            });
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                addToast?.({
                    title: 'Reset Failed',
                    description: err.message || 'Could not reset simulator data.',
                    variant: 'destructive'
                });
            }
        }
    }, [isDemo, isAdmin, resetGameData, addToast]);

    return (
        <div className="refill-game-page w-full space-y-2.5 sm:space-y-6 px-1.5 py-2 sm:px-0 sm:py-4 md:py-6 pb-24 md:pb-8 dark:[color-scheme:dark]">
            <style jsx global>{`
                @media (max-width: 639px) {
                    .app:has(.refill-game-page) .container,
                    .app:has(.refill-game-page) .responsive-page {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.refill-game-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 p-3 sm:p-6 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm">
                <div className="flex items-start sm:items-center gap-3 sm:gap-3.5">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#8DB600] to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-lime-600/20">
                        <Droplets className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                                3D Purification Process Analytics
                            </h1>
                            <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 rounded-full bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400 border border-lime-300/60 dark:border-lime-800/50">
                                {isDemo ? 'Demo Preview' : 'Purification Walkthrough'}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                            {isDemo
                                ? 'Viewing sample walkthrough engagement metrics in read-only demo mode.'
                                : 'Monitor visitor sessions, container profiles, and historical purification process logs for the station.'}
                        </p>
                    </div>
                </div>

                <div
                    id="tour-rg-header-actions"
                    className="grid grid-cols-2 lg:flex lg:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0"
                >
                    <button
                        type="button"
                        onClick={() => {
                            if (isDemo) {
                                addToast?.({
                                    title: 'Demo Mode',
                                    description: 'Displaying sample analytics in demo mode.',
                                    variant: 'info'
                                });
                                return;
                            }
                            refetch();
                        }}
                        disabled={isFetching}
                        className="w-full lg:w-auto h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                        />
                        <span>Refresh</span>
                    </button>

                    <Link
                        href="/about#process"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full lg:w-auto h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-extrabold shadow-sm transition-all"
                    >
                        <span className="truncate">View Process</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </Link>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={handleResetAll}
                            disabled={resetGameData.isPending || isDemo}
                            className="col-span-2 lg:col-span-1 w-full lg:w-auto h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                        >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Reset Data</span>
                        </button>
                    )}
                </div>
            </div>

            <RefillGameKpiCards summary={summary} />

            <RefillGameFiltersBar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                filteredPlayersCount={filteredPlayers.length}
                filteredLogsCount={filteredLogs.length}
                searchInputRef={searchInputRef}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                playerTypeFilter={playerTypeFilter}
                setPlayerTypeFilter={setPlayerTypeFilter}
                jugFilter={jugFilter}
                setJugFilter={setJugFilter}
                gradeFilter={gradeFilter}
                setGradeFilter={setGradeFilter}
                dateFrom={dateFrom}
                setDateFrom={setDateFrom}
                dateTo={dateTo}
                setDateTo={setDateTo}
                preventEnterReload={preventEnterReload}
            />

            <RefillGameRecordsTable
                isLoading={isLoading}
                activeTab={activeTab}
                filteredPlayers={filteredPlayers}
                filteredLogs={filteredLogs}
            />

            <RefillGameAnalyticsTour
                isAnalyticsLoading={isLoading}
                activeTab={activeTab}
            />
        </div>
    );
}