// src/components/owner/AllowedPagesSelector.jsx
import React, { useMemo } from 'react';
import { Check, Lock } from 'lucide-react';
import { STORE_PAGE_PRESETS } from '../../hooks/useStores';
import { GROUPED_STORE_PAGES } from './ownerUtils';

export default function AllowedPagesSelector({ selectedPaths = [], onChange }) {
    const selectedSet = useMemo(() => {
        const set = new Set(selectedPaths);
        set.add('/pos');
        return set;
    }, [selectedPaths]);

    const handleTogglePath = (path, required) => {
        if (required) return;
        const next = new Set(selectedSet);
        if (next.has(path)) {
            next.delete(path);
        } else {
            next.add(path);
        }
        next.add('/pos');
        onChange(Array.from(next));
    };

    const handleToggleGroup = (groupPages) => {
        const toggleable = groupPages.filter((p) => !p.required);
        const allSelected = toggleable.every((p) => selectedSet.has(p.path));
        const next = new Set(selectedSet);

        if (allSelected) {
            toggleable.forEach((p) => next.delete(p.path));
        } else {
            toggleable.forEach((p) => next.add(p.path));
        }
        next.add('/pos');
        onChange(Array.from(next));
    };

    const applyPreset = (presetPaths) => {
        const next = new Set(presetPaths);
        next.add('/pos');
        onChange(Array.from(next));
    };

    const activePresetKey = useMemo(() => {
        for (const [key, preset] of Object.entries(STORE_PAGE_PRESETS)) {
            if (
                preset.paths.length === selectedSet.size &&
                preset.paths.every((p) => selectedSet.has(p))
            ) {
                return key;
            }
        }
        return null;
    }, [selectedSet]);

    return (
        <div className="space-y-4">
            {/* Quick Plan Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.entries(STORE_PAGE_PRESETS).map(([key, preset]) => {
                    const isCurrent = activePresetKey === key;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => applyPreset(preset.paths)}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                isCurrent
                                    ? 'bg-lime-500/15 border-lime-400/60 text-white shadow-sm'
                                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-white">{preset.label}</span>
                                <span
                                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                                        isCurrent
                                            ? 'bg-lime-400 text-slate-950'
                                            : 'bg-slate-800 text-slate-400'
                                    }`}
                                >
                                    {preset.paths.length} pages
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                {preset.description}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* Grouped Page Checkboxes */}
            <div className="space-y-3">
                {GROUPED_STORE_PAGES.map(({ group, pages }) => {
                    const toggleable = pages.filter((p) => !p.required);
                    const allChecked =
                        toggleable.length > 0 && toggleable.every((p) => selectedSet.has(p.path));

                    return (
                        <div
                            key={group}
                            className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-2.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    {group}
                                </span>
                                {toggleable.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleGroup(pages)}
                                        className="text-[11px] font-bold text-lime-400 hover:text-lime-300 cursor-pointer"
                                    >
                                        {allChecked ? 'Deselect Group' : 'Select Group'}
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {pages.map((page) => {
                                    const checked = selectedSet.has(page.path);
                                    return (
                                        <label
                                            key={page.path}
                                            onClick={() => handleTogglePath(page.path, page.required)}
                                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-all select-none ${
                                                page.required
                                                    ? 'bg-lime-500/10 border-lime-500/30 text-lime-300 cursor-not-allowed'
                                                    : checked
                                                        ? 'bg-slate-900 border-lime-500/40 text-white cursor-pointer hover:border-lime-400'
                                                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400 cursor-pointer hover:border-slate-700 hover:text-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                    className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                                        checked
                                                            ? 'bg-lime-500 border-lime-400 text-slate-950'
                                                            : 'bg-slate-950 border-slate-700 text-transparent'
                                                    }`}
                                                >
                                                    <Check className="w-3 h-3 stroke-[3]" />
                                                </span>
                                                <div className="min-w-0">
                                                    <span className="font-bold block truncate">{page.label}</span>
                                                    <span className="text-[10px] font-mono text-slate-500 block truncate">
                                                        {page.path}
                                                    </span>
                                                </div>
                                            </div>

                                            {page.required && (
                                                <span
                                                    title="Required default workspace"
                                                    className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-lime-500/20 text-lime-300 shrink-0"
                                                >
                                                    <Lock className="w-2.5 h-2.5" /> Core
                                                </span>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}