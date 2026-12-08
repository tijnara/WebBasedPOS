// src/components/customers/CustomerDirectorySection.jsx
import React from 'react';
import currency from 'currency.js';
import {
    Users,
    ShoppingBag,
    MapPin,
    ArrowUpDown,
    ChevronUp,
    ChevronDown,
    DollarSign,
    AlertCircle,
    CheckCircle2,
    Clock,
    CreditCard,
    Search,
    X,
    Pencil,
    Trash2
} from 'lucide-react';
import { Card, CardContent, Input } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    formatRelativeTime,
    formatDateTime,
    formatTime,
    preventEnterReload
} from './customerFormatters';

function SortIcon({ columnKey, sortConfig }) {
    const isActive = sortConfig.key === columnKey;
    if (!isActive) {
        return (
            <ArrowUpDown className="w-2.5 h-2.5 text-slate-400 group-hover:text-slate-600 dark:text-slate-500 transition-colors shrink-0 ml-1" />
        );
    }
    return sortConfig.direction === 'asc' ? (
        <ChevronUp
            className="w-3 h-3 shrink-0 ml-1 stroke-[2.5]"
            style={{ color: 'var(--store-accent, #6abf45)' }}
        />
    ) : (
        <ChevronDown
            className="w-3 h-3 shrink-0 ml-1 stroke-[2.5]"
            style={{ color: 'var(--store-accent, #6abf45)' }}
        />
    );
}

