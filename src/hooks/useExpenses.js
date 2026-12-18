// src/hooks/useExpenses.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const EXPENSES_KEY = ['expenses'];
const CATEGORIES_KEY = ['expense-categories'];
const PAGE_SIZE = 1000;

const DEMO_EXPENSE_CATEGORIES = [
    { id: 'demo-cat-1', name: 'Electricity', default_amount: 1450, default_description: 'RO & Ice Plant Power', is_recurring: true, is_recurring_daily: false, recurring_day: 3 },
    { id: 'demo-cat-2', name: 'Fuel & Delivery', default_amount: 650, default_description: 'Delivery Multicab Route Fuel', is_recurring: false, is_recurring_daily: true, recurring_day: 1 },
    { id: 'demo-cat-3', name: 'Supplies', default_amount: 850, default_description: '20L Jug Caps, Seals & Sanitizer', is_recurring: true, is_recurring_daily: false, recurring_day: 1 },
    { id: 'demo-cat-4', name: 'Salary', default_amount: 2450, default_description: 'Station & Delivery Crew Pay', is_recurring: true, is_recurring_daily: false, recurring_day: 5 },
    { id: 'demo-cat-5', name: 'Water & Filtration', default_amount: 1250, default_description: 'Filter Cartridges & Lab Testing', is_recurring: false, is_recurring_daily: false, recurring_day: 1 }
];

const cleanText = (val) => String(val ?? '').trim();
const normalizeCategoryKey = (val) => cleanText(val).toLowerCase();

