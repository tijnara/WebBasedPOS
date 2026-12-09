// src/components/owner/RegisteredStoresDirectory.jsx
import React from 'react';
import {
    CheckCircle2,
    XCircle,
    Clock,
    Check,
    Eye,
    Search,
    Globe,
    LayoutGrid,
    SlidersHorizontal,
    Trash2,
    X,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS, isPendingStoreActivation } from '../../hooks/useStores';

export default function RegisteredStoresDirectory({
                                                      stores = [],
                                                      isLoading = false,
                                                      storeSearch,
                                                      onStoreSearchChange,
                                                      storeStatusFilter,
                                                      onStoreStatusFilterChange,
                                                      copiedStoreSlug,
                                                      onCopyStoreUrl,
                                                      onSelectStore,
                                                      onOpenEditPages,
                                                      onToggleStatus,
                                                      isTogglingStatus,
                                                      selectedStoreIds = [],
                                                      onToggleSelectStore,
                                                      onToggleSelectAll,
                                                      onDeleteSelected,
                                                      isDeleting = false,
                                                  }) {
    const selectableIds = stores
        .filter((s) => Number(s.id) !== 1)
        .map((s) => Number(s.id));

    const selectedSet = new Set((selectedStoreIds || []).map(Number));
    const allSelectableChecked =
        selectableIds.length > 0 && selectableIds.every((id) => selectedSet.has(id));
    const selectedCount = selectableIds.filter((id) => selectedSet.has(id)).length;

    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 sm:px-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-white tabular-nums">
                        Registered Stores Directory ({stores.length})
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Select stores with checkboxes to delete, or click a row to inspect and edit details.
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {selectedCount > 0 && typeof onDeleteSelected === 'function' && (
                        <button
                            type="button"
                            disabled={isDeleting}
                            onClick={onDeleteSelected}
                            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-black transition-colors cursor-pointer whitespace-nowrap"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                                {isDeleting ? 'Deleting...' : `Delete Selected (${selectedCount})`}
                            </span>
                        </button>
                    )}

                    <div className="relative flex-1 sm:w-60">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={storeSearch}
                            onChange={(e) => onStoreSearchChange(e.target.value)}
                            placeholder="Search store, owner, or slug..."
                            className="w-full h-9 pl-8 pr-8 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600 transition-colors"
                        />
                        {storeSearch && (
                            <button
                                type="button"
                                onClick={() => onStoreSearchChange('')}
                                aria-label="Clear search"
                                className="p-1 text-slate-400 hover:text-white absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'active', label: 'Active' },
                            { id: 'inactive', label: 'Pending / Inactive' },
                        ].map((tab) => {
                            const isSelected = storeStatusFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => onStoreStatusFilterChange(tab.id)}
                                    style={
                                        isSelected
                                            ? {
                                                backgroundColor:
                                                    'rgba(var(--store-accent-rgb, 106, 191, 69), 0.16)',
                                                color: 'var(--store-accent, #6abf45)',
                                            }
                                            : undefined
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                        isSelected
                                            ? ''
                                            : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="p-8 text-center text-sm text-slate-400">Loading stores...</div>
            ) : stores.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                    <p className="text-sm text-slate-400">
                        No stores match your current search or status filter.
                    </p>
                    {(storeSearch || storeStatusFilter !== 'all') && (
                        <button
                            type="button"
                            onClick={() => {
                                onStoreSearchChange('');
                                onStoreStatusFilterChange('all');
                            }}
                            style={{ color: 'var(--store-accent, #6abf45)' }}
                            className="text-xs font-bold hover:underline cursor-pointer"
                        >
                            Reset filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                        <tr>
                            <th className="pl-5 pr-2 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                                <input
                                    type="checkbox"
                                    checked={allSelectableChecked}
                                    disabled={selectableIds.length === 0}
                                    onChange={() => onToggleSelectAll?.(selectableIds)}
                                    aria-label="Select all stores"
                                    className="w-4 h-4 rounded accent-[#6abf45] cursor-pointer disabled:opacity-40"
                                />
                            </th>
                            <th className="px-3 py-3">ID</th>
                            <th className="px-5 py-3">Store &amp; Owner</th>
                            <th className="px-5 py-3">Storefront Slug</th>
                            <th className="px-5 py-3">Allowed Pages</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                        {stores.map((s) => {
                            const storeNumId = Number(s.id);
                            const isOwnerRoot = storeNumId === 1;
                            const isChecked = selectedSet.has(storeNumId);
                            const isPending = isPendingStoreActivation(s);
                            const pageCount = Array.isArray(s.allowed_pages)
                                ? s.allowed_pages.length
                                : ALL_STORE_PAGE_PATHS.length;
                            const rowAccent = s.brand_color || 'var(--store-accent, #6abf45)';

                            return (
                                <tr
                                    key={s.id}
                                    onClick={() => onSelectStore(s.id)}
                                    title="Click to inspect or edit store details"
                                    className={`group hover:bg-slate-800/45 transition-colors cursor-pointer ${
                                        isChecked ? 'bg-rose-950/15' : ''
                                    }`}
                                >
                                    <td
                                        className="pl-5 pr-2 py-3.5"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {isOwnerRoot ? (
                                            <span className="inline-block w-4" aria-hidden="true" />
                                        ) : (
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => onToggleSelectStore?.(storeNumId)}
                                                aria-label={`Select ${s.name}`}
                                                className="w-4 h-4 rounded accent-[#6abf45] cursor-pointer"
                                            />
                                        )}
                                    </td>
                                    <td className="px-3 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                                        #{s.id}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-9 h-9 rounded-xl bg-slate-800 border flex items-center justify-center text-xs font-black shrink-0 overflow-hidden"
                                                style={{
                                                    borderColor: `${rowAccent}55`,
                                                    color: rowAccent,
                                                }}
                                            >
                                                {s.logo_url ? (
                                                    <img
                                                        src={s.logo_url}
                                                        alt={s.name}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                ) : (
                                                    (s.name?.[0] || 'S').toUpperCase()
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-bold text-white transition-colors truncate">
                                                    {s.name}
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate">
                                                    {s.owner?.name || 'No owner'}{' '}
                                                    {s.owner?.email ? `• ${s.owner.email}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        {s.slug ? (
                                            <div className="inline-flex items-center gap-1.5">
                                                <span className="font-mono text-xs text-slate-300 bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                                                    {s.slug}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onCopyStoreUrl(s.slug);
                                                    }}
                                                    title="Copy storefront link"
                                                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                                >
                                                    {copiedStoreSlug === s.slug ? (
                                                        <Check
                                                            className="w-3.5 h-3.5"
                                                            style={{ color: 'var(--store-accent, #6abf45)' }}
                                                        />
                                                    ) : (
                                                        <Globe className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="text-slate-500">—</span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        {isOwnerRoot ? (
                                            <span
                                                style={{
                                                    backgroundColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                    borderColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                    color: 'var(--store-accent, #6abf45)',
                                                }}
                                                className="inline-flex items-center gap-1 text-xs font-bold border px-2.5 py-0.5 rounded-full"
                                            >
                                                All Modules (Root)
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg tabular-nums">
                                                <LayoutGrid
                                                    className="w-3.5 h-3.5"
                                                    style={{ color: 'var(--store-accent, #6abf45)' }}
                                                />
                                                <span>
                                                    {pageCount} / {ALL_STORE_PAGE_PATHS.length} pages
                                                </span>
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        {s.is_active ? (
                                            <span
                                                style={{
                                                    backgroundColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                                                    borderColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                    color: 'var(--store-accent, #6abf45)',
                                                }}
                                                className="inline-flex items-center gap-1 text-xs font-bold border px-2.5 py-0.5 rounded-full"
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                            </span>
                                        ) : isPending ? (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 rounded-full">
                                                <Clock className="w-3.5 h-3.5" /> Pending
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2.5 py-0.5 rounded-full">
                                                <XCircle className="w-3.5 h-3.5" /> Suspended
                                            </span>
                                        )}
                                    </td>
                                    <td
                                        className="px-5 py-3.5 text-right"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="inline-flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onSelectStore(s.id)}
                                                className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                                                title="View or edit store details"
                                            >
                                                <Eye
                                                    className="w-3.5 h-3.5"
                                                    style={{ color: 'var(--store-accent, #6abf45)' }}
                                                />
                                                <span className="hidden xl:inline">Details</span>
                                            </button>

                                            {isOwnerRoot ? (
                                                <span className="text-xs text-slate-500 font-semibold pl-1">
                                                    System Owner Store
                                                </span>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenEditPages(s)}
                                                        style={{ color: 'var(--store-accent, #6abf45)' }}
                                                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800/90 hover:bg-slate-700 transition-colors cursor-pointer"
                                                    >
                                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                                        <span>Edit Pages</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isTogglingStatus}
                                                        onClick={() =>
                                                            onToggleStatus({
                                                                id: s.id,
                                                                is_active: !s.is_active,
                                                            })
                                                        }
                                                        style={
                                                            !s.is_active
                                                                ? {
                                                                    backgroundColor:
                                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                                                                    borderColor:
                                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                                    color: 'var(--store-accent, #6abf45)',
                                                                }
                                                                : undefined
                                                        }
                                                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                                            s.is_active
                                                                ? 'border-slate-700 bg-slate-800/80 hover:bg-rose-950/60 hover:border-rose-800/60 text-slate-200 hover:text-rose-300'
                                                                : ''
                                                        }`}
                                                    >
                                                        {s.is_active ? 'Suspend' : 'Activate'}
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}