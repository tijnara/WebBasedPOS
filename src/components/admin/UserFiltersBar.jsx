// src/components/admin/UserFiltersBar.jsx
import React from 'react';
import { Input } from '../ui';
import { Search, X } from 'lucide-react';

export default function UserFiltersBar({
                                           searchInputRef,
                                           searchTerm,
                                           setSearchTerm,
                                           roleFilter,
                                           setRoleFilter,
                                           totalUsers,
                                           adminCount,
                                           preventEnterReload
                                       }) {
    const staffCount = Math.max(0, totalUsers - adminCount);

    return (
        <div
            id="tour-user-filters"
            className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 transition-colors"
        >
            <div className="relative w-full sm:max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                    <Search className="w-4 h-4" />
                </div>
                <Input
                    ref={searchInputRef}
                    placeholder="Search users by name, email... (/)"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={preventEnterReload}
                    style={{
                        paddingLeft: '2.25rem',
                        paddingRight: searchTerm ? '2.25rem' : '0.75rem'
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs sm:text-sm h-9 sm:h-10 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] focus:ring-[#8DB600]"
                />
                {searchTerm && (
                    <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer z-10"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1 hidden sm:inline">
                    Role:
                </span>
                <button
                    type="button"
                    onClick={() => setRoleFilter('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        roleFilter === 'all'
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    All ({totalUsers})
                </button>
                <button
                    type="button"
                    onClick={() => setRoleFilter('admin')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        roleFilter === 'admin'
                            ? 'bg-purple-700 dark:bg-purple-600 text-white shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    <span>Admins</span>
                    <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                            roleFilter === 'admin'
                                ? 'bg-purple-500 text-white'
                                : 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                        }`}
                    >
                        {adminCount}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setRoleFilter('staff')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        roleFilter === 'staff'
                            ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    <span>Staff</span>
                    <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                            roleFilter === 'staff'
                                ? 'bg-blue-400 text-white'
                                : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        }`}
                    >
                        {staffCount}
                    </span>
                </button>
            </div>
        </div>
    );
}