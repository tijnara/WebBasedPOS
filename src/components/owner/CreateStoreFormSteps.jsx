// src/components/owner/CreateStoreFormSteps.jsx
import React, { useRef, useState } from 'react';
import {
    KeyRound,
    Copy,
    Check,
    Eye,
    EyeOff,
    Upload,
    RotateCcw,
    Clock,
    LayoutGrid,
} from 'lucide-react';
import { ALL_STORE_PAGE_PATHS } from '../../hooks/useStores';
import AllowedPagesSelector from './AllowedPagesSelector';
import {
    OWNER_INPUT_CLASS,
    ACCENT_PRESETS,
    DAYS_OF_WEEK,
    TIME_OPTIONS,
    sanitizeSlug,
    generateStrongPassword,
    resizeImageToSquareLogo,
} from './ownerUtils';

export default function CreateStoreFormSteps({
                                                 form,
                                                 setForm,
                                                 schedule,
                                                 onDayFieldChange,
                                                 onApplyMonToSat,
                                                 onCopyDayToAll,
                                                 slugManuallyEdited,
                                                 setSlugManuallyEdited,
                                                 previewError,
                                                 setPreviewError,
                                                 uploadStatus,
                                                 setUploadStatus,
                                             }) {
    const fileInputRef = useRef(null);
    const [showPassword, setShowPassword] = useState(false);
    const [copiedPassword, setCopiedPassword] = useState(false);

    const activePreviewSrc = form.logoUrl?.trim() || '/logo-square.png';
    const safeBrandColor = /^#[0-9A-Fa-f]{6}$/.test(form.brandColor) ? form.brandColor : '#6abf45';

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        setForm((prev) => ({
            ...prev,
            storeName,
            slug: slugManuallyEdited ? prev.slug : sanitizeSlug(storeName),
        }));
    };

    const handleSlugChange = (e) => {
        const rawVal = e.target.value;
        setSlugManuallyEdited(Boolean(rawVal.trim()));
        setForm((prev) => ({ ...prev, slug: sanitizeSlug(rawVal) }));
    };

    const handleGeneratePassword = () => {
        const pwd = generateStrongPassword(12);
        setForm((prev) => ({ ...prev, adminPassword: pwd }));
        setShowPassword(true);
    };

    const handleCopyPassword = () => {
        if (!form.adminPassword) return;
        navigator.clipboard.writeText(form.adminPassword);
        setCopiedPassword(true);
        setTimeout(() => setCopiedPassword(false), 2000);
    };

    const handleLogoFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadStatus('');
        try {
            const resizedDataUrl = await resizeImageToSquareLogo(file, 512);
            setForm((prev) => ({ ...prev, logoUrl: resizedDataUrl }));
            setPreviewError(false);
            setUploadStatus(`Auto-sized "${file.name}" to 512×512 PNG`);
        } catch (err) {
            setUploadStatus(err.message || 'Could not process image.');
        } finally {
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    return (
        <div className="lg:col-span-8 space-y-6">
            {/* STEP 1: Store & Owner Credentials */}
            <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                            1
                        </span>
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-white">
                                Store Identity &amp; Owner Credentials
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Creates the isolated store workspace and its primary administrator login.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">
                            Store / Business Name <span className="text-rose-400">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            autoComplete="off"
                            placeholder="e.g. Antipolo Pure Water"
                            value={form.storeName}
                            onChange={handleNameChange}
                            className={OWNER_INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-300">
                                Store Slug <span className="text-rose-400">*</span>
                            </label>
                            {slugManuallyEdited && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSlugManuallyEdited(false);
                                        setForm((prev) => ({
                                            ...prev,
                                            slug: sanitizeSlug(prev.storeName),
                                        }));
                                    }}
                                    className="text-[10px] font-bold text-lime-400 hover:underline cursor-pointer"
                                >
                                    Auto-sync from name
                                </button>
                            )}
                        </div>
                        <div className="flex items-center h-10 rounded-xl bg-slate-950/80 border border-slate-800 focus-within:border-lime-400 focus-within:ring-2 focus-within:ring-lime-400/15 overflow-hidden transition-all">
                            <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500 select-none shrink-0">
                                /?store=
                            </span>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                placeholder="antipolo-pure-water"
                                value={form.slug}
                                onChange={handleSlugChange}
                                className="w-full h-full pr-3 bg-transparent text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">
                            Store Owner Full Name <span className="text-rose-400">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            autoComplete="off"
                            placeholder="e.g. Carlo Mendoza"
                            value={form.adminName}
                            onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                            className={OWNER_INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">
                            Contact Number
                        </label>
                        <input
                            type="text"
                            autoComplete="off"
                            placeholder="e.g. 0917 555 0199"
                            value={form.phone}
                            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                            className={OWNER_INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">
                            Owner Login Email <span className="text-rose-400">*</span>
                        </label>
                        <input
                            type="email"
                            required
                            autoComplete="new-email"
                            placeholder="newowner@store.com"
                            value={form.adminEmail}
                            onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                            className={OWNER_INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-300">
                                Initial Password <span className="text-rose-400">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={handleGeneratePassword}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-400 hover:text-lime-300 cursor-pointer"
                            >
                                <KeyRound className="w-3 h-3" />
                                <span>Generate Strong</span>
                            </button>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                placeholder="Set initial password"
                                value={form.adminPassword}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, adminPassword: e.target.value }))
                                }
                                className={`${OWNER_INPUT_CLASS} pr-16 font-mono`}
                            />
                            <div className="absolute right-2 flex items-center gap-0.5">
                                {form.adminPassword && (
                                    <button
                                        type="button"
                                        onClick={handleCopyPassword}
                                        title="Copy password"
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                    >
                                        {copiedPassword ? (
                                            <Check className="w-3.5 h-3.5 text-lime-400" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((s) => !s)}
                                    title={showPassword ? 'Hide password' : 'Show password'}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                >
                                    {showPassword ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* STEP 2: Storefront Branding & Public Details */}
            <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
                <div className="flex items-center gap-3 border-b border-slate-800/90 pb-4">
                    <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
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
                                    <span className="text-sm font-black text-lime-400">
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
                                value={
                                    form.logoUrl.startsWith('data:image/')
                                        ? 'Uploaded square logo (512×512 PNG)'
                                        : form.logoUrl
                                }
                                readOnly={form.logoUrl.startsWith('data:image/')}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                                }
                                className={`${OWNER_INPUT_CLASS} flex-1 min-w-0`}
                            />

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleLogoFileChange}
                                className="hidden"
                            />

                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 transition-colors shrink-0 cursor-pointer"
                            >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload</span>
                            </button>

                            {form.logoUrl && (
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
                            <p className="text-[11px] font-medium text-lime-400">{uploadStatus}</p>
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
                                value={form.brandColor}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, brandColor: e.target.value }))
                                }
                                className={`${OWNER_INPUT_CLASS} font-mono`}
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
                                        form.brandColor.toLowerCase() === preset.hex.toLowerCase()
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
                            className={OWNER_INPUT_CLASS}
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
                            className={OWNER_INPUT_CLASS}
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
                            className={OWNER_INPUT_CLASS}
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
                            className={OWNER_INPUT_CLASS}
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
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/15 transition-all"
                        />
                    </div>
                </div>
            </section>

            {/* STEP 3: Operating Hours */}
            <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                            3
                        </span>
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-white">
                                Operating Hours
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Displayed on the store&apos;s public landing page and contact card.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={onApplyMonToSat}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                        >
                            Mon–Sat Standard
                        </button>
                        <button
                            type="button"
                            onClick={() => onCopyDayToAll('mon')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-lime-400 border border-slate-700 transition-colors cursor-pointer"
                        >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Mon to All</span>
                        </button>
                    </div>
                </div>

                <div className="divide-y divide-slate-800/70">
                    {DAYS_OF_WEEK.map((day) => {
                        const cfg = schedule[day.key];
                        return (
                            <div
                                key={day.key}
                                className="py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs"
                            >
                                <div className="w-28 font-bold text-slate-200 shrink-0">
                                    {day.label}
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        onDayFieldChange(day.key, {
                                            isOpen: !cfg.isOpen,
                                            ...(cfg.isOpen ? { is24Hours: false } : {}),
                                        })
                                    }
                                    className={`w-20 py-1 rounded-lg font-bold text-[11px] border transition-colors shrink-0 cursor-pointer text-center ${
                                        cfg.isOpen
                                            ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                            : 'bg-slate-800/90 text-slate-400 border-slate-700'
                                    }`}
                                >
                                    {cfg.isOpen ? 'Open' : 'Closed'}
                                </button>

                                <div className="flex items-center gap-2 flex-wrap flex-1">
                                    {!cfg.isOpen ? (
                                        <span className="text-slate-500 italic">Closed all day</span>
                                    ) : cfg.is24Hours ? (
                                        <span className="text-lime-400 font-semibold">
                                            Open 24 hours
                                        </span>
                                    ) : (
                                        <>
                                            <select
                                                aria-label={`${day.label} opening time`}
                                                value={cfg.openTime}
                                                onChange={(e) =>
                                                    onDayFieldChange(day.key, {
                                                        openTime: e.target.value,
                                                    })
                                                }
                                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
                                            >
                                                {TIME_OPTIONS.map((t) => (
                                                    <option key={`open-${day.key}-${t}`} value={t}>
                                                        {t}
                                                    </option>
                                                ))}
                                            </select>

                                            <span className="text-slate-500">to</span>

                                            <select
                                                aria-label={`${day.label} closing time`}
                                                value={cfg.closeTime}
                                                onChange={(e) =>
                                                    onDayFieldChange(day.key, {
                                                        closeTime: e.target.value,
                                                    })
                                                }
                                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-lime-400"
                                            >
                                                {TIME_OPTIONS.map((t) => (
                                                    <option key={`close-${day.key}-${t}`} value={t}>
                                                        {t}
                                                    </option>
                                                ))}
                                            </select>
                                        </>
                                    )}
                                </div>

                                {cfg.isOpen && (
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 shrink-0 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(cfg.is24Hours)}
                                            onChange={(e) =>
                                                onDayFieldChange(day.key, {
                                                    is24Hours: e.target.checked,
                                                })
                                            }
                                            className="rounded border-slate-600 bg-slate-950 text-lime-500 focus:ring-lime-400"
                                        />
                                        <span>24 hrs</span>
                                    </label>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 text-[11px] text-slate-400 flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-lime-400 shrink-0 mt-0.5" />
                    <div>
                        <span className="font-bold text-slate-300">Formatted schedule: </span>
                        <span className="font-mono text-slate-200">{form.businessHours}</span>
                    </div>
                </div>
            </section>

            {/* STEP 4: Allowed Workspace Pages & Modules */}
            <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-lime-500/15 border border-lime-500/30 text-lime-400 font-black text-xs flex items-center justify-center shrink-0">
                            4
                        </span>
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                                <span>Allowed Pages &amp; Module Access</span>
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Choose which GoodLedger pages (including /about) this store owner and their staff can use.
                            </p>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-500/15 border border-lime-500/30 text-lime-400 text-xs font-extrabold">
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>
                            {form.allowedPages.length} / {ALL_STORE_PAGE_PATHS.length} pages enabled
                        </span>
                    </span>
                </div>

                <AllowedPagesSelector
                    selectedPaths={form.allowedPages}
                    onChange={(nextPaths) =>
                        setForm((prev) => ({ ...prev, allowedPages: nextPaths }))
                    }
                />
            </section>
        </div>
    );
}