// src/components/owner/RegisteredStoresDirectory.jsx
import React, { useState, useMemo } from 'react';
import {
    Search,
    Check,
    Globe,
    LayoutGrid,
    CheckCircle2,
    XCircle,
    Eye,
    SlidersHorizontal,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';

export default function RegisteredStoresDirectory({
                                                      stores = [],
                                                      isLoading = false,
                                                      onSelectStore,
                                                      onEditPages,
                                                      onToggleStatus,
                                                      isTogglingStatus = false,
                                                      onCopyStoreUrl,
                                                      copiedStoreSlug = null,
                                                  }) {
    const [storeSearch, setStoreSearch] = useState('');
    const [storeStatusFilter, setStoreStatusFilter] = useState('all');

    const filteredStores = useMemo(() => {
        const q = storeSearch.trim().toLowerCase();
        return stores.filter((s) => {
            const matchesStatus =
                storeStatusFilter === 'all'
                    ? true
                    : storeStatusFilter === 'active'
                        ? Boolean(s.is_active)
                        : !s.is_active;
            const matchesQuery =
                !q ||
                String(s.name || '').toLowerCase().includes(q) ||
                String(s.slug || '').toLowerCase().includes(q) ||
                String(s.owner?.name || '').toLowerCase().includes(q) ||
                String(s.owner?.email || '').toLowerCase().includes(q) ||
                String(s.id || '').includes(q);
            return matchesStatus && matchesQuery;
        });
    }, [stores, storeSearch, storeStatusFilter]);

    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 sm:px-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                        Registered Stores Directory ({filteredStores.length})
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Click any store row to inspect its full details, credentials, staff, and enabled modules.
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative flex-1 sm:w-56">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={storeSearch}
                            onChange={(e) => setStoreSearch(e.target.value)}
                            placeholder="Search store, owner, or slug..."
                            className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'active', label: 'Active' },
                            { id: 'inactive', label: 'Inactive' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStoreStatusFilter(tab.id)}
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
            ) : filteredStores.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                    No stores match your current search or status filter.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                        <tr>
                            <th className="px-5 py-3">ID</th>
                            <th className="px-5 py-3">Store &amp; Owner</th>
                            <th className="px-5 py-3">Storefront Slug</th>
                            <th className="px-5 py-3">Allowed Pages</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                        {filteredStores.map((s) => {
                            const isOwnerRoot = Number(s.id) === 1;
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
                                    <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                                        #{s.id}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-black text-lime-400 shrink-0 overflow-hidden"
                                                style={
                                                    s.brand_color
                                                        ? { borderColor: `${s.brand_color}55` }
                                                        : undefined
                                                }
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
                                                <div className="font-bold text-white group-hover:text-lime-400 transition-colors truncate">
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
                                                        <Check className="w-3.5 h-3.5 text-lime-400" />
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
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-lime-300 bg-lime-500/10 border border-lime-500/20 px-2.5 py-0.5 rounded-full">
                                                    All Modules (Root)
                                                </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg">
                                                    <LayoutGrid className="w-3.5 h-3.5 text-lime-400" />
                                                    <span>
                                                        {pageCount} / {ALL_STORE_PAGE_PATHS.length} pages
                                                    </span>
                                                </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        {s.is_active ? (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-lime-400 bg-lime-500/15 border border-lime-500/25 px-2.5 py-0.5 rounded-full">
                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2.5 py-0.5 rounded-full">
                                                    <XCircle className="w-3.5 h-3.5" /> Inactive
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
                                                <Eye className="w-3.5 h-3.5 text-lime-400" />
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
                                                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-lime-400 transition-colors cursor-pointer"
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
                                                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                                            s.is_active
                                                                ? 'border-slate-700 bg-slate-800/80 hover:bg-rose-950/60 hover:border-rose-800/60 text-slate-200 hover:text-rose-300'
                                                                : 'border-lime-500/30 bg-lime-500/15 hover:bg-lime-500/25 text-lime-400'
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