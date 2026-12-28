// src/components/pages/ExpensesPage.jsx
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Head from 'next/head';
import { parseISO, format, subWeeks, addWeeks, subDays, addDays } from 'date-fns';
import { Receipt, BarChart3 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useQueryClient } from '@tanstack/react-query';
import { canUserEditOrDeleteRecords } from '../../utils/rolePermissions';

import {
    useExpenses,
    useCreateExpense,
    useUpdateExpense,
    useDeleteExpense,
    useExpenseSummary,
    useExpenseCategories,
    useCreateExpenseCategory,
    useUpdateExpenseCategory
} from '../../hooks/useExpenses';
import { useEmployees } from '../../hooks/useEmployees';
import { useSalesSummary } from '../../hooks/useSalesSummary';
import { useDebounce } from '../../hooks/useDebounce';
import {
    useAutoSyncExpenses,
    clearAutoSyncMarkersForExpense,
    getManilaDateString
} from '../../hooks/useAutoSyncExpenses';
import { useMonthlyComparison } from '../../hooks/useMonthlyComparison';
import { useWeeklyComparison } from '../../hooks/useWeeklyComparison';

import {
    CATEGORY_STYLES,
    capitalizeWords,
    normalizeManilaDate,
    buildManilaISOString,
    getManilaWeekBounds,
    isExcludedMaintenanceCategory,
    isRecurringCategoryDue,
    groupExpensesByMode,
} from '../../utils/expenseHelpers';

import {
    shouldCountToExpenses,
    generateExpensesPdf
} from '../expenses/expensesPdfExport';
import ExpenseOperationsHeader from '../expenses/ExpenseOperationsHeader';
import SelectExpensesPdfModal from '../expenses/SelectExpensesPdfModal';
import ExpenseForm from '../expenses/ExpenseForm';
import ExpenseFilters from '../expenses/ExpenseFilters';
import ExpenseList from '../expenses/ExpenseList';
import ExpenseModals from '../expenses/ExpenseModals';
import ExpenseDetailAndEditModals from '../expenses/ExpenseDetailAndEditModals';
import FinancialPerformanceSection from '../expenses/FinancialPerformanceSection';
import ExpensesProductTour from '../expenses/ExpensesProductTour';

const EMPTY_EXPENSES = [];
const INITIAL_CAT_FORM = {
    id: null,
    name: '',
    default_amount: '',
    default_description: '',
    is_recurring: false,
    is_recurring_daily: false,
    recurring_day: 1,
};

