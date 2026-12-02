// src/components/owner/OperatingHoursEditor.jsx
import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import {
    APPLE_GREEN_HEX,
    DAYS_OF_WEEK,
    TIME_OPTIONS,
    format24To12Hour,
    makeDayEntry,
    formatDayEntryLabel,
} from './operatingHoursUtils';

export default function OperatingHoursEditor({
                                                 weeklySchedule,
                                                 onChangeSchedule,
                                                 accentColor = APPLE_GREEN_HEX,
                                             }) {
    const [rangeStartDay, setRangeStartDay] = useState('Monday');
    const [rangeEndDay, setRangeEndDay] = useState('Saturday');
    const [rangeMode, setRangeMode] = useState('open');
    const [rangeStartTime, setRangeStartTime] = useState('08:00');
    const [rangeEndTime, setRangeEndTime] = useState('17:00');

    const applyRangeToDays = () => {
        const startIdx = DAYS_OF_WEEK.indexOf(rangeStartDay);
        const endIdx = DAYS_OF_WEEK.indexOf(rangeEndDay);
        if (startIdx === -1 || endIdx === -1) return;

        const targetDays = new Set();
        let idx = startIdx;
        while (true) {
            targetDays.add(DAYS_OF_WEEK[idx]);
            if (idx === endIdx) break;
            idx = (idx + 1) % DAYS_OF_WEEK.length;
        }

        const updatedSchedule = { ...weeklySchedule };
        targetDays.forEach((d) => {
            updatedSchedule[d] = makeDayEntry(rangeMode, rangeStartTime, rangeEndTime);
        });
        onChangeSchedule(updatedSchedule);
    };

    const updateSingleDay = (day, patch) => {
        onChangeSchedule({
            ...weeklySchedule,
            [day]: {
                ...(weeklySchedule?.[day] || makeDayEntry()),
                ...patch,
            },
        });
    };

    return (
        <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                    style={{ color: accentColor }}
                    className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Operating Hours (Select Days &amp; Times)</span>
                </label>
                <span className="text-[11px] text-slate-400">
                    Pick a day range &amp; hours or adjust any individual day below
                </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-end gap-2.5">
                <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        From Day
                    </span>
                    <select
                        value={rangeStartDay}
                        onChange={(e) => setRangeStartDay(e.target.value)}
                        className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                        {DAYS_OF_WEEK.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        To Day
                    </span>
                    <select
                        value={rangeEndDay}
                        onChange={(e) => setRangeEndDay(e.target.value)}
                        className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                        {DAYS_OF_WEEK.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Status
                    </span>
                    <select
                        value={rangeMode}
                        onChange={(e) => setRangeMode(e.target.value)}
                        className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                        <option value="open">Open Hours</option>
                        <option value="24h">Open 24 hours</option>
                        <option value="closed">Closed</option>
                    </select>
                </div>

                {rangeMode === 'open' && (
                    <>
                        <div>
                            <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                Opens At
                            </span>
                            <select
                                value={rangeStartTime}
                                onChange={(e) => setRangeStartTime(e.target.value)}
                                className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                            >
                                {TIME_OPTIONS.map((t) => (
                                    <option key={t} value={t}>
                                        {format24To12Hour(t)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                Closes At
                            </span>
                            <select
                                value={rangeEndTime}
                                onChange={(e) => setRangeEndTime(e.target.value)}
                                className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                            >
                                {TIME_OPTIONS.map((t) => (
                                    <option key={t} value={t}>
                                        {format24To12Hour(t)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </>
                )}

                <button
                    type="button"
                    onClick={applyRangeToDays}
                    style={{ backgroundColor: accentColor }}
                    className="h-8 px-3 rounded-lg text-xs font-black text-slate-950 cursor-pointer transition-opacity hover:opacity-90"
                >
                    Apply to Days
                </button>
            </div>

            <div className="divide-y divide-slate-800/80 rounded-xl bg-slate-950/60 border border-slate-800 px-3">
                {DAYS_OF_WEEK.map((day) => {
                    const entry = weeklySchedule?.[day] || makeDayEntry();
                    return (
                        <div
                            key={day}
                            className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                            <span className="w-24 text-xs font-bold text-slate-200 shrink-0">
                                {day}
                            </span>

                            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                                <select
                                    value={entry.mode}
                                    onChange={(e) =>
                                        updateSingleDay(day, { mode: e.target.value })
                                    }
                                    className="h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                                >
                                    <option value="open">Open Hours</option>
                                    <option value="24h">Open 24 hours</option>
                                    <option value="closed">Closed</option>
                                </select>

                                {entry.mode === 'open' && (
                                    <>
                                        <select
                                            value={entry.startTime}
                                            onChange={(e) =>
                                                updateSingleDay(day, { startTime: e.target.value })
                                            }
                                            className="h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                                        >
                                            {TIME_OPTIONS.map((t) => (
                                                <option key={t} value={t}>
                                                    {format24To12Hour(t)}
                                                </option>
                                            ))}
                                        </select>
                                        <span className="text-xs text-slate-400">–</span>
                                        <select
                                            value={entry.endTime}
                                            onChange={(e) =>
                                                updateSingleDay(day, { endTime: e.target.value })
                                            }
                                            className="h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                                        >
                                            {TIME_OPTIONS.map((t) => (
                                                <option key={t} value={t}>
                                                    {format24To12Hour(t)}
                                                </option>
                                            ))}
                                        </select>
                                    </>
                                )}

                                <span
                                    style={
                                        entry.mode !== 'closed'
                                            ? { color: accentColor }
                                            : undefined
                                    }
                                    className={`min-w-[118px] text-right text-xs font-mono font-bold ${
                                        entry.mode === 'closed' ? 'text-rose-400' : ''
                                    }`}
                                >
                                    {formatDayEntryLabel(entry)}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}