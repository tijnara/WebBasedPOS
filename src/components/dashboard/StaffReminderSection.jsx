// src/components/dashboard/StaffReminderSection.jsx
import React from 'react';
import { Input, Label, Textarea, Select } from '../ui';
import { BellRing, Eye, RotateCcw } from 'lucide-react';
import { MONTH_OPTIONS, FREQUENCY_OPTIONS } from './pageSettingsDefaults';

export default function StaffReminderSection({
                                                 formData,
                                                 setFormData,
                                                 isDemo,
                                                 isDateWindowBypassed,
                                                 onInputChange,
                                                 onFrequencyChange,
                                                 onManualReset,
                                                 onPreviewFloater
                                             }) {
    return (
        <section
            id="tour-ps-floater"
            className="p-4 sm:p-5 rounded-2xl bg-lime-50/50 dark:bg-lime-950/20 border border-lime-200/80 dark:border-lime-900/50 space-y-4"
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-lime-200/70 dark:border-lime-900/40">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#8DB600]/20 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                        <BellRing className="w-4 h-4" />
                    </div>
                    <div>
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            1. Staff Pop-Up Reminder
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Shows a reminder box to staff/POS users. Never appears on the public customer page.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onManualReset}
                        disabled={isDemo}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                        <span>Reset Seen</span>
                    </button>

                    <button
                        type="button"
                        onClick={onPreviewFloater}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                    >
                        <Eye className="w-3.5 h-3.5 text-[#8DB600]" />
                        <span>Preview</span>
                    </button>

                    <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={Boolean(formData.promo_floater_enabled)}
                            onChange={(e) => {
                                if (isDemo) return;
                                setFormData((prev) => ({ ...prev, promo_floater_enabled: e.target.checked }));
                            }}
                            disabled={isDemo}
                            className="w-4 h-4 rounded text-[#8DB600] focus:ring-[#8DB600] border-slate-300 cursor-pointer"
                        />
                        <span
                            className={`text-xs font-bold ${
                                formData.promo_floater_enabled
                                    ? 'text-[#5f7d00] dark:text-lime-400'
                                    : 'text-slate-400'
                            }`}
                        >
                            {formData.promo_floater_enabled ? 'Active' : 'Off'}
                        </span>
                    </label>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        How Often It Appears
                    </Label>
                    <Select
                        name="promo_floater_frequency"
                        value={formData.promo_floater_frequency}
                        onChange={onFrequencyChange}
                        disabled={isDemo}
                        className="h-10 mt-1 text-xs rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                    >
                        {FREQUENCY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900">
                                {opt.label}
                            </option>
                        ))}
                    </Select>
                </div>

                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        Who Can See It
                    </Label>
                    <Select
                        name="promo_floater_audience"
                        value={formData.promo_floater_audience}
                        onChange={onInputChange}
                        disabled={isDemo}
                        className="h-10 mt-1 text-xs rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                    >
                        <option value="pos" className="bg-white dark:bg-slate-900">
                            All Staff &amp; POS Users
                        </option>
                        <option value="admin" className="bg-white dark:bg-slate-900">
                            Admins Only
                        </option>
                    </Select>
                </div>
            </div>

            <div
                className={`grid grid-cols-1 sm:grid-cols-3 gap-3.5 transition-opacity ${
                    isDateWindowBypassed ? 'opacity-55' : 'opacity-100'
                }`}
            >
                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">Month</Label>
                    <Select
                        name="promo_floater_month"
                        value={formData.promo_floater_month}
                        onChange={(e) => {
                            if (isDemo) return;
                            setFormData((prev) => ({ ...prev, promo_floater_month: Number(e.target.value) }));
                        }}
                        disabled={isDemo || isDateWindowBypassed}
                        className="h-10 mt-1 text-xs rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                    >
                        {MONTH_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value} className="bg-white dark:bg-slate-900">
                                {m.label}
                            </option>
                        ))}
                    </Select>
                </div>

                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        Start Day (1–31)
                    </Label>
                    <Input
                        type="number"
                        min="1"
                        max="31"
                        name="promo_floater_start_day"
                        value={formData.promo_floater_start_day}
                        onChange={onInputChange}
                        disabled={isDemo || isDateWindowBypassed}
                        className="h-10 mt-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                </div>

                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        End Day (1–31)
                    </Label>
                    <Input
                        type="number"
                        min="1"
                        max="31"
                        name="promo_floater_end_day"
                        value={formData.promo_floater_end_day}
                        onChange={onInputChange}
                        disabled={isDemo || isDateWindowBypassed}
                        className="h-10 mt-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        Reminder Title
                    </Label>
                    <Input
                        name="promo_floater_title"
                        value={formData.promo_floater_title}
                        onChange={onInputChange}
                        placeholder="e.g. Monthly Promo & Billing Reminder"
                        disabled={isDemo}
                        className="h-10 mt-1 text-xs sm:text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                </div>

                <div>
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        Reminder Message
                    </Label>
                    <Textarea
                        name="promo_floater_content"
                        value={formData.promo_floater_content}
                        onChange={onInputChange}
                        rows={2}
                        placeholder="Write a short note or reminder for staff..."
                        disabled={isDemo}
                        className="w-full mt-1 text-xs sm:text-sm p-2.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                </div>
            </div>
        </section>
    );
}