export default function CustomerDirectorySection({
                                                     user,
                                                     isDemo,
                                                     targetStoreId,
                                                     metrics,
                                                     customers,
                                                     isLoading,
                                                     currentPage,
                                                     totalPages,
                                                     onPageChange,
                                                     searchTerm,
                                                     onSearchChange,
                                                     searchInputRef,
                                                     balanceFilter,
                                                     onBalanceFilterChange,
                                                     sortConfig,
                                                     onRequestSort,
                                                     onOpenUtangSection,
                                                     onCollectCustomer,
                                                     onRingInPOS,
                                                     onEditCustomer,
                                                     onDeleteCustomer
                                                 }) {
    const buildRepayPayload = (c, debt) => ({
        id: c.id,
        name: c.name,
        phone: c.phone || '',
        address: c.address || '',
        credit_balance: debt,
        remaining_balance: debt,
        debt_id: null,
        store_id: c.store_id ?? targetStoreId
    });

    return (
        <>
            {/* KPI Summary Cards */}
            <div id="tour-customer-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Total Customers
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white block mt-0.5 truncate">
                            {metrics.totalCustomers}
                        </span>
                    </div>
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                        }}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0"
                    >
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div
                    onClick={onOpenUtangSection}
                    title="Open Utang & Debt Manager"
                    className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-rose-400/50 shadow-2xs flex items-center justify-between gap-2 min-w-0 cursor-pointer transition-colors"
                >
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Outstanding Utang
                        </span>
                        <span
                            className={`text-lg sm:text-2xl font-black font-mono block mt-0.5 truncate ${
                                metrics.totalDebt > 0
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-900 dark:text-white'
                            }`}
                        >
                            {currency(metrics.totalDebt, { symbol: '₱' }).format()}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div
                    onClick={onOpenUtangSection}
                    title="Open Utang & Debt Manager"
                    className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-amber-400/50 shadow-2xs flex items-center justify-between gap-2 min-w-0 cursor-pointer transition-colors"
                >
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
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
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Clean Accounts
                        </span>
                        <span
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-lg sm:text-2xl font-black block mt-0.5 truncate"
                        >
                            {metrics.cleanAccounts}
                        </span>
                    </div>
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                        }}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0"
                    >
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
                        onChange={(e) => onSearchChange(e.target.value)}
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
                            onClick={() => onSearchChange('')}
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
                        onClick={() => onBalanceFilterChange('all')}
                        style={
                            balanceFilter === 'all'
                                ? {
                                    backgroundColor: 'var(--store-accent, #6abf45)',
                                    color: '#ffffff'
                                }
                                : undefined
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'all'
                                ? 'shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({metrics.totalCustomers})
                    </button>
                    <button
                        type="button"
                        onClick={() => onBalanceFilterChange('debt')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'debt'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>With Utang</span>
                        {metrics.customersWithDebt > 0 && (
                            <span className="w-2 h-2 rounded-full bg-rose-400" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => onBalanceFilterChange('zero')}
                        style={
                            balanceFilter === 'zero'
                                ? {
                                    backgroundColor: 'var(--store-accent, #6abf45)',
                                    color: '#ffffff'
                                }
                                : undefined
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'zero'
                                ? 'shadow-xs'
                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                        }`}
                    >
                        Zero Balance
                    </button>
                </div>
            </div>

            {/* Mobile Sort Dropdown Selector */}
            <div className="flex md:hidden items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-2xs">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    Sort by:
                </span>
                <div className="flex items-center gap-1.5">
                    <select
                        value={sortConfig.key}
                        onChange={(e) => onRequestSort(e.target.value)}
                        className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none dark:[color-scheme:dark] cursor-pointer"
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
                        onClick={() => onRequestSort(sortConfig.key)}
                        style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                        className="p-1.5 rounded-lg border border-white/80 dark:border-white/10 bg-white/60 dark:bg-slate-800/70 font-bold cursor-pointer"
                        title="Toggle Asc/Desc"
                    >
                        {sortConfig.direction === 'asc' ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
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
                                    {[
                                        { key: 'name', label: 'Customer Name', width: 'w-[18%] px-3 text-left', align: 'justify-between text-left' },
                                        { key: 'phone', label: 'Contact', width: 'w-[11%] px-2.5 text-left', align: 'justify-between text-left' },
                                        { key: 'address', label: 'Delivery Address', width: 'w-[15%] px-2.5 text-left', align: 'justify-between text-left' },
                                        { key: 'dateAdded', label: 'Date Added', width: 'w-[10%] px-2 text-left', align: 'justify-between text-left' },
                                        { key: 'lastOrderDate', label: 'Last Order Date', width: 'w-[12%] px-2 text-left', align: 'justify-between text-left' },
                                        { key: 'credit_balance', label: 'Utang', width: 'w-[10%] px-2 text-center', align: 'justify-center text-center' },
                                        { key: 'utangDate', label: 'Utang Date', width: 'w-[10%] px-2 text-left', align: 'justify-between text-left' }
                                    ].map((col) => (
                                        <th key={col.key} className={`py-3 ${col.width}`}>
                                            <button
                                                type="button"
                                                onClick={() => onRequestSort(col.key)}
                                                className={`w-full flex items-center ${col.align} font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer select-none outline-none`}
                                            >
                                                <span className="truncate">{col.label}</span>
                                                <SortIcon columnKey={col.key} sortConfig={sortConfig} />
                                            </button>
                                        </th>
                                    ))}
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
                                    customers.map((c) => {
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
                                                        <div
                                                            style={{
                                                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                                color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                                                            }}
                                                            className="w-7 h-7 rounded-full border flex items-center justify-center font-black text-xs shrink-0"
                                                        >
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
                                                        <a href={`tel:${c.phone}`} className="font-mono text-xs text-slate-700 dark:text-slate-200 hover:underline truncate block">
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
                                                    {formatDateTime(c.dateAdded || c.created_at)}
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
                                                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                                    {formatDateTime(utangDate)}
                                                                </span>
                                                            <span className="text-[10px] text-slate-400 font-mono">
                                                                    {utangStaff ? `By ${utangStaff}` : formatTime(utangDate)}
                                                                </span>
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
                                                                onClick={() => onCollectCustomer(buildRepayPayload(c, debt))}
                                                                className="px-2 py-1 text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 rounded-lg transition-colors cursor-pointer"
                                                                title="Record Debt Repayment"
                                                            >
                                                                Collect
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => onRingInPOS(c)}
                                                            className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                            title="Ring up in POS"
                                                        >
                                                            <ShoppingBag className="w-3.5 h-3.5" />
                                                        </button>

                                                        {allowAdminActions && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onEditCustomer(c)}
                                                                    className="w-7 h-7 flex items-center justify-center text-sky-600 dark:text-sky-400 hover:bg-sky-500/15 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                                    title="Edit Details"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => onDeleteCustomer(c)}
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
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={onPageChange}
                            />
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
                    customers.map((c) => {
                        const debt = Number(c.credit_balance || 0);
                        const hasDebt = debt > 0;
                        const utangDate = c.utangApprovedAt || c.utang_approved_at;
                        const utangStaff = c.utangApprovedBy || c.utang_approved_by;
                        const lastOrderDate = c.lastOrderDate || c.lastSeen;
                        const allowAdminActions = !isDemo && isSameStoreAdmin(user, c);

                        return (
                            <div
                                key={c.id}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div
                                            style={{
                                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                                                color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                                            }}
                                            className="w-9 h-9 rounded-xl border font-black text-sm flex items-center justify-center shrink-0"
                                        >
                                            {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                                {c.name}
                                            </h4>
                                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 truncate">
                                                {c.phone && c.phone !== 'N/A' ? (
                                                    <a href={`tel:${c.phone}`} className="font-mono text-slate-500 dark:text-slate-400">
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
                                        <Clock className="w-3.5 h-3.5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                        <span>Last Order:</span>
                                    </span>
                                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate text-right">
                                        {lastOrderDate
                                            ? `${formatDateTime(lastOrderDate)} • ${formatTime(lastOrderDate)}`
                                            : 'No orders yet'}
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
                                            onClick={() => onCollectCustomer(buildRepayPayload(c, debt))}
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
                                            onClick={() => onRingInPOS(c)}
                                            className="p-1.5 text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                            title="Ring up in POS"
                                        >
                                            <ShoppingBag className="w-3.5 h-3.5" />
                                        </button>
                                        {allowAdminActions && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => onEditCustomer(c)}
                                                    className="p-1.5 text-sky-600 dark:text-sky-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                    title="Edit Customer"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteCustomer(c)}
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
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={onPageChange}
                    />
                </div>
            </div>
        </>
    );
}