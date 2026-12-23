// src/components/owner/StoreBrandingSection.jsx
import React from 'react';
import { Upload, RotateCcw } from 'lucide-react';
import { ACCENT_PRESETS } from './ownerStoreUtils';

const inputClass =
    'w-full h-10 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-700/30 transition-all';

export default function StoreBrandingSection({
                                                 form,
                                                 setForm,
                                                 fileInputRef,
                                                 activePreviewSrc,
                                                 safeBrandColor,
                                                 previewError,
                                                 setPreviewError,
                                                 uploadStatus,
                                                 setUploadStatus,
                                                 onLogoFileChange,
                                             }) {
    const rawLogo = String(form?.logoUrl || '');
    const isDataLogo = rawLogo.startsWith('data:image/');
    const normalizedColor = String(form?.brandColor || '').toLowerCase();

    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-800/90 pb-4">
                <span
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                        color: 'var(--store-accent, #6abf45)',
                    }}
                    className="w-7 h-7 rounded-lg border font-black text-xs flex items-center justify-center shrink-0"
                >
                    2
                </span>
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                        Storefront Branding &amp; Landing Details
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Customize the store logo, accent palette, hero copy, and station address.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">
                        Store Logo (Auto-Crops to 512×512 or Paste URL)
                    </label>
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                            {previewError ? (
                                <span
                                    style={{ color: 'var(--store-accent, #6abf45)' }}
                                    className="text-sm font-black"
                                >
                                    {(form.storeName?.[0] || 'G').toUpperCase()}
                                </span>
                            ) : (
                                <img
                                    src={activePreviewSrc}
                                    alt="Logo Preview"
                                    onError={() => setPreviewError(true)}
                                    className="w-8 h-8 object-contain block"
                                />
                            )}
                        </div>

                        <input
                            type="text"
                            autoComplete="off"
                            placeholder="Paste logo URL or upload..."
                            value={isDataLogo ? 'Uploaded square logo (512×512 PNG)' : rawLogo}
                            readOnly={isDataLogo}
                            onChange={(e) =>
                                setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                            }
                            className={`${inputClass} flex-1 min-w-0`}
                        />

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={onLogoFileChange}
                            className="hidden"
                        />

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            style={{ color: 'var(--store-accent, #6abf45)' }}
                            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold border border-slate-700 transition-colors shrink-0 cursor-pointer"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload</span>
                        </button>

                        {rawLogo.trim() && (
                            <button
                                type="button"
                                onClick={() => {
                                    setForm((prev) => ({ ...prev, logoUrl: '' }));
                                    setUploadStatus('');
                                }}
                                title="Reset Logo"
                                className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                    {uploadStatus && (
                        <p
                            style={{ color: 'var(--store-accent, #6abf45)' }}
                            className="text-[11px] font-medium"
                        >
                            {uploadStatus}
                        </p>
                    )}
                </div>

                <div className="md:col-span-5 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">
                        Owner Accent Color
                    </label>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={safeBrandColor}
                            onChange={(e) =>
                                setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                            }
                            className="h-10 w-11 rounded-xl bg-slate-950 border border-slate-800 p-1 cursor-pointer shrink-0"
                        />
                        <input
                            type="text"
                            value={rawLogo ? form.brandColor : form.brandColor}
                            onChange={(e) =>
                                setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                            }
                            className={`${inputClass} font-mono`}
                        />
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                        {ACCENT_PRESETS.map((preset) => (
                            <button
                                key={preset.hex}
                                type="button"
                                title={preset.label}
                                onClick={() =>
                                    setForm((prev) => ({ ...prev, brandColor: preset.hex }))
                                }
                                style={{ backgroundColor: preset.hex }}
                                className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                                    normalizedColor === preset.hex.toLowerCase()
                                        ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                                        : 'opacity-75 hover:opacity-100'
                                }`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Hero Tagline
                    </label>
                    <input
                        type="text"
                        autoComplete="off"
                        placeholder="e.g. Always Fresh, Cold & Pure"
                        value={form.heroTagline}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, heroTagline: e.target.value }))
                        }
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Hero Title
                    </label>
                    <input
                        type="text"
                        autoComplete="off"
                        placeholder="Defaults to Store Name Management System"
                        value={form.heroTitle}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, heroTitle: e.target.value }))
                        }
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Physical Address
                    </label>
                    <input
                        type="text"
                        autoComplete="off"
                        placeholder="e.g. Antipolo City, Rizal"
                        value={form.physicalAddress}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, physicalAddress: e.target.value }))
                        }
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Facebook Page URL
                    </label>
                    <input
                        type="text"
                        autoComplete="off"
                        placeholder="https://facebook.com/..."
                        value={form.facebookLink}
                        onChange={(e) =>
                            setForm((prev) => ({ ...prev, facebookLink: e.target.value }))
                        }
                        className={inputClass}
                    />
                </div>

                <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Hero Subtitle / About Summary
                    </label>
                    <textarea
                        rows={2}
                        placeholder="Short description shown on the store's landing and about page..."
                        value={form.aboutContent}
                        onChange={(e) =>
                            setForm((prev) => ({
                                ...prev,
                                aboutContent: e.target.value,
                                heroSubtitle: e.target.value,
                            }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-700/30 transition-all"
                    />
                </div>
            </div>
        </section>
    );
}