export default function ExpensesPage() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);
    const canEditDeleteRecords = canUserEditOrDeleteRecords(user);

    const { todayStr, initialDateFrom, initialDateTo } = useMemo(() => {
        const bounds = getManilaWeekBounds(new Date());
        return {
            todayStr: bounds.todayStr,
            initialDateFrom: bounds.weekStartStr,
            initialDateTo: bounds.weekEndStr,
        };
    }, []);

    const [mobileTab, setMobileTab] = useState('operations');
    const [dateFrom, setDateFrom] = useState(initialDateFrom);
    const [dateTo, setDateTo] = useState(initialDateTo);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [filterEmployee, setFilterEmployee] = useState('all');
    const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));
    const [groupBy, setGroupBy] = useState('date');
    const debouncedSearch = useDebounce(searchTerm, 400);

    const [detailExpense, setDetailExpense] = useState(null);
    const [modalEditExpense, setModalEditExpense] = useState(null);
    const [editAmount, setEditAmount] = useState('');
    const [editCategory, setEditCategory] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editExpenseDate, setEditExpenseDate] = useState(todayStr);
    const [editEmployeeName, setEditEmployeeName] = useState('');
    const [editCountToExpenses, setEditCountToExpenses] = useState(true);

    const [selectedExpenseIds, setSelectedExpenseIds] = useState([]);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);
    const [isExportingPdf, setIsExportingPdf] = useState(false);
    const [isSelectPdfOpen, setIsSelectPdfOpen] = useState(false);
    const [pdfChosenIds, setPdfChosenIds] = useState([]);
    const [syncTick, setSyncTick] = useState(0);
    const [page, setPage] = useState(1);
    const pageSize = 1000;

    const { data: employees = [] } = useEmployees();

    const fetchStart = dateFrom
        ? format(subDays(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd')
        : undefined;
    const fetchEnd = dateTo
        ? format(addDays(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd')
        : undefined;

    const { data: expensesQueryData, isLoading, isFetching } = useExpenses({
        startDate: fetchStart,
        endDate: fetchEnd,
        page: 1,
        pageSize,
        searchTerm: debouncedSearch,
        category: filterCategory,
        employeeName: filterEmployee,
    });

    const rawExpenses = expensesQueryData?.expenses || EMPTY_EXPENSES;
    const expensesSignature = useMemo(
        () =>
            rawExpenses
                .map(
                    (e) =>
                        `${e.id}:${e.amount}:${e.expense_date}:${e.category}:${e.description}:${shouldCountToExpenses(e) ? 1 : 0}`
                )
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
        endDate: dateTo ? new Date(`${dateTo}T23:59:59.999+08:00`) : undefined,
    });

    const { validExpenses, countedExpenses, localTotalSum, localTotalCount } = useMemo(() => {
        if (!expenses || expenses.length === 0) {
            return {
                validExpenses: EMPTY_EXPENSES,
                countedExpenses: EMPTY_EXPENSES,
                localTotalSum: 0,
                localTotalCount: 0,
            };
        }
        const start = new Date(`${dateFrom}T00:00:00+08:00`);
        const end = new Date(`${dateTo}T23:59:59.999+08:00`);
        const valid = expenses.filter((exp) => {
            const expDate = normalizeManilaDate(exp.expense_date);
            return expDate && expDate >= start && expDate <= end;
        });
        const counted = valid.filter(shouldCountToExpenses);
        const sum = counted.reduce((acc, exp) => acc + Number(exp.amount), 0);
        return {
            validExpenses: valid,
            countedExpenses: counted,
            localTotalSum: sum,
            localTotalCount: valid.length,
        };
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
    const weekNetMargin =
        weekGrossSales > 0 ? ((weekNetSales / weekGrossSales) * 100).toFixed(1) : '0.0';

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
        syncTick,
    });

    const groupedExpenses = useMemo(
        () => groupExpensesByMode(validExpenses, groupBy),
        [validExpenses, groupBy]
    );

    const updateExpense = useUpdateExpense();
    const deleteExpense = useDeleteExpense();
    const createCategory = useCreateExpenseCategory();
    const updateCategory = useUpdateExpenseCategory();

    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('Payment for ');
    const [expenseDate, setExpenseDate] = useState(todayStr);
    const [employeeName, setEmployeeName] = useState('');
    const [countToExpenses, setCountToExpenses] = useState(true);
    const [editingExpense, setEditingExpense] = useState(null);

    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [catForm, setCatForm] = useState(INITIAL_CAT_FORM);
    const [reasonModal, setReasonModal] = useState({ show: false, expense: null });
    const [reasonText, setReasonText] = useState('');

    const notify = useCallback(
        (title, msg, variant = 'success') => {
            addToast?.({
                title,
                description: msg,
                message: msg,
                variant,
                type: variant === 'destructive' ? 'error' : variant,
            });
        },
        [addToast]
    );

    const handleDownloadExpensesPdf = async () => {
        if (isExportingPdf) return;
        setIsExportingPdf(true);
        try {
            await generateExpensesPdf({
                expensesToExport: countedExpenses,
                dateFrom,
                dateTo,
                filterCategory,
                filePrefix: 'Expenses',
            });
        } catch (err) {
            console.error('Expenses PDF export failed:', err);
            notify(
                'PDF Export Failed',
                err.message || 'Could not generate expenses PDF.',
                'destructive'
            );
        } finally {
            setIsExportingPdf(false);
        }
    };

    const handleOpenSelectPdfModal = () => {
        setPdfChosenIds(countedExpenses.map((exp) => exp.id));
        setIsSelectPdfOpen(true);
    };

    const handleTogglePdfExpense = (id) => {
        setPdfChosenIds((prev) =>
            prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
        );
    };

    const handleToggleAllPdfExpenses = () => {
        const allIds = countedExpenses.map((exp) => exp.id);
        const allChecked = allIds.length > 0 && allIds.every((id) => pdfChosenIds.includes(id));
        setPdfChosenIds(allChecked ? [] : allIds);
    };

    const selectedPdfExpenses = useMemo(() => {
        const chosenSet = new Set(pdfChosenIds);
        return countedExpenses.filter((exp) => chosenSet.has(exp.id));
    }, [countedExpenses, pdfChosenIds]);

    const selectedPdfTotal = useMemo(
        () => selectedPdfExpenses.reduce((acc, exp) => acc + (Number(exp.amount) || 0), 0),
        [selectedPdfExpenses]
    );

    const handleDownloadSelectedPdf = async () => {
        if (isExportingPdf) return;
        setIsExportingPdf(true);
        try {
            await generateExpensesPdf({
                expensesToExport: selectedPdfExpenses,
                dateFrom,
                dateTo,
                filterCategory,
                filePrefix: 'Expenses_Selected',
            });
            setIsSelectPdfOpen(false);
        } catch (err) {
            console.error('Selected expenses PDF export failed:', err);
            notify(
                'PDF Export Failed',
                err.message || 'Could not generate selected expenses PDF.',
                'destructive'
            );
        } finally {
            setIsExportingPdf(false);
        }
    };

    const resetQuickForm = useCallback(() => {
        setAmount('');
        setDescription('Payment for ');
        setExpenseDate(todayStr);
        setCategory('');
        setEmployeeName('');
        setCountToExpenses(true);
    }, [todayStr]);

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
        if (!canEditDeleteRecords || !selectedExpenseIds.length || isBulkDeleting) return;
        if (isDemo) {
            notify('Demo Mode', 'Deleting expenses is disabled in demo mode.', 'warning');
            return;
        }

        const count = selectedExpenseIds.length;
        if (
            !window.confirm(
                `Are you sure you want to delete ${count} selected ${count === 1 ? 'expense' : 'expenses'}? This cannot be undone.`
            )
        ) {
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
                queryClient.invalidateQueries({ queryKey: ['expense-summary'] }),
            ]);
            setSyncTick((n) => n + 1);
            notify(
                'Expenses Deleted',
                `Removed ${count} selected ${count === 1 ? 'expense' : 'expenses'}.`,
                'success'
            );
        } catch (error) {
            notify(
                'Bulk Delete Failed',
                error.message || 'Could not delete selected expenses.',
                'destructive'
            );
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
            setCatForm(INITIAL_CAT_FORM);
            setShowCategoryModal(true);
            return;
        }
        setCategory(val);
        const selectedCat = categories.find((c) => c.name === val);
        if (selectedCat) {
            setAmount(selectedCat.default_amount ? selectedCat.default_amount.toString() : '');
            setDescription(selectedCat.default_description || 'Payment for ');
        }
    };

    const handleSaveCategory = async () => {
        if (catForm?.id && !canEditDeleteRecords) return;
        if (isDemo) {
            notify('Demo Mode', 'Saving categories is disabled in demo mode.', 'warning');
            return;
        }
        const {
            id,
            name,
            default_amount,
            default_description,
            is_recurring,
            is_recurring_daily,
            recurring_day,
        } = catForm;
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
                    recurring_day,
                });
                notify('Success', 'Category updated.', 'success');
            } else {
                if (
                    categories.some((c) => c.name.toLowerCase() === capitalizedName.toLowerCase())
                ) {
                    notify('Error', 'Category already exists.', 'destructive');
                    return;
                }
                await createCategory.mutateAsync({
                    name: capitalizedName,
                    default_amount,
                    default_description: capitalizedDescription,
                    is_recurring,
                    is_recurring_daily,
                    recurring_day,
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
        if (!canEditDeleteRecords) return;
        if (isDemo) {
            notify('Demo Mode', 'Editing categories is disabled in demo mode.', 'warning');
            return;
        }
        const selectedCat = categories.find((c) => c.name === category);
        if (selectedCat) {
            setCatForm({
                id: selectedCat.id,
                name: selectedCat.name,
                default_amount: selectedCat.default_amount || '',
                default_description: selectedCat.default_description || '',
                is_recurring: selectedCat.is_recurring || false,
                is_recurring_daily: selectedCat.is_recurring_daily || false,
                recurring_day: selectedCat.recurring_day ?? 1,
            });
            setShowCategoryModal(true);
        }
    };

    const handleManualSubmit = async (e) => {
        e.preventDefault();
        if (editingExpense && !canEditDeleteRecords) return;
        if (!amount || !description || !category || !expenseDate) return;

        const capitalizedDescription = capitalizeWords(description);
        const localISOString = buildManilaISOString(expenseDate);
        const currentStaffName = user?.name || user?.username || 'Staff';

        try {
            if (editingExpense) {
                await updateExpense.mutateAsync({
                    id: editingExpense.id,
                    amount,
                    category,
                    description: capitalizedDescription,
                    expense_date: localISOString,
                    employee_name: category === 'Salary' ? employeeName : null,
                    count_to_expenses: countToExpenses,
                    countToExpenses,
                });
                setEditingExpense(null);
                notify('Expense Updated', 'Transaction updated.', 'success');
            } else {
                await createExpense.mutateAsync({
                    amount,
                    category,
                    description: capitalizedDescription,
                    expense_date: localISOString,
                    created_at: new Date().toISOString(),
                    user_id: user?.id || null,
                    created_by: user?.id || null,
                    staff_name: currentStaffName,
                    employee_name: category === 'Salary' ? employeeName : null,
                    count_to_expenses: countToExpenses,
                    countToExpenses,
                });
                notify('Expense Added', 'Transaction saved.', 'success');
            }
            resetQuickForm();
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const handleEditClick = (exp) => {
        if (!exp || !canEditDeleteRecords) return;
        if (isDemo) {
            notify('Demo Mode', 'Editing expenses is disabled in demo mode.', 'warning');
            return;
        }
        const parsedDate = normalizeManilaDate(exp.expense_date);
        setModalEditExpense(exp);
        setEditAmount(exp.amount ?? '');
        setEditCategory(isExcludedMaintenanceCategory(exp.category) ? '' : exp.category || '');
        setEditDescription(exp.description || '');
        setEditEmployeeName(exp.employee_name || '');
        setEditExpenseDate(parsedDate ? getManilaDateString(parsedDate) : todayStr);
        setEditCountToExpenses(shouldCountToExpenses(exp));
    };

    const closeEditModal = () => {
        setModalEditExpense(null);
        setEditAmount('');
        setEditCategory('');
        setEditDescription('');
        setEditExpenseDate(todayStr);
        setEditEmployeeName('');
        setEditCountToExpenses(true);
    };

    const handleSaveModalEdit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!modalEditExpense || !canEditDeleteRecords) return;
        if (isDemo) {
            notify('Demo Mode', 'Editing expenses is disabled in demo mode.', 'warning');
            return;
        }
        if (
            editAmount === '' ||
            editAmount === null ||
            Number.isNaN(Number(editAmount)) ||
            !editDescription.trim() ||
            !editCategory ||
            !editExpenseDate
        ) {
            notify(
                'Missing Fields',
                'Please fill out amount, category, date, and description.',
                'destructive'
            );
            return;
        }

        try {
            await updateExpense.mutateAsync({
                id: modalEditExpense.id,
                amount: editAmount,
                category: editCategory,
                description: capitalizeWords(editDescription.trim()),
                expense_date: buildManilaISOString(editExpenseDate),
                employee_name: editCategory === 'Salary' ? editEmployeeName : null,
                count_to_expenses: editCountToExpenses,
                countToExpenses: editCountToExpenses,
            });
            notify('Expense Updated', 'Transaction updated.', 'success');
            closeEditModal();
        } catch (error) {
            notify('Error', error.message, 'destructive');
        }
    };

    const handleDeleteClick = async (id) => {
        if (!canEditDeleteRecords) return;
        if (isDemo) {
            notify('Demo Mode', 'Deleting expenses is disabled in demo mode.', 'warning');
            return;
        }
        if (window.confirm('Are you sure you want to delete this expense?')) {
            try {
                const targetExp =
                    validExpenses.find((e) => e.id === id) || expenses.find((e) => e.id === id);
                await deleteExpense.mutateAsync(id);
                if (targetExp) {
                    clearAutoSyncMarkersForExpense(targetExp);
                }
                setSelectedExpenseIds((prev) => prev.filter((itemId) => itemId !== id));
                await Promise.all([
                    queryClient.invalidateQueries({ queryKey: ['expenses'] }),
                    queryClient.invalidateQueries({ queryKey: ['expense-summary'] }),
                ]);
                setSyncTick((n) => n + 1);
                notify('Deleted', 'Expense removed.', 'success');
            } catch (error) {
                notify('Error', error.message, 'destructive');
            }
        }
    };

    const handleConfirmSkip = async () => {
        if (!canEditDeleteRecords || !reasonText.trim() || !reasonModal.expense) return;
        try {
            await updateExpense.mutateAsync({
                id: reasonModal.expense.id,
                amount: 0,
                category: reasonModal.expense.category,
                description: `[SKIPPED] ${reasonText} (Was: ${reasonModal.expense.description})`,
                expense_date: reasonModal.expense.expense_date,
                count_to_expenses: shouldCountToExpenses(reasonModal.expense),
                countToExpenses: shouldCountToExpenses(reasonModal.expense),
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
        resetQuickForm();
    };

    const handleNextPage = () => {
        setPage((prev) => prev + 1);
        setDateFrom(format(subWeeks(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
        setDateTo(format(subWeeks(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
    };

    const handlePrevPage = () => {
        if (page <= 1) return;
        setPage((prev) => prev - 1);
        setDateFrom(format(addWeeks(parseISO(`${dateFrom}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
        setDateTo(format(addWeeks(parseISO(`${dateTo}T12:00:00+08:00`), 1), 'yyyy-MM-dd'));
    };

    const handleResetFilters = () => {
        setDateFrom(initialDateFrom);
        setDateTo(initialDateTo);
        setSearchTerm('');
        setFilterCategory('All');
        setFilterEmployee('all');
        setPage(1);
    };

    const allCountedChecked =
        countedExpenses.length > 0 &&
        countedExpenses.every((exp) => pdfChosenIds.includes(exp.id));

    return (
        <div className="expenses-page w-full min-h-screen bg-background px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 lg:p-8 md:pb-8 dark:[color-scheme:dark]">
            <Head>
                <title>Expenses &amp; Financial Performance | Seaside POS</title>
            </Head>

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
                            <span
                                className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                    mobileTab === 'operations'
                                        ? 'bg-black/20 text-white'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                            >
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

                <div
                    id="tour-exp-performance"
                    className={mobileTab === 'analytics' ? 'block' : 'hidden lg:block'}
                >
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
                            <ExpenseOperationsHeader
                                dateFrom={dateFrom}
                                initialDateFrom={initialDateFrom}
                                grossRevenue={salesSummary?.totalRevenue || 0}
                                weekNetSales={weekNetSales}
                                localTotalSum={localTotalSum}
                                selectedMonth={selectedMonth}
                                setSelectedMonth={setSelectedMonth}
                                monthlyTotal={summary?.monthlyTotal || 0}
                                grandTotal={summary?.grandTotal || 0}
                                isExportingPdf={isExportingPdf}
                                isLoading={isLoading}
                                isDemo={isDemo}
                                onDownloadPdf={handleDownloadExpensesPdf}
                                onOpenSelectPdfModal={handleOpenSelectPdfModal}
                            />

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
                                        countToExpenses={countToExpenses}
                                        setCountToExpenses={setCountToExpenses}
                                        editingExpense={editingExpense}
                                        cancelEdit={cancelEdit}
                                        handleManualSubmit={handleManualSubmit}
                                        handleEditCategory={handleEditCategory}
                                        categories={categories}
                                        employees={employees}
                                        isDemo={isDemo}
                                        canEditDeleteRecords={canEditDeleteRecords}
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
                                isLoading={isLoading && !isDemo}
                                validExpenses={validExpenses}
                                localTotalSum={localTotalSum}
                                localTotalCount={localTotalCount}
                                groupBy={groupBy}
                                setGroupBy={setGroupBy}
                                categoryStyles={CATEGORY_STYLES}
                                categories={categories}
                                employees={employees}
                                editingExpense={editingExpense}
                                handleEditClick={handleEditClick}
                                handleDeleteClick={handleDeleteClick}
                                onItemClick={setDetailExpense}
                                selectedExpenseIds={selectedExpenseIds}
                                onToggleSelectExpense={handleToggleSelectExpense}
                                onToggleSelectAllExpenses={handleToggleSelectAllExpenses}
                                onClearSelectedExpenses={handleClearSelectedExpenses}
                                onBulkDeleteClick={handleBulkDeleteClick}
                                isBulkDeleting={isBulkDeleting}
                                setReasonModal={setReasonModal}
                                setReasonText={setReasonText}
                                isDemo={isDemo}
                                canEditDeleteRecords={canEditDeleteRecords}
                                page={page}
                                dateFrom={dateFrom}
                                handlePrevPage={handlePrevPage}
                                handleNextPage={handleNextPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <SelectExpensesPdfModal
                isOpen={isSelectPdfOpen}
                onOpenChange={setIsSelectPdfOpen}
                countedExpenses={countedExpenses}
                pdfChosenIds={pdfChosenIds}
                allCountedChecked={allCountedChecked}
                selectedPdfExpenses={selectedPdfExpenses}
                selectedPdfTotal={selectedPdfTotal}
                isExportingPdf={isExportingPdf}
                onToggleAll={handleToggleAllPdfExpenses}
                onToggleItem={handleTogglePdfExpense}
                onDownloadSelected={handleDownloadSelectedPdf}
            />

            <ExpenseDetailAndEditModals
                detailExpense={detailExpense}
                onCloseDetail={() => setDetailExpense(null)}
                onRequestEditFromDetail={canEditDeleteRecords ? (target) => {
                    setDetailExpense(null);
                    handleEditClick(target);
                } : undefined}
                currentUserName={user?.name}
                modalEditExpense={modalEditExpense}
                onCloseEdit={closeEditModal}
                onSaveEdit={handleSaveModalEdit}
                editAmount={editAmount}
                setEditAmount={setEditAmount}
                editCategory={editCategory}
                setEditCategory={setEditCategory}
                editExpenseDate={editExpenseDate}
                setEditExpenseDate={setEditExpenseDate}
                editEmployeeName={editEmployeeName}
                setEditEmployeeName={setEditEmployeeName}
                editDescription={editDescription}
                setEditDescription={setEditDescription}
                editCountToExpenses={editCountToExpenses}
                setEditCountToExpenses={setEditCountToExpenses}
                categories={categories}
                employees={employees}
                isUpdating={updateExpense.isPending}
                isDemo={isDemo}
                canEditDeleteRecords={canEditDeleteRecords}
            />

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
                canEditDeleteRecords={canEditDeleteRecords}
            />

            <ExpensesProductTour
                isExpensesLoading={isLoading && !isDemo}
                mobileTab={mobileTab}
                onSwitchMobileTab={setMobileTab}
            />
        </div>
    );
}