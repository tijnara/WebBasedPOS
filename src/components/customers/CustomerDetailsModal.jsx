// src/components/customers/CustomerDetailsModal.jsx
import React, { useMemo } from 'react';
import {
    Button,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton
} from '../ui';
import {
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    UserCheck,
    Link2,
    ShoppingBag,
    Users
} from 'lucide-react';
import { formatPeso, formatDateTime, formatTime } from './customerFormatters';

export default function CustomerDetailsModal({
                                                 customer,
                                                 aliases = [],
                                                 isLoadingAliases = false,
                                                 onClose,
                                                 isDemo,
                                                 isMutating,
                                                 onAddNew,
                                                 onAddExisting,
                                                 onCollectDebt,
                                                 onEdit,
                                                 onDelete,
                                                 onRingInPOS
                                             }) {
    const debt = customer ? Number(customer.credit_balance || 0) : 0;
    const hasDebt = debt > 0;
    const utangDate = customer?.utangApprovedAt || customer?.utang_approved_at;
    const utangStaff = customer?.utangApprovedBy || customer?.utang_approved_by;
    const lastOrderDate = customer?.lastOrderDate || customer?.lastSeen;

    const addedNames = useMemo(() => {
        const primary = String(customer?.name || '').trim().toLowerCase();
        const rawList = [
            ...(Array.isArray(aliases) ? aliases : []),
            ...(Array.isArray(customer?.aliases) ? customer.aliases : []),
            ...(Array.isArray(customer?.linkedNames) ? customer.linkedNames : [])
        ];
        const seen = new Map();
        rawList.forEach((item) => {
            const val = String(item || '').trim();
            if (!val) return;
            const key = val.toLowerCase();
            if (key === primary || seen.has(key)) return;
            seen.set(key, val);
        });
        return Array.from(seen.values());
    }, [aliases, customer]);

    return (
        <Dialog
            open={Boolean(customer)}
            onOpenChange={(open) => {
                if (!open) onClose?.();
            }}
        >
            <DialogContent className="p-0 sm:max-w-[540px] w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-[#8DB600]/15 text-[#659000] dark:text-lime-400 flex items-center justify-center font-black text-base shrink-0">
                            {customer?.name?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                        <div className="min-w-0">
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                                {customer?.name || 'Customer Details'}
                            </DialogTitle>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                                ID #{customer?.id}
                                {customer?.users?.name ? ` • Added by ${customer.users.name}` : ''}
                            </p>
                        </div>
                    </div>
                    <DialogCloseButton
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    />
                </DialogHeader>

                {customer && (
                    <div className="p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-[#8DB600]" />
                                <span>Added / Linked Names</span>
                            </span>
                            {isLoadingAliases ? (
                                <p className="text-xs text-slate-400">Checking linked names...</p>
                            ) : addedNames.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                    {addedNames.map((n) => (
                                        <span
                                            key={n}
                                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-lime-100/80 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-300 border border-lime-200 dark:border-lime-800/70"
                                        >
                                            {n}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-slate-400">
                                    No additional names linked to this account yet.
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Contact Number</span>
                                </span>
                                <div className="font-mono font-bold text-slate-900 dark:text-white">
                                    {customer.phone && customer.phone !== 'N/A' ? (
                                        <a href={`tel:${customer.phone}`} className="hover:text-[#8DB600]">
                                            {customer.phone}
                                        </a>
                                    ) : (
                                        <span className="text-slate-400 font-sans font-normal">—</span>
                                    )}
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Email</span>
                                </span>
                                <div className="font-semibold text-slate-900 dark:text-white break-all">
                                    {customer.email && customer.email !== 'N/A' ? (
                                        customer.email
                                    ) : (
                                        <span className="text-slate-400 font-normal">—</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#8DB600]" />
                                <span>Delivery Address / Landmark</span>
                            </span>
                            <div className="font-semibold text-slate-900 dark:text-white">
                                {customer.address && customer.address !== 'N/A' ? (
                                    customer.address
                                ) : (
                                    <span className="text-slate-400 font-normal">—</span>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Date Added</span>
                                </span>
                                <div className="font-bold text-slate-800 dark:text-slate-100">
                                    {customer.dateAdded
                                        ? formatDateTime(customer.dateAdded)
                                        : formatDateTime(customer.created_at)}
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Last Order</span>
                                </span>
                                <div className="font-bold text-slate-800 dark:text-slate-100">
                                    {lastOrderDate ? (
                                        <>
                                            <span>{formatDateTime(lastOrderDate)}</span>
                                            <span className="text-xs text-slate-400 font-mono ml-1.5">
                                                {formatTime(lastOrderDate)}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-slate-400 font-normal">No orders yet</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div
                            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                                hasDebt
                                    ? 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/60'
                                    : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50'
                            }`}
                        >
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>Credit / Utang Balance</span>
                                </span>
                                <div className={`text-lg font-black font-mono mt-0.5 ${
                                    hasDebt
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-emerald-700 dark:text-emerald-400'
                                }`}>
                                    {formatPeso(debt)}
                                </div>
                                {hasDebt && (
                                    <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                                        {utangDate ? `Recorded ${formatDateTime(utangDate)}` : 'Unrecorded utang date'}
                                        {utangStaff ? ` • By ${utangStaff}` : ''}
                                    </p>
                                )}
                            </div>

                            {hasDebt && (
                                <button
                                    type="button"
                                    onClick={() => onCollectDebt?.(customer, debt)}
                                    disabled={isDemo}
                                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-40 shrink-0"
                                >
                                    Collect Utang
                                </button>
                            )}
                        </div>

                        <div className="p-3.5 rounded-2xl bg-lime-50/70 dark:bg-lime-950/25 border border-lime-200/80 dark:border-lime-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="min-w-0">
                                <span className="text-[11px] font-black text-slate-900 dark:text-white block">
                                    Customer Entry Options
                                </span>
                                <span className="text-[11px] text-slate-600 dark:text-slate-300 block">
                                    Add details to this existing account or register a new customer.
                                </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onAddNew?.()}
                                    disabled={isDemo}
                                    className="h-8 px-2.5 rounded-xl text-[11px] font-bold bg-white dark:bg-slate-900 cursor-pointer"
                                >
                                    + Add New
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => onAddExisting?.(customer)}
                                    disabled={isDemo}
                                    className="h-8 px-3 rounded-xl text-[11px] font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Link2 className="w-3 h-3" />
                                    <span>Add Existing</span>
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                <DialogFooter className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        {onDelete && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => customer && onDelete(customer)}
                                disabled={isMutating || isDemo || !customer}
                                className="h-9 px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                                Delete
                            </Button>
                        )}
                        {onEdit && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => customer && onEdit(customer)}
                                disabled={isMutating || isDemo || !customer}
                                className="h-9 px-3 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Edit
                            </Button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Close
                        </Button>
                        <Button
                            type="button"
                            onClick={() => customer && onRingInPOS?.(customer)}
                            disabled={!customer}
                            className="h-9 px-4 rounded-xl text-xs font-black bg-[#8DB600] hover:bg-[#7ca000] text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Ring in POS</span>
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}