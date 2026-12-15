// src/hooks/useExpenses.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const EXPENSES_KEY = ['expenses'];
const CATEGORIES_KEY = ['expense-categories'];
const PAGE_SIZE = 1000;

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

    return useQuery({
        queryKey: [...EXPENSES_KEY, isDemo, startDate, endDate, page, pageSize, searchTerm, category, employeeName],
        queryFn: async () => {
            if (isDemo) {
                return { expenses: [], totalCount: 0, totalPages: 1, totalSum: 0 };
            }

            const from = (page - 1) * pageSize;
            const to = from + pageSize - 1;

            const applyFilters = (query) => {
                if (startDate) query = query.gte('expense_date', getManilaStartOfDay(startDate));
                if (endDate) query = query.lte('expense_date', getManilaEndOfDay(endDate));

                if (category && category !== 'All') {
                    query = query.eq('category', category);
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
            const payload = {
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                description: expenseData.description,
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
                return { weeklyTotal: 0, monthlyTotal: 0, grandTotal: 0 };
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
            if (isDemo) return [];
            const { data, error } = await supabase.from('expense_categories').select('*').order('name');
            if (error) throw error;
            return (data || []).filter(
                (cat) => String(cat?.name || '').trim().toLowerCase() !== 'maintenance'
            );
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

            const { error } = await supabase.from('expense_categories').insert([
                {
                    name,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: default_description || null,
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
                description: `Created new expense category: ${name}`,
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

            const { error } = await supabase
                .from('expense_categories')
                .update({
                    name,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: default_description || null,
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
                description: `Updated expense category: ${name}`,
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
            const updatePayload = {
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                description: expenseData.description,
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
                description: `Updated expense details for ${expenseData.category} (₱${expenseData.amount})${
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
                    description: `Deleted expense: ${expenseToDelete.category} (₱${expenseToDelete.amount})`,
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