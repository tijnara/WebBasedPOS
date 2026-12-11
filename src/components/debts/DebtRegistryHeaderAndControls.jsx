// src/components/debts/DebtRegistryHeaderAndControls.jsx
import React from 'react';
import { Landmark, Users, History, Search, X } from 'lucide-react';

export function DebtDomainSwitcher({ activeTab, companyActiveCount, employeeActiveCount, onSelectTab }) {
    return (
        <div
            id="tour-debt-switcher"
            className="flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl sm:rounded-2xl w-full sm:w-auto border border-slate-200/80 dark:border-slate-700/80 shadow-2xs"
        >
            <button
                type="button"
                onClick={() => onSelectTab('company')}
                className={`flex-1 sm:flex-initial px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
                    activeTab === 'company'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
            >
                <Landmark className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400 shrink-0" />
                <span>Company ({companyActiveCount})</span>
            </button>
            <button
                type="button"
                onClick={() => onSelectTab('employee')}
                className={`flex-1 sm:flex-initial px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
                    activeTab === 'employee'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
            >
                <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Employees ({employeeActiveCount})</span>
            </button>
        </div>
    );
}

export default function DebtRegistryHeaderAndControls({
                                                          activeTab,
                                                          statusFilter,
                                                          onStatusFilterChange,
                                                          searchQuery = '',
                                                          onSearchQueryChange,
                                                          metrics,
                                                          displayedDebts,
                                                          isAdmin,
                                                          onOpenHistory,
                                                      }) {
    return (
        <div
            id="tour-debt-filters"
            className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3 transition-colors"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div>
                    <h2 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                        {activeTab === 'company' ? 'Company Liability Registry' : 'Employee Liability Registry'}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Click any account to inspect history, record payments, or edit terms.
                    </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    <button
                        type="button"
                        onClick={() => onStatusFilterChange('active')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer select-none shrink-0 ${
                            statusFilter === 'active'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Active</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                statusFilter === 'active'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {metrics.activeCount}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onStatusFilterChange('cleared')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer select-none shrink-0 ${
                            statusFilter === 'cleared'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Cleared</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                statusFilter === 'cleared'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {metrics.clearedCount}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onStatusFilterChange('all')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer select-none shrink-0 ${
                            statusFilter === 'all'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({metrics.totalCount})
                    </button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                {typeof onSearchQueryChange === 'function' ? (
                    <div className="relative flex-1 sm:max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => onSearchQueryChange(e.target.value)}
                            placeholder="Filter accounts..."
                            className="w-full h-8 pl-8 pr-7 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => onSearchQueryChange('')}
                                aria-label="Clear filter"
                                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                ) : (
                    <div />
                )}

                {displayedDebts.length > 0 && (
                    <div id="tour-debt-ledgers" className="flex items-center gap-2 shrink-0">
                        <label
                            htmlFor="quick-ledger-select"
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap"
                        >
                            <History className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAdmin ? 'Open Ledger:' : 'History Ledger:'}</span>
                        </label>
                        <select
                            id="quick-ledger-select"
                            defaultValue=""
                            onChange={(e) => {
                                const chosen = displayedDebts.find(
                                    (d) => String(d.id) === String(e.target.value)
                                );
                                if (chosen) {
                                    onOpenHistory(chosen);
                                    e.target.value = '';
                                }
                            }}
                            className="h-8 px-2.5 rounded-lg bg-indigo-50/70 dark:bg-slate-800 border border-indigo-200/80 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[220px]"
                        >
                            <option value="" disabled>
                                Select account ({displayedDebts.length})
                            </option>
                            {displayedDebts.map((d) => {
                                const label = d.resolvedEmployeeName || d.description || `Account #${d.id}`;
                                return (
                                    <option key={`ledger-opt-${d.id}`} value={d.id}>
                                        {label} (#{d.id})
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                )}
            </div>
        </div>
    );
}