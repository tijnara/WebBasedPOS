// src/hooks/useAutoSyncExpenses.js
import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { supabase } from '../lib/supabaseClient';

const STORAGE_PREFIX = 'seaside_expense_autosync_v2:';
const MANILA_TIME_ZONE = 'Asia/Manila';

const WEEKDAY_SHORT_TO_INDEX = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};

const WEEKDAY_NAME_TO_INDEX = {
    sunday: 0,
    sun: 0,
    monday: 1,
    mon: 1,
    tuesday: 2,
    tue: 2,
    wednesday: 3,
    wed: 3,
    thursday: 4,
    thu: 4,
    friday: 5,
    fri: 5,
    saturday: 6,
    sat: 6,
};

export function getManilaNowParts(dateObj = new Date()) {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: MANILA_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).formatToParts(dateObj);

        const map = {};
        for (const p of parts) {
            if (p.type !== 'literal') map[p.type] = p.value;
        }

        const year = Number(map.year);
        const month = Number(map.month);
        const day = Number(map.day);
        const dayOfWeek =
            WEEKDAY_SHORT_TO_INDEX[map.weekday] ??
            new Date(Date.UTC(year, month - 1, day)).getUTCDay();

        const rawHour = String(map.hour || '08').padStart(2, '0');
        const hour = rawHour === '24' ? '00' : rawHour;

        return {
            year,
            month,
            day,
            dayOfWeek,
            dateStr: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            hour,
            minute: String(map.minute || '00').padStart(2, '0'),
            second: String(map.second || '00').padStart(2, '0'),
        };
    } catch {
        const fallbackStr = format(dateObj, 'yyyy-MM-dd');
        const [y, m, d] = fallbackStr.split('-').map(Number);
        return {
            year: y,
            month: m,
            day: d,
            dayOfWeek: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
            dateStr: fallbackStr,
            hour: String(dateObj.getHours()).padStart(2, '0'),
            minute: String(dateObj.getMinutes()).padStart(2, '0'),
            second: String(dateObj.getSeconds()).padStart(2, '0'),
        };
    }
}

export function getManilaDateString(dateObj = new Date()) {
    return getManilaNowParts(dateObj).dateStr;
}

function addDaysToDateStr(dateStr, deltaDays) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().slice(0, 10);
}

function parseTimestampSafe(rawVal) {
    const str = String(rawVal || '').trim();
    if (!str) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const d = new Date(`${str}T12:00:00+08:00`);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const isoCandidate = str
        .replace(' ', 'T')
        .replace(/([+-]\d{2})$/, '$1:00')
        .replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
    const d = new Date(isoCandidate);
    return Number.isNaN(d.getTime()) ? null : d;
}

function getManilaWeekDateForDay(recurringDay, manilaNow) {
    let normalizedTarget = 1;

    if (typeof recurringDay === 'string' && recurringDay.trim() !== '') {
        const trimmed = recurringDay.trim().toLowerCase();
        if (trimmed in WEEKDAY_NAME_TO_INDEX) {
            normalizedTarget = WEEKDAY_NAME_TO_INDEX[trimmed];
        } else if (
            Number.isInteger(Number(trimmed)) &&
            Number(trimmed) >= 0 &&
            Number(trimmed) <= 6
        ) {
            normalizedTarget = Number(trimmed);
        }
    } else if (
        Number.isInteger(Number(recurringDay)) &&
        Number(recurringDay) >= 0 &&
        Number(recurringDay) <= 6
    ) {
        normalizedTarget = Number(recurringDay);
    }

    const offsetFromMonday = (normalizedTarget + 6) % 7;
    const daysSinceMonday = (manilaNow.dayOfWeek + 6) % 7;
    const mondayUtc = new Date(
        Date.UTC(manilaNow.year, manilaNow.month - 1, manilaNow.day - daysSinceMonday)
    );
    const targetUtc = new Date(
        Date.UTC(
            mondayUtc.getUTCFullYear(),
            mondayUtc.getUTCMonth(),
            mondayUtc.getUTCDate() + offsetFromMonday
        )
    );

    return targetUtc.toISOString().slice(0, 10);
}

