// src/components/customers/RecordUtangModal.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import currency from 'currency.js';
import { Search, ChevronDown, X, Check, UserCheck } from 'lucide-react';
import {
    Button,
    Input,
    Label,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton
} from '../ui';
import { getManilaTodayStr } from './customerFormatters';

export default function RecordUtangModal({
                                             isOpen,
                                             onOpenChange,
                                             initialCustomerId = '',
                                             allCustomersList = [],
                                             isDemo = false,
                                             isSaving = false,
                                             onSubmitDebt
                                         }) {
    const [customerId, setCustomerId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const [customerError, setCustomerError] = useState('');

    const [amount, setAmount] = useState('');
    const [dateStr, setDateStr] = useState(getManilaTodayStr);
    const [notes, setNotes] = useState('');

    const comboboxRef = useRef(null);
    const customerInputRef = useRef(null);
    const listRef = useRef(null);

    // Reset modal fields when opened
    useEffect(() => {
        if (!isOpen) {
            setIsDropdownOpen(false);
            setCustomerError('');
            return;
        }

        const preselected = initialCustomerId
            ? allCustomersList.find((c) => String(c.id) === String(initialCustomerId))
            : null;

        setCustomerId(preselected ? String(preselected.id) : '');
        setSearchQuery(preselected?.name || '');
        setIsDropdownOpen(false);
        setHighlightedIndex(0);
        setCustomerError('');
        setAmount('');
        setDateStr(getManilaTodayStr());
        setNotes('');
    }, [isOpen, initialCustomerId]); // eslint-disable-line react-hooks/exhaustive-deps

    // Sync preselected customer label if lookup list finishes loading while modal is open
    useEffect(() => {
        if (!isOpen || !initialCustomerId || searchQuery) return;
        const found = allCustomersList.find((c) => String(c.id) === String(initialCustomerId));
        if (found) {
            setCustomerId(String(found.id));
            setSearchQuery(found.name || '');
        }
    }, [isOpen, initialCustomerId, allCustomersList, searchQuery]);

    // Dismiss recommendation dropdown when clicking outside
    useEffect(() => {
        if (!isDropdownOpen) return;

        const handlePointerDownOutside = (e) => {
            if (comboboxRef.current && !comboboxRef.current.contains(e.target)) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDownOutside);
        return () => document.removeEventListener('mousedown', handlePointerDownOutside);
    }, [isDropdownOpen]);

    const selectedCustomer = useMemo(
        () => allCustomersList.find((c) => String(c.id) === String(customerId)) || null,
        [allCustomersList, customerId]
    );

    // Filter and rank recorded customers as the user types
    const filteredCustomers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return allCustomersList.slice(0, 40);

        const startsWithMatches = [];
        const nameContainsMatches = [];
        const metaMatches = [];

        for (const c of allCustomersList) {
            const nameLower = String(c.name || '').toLowerCase();
            const phoneLower = String(c.phone || '').toLowerCase();
            const addrLower = String(c.address || '').toLowerCase();

            if (nameLower.startsWith(q)) {
                startsWithMatches.push(c);
            } else if (nameLower.includes(q)) {
                nameContainsMatches.push(c);
            } else if (phoneLower.includes(q) || addrLower.includes(q)) {
                metaMatches.push(c);
            }
        }

        return [...startsWithMatches, ...nameContainsMatches, ...metaMatches].slice(0, 40);
    }, [allCustomersList, searchQuery]);

    useEffect(() => {
        setHighlightedIndex(0);
    }, [searchQuery, isDropdownOpen]);

    useEffect(() => {
        if (!isDropdownOpen || !listRef.current) return;
        const activeOption = listRef.current.querySelector(`[data-option-index="${highlightedIndex}"]`);
        if (activeOption) {
            activeOption.scrollIntoView({ block: 'nearest' });
        }
    }, [highlightedIndex, isDropdownOpen]);

    const handleSelectCustomer = (cust) => {
        setCustomerId(String(cust.id));
        setSearchQuery(cust.name || '');
        setCustomerError('');
        setIsDropdownOpen(false);
    };

    const handleInputChange = (e) => {
        const val = e.target.value;
        setSearchQuery(val);
        setCustomerError('');
        setIsDropdownOpen(true);

        if (selectedCustomer && val.trim().toLowerCase() !== String(selectedCustomer.name || '').trim().toLowerCase()) {
            setCustomerId('');
        }
    };

    const handleClearCustomer = () => {
        setCustomerId('');
        setSearchQuery('');
        setCustomerError('');
        setIsDropdownOpen(true);
        customerInputRef.current?.focus();
    };

    const handleInputKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!isDropdownOpen) {
                setIsDropdownOpen(true);
                return;
            }
            setHighlightedIndex((prev) =>
                filteredCustomers.length > 0 ? (prev + 1) % filteredCustomers.length : 0
            );
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!isDropdownOpen) {
                setIsDropdownOpen(true);
                return;
            }
            setHighlightedIndex((prev) =>
                filteredCustomers.length > 0
                    ? (prev - 1 + filteredCustomers.length) % filteredCustomers.length
                    : 0
            );
        } else if (e.key === 'Enter') {
            if (isDropdownOpen && filteredCustomers[highlightedIndex]) {
                e.preventDefault();
                e.stopPropagation();
                handleSelectCustomer(filteredCustomers[highlightedIndex]);
            }
        } else if (e.key === 'Escape' && isDropdownOpen) {
            e.preventDefault();
            e.stopPropagation();
            setIsDropdownOpen(false);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        let resolvedCustomerId = customerId;

        // Auto-match if user typed an exact recorded customer name without clicking
        if (!resolvedCustomerId && searchQuery.trim()) {
            const exact = allCustomersList.find(
                (c) => String(c.name || '').trim().toLowerCase() === searchQuery.trim().toLowerCase()
            );
            if (exact) {
                resolvedCustomerId = String(exact.id);
                setCustomerId(resolvedCustomerId);
                setSearchQuery(exact.name || '');
            }
        }

        if (!resolvedCustomerId) {
            setCustomerError('Please select a recorded customer from the recommendations.');
            setIsDropdownOpen(true);
            customerInputRef.current?.focus();
            return;
        }

        const succeeded = await onSubmitDebt({
            customerId: resolvedCustomerId,
            amount,
            dateStr,
            notes
        });
        if (succeeded) {
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent
                style={{ overflow: 'visible' }}
                className="glass-modal p-0 sm:max-w-[460px] w-full rounded-3xl dark:[color-scheme:dark]"
            >
                <DialogHeader className="px-6 py-4 rounded-t-3xl border-b border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-between">
                    <div>
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                            Record New Utang
                        </DialogTitle>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Logs an itemized entry in customer_debts and updates the customer&apos;s balance.
                        </p>
                    </div>
                    <DialogCloseButton onClick={() => onOpenChange(false)} />
                </DialogHeader>

                <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
                    {/* Searchable Customer Combobox */}
                    <div ref={comboboxRef} className="relative">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="utang-customer-combobox"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Customer <span className="text-rose-500">*</span>
                            </Label>

                            {selectedCustomer && (
                                <span
                                    style={{
                                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))'
                                    }}
                                    className="inline-flex items-center gap-1 text-[10.5px] font-extrabold"
                                >
                                    <UserCheck className="w-3 h-3" />
                                    <span>Selected</span>
                                </span>
                            )}
                        </div>

                        <div className="relative mt-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                            <Input
                                ref={customerInputRef}
                                id="utang-customer-combobox"
                                type="text"
                                role="combobox"
                                aria-expanded={isDropdownOpen}
                                aria-autocomplete="list"
                                autoComplete="off"
                                disabled={isDemo || isSaving}
                                value={searchQuery}
                                onFocus={() => setIsDropdownOpen(true)}
                                onChange={handleInputChange}
                                onKeyDown={handleInputKeyDown}
                                placeholder="Type customer name, phone, or address..."
                                style={{
                                    paddingLeft: '2.35rem',
                                    paddingRight: searchQuery ? '3.75rem' : '2.25rem'
                                }}
                                className={`h-10 text-xs font-bold rounded-xl ${
                                    customerError
                                        ? 'border-rose-500 focus:border-rose-500'
                                        : selectedCustomer
                                            ? 'border-emerald-500/50 dark:border-lime-400/40'
                                            : ''
                                }`}
                            />

                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 z-10">
                                {searchQuery && !isDemo && !isSaving && (
                                    <button
                                        type="button"
                                        onClick={handleClearCustomer}
                                        aria-label="Clear selected customer"
                                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    disabled={isDemo || isSaving}
                                    onClick={() => {
                                        setIsDropdownOpen((prev) => !prev);
                                        customerInputRef.current?.focus();
                                    }}
                                    aria-label="Toggle customer suggestions"
                                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                >
                                    <ChevronDown
                                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                            isDropdownOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                            </div>
                        </div>

                        {customerError && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-500">
                                {customerError}
                            </p>
                        )}

                        {/* Floating Recommendation List */}
                        {isDropdownOpen && (
                            <div
                                ref={listRef}
                                role="listbox"
                                className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-50 max-h-56 overflow-y-auto modal-scrollbar rounded-2xl border border-slate-200 dark:border-white/15 bg-white/98 dark:bg-[#0e131f]/98 backdrop-blur-2xl shadow-2xl p-1.5 space-y-0.5"
                            >
                                {filteredCustomers.length === 0 ? (
                                    <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                                        {allCustomersList.length === 0
                                            ? 'No recorded customers yet. Add a customer first.'
                                            : `No recorded customer matches "${searchQuery}".`}
                                    </div>
                                ) : (
                                    filteredCustomers.map((c, idx) => {
                                        const isSelected = String(c.id) === String(customerId);
                                        const isHighlighted = idx === highlightedIndex;
                                        const currentUtang = Number(c.credit_balance || 0);
                                        const metaParts = [
                                            c.phone && c.phone !== 'N/A' ? c.phone : null,
                                            c.address && c.address !== 'N/A' ? c.address : null
                                        ].filter(Boolean);

                                        return (
                                            <button
                                                key={c.id}
                                                type="button"
                                                role="option"
                                                aria-selected={isSelected}
                                                data-option-index={idx}
                                                onMouseEnter={() => setHighlightedIndex(idx)}
                                                onMouseDown={(e) => {
                                                    // Prevent input blur before selection registers
                                                    e.preventDefault();
                                                    handleSelectCustomer(c);
                                                }}
                                                className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                    isHighlighted
                                                        ? 'bg-slate-100 dark:bg-white/[0.09]'
                                                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div
                                                        style={{
                                                            backgroundColor:
                                                                'rgba(var(--store-accent-rgb, 106, 191, 69), 0.16)',
                                                            borderColor:
                                                                'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
                                                            color:
                                                                'var(--store-accent-text, var(--store-accent, #6abf45))'
                                                        }}
                                                        className="w-7 h-7 rounded-full border font-black text-[11px] flex items-center justify-center shrink-0"
                                                    >
                                                        {c.name?.charAt(0)?.toUpperCase() || 'C'}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                            {c.name}
                                                        </div>
                                                        {metaParts.length > 0 && (
                                                            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                                                {metaParts.join(' • ')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {currentUtang > 0 ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                                                            {currency(currentUtang, { symbol: '₱' }).format()}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] font-mono text-slate-400">
                                                            ₱0.00
                                                        </span>
                                                    )}

                                                    {isSelected && (
                                                        <Check
                                                            className="w-3.5 h-3.5 shrink-0"
                                                            style={{ color: 'var(--store-accent, #6abf45)' }}
                                                        />
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Amount (₱) <span className="text-rose-500">*</span>
                            </Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                                className="h-10 mt-1 text-xs font-mono font-bold rounded-xl"
                                required
                            />
                        </div>
                        <div>
                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Incurred Date
                            </Label>
                            <Input
                                type="date"
                                value={dateStr}
                                onChange={(e) => setDateStr(e.target.value)}
                                className="h-10 mt-1 text-xs font-bold rounded-xl"
                            />
                        </div>
                    </div>

                    <div>
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Notes (Optional)
                        </Label>
                        <Input
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="e.g. 5x 5-gal refills, promise to pay Friday"
                            className="h-10 mt-1 text-xs rounded-xl"
                        />
                    </div>

                    <DialogFooter className="pt-2 px-0 pb-0 border-t-0 bg-transparent flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSaving}
                            className="h-10 px-4 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSaving || isDemo}
                            className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
                        >
                            {isSaving ? 'Saving...' : 'Save Utang'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}