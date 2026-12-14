// src/components/pages/ExpensesPage.jsx
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Head from 'next/head';
import currency from 'currency.js';
import { parseISO, format, subWeeks, addWeeks, subDays, addDays } from 'date-fns';
import {
    Utensils, Car, ShoppingBag, Zap, Receipt, BarChart3,
    Calendar, Clock, User, FileText, Hash, Pencil
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useQueryClient } from '@tanstack/react-query';

// Extracted Hooks
import {
    useExpenses, useCreateExpense, useUpdateExpense, useDeleteExpense,
    useExpenseSummary, useExpenseCategories, useCreateExpenseCategory,
    useUpdateExpenseCategory
} from '../../hooks/useExpenses';
import { useEmployees } from '../../hooks/useEmployees';
import { useSalesSummary } from '../../hooks/useSalesSummary';
import { useDebounce } from '../../hooks/useDebounce';
import {
    useAutoSyncExpenses,
    clearAutoSyncMarkersForExpense,
    getManilaNowParts,
    getManilaDateString
} from '../../hooks/useAutoSyncExpenses';
import { useMonthlyComparison } from '../../hooks/useMonthlyComparison';
import { useWeeklyComparison } from '../../hooks/useWeeklyComparison';

// Extracted Components
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Input, Label, Select
} from '../ui';
import ExpenseForm from '../expenses/ExpenseForm';
import ExpenseFilters from '../expenses/ExpenseFilters';
import ExpenseList from '../expenses/ExpenseList';
import ExpenseModals from '../expenses/ExpenseModals';
import FinancialPerformanceSection from '../expenses/FinancialPerformanceSection';
import ExpensesProductTour from '../expenses/ExpensesProductTour';

const categoryStyles = {
    'Food': { icon: Utensils, colorClass: 'bg-orange-100 text-orange-600' },
    'Transport': { icon: Car, colorClass: 'bg-blue-100 text-blue-600' },
    'Shopping': { icon: ShoppingBag, colorClass: 'bg-pink-100 text-pink-600' },
    'Bills': { icon: Zap, colorClass: 'bg-emerald-100 text-emerald-600' }
};

