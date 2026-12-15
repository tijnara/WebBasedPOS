// src/components/pages/ExpensesPage.jsx
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Head from 'next/head';
import { parseISO, format, subWeeks, addWeeks, subDays, addDays } from 'date-fns';
import { Receipt, BarChart3, FileDown, Loader2, CheckSquare } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useQueryClient } from '@tanstack/react-query';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button
} from '../ui';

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
    getManilaDateString
} from '../../hooks/useAutoSyncExpenses';
import { useMonthlyComparison } from '../../hooks/useMonthlyComparison';
import { useWeeklyComparison } from '../../hooks/useWeeklyComparison';

import {
    CATEGORY_STYLES,
    capitalizeWords,
    formatPeso,
    normalizeManilaDate,
    buildManilaISOString,
    getManilaWeekBounds,
    isExcludedMaintenanceCategory,
    isRecurringCategoryDue,
    groupExpensesByMode,
} from '../../utils/expenseHelpers';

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

const formatPhpPdf = (val) => {
    const num = Number(val) || 0;
    return `${num < 0 ? '-' : ''}PHP ${Math.abs(num).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

export const shouldCountToExpenses = (expense) => {
    if (!expense) return true;
    const raw = expense.count_to_expenses ?? expense.countToExpenses;
    return raw === undefined || raw === null ? true : Boolean(raw);
};

async function generateExpensesPdf({
                                       expensesToExport,
                                       dateFrom,
                                       dateTo,
                                       filterCategory,
                                       filePrefix = 'Expenses',
                                   }) {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    doc.setFillColor(141, 182, 0);
    doc.rect(0, 0, 210, 6, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('SEASIDE PURIFIED WATER REFILLING STATION', 14, 17);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Expenses Report (Counted Expenses Only)', 14, 23);

    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Period: ${dateFrom || 'Start'} to ${dateTo || 'End'}`, 14, 30);
    doc.text(
        `Category: ${filterCategory === 'All' ? 'All Categories' : filterCategory}`,
        14,
        35
    );

    const pdfTotal = (expensesToExport || []).reduce(
        (acc, exp) => acc + (Number(exp.amount) || 0),
        0
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(185, 28, 28);
    doc.text(`Total Expenses: ${formatPhpPdf(pdfTotal)}`, 124, 30);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`Included Items: ${(expensesToExport || []).length}`, 124, 35);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 39, 196, 39);

    const rows = (expensesToExport || []).map((exp) => {
        const expDate = normalizeManilaDate(exp.expense_date);
        const dateLabel = expDate ? format(expDate, 'EEE, MMM d, yyyy') : '—';
        const descLabel = exp.employee_name
            ? `${exp.employee_name} - ${exp.description || ''}`
            : (exp.description || '—');
        return [
            dateLabel,
            exp.category || 'Uncategorized',
            descLabel,
            formatPhpPdf(exp.amount || 0),
        ];
    });

    autoTable(doc, {
        startY: 44,
        head: [['Date', 'Category', 'Description', 'Amount']],
        body: rows.length > 0
            ? rows
            : [['—', '—', 'No counted expenses selected for this PDF', formatPhpPdf(0)]],
        foot: [['', '', 'Total Expenses', formatPhpPdf(pdfTotal)]],
        theme: 'grid',
        margin: { left: 14, right: 14 },
        headStyles: {
            fillColor: [30, 41, 59],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 8,
        },
        bodyStyles: {
            fontSize: 8,
            textColor: [51, 65, 85],
        },
        footStyles: {
            fillColor: [241, 245, 249],
            textColor: [15, 23, 42],
            fontStyle: 'bold',
            fontSize: 8.5,
        },
        columnStyles: {
            0: { cellWidth: 36 },
            1: { cellWidth: 34 },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
        },
    });

    doc.save(`${filePrefix}_${dateFrom || 'period'}_to_${dateTo || 'end'}.pdf`);
}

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
        if (!selectedExpenseIds.length || isBulkDeleting) return;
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
        if (!exp) return;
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
        if (!modalEditExpense) return;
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
        if (!reasonText.trim() || !reasonModal.expense) return;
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
                                        <p
                                            className="text-base sm:text-xl font-black font-mono"
                                            style={{
                                                color: weekNetSales >= 0 ? '#10b981' : '#dc2626',
                                            }}
                                        >
                                            {weekNetSales >= 0 ? '+' : ''}
                                            {formatPeso(weekNetSales)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-text-muted text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
                                        Selected Period Expenses
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={handleDownloadExpensesPdf}
                                            disabled={isExportingPdf || (isLoading && !isDemo)}
                                            className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                                            title="Download All Counted Expenses as PDF"
                                        >
                                            {isExportingPdf ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                                                    <span>PDF...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <FileDown className="w-3.5 h-3.5 text-emerald-600" />
                                                    <span>PDF</span>
                                                </>
                                            )}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleOpenSelectPdfModal}
                                            disabled={isExportingPdf || (isLoading && !isDemo)}
                                            className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                                            title="Choose Expenses to Include in PDF"
                                        >
                                            <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                                            <span>Select PDF</span>
                                        </button>
                                    </div>
                                </div>
                                <h2 className="text-2xl sm:text-4xl font-extrabold font-mono mb-2.5 sm:mb-4 text-red-600">
                                    {formatPeso(localTotalSum || 0)}
                                </h2>

                                <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-8 border-t border-slate-100 dark:border-slate-800 pt-2.5 sm:pt-3 items-start sm:items-end">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                            <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted">
                                                Monthly Filter
                                            </p>
                                            <input
                                                type="month"
                                                value={selectedMonth}
                                                onChange={(e) => setSelectedMonth(e.target.value)}
                                                className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:[color-scheme:dark]"
                                            />
                                        </div>
                                        <p className="text-sm sm:text-base font-bold font-mono text-text">
                                            {formatPeso(summary?.monthlyTotal || 0)}
                                        </p>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] sm:text-xs uppercase font-semibold text-text-muted mb-1 pb-0.5 sm:pb-1">
                                            All-Time Expenses
                                        </p>
                                        <p className="text-sm sm:text-base font-bold font-mono text-text">
                                            {formatPeso(summary?.grandTotal || 0)}
                                        </p>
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
                                        countToExpenses={countToExpenses}
                                        setCountToExpenses={setCountToExpenses}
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
                                page={page}
                                dateFrom={dateFrom}
                                handlePrevPage={handlePrevPage}
                                handleNextPage={handleNextPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <Dialog open={isSelectPdfOpen} onOpenChange={setIsSelectPdfOpen}>
                <DialogContent className="w-[95vw] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-0 overflow-hidden dark:[color-scheme:dark]">
                    <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Choose Expenses for PDF</span>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto text-xs sm:text-sm">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                            <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={allCountedChecked}
                                    onChange={handleToggleAllPdfExpenses}
                                    className="w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                />
                                <span>Select All ({countedExpenses.length})</span>
                            </label>
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                                {selectedPdfExpenses.length} selected • {formatPeso(selectedPdfTotal)}
                            </span>
                        </div>

                        {countedExpenses.length === 0 ? (
                            <p className="text-center py-6 text-xs text-slate-500">
                                No counted expenses available in this period.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {countedExpenses.map((exp) => {
                                    const checked = pdfChosenIds.includes(exp.id);
                                    const expDate = normalizeManilaDate(exp.expense_date);
                                    return (
                                        <label
                                            key={exp.id}
                                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                                        >
                                            <span className="flex items-center gap-2.5 min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => handleTogglePdfExpense(exp.id)}
                                                    className="w-4 h-4 rounded border-slate-300 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer shrink-0"
                                                />
                                                <span className="min-w-0">
                                                    <span className="font-bold text-slate-800 dark:text-slate-100 block truncate text-xs">
                                                        {exp.employee_name
                                                            ? `${exp.employee_name} - ${exp.description || ''}`
                                                            : (exp.description || exp.category)}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                        {exp.category} • {expDate ? format(expDate, 'MMM d, yyyy') : '—'}
                                                    </span>
                                                </span>
                                            </span>
                                            <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100 shrink-0">
                                                {formatPeso(exp.amount || 0)}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsSelectPdfOpen(false)}
                            className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleDownloadSelectedPdf}
                            disabled={isExportingPdf || selectedPdfExpenses.length === 0}
                            className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer disabled:opacity-50"
                        >
                            {isExportingPdf
                                ? 'Exporting...'
                                : `Download PDF (${selectedPdfExpenses.length})`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ExpenseDetailAndEditModals
                detailExpense={detailExpense}
                onCloseDetail={() => setDetailExpense(null)}
                onRequestEditFromDetail={(target) => {
                    setDetailExpense(null);
                    handleEditClick(target);
                }}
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
            />

            <ExpensesProductTour
                isExpensesLoading={isLoading && !isDemo}
                mobileTab={mobileTab}
                onSwitchMobileTab={setMobileTab}
            />
        </div>
    );
}