function buildDemoExpensesList() {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const d1 = format(subDays(now, 1), 'yyyy-MM-dd');
    const d2 = format(subDays(now, 2), 'yyyy-MM-dd');
    const d3 = format(subDays(now, 3), 'yyyy-MM-dd');
    const d5 = format(subDays(now, 5), 'yyyy-MM-dd');
    const d8 = format(subDays(now, 8), 'yyyy-MM-dd');

    return [
        {
            id: 'demo-exp-1',
            amount: 1450,
            category: 'Electricity',
            description: 'RO Purification & Tube Ice Plant Power',
            expense_date: `${todayStr}T08:00:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-2',
            amount: 650,
            category: 'Fuel & Delivery',
            description: 'Multicab Route Fuel — Laois & Dulacac',
            expense_date: `${todayStr}T09:15:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-3',
            amount: 880,
            category: 'Supplies',
            description: '20L Tamper-Evident Caps & Ozone Sanitizer',
            expense_date: `${d1}T14:10:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-4',
            amount: 2450,
            category: 'Salary',
            description: 'Weekly Station & Delivery Crew Payroll',
            expense_date: `${d2}T17:00:00+08:00`,
            created_by: 'demo-user',
            employee_name: 'Demo Staff (Read-Only)',
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-5',
            amount: 540,
            category: 'Fuel & Delivery',
            description: 'Poblacion & Bongalon Refill Dispatch Fuel',
            expense_date: `${d3}T10:30:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-6',
            amount: 1250,
            category: 'Water & Filtration',
            description: 'Sediment & CTO Cartridge Replacement',
            expense_date: `${d5}T11:00:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        },
        {
            id: 'demo-exp-7',
            amount: 1620,
            category: 'Electricity',
            description: 'Prior Week RO & Chiller Power Bill',
            expense_date: `${d8}T08:30:00+08:00`,
            created_by: 'demo-user',
            employee_name: null,
            count_to_expenses: true,
            staffName: 'Demo User',
            userColor: '#8DB600'
        }
    ];
}

const resolveCountFlag = (row) => {
    if (!row) return true;
    const raw = row.count_to_expenses ?? row.countToExpenses;
    return raw === undefined || raw === null ? true : Boolean(raw);
};

const getManilaStartOfDay = (dateStr) => {
    const clean = String(dateStr || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        return new Date(`${clean}T00:00:00+08:00`).toISOString();
    }
    return new Date(dateStr).toISOString();
};

const getManilaEndOfDay = (dateStr) => {
    const clean = String(dateStr || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        return new Date(`${clean}T23:59:59.999+08:00`).toISOString();
    }
    const date = new Date(dateStr);
    date.setUTCHours(23, 59, 59, 999);
    return date.toISOString();
};

const parseRecurringDay = (value) => {
    const parsed = Number.parseInt(String(value ?? 1), 10);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 6 ? parsed : 1;
};

async function sumExpenseAmountsBatched({ gteIso, lteIso }) {
    let from = 0;
    let hasMore = true;
    let total = 0;
    let supportsCountFlag = true;

    while (hasMore) {
        let query = supabase
            .from('expenses')
            .select(supportsCountFlag ? 'amount, count_to_expenses' : 'amount')
            .range(from, from + PAGE_SIZE - 1);

        if (gteIso) query = query.gte('expense_date', gteIso);
        if (lteIso) query = query.lte('expense_date', lteIso);

        const { data, error } = await query;
        if (error) {
            if (supportsCountFlag && from === 0 && total === 0) {
                supportsCountFlag = false;
                continue;
            }
            throw error;
        }

        if (data && data.length > 0) {
            data.forEach((curr) => {
                if (resolveCountFlag(curr)) {
                    total += Number(curr.amount) || 0;
                }
            });
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return total;
}

export function useExpenses({
                                startDate,
                                endDate,
                                page = 1,
                                pageSize = 20,
                                searchTerm = '',
                                category = 'All',
                                employeeName = 'all',
                            } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    const cleanCategory = cleanText(category);

    return useQuery({
        queryKey: [...EXPENSES_KEY, isDemo, startDate, endDate, page, pageSize, searchTerm, cleanCategory, employeeName],
        queryFn: async () => {
            if (isDemo) {
                let list = buildDemoExpensesList();
                if (cleanCategory && cleanCategory !== 'All') {
                    const targetKey = normalizeCategoryKey(cleanCategory);
                    list = list.filter((e) => normalizeCategoryKey(e.category) === targetKey);
                }
                if (employeeName && employeeName !== 'all') {
                    list = list.filter((e) => e.employee_name === employeeName);
                }
                if (searchTerm && searchTerm.trim()) {
                    const q = searchTerm.trim().toLowerCase();
                    list = list.filter(
                        (e) =>
                            String(e.description || '').toLowerCase().includes(q) ||
                            String(e.category || '').toLowerCase().includes(q)
                    );
                }
                const totalSum = list.reduce(
                    (acc, curr) => (resolveCountFlag(curr) ? acc + (Number(curr.amount) || 0) : acc),
                    0
                );
                const totalCount = list.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
                const from = (page - 1) * pageSize;
                return {
                    expenses: list.slice(from, from + pageSize),
                    totalCount,
                    totalPages,
                    totalSum,
                };
            }

            const from = (page - 1) * pageSize;
            const to = from + pageSize - 1;

            const applyFilters = (query) => {
                if (startDate) query = query.gte('expense_date', getManilaStartOfDay(startDate));
                if (endDate) query = query.lte('expense_date', getManilaEndOfDay(endDate));

                if (cleanCategory && cleanCategory !== 'All') {
                    query = query.ilike('category', cleanCategory);
                }

                if (employeeName && employeeName !== 'all') {
                    query = query.eq('employee_name', employeeName);
                }

                if (searchTerm) {
                    const cleanTerm = searchTerm.trim().replace(/[%_\\]/g, '\\$&');
                    if (cleanTerm) {
                        query = query.ilike('description', `%${cleanTerm}%`);
                    }
                }
                return query;
            };

            let mainQuery = supabase
                .from('expenses')
                .select('*, users:created_by(name, color)', { count: 'exact' })
                .order('expense_date', { ascending: false })
                .range(from, to);

            let sumQuery = supabase.from('expenses').select('amount, count_to_expenses');

            mainQuery = applyFilters(mainQuery);
            sumQuery = applyFilters(sumQuery);

            const [mainRes, sumRes] = await Promise.all([mainQuery, sumQuery]);

            if (mainRes.error) throw mainRes.error;

            let sumRows = sumRes.data;
            if (sumRes.error) {
                const fallbackSumRes = await applyFilters(supabase.from('expenses').select('amount'));
                if (fallbackSumRes.error) throw fallbackSumRes.error;
                sumRows = fallbackSumRes.data;
            }

            const totalSum = (sumRows || []).reduce((acc, curr) => {
                if (!resolveCountFlag(curr)) return acc;
                return acc + Number(curr.amount);
            }, 0);

            const expenses = (mainRes.data || []).map((e) => ({
                ...e,
                category: cleanText(e.category),
                count_to_expenses: resolveCountFlag(e),
                staffName: e.users?.name || 'Unknown',
                userColor: e.users?.color || '#374151',
            }));

            return {
                expenses,
                totalCount: mainRes.count || 0,
                totalPages: Math.max(1, Math.ceil((mainRes.count || 0) / pageSize)),
                totalSum,
            };
        },
    });
}

export function useCreateExpense() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async (expenseData) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating expenses is disabled.');
            }

            const rawDate = String(expenseData.expense_date || '').trim();
            const normalizedIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                ? new Date(`${rawDate}T12:00:00+08:00`).toISOString()
                : new Date(rawDate).toISOString();

            const countFlag = resolveCountFlag(expenseData);
            const cleanCategory = cleanText(expenseData.category);
            const cleanDescription = cleanText(expenseData.description);
            const payload = {
                amount: parseFloat(expenseData.amount),
                category: cleanCategory,
                description: cleanDescription,
                expense_date: normalizedIso,
                created_by: expenseData.created_by ?? user?.id ?? null,
                employee_name: expenseData.employee_name || null,
                count_to_expenses: countFlag,
            };

            let { error } = await supabase.from('expenses').insert([payload]);
            if (error && /count_to_expenses/i.test(error.message || '')) {
                const { count_to_expenses: _omit, ...fallbackPayload } = payload;
                ({ error } = await supabase.from('expenses').insert([fallbackPayload]));
            }
            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'EXPENSE',
                description: `Recorded expense of ₱${payload.amount} for ${payload.category} (${payload.description})${
                    countFlag ? '' : ' [Not counted in expenses]'
                }`,
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useExpenseSummary(dateFrom, dateTo, selectedMonth) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['expense-summary', isDemo, dateFrom, dateTo, selectedMonth],
        queryFn: async () => {
            if (isDemo) {
                const demoList = buildDemoExpensesList();
                const grandTotal = demoList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
                const monthlyTotal = demoList
                    .slice(0, 6)
                    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
                const weeklyTotal = demoList
                    .slice(0, 5)
                    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

                return { weeklyTotal, monthlyTotal, grandTotal };
            }

            const grandTotal = await sumExpenseAmountsBatched({
                gteIso: '2026-04-20T00:00:00+08:00',
            });

            let monthlyTotal = 0;
            if (selectedMonth) {
                const [year, month] = selectedMonth.split('-');
                const endDay = String(new Date(Number(year), Number(month), 0).getDate()).padStart(2, '0');

                monthlyTotal = await sumExpenseAmountsBatched({
                    gteIso: getManilaStartOfDay(`${selectedMonth}-01`),
                    lteIso: getManilaEndOfDay(`${selectedMonth}-${endDay}`),
                });
            }

            let weeklyTotal = 0;
            if (dateFrom && dateTo) {
                weeklyTotal = await sumExpenseAmountsBatched({
                    gteIso: getManilaStartOfDay(dateFrom),
                    lteIso: getManilaEndOfDay(dateTo),
                });
            }

            return {
                weeklyTotal,
                monthlyTotal,
                grandTotal,
            };
        },
        staleTime: 1000 * 60 * 3,
    });
}

export function useExpenseCategories() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: [...CATEGORIES_KEY, isDemo],
        queryFn: async () => {
            if (isDemo) return DEMO_EXPENSE_CATEGORIES;
            const { data, error } = await supabase.from('expense_categories').select('*').order('name');
            if (error) throw error;
            return (data || [])
                .filter((cat) => normalizeCategoryKey(cat?.name) !== 'maintenance')
                .map((cat) => ({ ...cat, name: cleanText(cat?.name) }));
        },
    });
}

export function useCreateExpenseCategory() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ name, default_amount, default_description, is_recurring, is_recurring_daily, recurring_day }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating expense categories is disabled.');
            }

            const cleanName = cleanText(name);
            const { error } = await supabase.from('expense_categories').insert([
                {
                    name: cleanName,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: cleanText(default_description) || null,
                    is_recurring: Boolean(is_recurring),
                    is_recurring_daily: Boolean(is_recurring_daily),
                    recurring_day: parseRecurringDay(recurring_day),
                    created_by: user?.id || null,
                },
            ]);
            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'CATEGORY',
                description: `Created new expense category: ${cleanName}`,
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateExpenseCategory() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async ({ id, name, default_amount, default_description, is_recurring, is_recurring_daily, recurring_day }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating expense categories is disabled.');
            }

            const cleanName = cleanText(name);
            const { error } = await supabase
                .from('expense_categories')
                .update({
                    name: cleanName,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: cleanText(default_description) || null,
                    is_recurring: Boolean(is_recurring),
                    is_recurring_daily: Boolean(is_recurring_daily),
                    recurring_day: parseRecurringDay(recurring_day),
                })
                .eq('id', id);
            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'CATEGORY',
                description: `Updated expense category: ${cleanName}`,
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateExpense() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async ({ id, ...expenseData }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating expenses is disabled.');
            }

            const rawDate = String(expenseData.expense_date || '').trim();
            const normalizedIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                ? new Date(`${rawDate}T12:00:00+08:00`).toISOString()
                : new Date(rawDate).toISOString();

            const countFlag = resolveCountFlag(expenseData);
            const cleanCategory = cleanText(expenseData.category);
            const updatePayload = {
                amount: parseFloat(expenseData.amount),
                category: cleanCategory,
                description: cleanText(expenseData.description),
                expense_date: normalizedIso,
                employee_name: expenseData.employee_name || null,
                count_to_expenses: countFlag,
            };

            let { error } = await supabase
                .from('expenses')
                .update(updatePayload)
                .eq('id', id);

            if (error && /count_to_expenses/i.test(error.message || '')) {
                const { count_to_expenses: _omit, ...fallbackPayload } = updatePayload;
                ({ error } = await supabase
                    .from('expenses')
                    .update(fallbackPayload)
                    .eq('id', id));
            }
            if (error) throw error;

            const currentUser = useStore.getState().user;
            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'EXPENSE',
                description: `Updated expense details for ${cleanCategory} (₱${expenseData.amount})${
                    countFlag ? '' : ' [Not counted in expenses]'
                }`,
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useDeleteExpense() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async (id) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting expenses is disabled.');
            }

            const { data: expenseToDelete } = await supabase
                .from('expenses')
                .select('category, amount, description')
                .eq('id', id)
                .maybeSingle();

            const { error } = await supabase.from('expenses').delete().eq('id', id);
            if (error) throw error;

            if (expenseToDelete) {
                const currentUser = useStore.getState().user;
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'EXPENSE',
                    description: `Deleted expense: ${cleanText(expenseToDelete.category)} (₱${expenseToDelete.amount})`,
                });
            }
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}