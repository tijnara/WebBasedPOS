// src/components/owner/AllowedPagesSelector.jsx
import React, { useMemo } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { STORE_PAGE_PRESETS } from '../../hooks/useStores';
import { GROUPED_STORE_PAGES } from './ownerStoreUtils';

export default function AllowedPagesSelector({
                                                 selectedPaths = [],
                                                 onChange,
                                                 onPresetSelect,
                                             }) {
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

    const applyPreset = (presetKey, preset) => {
        const next = new Set(preset.paths);
        next.add('/pos');
        const normalizedPaths = Array.from(next);
        onChange(normalizedPaths);
        if (typeof onPresetSelect === 'function') {
            onPresetSelect(presetKey, preset, normalizedPaths);
        }
    };

    const activePresetKey = useMemo(() => {
        for (const [key, preset] of Object.entries(STORE_PAGE_PRESETS)) {
            const presetSet = new Set(preset.paths);
            presetSet.add('/pos');
            if (
                presetSet.size === selectedSet.size &&
                Array.from(presetSet).every((p) => selectedSet.has(p))
            ) {
                return key;
            }
        }
        return null;
    }, [selectedSet]);

    const presetEntries = Object.entries(STORE_PAGE_PRESETS);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {presetEntries.map(([key, preset]) => {
                    const isCurrent = activePresetKey === key;
                    const quota = preset.dailyScanLimit ?? 100;
                    const scanLabel = `${quota} scan${quota === 1 ? '' : 's'}/day`;

                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => applyPreset(key, preset)}
                            style={
                                isCurrent
                                    ? {
                                        backgroundColor:
                                            'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                        borderColor: 'var(--store-accent, #6abf45)',
                                    }
                                    : undefined
                            }
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                                isCurrent
                                    ? 'text-white shadow-sm'
                                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                        >
                            <div>
                                <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-xs font-black text-white flex items-center gap-1">
                                        {key === 'free' && (
                                            <Sparkles
                                                className="w-3 h-3 shrink-0"
                                                style={{ color: 'var(--store-accent, #6abf45)' }}
                                            />
                                        )}
                                        <span>{preset.label}</span>
                                    </span>
                                    <span
                                        style={
                                            isCurrent
                                                ? { backgroundColor: 'var(--store-accent, #6abf45)' }
                                                : undefined
                                        }
                                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                                            isCurrent
                                                ? 'text-slate-950'
                                                : 'bg-slate-800 text-slate-400'
                                        }`}
                                    >
                                        {preset.paths.length} pages
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                    {preset.description}
                                </p>
                            </div>

                            <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono font-bold text-slate-300">
                                <span>Scan Quota:</span>
                                <span style={{ color: 'var(--store-accent, #6abf45)' }}>
                                    {scanLabel}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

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
                                        style={{ color: 'var(--store-accent, #6abf45)' }}
                                        className="text-[11px] font-bold hover:opacity-85 cursor-pointer"
                                    >
                                        {allChecked ? 'Deselect Group' : 'Select Group'}
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {pages.map((page) => {
                                    const checked = selectedSet.has(page.path);
                                    return (
                                        <button
                                            key={page.path}
                                            type="button"
                                            role="checkbox"
                                            aria-checked={checked}
                                            disabled={Boolean(page.required)}
                                            onClick={() => handleTogglePath(page.path, page.required)}
                                            style={
                                                page.required
                                                    ? {
                                                        backgroundColor:
                                                            'rgba(var(--store-accent-rgb, 106, 191, 69), 0.12)',
                                                        borderColor:
                                                            'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                                        color: 'var(--store-accent, #6abf45)',
                                                    }
                                                    : checked
                                                        ? {
                                                            borderColor:
                                                                'rgba(var(--store-accent-rgb, 106, 191, 69), 0.45)',
                                                        }
                                                        : undefined
                                            }
                                            className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-all select-none ${
                                                page.required
                                                    ? 'cursor-not-allowed opacity-100'
                                                    : checked
                                                        ? 'bg-slate-900 text-white cursor-pointer'
                                                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400 cursor-pointer hover:border-slate-700 hover:text-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                    style={
                                                        checked
                                                            ? {
                                                                backgroundColor:
                                                                    'var(--store-accent, #6abf45)',
                                                                borderColor:
                                                                    'var(--store-accent, #6abf45)',
                                                            }
                                                            : undefined
                                                    }
                                                    className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                                        checked
                                                            ? 'text-slate-950'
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
                                                    style={{
                                                        backgroundColor:
                                                            'rgba(var(--store-accent-rgb, 106, 191, 69), 0.2)',
                                                        color: 'var(--store-accent, #6abf45)',
                                                    }}
                                                    className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0"
                                                >
                                                    <Lock className="w-2.5 h-2.5" /> Core
                                                </span>
                                            )}
                                        </button>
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