// src/components/owner/StoreLivePreviewSidebar.jsx
import React from 'react';
import {
    Sparkles,
    MapPin,
    Clock,
    LayoutGrid,
    Building2,
    RotateCcw,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';

export default function StoreLivePreviewSidebar({
                                                    form,
                                                    previewError,
                                                    setPreviewError,
                                                    isSubmitting,
                                                    onResetForm,
                                                }) {
    const activePreviewSrc = form.logoUrl?.trim() || '/logo-square.png';
    const safeBrandColor = /^#[0-9A-Fa-f]{6}$/.test(form.brandColor) ? form.brandColor : '#6abf45';
    const previewStoreName = form.storeName.trim() || 'Your New Store';
    const previewHeroTitle = form.heroTitle.trim() || `${previewStoreName} Management System`;
    const previewTagline = form.heroTagline.trim() || 'Always Fresh, Cold & Pure';
    const previewAbout =
        form.aboutContent.trim() ||
        'Commercial purified drinking water, container sanitization, and reliable doorstep delivery.';

    return (
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                        <span>Live Storefront Preview</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                        {form.slug ? `/?store=${form.slug}` : '/?store=slug'}
                    </span>
                </div>

                <div className="p-5 space-y-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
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
                                className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1"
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
                        {form.physicalAddress && (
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
                            <span className="line-clamp-2">{form.businessHours}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <LayoutGrid
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: safeBrandColor }}
                            />
                            <span>
                                {form.allowedPages.length} of {ALL_STORE_PAGE_PATHS.length} workspace modules enabled
                            </span>
                        </div>
                    </div>

                    <div className="pt-1">
                        <div
                            className="w-full py-2 rounded-xl text-center text-xs font-black text-slate-950 shadow-md select-none"
                            style={{ backgroundColor: safeBrandColor }}
                        >
                            Order Water Delivery
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-2.5">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-lime-500/10 transition-all active:scale-[0.99] cursor-pointer"
                    >
                        <Building2 className="w-4 h-4" />
                        <span>
                            {isSubmitting ? 'Provisioning Store...' : 'Create Store & Owner'}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={onResetForm}
                        disabled={isSubmitting}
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