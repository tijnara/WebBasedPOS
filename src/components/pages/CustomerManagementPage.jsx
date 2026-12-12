// src/components/pages/CustomerManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';

import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import { logActivity } from '../../hooks/useActivityLogs';
import {
    useUpdateCustomer,
    useDeleteCustomer,
    useRepayDebt,
    useSaveCustomerEntry
} from '../../hooks/useCustomerMutations';
import { useCustomers, useCustomerStats } from '../../hooks/useCustomers';

import CustomerHeaderNav from '../customers/CustomerHeaderNav';
import CustomerDirectorySection from '../customers/CustomerDirectorySection';
import CustomerUtangSection from '../customers/CustomerUtangSection';
import CustomerFormModal from '../customers/CustomerFormModal';
import RecordUtangModal from '../customers/RecordUtangModal';
import RepaymentModal from '../customers/RepaymentModal';
import CustomerManagementTour from '../customers/CustomerManagementTour';
import {
    capitalizeWords,
    getManilaTodayStr,
    buildManilaIsoString
} from '../customers/customerFormatters';

const DEMO_STORE_ID = 900001;

export default function CustomerManagementPage() {
    const router = useRouter();
    const queryClient = useQueryClient();

    const [activeSection, setActiveSection] = useState('directory');

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [balanceFilter, setBalanceFilter] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
    const itemsPerPage = 10;

    const [utangSubTab, setUtangSubTab] = useState('debtors');
    const [debtStatusFilter, setDebtStatusFilter] = useState('open');
    const [debtSearch, setDebtSearch] = useState('');

    const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [isAddDebtOpen, setIsAddDebtOpen] = useState(false);
    const [preselectedDebtCustomerId, setPreselectedDebtCustomerId] = useState('');
    const [isSavingDebt, setIsSavingDebt] = useState(false);
    const [repayCustomer, setRepayCustomer] = useState(null);

    const searchInputRef = useRef(null);
    const utangSearchInputRef = useRef(null);

    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const setCurrentCustomer = useStore((s) => s.setCurrentCustomer);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const parsedStoreId = Number(user?.store_id);
    const targetStoreId = isDemo
        ? DEMO_STORE_ID
        : Number.isFinite(parsedStoreId) && parsedStoreId > 0 && parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;
    const isStoreAdmin = useMemo(() => isSameStoreAdmin(user), [user]);

    useEffect(() => {
        if (router.query?.tab === 'utang') {
            setActiveSection('utang');
        }
    }, [router.query?.tab]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        setCurrentPage(1);
    }, [balanceFilter]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (activeSection === 'utang') {
                    utangSearchInputRef.current?.focus();
                } else {
                    searchInputRef.current?.focus();
                }
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeSection]);

    const { data: customersData = { customers: [], totalPages: 1 }, isLoading } = useCustomers({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        balanceFilter,
        sortBy: sortConfig.key,
        sortDirection: sortConfig.direction,
    });

    const { data: rawStats } = useCustomerStats();

    const { data: allCustomersList = [], isLoading: isLookupLoading } = useQuery({
        queryKey: [
            'customers-all-lookup',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: Boolean(user) && (isDemo || targetStoreId !== null),
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        id: 9301,
                        name: 'Sunrise Eatery (Demo)',
                        phone: '0900-000-0101',
                        address: '12 Sample Market Rd (Demo)',
                        email: 'sunrise.demo@goodledger.app',
                        credit_balance: 250,
                        created_at: getManilaTodayStr(),
                        store_id: DEMO_STORE_ID,
                    },
                    {
                        id: 9302,
                        name: 'Greenleaf Bakery (Demo)',
                        phone: '0900-000-0102',
                        address: '45 Sandbox Ave (Demo)',
                        email: 'bakery.demo@goodledger.app',
                        credit_balance: 0,
                        created_at: getManilaTodayStr(),
                        store_id: DEMO_STORE_ID,
                    },
                ];
            }
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('customers')
                .select('id, name, phone, address, email, credit_balance, created_at, store_id')
                .eq('store_id', targetStoreId)
                .order('name', { ascending: true })
                .limit(2000);
            if (error) {
                console.error('Error loading lookup customers:', error);
                return [];
            }
            return data || [];
        },
        staleTime: 1000 * 60 * 5,
    });

    const { data: debtRecords = [], isLoading: isDebtsLoading } = useQuery({
        queryKey: [
            'customer-debts-ledger',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: Boolean(user) && (isDemo || targetStoreId !== null),
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        id: 9701,
                        customer_id: 9301,
                        sale_id: null,
                        amount: 250,
                        remaining_balance: 250,
                        staff_id: 9401,
                        staff_name: 'Demo Admin',
                        incurred_at: new Date().toISOString(),
                        status: 'Unpaid',
                        notes: '10x Refill(25) (Demo)',
                        store_id: DEMO_STORE_ID,
                    },
                ];
            }
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('customer_debts')
                .select('id, customer_id, sale_id, amount, remaining_balance, staff_id, staff_name, incurred_at, status, notes, store_id')
                .eq('store_id', targetStoreId)
                .order('incurred_at', { ascending: false })
                .limit(500);

            if (error) {
                console.error('Error loading customer_debts:', error);
                return [];
            }
            return data || [];
        },
        staleTime: 1000 * 60 * 2,
    });

    const customers = customersData.customers || [];
    const totalPages = customersData.totalPages || 1;

    const customerLookupMap = useMemo(() => {
        const map = new Map();
        for (const c of allCustomersList) map.set(Number(c.id), c);
        for (const c of customers) {
            if (!map.has(Number(c.id))) map.set(Number(c.id), c);
        }
        return map;
    }, [allCustomersList, customers]);

    const debtStatsByCustomerId = useMemo(() => {
        const statsMap = new Map();
        for (const d of debtRecords) {
            const cid = Number(d.customer_id);
            const rem = Number(d.remaining_balance ?? d.amount ?? 0);
            const cur = statsMap.get(cid) || {
                openEntries: 0,
                totalEntries: 0,
                latestIncurredAt: null,
                latestNotes: null,
                latestStaff: null,
            };
            cur.totalEntries += 1;
            if (rem > 0) cur.openEntries += 1;
            if (!cur.latestIncurredAt || new Date(d.incurred_at) > new Date(cur.latestIncurredAt)) {
                cur.latestIncurredAt = d.incurred_at;
                cur.latestNotes = d.notes || (d.sale_id ? `Sale #${d.sale_id}` : null);
                cur.latestStaff = d.staff_name || null;
            }
            statsMap.set(cid, cur);
        }
        return statsMap;
    }, [debtRecords]);

    const activeDebtorAccounts = useMemo(() => {
        const q = debtSearch.trim().toLowerCase();
        return allCustomersList
            .filter((c) => Number(c.credit_balance || 0) > 0)
            .map((c) => {
                const ledgerMeta = debtStatsByCustomerId.get(Number(c.id)) || {};
                return {
                    ...c,
                    credit_balance: Number(c.credit_balance || 0),
                    openEntries: ledgerMeta.openEntries || 0,
                    totalEntries: ledgerMeta.totalEntries || 0,
                    latestIncurredAt: ledgerMeta.latestIncurredAt || null,
                    latestNotes: ledgerMeta.latestNotes || null,
                    latestStaff: ledgerMeta.latestStaff || null,
                };
            })
            .filter((c) => {
                if (!q) return true;
                return (
                    String(c.name || '').toLowerCase().includes(q) ||
                    String(c.phone || '').toLowerCase().includes(q) ||
                    String(c.address || '').toLowerCase().includes(q) ||
                    String(c.latestNotes || '').toLowerCase().includes(q)
                );
            })
            .sort((a, b) => b.credit_balance - a.credit_balance);
    }, [allCustomersList, debtStatsByCustomerId, debtSearch]);

    const enrichedDebts = useMemo(() => {
        const q = debtSearch.trim().toLowerCase();
        return debtRecords
            .map((d) => {
                const cust = customerLookupMap.get(Number(d.customer_id)) || null;
                const rem = Number(d.remaining_balance ?? d.amount ?? 0);
                const rawStatus = String(d.status || (rem <= 0 ? 'Paid' : 'Unpaid'));
                const normalizedStatus =
                    rem <= 0 ? 'Paid' : rawStatus.toLowerCase() === 'partial' ? 'Partial' : 'Unpaid';

                return {
                    ...d,
                    remaining_balance: rem,
                    amount: Number(d.amount ?? rem),
                    status: normalizedStatus,
                    customerName: cust?.name || `Customer #${d.customer_id}`,
                    customerPhone: cust?.phone || '',
                    customerAddress: cust?.address || '',
                    customerCreditBalance: Number(cust?.credit_balance ?? rem),
                };
            })
            .filter((row) => {
                if (debtStatusFilter === 'open' && row.remaining_balance <= 0) return false;
                if (debtStatusFilter === 'paid' && row.remaining_balance > 0) return false;
                if (!q) return true;
                return (
                    row.customerName.toLowerCase().includes(q) ||
                    String(row.notes || '').toLowerCase().includes(q) ||
                    String(row.staff_name || '').toLowerCase().includes(q) ||
                    String(row.customerPhone || '').toLowerCase().includes(q)
                );
            });
    }, [debtRecords, customerLookupMap, debtStatusFilter, debtSearch]);

    const metrics = useMemo(() => {
        const lookupDebtors = allCustomersList.filter((c) => Number(c.credit_balance || 0) > 0);
        const lookupDebtSum = lookupDebtors.reduce((s, c) => s + Number(c.credit_balance || 0), 0);

        const totalCount =
            rawStats?.totalCustomers ??
            customersData?.totalCount ??
            (allCustomersList.length || customers.length || 0);
        const totalDebt = Number(rawStats?.totalDebt ?? rawStats?.totalUtang ?? lookupDebtSum);
        const customersWithDebt = rawStats?.customersWithDebt ?? lookupDebtors.length;
        const cleanAccounts = rawStats?.cleanAccounts ?? Math.max(0, totalCount - customersWithDebt);

        return { totalCustomers: totalCount, totalDebt, customersWithDebt, cleanAccounts };
    }, [rawStats, customersData, allCustomersList, customers]);

    const debtLedgerSummary = useMemo(() => {
        let openCount = 0;
        let settledCount = 0;
        let openRemainingSum = 0;
        for (const r of debtRecords) {
            const rem = Number(r.remaining_balance ?? r.amount ?? 0);
            if (rem > 0) {
                openCount += 1;
                openRemainingSum += rem;
            } else {
                settledCount += 1;
            }
        }
        return { openCount, settledCount, openRemainingSum };
    }, [debtRecords]);

    const updateCustomer = useUpdateCustomer();
    const deleteCustomer = useDeleteCustomer();
    const repayDebt = useRepayDebt();
    const saveCustomerEntry = useSaveCustomerEntry();
    const isMutating =
        updateCustomer.isPending || deleteCustomer.isPending || saveCustomerEntry.isPending;

    const invalidateCustomerQueries = () => {
        if (isDemo || !targetStoreId) return;
        queryClient.invalidateQueries({ queryKey: ['customer-debts-ledger', targetStoreId] });
        queryClient.invalidateQueries({ queryKey: ['customers-all-lookup', targetStoreId] });
        queryClient.invalidateQueries({ queryKey: ['customers'] });
        queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
    };

    const requestSort = (key) => {
        setSortConfig((prev) => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
        }));
        setCurrentPage(1);
    };

    const handleOpenNewCustomerModal = () => {
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Adding customers is disabled in Demo Mode.',
                variant: 'warning',
            });
            return;
        }
        setEditingCustomer(null);
        setIsCustomerModalOpen(true);
    };

    const handleStartEditCustomer = (c) => {
        if (isDemo || !isSameStoreAdmin(user, c)) {
            addToast?.({
                title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
                description: isDemo
                    ? 'Editing customers is disabled in Demo Mode.'
                    : 'Only this store owner’s administrator can edit customer details.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }
        setEditingCustomer(c);
        setIsCustomerModalOpen(true);
    };

    const handleOpenAddDebtModal = (customerId = '') => {
        if (isDemo || !isStoreAdmin) return;
        setPreselectedDebtCustomerId(customerId ? String(customerId) : '');
        setIsAddDebtOpen(true);
    };

    const handleSaveCustomer = async ({
                                          editingCustomer: targetEditing,
                                          entryMode,
                                          selectedExistingId,
                                          name,
                                          email,
                                          phone,
                                          address,
                                          linkSales,
                                      }) => {
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode',
                description: 'Saving customer changes is disabled in demo mode.',
                variant: 'warning',
            });
            return false;
        }

        if (targetEditing) {
            if (!isSameStoreAdmin(user, targetEditing)) {
                addToast?.({
                    title: 'Admin Only',
                    description: 'Only this store owner’s administrator can edit customer details.',
                    variant: 'destructive',
                });
                return false;
            }
            if (!name?.trim()) {
                addToast?.({
                    title: 'Name Required',
                    description: 'Please enter customer name.',
                    variant: 'destructive',
                });
                return false;
            }
            const capitalizedName = capitalizeWords(name.trim());
            try {
                await updateCustomer.mutateAsync({
                    id: targetEditing.id,
                    dateAdded: targetEditing.dateAdded,
                    name: capitalizedName,
                    email: email.trim() || null,
                    phone: phone.trim() || null,
                    address: address.trim() || null,
                });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                addToast?.({
                    title: 'Customer Updated',
                    description: `${capitalizedName} was updated.`,
                    variant: 'success',
                });
                return true;
            } catch (err) {
                addToast?.({ title: 'Save Failed', description: err.message, variant: 'destructive' });
                return false;
            }
        }

        if (entryMode === 'new') {
            if (!name?.trim()) {
                addToast?.({
                    title: 'Name Required',
                    description: 'Please enter customer name.',
                    variant: 'destructive',
                });
                return false;
            }
            const capitalizedName = capitalizeWords(name.trim());
            try {
                const res = await saveCustomerEntry.mutateAsync({
                    mode: 'new',
                    name: capitalizedName,
                    phone: phone.trim() || null,
                    email: email.trim() || null,
                    address: address.trim() || null,
                    linkSales,
                });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                const linkMsg =
                    res.linkedSalesCount > 0 ? ` (${res.linkedSalesCount} past orders linked)` : '';
                addToast?.({
                    title: 'Customer Created',
                    description: `${capitalizedName} registered${linkMsg}.`,
                    variant: 'success',
                });
                return true;
            } catch (err) {
                addToast?.({ title: 'Save Failed', description: err.message, variant: 'destructive' });
                return false;
            }
        }

        if (!selectedExistingId) {
            addToast?.({
                title: 'Selection Required',
                description: 'Please choose an existing customer account.',
                variant: 'destructive',
            });
            return false;
        }

        const matched = allCustomersList.find((c) => String(c.id) === String(selectedExistingId));
        const targetName = name?.trim() || matched?.name || 'Customer';

        try {
            const res = await saveCustomerEntry.mutateAsync({
                mode: 'existing',
                existingCustomerId: selectedExistingId,
                name: targetName,
                phone: phone.trim() || null,
                email: email.trim() || null,
                address: address.trim() || null,
                linkSales,
            });
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            const linkMsg =
                res.linkedSalesCount > 0 ? ` (${res.linkedSalesCount} past orders linked)` : '';
            addToast?.({
                title: 'Customer Merged',
                description: `Updated ${targetName}${linkMsg}.`,
                variant: 'success',
            });
            return true;
        } catch (err) {
            addToast?.({ title: 'Merge Failed', description: err.message, variant: 'destructive' });
            return false;
        }
    };

    const handleDeleteCustomer = async (c) => {
        if (isDemo || !isSameStoreAdmin(user, c)) {
            addToast?.({
                title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
                description: isDemo
                    ? 'Deleting customers is disabled in Demo Mode.'
                    : 'Only this store owner’s administrator can delete customers.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }
        if (!window.confirm(`Are you sure you want to delete ${c.name}? This action cannot be undone.`)) {
            return;
        }
        try {
            await deleteCustomer.mutateAsync(c.id);
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            addToast?.({ title: 'Deleted', description: `${c.name} removed.`, variant: 'success' });
        } catch (err) {
            addToast?.({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
        }
    };

    const handleRingInPOS = (c) => {
        setCurrentCustomer(c);
        router.push('/pos');
    };

    const handleRepayment = async (id, amount, debtId = null) => {
        if (isDemo || !isSameStoreAdmin(user, repayCustomer)) {
            addToast?.({
                title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
                description: isDemo
                    ? 'Recording repayments is disabled in Demo Mode.'
                    : 'Only this store owner’s administrator can record repayments.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }
        try {
            await repayDebt.mutateAsync({
                customerId: id,
                amount,
                debtId: debtId || repayCustomer?.debt_id || null,
            });
            setRepayCustomer(null);
            invalidateCustomerQueries();
            addToast?.({
                title: 'Payment Recorded',
                description: `Successfully credited ₱${Number(amount).toFixed(2)} to account.`,
                variant: 'success',
            });
        } catch (e) {
            console.error('Repayment error:', e);
            addToast?.({
                title: 'Repayment Failed',
                description: e.message || 'Database rejected payment update.',
                variant: 'destructive',
            });
        }
    };

    const handleCreateManualDebt = async ({ customerId, amount, dateStr, notes }) => {
        if (isDemo || !isStoreAdmin || !targetStoreId) return false;

        const parsedAmount = parseFloat(amount);
        if (!customerId || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
            addToast?.({
                title: 'Invalid Utang Entry',
                description: 'Please select a customer and enter a valid amount greater than zero.',
                variant: 'destructive',
            });
            return false;
        }

        setIsSavingDebt(true);
        try {
            const custIdNum = Number(customerId);
            const selectedCust = allCustomersList.find((c) => Number(c.id) === custIdNum);
            const targetDateStr = dateStr || getManilaTodayStr();
            const manilaIso = buildManilaIsoString(targetDateStr);

            const { error: debtErr } = await supabase.from('customer_debts').insert([
                {
                    customer_id: custIdNum,
                    sale_id: null,
                    amount: parsedAmount,
                    remaining_balance: parsedAmount,
                    staff_id: user?.id ? Number(user.id) : null,
                    staff_name: user?.name || 'Admin',
                    incurred_at: manilaIso,
                    status: 'Unpaid',
                    notes: notes.trim() || null,
                    store_id: targetStoreId,
                },
            ]);
            if (debtErr) throw debtErr;

            const currentBal = Number(selectedCust?.credit_balance || 0);
            const { error: balErr } = await supabase
                .from('customers')
                .update({ credit_balance: currentBal + parsedAmount })
                .eq('id', custIdNum)
                .eq('store_id', targetStoreId);
            if (balErr) throw balErr;

            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'CREATE',
                entity_type: 'CUSTOMER_DEBT',
                description: `Recorded ₱${parsedAmount.toFixed(2)} utang for ${
                    selectedCust?.name || `Customer #${custIdNum}`
                } (${targetDateStr})`,
            });

            invalidateCustomerQueries();
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            addToast?.({
                title: 'Utang Recorded',
                description: `Added ${currency(parsedAmount, { symbol: '₱' }).format()} utang for ${
                    selectedCust?.name || 'customer'
                }.`,
                variant: 'success',
            });
            return true;
        } catch (err) {
            console.error('Failed to record utang:', err);
            addToast?.({
                title: 'Utang Save Failed',
                description: err.message || 'Could not save utang record.',
                variant: 'destructive',
            });
            return false;
        } finally {
            setIsSavingDebt(false);
        }
    };

    return (
        <div className="customer-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 space-y-2.5 sm:space-y-5 overflow-x-hidden transition-colors">
            <style>{`
                @media (max-width: 639px) {
                    .app:has(.customer-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.customer-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <CustomerHeaderNav
                activeSection={activeSection}
                onChangeSection={setActiveSection}
                metrics={metrics}
                isStoreAdmin={isStoreAdmin}
                isDemo={isDemo}
                onOpenAddCustomer={handleOpenNewCustomerModal}
                onOpenAddDebt={() => handleOpenAddDebtModal('')}
            />

            {activeSection === 'directory' ? (
                <CustomerDirectorySection
                    user={user}
                    isDemo={isDemo}
                    targetStoreId={targetStoreId}
                    metrics={metrics}
                    customers={customers}
                    isLoading={isLoading}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchInputRef={searchInputRef}
                    balanceFilter={balanceFilter}
                    onBalanceFilterChange={setBalanceFilter}
                    sortConfig={sortConfig}
                    onRequestSort={requestSort}
                    onOpenUtangSection={() => setActiveSection('utang')}
                    onCollectCustomer={setRepayCustomer}
                    onRingInPOS={handleRingInPOS}
                    onEditCustomer={handleStartEditCustomer}
                    onDeleteCustomer={handleDeleteCustomer}
                />
            ) : (
                <CustomerUtangSection
                    user={user}
                    isDemo={isDemo}
                    isStoreAdmin={isStoreAdmin}
                    targetStoreId={targetStoreId}
                    metrics={metrics}
                    debtLedgerSummary={debtLedgerSummary}
                    totalDebtRecordsCount={debtRecords.length}
                    activeDebtorAccounts={activeDebtorAccounts}
                    enrichedDebts={enrichedDebts}
                    isLookupLoading={isLookupLoading}
                    isDebtsLoading={isDebtsLoading}
                    utangSubTab={utangSubTab}
                    onUtangSubTabChange={setUtangSubTab}
                    debtStatusFilter={debtStatusFilter}
                    onDebtStatusFilterChange={setDebtStatusFilter}
                    debtSearch={debtSearch}
                    onDebtSearchChange={setDebtSearch}
                    utangSearchInputRef={utangSearchInputRef}
                    onOpenAddDebtForCustomer={handleOpenAddDebtModal}
                    onCollectDebt={setRepayCustomer}
                    onRingInPOS={handleRingInPOS}
                />
            )}

            <CustomerFormModal
                isOpen={isCustomerModalOpen && !isDemo}
                onOpenChange={(open) => {
                    setIsCustomerModalOpen(open);
                    if (!open) setTimeout(() => setEditingCustomer(null), 200);
                }}
                editingCustomer={editingCustomer}
                allCustomersList={allCustomersList}
                isDemo={isDemo}
                isMutating={isMutating}
                onSaveCustomer={handleSaveCustomer}
            />

            <RecordUtangModal
                isOpen={isAddDebtOpen && !isDemo}
                onOpenChange={setIsAddDebtOpen}
                initialCustomerId={preselectedDebtCustomerId}
                allCustomersList={allCustomersList}
                isDemo={isDemo}
                isSaving={isSavingDebt}
                onSubmitDebt={handleCreateManualDebt}
            />

            {repayCustomer && isStoreAdmin && !isDemo && (
                <RepaymentModal
                    isOpen={Boolean(repayCustomer)}
                    onClose={() => setRepayCustomer(null)}
                    customer={repayCustomer}
                    onRepay={handleRepayment}
                    isMutating={repayDebt.isPending}
                    isDemo={isDemo}
                />
            )}

            {activeSection === 'directory' && (
                <CustomerManagementTour isCustomersLoading={isLoading} />
            )}
        </div>
    );
}