function hasSyncedMarker(key, isDemo = false) {
    if (isDemo || typeof window === 'undefined') return false;
    try {
        return window.localStorage.getItem(`${STORAGE_PREFIX}${key}`) === '1';
    } catch {
        return false;
    }
}

function markSyncedMarker(key, isDemo = false) {
    if (isDemo || typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, '1');
    } catch {
        // Ignore storage restrictions
    }
}

export function clearSyncedMarker(key, isDemo = false) {
    if (isDemo || typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch {
        // Ignore storage restrictions
    }
}

export function clearAutoSyncMarkersForExpense(exp, isDemo = false) {
    if (isDemo || !exp?.category || typeof window === 'undefined') return;
    const rawCatName = String(exp.category);
    const cleanCatName = rawCatName.trim().toLowerCase();
    const manilaNow = getManilaNowParts(new Date());
    let dateStr = manilaNow.dateStr;

    if (exp.expense_date) {
        const parsed = parseTimestampSafe(exp.expense_date);
        if (parsed) {
            dateStr = getManilaDateString(parsed);
        }
    }

    [rawCatName, rawCatName.trim()].forEach((catKey) => {
        if (!catKey) return;
        clearSyncedMarker(`daily:${dateStr}:${catKey}`, false);
        clearSyncedMarker(`weekly:${dateStr}:${catKey}`, false);
    });

    try {
        const keysToRemove = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const fullKey = window.localStorage.key(i);
            if (!fullKey || !fullKey.startsWith(STORAGE_PREFIX)) continue;
            const suffix = fullKey.slice(STORAGE_PREFIX.length).split(':').pop() || '';
            if (suffix.trim().toLowerCase() === cleanCatName) {
                keysToRemove.push(fullKey);
            }
        }
        keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
        // Ignore storage restrictions
    }
}

async function hasExistingExpenseOnManilaDate(categoryName, dateStr) {
    const cleanCategory = String(categoryName || '').trim();
    if (!cleanCategory) return false;

    const dayStart = new Date(`${dateStr}T00:00:00+08:00`).toISOString();
    const nextDayStart = new Date(`${addDaysToDateStr(dateStr, 1)}T00:00:00+08:00`).toISOString();

    const { data, error } = await supabase
        .from('expenses')
        .select('id, category, expense_date')
        .ilike('category', cleanCategory)
        .gte('expense_date', dayStart)
        .lt('expense_date', nextDayStart)
        .limit(1);

    if (error) throw error;
    return Array.isArray(data) && data.length > 0;
}

