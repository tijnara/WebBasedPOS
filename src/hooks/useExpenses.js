// src/hooks/useExpenses.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const EXPENSES_KEY = ['expenses'];
const CATEGORIES_KEY = ['expense-categories'];
const DEMO_STORE_ID = 900001;

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function escapeSqlLike(str) {
    return String(str || '').replace(/[%_\\]/g, '\\$&');
}

const getManilaStartOfDay = (dateStr) => {
    if (dateStr instanceof Date) return dateStr.toISOString();
    const clean = String(dateStr || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
        return new Date(`${clean}T00:00:00+08:00`).toISOString();
    }
    return new Date(dateStr).toISOString();
};

const getManilaEndOfDay = (dateStr) => {
    if (dateStr instanceof Date) return dateStr.toISOString();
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

function getSyntheticDemoExpenses() {
    const now = Date.now();
    return [
        {
            id: 9601,
            store_id: DEMO_STORE_ID,
            category: 'Supplies',
            description: 'Heat Seal & Sanitary Cap Liners (Demo Sample)',
            amount: 180,
            expense_date: new Date(now - 3 * 3600 * 1000).toISOString(),
            employee_name: null,
            staffName: 'Demo Admin',
            userColor: '#6ABF45',
        },
        {
            id: 9602,
            store_id: DEMO_STORE_ID,
            category: 'Delivery Fuel',
            description: 'Delivery Trike Route Fuel (Demo Sample)',
            amount: 150,
            expense_date: new Date(now - 26 * 3600 * 1000).toISOString(),
            employee_name: 'Sample Delivery Rider (Demo)',
            staffName: 'Demo Admin',
            userColor: '#6ABF45',
        },
        {
            id: 9603,
            store_id: DEMO_STORE_ID,
            category: 'Utilities',
            description: 'RO Booster Pump Electricity Allocation (Demo Sample)',
            amount: 420,
            expense_date: new Date(now - 72 * 3600 * 1000).toISOString(),
            employee_name: null,
            staffName: 'Demo Admin',
            userColor: '#6ABF45',
        },
    ];
}

const DEMO_EXPENSE_CATEGORIES = [
    {
        id: 9651,
        store_id: DEMO_STORE_ID,
        name: 'Supplies',
        default_amount: 180,
        default_description: 'Cap seals & liners (Demo)',
        is_recurring: false,
        is_recurring_daily: false,
        recurring_day: 1,
    },
    {
        id: 9652,
        store_id: DEMO_STORE_ID,
        name: 'Delivery Fuel',
        default_amount: 150,
        default_description: 'Route fuel (Demo)',
        is_recurring: false,
        is_recurring_daily: false,
        recurring_day: 1,
    },
    {
        id: 9653,
        store_id: DEMO_STORE_ID,
        name: 'Utilities',
        default_amount: 420,
        default_description: 'Station power & water (Demo)',
        is_recurring: false,
        is_recurring_daily: false,
        recurring_day: 1,
    },
];

function assertWritableAdminSession(fallbackUser, actionLabel = 'manage expenses') {
    const currentUser = useStore.getState().user || fallbackUser;
    if (
        !currentUser ||
        currentUser.isDemo ||
        Number(currentUser.store_id) === DEMO_STORE_ID
    ) {
        throw new Error('Demo Mode is read-only. Expense changes are not recorded.');
    }
    if (!isSameStoreAdmin(currentUser)) {
        throw new Error(`Only this store owner’s administrator can ${actionLabel}.`);
    }
    const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
    if (!storeId) {
        throw new Error(`A valid store_id is required to ${actionLabel}.`);
    }
    return { currentUser, storeId };
}

export function useExpenses({
                                startDate,
                                endDate,
                                page = 1,
                                pageSize = 20,
                                searchTerm = '',
                                category = 'All',
                                employeeName = 'all',
                                storeId = undefined,
                            } = {}) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            ...EXPENSES_KEY,
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            startDate,
            endDate,
            page,
            pageSize,
            searchTerm,
            category,
            employeeName,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const cleanTerm = String(searchTerm || '').trim().toLowerCase();

            if (isDemo) {
                let list = getSyntheticDemoExpenses();

                if (startDate) {
                    const minMs = new Date(getManilaStartOfDay(startDate)).getTime();
                    list = list.filter((e) => new Date(e.expense_date).getTime() >= minMs);
                }
                if (endDate) {
                    const maxMs = new Date(getManilaEndOfDay(endDate)).getTime();
                    list = list.filter((e) => new Date(e.expense_date).getTime() <= maxMs);
                }
                if (category && category !== 'All') {
                    list = list.filter((e) => e.category === category);
                }
                if (employeeName && employeeName !== 'all') {
                    list = list.filter((e) => e.employee_name === employeeName);
                }
                if (cleanTerm) {
                    list = list.filter((e) =>
                        String(e.description || '').toLowerCase().includes(cleanTerm)
                    );
                }

                const totalSum = list.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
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

            if (!targetStoreId) {
                return { expenses: [], totalCount: 0, totalPages: 1, totalSum: 0 };
            }

            const from = (page - 1) * pageSize;
            const to = from + pageSize - 1;

            const applyFilters = (query) => {
                query = query.eq('store_id', targetStoreId);

                if (startDate) query = query.gte('expense_date', getManilaStartOfDay(startDate));
                if (endDate) query = query.lte('expense_date', getManilaEndOfDay(endDate));

                if (category && category !== 'All') {
                    query = query.eq('category', category);
                }

                if (employeeName && employeeName !== 'all') {
                    query = query.eq('employee_name', employeeName);
                }

                if (cleanTerm) {
                    query = query.ilike('description', `%${escapeSqlLike(cleanTerm)}%`);
                }
                return query;
            };

            let mainQuery = supabase
                .from('expenses')
                .select('*, users:created_by(name, color)', { count: 'exact' })
                .order('expense_date', { ascending: false })
                .range(from, to);

            let sumQuery = supabase.from('expenses').select('amount');

            mainQuery = applyFilters(mainQuery);
            sumQuery = applyFilters(sumQuery);

            const [mainRes, sumRes] = await Promise.all([mainQuery, sumQuery]);

            if (mainRes.error) throw mainRes.error;
            if (sumRes.error) throw sumRes.error;

            const totalSum = (sumRes.data || []).reduce(
                (acc, curr) => acc + (Number(curr.amount) || 0),
                0
            );

            const expenses = (mainRes.data || []).map((e) => ({
                ...e,
                staffName: e.users?.name || 'Unknown',
                userColor: e.users?.color || '#374151',
            }));

            const totalCount = mainRes.count || 0;

            return {
                expenses,
                totalCount,
                totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
                totalSum,
            };
        },
    });
}

