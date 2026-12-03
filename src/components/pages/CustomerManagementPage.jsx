// src/components/pages/CustomerManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    Button, Card, CardContent, Input, Label, Dialog, DialogContent,
    DialogHeader, DialogTitle, DialogFooter, DialogCloseButton
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';

import Pagination from '../Pagination';
import currency from 'currency.js';

import {
    useCreateCustomer,
    useUpdateCustomer,
    useDeleteCustomer,
    useRepayDebt,
    useSaveCustomerEntry
} from '../../hooks/useCustomerMutations';
import { useCustomers, useCustomerStats } from '../../hooks/useCustomers';
import RepaymentModal from '../customers/RepaymentModal';
import CustomerManagementTour from '../customers/CustomerManagementTour';
import CustomerRegistrationModalTour from '../customers/CustomerRegistrationModalTour';

import {
    Users, UserPlus, ShoppingBag,
    MapPin, ArrowUpDown, ChevronUp, ChevronDown,
    DollarSign, AlertCircle, CheckCircle2, Clock,
    CreditCard, Search, X, Pencil, Trash2
} from 'lucide-react';

const SortIcon = ({ columnKey, sortConfig }) => {
    const isActive = sortConfig.key === columnKey;
    if (!isActive) {
        return <ArrowUpDown className="w-2.5 h-2.5 text-slate-400 group-hover:text-slate-600 dark:text-slate-500 transition-colors shrink-0 ml-1" />;
    }
    return sortConfig.direction === 'asc' ? (
        <ChevronUp className="w-3 h-3 text-[#8DB600] shrink-0 ml-1 stroke-[2.5]" />
    ) : (
        <ChevronDown className="w-3 h-3 text-[#8DB600] shrink-0 ml-1 stroke-[2.5]" />
    );
};

const capitalizeWords = (str) => {
    if (!str) return '';
    return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

const formatRelativeTime = (dateStr) => {
    if (!dateStr) return '—';
    try {
        const date = new Date(dateStr);
        if (Number.isNaN(date.getTime())) return '—';
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
        return date.toLocaleDateString('en-US', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    } catch {
        return '—';
    }
};

const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-US', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    } catch {
        return '—';
    }
};

const formatTime = (dateStr) => {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('en-US', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    } catch {
        return '';
    }
};