export function useAutoSyncExpenses({
                                        categories,
                                        user,
                                        isFetching,
                                        createExpense,
                                        queryClient,
                                        addToast,
                                        syncTick = 0,
                                    }) {
    const isSyncingRef = useRef(false);

    const categoriesRef = useRef(categories);
    const createExpenseRef = useRef(createExpense);
    const queryClientRef = useRef(queryClient);
    const addToastRef = useRef(addToast);

    useEffect(() => {
        categoriesRef.current = categories;
        createExpenseRef.current = createExpense;
        queryClientRef.current = queryClient;
        addToastRef.current = addToast;
    }, [categories, createExpense, queryClient, addToast]);

    const userId = user?.id ?? null;
    const isDemo = Boolean(user?.isDemo);
    const categoriesSignature = Array.isArray(categories)
        ? categories
            .map(
                (c) =>
                    `${c?.id ?? String(c?.name || '').trim()}:${c?.is_recurring_daily ? 1 : 0}:${c?.is_recurring ? 1 : 0}:${c?.recurring_day ?? 1}:${c?.default_amount ?? 0}`
            )
            .join('|')
        : '';

    useEffect(() => {
        if (!categoriesSignature || !userId || isDemo || isFetching || isSyncingRef.current) {
            return undefined;
        }

        isSyncingRef.current = true;
        let cancelled = false;

        const syncExpenses = async () => {
            try {
                const eligibleCategories = (categoriesRef.current || []).filter(
                    (cat) => cat?.name && String(cat.name).trim().toLowerCase() !== 'maintenance'
                );

                const manilaNow = getManilaNowParts(new Date());
                const todayStr = manilaNow.dateStr;

                const recurringDailyCategories = eligibleCategories.filter((cat) =>
                    Boolean(cat.is_recurring_daily)
                );
                let dailyCount = 0;

                for (const cat of recurringDailyCategories) {
                    if (cancelled) break;
                    const cleanName = String(cat.name).trim();
                    const key = `daily:${todayStr}:${cleanName.toLowerCase()}`;
                    const syncKey = `autosync:${key}`;
                    if (hasSyncedMarker(key, isDemo)) continue;

                    const exists = await hasExistingExpenseOnManilaDate(cleanName, todayStr);
                    if (exists) {
                        markSyncedMarker(key, isDemo);
                        continue;
                    }

                    try {
                        await createExpenseRef.current.mutateAsync({
                            amount: Number(cat.default_amount) || 0,
                            category: cleanName,
                            description: cat.default_description || `Daily ${cleanName}`,
                            expense_date: `${todayStr}T08:00:00+08:00`,
                            created_by: userId,
                            sync_key: syncKey,
                        });
                        markSyncedMarker(key, isDemo);
                        dailyCount += 1;
                    } catch (err) {
                        if (err?.code === '23505') {
                            markSyncedMarker(key, isDemo);
                            continue;
                        }
                        clearSyncedMarker(key, isDemo);
                        throw err;
                    }
                }

                const recurringWeeklyCategories = eligibleCategories.filter((cat) =>
                    Boolean(cat.is_recurring)
                );
                let weeklyCount = 0;

                if (recurringWeeklyCategories.length > 0) {
                    const categoriesByDate = {};

                    recurringWeeklyCategories.forEach((cat) => {
                        const targetDateStr = getManilaWeekDateForDay(
                            cat.recurring_day ?? 1,
                            manilaNow
                        );
                        if (targetDateStr > todayStr) return;

                        if (!categoriesByDate[targetDateStr]) {
                            categoriesByDate[targetDateStr] = [];
                        }
                        categoriesByDate[targetDateStr].push(cat);
                    });

                    for (const [dateStr, cats] of Object.entries(categoriesByDate)) {
                        if (cancelled) break;

                        for (const cat of cats) {
                            if (cancelled) break;
                            const cleanName = String(cat.name).trim();
                            const key = `weekly:${dateStr}:${cleanName.toLowerCase()}`;
                            const syncKey = `autosync:${key}`;
                            if (hasSyncedMarker(key, isDemo)) continue;

                            const exists = await hasExistingExpenseOnManilaDate(cleanName, dateStr);
                            if (exists) {
                                markSyncedMarker(key, isDemo);
                                continue;
                            }

                            try {
                                await createExpenseRef.current.mutateAsync({
                                    amount: Number(cat.default_amount) || 0,
                                    category: cleanName,
                                    description: cat.default_description || `Weekly ${cleanName}`,
                                    expense_date: `${dateStr}T08:00:00+08:00`,
                                    created_by: userId,
                                    sync_key: syncKey,
                                });
                                markSyncedMarker(key, isDemo);
                                weeklyCount += 1;
                            } catch (err) {
                                if (err?.code === '23505') {
                                    markSyncedMarker(key, isDemo);
                                    continue;
                                }
                                clearSyncedMarker(key, isDemo);
                                throw err;
                            }
                        }
                    }
                }

                if (!cancelled && (dailyCount > 0 || weeklyCount > 0)) {
                    await Promise.all([
                        queryClientRef.current?.invalidateQueries({ queryKey: ['expenses'] }),
                        queryClientRef.current?.invalidateQueries({ queryKey: ['expense-summary'] }),
                    ]);

                    if (dailyCount > 0) {
                        addToastRef.current?.({
                            title: 'Daily Sync',
                            message: `Automatically synced ${dailyCount} recurring daily expenses.`,
                            type: 'success',
                        });
                    }
                    if (weeklyCount > 0) {
                        addToastRef.current?.({
                            title: 'Weekly Sync',
                            message: `Automatically synced ${weeklyCount} recurring expenses.`,
                            type: 'success',
                        });
                    }
                }
            } catch (err) {
                console.error('Auto-expense sync failed:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        syncExpenses();

        return () => {
            cancelled = true;
        };
    }, [categoriesSignature, userId, isDemo, isFetching, syncTick]);
}