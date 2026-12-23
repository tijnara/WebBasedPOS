// src/components/scanned-logs/ScannedLogsFilterBar.jsx
import React from 'react';
import { Button, Input } from '../ui';
import { Search, X, RotateCcw } from 'lucide-react';

export default function ScannedLogsFilterBar({
                                                 searchInput,
                                                 onSearchChange,
                                                 onClearSearch,
                                                 startDate,
                                                 onStartDateChange,
                                                 endDate,
                                                 onEndDateChange,
                                                 hasActiveFilters,
                                                 onClearAllFilters,
                                             }) {
    return (
        <div
            id="tour-scanned-filters"
            className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2 sm:space-y-3"
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 items-end">
                <div className="col-span-2 md:col-span-2">
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                        Search Customer, Product, or Staff
                    </label>
                    <div className="relative flex items-center">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                        <Input
                            type="text"
                            placeholder="Search customer name or staff..."
                            value={searchInput}
                            onChange={onSearchChange}
                            style={{
                                paddingLeft: '2.5rem',
                                paddingRight: searchInput ? '2.25rem' : '0.875rem',
                            }}
                            className="h-9 sm:h-10 !pl-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={onClearSearch}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                <div className="col-span-1">
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                        <span className="hidden sm:inline">Delivery Date </span>From
                    </label>
                    <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => onStartDateChange(e.target.value)}
                        className="h-9 sm:h-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                    />
                </div>

                <div className="col-span-1">
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-0.5 sm:mb-1 pl-0.5">
                        <span className="hidden sm:inline">Delivery Date </span>To
                    </label>
                    <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => onEndDateChange(e.target.value)}
                        className="h-9 sm:h-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                    />
                </div>
            </div>

            {hasActiveFilters && (
                <div className="flex justify-end pt-1">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClearAllFilters}
                        className="text-xs h-8 px-3 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Clear Filters</span>
                    </Button>
                </div>
            )}
        </div>
    );
}