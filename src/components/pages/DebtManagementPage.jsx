// src/components/pages/DebtManagementPage.jsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { Landmark, Users } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useDebtLedger, getManilaDateStr } from '../../hooks/useDebtLedger';
import { useDebtMutations } from '../../hooks/useDebtMutations';
import { useDueDayRecurringExpenses } from '../../hooks/useDueDayRecurringExpenses';
import { Card, CardContent } from '../ui';

import DebtMetricsCards from '../debts/DebtMetricsCards';
import CompanyDebtForm from '../debts/CompanyDebtForm';
import EmployeeDebtForm from '../debts/EmployeeDebtForm';
import DebtRegistryTable from '../debts/DebtRegistryTable';
import DebtPaymentModal from '../debts/DebtPaymentModal';
import EditDebtModal from '../debts/EditDebtModal';
import DebtManagementTour from '../debts/DebtManagementTour';
import DebtRegistryHeaderAndControls, {
    DebtDomainSwitcher,
} from '../debts/DebtRegistryHeaderAndControls';
import DebtHistoryLedgerModal from '../debts/DebtHistoryLedgerModal';

export default function DebtManagementPage() {
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const isDemo = Boolean(user?.isDemo);

    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        const roleStr = String(user?.role?.name || user?.role || '').trim().toLowerCase();
        return (
            roleStr === 'admin' ||
            roleStr === 'administrator' ||
            roleStr === 'superadmin' ||
            Boolean(user?.is_admin) ||
            Boolean(user?.isAdmin)
        );
    }, [user]);

    const [activeTab, setActiveTab] = useState('company'); // 'company' | 'employee'
    const [statusFilter, setStatusFilter] = useState('active'); // 'active' | 'cleared' | 'all'

    const {
        employees,
        employeeById,
        additionsByDebtId,
        companyDebts,
        employeeDebts,
        companyMetrics,
        employeeMetrics,
        currentMetrics,
        displayedDebts,
        isLoading,
        invalidateAllDebtQueries,
        syncParentDebtTotalFromAdditions,
        findExistingActiveEmployeeDebt,
        recordDebtAdditionRow,
    } = useDebtLedger({
        userId: user?.id || null,
        isDemo,
        activeTab,
        statusFilter,
    });

    const handleDueDayEntriesPosted = useCallback(
        (result, legacyDateStr) => {
            const isObj = result && typeof result === 'object';
            const manilaDateStr = isObj ? result.manilaDateStr : legacyDateStr || getManilaDateStr();
            const expenseCount = isObj ? Number(result.expenseCount || 0) : Number(result) || 0;
            const salesCount = isObj ? Number(result.salesCount || 0) : 0;

            const parts = [];
            if (expenseCount > 0) parts.push(`${expenseCount} expense(s)`);
            if (salesCount > 0) parts.push(`${salesCount} sales deduction(s)`);

            if (parts.length > 0) {
                addToast?.({
                    title: 'Scheduled Entries Posted',
                    description: `Posted ${parts.join(' and ')} for ${manilaDateStr}.`,
                    variant: 'success',
                });
            }
            invalidateAllDebtQueries?.();
        },
        [addToast, invalidateAllDebtQueries]
    );

    const allDebtsForDueCheck = useMemo(
        () => [...(companyDebts || []), ...(employeeDebts || [])],
        [companyDebts, employeeDebts]
    );

    useDueDayRecurringExpenses({
        debts: allDebtsForDueCheck,
        isAdmin,
        isDemo,
        onPosted: handleDueDayEntriesPosted,
    });

    const [paymentModalTarget, setPaymentModalTarget] = useState(null);
    const [editingDebt, setEditingDebt] = useState(null);
    const [historyModalDebtId, setHistoryModalDebtId] = useState(null);

    const [ledgerAddMode, setLedgerAddMode] = useState(null); // 'DEBT_ADDED' | 'PAYMENT' | null
    const [ledgerNewDate, setLedgerNewDate] = useState(getManilaDateStr);
    const [ledgerNewAmount, setLedgerNewAmount] = useState('');
    const [ledgerNewReason, setLedgerNewReason] = useState('');
    const [editingLedgerEvent, setEditingLedgerEvent] = useState(null);

    const historyModalTarget = useMemo(() => {
        if (!historyModalDebtId) return null;
        return (
            [...employeeDebts, ...companyDebts].find(
                (d) => String(d.id) === String(historyModalDebtId)
            ) || null
        );
    }, [historyModalDebtId, employeeDebts, companyDebts]);

    const {
        isFormSubmitting,
        isSubmittingPayment,
        isUpdatingDebt,
        isLedgerMutating,
        handleCreateDebt,
        handleConfirmPayment,
        handleUpdateDebt,
        handleDeleteDebt,
        handleAdminCreateLedgerEntry,
        handleAdminSaveLedgerEdit,
        handleAdminDeleteLedgerEvent,
    } = useDebtMutations({
        isAdmin,
        isDemo,
        employeeById,
        additionsByDebtId,
        companyDebts,
        employeeDebts,
        historyModalTarget,
        ledgerAddMode,
        ledgerNewDate,
        ledgerNewAmount,
        ledgerNewReason,
        editingLedgerEvent,
        setPaymentModalTarget,
        setEditingDebt,
        setLedgerAddMode,
        setLedgerNewAmount,
        setLedgerNewReason,
        setLedgerNewDate,
        setEditingLedgerEvent,
        invalidateAllDebtQueries,
        syncParentDebtTotalFromAdditions,
        findExistingActiveEmployeeDebt,
        recordDebtAdditionRow,
    });

    const closeHistoryModal = () => {
        setHistoryModalDebtId(null);
        setLedgerAddMode(null);
        setEditingLedgerEvent(null);
    };

    return (
        <div className="debt-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-6 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <Head>
                <title>Debt Management | Seaside WRS</title>
            </Head>

            <style jsx global>{`
                @media (max-width: 767px) {
                    .app:has(.debt-page) .main,
                    .app:has(.debt-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.debt-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.debt-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                    .debt-page .grid.grid-cols-3 {
                        gap: 0.375rem !important;
                    }
                    .debt-page .grid.grid-cols-3 > div {
                        padding: 0.625rem !important;
                        border-radius: 0.75rem !important;
                    }
                    .debt-page .rounded-3xl {
                        border-radius: 0.875rem !important;
                    }
                }
                .debt-page .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .debt-page .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        {activeTab === 'company' ? (
                            <>
                                <Landmark className="text-[#8DB600] dark:text-lime-400 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                                <span>Company Debt Management</span>
                            </>
                        ) : (
                            <>
                                <Users className="text-indigo-600 dark:text-indigo-400 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                                <span>Employee Debt Management</span>
                            </>
                        )}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {activeTab === 'company'
                            ? 'Log capital liabilities and track real-time amortization balances.'
                            : 'New advances stack onto existing balances while preserving a full editable Admin debt & payment history.'}
                    </p>
                </div>

                <DebtDomainSwitcher
                    activeTab={activeTab}
                    companyActiveCount={companyMetrics.activeCount}
                    employeeActiveCount={employeeMetrics.activeCount}
                    onSelectTab={(tab) => {
                        setActiveTab(tab);
                        setStatusFilter('active');
                    }}
                />
            </div>

            <div id="tour-debt-metrics">
                <DebtMetricsCards metrics={currentMetrics} activeTab={activeTab} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-6 items-start">
                {isAdmin && (
                    <div id="tour-debt-form" className="lg:col-span-4 space-y-2.5 sm:space-y-4">
                        {activeTab === 'company' ? (
                            <CompanyDebtForm
                                onSubmit={handleCreateDebt}
                                isSubmitting={isFormSubmitting}
                                isDemo={isDemo}
                            />
                        ) : (
                            <EmployeeDebtForm
                                employees={employees}
                                activeEmployeeDebts={employeeDebts.filter((d) => d.remainingDebt > 0)}
                                onSubmit={handleCreateDebt}
                                isSubmitting={isFormSubmitting}
                                isDemo={isDemo}
                            />
                        )}
                    </div>
                )}

                <div className={`${isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2.5 sm:space-y-4`}>
                    <DebtRegistryHeaderAndControls
                        activeTab={activeTab}
                        statusFilter={statusFilter}
                        onStatusFilterChange={setStatusFilter}
                        metrics={currentMetrics}
                        displayedDebts={displayedDebts}
                        isAdmin={isAdmin}
                        onOpenHistory={(debt) => {
                            setHistoryModalDebtId(debt.id);
                            setLedgerAddMode(null);
                            setEditingLedgerEvent(null);
                        }}
                    />

                    <Card
                        id="tour-debt-registry"
                        className="border border-slate-200/90 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl overflow-hidden transition-colors"
                    >
                        <CardContent className="p-0">
                            <DebtRegistryTable
                                data={displayedDebts}
                                isLoading={isLoading}
                                emptyMessage={
                                    statusFilter === 'active'
                                        ? 'No active debts found. All cleared!'
                                        : 'No debt records found.'
                                }
                                onPay={isAdmin ? setPaymentModalTarget : undefined}
                                onEdit={isAdmin ? setEditingDebt : undefined}
                                onDelete={isAdmin ? handleDeleteDebt : undefined}
                                onViewHistory={(debt) => {
                                    setHistoryModalDebtId(debt.id);
                                    setLedgerAddMode(null);
                                    setEditingLedgerEvent(null);
                                }}
                                isDemo={isDemo || !isAdmin}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>

            <DebtPaymentModal
                targetDebt={paymentModalTarget}
                isOpen={!!paymentModalTarget}
                onClose={() => setPaymentModalTarget(null)}
                onConfirm={handleConfirmPayment}
                isSubmitting={isSubmittingPayment}
                isDemo={isDemo || !isAdmin}
            />

            <EditDebtModal
                debt={editingDebt}
                isOpen={!!editingDebt}
                onClose={() => setEditingDebt(null)}
                onSave={handleUpdateDebt}
                isUpdating={isUpdatingDebt}
                isDemo={isDemo || !isAdmin}
            />

            <DebtHistoryLedgerModal
                mounted={mounted}
                target={historyModalTarget}
                isAdmin={isAdmin}
                isDemo={isDemo}
                ledgerAddMode={ledgerAddMode}
                setLedgerAddMode={setLedgerAddMode}
                ledgerNewDate={ledgerNewDate}
                setLedgerNewDate={setLedgerNewDate}
                ledgerNewAmount={ledgerNewAmount}
                setLedgerNewAmount={setLedgerNewAmount}
                ledgerNewReason={ledgerNewReason}
                setLedgerNewReason={setLedgerNewReason}
                editingLedgerEvent={editingLedgerEvent}
                setEditingLedgerEvent={setEditingLedgerEvent}
                isLedgerMutating={isLedgerMutating}
                onClose={closeHistoryModal}
                onEditParentDebt={(target) => {
                    closeHistoryModal();
                    setEditingDebt(target);
                }}
                onDeleteParentDebt={(target) => {
                    closeHistoryModal();
                    handleDeleteDebt(target);
                }}
                onCreateEntry={handleAdminCreateLedgerEntry}
                onSaveEdit={handleAdminSaveLedgerEdit}
                onDeleteEvent={handleAdminDeleteLedgerEvent}
            />

            <DebtManagementTour isDataLoading={isLoading} isAdmin={isAdmin} />
        </div>
    );
}