// src/components/customers/CustomerListSection.jsx
import React from 'react';
import { Card, CardContent } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import {
    ShoppingBag,
    MapPin,
    ArrowUpDown,
    ChevronUp,
    ChevronDown,
    Clock,
    CreditCard,
    Pencil,
    Trash2
} from 'lucide-react';
import {
    formatPeso,
    formatRelativeTime,
    formatDateTime,
    formatTime
} from './customerFormatters';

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

export default function CustomerListSection({
                                                customers,
                                                isLoading,
                                                sortConfig,
                                                requestSort,
                                                currentPage,
                                                totalPages,
                                                setCurrentPage,
                                                isDemo,
                                                onSelectCustomer,
                                                onCollectDebt,
                                                onRingInPOS,
                                                onEditCustomer,
                                                onDeleteCustomer
                                            }) {
    return (
        <>
            <div id="tour-customer-desktop-table">
                <Card className="hidden md:block border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-2xl overflow-hidden">
                    <CardContent className="p-0 overflow-x-hidden">
                        <div className="w-full overflow-x-hidden">
                            <table className="w-full table-fixed text-xs divide-y divide-slate-100 dark:divide-slate-800">
                                <thead>
                                <tr className="bg-slate-50 dark:bg-slate-850 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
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
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={8} className="py-10">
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

                                        return (
                                            <tr
                                                key={c.id}
                                                onClick={() => onSelectCustomer?.(c)}
                                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                                            >
                                                <td className="py-2.5 px-3 truncate">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className="w-7 h-7 rounded-full bg-[#8DB600]/15 text-[#8DB600] flex items-center justify-center font-black text-xs shrink-0">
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
                                                        <a
                                                            href={`tel:${c.phone}`}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="font-mono text-xs text-slate-700 dark:text-slate-200 hover:text-[#8DB600] truncate block"
                                                        >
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
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-black bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 font-mono">
                                                            {formatPeso(debt)}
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

                                                <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                                                        {hasDebt && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onCollectDebt?.(c, debt)}
                                                                className="px-2 py-1 text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                                                title="Record Debt Repayment"
                                                                disabled={isDemo}
                                                            >
                                                                Collect
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => onRingInPOS?.(c)}
                                                            className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#5f7d00] hover:bg-lime-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                                            title="Ring up in POS"
                                                        >
                                                            <ShoppingBag className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => onEditCustomer?.(c)}
                                                            className="w-7 h-7 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                                            title="Edit Details"
                                                            disabled={isDemo}
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => onDeleteCustomer?.(c)}
                                                            className="w-7 h-7 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                                            title="Delete Customer"
                                                            disabled={isDemo}
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                        </div>
                    </CardContent>
                </Card>
            </div>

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

                        return (
                            <div
                                key={c.id}
                                onClick={() => onSelectCustomer?.(c)}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5 cursor-pointer"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-9 h-9 rounded-xl bg-[#8DB600]/15 text-[#8DB600] font-black text-sm flex items-center justify-center shrink-0">
                                            {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                                {c.name}
                                            </h4>
                                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 truncate">
                                                {c.phone && c.phone !== 'N/A' ? (
                                                    <a
                                                        href={`tel:${c.phone}`}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="font-mono hover:text-[#8DB600] text-slate-500 dark:text-slate-400"
                                                    >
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
                                        <span className="text-xs font-black px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 shrink-0 font-mono">
                                            {formatPeso(debt)}
                                        </span>
                                    ) : (
                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono shrink-0">
                                            ₱0.00
                                        </span>
                                    )}
                                </div>

                                <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                                        <Clock className="w-3.5 h-3.5 text-[#8DB600]" />
                                        <span>Last Order:</span>
                                    </span>
                                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate text-right">
                                        {lastOrderDate ? `${formatDateTime(lastOrderDate)} • ${formatTime(lastOrderDate)}` : 'No orders yet'}
                                    </span>
                                </div>

                                {c.address && c.address !== 'N/A' && (
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span className="truncate">{c.address}</span>
                                    </div>
                                )}

                                {hasDebt && (
                                    <div className="flex items-center justify-between bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 p-2 rounded-lg text-[11px]">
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

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                                    {hasDebt ? (
                                        <button
                                            type="button"
                                            onClick={() => onCollectDebt?.(c, debt)}
                                            className="px-2.5 py-1.5 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-xs active:scale-95 transition-transform flex items-center gap-1.5 cursor-pointer"
                                            disabled={isDemo}
                                        >
                                            <CreditCard className="w-3.5 h-3.5" />
                                            <span>Collect Utang</span>
                                        </button>
                                    ) : (
                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                                            Clean Account
                                        </span>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onRingInPOS?.(c)}
                                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5f7d00] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                            title="Ring up in POS"
                                        >
                                            <ShoppingBag className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onEditCustomer?.(c)}
                                            className="p-1.5 text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                            disabled={isDemo}
                                            title="Edit Customer"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteCustomer?.(c)}
                                            className="p-1.5 text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                            disabled={isDemo}
                                            title="Delete Customer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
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
        </>
    );
}