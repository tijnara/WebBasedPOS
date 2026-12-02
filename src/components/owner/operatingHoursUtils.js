// src/components/owner/operatingHoursUtils.js
import React from 'react';

export const APPLE_GREEN_HEX = '#6abf45';

export const DAYS_OF_WEEK = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];

export const TIME_OPTIONS = [
    '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
    '22:00', '22:30', '23:00', '23:30',
];

export function format24To12Hour(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return '8:00 AM';
    const [hStr, mStr] = hhmm.split(':');
    const h24 = Number(hStr);
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mStr} ${period}`;
}

export function parse12To24Hour(time12) {
    if (!time12) return null;
    const match = String(time12).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const minutes = match[2];
    const period = match[3].toUpperCase();
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return `${String(hours).padStart(2, '0')}:${minutes}`;
}

export function makeDayEntry(mode = 'open', startTime = '08:00', endTime = '17:00') {
    return { mode, startTime, endTime };
}

export function defaultWeeklySchedule() {
    return {
        Monday: makeDayEntry('open', '08:00', '17:00'),
        Tuesday: makeDayEntry('open', '08:00', '17:00'),
        Wednesday: makeDayEntry('open', '08:00', '17:00'),
        Thursday: makeDayEntry('open', '08:00', '17:00'),
        Friday: makeDayEntry('open', '08:00', '17:00'),
        Saturday: makeDayEntry('open', '08:00', '17:00'),
        Sunday: makeDayEntry('closed', '08:00', '17:00'),
    };
}

export function formatDayEntryLabel(entry) {
    if (!entry) return '8:00 AM – 5:00 PM';
    if (entry.mode === 'closed') return 'Closed';
    if (entry.mode === '24h') return 'Open 24 hours';
    return `${format24To12Hour(entry.startTime)} – ${format24To12Hour(entry.endTime)}`;
}

export function parseScheduleFromRaw(rawHours) {
    const schedule = defaultWeeklySchedule();
    if (!rawHours) return schedule;

    const applyLabelToDay = (day, label) => {
        const clean = String(label || '').trim();
        if (!clean) return;
        const lower = clean.toLowerCase();
        if (lower === 'closed') {
            schedule[day] = { ...schedule[day], mode: 'closed' };
            return;
        }
        if (lower.includes('24 hours') || lower.includes('24/7')) {
            schedule[day] = { ...schedule[day], mode: '24h' };
            return;
        }
        const parts = clean.split(/\s*[-–—to]+\s*/i);
        if (parts.length >= 2) {
            const parsedStart = parse12To24Hour(parts[0]);
            const parsedEnd = parse12To24Hour(parts[1]);
            schedule[day] = {
                mode: 'open',
                startTime: parsedStart || schedule[day].startTime,
                endTime: parsedEnd || schedule[day].endTime,
            };
        }
    };

    if (typeof rawHours === 'object' && !Array.isArray(rawHours)) {
        DAYS_OF_WEEK.forEach((day) => {
            const val = rawHours[day] ?? rawHours[day.toLowerCase()];
            if (Array.isArray(val)) {
                applyLabelToDay(day, val.length ? val[0] : 'Closed');
            } else if (typeof val === 'string') {
                applyLabelToDay(day, val);
            }
        });
        return schedule;
    }

    const str = String(rawHours).trim();
    if (!str || str.toLowerCase().includes('sample operating hours')) {
        return schedule;
    }

    const segments = str.split(/\r?\n|\s*\|\s*|;/).map((s) => s.trim()).filter(Boolean);
    let matchedAny = false;
    segments.forEach((seg) => {
        const m = seg.match(
            /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*[:\-–—]\s*(.+)$/i
        );
        if (m) {
            matchedAny = true;
            const dayKey = DAYS_OF_WEEK.find((d) => d.toLowerCase() === m[1].toLowerCase());
            if (dayKey) applyLabelToDay(dayKey, m[2]);
        }
    });

    if (matchedAny) return schedule;

    const rangeMatch = str.match(
        /^(Monday|Mon)\s*[-–to]+\s*(Saturday|Sat|Sunday|Sun)\s*:\s*(.+)$/i
    );
    if (rangeMatch) {
        const endDay = rangeMatch[2].toLowerCase();
        const times = rangeMatch[3].trim();
        const includesSunday = endDay.startsWith('sun');
        DAYS_OF_WEEK.forEach((day) => {
            if (day === 'Sunday' && !includesSunday) {
                schedule[day] = { ...schedule[day], mode: 'closed' };
            } else {
                applyLabelToDay(day, times);
            }
        });
    }

    return schedule;
}

export function serializeScheduleToString(schedule) {
    return DAYS_OF_WEEK.map((day) => `${day}: ${formatDayEntryLabel(schedule?.[day])}`).join(' | ');
}

export function GoogleOperatingHoursGrid({ rawHours, accentColor = APPLE_GREEN_HEX }) {
    const schedule = parseScheduleFromRaw(rawHours);

    return (
        <dl className="divide-y divide-slate-800/80 text-xs sm:text-[13px]">
            {DAYS_OF_WEEK.map((day) => {
                const label = formatDayEntryLabel(schedule[day]);
                const isClosed = schedule[day]?.mode === 'closed';
                return (
                    <div
                        key={day}
                        className="py-1.5 flex items-center justify-between gap-4"
                    >
                        <dt className="font-semibold text-slate-300 shrink-0">{day}</dt>
                        <dd
                            style={!isClosed ? { color: accentColor } : undefined}
                            className={
                                isClosed
                                    ? 'font-semibold text-rose-400 text-right'
                                    : 'font-mono font-bold text-right'
                            }
                        >
                            {label}
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
}