// src/components/register-store/RegisterStoreForm.jsx
import React from 'react';
import { Building2, ShieldCheck, Palette, PlayCircle } from 'lucide-react';
import { FREE_TIER_ALLOWED_PATHS, FREE_TIER_DAILY_SCAN_LIMIT } from '../../hooks/useStores';
import { BRAND_PRESETS } from './registerStoreHelpers';

export default function RegisterStoreForm({
                                              form,
                                              previewSlug,
                                              errorMsg,
                                              autofillInputClass,
                                              submitting,
                                              launchingDemo,
                                              onSubmit,
                                              onLaunchDemo,
                                              onNameChange,
                                              onSlugChange,
                                              onFieldChange,
                                              onFieldFocus,
                                              onFieldBlur,
                                              onColorSelect,
                                          }) {
    return (
        <form onSubmit={onSubmit} className="space-y-4">
            {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-semibold">
                    {errorMsg}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Store / Business Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        placeholder="e.g. ClearSpring Water Hub"
                        value={form.storeName}
                        onChange={onNameChange}
                        onFocus={() => onFieldFocus('storeName')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Store URL Slug <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        placeholder="e.g. clearspring-water-hub"
                        value={form.slug}
                        onChange={onSlugChange}
                        onFocus={() => onFieldFocus('slug')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                    <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-300 font-mono truncate">
                        Login URL: /?store={previewSlug}
                    </p>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Owner / Admin Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        placeholder="e.g. Maria Santos"
                        value={form.adminName}
                        onChange={(e) => onFieldChange('adminName', e.target.value)}
                        onFocus={() => onFieldFocus('adminName')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Phone Number
                    </label>
                    <input
                        type="text"
                        placeholder="e.g. 0917 123 4567"
                        value={form.phone}
                        onChange={(e) => onFieldChange('phone', e.target.value)}
                        onFocus={() => onFieldFocus('phone')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Admin Email (Login) <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="email"
                        autoComplete="email"
                        required
                        placeholder="owner@business.com"
                        value={form.email}
                        onChange={(e) => onFieldChange('email', e.target.value)}
                        onFocus={() => onFieldFocus('email')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Password <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={6}
                        placeholder="At least 6 characters"
                        value={form.password}
                        onChange={(e) => onFieldChange('password', e.target.value)}
                        onFocus={() => onFieldFocus('password')}
                        onBlur={onFieldBlur}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                    />
                </div>
            </div>

            <div className="pt-1">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                    <Palette className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300" />
                    <span>Workstation Brand Accent Color</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                    {BRAND_PRESETS.map((preset) => {
                        const active = form.brandColor.toLowerCase() === preset.hex.toLowerCase();
                        return (
                            <button
                                key={preset.hex}
                                type="button"
                                title={preset.name}
                                onClick={() => onColorSelect(preset.hex, preset.name)}
                                style={{ backgroundColor: preset.hex }}
                                className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                                    active
                                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#0e1320]'
                                        : 'opacity-80 hover:opacity-100'
                                }`}
                            />
                        );
                    })}

                    <label
                        title="Custom Hex Color"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 cursor-pointer ml-1"
                    >
                        <input
                            type="color"
                            value={form.brandColor}
                            onChange={(e) => onColorSelect(e.target.value)}
                            className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                        />
                        <span>{form.brandColor.toUpperCase()}</span>
                    </label>
                </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-300 pt-1">
                <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: form.brandColor }} />
                <span>
                    Free Tier ({FREE_TIER_DAILY_SCAN_LIMIT} scan/day • {FREE_TIER_ALLOWED_PATHS.length} pages). Approval takes less than 24 hours.
                </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-0.5">
                <button
                    type="submit"
                    disabled={submitting || launchingDemo}
                    style={{
                        backgroundColor: form.brandColor,
                        boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                    }}
                    className="flex-1 py-3 px-4 rounded-xl disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                >
                    <Building2 className="w-4 h-4" />
                    <span>{submitting ? 'Submitting Store Application...' : 'Submit Free Tier Store'}</span>
                </button>

                <button
                    type="button"
                    disabled={submitting || launchingDemo}
                    onClick={onLaunchDemo}
                    className="py-3 px-4 rounded-xl disabled:opacity-50 bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 text-slate-800 dark:text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
                >
                    <PlayCircle className="w-4 h-4 shrink-0" style={{ color: form.brandColor }} />
                    <span>{launchingDemo ? 'Opening Home...' : 'Try Demo'}</span>
                </button>
            </div>
        </form>
    );
}