// src/components/owner/StoreIdentitySection.jsx
import React from 'react';
import { Copy, Check, Eye, EyeOff, Store, Shield, KeyRound } from 'lucide-react';
import { sanitizeSlug } from './ownerStoreUtils';

const inputClass =
    'w-full h-10 px-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-700/30 transition-all';

export default function StoreIdentitySection({
                                                 form,
                                                 setForm,
                                                 slugManuallyEdited,
                                                 setSlugManuallyEdited,
                                                 showPassword,
                                                 setShowPassword,
                                                 copiedPassword,
                                                 onNameChange,
                                                 onSlugChange,
                                                 onGeneratePassword,
                                                 onCopyPassword,
                                             }) {
    const passwordLen = (form?.adminPassword || '').length;
    const passwordHint =
        passwordLen === 0
            ? 'Minimum 8 characters recommended'
            : passwordLen < 8
                ? 'Weak — use 8+ characters'
                : passwordLen < 12
                    ? 'Good'
                    : 'Strong';

    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-4">
                <div className="flex items-center gap-3">
                    <span
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                            color: 'var(--store-accent, #6abf45)',
                        }}
                        className="w-7 h-7 rounded-lg border font-black text-xs flex items-center justify-center shrink-0"
                    >
                        1
                    </span>
                    <div>
                        <h2 className="text-sm sm:text-base font-bold text-white">
                            Store Identity &amp; Owner Credentials
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Set up the store workspace URL and the primary owner account that manages it.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <div
                    style={{ color: 'var(--store-accent, #6abf45)' }}
                    className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                >
                    <Store className="w-3.5 h-3.5" />
                    <span>Store Workspace</span>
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
                            onChange={onNameChange}
                            className={inputClass}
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
                                    style={{ color: 'var(--store-accent, #6abf45)' }}
                                    className="text-[10px] font-bold hover:underline cursor-pointer"
                                >
                                    Auto-sync from name
                                </button>
                            )}
                        </div>
                        <div className="flex items-center h-10 rounded-xl bg-slate-950/80 border border-slate-800 focus-within:border-slate-600 focus-within:ring-2 focus-within:ring-slate-700/30 overflow-hidden transition-all">
                            <span className="pl-3 pr-1.5 text-xs font-mono text-slate-500 select-none shrink-0">
                                /?store=
                            </span>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                placeholder="antipolo-pure-water"
                                value={form.slug}
                                onChange={onSlugChange}
                                className="w-full h-full pr-3 bg-transparent text-sm text-white font-mono placeholder:text-slate-600 focus:outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800/70">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Primary Store Owner Login</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            className={inputClass}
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
                            className={inputClass}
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
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-300">
                                Initial Password <span className="text-rose-400">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={onGeneratePassword}
                                style={{ color: 'var(--store-accent, #6abf45)' }}
                                className="inline-flex items-center gap-1 text-[11px] font-bold hover:opacity-85 cursor-pointer"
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
                                className={`${inputClass} pr-16 font-mono`}
                            />
                            <div className="absolute right-2 flex items-center gap-0.5">
                                {form.adminPassword && (
                                    <button
                                        type="button"
                                        onClick={onCopyPassword}
                                        title="Copy password"
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                    >
                                        {copiedPassword ? (
                                            <Check
                                                className="w-3.5 h-3.5"
                                                style={{ color: 'var(--store-accent, #6abf45)' }}
                                            />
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
                        <p className="text-[10px] text-slate-400 mt-1 tabular-nums">{passwordHint}</p>
                    </div>
                </div>
            </div>
        </section>
    );
}