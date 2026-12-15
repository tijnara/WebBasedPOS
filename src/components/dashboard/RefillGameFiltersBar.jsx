// src/components/dashboard/RefillGameFiltersBar.jsx
import React from 'react';
import { Trophy, Clock, Search, Filter, X } from 'lucide-react';
import { getManilaTodayString, getManilaDaysAgoString } from './refillGameAnalyticsHelpers';

export default function RefillGameFiltersBar({
                                                 activeTab,
                                                 setActiveTab,
                                                 filteredPlayersCount,
                                                 filteredLogsCount,
                                                 searchInputRef,
                                                 searchQuery,
                                                 setSearchQuery,
                                                 playerTypeFilter,
                                                 setPlayerTypeFilter,
                                                 jugFilter,
                                                 setJugFilter,
                                                 gradeFilter,
                                                 setGradeFilter,
                                                 dateFrom,
                                                 setDateFrom,
                                                 dateTo,
                                                 setDateTo,
                                                 preventEnterReload
                                             }) {
    const todayStr = getManilaTodayString();
    const sevenDaysAgoStr = getManilaDaysAgoString(7);
    const isTodayActive = dateFrom === todayStr && dateTo === todayStr;
    const isLast7Active = dateFrom === sevenDaysAgoStr && dateTo === todayStr;

    return (
        <div
            id="tour-rg-filters"
            className="bg-white dark:bg-slate-900 p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2.5 sm:space-y-4"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 w-full md:w-max">
                    <button
                        type="button"
                        onClick={() => setActiveTab('leaderboard')}
                        className={`flex-1 md:flex-initial px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'leaderboard'
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-lime-400 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Leaderboard ({filteredPlayersCount})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('logs')}
                        className={`flex-1 md:flex-initial px-2.5 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'logs'
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-lime-400 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Attempt Logs ({filteredLogsCount})</span>
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="text-slate-400 mr-0.5 hidden sm:inline">Date (Manila):</span>
                    <button
                        type="button"
                        onClick={() => {
                            setDateFrom('');
                            setDateTo('');
                        }}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                            !dateFrom && !dateTo
                                ? 'bg-[#8DB600] text-white border-[#8DB600]'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                    >
                        All Time
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setDateFrom(todayStr);
                            setDateTo(todayStr);
                        }}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                            isTodayActive
                                ? 'bg-[#8DB600] text-white border-[#8DB600]'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                    >
                        Today
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setDateFrom(sevenDaysAgoStr);
                            setDateTo(todayStr);
                        }}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                            isLast7Active
                                ? 'bg-[#8DB600] text-white border-[#8DB600]'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#8DB600]'
                        }`}
                    >
                        Last 7 Days
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-3">
                <div className="relative col-span-2 lg:col-span-2">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={preventEnterReload}
                        placeholder="Search guest alias or staff... (/)"
                        className="w-full h-9 sm:h-10 pl-9 pr-8 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#8DB600]"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="relative col-span-1">
                    <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                        value={playerTypeFilter}
                        onChange={(e) => setPlayerTypeFilter(e.target.value)}
                        className="w-full h-9 sm:h-10 pl-8 pr-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600] cursor-pointer"
                    >
                        <option value="all" className="bg-white dark:bg-slate-900">
                            All Players
                        </option>
                        <option value="guest" className="bg-white dark:bg-slate-900">
                            Guests Only
                        </option>
                        <option value="staff" className="bg-white dark:bg-slate-900">
                            Staff Only
                        </option>
                    </select>
                </div>

                <div className="col-span-1">
                    <select
                        value={jugFilter}
                        onChange={(e) => setJugFilter(e.target.value)}
                        className="w-full h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600] cursor-pointer"
                    >
                        <option value="all" className="bg-white dark:bg-slate-900">
                            All Containers
                        </option>
                        <option value="round" className="bg-white dark:bg-slate-900">
                            Round 20L Carboy
                        </option>
                        <option value="slim" className="bg-white dark:bg-slate-900">
                            Slim w/ Faucet
                        </option>
                    </select>
                </div>

                {activeTab === 'logs' && (
                    <div className="col-span-2 lg:col-span-1">
                        <select
                            value={gradeFilter}
                            onChange={(e) => setGradeFilter(e.target.value)}
                            className="w-full h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600] cursor-pointer"
                        >
                            <option value="all" className="bg-white dark:bg-slate-900">
                                All Seal Grades
                            </option>
                            <option value="PERFECT SEAL" className="bg-white dark:bg-slate-900">
                                Perfect Seal
                            </option>
                            <option value="GOOD FILL" className="bg-white dark:bg-slate-900">
                                Good Fill
                            </option>
                            <option value="UNDERFILLED" className="bg-white dark:bg-slate-900">
                                Underfilled
                            </option>
                            <option value="OVERFLOW" className="bg-white dark:bg-slate-900">
                                Overflow
                            </option>
                        </select>
                    </div>
                )}

                <div
                    className={`col-span-2 ${
                        activeTab === 'logs' ? 'lg:col-span-1' : 'lg:col-span-2'
                    } grid grid-cols-2 gap-1.5 sm:gap-2`}
                >
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        aria-label="Date from"
                        title="From date (Asia/Manila)"
                        className="w-full h-9 sm:h-10 px-2 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600]"
                    />
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        aria-label="Date to"
                        title="To date (Asia/Manila)"
                        className="w-full h-9 sm:h-10 px-2 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600]"
                    />
                </div>
            </div>
        </div>
    );
}