// src/components/owner/LiveStorefrontPreview.jsx
import React, { useState, useMemo } from 'react';
import {
    Building2,
    RotateCcw,
    Clock,
    Sparkles,
    MapPin,
    LayoutGrid,
    CheckCircle2,
    Circle,
    Monitor,
    Smartphone,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';

function isLightHex(hex) {
    const clean = String(hex || '').trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return true;
    const r = parseInt(clean.slice(1, 3), 16) / 255;
    const g = parseInt(clean.slice(3, 5), 16) / 255;
    const b = parseInt(clean.slice(5, 7), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.45;
}

export default function LiveStorefrontPreview({
                                                  form,
                                                  activePreviewSrc,
                                                  safeBrandColor,
                                                  previewError,
                                                  setPreviewError,
                                                  previewStoreName,
                                                  previewHeroTitle,
                                                  previewTagline,
                                                  previewAbout,
                                                  isCreating,
                                                  onResetForm,
                                              }) {
    const [viewportMode, setViewportMode] = useState('desktop');

    const enabledPagesCount = Array.isArray(form?.allowedPages)
        ? form.allowedPages.length
        : ALL_STORE_PAGE_PATHS.length;

    const checklist = useMemo(
        () => [
            {
                label: 'Store Name & Slug',
                done: Boolean(form?.storeName?.trim() && form?.slug?.trim()),
            },
            {
                label: 'Owner Name',
                done: Boolean(form?.adminName?.trim()),
            },
            {
                label: 'Owner Email',
                done: Boolean(form?.adminEmail?.trim()),
            },
            {
                label: 'Initial Password',
                done: Boolean(form?.adminPassword),
            },
        ],
        [form?.storeName, form?.slug, form?.adminName, form?.adminEmail, form?.adminPassword]
    );

    const completedCount = checklist.filter((item) => item.done).length;
    const isAllReady = completedCount === checklist.length;
    const ctaTextClass = isLightHex(safeBrandColor) ? 'text-slate-950' : 'text-white';

    return (
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 min-w-0">
                        <Sparkles
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: 'var(--store-accent, #6abf45)' }}
                        />
                        <span className="truncate">Live Storefront Preview</span>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewportMode('desktop')}
                            title="Desktop preview"
                            aria-label="Desktop preview"
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                                viewportMode === 'desktop'
                                    ? 'bg-slate-800 text-white'
                                    : 'text-slate-500 hover:text-slate-300'
                            }`}
                        >
                            <Monitor className="w-3 h-3" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewportMode('mobile')}
                            title="Mobile preview"
                            aria-label="Mobile preview"
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                                viewportMode === 'mobile'
                                    ? 'bg-slate-800 text-white'
                                    : 'text-slate-500 hover:text-slate-300'
                            }`}
                        >
                            <Smartphone className="w-3 h-3" />
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-5 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
                    <div
                        className={`mx-auto transition-all duration-300 space-y-4 ${
                            viewportMode === 'mobile'
                                ? 'max-w-[270px] rounded-2xl border border-slate-800/90 bg-slate-950/60 p-3.5'
                                : 'w-full'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                            <span className="truncate">
                                {form?.slug ? `/?store=${form.slug}` : '/?store=slug'}
                            </span>
                            <span
                                style={{
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    color: 'var(--store-accent, #6abf45)',
                                }}
                                className="px-1.5 py-0.5 rounded font-sans font-bold uppercase tracking-wider shrink-0"
                            >
                                Live
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            <div
                                className="w-12 h-12 rounded-2xl bg-slate-900 border flex items-center justify-center overflow-hidden shrink-0 shadow-md"
                                style={{ borderColor: `${safeBrandColor}55` }}
                            >
                                {previewError ? (
                                    <span
                                        className="text-base font-black"
                                        style={{ color: safeBrandColor }}
                                    >
                                        {(previewStoreName[0] || 'G').toUpperCase()}
                                    </span>
                                ) : (
                                    <img
                                        src={activePreviewSrc}
                                        alt="Store Logo"
                                        onError={() => setPreviewError(true)}
                                        className="w-9 h-9 object-contain"
                                    />
                                )}
                            </div>
                            <div className="min-w-0">
                                <span
                                    className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 truncate max-w-full"
                                    style={{
                                        backgroundColor: `${safeBrandColor}22`,
                                        color: safeBrandColor,
                                    }}
                                >
                                    {previewTagline}
                                </span>
                                <h3 className="text-sm font-black text-white truncate">
                                    {previewStoreName}
                                </h3>
                            </div>
                        </div>

                        <div className="space-y-2 pt-1">
                            <h4 className="text-base font-black text-white leading-snug">
                                {previewHeroTitle}
                            </h4>
                            <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                                {previewAbout}
                            </p>
                        </div>

                        <div className="pt-2 space-y-1.5 text-[11px] text-slate-400 border-t border-slate-800/80">
                            {form?.physicalAddress && (
                                <div className="flex items-center gap-1.5 truncate">
                                    <MapPin
                                        className="w-3.5 h-3.5 shrink-0"
                                        style={{ color: safeBrandColor }}
                                    />
                                    <span className="truncate">{form.physicalAddress}</span>
                                </div>
                            )}
                            <div className="flex items-start gap-1.5">
                                <Clock
                                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                    style={{ color: safeBrandColor }}
                                />
                                <span className="line-clamp-2">{form?.businessHours}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <LayoutGrid
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: safeBrandColor }}
                                />
                                <span className="tabular-nums">
                                    {enabledPagesCount} of {ALL_STORE_PAGE_PATHS.length} workspace modules enabled
                                </span>
                            </div>
                        </div>

                        <div className="pt-1">
                            <div
                                className={`w-full py-2 rounded-xl text-center text-xs font-black ${ctaTextClass} shadow-md select-none`}
                                style={{ backgroundColor: safeBrandColor }}
                            >
                                Order Water Delivery
                            </div>
                        </div>
                    </div>
                </div>

                {/* Required Setup Checklist + Submit */}
                <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3">
                    <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800/90 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-300">Required Credentials</span>
                            <span
                                style={{ color: 'var(--store-accent, #6abf45)' }}
                                className="font-mono tabular-nums"
                            >
                                {completedCount}/{checklist.length} ready
                            </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                    width: `${(completedCount / checklist.length) * 100}%`,
                                    backgroundColor: 'var(--store-accent, #6abf45)',
                                }}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            {checklist.map((item) => (
                                <div
                                    key={item.label}
                                    className={`flex items-center gap-1.5 text-[11px] truncate ${
                                        item.done ? 'text-slate-200 font-semibold' : 'text-slate-500'
                                    }`}
                                >
                                    {item.done ? (
                                        <CheckCircle2
                                            className="w-3.5 h-3.5 shrink-0"
                                            style={{ color: 'var(--store-accent, #6abf45)' }}
                                        />
                                    ) : (
                                        <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                    )}
                                    <span className="truncate">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isCreating}
                        style={{
                            backgroundColor: 'var(--store-accent, #6abf45)',
                            boxShadow: isAllReady
                                ? '0 10px 25px -6px rgba(var(--store-accent-rgb, 106, 191, 69), 0.45)'
                                : undefined,
                        }}
                        className={`w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl hover:opacity-95 disabled:opacity-50 ${ctaTextClass} font-black text-sm transition-all active:scale-[0.99] cursor-pointer`}
                    >
                        <Building2 className="w-4 h-4" />
                        <span>
                            {isCreating ? 'Provisioning Store...' : 'Create Store & Owner'}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={onResetForm}
                        disabled={isCreating}
                        className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700/80 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Form</span>
                    </button>
                </div>
            </div>
        </aside>
    );
}