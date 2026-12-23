// src/components/owner/RegisteredStoresDirectory.jsx
import React, { useMemo } from 'react';
import {
    Search,
    Check,
    Globe,
    LayoutGrid,
    CheckCircle2,
    XCircle,
    Eye,
    SlidersHorizontal,
    Trash2,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';

export default function RegisteredStoresDirectory({
                                                      stores = [],
                                                      isLoading = false,
                                                      storeSearch = '',
                                                      onStoreSearchChange,
                                                      storeStatusFilter = 'all',
                                                      onStoreStatusFilterChange,
                                                      onSelectStore,
                                                      onEditPages,
                                                      onToggleStatus,
                                                      isTogglingStatus = false,
                                                      onCopyStoreUrl,
                                                      copiedStoreSlug = null,
                                                      selectedStoreIds = [],
                                                      onToggleSelectStore,
                                                      onToggleSelectAll,
                                                      onDeleteSelected,
                                                      isDeleting = false,
                                                  }) {
    const selectableIds = useMemo(
        () => stores.map((s) => Number(s.id)).filter((id) => id > 1),
        [stores]
    );
    const allSelected =
        selectableIds.length > 0 &&
        selectableIds.every((id) => selectedStoreIds.includes(id));

    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 sm:px-6 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-white tabular-nums">
                        Registered Stores Directory ({stores.length})
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Click any store row to inspect its full details, credentials, staff, and enabled modules.
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {selectedStoreIds.length > 0 && typeof onDeleteSelected === 'function' && (
                        <button
                            type="button"
                            disabled={isDeleting}
                            onClick={onDeleteSelected}
                            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-800/70 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                                {isDeleting ? 'Deleting...' : `Delete (${selectedStoreIds.length})`}
                            </span>
                        </button>
                    )}

                    <div className="relative flex-1 sm:w-56">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={storeSearch}
                            onChange={(e) => onStoreSearchChange?.(e.target.value)}
                            placeholder="Search store, owner, or slug..."
                            className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'active', label: 'Active' },
                            { id: 'inactive', label: 'Pending / Inactive' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => onStoreStatusFilterChange?.(tab.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                    storeStatusFilter === tab.id
                                        ? 'bg-slate-800 text-white'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="p-8 text-center text-sm text-slate-400">Loading stores...</div>
            ) : stores.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                    No stores match your current search or status filter.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                        <tr>
                            <th className="pl-5 pr-2 py-3 w-10">
                                <input
                                    type="checkbox"
                                    checked={allSelected}
                                    disabled={selectableIds.length === 0}
                                    onChange={() => onToggleSelectAll?.(selectableIds)}
                                    aria-label="Select all stores"
                                    className="rounded border-slate-700 bg-slate-900 cursor-pointer"
                                />
                            </th>
                            <th className="px-3 py-3">ID</th>
                            <th className="px-4 py-3">Store &amp; Owner</th>
                            <th className="px-4 py-3">Storefront Slug</th>
                            <th className="px-4 py-3">Allowed Pages</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                        {stores.map((s) => {
                            const isOwnerRoot = Number(s.id) === 1;
                            const isChecked = selectedStoreIds.includes(Number(s.id));
                            const pageCount = Array.isArray(s.allowed_pages)
                                ? s.allowed_pages.length
                                : ALL_STORE_PAGE_PATHS.length;

                            return (
                                <tr
                                    key={s.id}
                                    onClick={() => onSelectStore(s.id)}
                                    title="Click to inspect full store details"
                                    className="group hover:bg-slate-800/50 transition-colors cursor-pointer"
                                >
                                    <td
                                        className="pl-5 pr-2 py-3.5"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="checkbox"
                                            disabled={isOwnerRoot}
                                            checked={isChecked}
                                            onChange={() => onToggleSelectStore?.(s.id)}
                                            aria-label={`Select ${s.name}`}
                                            className="rounded border-slate-700 bg-slate-900 disabled:opacity-30 cursor-pointer"
                                        />
                                    </td>
                                    <td className="px-3 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                                        #{s.id}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-black shrink-0 overflow-hidden"
                                                style={{
                                                    color: 'var(--store-accent, #6abf45)',
                                                    borderColor: s.brand_color
                                                        ? `${s.brand_color}55`
                                                        : undefined,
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
                                                <div className="font-bold text-white group-hover:opacity-90 transition-opacity truncate">
                                                    {s.name}
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate">
                                                    {s.owner?.name || 'No owner'}{' '}
                                                    {s.owner?.email ? `• ${s.owner.email}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5">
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
                                    <td className="px-4 py-3.5">
                                        {isOwnerRoot ? (
                                            <span
                                                style={{
                                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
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
                                    <td className="px-4 py-3.5">
                                        {s.is_active ? (
                                            <span
                                                style={{
                                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                    color: 'var(--store-accent, #6abf45)',
                                                }}
                                                className="inline-flex items-center gap-1 text-xs font-bold border px-2.5 py-0.5 rounded-full"
                                            >
                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                                                    <XCircle className="w-3.5 h-3.5" /> Pending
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
                                                title="View full store details"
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
                                                        onClick={() => onEditPages(s)}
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
                                                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.16)',
                                                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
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