export function useCreateExpense() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (expenseData) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'create expenses'
            );

            const parsedAmount = parseFloat(expenseData?.amount);
            if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
                throw new Error('A valid non-negative expense amount is required.');
            }

            const rawDate = String(expenseData?.expense_date || '').trim();
            const normalizedIso = !rawDate
                ? new Date().toISOString()
                : /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                    ? new Date(`${rawDate}T12:00:00+08:00`).toISOString()
                    : new Date(rawDate).toISOString();

            const payload = {
                store_id: storeId,
                amount: parsedAmount,
                category: expenseData.category,
                description: expenseData.description,
                expense_date: normalizedIso,
                created_by: toNumericUserId(expenseData.created_by ?? currentUser?.id),
                employee_name: expenseData.employee_name || null,
            };
            const { error } = await supabase.from('expenses').insert([payload]);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'EXPENSE',
                description: `Recorded expense of ₱${payload.amount} for ${payload.category} (${payload.description})`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
            queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useExpenseSummary(dateFrom, dateTo, selectedMonth, storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            'expense-summary',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            dateFrom,
            dateTo,
            selectedMonth,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                const demoList = getSyntheticDemoExpenses();
                const grandTotal = demoList.reduce((acc, e) => acc + Number(e.amount || 0), 0);
                return {
                    weeklyTotal: 330,
                    monthlyTotal: grandTotal,
                    grandTotal,
                };
            }

            if (!targetStoreId) {
                return { weeklyTotal: 0, monthlyTotal: 0, grandTotal: 0 };
            }

            const baselineCutoffIso = new Date('2026-04-20T00:00:00+08:00').toISOString();
            const { data: allTimeData, error: allTimeError } = await supabase
                .from('expenses')
                .select('amount')
                .eq('store_id', targetStoreId)
                .gte('expense_date', baselineCutoffIso);

            if (allTimeError) throw allTimeError;
            const grandTotal =
                allTimeData?.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0) || 0;

            let monthlyTotal = 0;
            if (selectedMonth && /^\d{4}-\d{2}$/.test(String(selectedMonth))) {
                const [year, month] = String(selectedMonth).split('-');
                const endDay = String(new Date(Number(year), Number(month), 0).getDate()).padStart(
                    2,
                    '0'
                );

                const startOfMonthStr = `${selectedMonth}-01`;
                const endOfMonthStr = `${selectedMonth}-${endDay}`;

                const { data: monthData, error: monthError } = await supabase
                    .from('expenses')
                    .select('amount')
                    .eq('store_id', targetStoreId)
                    .gte('expense_date', getManilaStartOfDay(startOfMonthStr))
                    .lte('expense_date', getManilaEndOfDay(endOfMonthStr));

                if (monthError) throw monthError;
                monthlyTotal =
                    monthData?.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0) || 0;
            }

            let weeklyTotal = 0;
            if (dateFrom && dateTo) {
                const { data: weekData, error: weekError } = await supabase
                    .from('expenses')
                    .select('amount')
                    .eq('store_id', targetStoreId)
                    .gte('expense_date', getManilaStartOfDay(dateFrom))
                    .lte('expense_date', getManilaEndOfDay(dateTo));

                if (weekError) throw weekError;
                weeklyTotal =
                    weekData?.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0) || 0;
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

