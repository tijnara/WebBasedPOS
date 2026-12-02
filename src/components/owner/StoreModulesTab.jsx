// src/components/owner/StoreModulesTab.jsx
import React from 'react';
import { SlidersHorizontal, Check, Lock } from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';
import { GROUPED_STORE_PAGES } from './ownerStoreUtils';
import { APPLE_GREEN_HEX } from './operatingHoursUtils';

export default function StoreModulesTab({
                                            store,
                                            allowedSet,
                                            isOwnerRoot = false,
                                            brandColor = APPLE_GREEN_HEX,
                                            onEditPages,
                                        }) {
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h4 style={{ color: brandColor }} className="text-xs font-black uppercase tracking-wider">
                        Enabled Workspace Modules ({allowedSet.size} of {ALL_STORE_PAGE_PATHS.length})
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Unchecked modules are hidden from the store&apos;s sidebar, mobile tab bar, and direct URLs.
                    </p>
                </div>

                {!isOwnerRoot && (
                    <button
                        type="button"
                        onClick={() => onEditPages(store)}
                        style={{ backgroundColor: brandColor }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer transition-opacity hover:opacity-90"
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Customize Allowed Pages</span>
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {GROUPED_STORE_PAGES.map(({ group, pages }) => (
                    <div
                        key={group}
                        className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2.5"
                    >
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                            {group}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {pages.map((p) => {
                                const enabled = allowedSet.has(p.path.toLowerCase());
                                return (
                                    <span
                                        key={p.path}
                                        title={p.path}
                                        style={
                                            enabled
                                                ? {
                                                    backgroundColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                    borderColor:
                                                        'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                                    color: brandColor,
                                                }
                                                : undefined
                                        }
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${
                                            enabled
                                                ? ''
                                                : 'bg-slate-900/60 text-slate-500 border-slate-800 line-through'
                                        }`}
                                    >
                                        {enabled ? (
                                            <Check className="w-3 h-3" style={{ color: brandColor }} />
                                        ) : (
                                            <Lock className="w-3 h-3 text-slate-600" />
                                        )}
                                        <span>{p.label}</span>
                                    </span>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}