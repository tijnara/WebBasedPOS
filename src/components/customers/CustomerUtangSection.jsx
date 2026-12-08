// src/components/customers/CustomerUtangSection.jsx
import React from 'react';
import currency from 'currency.js';
import {
    Users,
    ShoppingBag,
    AlertCircle,
    CheckCircle2,
    CreditCard,
    Search,
    X,
    Receipt,
    FileClock,
    Plus
} from 'lucide-react';
import { Card, CardContent, Input } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    formatDateTime,
    formatTime,
    preventEnterReload
} from './customerFormatters';

export default function CustomerUtangSection({
                                                 user,
                                                 isDemo,
                                                 isStoreAdmin,
                                                 targetStoreId,
                                                 metrics,
                                                 debtLedgerSummary,
                                                 totalDebtRecordsCount,
                                                 activeDebtorAccounts,
                                                 enrichedDebts,
                                                 isLookupLoading,
                                                 isDebtsLoading,
                                                 utangSubTab,
                                                 onUtangSubTabChange,
                                                 debtStatusFilter,
                                                 onDebtStatusFilterChange,
                                                 debtSearch,
                                                 onDebtSearchChange,
                                                 utangSearchInputRef,
                                                 onOpenAddDebtForCustomer,
                                                 onCollectDebt,
                                                 onRingInPOS
                                             }) {
    const handleDrillIntoCustomerLogs = (customerName) => {
        onDebtSearchChange(customerName || '');
        onUtangSubTabChange('ledger');
    };

    return (
        <div className="space-y-2.5 sm:space-y-4">
            {/* Dedicated Debt KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Total Receivable Utang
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

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Active Debtor Accounts
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">
                            {metrics.customersWithDebt}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Open Ledger Entries
                        </span>
                        <span className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white block mt-0.5 truncate">
                            {debtLedgerSummary.openCount}
                        </span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/25 flex items-center justify-center shrink-0">
                        <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                            Settled Ledger Entries
                        </span>
                        <span
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-lg sm:text-2xl font-black block mt-0.5 truncate"
                        >
                            {debtLedgerSummary.settledCount}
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

            {/* Utang Manager Toolbar: Sub-View Mode + Status Filter + Search */}
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/[0.08]">
                        <button
                            type="button"
                            onClick={() => onUtangSubTabChange('debtors')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                utangSubTab === 'debtors'
                                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <Users className="w-3.5 h-3.5 text-rose-500" />
                            <span>Active Debtors ({activeDebtorAccounts.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onUtangSubTabChange('ledger')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                utangSubTab === 'ledger'
                                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <FileClock className="w-3.5 h-3.5 text-rose-500" />
                            <span>Itemized Utang Log ({totalDebtRecordsCount})</span>
                        </button>
                    </div>

                    {utangSubTab === 'ledger' && (
                        <div className="flex items-center gap-1 overflow-x-auto">
                            {[
                                { id: 'open', label: 'Unpaid / Partial' },
                                { id: 'all', label: 'All Entries' },
                                { id: 'paid', label: 'Settled' }
                            ].map((chip) => {
                                const active = debtStatusFilter === chip.id;
                                return (
                                    <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => onDebtStatusFilterChange(chip.id)}
                                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all whitespace-nowrap cursor-pointer ${
                                            active
                                                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                                : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                        }`}
                                    >
                                        {chip.label}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="relative flex items-center w-full lg:max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                    <Input
                        ref={utangSearchInputRef}
                        type="text"
                        value={debtSearch}
                        onChange={(e) => onDebtSearchChange(e.target.value)}
                        onKeyDown={preventEnterReload}
                        placeholder={
                            utangSubTab === 'debtors'
                                ? 'Search debtor by name, phone, or address... (/)'
                                : 'Search ledger by customer, staff, or notes... (/)'
                        }
                        style={{
                            paddingLeft: '2.5rem',
                            paddingRight: debtSearch ? '2.25rem' : '0.875rem'
                        }}
                        className="w-full h-9 sm:h-10 !pl-10 text-xs rounded-xl"
                    />
                    {debtSearch && (
                        <button
                            type="button"
                            onClick={() => onDebtSearchChange('')}
                            aria-label="Clear utang search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* SUB-VIEW A: ACTIVE DEBTOR ACCOUNTS */}
            {utangSubTab === 'debtors' && (
                <>
                    <Card className="hidden md:block rounded-2xl overflow-hidden">
                        <CardContent className="p-0">
                            {isLookupLoading ? (
                                <div className="py-8">
                                    <InlineWaterLoader text="Loading debtor accounts..." variant="neon-ring" />
                                </div>
                            ) : activeDebtorAccounts.length === 0 ? (
                                <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                                    <CheckCircle2
                                        className="w-8 h-8 mx-auto opacity-80"
                                        style={{ color: 'var(--store-accent, #6abf45)' }}
                                    />
                                    <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                                        {debtSearch
                                            ? 'No debtor accounts match your search.'
                                            : 'All customer utang balances are cleared!'}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        Use &ldquo;Record New Utang&rdquo; above if you need to log a credit balance manually.
                                    </p>
                                </div>
                            ) : (
                                <table className="w-full text-xs divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                    <thead>
                                    <tr className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/70 dark:border-white/10">
                                        <th className="py-3 px-4 text-left">Customer</th>
                                        <th className="py-3 px-3 text-left">Contact &amp; Address</th>
                                        <th className="py-3 px-3 text-left">Latest Utang Note</th>
                                        <th className="py-3 px-3 text-center">Open Entries</th>
                                        <th className="py-3 px-3 text-right">Total Utang Balance</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                    {activeDebtorAccounts.map((c) => {
                                        const allowAdminActions = !isDemo && isSameStoreAdmin(user, c);
                                        return (
                                            <tr key={c.id} className="transition-colors">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center font-black text-xs shrink-0">
                                                            {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-900 dark:text-white">
                                                                {c.name}
                                                            </div>
                                                            {c.latestIncurredAt && (
                                                                <div className="text-[10.5px] text-slate-400">
                                                                    Last logged {formatDateTime(c.latestIncurredAt)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                                                    <div className="font-mono text-xs">
                                                        {c.phone && c.phone !== 'N/A' ? c.phone : '—'}
                                                    </div>
                                                    {c.address && c.address !== 'N/A' && (
                                                        <div className="text-[11px] text-slate-400 truncate max-w-[200px]" title={c.address}>
                                                            {c.address}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-[220px]">
                                                    {c.latestNotes ? (
                                                        <div className="truncate" title={c.latestNotes}>
                                                            {c.latestNotes}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400 italic">
                                                                POS / Scanned Sheet Credit
                                                            </span>
                                                    )}
                                                    {c.latestStaff && (
                                                        <div className="text-[10px] text-slate-400">
                                                            By {c.latestStaff}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3 px-3 text-center">
                                                    {c.totalEntries > 0 ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDrillIntoCustomerLogs(c.name)}
                                                            className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-200 cursor-pointer"
                                                            title="View itemized entries for this customer"
                                                        >
                                                            {c.openEntries} open / {c.totalEntries} log
                                                            {c.totalEntries === 1 ? '' : 's'}
                                                        </button>
                                                    ) : (
                                                        <span className="text-[11px] text-slate-400">
                                                                Account balance
                                                            </span>
                                                    )}
                                                </td>

                                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-mono">
                                                            {currency(c.credit_balance, { symbol: '₱' }).format()}
                                                        </span>
                                                </td>

                                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center justify-end gap-1.5">
                                                        {allowAdminActions && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onOpenAddDebtForCustomer(c.id)}
                                                                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-white/12 bg-white/70 dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                                                                    title="Add more utang to this customer"
                                                                >
                                                                    <Plus className="w-3 h-3" />
                                                                    <span>Utang</span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        onCollectDebt({
                                                                            id: c.id,
                                                                            name: c.name,
                                                                            phone: c.phone || '',
                                                                            address: c.address || '',
                                                                            credit_balance: c.credit_balance,
                                                                            remaining_balance: c.credit_balance,
                                                                            debt_id: null,
                                                                            store_id: c.store_id ?? targetStoreId
                                                                        })
                                                                    }
                                                                    className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                                                                >
                                                                    <CreditCard className="w-3 h-3" />
                                                                    <span>Collect</span>
                                                                </button>
                                                            </>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => onRingInPOS(c)}
                                                            className="w-8 h-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                                                            title="Ring up in POS"
                                                        >
                                                            <ShoppingBag className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            )}
                        </CardContent>
                    </Card>

                    {/* Mobile Active Debtors Cards */}
                    <div className="block md:hidden space-y-2">
                        {isLookupLoading ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 py-6">
                                <InlineWaterLoader text="Loading debtors..." variant="neon-ring" />
                            </div>
                        ) : activeDebtorAccounts.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-400">
                                {debtSearch
                                    ? 'No debtors match your search.'
                                    : 'All customer utang balances are cleared!'}
                            </div>
                        ) : (
                            activeDebtorAccounts.map((c) => {
                                const allowAdminActions = !isDemo && isSameStoreAdmin(user, c);
                                return (
                                    <div
                                        key={c.id}
                                        className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                                                    {c.name}
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate">
                                                    {c.phone && c.phone !== 'N/A' ? c.phone : 'No contact'}
                                                    {c.address && c.address !== 'N/A' ? ` • ${c.address}` : ''}
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-black bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shrink-0">
                                                {currency(c.credit_balance, { symbol: '₱' }).format()}
                                            </span>
                                        </div>

                                        {c.latestNotes && (
                                            <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1.5 rounded-lg border border-slate-200/70 dark:border-white/[0.07]">
                                                {c.latestNotes}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10">
                                            {c.totalEntries > 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDrillIntoCustomerLogs(c.name)}
                                                    className="text-[11px] font-bold text-rose-600 dark:text-rose-400 underline cursor-pointer"
                                                >
                                                    View {c.totalEntries} log{c.totalEntries === 1 ? '' : 's'}
                                                </button>
                                            ) : (
                                                <span className="text-[10.5px] text-slate-400">Account balance</span>
                                            )}

                                            <div className="flex items-center gap-1.5">
                                                {allowAdminActions && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => onOpenAddDebtForCustomer(c.id)}
                                                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                                                        >
                                                            + Utang
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onCollectDebt({
                                                                    id: c.id,
                                                                    name: c.name,
                                                                    phone: c.phone || '',
                                                                    address: c.address || '',
                                                                    credit_balance: c.credit_balance,
                                                                    remaining_balance: c.credit_balance,
                                                                    debt_id: null,
                                                                    store_id: c.store_id ?? targetStoreId
                                                                })
                                                            }
                                                            className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-rose-600 text-white cursor-pointer"
                                                        >
                                                            Collect
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </>
            )}

            {/* SUB-VIEW B: ITEMIZED UTANG LEDGER (customer_debts) */}
            {utangSubTab === 'ledger' && (
                <>
                    <Card className="hidden md:block rounded-2xl overflow-hidden">
                        <CardContent className="p-0">
                            {isDebtsLoading ? (
                                <div className="py-8">
                                    <InlineWaterLoader text="Loading utang ledger..." variant="neon-ring" />
                                </div>
                            ) : enrichedDebts.length === 0 ? (
                                <div className="py-12 text-center text-xs text-slate-400">
                                    No itemized utang records match the current filter.
                                </div>
                            ) : (
                                <table className="w-full text-xs divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                    <thead>
                                    <tr className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/70 dark:border-white/10">
                                        <th className="py-3 px-4 text-left">Customer</th>
                                        <th className="py-3 px-3 text-left">Notes / Reference</th>
                                        <th className="py-3 px-3 text-left">Recorded By</th>
                                        <th className="py-3 px-3 text-left">Incurred Date</th>
                                        <th className="py-3 px-3 text-right">Original</th>
                                        <th className="py-3 px-3 text-right">Remaining</th>
                                        <th className="py-3 px-3 text-center">Status</th>
                                        <th className="py-3 px-4 text-right">Action</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                                    {enrichedDebts.map((d) => {
                                        const isSettled = d.remaining_balance <= 0;
                                        const canCollect = !isSettled && !isDemo && isStoreAdmin;

                                        return (
                                            <tr key={d.id} className="transition-colors">
                                                <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                                                    <div>{d.customerName}</div>
                                                    {d.customerPhone && d.customerPhone !== 'N/A' && (
                                                        <div className="text-[10px] font-mono text-slate-400">
                                                            {d.customerPhone}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 max-w-[230px] truncate" title={d.notes || ''}>
                                                    {d.notes || (d.sale_id ? `POS Sale #${d.sale_id}` : '—')}
                                                </td>
                                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                    {d.staff_name || 'Staff'}
                                                </td>
                                                <td className="py-2.5 px-3 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                    <div>{formatDateTime(d.incurred_at)}</div>
                                                    <div className="text-[10px] font-mono text-slate-400">
                                                        {formatTime(d.incurred_at)}
                                                    </div>
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                    {currency(d.amount, { symbol: '₱' }).format()}
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono font-black whitespace-nowrap">
                                                        <span className={isSettled ? 'text-slate-400' : 'text-rose-600 dark:text-rose-400'}>
                                                            {currency(d.remaining_balance, { symbol: '₱' }).format()}
                                                        </span>
                                                </td>
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                                                isSettled
                                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                                                    : d.status === 'Partial'
                                                                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                                                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                                                            }`}
                                                        >
                                                            {d.status}
                                                        </span>
                                                </td>
                                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                    {canCollect ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onCollectDebt({
                                                                    id: d.customer_id,
                                                                    name: d.customerName,
                                                                    phone: d.customerPhone,
                                                                    address: d.customerAddress,
                                                                    credit_balance: d.customerCreditBalance,
                                                                    remaining_balance: d.remaining_balance,
                                                                    debt_id: d.id,
                                                                    store_id: d.store_id ?? targetStoreId
                                                                })
                                                            }
                                                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                                                        >
                                                            Collect
                                                        </button>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-400">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            )}
                        </CardContent>
                    </Card>

                    {/* Mobile Itemized Utang Ledger Cards */}
                    <div className="block md:hidden space-y-2">
                        {isDebtsLoading ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 py-6">
                                <InlineWaterLoader text="Loading utang log..." variant="neon-ring" />
                            </div>
                        ) : enrichedDebts.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-400">
                                No itemized utang records match the current filter.
                            </div>
                        ) : (
                            enrichedDebts.map((d) => {
                                const isSettled = d.remaining_balance <= 0;
                                const canCollect = !isSettled && !isDemo && isStoreAdmin;

                                return (
                                    <div
                                        key={d.id}
                                        className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                    {d.customerName}
                                                </div>
                                                <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                                    {formatDateTime(d.incurred_at)} • By {d.staff_name || 'Staff'}
                                                </div>
                                            </div>
                                            <span className={`text-xs font-mono font-black ${isSettled ? 'text-slate-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                {currency(d.remaining_balance, { symbol: '₱' }).format()}
                                            </span>
                                        </div>

                                        {(d.notes || d.sale_id) && (
                                            <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1.5 rounded-lg">
                                                {d.notes || `POS Sale #${d.sale_id}`}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 dark:border-white/[0.07]">
                                            <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                                                {d.status} • Orig {currency(d.amount, { symbol: '₱' }).format()}
                                            </span>
                                            {canCollect && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onCollectDebt({
                                                            id: d.customer_id,
                                                            name: d.customerName,
                                                            phone: d.customerPhone,
                                                            address: d.customerAddress,
                                                            credit_balance: d.customerCreditBalance,
                                                            remaining_balance: d.remaining_balance,
                                                            debt_id: d.id,
                                                            store_id: d.store_id ?? targetStoreId
                                                        })
                                                    }
                                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 text-white cursor-pointer"
                                                >
                                                    Collect
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </>
            )}
        </div>
    );
}