export default function CustomerManagementPage() {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [balanceFilter, setBalanceFilter] = useState('all');

    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
    const itemsPerPage = 10;

    const { user, addToast, setCurrentCustomer } = useStore();
    const isDemo = Boolean(user?.isDemo);
    const targetStoreId = Number(user?.store_id) || 1;
    const isStoreAdmin = useMemo(() => isSameStoreAdmin(user), [user]);

    const { data: customersData = { customers: [], totalPages: 1 }, isLoading } = useCustomers({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        balanceFilter,
        sortBy: sortConfig.key,
        sortDirection: sortConfig.direction
    });

    const { data: rawStats } = useCustomerStats();

    const { data: allCustomersList = [] } = useQuery({
        queryKey: ['customers-all-lookup', targetStoreId],
        enabled: Boolean(user),
        queryFn: async () => {
            const { data, error } = await supabase
                .from('customers')
                .select('id, name, phone, address, email, store_id')
                .eq('store_id', targetStoreId)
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
        const customersWithDebt = rawStats?.customersWithDebt ?? customers.filter(c => Number(c.credit_balance || 0) > 0).length;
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

    const openModal = () => {
        if (isDemo) return;
        resetForm();
        setEntryMode('new');
        setSelectedExistingId('');
        setLinkSales(true);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    };

    const startEdit = (c) => {
        if (!isSameStoreAdmin(user, c)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can edit customer details.',
                variant: 'destructive'
            });
            return;
        }
        setEditing(c);
        setName(c?.name || '');
        setEmail(c?.email === 'N/A' ? '' : c?.email || '');
        setPhone(c?.phone === 'N/A' ? '' : c?.phone || '');
        setAddress(c?.address === 'N/A' ? '' : c?.address || '');
        setIsModalOpen(true);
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

    const save = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        if (isDemo) {
            addToast({ title: 'Demo Mode', description: 'Saving customer changes is disabled in demo mode.', variant: 'warning' });
            return;
        }

        if (editing) {
            if (!isSameStoreAdmin(user, editing)) {
                addToast({
                    title: 'Admin Only',
                    description: 'Only this store owner’s administrator can edit customer details.',
                    variant: 'destructive'
                });
                return;
            }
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
                addToast({ title: 'Customer Updated', description: `${capitalizedName} was updated.`, variant: 'success' });
                closeModal();
            } catch (err) {
                addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
            }
            return;
        }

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
            if (!selectedExistingId) {
                addToast({ title: 'Selection Required', description: 'Please choose an existing customer account.', variant: 'destructive' });
                return;
            }
            const matched = allCustomersList.find(c => String(c.id) === String(selectedExistingId));
            const targetName = name?.trim() || matched?.name || 'Customer';

            try {
                const res = await saveCustomerEntry.mutateAsync({
                    mode: 'existing',
                    existingCustomerId: selectedExistingId,
                    name: targetName,
                    phone: phone.trim() || null,
                    email: email.trim() || null,
                    address: address.trim() || null,
                    linkSales
                });
                const linkMsg = res.linkedSalesCount > 0 ? ` (${res.linkedSalesCount} past orders linked)` : '';
                addToast({ title: 'Customer Merged', description: `Updated ${targetName}${linkMsg}.`, variant: 'success' });
                closeModal();
            } catch (err) {
                addToast({ title: 'Merge Failed', description: err.message, variant: 'destructive' });
            }
        }
    };

    const remove = async (c) => {
        if (!isSameStoreAdmin(user, c)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can delete customers.',
                variant: 'destructive'
            });
            return;
        }
        if (!confirm(`Are you sure you want to delete ${c.name}? This action cannot be undone.`)) return;
        try {
            await deleteCustomer.mutateAsync(c.id);
            addToast({ title: 'Deleted', description: `${c.name} removed.`, variant: 'success' });
        } catch (err) {
            addToast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
        }
    };

    const handleRingInPOS = (c) => {
        setCurrentCustomer(c);
        router.push('/pos');
    };

    const handleRepayment = async (id, amount, debtId = null) => {
        if (!isSameStoreAdmin(user, repayCustomer)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can record repayments.',
                variant: 'destructive'
            });
            return;
        }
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

    const isMutating = createCustomer.isPending || updateCustomer.isPending || deleteCustomer.isPending || saveCustomerEntry.isPending;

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

            {/* Header & Primary Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-lime-500/15 dark:bg-lime-400/15 border border-lime-500/30 dark:border-lime-400/25 backdrop-blur-md text-emerald-800 dark:text-lime-400 flex items-center justify-center shrink-0 shadow-xs">
                        <Users className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                            Customer Management
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Track customer records, delivery landmarks, last order dates, and credit balances.
                        </p>
                    </div>
                </div>

                <div id="tour-customer-actions" className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                        type="button"
                        onClick={openModal}
                        variant="primary"
                        className="w-full sm:w-auto h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        disabled={isDemo}
                    >
                        <UserPlus className="w-4 h-4 stroke-[2.5]" />
                        <span>Add Customer</span>
                    </Button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div id="tour-customer-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                            Total Customers
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white block mt-0.5 truncate">
                            {metrics.totalCustomers}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/12 dark:bg-lime-400/15 text-emerald-700 dark:text-lime-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                            Outstanding Utang
                        </span>
                        <span className={`text-lg sm:text-2xl font-black font-mono block mt-0.5 truncate ${
                            metrics.totalDebt > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                        }`}>
                            {currency(metrics.totalDebt, { symbol: '₱' }).format()}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                            Accounts w/ Utang
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">
                            {metrics.customersWithDebt}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                        <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block truncate">
                            Clean Accounts
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-[#8DB600] dark:text-lime-400 block mt-0.5 truncate">
                            {metrics.cleanAccounts}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime-500/15 text-[#8DB600] dark:text-lime-400 border border-lime-500/25 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>
            </div>

            {/* Search & Filter Bar */}
            <div
                id="tour-customer-filters"
                className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs"
            >
                <div className="relative flex items-center w-full sm:max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                    <Input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search customer by name, contact, or address... (/)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={preventEnterReload}
                        style={{
                            paddingLeft: '2.5rem',
                            paddingRight: searchTerm ? '2.25rem' : '0.875rem'
                        }}
                        className="w-full h-9 sm:h-10 !pl-10 text-xs sm:text-sm rounded-xl"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 hidden sm:inline">
                        Filter:
                    </span>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('all')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'all'
                                ? 'bg-emerald-700 dark:bg-lime-400 text-white dark:text-slate-950 shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({metrics.totalCustomers})
                    </button>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('debt')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'debt'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>With Utang</span>
                        {metrics.customersWithDebt > 0 && (
                            <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('zero')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'zero'
                                ? 'bg-emerald-700 dark:bg-lime-400 text-white dark:text-slate-950 shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        Zero Balance
                    </button>
                </div>
            </div>

            {/* Mobile Sort Dropdown Selector */}
            <div className="flex md:hidden items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-2xs">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">Sort by:</span>
                <div className="flex items-center gap-1.5">
                    <select
                        value={sortConfig.key}
                        onChange={(e) => requestSort(e.target.value)}
                        className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600] dark:[color-scheme:dark] cursor-pointer"
                    >
                        <option value="name" className="bg-white dark:bg-slate-900">Customer Name</option>
                        <option value="phone" className="bg-white dark:bg-slate-900">Contact Number</option>
                        <option value="address" className="bg-white dark:bg-slate-900">Delivery Address</option>
                        <option value="dateAdded" className="bg-white dark:bg-slate-900">Date Registered</option>
                        <option value="lastOrderDate" className="bg-white dark:bg-slate-900">Last Order Date</option>
                        <option value="credit_balance" className="bg-white dark:bg-slate-900">Utang Balance</option>
                        <option value="utangDate" className="bg-white dark:bg-slate-900">Utang Date</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => requestSort(sortConfig.key)}
                        className="p-1.5 rounded-lg border border-white/80 dark:border-white/10 bg-white/60 dark:bg-slate-800/70 text-[#8DB600] font-bold cursor-pointer"
                        title="Toggle Asc/Desc"
                    >
                        {sortConfig.direction === 'asc' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                </div>
            </div>

            {/* Desktop Table View */}
            <div id="tour-customer-desktop-table">
                <Card className="hidden md:block rounded-2xl overflow-hidden">
                    <CardContent className="p-0 overflow-x-hidden">
                        <div className="w-full overflow-x-hidden">
                            <table className="w-full table-fixed text-xs divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                <thead>
                                <tr className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/70 dark:border-white/10">
                                    <th className="w-[18%] py-3 px-3 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('name')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Customer Name</span>
                                            <SortIcon columnKey="name" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[11%] py-3 px-2.5 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('phone')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Contact</span>
                                            <SortIcon columnKey="phone" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[15%] py-3 px-2.5 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('address')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Delivery Address</span>
                                            <SortIcon columnKey="address" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[10%] py-3 px-2 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('dateAdded')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Date Added</span>
                                            <SortIcon columnKey="dateAdded" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[12%] py-3 px-2 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('lastOrderDate')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Last Order Date</span>
                                            <SortIcon columnKey="lastOrderDate" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[10%] py-3 px-2 text-center">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('credit_balance')}
                                            className="w-full flex items-center justify-center text-center font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Utang</span>
                                            <SortIcon columnKey="credit_balance" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[10%] py-3 px-2 text-left">
                                        <button
                                            type="button"
                                            onClick={() => requestSort('utangDate')}
                                            className="w-full flex items-center justify-between text-left font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none"
                                        >
                                            <span className="truncate">Utang Date</span>
                                            <SortIcon columnKey="utangDate" sortConfig={sortConfig} />
                                        </button>
                                    </th>

                                    <th className="w-[14%] py-3 px-3 text-right font-bold text-slate-600 dark:text-slate-300">
                                        Actions
                                    </th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={8} className="py-8">
                                            <InlineWaterLoader text="Loading customer records..." variant="neon-ring" />
                                        </td>
                                    </tr>
                                ) : customers.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="text-center py-12 text-slate-400">
                                            No customer accounts match your search.
                                        </td>
                                    </tr>
                                ) : (
                                    customers.map(c => {
                                        const debt = Number(c.credit_balance || 0);
                                        const hasDebt = debt > 0;
                                        const utangDate = c.utangApprovedAt || c.utang_approved_at;
                                        const utangStaff = c.utangApprovedBy || c.utang_approved_by;
                                        const lastOrderDate = c.lastOrderDate || c.lastSeen;
                                        const allowAdminActions = !isDemo && isSameStoreAdmin(user, c);

                                        return (
                                            <tr key={c.id} className="transition-colors">
                                                <td className="py-2.5 px-3 truncate">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className="w-7 h-7 rounded-full bg-lime-500/15 text-[#659000] dark:text-lime-400 border border-lime-500/30 flex items-center justify-center font-black text-xs shrink-0">
                                                            {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                                        </div>
                                                        <div className="flex flex-col min-w-0 truncate">
                                                            <span className="font-bold text-slate-900 dark:text-white truncate" title={c.name}>
                                                                {c.name}
                                                            </span>
                                                            {c.users?.name && (
                                                                <span className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                                                                    <span
                                                                        className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                                                                        style={{ backgroundColor: c.users?.color || '#94a3b8' }}
                                                                    />
                                                                    <span className="truncate">By {c.users.name}</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-2.5 text-slate-600 dark:text-slate-300 font-medium truncate" title={c.phone}>
                                                    {c.phone && c.phone !== 'N/A' ? (
                                                        <a href={`tel:${c.phone}`} className="font-mono text-xs text-slate-700 dark:text-slate-200 hover:text-[#8DB600] truncate block">
                                                            {c.phone}
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 font-normal">—</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-2.5 text-slate-600 dark:text-slate-300 text-xs truncate" title={c.address}>
                                                    {c.address && c.address !== 'N/A' ? (
                                                        <span className="truncate block">{c.address}</span>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 font-normal">—</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                    {c.dateAdded ? formatDateTime(c.dateAdded) : formatDateTime(c.created_at)}
                                                </td>

                                                <td className="py-2.5 px-2 text-[11px] whitespace-nowrap">
                                                    {lastOrderDate ? (
                                                        <div className="flex flex-col leading-tight">
                                                            <span className="font-bold text-slate-800 dark:text-slate-100">
                                                                {formatDateTime(lastOrderDate)}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 font-mono">
                                                                {formatTime(lastOrderDate)}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 font-normal">—</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-2 text-center whitespace-nowrap">
                                                    {hasDebt ? (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-black bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-mono">
                                                            {currency(debt, { symbol: '₱' }).format()}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono">
                                                            ₱0.00
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-2 text-[11px] whitespace-nowrap">
                                                    {hasDebt && utangDate ? (
                                                        <div className="flex flex-col leading-tight">
                                                            <span className="font-semibold text-slate-800 dark:text-slate-200">{formatDateTime(utangDate)}</span>
                                                            <span className="text-[10px] text-slate-400 font-mono">{utangStaff ? `By ${utangStaff}` : formatTime(utangDate)}</span>
                                                        </div>
                                                    ) : hasDebt ? (
                                                        <span className="text-slate-400 italic text-[11px]">Unrecorded date</span>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 font-normal">—</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-3 text-right">
                                                    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                                                        {hasDebt && allowAdminActions && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setRepayCustomer({
                                                                    id: c.id,
                                                                    name: c.name,
                                                                    phone: c.phone || '',
                                                                    address: c.address || '',
                                                                    credit_balance: debt,
                                                                    remaining_balance: debt,
                                                                    debt_id: null,
                                                                    store_id: c.store_id ?? targetStoreId
                                                                })}
                                                                className="px-2 py-1 text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 rounded-lg transition-colors cursor-pointer"
                                                                title="Record Debt Repayment"
                                                            >
                                                                Collect
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => handleRingInPOS(c)}
                                                            className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#5f7d00] hover:bg-white/70 dark:hover:bg-white/10 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                            title="Ring up in POS"
                                                        >
                                                            <ShoppingBag className="w-3.5 h-3.5" />
                                                        </button>

                                                        {allowAdminActions && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => startEdit(c)}
                                                                    className="w-7 h-7 flex items-center justify-center text-sky-600 dark:text-sky-400 hover:bg-sky-500/15 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                                    title="Edit Details"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => remove(c)}
                                                                    className="w-7 h-7 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                                    title="Delete Customer"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-3 border-t border-slate-200/60 dark:border-white/10 flex justify-end">
                            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Mobile Card List View */}
            <div id="tour-customer-mobile-list" className="block md:hidden space-y-2">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading customer accounts..." variant="neon-ring" />
                    </div>
                ) : customers.length === 0 ? (
                    <div className="text-center text-slate-400 p-6 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No customers found.
                    </div>
                ) : (
                    customers.map(c => {
                        const debt = Number(c.credit_balance || 0);
                        const hasDebt = debt > 0;
                        const utangDate = c.utangApprovedAt || c.utang_approved_at;
                        const utangStaff = c.utangApprovedBy || c.utang_approved_by;
                        const lastOrderDate = c.lastOrderDate || c.lastSeen;
                        const allowAdminActions = !isDemo && isSameStoreAdmin(user, c);

                        return (
                            <div key={c.id} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-9 h-9 rounded-xl bg-lime-500/15 text-[#659000] dark:text-lime-400 border border-lime-500/30 font-black text-sm flex items-center justify-center shrink-0">
                                            {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                                {c.name}
                                            </h4>
                                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 truncate">
                                                {c.phone && c.phone !== 'N/A' ? (
                                                    <a href={`tel:${c.phone}`} className="font-mono hover:text-[#8DB600] text-slate-500 dark:text-slate-400">
                                                        {c.phone}
                                                    </a>
                                                ) : (
                                                    <span>No contact</span>
                                                )}
                                                <span>•</span>
                                                <span>{formatRelativeTime(lastOrderDate)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {hasDebt ? (
                                        <span className="text-xs font-black px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shrink-0 font-mono">
                                            {currency(debt, { symbol: '₱' }).format()}
                                        </span>
                                    ) : (
                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono shrink-0">
                                            ₱0.00
                                        </span>
                                    )}
                                </div>

                                <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 bg-white/55 dark:bg-white/[0.04] px-2.5 py-1.5 rounded-xl border border-white/75 dark:border-white/[0.08]">
                                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                                        <Clock className="w-3.5 h-3.5 text-[#8DB600]" />
                                        <span>Last Order:</span>
                                    </span>
                                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate text-right">
                                        {lastOrderDate ? `${formatDateTime(lastOrderDate)} • ${formatTime(lastOrderDate)}` : 'No orders yet'}
                                    </span>
                                </div>

                                {c.address && c.address !== 'N/A' && (
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 bg-white/55 dark:bg-white/[0.04] px-2.5 py-1.5 rounded-xl border border-white/75 dark:border-white/[0.08]">
                                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span className="truncate">{c.address}</span>
                                    </div>
                                )}

                                {hasDebt && (
                                    <div className="flex items-center justify-between bg-rose-500/12 border border-rose-500/25 p-2 rounded-xl text-[11px]">
                                        <div>
                                            <span className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider block">
                                                Utang Date
                                            </span>
                                            <span className="font-semibold text-rose-950 dark:text-rose-200">
                                                {utangDate ? formatDateTime(utangDate) : 'Recent'}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider block">
                                                Approved By
                                            </span>
                                            <span className="font-bold text-rose-950 dark:text-rose-200">
                                                {utangStaff || 'Staff'}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/10">
                                    {hasDebt && allowAdminActions ? (
                                        <button
                                            type="button"
                                            onClick={() => setRepayCustomer({
                                                id: c.id,
                                                name: c.name,
                                                phone: c.phone || '',
                                                address: c.address || '',
                                                credit_balance: debt,
                                                remaining_balance: debt,
                                                debt_id: null,
                                                store_id: c.store_id ?? targetStoreId
                                            })}
                                            className="px-2.5 py-1.5 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs active:scale-95 transition-transform flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <CreditCard className="w-3.5 h-3.5" />
                                            <span>Collect Utang</span>
                                        </button>
                                    ) : (
                                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                                            {hasDebt ? 'Utang Balance' : 'Clean Account'}
                                        </span>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleRingInPOS(c)}
                                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5f7d00] bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                            title="Ring up in POS"
                                        >
                                            <ShoppingBag className="w-3.5 h-3.5" />
                                        </button>
                                        {allowAdminActions && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(c)}
                                                    className="p-1.5 text-sky-600 dark:text-sky-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                    title="Edit Customer"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => remove(c)}
                                                    className="p-1.5 text-rose-600 dark:text-rose-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                    title="Delete Customer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}

                <div className="pt-1.5">
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </div>
            </div>

            {/* ADD / MERGE CUSTOMER GLASS MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="glass-modal p-0 sm:max-w-[520px] w-full overflow-hidden rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                {editing ? 'Edit Customer Details' : 'Customer Registration'}
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {editing ? 'Update customer delivery details.' : 'Register a new customer or attach records to an existing account.'}
                            </p>
                        </div>
                        <DialogCloseButton onClick={closeModal} />
                    </DialogHeader>

                    {!editing && (
                        <div id="tour-cust-modal-mode-tabs" className="px-6 pt-4">
                            <div className="flex bg-white/50 dark:bg-slate-800/60 p-1 rounded-2xl border border-white/80 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEntryMode('new');
                                        setSelectedExistingId('');
                                    }}
                                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        entryMode === 'new'
                                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    + Create New Customer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEntryMode('existing')}
                                    style={
                                        entryMode === 'existing'
                                            ? {
                                                background:
                                                    'linear-gradient(135deg, rgba(132, 204, 22, 0.9) 0%, rgba(16, 185, 129, 0.84) 100%)',
                                            }
                                            : undefined
                                    }
                                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        entryMode === 'existing'
                                            ? 'text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    🔗 Add to Existing Customer
                                </button>
                            </div>
                        </div>
                    )}

                    <div onKeyDown={preventEnterReload}>
                        <div id="tour-cust-modal-fields" className="p-6 space-y-4">
                            {entryMode === 'existing' && !editing && (
                                <div className="p-3.5 bg-lime-500/12 dark:bg-lime-950/35 rounded-2xl border border-lime-500/30 space-y-2">
                                    <Label className="text-xs font-bold text-lime-900 dark:text-lime-300">
                                        Select Existing Customer Account <span className="text-rose-500">*</span>
                                    </Label>
                                    <select
                                        value={selectedExistingId}
                                        onChange={(e) => {
                                            const id = e.target.value;
                                            setSelectedExistingId(id);
                                            const found = allCustomersList.find(c => String(c.id) === String(id));
                                            if (found) {
                                                setName(found.name || '');
                                                if (found.phone) setPhone(found.phone);
                                                if (found.address) setAddress(found.address);
                                                if (found.email) setEmail(found.email);
                                            }
                                        }}
                                        className="w-full h-10 px-3 text-xs font-bold rounded-xl text-slate-900 dark:text-white cursor-pointer"
                                    >
                                        <option value="" className="bg-white dark:bg-slate-900">-- Choose Customer from Database --</option>
                                        {allCustomersList.map((c) => (
                                            <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900">
                                                {c.name} {c.phone ? `(${c.phone})` : ''} {c.address ? `- ${c.address}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-[10px] text-lime-800 dark:text-lime-400 font-medium leading-relaxed">
                                        Selecting an account will supplement missing contact/delivery fields without erasing previous records.
                                    </p>
                                </div>
                            )}

                            <div>
                                <Label htmlFor="customerName" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Full Name <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="customerName"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. Juan Dela Cruz"
                                    autoFocus={entryMode === 'new'}
                                    disabled={isDemo || (entryMode === 'existing' && !selectedExistingId)}
                                    className="h-10 mt-1 text-sm rounded-xl"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="customerPhone" className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone Number</Label>
                                    <Input
                                        id="customerPhone"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="0917 123 4567"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs font-mono rounded-xl"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="customerEmail" className="text-xs font-bold text-slate-700 dark:text-slate-300">Email (Optional)</Label>
                                    <Input
                                        id="customerEmail"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="customer@email.com"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs rounded-xl"
                                    />
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="customerAddress" className="text-xs font-bold text-slate-700 dark:text-slate-300">Delivery Address / Landmark</Label>
                                <Input
                                    id="customerAddress"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="e.g. Purok 3, Brgy. Laois (Near Solar Dryer)"
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl"
                                />
                            </div>

                            {!editing && (
                                <div className="pt-1">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={linkSales}
                                            onChange={(e) => setLinkSales(e.target.checked)}
                                            className="w-4 h-4 rounded text-[#8DB600] focus:ring-[#8DB600] border-slate-300"
                                        />
                                        <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                                            Auto-link all unassigned past sales matching this name to this profile
                                        </span>
                                    </label>
                                </div>
                            )}
                        </div>

                        <DialogFooter
                            id="tour-cust-modal-footer"
                            className="px-6 py-4 border-t border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-end gap-2.5"
                        >
                            <Button
                                variant="outline"
                                type="button"
                                onClick={closeModal}
                                disabled={isMutating}
                                className="h-10 px-5 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                type="button"
                                onClick={save}
                                disabled={isMutating || isDemo}
                                className="h-10 px-6 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                {isMutating ? 'Saving...' : editing ? 'Update Customer' : entryMode === 'new' ? 'Save Customer' : 'Merge to Customer'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <CustomerRegistrationModalTour
                isModalOpen={isModalOpen}
                isEditing={Boolean(editing)}
            />

            {repayCustomer && isStoreAdmin && (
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
