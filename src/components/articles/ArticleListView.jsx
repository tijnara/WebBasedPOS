// src/components/articles/ArticleListView.jsx
import React from 'react';
import { Card, CardContent } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import {
    Pencil,
    Trash2,
    ExternalLink,
    Copy,
    Check,
    BookOpen
} from 'lucide-react';
import { sanitizeSlug } from './articleManagementHelpers';

export default function ArticleListView({
                                            paginatedArticles,
                                            filteredArticlesCount,
                                            isLoading,
                                            isDemo,
                                            copiedSlug,
                                            onCopySlug,
                                            onTogglePublish,
                                            onEditArticle,
                                            onDeleteArticle,
                                            currentPage,
                                            totalPages,
                                            setCurrentPage
                                        }) {
    return (
        <>
            <div id="tour-article-desktop-table">
                <Card className="hidden md:block border border-slate-200/90 dark:border-slate-800 shadow-2xs bg-white dark:bg-slate-900 rounded-2xl overflow-hidden transition-colors">
                    <CardContent className="p-0">
                        <div className="w-full overflow-hidden">
                            <table className="w-full table-fixed text-xs divide-y divide-slate-100 dark:divide-slate-800">
                                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
                                <tr>
                                    <th className="w-28 py-3 px-3 text-left">Status</th>
                                    <th className="py-3 px-3 text-left">Article Details</th>
                                    <th className="w-56 py-3 px-3 text-left">Resource URL</th>
                                    <th className="w-28 py-3 px-3 text-right">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={4} className="py-10">
                                            <InlineWaterLoader text="Loading articles..." variant="neon-ring" />
                                        </td>
                                    </tr>
                                ) : paginatedArticles.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="text-center py-16 text-slate-400 dark:text-slate-500 text-xs"
                                        >
                                            No articles found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedArticles.map((item) => {
                                        const cleanSlug = sanitizeSlug(item.slug);
                                        const resourceHref = `/resources/${cleanSlug}`;

                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                                            >
                                                <td className="w-28 py-3 px-3 align-middle whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => onTogglePublish(item)}
                                                        disabled={isDemo}
                                                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                                            item.is_published
                                                                ? 'bg-lime-50 dark:bg-lime-950/50 text-[#5f7d00] dark:text-lime-400 border-lime-200 dark:border-lime-900/60 hover:bg-lime-100 dark:hover:bg-lime-900/40'
                                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                        }`}
                                                        title="Click to toggle status"
                                                    >
                                                            <span
                                                                className={`w-1.5 h-1.5 rounded-full ${
                                                                    item.is_published
                                                                        ? 'bg-[#8DB600] dark:bg-lime-400'
                                                                        : 'bg-slate-400 dark:bg-slate-500'
                                                                }`}
                                                            />
                                                        <span>{item.is_published ? 'Published' : 'Draft'}</span>
                                                    </button>
                                                </td>

                                                <td className="py-3 px-3 align-middle min-w-0">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                                                            {item.image_url ? (
                                                                <img
                                                                    src={item.image_url}
                                                                    alt={item.title}
                                                                    className="w-full h-full object-cover"
                                                                    onError={(e) => {
                                                                        e.target.onerror = null;
                                                                        e.target.src = '/seaside.png';
                                                                    }}
                                                                />
                                                            ) : (
                                                                <BookOpen className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h3
                                                                className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate"
                                                                title={item.title}
                                                            >
                                                                {item.title}
                                                            </h3>
                                                            <p
                                                                className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5"
                                                                title={item.description}
                                                            >
                                                                {item.description || 'No description provided'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="w-56 py-3 px-3 align-middle min-w-0">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                            <span
                                                                className="truncate text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 px-2 py-1 rounded-md border border-slate-200/80 dark:border-slate-700 font-mono text-[11px] min-w-0 flex-1"
                                                                title={resourceHref}
                                                            >
                                                                {resourceHref}
                                                            </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => onCopySlug(item.slug)}
                                                            className="w-7 h-7 flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shrink-0 transition-colors cursor-pointer"
                                                            title="Copy link"
                                                        >
                                                            {copiedSlug === item.slug ? (
                                                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                                            ) : (
                                                                <Copy className="w-3.5 h-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="w-28 py-3 px-3 text-right align-middle whitespace-nowrap">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <a
                                                            href={resourceHref}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="w-7 h-7 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors"
                                                            title={
                                                                item.is_published
                                                                    ? 'Preview live article'
                                                                    : 'Preview article (must be Published to load publicly)'
                                                            }
                                                        >
                                                            <ExternalLink className="w-3.5 h-3.5" />
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => onEditArticle(item)}
                                                            disabled={isDemo}
                                                            className="w-7 h-7 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors disabled:opacity-30 cursor-pointer"
                                                            title="Edit article"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onDeleteArticle(item)}
                                                            disabled={isDemo}
                                                            className="w-7 h-7 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors disabled:opacity-30 cursor-pointer"
                                                            title="Delete article"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                                </tbody>
                            </table>
                        </div>

                        <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={(page) => setCurrentPage(page)}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div id="tour-article-mobile-list" className="space-y-2 md:hidden">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading articles..." variant="neon-ring" />
                    </div>
                ) : paginatedArticles.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No articles found.
                    </div>
                ) : (
                    paginatedArticles.map((item) => {
                        const cleanSlug = sanitizeSlug(item.slug);
                        const resourceHref = `/resources/${cleanSlug}`;

                        return (
                            <div
                                key={item.id}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-2.5 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.title}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src = '/seaside.png';
                                                    }}
                                                />
                                            ) : (
                                                <BookOpen className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3
                                                className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug truncate"
                                                title={item.title}
                                            >
                                                {item.title}
                                            </h3>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block truncate mt-0.5">
                                                {resourceHref}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => onTogglePublish(item)}
                                        disabled={isDemo}
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 cursor-pointer ${
                                            item.is_published
                                                ? 'bg-lime-50 dark:bg-lime-950/50 text-[#5f7d00] dark:text-lime-400 border-lime-200 dark:border-lime-900/60'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                    >
                                        {item.is_published ? 'Published' : 'Draft'}
                                    </button>
                                </div>

                                {item.description && (
                                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                        {item.description}
                                    </p>
                                )}

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => onCopySlug(item.slug)}
                                        className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 flex items-center gap-1 cursor-pointer"
                                    >
                                        {copiedSlug === item.slug ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                        )}
                                        <span>{copiedSlug === item.slug ? 'Copied' : 'Copy Link'}</span>
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                        <a
                                            href={resourceHref}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-1.5 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg"
                                            title={
                                                item.is_published
                                                    ? 'Preview live article'
                                                    : 'Preview article (must be Published to load publicly)'
                                            }
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => onEditArticle(item)}
                                            disabled={isDemo}
                                            className="p-1.5 text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                                            title="Edit"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteArticle(item)}
                                            disabled={isDemo}
                                            className="p-1.5 text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                                            title="Delete"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}

                {filteredArticlesCount > 0 && (
                    <div className="pt-1.5">
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={(page) => setCurrentPage(page)}
                        />
                    </div>
                )}
            </div>
        </>
    );
}