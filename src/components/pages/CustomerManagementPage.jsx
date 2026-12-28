// src/components/pages/CustomerManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { Button } from '../ui';

import {
    useCreateCustomer,
    useUpdateCustomer,
    useDeleteCustomer,
    useRepayDebt,
    useSaveCustomerEntry
} from '../../hooks/useCustomerMutations';
import { useCustomers, useCustomerStats } from '../../hooks/useCustomers';
import RepaymentModal from '../customers/RepaymentModal';
import CustomerKpiCards from '../customers/CustomerKpiCards';
import CustomerFiltersBar from '../customers/CustomerFiltersBar';
import CustomerListSection from '../customers/CustomerListSection';
import CustomerDetailsModal from '../customers/CustomerDetailsModal';
import CustomerFormModal from '../customers/CustomerFormModal';
import CustomerManagementTour from '../customers/CustomerManagementTour';
import CustomerRegistrationModalTour from '../customers/CustomerRegistrationModalTour';
import { capitalizeWords } from '../customers/customerFormatters';
import { canUserEditOrDeleteRecords } from '../../utils/rolePermissions';

import { UserPlus, FileText } from 'lucide-react';

export default function CustomerManagementPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [balanceFilter, setBalanceFilter] = useState('all');

    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
    const itemsPerPage = 10;

    const { user, addToast, setCurrentCustomer } = useStore();
    const isDemo = Boolean(user?.isDemo);
    const canEditDeleteRecords = canUserEditOrDeleteRecords(user);

    const { data: customersData = { customers: [], totalPages: 1 }, isLoading: isCustomersRawLoading } = useCustomers({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        balanceFilter,
        sortBy: sortConfig.key,
        sortDirection: sortConfig.direction
    });
    const isLoading = Boolean(isCustomersRawLoading && !isDemo);

    const { data: rawStats } = useCustomerStats();

    const { data: allCustomersList = [] } = useQuery({
        queryKey: ['customers-all-lookup'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('customers')
                .select('id, name, phone, address, email')
                .order('name', { ascending: true })
                .limit(2000);
            if (error) {
                console.error('Error loading lookup customers:', error);
                return [];
            }
            return data || [];
        },
        staleTime: 1000 * 60 * 5
    });

    const customers = customersData.customers || [];
    const totalPages = customersData.totalPages || 1;

    const metrics = useMemo(() => {
        const totalCount = rawStats?.totalCustomers ?? customersData?.totalCount ?? customers.length ?? 0;
        const totalDebt = Number(rawStats?.totalDebt ?? rawStats?.totalUtang ?? 0);
        const customersWithDebt = rawStats?.customersWithDebt ?? customers.filter((c) => Number(c.credit_balance || 0) > 0).length;
        const cleanAccounts = rawStats?.cleanAccounts ?? Math.max(0, totalCount - customersWithDebt);

        return {
            totalCustomers: totalCount,
            totalDebt,
            customersWithDebt,
            cleanAccounts
        };
    }, [rawStats, customersData, customers]);

    const createCustomer = useCreateCustomer();
    const updateCustomer = useUpdateCustomer();
    const deleteCustomer = useDeleteCustomer();
    const repayDebt = useRepayDebt();
    const saveCustomerEntry = useSaveCustomerEntry();

    const [selectedDetailCustomer, setSelectedDetailCustomer] = useState(null);
    const [editing, setEditing] = useState(null);
    const [repayCustomer, setRepayCustomer] = useState(null);

    const [entryMode, setEntryMode] = useState('new');
    const [selectedExistingId, setSelectedExistingId] = useState('');
    const [linkSales, setLinkSales] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const searchInputRef = useRef(null);

    const { data: addedCustomerNames = [], isLoading: isLoadingAddedNames } = useQuery({
        queryKey: ['customer-added-names', selectedDetailCustomer?.id, selectedDetailCustomer?.name, isDemo],
        enabled: Boolean(selectedDetailCustomer?.id) && !isDemo,
        queryFn: async () => {
            const customerId = selectedDetailCustomer.id;
            const primaryName = String(selectedDetailCustomer?.name || '').trim().toLowerCase();
            const names = new Map();

            const addName = (raw) => {
                const cleaned = String(raw || '').trim();
                if (!cleaned) return;
                const key = cleaned.toLowerCase();
                if (key === primaryName || names.has(key)) return;
                names.set(key, cleaned);
            };

            // 1. Optional customer_aliases table (if present in DB)
            try {
                const { data: aliasRows, error } = await supabase
                    .from('customer_aliases')
                    .select('name, alias, alias_name')
                    .eq('customer_id', customerId);
                if (!error && Array.isArray(aliasRows)) {
                    aliasRows.forEach((r) => addName(r?.alias_name || r?.name || r?.alias));
                }
            } catch {
                // Table may not exist in this schema
            }

            // 2. Distinct customer names recorded on linked sales (actual columns: customerid, customername)
            try {
                const { data: saleRows, error } = await supabase
                    .from('sales')
                    .select('customername')
                    .eq('customerid', customerId)
                    .limit(300);
                if (!error && Array.isArray(saleRows)) {
                    saleRows.forEach((r) => addName(r?.customername));
                }
            } catch {
                // Ignore if restricted
            }

            // 3. Names captured in activity logs when merging/updating this customer
            try {
                const escapedName = String(selectedDetailCustomer?.name || '').replace(/[%_\\]/g, '\\$&');
                const { data: logRows, error } = await supabase
                    .from('activity_logs')
                    .select('description')
                    .or(`description.ilike.%#${customerId}%,description.ilike.%${escapedName}%`)
                    .limit(100);
                if (!error && Array.isArray(logRows)) {
                    logRows.forEach((row) => {
                        const desc = String(row?.description || '');
                        const matches = [
                            ...desc.matchAll(/["']([^"']{2,80})["']/g),
                            ...desc.matchAll(/(?:merged|added|alias|linked)\s+(?:name\s+)?["']?([^"'\n,.;()]+)["']?/gi)
                        ];
                        matches.forEach((m) => addName(m[1]));
                    });
                }
            } catch {
                // Ignore if activity_logs is restricted
            }

            return Array.from(names.values());
        },
        staleTime: 1000 * 60 * 2
    });

    const detailCustomerWithNames = useMemo(() => {
        if (!selectedDetailCustomer) return null;
        return {
            ...selectedDetailCustomer,
            aliases: addedCustomerNames,
            linkedNames: addedCustomerNames
        };
    }, [selectedDetailCustomer, addedCustomerNames]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    useEffect(() => {
        setCurrentPage(1);
    }, [balanceFilter]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const requestSort = (key) => {
        setSortConfig((prev) => {
            const isSameKey = prev.key === key;
            const newDirection = isSameKey && prev.direction === 'asc' ? 'desc' : 'asc';
            return { key, direction: newDirection };
        });
        setCurrentPage(1);
    };

    const resetForm = () => {
        setEditing(null);
        setEntryMode('new');
        setSelectedExistingId('');
        setName('');
        setEmail('');
        setPhone('');
        setAddress('');
        setLinkSales(true);
    };

    const openModal = (prefillExistingCustomer = null) => {
        resetForm();
        if (prefillExistingCustomer) {
            setEntryMode('existing');
            setSelectedExistingId(String(prefillExistingCustomer.id));
            setName(prefillExistingCustomer.name || '');
            setPhone(prefillExistingCustomer.phone === 'N/A' ? '' : prefillExistingCustomer.phone || '');
            setAddress(prefillExistingCustomer.address === 'N/A' ? '' : prefillExistingCustomer.address || '');
            setEmail(prefillExistingCustomer.email === 'N/A' ? '' : prefillExistingCustomer.email || '');
        } else {
            setEntryMode('new');
            setSelectedExistingId('');
        }
        setLinkSales(true);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    };

    const startEdit = (c) => {
        if (!canEditDeleteRecords) return;
        setSelectedDetailCustomer(null);
        setEditing(c);
        // Default to 'existing' with this customer pre-selected so Add Existing is available while editing
        setEntryMode('existing');
        setSelectedExistingId(String(c?.id || ''));
        setName(c?.name || '');
        setEmail(c?.email === 'N/A' ? '' : c?.email || '');
        setPhone(c?.phone === 'N/A' ? '' : c?.phone || '');
        setAddress(c?.address === 'N/A' ? '' : c?.address || '');
        setLinkSales(true);
        setIsModalOpen(true);
    };

    const save = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();
        if (editing && !canEditDeleteRecords) return;

        if (entryMode === 'new') {
            if (!name || !name.trim()) {
                addToast({ title: 'Name Required', description: 'Please enter customer name.', variant: 'destructive' });
                return;
            }
            const capitalizedName = capitalizeWords(name.trim());
            try {
                const res = await saveCustomerEntry.mutateAsync({
                    mode: 'new',
                    name: capitalizedName,
                    phone: phone.trim() || null,
                    email: email.trim() || null,
                    address: address.trim() || null,
                    linkSales
                });
                const linkMsg = res.linkedSalesCount > 0 ? ` (${res.linkedSalesCount} past orders linked)` : '';
                addToast({ title: 'Customer Created', description: `${capitalizedName} registered${linkMsg}.`, variant: 'success' });
                closeModal();
            } catch (err) {
                addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
            }
            return;
        }

        if (entryMode === 'existing') {
            const targetId = selectedExistingId || (editing ? String(editing.id) : '');
            if (!targetId) {
                addToast({ title: 'Selection Required', description: 'Please choose an existing customer account.', variant: 'destructive' });
                return;
            }
            const matched = allCustomersList.find((c) => String(c.id) === String(targetId));
            const targetName = name?.trim() ? capitalizeWords(name.trim()) : matched?.name || 'Customer';

            try {
                const res = await saveCustomerEntry.mutateAsync({
                    mode: 'existing',
                    existingCustomerId: targetId,
                    name: targetName,
                    phone: phone.trim() || null,
                    email: email.trim() || null,
                    address: address.trim() || null,
                    linkSales
                });
                await queryClient.invalidateQueries({ queryKey: ['customer-added-names', Number(targetId)] });
                const linkMsg = res.linkedSalesCount > 0 ? ` (${res.linkedSalesCount} past orders linked)` : '';
                addToast({ title: 'Customer Merged', description: `Updated ${targetName}${linkMsg}.`, variant: 'success' });
                closeModal();
            } catch (err) {
                addToast({ title: 'Merge Failed', description: err.message, variant: 'destructive' });
            }
            return;
        }

        if (editing) {
            if (!name || !name.trim()) {
                addToast({ title: 'Name Required', description: 'Please enter customer name.', variant: 'destructive' });
                return;
            }
            const capitalizedName = capitalizeWords(name.trim());
            const payload = {
                name: capitalizedName,
                email: email.trim() || null,
                phone: phone.trim() || null,
                address: address.trim() || null,
            };

            try {
                await updateCustomer.mutateAsync({ ...payload, id: editing.id, dateAdded: editing.dateAdded });
                await queryClient.invalidateQueries({ queryKey: ['customer-added-names', editing.id] });
                addToast({ title: 'Customer Updated', description: `${capitalizedName} was updated.`, variant: 'success' });
                closeModal();
            } catch (err) {
                addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
            }
        }
    };

    const remove = async (c) => {
        if (!canEditDeleteRecords) return;
        if (!confirm(`Are you sure you want to delete ${c.name}? This action cannot be undone.`)) return;
        try {
            await deleteCustomer.mutateAsync(c.id);
            if (selectedDetailCustomer?.id === c.id) {
                setSelectedDetailCustomer(null);
            }
            addToast({ title: 'Deleted', description: `${c.name} removed.`, variant: 'success' });
        } catch (err) {
            addToast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
        }
    };

    const handleRingInPOS = (c) => {
        setSelectedDetailCustomer(null);
        setCurrentCustomer(c);
        router.push('/pos');
    };

    const handleCollectDebt = (c, debt) => {
        setSelectedDetailCustomer(null);
        setRepayCustomer({
            id: c.id,
            name: c.name,
            phone: c.phone || '',
            address: c.address || '',
            credit_balance: debt,
            remaining_balance: debt,
            debt_id: null
        });
    };

    const handleRepayment = async (id, amount, debtId = null) => {
        try {
            await repayDebt.mutateAsync({
                customerId: id,
                amount,
                debtId: debtId || repayCustomer?.debt_id || null
            });
            setRepayCustomer(null);
            addToast({
                title: 'Payment Recorded',
                description: `Successfully credited ₱${Number(amount).toFixed(2)} to account.`,
                variant: 'success'
            });
        } catch (e) {
            console.error('Repayment error:', e);
            addToast({
                title: 'Repayment Failed',
                description: e.message || 'Database rejected payment update.',
                variant: 'destructive'
            });
        }
    };

    const isMutating =
        createCustomer.isPending ||
        updateCustomer.isPending ||
        deleteCustomer.isPending ||
        saveCustomerEntry.isPending;

    return (
        <div className="customer-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 space-y-2.5 sm:space-y-5 overflow-x-hidden transition-colors">
            <style jsx global>{`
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

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        Customer Management
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Track customer records, delivery landmarks, last order dates, and credit balances.
                    </p>
                </div>

                <div id="tour-customer-actions" className="flex items-center gap-2 w-full sm:w-auto">
                    <Link href="/report?tab=inactive" className="flex-1 sm:flex-initial">
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full sm:w-auto h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                        >
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            <span>Inactive Report</span>
                        </Button>
                    </Link>
                    <Button
                        type="button"
                        onClick={() => openModal(null)}
                        variant="primary"
                        className="flex-1 sm:flex-initial h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-black text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        disabled={isDemo}
                    >
                        <UserPlus className="w-4 h-4 stroke-[2.5]" />
                        <span>Add Customer</span>
                    </Button>
                </div>
            </div>

            <CustomerKpiCards metrics={metrics} />

            <CustomerFiltersBar
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                balanceFilter={balanceFilter}
                setBalanceFilter={setBalanceFilter}
                totalCustomers={metrics.totalCustomers}
                customersWithDebt={metrics.customersWithDebt}
                sortConfig={sortConfig}
                requestSort={requestSort}
                preventEnterReload={preventEnterReload}
            />

            <CustomerListSection
                customers={customers}
                isLoading={isLoading}
                sortConfig={sortConfig}
                requestSort={requestSort}
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
                isDemo={isDemo}
                canEditDeleteRecords={canEditDeleteRecords}
                onSelectCustomer={setSelectedDetailCustomer}
                onCollectDebt={handleCollectDebt}
                onRingInPOS={handleRingInPOS}
                onEditCustomer={canEditDeleteRecords ? startEdit : undefined}
                onDeleteCustomer={canEditDeleteRecords ? remove : undefined}
            />

            <CustomerDetailsModal
                customer={detailCustomerWithNames}
                aliases={addedCustomerNames}
                isLoadingAliases={isLoadingAddedNames}
                onClose={() => setSelectedDetailCustomer(null)}
                isDemo={isDemo}
                isMutating={isMutating}
                onAddNew={() => {
                    setSelectedDetailCustomer(null);
                    openModal(null);
                }}
                onAddExisting={(target) => {
                    setSelectedDetailCustomer(null);
                    openModal(target);
                }}
                onCollectDebt={handleCollectDebt}
                onEdit={canEditDeleteRecords ? startEdit : undefined}
                onDelete={canEditDeleteRecords ? remove : undefined}
                onRingInPOS={handleRingInPOS}
            />

            <CustomerFormModal
                isOpen={isModalOpen}
                onOpenChange={setIsModalOpen}
                onClose={closeModal}
                editing={editing}
                entryMode={entryMode}
                setEntryMode={setEntryMode}
                selectedExistingId={selectedExistingId}
                setSelectedExistingId={setSelectedExistingId}
                allCustomersList={allCustomersList}
                name={name}
                setName={setName}
                phone={phone}
                setPhone={setPhone}
                email={email}
                setEmail={setEmail}
                address={address}
                setAddress={setAddress}
                linkSales={linkSales}
                setLinkSales={setLinkSales}
                isMutating={isMutating}
                isDemo={isDemo}
                onSave={save}
                preventEnterReload={preventEnterReload}
            />

            <CustomerRegistrationModalTour
                isModalOpen={isModalOpen}
                isEditing={Boolean(editing)}
            />

            {repayCustomer && (
                <RepaymentModal
                    isOpen={!!repayCustomer}
                    onClose={() => setRepayCustomer(null)}
                    customer={repayCustomer}
                    onRepay={handleRepayment}
                    isMutating={repayDebt.isPending}
                    isDemo={isDemo}
                />
            )}

            <CustomerManagementTour isCustomersLoading={isLoading} />
        </div>
    );
}