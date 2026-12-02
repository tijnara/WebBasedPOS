// src/components/owner/OperatingHoursSection.jsx
import React from 'react';
import { Clock, Copy } from 'lucide-react';
import { DAYS_OF_WEEK, TIME_OPTIONS } from './ownerStoreUtils';

export default function OperatingHoursSection({
                                                  schedule,
                                                  businessHoursText,
                                                  onDayFieldChange,
                                                  onApplyMonToSat,
                                                  onCopyDayToAll,
                                              }) {
    return (
        <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                <div className="flex items-center gap-3">
                    <span
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                            color: 'var(--store-accent, #6abf45)',
                        }}
                        className="w-7 h-7 rounded-lg border font-black text-xs flex items-center justify-center shrink-0"
                    >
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
                        style={{ color: 'var(--store-accent, #6abf45)' }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold border border-slate-700 transition-colors cursor-pointer"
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
                                style={
                                    cfg.isOpen
                                        ? {
                                            backgroundColor:
                                                'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                            borderColor:
                                                'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                            color: 'var(--store-accent, #6abf45)',
                                        }
                                        : undefined
                                }
                                className={`w-20 py-1 rounded-lg font-bold text-[11px] border transition-colors shrink-0 cursor-pointer text-center ${
                                    cfg.isOpen
                                        ? ''
                                        : 'bg-slate-800/90 text-slate-400 border-slate-700'
                                }`}
                            >
                                {cfg.isOpen ? 'Open' : 'Closed'}
                            </button>

                            <div className="flex items-center gap-2 flex-wrap flex-1">
                                {!cfg.isOpen ? (
                                    <span className="text-slate-500 italic">Closed all day</span>
                                ) : cfg.is24Hours ? (
                                    <span
                                        style={{ color: 'var(--store-accent, #6abf45)' }}
                                        className="font-semibold"
                                    >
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
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-slate-600"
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
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-slate-600"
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
                                        className="rounded border-slate-600 bg-slate-950"
                                    />
                                    <span>24 hrs</span>
                                </label>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 text-[11px] text-slate-400 flex items-start gap-2">
                <Clock
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                    style={{ color: 'var(--store-accent, #6abf45)' }}
                />
                <div>
                    <span className="font-bold text-slate-300">Formatted schedule: </span>
                    <span className="font-mono text-slate-200">{businessHoursText}</span>
                </div>
            </div>
        </section>
    );
}