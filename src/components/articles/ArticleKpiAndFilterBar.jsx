// src/components/articles/ArticleKpiAndFilterBar.jsx
import React from 'react';
import { Input } from '../ui';
import {
    CheckCircle2,
    Clock,
    Globe,
    Layers,
    Search,
    X
} from 'lucide-react';

export default function ArticleKpiAndFilterBar({
                                                   metrics,
                                                   searchInputRef,
                                                   searchTerm,
                                                   setSearchTerm,
                                                   statusFilter,
                                                   setStatusFilter,
                                                   preventEnterReload
                                               }) {
    const coveragePct =
        metrics.total > 0 ? `${Math.round((metrics.published / metrics.total) * 100)}%` : '0%';

    return (
        <>
            <div id="tour-article-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                            Total Articles
                        </span>
                        <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">
                            {metrics.total}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                            Published Live
                        </span>
                        <span className="text-lg sm:text-xl font-black text-[#5f7d00] dark:text-lime-400 block mt-0.5 truncate">
                            {metrics.published}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime-50 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                            Drafts
                        </span>
                        <span className="text-lg sm:text-xl font-black text-slate-700 dark:text-slate-300 block mt-0.5 truncate">
                            {metrics.drafts}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                            Live Coverage
                        </span>
                        <span className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 block mt-0.5 truncate">
                            {coveragePct}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>
            </div>

            <div
                id="tour-article-filters"
                className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 transition-colors"
            >
                <div className="relative w-full sm:max-w-md">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                        <Search className="w-4 h-4" />
                    </div>
                    <Input
                        ref={searchInputRef}
                        placeholder="Search articles by title, summary, or slug... (/)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={preventEnterReload}
                        style={{
                            paddingLeft: '2.25rem',
                            paddingRight: searchTerm ? '2.25rem' : '0.75rem'
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs sm:text-sm h-9 sm:h-10 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] dark:focus:border-lime-500"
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
                    <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap select-none shrink-0 ${
                            statusFilter === 'all'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({metrics.total})
                    </button>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('published')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap select-none shrink-0 ${
                            statusFilter === 'published'
                                ? 'bg-[#8DB600] dark:bg-lime-500 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Published</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                statusFilter === 'published'
                                    ? 'bg-[#6f9000] dark:bg-lime-700 text-white'
                                    : 'bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400'
                            }`}
                        >
                            {metrics.published}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('draft')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap select-none shrink-0 ${
                            statusFilter === 'draft'
                                ? 'bg-slate-700 dark:bg-slate-600 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Drafts</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                statusFilter === 'draft'
                                    ? 'bg-slate-600 dark:bg-slate-500 text-white'
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {metrics.drafts}
                        </span>
                    </button>
                </div>
            </div>
        </>
    );
}