export function useExpenseCategories(storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            ...CATEGORIES_KEY,
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) return DEMO_EXPENSE_CATEGORIES;
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('expense_categories')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('name');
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

    return useMutation({
        mutationFn: async ({
                               name,
                               default_amount,
                               default_description,
                               is_recurring,
                               is_recurring_daily,
                               recurring_day,
                           }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'create expense categories'
            );

            const cleanName = String(name || '').trim();
            if (!cleanName) throw new Error('Category name is required.');

            const { error } = await supabase.from('expense_categories').insert([
                {
                    store_id: storeId,
                    name: cleanName,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: default_description || null,
                    is_recurring: Boolean(is_recurring),
                    is_recurring_daily: Boolean(is_recurring_daily),
                    recurring_day: parseRecurringDay(recurring_day),
                    created_by: toNumericUserId(currentUser?.id),
                },
            ]);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'CATEGORY',
                description: `Created new expense category: ${cleanName}`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateExpenseCategory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
                               id,
                               name,
                               default_amount,
                               default_description,
                               is_recurring,
                               is_recurring_daily,
                               recurring_day,
                           }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                null,
                'update expense categories'
            );

            const cleanName = String(name || '').trim();
            if (!id || !cleanName) throw new Error('Category ID and name are required.');

            const { error } = await supabase
                .from('expense_categories')
                .update({
                    name: cleanName,
                    default_amount: default_amount ? parseFloat(default_amount) : null,
                    default_description: default_description || null,
                    is_recurring: Boolean(is_recurring),
                    is_recurring_daily: Boolean(is_recurring_daily),
                    recurring_day: parseRecurringDay(recurring_day),
                })
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'CATEGORY',
                description: `Updated expense category: ${cleanName}`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, ...expenseData }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                null,
                'update expenses'
            );
            if (!id) throw new Error('Expense ID is required.');

            const parsedAmount = parseFloat(expenseData?.amount);
            if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
                throw new Error('A valid non-negative expense amount is required.');
            }

            const rawDate = String(expenseData.expense_date || '').trim();
            const normalizedIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                ? new Date(`${rawDate}T12:00:00+08:00`).toISOString()
                : new Date(rawDate).toISOString();

            const { error } = await supabase
                .from('expenses')
                .update({
                    amount: parsedAmount,
                    category: expenseData.category,
                    description: expenseData.description,
                    expense_date: normalizedIso,
                    employee_name: expenseData.employee_name || null,
                })
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'EXPENSE',
                description: `Updated expense details for ${expenseData.category} (₱${parsedAmount})`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
            queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useDeleteExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                null,
                'delete expenses'
            );
            if (!id) throw new Error('Expense ID is required.');

            const { data: expenseToDelete } = await supabase
                .from('expenses')
                .select('category, amount, description')
                .eq('id', id)
                .eq('store_id', storeId)
                .maybeSingle();

            const { error } = await supabase
                .from('expenses')
                .delete()
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            if (expenseToDelete) {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'EXPENSE',
                    description: `Deleted expense: ${expenseToDelete.category} (₱${expenseToDelete.amount})`,
                });
            }
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: EXPENSES_KEY });
            queryClient.invalidateQueries({ queryKey: ['expense-summary'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}