const capitalizeWords = (str) => {
    return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

const formatPeso = (val) => currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

const formatManilaDateLong = (rawVal) => {
    if (!rawVal) return '—';
    const str = String(rawVal);
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T12:00:00+08:00` : str;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return str;
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    }).format(d);
};

const formatManilaTime = (rawVal) => {
    if (!rawVal) return '—';
    const d = new Date(rawVal);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    }).format(d);
};

const getManilaWeekBounds = (dateObj = new Date()) => {
    const manila = getManilaNowParts(dateObj);
    const daysSinceMonday = (manila.dayOfWeek + 6) % 7;
    const mondayUtc = new Date(Date.UTC(manila.year, manila.month - 1, manila.day - daysSinceMonday));
    const sundayUtc = new Date(Date.UTC(manila.year, manila.month - 1, manila.day - daysSinceMonday + 6));
    return {
        todayStr: manila.dateStr,
        weekStartStr: mondayUtc.toISOString().slice(0, 10),
        weekEndStr: sundayUtc.toISOString().slice(0, 10)
    };
};

const isExcludedMaintenanceCategory = (catName) =>
    String(catName || '').trim().toLowerCase() === 'maintenance';

// Only auto-sync weekly recurring categories once their scheduled weekday in the current Manila week has arrived
const isRecurringCategoryDue = (cat, weekStartStr, todayStr) => {
    if (!cat) return false;
    if (cat.is_recurring_daily) return true;
    if (!cat.is_recurring) return false;

    const rawDay = Number(cat.recurring_day ?? 1);
    const normalizedDay = Number.isFinite(rawDay) ? ((rawDay % 7) + 7) % 7 : 1;
    const offsetFromMonday = normalizedDay === 0 ? 6 : normalizedDay - 1;

    const [y, m, d] = weekStartStr.split('-').map(Number);
    const scheduledUtc = new Date(Date.UTC(y, m - 1, d + offsetFromMonday));
    const scheduledDateStr = scheduledUtc.toISOString().slice(0, 10);

    return scheduledDateStr <= todayStr;
};

const EMPTY_EXPENSES = [];

export default function ExpensesPage() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);

    const { todayStr, initialDateFrom, initialDateTo } = useMemo(() => {
        const bounds = getManilaWeekBounds(new Date());
        return {
            todayStr: bounds.todayStr,
            initialDateFrom: bounds.weekStartStr,
            initialDateTo: bounds.weekEndStr
        };
    }, []);

    const initialSearchTerm = '';
    const initialFilterCategory = 'All';
    const initialFilterEmployee = 'all';

    // Mobile Navigation Sub-Tab State ('operations' | 'analytics')
    const [mobileTab, setMobileTab] = useState('operations');

    const [dateFrom, setDateFrom] = useState(initialDateFrom);
    const [dateTo, setDateTo] = useState(initialDateTo);
    const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
    const [filterCategory, setFilterCategory] = useState(initialFilterCategory);
    const [filterEmployee, setFilterEmployee] = useState(initialFilterEmployee);
    const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));
    const [groupBy, setGroupBy] = useState('date');
    const debouncedSearch = useDebounce(searchTerm, 400);

    // Selected expense item for full-details modal & edit modal
    const [detailExpense, setDetailExpense] = useState(null);
    const [modalEditExpense, setModalEditExpense] = useState(null);
    const [editAmount, setEditAmount] = useState('');
    const [editCategory, setEditCategory] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editExpenseDate, setEditExpenseDate] = useState(todayStr);
    const [editEmployeeName, setEditEmployeeName] = useState('');

    // Bulk selection state for mass expense deletions
    const [selectedExpenseIds, setSelectedExpenseIds] = useState([]);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);

    // Trigger counter to re-run recurring auto-sync once after deletions
    const [syncTick, setSyncTick] = useState(0);

    const [page, setPage] = useState(1);
    const pageSize = 1000;

    const { data: employees = [] } = useEmployees();

    const fetchStart = dateFrom ? format(subDays(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd') : undefined;
    const fetchEnd = dateTo ? format(addDays(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd') : undefined;

    const { data: expensesQueryData, isLoading, isFetching } = useExpenses({
        startDate: fetchStart,
        endDate: fetchEnd,
        page: 1,
        pageSize,
        searchTerm: debouncedSearch,
        category: filterCategory,
        employeeName: filterEmployee
    });

    const rawExpenses = expensesQueryData?.expenses || EMPTY_EXPENSES;
    const expensesSignature = useMemo(
        () =>
            rawExpenses
                .map((e) => `${e.id}:${e.amount}:${e.expense_date}:${e.category}:${e.description}`)
                .join('|'),
        [rawExpenses]
    );
    const expenses = useMemo(
        () => rawExpenses,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [expensesSignature]
    );

    const { data: summary } = useExpenseSummary(fetchStart, fetchEnd, selectedMonth);
    const { data: rawCategories = [] } = useExpenseCategories();

    // Exclude 'Maintenance' from category dropdowns, filters, and recurring auto-sync
    const filteredCategoryList = useMemo(
        () => (rawCategories || []).filter((c) => !isExcludedMaintenanceCategory(c?.name)),
        [rawCategories]
    );
    const categorySignature = useMemo(
        () =>
            filteredCategoryList
                .map(
                    (c) =>
                        `${c?.id ?? c?.name}:${c?.is_recurring_daily ? 1 : 0}:${c?.is_recurring ? 1 : 0}:${c?.recurring_day ?? 1}:${c?.default_amount ?? 0}:${c?.default_description ?? ''}`
                )
                .join('|'),
        [filteredCategoryList]
    );
    const categories = useMemo(
        () => filteredCategoryList,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [categorySignature]
    );

    const dueAutoSyncCategories = useMemo(() => {
        const currentBounds = getManilaWeekBounds(new Date());
        return categories.filter((c) =>
            isRecurringCategoryDue(c, currentBounds.weekStartStr, currentBounds.todayStr)
        );
    }, [categories]);

    const { data: salesSummary } = useSalesSummary({
        startDate: dateFrom ? new Date(`${dateFrom}T00:00:00+08:00`) : undefined,
        endDate: dateTo ? new Date(`${dateTo}T23:59:59.999+08:00`) : undefined
    });

    const { validExpenses, localTotalSum, localTotalCount } = useMemo(() => {
        if (!expenses || expenses.length === 0) return { validExpenses: EMPTY_EXPENSES, localTotalSum: 0, localTotalCount: 0 };
        const start = new Date(`${dateFrom}T00:00:00+08:00`);
        const end = new Date(`${dateTo}T23:59:59.999+08:00`);
        const valid = expenses.filter(exp => {
            const rawDate = String(exp.expense_date || '');
            const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                ? `${rawDate}T12:00:00+08:00`
                : rawDate;
            const expDate = new Date(normalizedDate);
            if (Number.isNaN(expDate.getTime())) return false;
            return expDate >= start && expDate <= end;
        });
        const sum = valid.reduce((acc, exp) => acc + Number(exp.amount), 0);
        return { validExpenses: valid, localTotalSum: sum, localTotalCount: valid.length };
    }, [expenses, dateFrom, dateTo]);

    useEffect(() => {
        setSelectedExpenseIds((prev) => {
            if (!prev.length) return prev;
            const visibleIds = new Set(validExpenses.map((e) => e.id));
            const next = prev.filter((id) => visibleIds.has(id));
            return next.length === prev.length ? prev : next;
        });
    }, [validExpenses]);

    const weekGrossSales = salesSummary?.totalRevenue || 0;
    const weekNetSales = weekGrossSales - localTotalSum;
    const weekNetMargin = weekGrossSales > 0 ? ((weekNetSales / weekGrossSales) * 100).toFixed(1) : '0.0';

    const { monthlyComparisonData, momNetGrowth } = useMonthlyComparison(selectedMonth);
    const { data: previousWeekData } = useWeeklyComparison(dateFrom, dateTo);

    const wowNetGrowth = useMemo(() => {
        if (!previousWeekData) return null;
        const cur = weekNetSales;
        const prev = previousWeekData.net;
        if (!prev || prev === 0) return cur > 0 ? 100 : 0;
        const pct = ((cur - prev) / Math.abs(prev)) * 100;
        if (!isFinite(pct) || Math.abs(pct) > 9999) return cur >= prev ? 999 : -999;
        return Number(pct.toFixed(1));
    }, [weekNetSales, previousWeekData]);

    const createExpense = useCreateExpense();
    const { mutateAsync: mutateCreateExpenseAsync } = createExpense;
    const stableCreateExpense = useMemo(
        () => ({ mutateAsync: mutateCreateExpenseAsync }),
        [mutateCreateExpenseAsync]
    );

    useAutoSyncExpenses({
        categories: dueAutoSyncCategories,
        user,
        isFetching,
        createExpense: stableCreateExpense,
        queryClient,
        addToast,
        syncTick
    });

    const groupedExpenses = useMemo(() => {
        if (groupBy === 'none') return { 'All Expenses': validExpenses };
        const sortedExpenses = [...validExpenses].sort((a, b) => new Date(b.expense_date) - new Date(a.expense_date));

        if (groupBy === 'category') {
            return sortedExpenses.reduce((acc, exp) => {
                const key = exp.category || 'Uncategorized';
                if (!acc[key]) acc[key] = [];
                acc[key].push(exp);
                return acc;
            }, {});
        }

        if (groupBy === 'date') {
            return sortedExpenses.reduce((acc, exp) => {
                const rawDate = String(exp.expense_date || '');
                const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
                    ? `${rawDate}T12:00:00+08:00`
                    : rawDate;
                const d = new Date(normalizedDate);
                const key = Number.isNaN(d.getTime())
                    ? rawDate
                    : new Intl.DateTimeFormat('en-US', {
                        timeZone: 'Asia/Manila',
                        weekday: 'short',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                    }).format(d);
                if (!acc[key]) acc[key] = [];
                acc[key].push(exp);
                return acc;
            }, {});
        }
        return {};
    }, [validExpenses, groupBy]);

    const updateExpense = useUpdateExpense();
    const deleteExpense = useDeleteExpense();
    const createCategory = useCreateExpenseCategory();
    const updateCategory = useUpdateExpenseCategory();

    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('Payment for ');
    const [expenseDate, setExpenseDate] = useState(todayStr);
    const [employeeName, setEmployeeName] = useState('');
    const [editingExpense, setEditingExpense] = useState(null);

    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [catForm, setCatForm] = useState({
        id: null,
        name: '',
        default_amount: '',
        default_description: '',
        is_recurring: false,
        is_recurring_daily: false,
        recurring_day: 1
    });
    const [reasonModal, setReasonModal] = useState({ show: false, expense: null });
    const [reasonText, setReasonText] = useState('');

    const notify = useCallback((title, description, variant = 'success') => {
        addToast?.({
            title,
            description,
            message: description,
            variant,
            type: variant === 'destructive' ? 'error' : variant
        });
    }, [addToast]);

    const handleViewExpenseDetails = useCallback((exp) => {
        if (!exp) return;
        setDetailExpense(exp);
    }, []);

    const handleToggleSelectExpense = useCallback((expenseId) => {
        setSelectedExpenseIds((prev) =>
            prev.includes(expenseId) ? prev.filter((id) => id !== expenseId) : [...prev, expenseId]
        );
    }, []);

    const handleToggleSelectAllExpenses = useCallback(() => {
        const visibleIds = validExpenses.map((e) => e.id);
        if (!visibleIds.length) return;
        setSelectedExpenseIds((prev) => {
            const allSelected = visibleIds.every((id) => prev.includes(id));
            if (allSelected) {
                const visibleSet = new Set(visibleIds);
                return prev.filter((id) => !visibleSet.has(id));
            }
            return Array.from(new Set([...prev, ...visibleIds]));
        });
    }, [validExpenses]);

    const handleClearSelectedExpenses = useCallback(() => {
        setSelectedExpenseIds([]);
    }, []);

    const handleBulkDeleteClick = async () => {
        if (!selectedExpenseIds.length || isBulkDeleting) return;
        if (isDemo) {
            notify('Demo Mode', 'Deleting expenses is disabled in demo mode.', 'warning');
            return;
        }

        const count = selectedExpenseIds.length;
        if (!window.confirm(`Are you sure you want to delete ${count} selected ${count === 1 ? 'expense' : 'expenses'}? This cannot be undone.`)) {
            return;
        }

        setIsBulkDeleting(true);
        try {
            const idsToDelete = [...selectedExpenseIds];
            const targetsToDelete = validExpenses.filter((e) => idsToDelete.includes(e.id));
            await Promise.all(idsToDelete.map((id) => deleteExpense.mutateAsync(id)));
            targetsToDelete.forEach((exp) => clearAutoSyncMarkersForExpense(exp));
            setSelectedExpenseIds((prev) => prev.filter((id) => !idsToDelete.includes(id)));
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['expenses'] }),
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] })
            ]);
            setSyncTick((n) => n + 1);
            notify('Expenses Deleted', `Removed ${count} selected ${count === 1 ? 'expense' : 'expenses'}.`, 'success');
        } catch (error) {
            notify('Bulk Delete Failed', error.message || 'Could not delete selected expenses.', 'destructive');
        } finally {
            setIsBulkDeleting(false);
        }
    };

    const handleCategoryChange = (val) => {
        if (val === 'ADD_NEW') {
            if (isDemo) {
                notify('Demo Mode', 'Adding categories is disabled in demo mode.', 'warning');
                return;
            }
            setCatForm({
                id: null,
                name: '',
                default_amount: '',
                default_description: '',
                is_recurring: false,
                is_recurring_daily: false,
                recurring_day: 1
            });
            setShowCategoryModal(true);
            return;
        }
        setCategory(val);
        const selectedCat = categories.find(c => c.name === val);
        if (selectedCat) {
            setAmount(selectedCat.default_amount ? selectedCat.default_amount.toString() : '');
            setDescription(selectedCat.default_description || 'Payment for ');
        }
    };

    const handleSaveCategory = async () => {
        if (isDemo) {
            notify('Demo Mode', 'Saving categories is disabled in demo mode.', 'warning');
            return;
        }
        const { id, name, default_amount, default_description, is_recurring, is_recurring_daily, recurring_day } = catForm;
        if (!name.trim()) return;

        const capitalizedName = capitalizeWords(name);
        if (isExcludedMaintenanceCategory(capitalizedName)) {
            notify('Category Disabled', 'Maintenance category is disabled on Expenses.', 'warning');
            return;
        }
        const capitalizedDescription = capitalizeWords(default_description);

        try {
            if (id) {
                await updateCategory.mutateAsync({
                    id,
                    name: capitalizedName,
                    default_amount,
                    default_description: capitalizedDescription,
                    is_recurring,
                    is_recurring_daily,
                    recurring_day
                });
                notify('Success', 'Category updated.', 'success');
            } else {
                if (categories.some(c => c.name.toLowerCase() === capitalizedName.toLowerCase())) {
                    notify('Error', 'Category already exists.', 'destructive');
                    return;
                }
                await createCategory.mutateAsync({
                    name: capitalizedName,
                    default_amount,
                    default_description: capitalizedDescription,
                    is_recurring,
                    is_recurring_daily,
                    recurring_day
                });
                notify('Success', 'Category created.', 'success');
            }
            setCategory(capitalizedName);
            setAmount(default_amount ? default_amount.toString() : '');
            setDescription(capitalizedDescription || 'Payment for ');
            setShowCategoryModal(false);
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const handleEditCategory = () => {
        if (isDemo) {
            notify('Demo Mode', 'Editing categories is disabled in demo mode.', 'warning');
            return;
        }
        const selectedCat = categories.find(c => c.name === category);
        if (selectedCat) {
            setCatForm({
                id: selectedCat.id,
                name: selectedCat.name,
                default_amount: selectedCat.default_amount || '',
                default_description: selectedCat.default_description || '',
                is_recurring: selectedCat.is_recurring || false,
                is_recurring_daily: selectedCat.is_recurring_daily || false,
                recurring_day: selectedCat.recurring_day ?? 1
            });
            setShowCategoryModal(true);
        }
    };

    const handleManualSubmit = async (e) => {
        e.preventDefault();
        if (!amount || !description || !category || !expenseDate) return;

        const capitalizedDescription = capitalizeWords(description);

        const manilaNow = getManilaNowParts(new Date());
        const localISOString = `${expenseDate}T${manilaNow.hour}:${manilaNow.minute}:${manilaNow.second}+08:00`;
        const exactCreatedAt = new Date().toISOString();

        const currentStaffName = user?.name || user?.username || 'Staff';

        try {
            if (editingExpense) {
                await updateExpense.mutateAsync({
                    id: editingExpense.id,
                    amount,
                    category,
                    description: capitalizedDescription,
                    expense_date: localISOString,
                    employee_name: category === 'Salary' ? employeeName : null
                });
                setEditingExpense(null);
                notify('Expense Updated', 'Transaction updated.', 'success');
            } else {
                await createExpense.mutateAsync({
                    amount,
                    category,
                    description: capitalizedDescription,
                    expense_date: localISOString,
                    created_at: exactCreatedAt,
                    user_id: user?.id || null,
                    created_by: user?.id || null,
                    staff_name: currentStaffName,
                    employee_name: category === 'Salary' ? employeeName : null
                });
                notify('Expense Added', 'Transaction saved.', 'success');
            }
            setAmount('');
            setDescription('Payment for ');
            setExpenseDate(todayStr);
            setCategory('');
            setEmployeeName('');
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const handleEditClick = (exp) => {
        if (!exp) return;
        if (isDemo) {
            notify('Demo Mode', 'Editing expenses is disabled in demo mode.', 'warning');
            return;
        }
        const rawDate = String(exp.expense_date || '');
        const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
            ? `${rawDate}T12:00:00+08:00`
            : rawDate;
        const parsedDateStr = rawDate ? getManilaDateString(new Date(normalizedDate)) : todayStr;

        setModalEditExpense(exp);
        setEditAmount(exp.amount ?? '');
        setEditCategory(isExcludedMaintenanceCategory(exp.category) ? '' : (exp.category || ''));
        setEditDescription(exp.description || '');
        setEditEmployeeName(exp.employee_name || '');
        setEditExpenseDate(parsedDateStr || todayStr);
    };

    const closeEditModal = () => {
        setModalEditExpense(null);
        setEditAmount('');
        setEditCategory('');
        setEditDescription('');
        setEditExpenseDate(todayStr);
        setEditEmployeeName('');
    };

    const handleSaveModalEdit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!modalEditExpense) return;
        if (isDemo) {
            notify('Demo Mode', 'Editing expenses is disabled in demo mode.', 'warning');
            return;
        }
        if (editAmount === '' || editAmount === null || Number.isNaN(Number(editAmount)) || !editDescription.trim() || !editCategory || !editExpenseDate) {
            notify('Missing Fields', 'Please fill out amount, category, date, and description.', 'destructive');
            return;
        }

        const capitalizedDescription = capitalizeWords(editDescription.trim());
        const manilaNow = getManilaNowParts(new Date());
        const localISOString = `${editExpenseDate}T${manilaNow.hour}:${manilaNow.minute}:${manilaNow.second}+08:00`;

        try {
            await updateExpense.mutateAsync({
                id: modalEditExpense.id,
                amount: editAmount,
                category: editCategory,
                description: capitalizedDescription,
                expense_date: localISOString,
                employee_name: editCategory === 'Salary' ? editEmployeeName : null
            });
            notify('Expense Updated', 'Transaction updated.', 'success');
            closeEditModal();
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const handleDeleteClick = async (id) => {
        if (isDemo) {
            notify('Demo Mode', 'Deleting expenses is disabled in demo mode.', 'warning');
            return;
        }
        if (window.confirm('Are you sure you want to delete this expense?')) {
            try {
                const targetExp = validExpenses.find((e) => e.id === id) || expenses.find((e) => e.id === id);
                await deleteExpense.mutateAsync(id);
                if (targetExp) {
                    clearAutoSyncMarkersForExpense(targetExp);
                }
                setSelectedExpenseIds((prev) => prev.filter((itemId) => itemId !== id));
                await Promise.all([
                    queryClient.invalidateQueries({ queryKey: ['expenses'] }),
                    queryClient.invalidateQueries({ queryKey: ['expense-summary'] })
                ]);
                setSyncTick((n) => n + 1);
                notify('Deleted', 'Expense removed.', 'success');
            } catch (error) {
                notify('Error', error.message, 'destructive');
            }
        }
    };

    const handleConfirmSkip = async () => {
        if (!reasonText.trim() || !reasonModal.expense) return;
        try {
            await updateExpense.mutateAsync({
                id: reasonModal.expense.id,
                amount: 0,
                category: reasonModal.expense.category,
                description: `[SKIPPED] ${reasonText} (Was: ${reasonModal.expense.description})`,
                expense_date: reasonModal.expense.expense_date
            });
            notify('Item Skipped', 'Recurring item voided for this week.', 'success');
            setReasonModal({ show: false, expense: null });
            setReasonText('');
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const cancelEdit = () => {
        setEditingExpense(null);
        setAmount('');
        setDescription('Payment for ');
        setExpenseDate(todayStr);
        setCategory('');
        setEmployeeName('');
    };

    const handleNextPage = () => {
        setPage(prev => prev + 1);
        setDateFrom(format(subWeeks(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
        setDateTo(format(subWeeks(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
    };

    const handlePrevPage = () => {
        if (page <= 1) return;
        setPage(prev => prev - 1);
        setDateFrom(format(addWeeks(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
        setDateTo(format(addWeeks(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
    };

    const handleResetFilters = () => {
        setDateFrom(initialDateFrom);
        setDateTo(initialDateTo);
        setSearchTerm(initialSearchTerm);
        setFilterCategory(initialFilterCategory);
        setFilterEmployee(initialFilterEmployee);
        setPage(1);
    };

    const detailLoggedBy =
        detailExpense?.staff_name ||
        detailExpense?.user_name ||
        detailExpense?.created_by_name ||
        user?.name ||
        'Staff';

    return (
        <div className="expenses-page w-full min-h-screen bg-background px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 lg:p-8 md:pb-8 dark:[color-scheme:dark]">
            <Head><title>Expenses &amp; Financial Performance | Seaside POS</title></Head>

            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.expenses-page) .main,
                    .app:has(.expenses-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.expenses-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.expenses-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
                .dark .expenses-page input[type="date"],
                .dark .expenses-page input[type="month"] {
                    color-scheme: dark;
                }
            `}</style>

            <div className="w-full max-w-7xl mx-auto space-y-2 sm:space-y-6">

                <div
                    id="tour-exp-mobile-tabs"
                    className="flex lg:hidden bg-surface p-1 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs"
                >
                    <button
                        type="button"
                        onClick={() => setMobileTab('operations')}
                        className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            mobileTab === 'operations'
                                ? 'bg-[#8DB600] text-white shadow-xs'
                                : 'text-text-muted hover:text-text'
                        }`}
                    >
                        <Receipt className="w-3.5 h-3.5 shrink-0" />
                        <span>Receipts &amp; Add</span>
                        {localTotalCount > 0 && (
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                mobileTab === 'operations'
                                    ? 'bg-black/20 text-white'
                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}>
                                {localTotalCount}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileTab('analytics')}
                        className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            mobileTab === 'analytics'
                                ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-xs'
                                : 'text-text-muted hover:text-text'
                        }`}
                    >
                        <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Analytics &amp; Margins</span>
                    </button>
                </div>

                <div id="tour-exp-performance" className={mobileTab === 'analytics' ? 'block' : 'hidden lg:block'}>
                    <FinancialPerformanceSection
                        dateFrom={dateFrom}
                        setDateFrom={setDateFrom}
                        setDateTo={setDateTo}
                        initialDateFrom={initialDateFrom}
                        dateTo={dateTo}
                        weekGrossSales={weekGrossSales}
                        localTotalSum={localTotalSum}
                        weekNetSales={weekNetSales}
                        weekNetMargin={weekNetMargin}
                        previousWeekData={previousWeekData}
                        wowNetGrowth={wowNetGrowth}
                        monthlyComparisonData={monthlyComparisonData}
                        momNetGrowth={momNetGrowth}
                        selectedMonth={selectedMonth}
                        setSelectedMonth={setSelectedMonth}
                    />
                </div>

                <div className={mobileTab === 'operations' ? 'block' : 'hidden lg:block'}>
                    <div className="w-full bg-transparent sm:bg-surface sm:shadow-xl flex flex-col lg:flex-row sm:rounded-2xl sm:border sm:border-slate-200/80 dark:sm:border-slate-800 overflow-hidden space-y-2 sm:space-y-0">
                        <div className="w-full lg:w-7/12 flex flex-col sm:bg-surface">
                            <div
                                id="tour-exp-summary"
                                className="bg-surface text-text p-3 sm:p-6 lg:p-8 rounded-xl sm:rounded-none sm:rounded-br-[3rem] shadow-xs sm:shadow-sm z-10 border border-slate-200/80 dark:border-slate-800 sm:border-0 sm:border-b"
                            >
                                <div className="flex justify-between items-start gap-2 mb-2.5 sm:mb-4">
                                    <div className="min-w-0">
                                        <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2 text-text">
                                            <Receipt className="text-emerald-600 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                                            <span>Expense Operations</span>
                                        </h1>
                                        <p className="text-xs text-text-muted mt-0.5">
                                            Record payouts, daily operations, and recurring utilities
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-text-muted text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                                            {dateFrom === initialDateFrom ? 'Week Gross' : 'Period Gross'}
                                        </p>
                                        <p className="text-sm sm:text-lg font-bold text-emerald-600 font-mono">
                                            {formatPeso(salesSummary?.totalRevenue || 0)}
                                        </p>
                                        <p className="text-text-muted text-[9px] sm:text-[10px] font-bold uppercase tracking-wider mt-1">
                                            {dateFrom === initialDateFrom ? 'Week Net' : 'Period Net'}
                                        </p>
                                        <p className="text-base sm:text-xl font-black font-mono" style={{ color: weekNetSales >= 0 ? '#10b981' : '#dc2626' }}>
                                            {weekNetSales >= 0 ? '+' : ''}{formatPeso(weekNetSales)}
                                        </p>
                                    </div>
                                </div>

                                <p className="text-text-muted text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Selected Period Expenses</p>
                                <h2 className="text-2xl sm:text-4xl font-extrabold font-mono mb-2.5 sm:mb-4 text-red-600">{formatPeso(localTotalSum || 0)}</h2>

                                <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-8 border-t border-slate-100 dark:border-slate-800 pt-2.5 sm:pt-3 items-start sm:items-end">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                            <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted">Monthly Filter</p>
                                            <input
                                                type="month"
                                                value={selectedMonth}
                                                onChange={(e) => setSelectedMonth(e.target.value)}
                                                className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:[color-scheme:dark]"
                                            />
                                        </div>
                                        <p className="text-sm sm:text-base font-bold font-mono text-text">{formatPeso(summary?.monthlyTotal || 0)}</p>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted mb-1 pb-0.5 sm:pb-1">All-Time Expenses</p>
                                        <p className="text-sm sm:text-base font-bold font-mono text-text">{formatPeso(summary?.grandTotal || 0)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="px-0 pt-2 sm:p-6 space-y-2 sm:space-y-6">
                                <div
                                    id="tour-exp-form"
                                    className="bg-surface rounded-xl sm:rounded-none p-3 sm:p-0 border border-slate-200/80 dark:border-slate-800 sm:border-0 shadow-xs sm:shadow-none"
                                >
                                    <ExpenseForm
                                        amount={amount}
                                        setAmount={setAmount}
                                        category={category}
                                        handleCategoryChange={handleCategoryChange}
                                        description={description}
                                        setDescription={setDescription}
                                        expenseDate={expenseDate}
                                        setExpenseDate={setExpenseDate}
                                        employeeName={employeeName}
                                        setEmployeeName={setEmployeeName}
                                        editingExpense={editingExpense}
                                        cancelEdit={cancelEdit}
                                        handleManualSubmit={handleManualSubmit}
                                        handleEditCategory={handleEditCategory}
                                        categories={categories}
                                        employees={employees}
                                        isDemo={isDemo}
                                        isPending={createExpense.isPending || updateExpense.isPending}
                                    />
                                </div>

                                <div
                                    id="tour-exp-filters"
                                    className="bg-surface rounded-xl sm:rounded-none p-3 sm:p-0 border border-slate-200/80 dark:border-slate-800 sm:border-0 shadow-xs sm:shadow-none"
                                >
                                    <ExpenseFilters
                                        searchTerm={searchTerm}
                                        setSearchTerm={setSearchTerm}
                                        filterCategory={filterCategory}
                                        setFilterCategory={setFilterCategory}
                                        filterEmployee={filterEmployee}
                                        setFilterEmployee={setFilterEmployee}
                                        dateFrom={dateFrom}
                                        setDateFrom={setDateFrom}
                                        dateTo={dateTo}
                                        setDateTo={setDateTo}
                                        setPage={setPage}
                                        handleResetFilters={handleResetFilters}
                                        categories={categories}
                                        employees={employees}
                                    />
                                </div>
                            </div>
                        </div>

                        <div
                            id="tour-exp-list"
                            className="w-full lg:w-5/12 bg-surface flex flex-col p-3 sm:p-6 rounded-xl sm:rounded-none border border-slate-200/80 dark:border-slate-800 sm:border-0 lg:border-l h-full"
                        >
                            <ExpenseList
                                groupedExpenses={groupedExpenses}
                                isLoading={isLoading}
                                validExpenses={validExpenses}
                                localTotalSum={localTotalSum}
                                localTotalCount={localTotalCount}
                                groupBy={groupBy}
                                setGroupBy={setGroupBy}
                                categoryStyles={categoryStyles}
                                categories={categories}
                                employees={employees}
                                editingExpense={editingExpense}
                                handleEditClick={handleEditClick}
                                handleDeleteClick={handleDeleteClick}
                                onItemClick={handleViewExpenseDetails}
                                selectedExpenseIds={selectedExpenseIds}
                                onToggleSelectExpense={handleToggleSelectExpense}
                                onToggleSelectAllExpenses={handleToggleSelectAllExpenses}
                                onClearSelectedExpenses={handleClearSelectedExpenses}
                                onBulkDeleteClick={handleBulkDeleteClick}
                                isBulkDeleting={isBulkDeleting}
                                setReasonModal={setReasonModal}
                                setReasonText={setReasonText}
                                isDemo={isDemo}
                                page={page}
                                dateFrom={dateFrom}
                                handlePrevPage={handlePrevPage}
                                handleNextPage={handleNextPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Expense Item Full Details Modal */}
            <Dialog
                open={Boolean(detailExpense)}
                onOpenChange={(open) => {
                    if (!open) setDetailExpense(null);
                }}
            >
                <DialogContent className="w-[95vw] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                    <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Expense Item Details</span>
                        </DialogTitle>
                    </DialogHeader>

                    {detailExpense && (
                        <div className="p-5 space-y-4 text-xs sm:text-sm">
                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                        Amount
                                    </span>
                                    <span className="text-xl sm:text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                                        {formatPeso(detailExpense.amount || 0)}
                                    </span>
                                </div>
                                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 shrink-0">
                                    {detailExpense.category || 'Uncategorized'}
                                </span>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Full Description</span>
                                </div>
                                <p className="p-3 rounded-xl bg-white dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-medium break-words">
                                    {detailExpense.description || '—'}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Expense Date</span>
                                    </div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                                        {formatManilaDateLong(detailExpense.expense_date)}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                                        <span>Time Inputted (Manila)</span>
                                    </div>
                                    <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                        {formatManilaTime(detailExpense.created_at || detailExpense.expense_date)}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <User className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>{detailExpense.employee_name ? 'Employee / Logged By' : 'Logged By'}</span>
                                    </div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                        {detailExpense.employee_name
                                            ? `${detailExpense.employee_name} (by ${detailLoggedBy})`
                                            : detailLoggedBy}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        <Hash className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Record ID</span>
                                    </div>
                                    <div className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                                        #{detailExpense.id}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex flex-wrap items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDetailExpense(null)}
                            className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Close
                        </Button>
                        {detailExpense && !isDemo && (
                            <Button
                                type="button"
                                onClick={() => {
                                    const target = detailExpense;
                                    setDetailExpense(null);
                                    handleEditClick(target);
                                }}
                                className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer"
                            >
                                Edit Expense
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Expense Modal */}
            <Dialog
                open={Boolean(modalEditExpense)}
                onOpenChange={(open) => {
                    if (!open) closeEditModal();
                }}
            >
                <DialogContent className="w-[95vw] sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                    <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Pencil className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                            <span>Edit Expense #{modalEditExpense?.id}</span>
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSaveModalEdit} className="p-5 space-y-4 text-xs sm:text-sm">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Amount (₱)
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={editAmount}
                                    onChange={(e) => setEditAmount(e.target.value)}
                                    disabled={isDemo || updateExpense.isPending}
                                    required
                                    className="h-10 mt-1 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Expense Date
                                </Label>
                                <Input
                                    type="date"
                                    value={editExpenseDate}
                                    onChange={(e) => setEditExpenseDate(e.target.value)}
                                    disabled={isDemo || updateExpense.isPending}
                                    required
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Category
                            </Label>
                            <Select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                disabled={isDemo || updateExpense.isPending}
                                required
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            >
                                <option value="" disabled>
                                    Select Category
                                </option>
                                {categories.map((cat) => (
                                    <option key={cat.id || cat.name} value={cat.name}>
                                        {cat.name}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        {editCategory === 'Salary' && (
                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Employee
                                </Label>
                                <Select
                                    value={editEmployeeName}
                                    onChange={(e) => setEditEmployeeName(e.target.value)}
                                    disabled={isDemo || updateExpense.isPending}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                >
                                    <option value="">-- Select Employee --</option>
                                    {employees.map((emp) => (
                                        <option key={emp.id} value={emp.name}>
                                            {emp.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        )}

                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Description
                            </Label>
                            <Input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                disabled={isDemo || updateExpense.isPending}
                                required
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                        </div>

                        <DialogFooter className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeEditModal}
                                disabled={updateExpense.isPending}
                                className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isDemo || updateExpense.isPending}
                                className="h-9 px-5 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer disabled:opacity-50"
                            >
                                {updateExpense.isPending ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ExpenseModals
                showCategoryModal={showCategoryModal}
                setShowCategoryModal={setShowCategoryModal}
                catForm={catForm}
                setCatForm={setCatForm}
                handleSaveCategory={handleSaveCategory}
                isCategoryPending={createCategory.isPending || updateCategory.isPending}
                isDemo={isDemo}
                reasonModal={reasonModal}
                setReasonModal={setReasonModal}
                reasonText={reasonText}
                setReasonText={setReasonText}
                handleConfirmSkip={handleConfirmSkip}
            />

            <ExpensesProductTour
                isExpensesLoading={isLoading}
                mobileTab={mobileTab}
                onSwitchMobileTab={setMobileTab}
            />
        </div>
    );
}