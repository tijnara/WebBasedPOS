// src/components/pos/PaymentModal.jsx
import React, { useMemo, useEffect, useRef, useState } from 'react';
import {
    Button, Dialog, DialogContent, DialogCloseButton, Label, Select
} from '../ui';
import { UserIcon } from '../Icons';
import currency from 'currency.js';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { CUSTOMER_SEARCH_LIMIT } from '../../config/constants';
import PaymentModalTour from './PaymentModalTour';

const DENOMINATIONS = [50, 100, 200, 500, 1000];

const PaymentModal = ({
                          isOpen,
                          setIsOpen,
                          searchTerm,
                          setSearchTerm,
                          selectedCustomer,
                          handleSelectCustomerInPayment,
                          isSearchingCustomers: propIsSearchingCustomers,
                          customerSearchResults: propCustomerSearchResults,
                          handleAddCustomer,
                          createCustomerMutation = { isPending: false },
                          lastCustomer: propLastCustomer,
                          paymentMethod,
                          setPaymentMethod,
                          amountReceived,
                          setAmountReceived,
                          subtotal,
                          saleDate,
                          setSaleDate,
                          saleTime,
                          setSaleTime,
                          handleFinalizeSale,
                          createSaleMutation = { isPending: false },
                          customerPaymentInputRef,
                          isDemo
                      }) => {
    const inputRef = useRef(null);
    const [isTourActive, setIsTourActive] = useState(false);
    const [localResults, setLocalResults] = useState([]);
    const [localSearching, setLocalSearching] = useState(false);

    const user = useStore((s) => s.user);
    const targetStoreId = Number(user?.store_id) || 1;

    const tenantBannerStyle = {
        background:
            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
        boxShadow:
            '0 10px 26px -6px rgba(var(--store-accent-rgb, 106, 191, 69), 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
    };

    const tenantPillStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    const lastCustomer = useMemo(() => {
        if (propLastCustomer) return propLastCustomer;
        if (typeof window === 'undefined') return null;
        try {
            const raw =
                localStorage.getItem(`lastCustomer_${targetStoreId}`) ||
                localStorage.getItem('lastCustomer');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }, [propLastCustomer, targetStoreId]);

    // Fallback store-scoped customer search when parent doesn't supply pre-fetched results
    useEffect(() => {
        if (Array.isArray(propCustomerSearchResults)) return;
        const trimmed = String(searchTerm || '').trim();
        if (!trimmed) {
            setLocalResults([]);
            setLocalSearching(false);
            return;
        }

        let cancelled = false;
        setLocalSearching(true);
        const timer = setTimeout(async () => {
            try {
                const sanitized = trimmed.replace(/["',()]/g, '');
                const { data, error } = await supabase
                    .from('customers')
                    .select('id, name, phone, address, credit_balance')
                    .eq('store_id', targetStoreId)
                    .or(`name.ilike."*${sanitized}*",phone.ilike."*${sanitized}*"`)
                    .order('name', { ascending: true })
                    .limit(CUSTOMER_SEARCH_LIMIT || 20);

                if (cancelled) return;
                setLocalResults(error ? [] : data || []);
            } catch {
                if (!cancelled) setLocalResults([]);
            } finally {
                if (!cancelled) setLocalSearching(false);
            }
        }, 180);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [searchTerm, propCustomerSearchResults, targetStoreId]);

    const isSearchingCustomers =
        typeof propIsSearchingCustomers === 'boolean' ? propIsSearchingCustomers : localSearching;

    const changeDue = useMemo(() => {
        const received = parseFloat(amountReceived) || 0;
        const total = parseFloat(subtotal) || 0;
        return Math.max(0, received - total);
    }, [amountReceived, subtotal]);

    const isSufficientCash = useMemo(() => {
        const received = parseFloat(amountReceived) || 0;
        const total = parseFloat(subtotal) || 0;
        return received >= total;
    }, [amountReceived, subtotal]);

    const shortageAmount = useMemo(() => {
        const received = parseFloat(amountReceived) || 0;
        const total = parseFloat(subtotal) || 0;
        return Math.max(0, total - received);
    }, [amountReceived, subtotal]);

    const results = Array.isArray(propCustomerSearchResults)
        ? propCustomerSearchResults
        : localResults;
    const showResults = Boolean(searchTerm && searchTerm.trim().length > 0);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Enter' && isOpen && !isTourActive) {
                const isValid =
                    !createSaleMutation.isPending &&
                    !(paymentMethod === 'Cash' && parseFloat(amountReceived || 0) < parseFloat(subtotal)) &&
                    !(paymentMethod === 'Cash' && !amountReceived) &&
                    !(paymentMethod === 'Charge' && !selectedCustomer);

                if (isValid) {
                    e.preventDefault();
                    handleFinalizeSale();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        isOpen,
        isTourActive,
        createSaleMutation.isPending,
        paymentMethod,
        amountReceived,
        subtotal,
        selectedCustomer,
        handleFinalizeSale,
    ]);

    useEffect(() => {
        if (!isOpen || isTourActive) return;
        const timer = setTimeout(() => {
            const targetInput = customerPaymentInputRef?.current || inputRef.current;
            if (targetInput) {
                targetInput.focus();
                if (typeof targetInput.select === 'function') {
                    targetInput.select();
                }
            }
        }, 100);
        return () => clearTimeout(timer);
    }, [isOpen, isTourActive, customerPaymentInputRef]);

    return (
        <>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent
                    className="pos-payment-dialog glass-modal p-0 rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col dark:[color-scheme:dark] transition-colors"
                    style={{
                        zIndex: 100,
                        width: '95vw',
                        maxWidth: '720px',
                        height: '85vh',
                        maxHeight: '620px',
                    }}
                    closeOnBackdropClick={false}
                >
                    {/* 1. Frosted Glass Header */}
                    <div className="px-4 sm:px-5 py-3 border-b border-white/75 dark:border-white/10 flex justify-between items-center bg-white/45 dark:bg-slate-900/50 backdrop-blur-xl shrink-0 transition-colors">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                Complete Sale
                            </h2>
                            <span
                                style={tenantPillStyle}
                                className="text-xs font-black font-mono px-2.5 py-0.5 rounded-full border"
                            >
                                {currency(subtotal, { symbol: '₱' }).format()}
                            </span>
                        </div>
                        <DialogCloseButton onClick={() => setIsOpen(false)} />
                    </div>

                    {/* 2. Scrollable Frosted Body */}
                    <div className="p-4 sm:p-5 bg-transparent overflow-y-auto modal-scrollbar flex-1 min-h-0 space-y-4">
                        {/* Crystal Total Due Banner */}
                        <div
                            id="tour-pay-total-banner"
                            style={tenantBannerStyle}
                            className="p-3.5 sm:p-4 rounded-2xl border border-white/45 text-white flex items-center justify-between shrink-0"
                        >
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-white/90 block">
                                    Total Amount Due
                                </span>
                                <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight leading-tight">
                                    {currency(subtotal, { symbol: '₱' }).format()}
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-white/90 block">
                                    Method
                                </span>
                                <span className="text-xs sm:text-sm font-extrabold bg-white/20 border border-white/35 px-2.5 py-1 rounded-xl inline-block backdrop-blur-xs">
                                    {paymentMethod}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                            {/* Column 1: Customer Account & Timestamps */}
                            <div id="tour-pay-customer-section" className="space-y-3">
                                <div className="relative">
                                    <Label
                                        htmlFor="customer-search-payment"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block"
                                    >
                                        Customer Account
                                    </Label>
                                    <div className="relative flex items-center">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10">
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="h-4 w-4"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                                />
                                            </svg>
                                        </div>
                                        <input
                                            id="customer-search-payment"
                                            type="text"
                                            placeholder="Search customer name or phone..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            style={{ paddingLeft: '2.5rem', paddingRight: '2rem' }}
                                            className="w-full h-10 text-xs py-2 bg-white/60 dark:bg-slate-950/55 backdrop-blur-md border border-white/85 dark:border-white/12 focus:bg-white/90 dark:focus:bg-slate-950/85 focus:ring-2 rounded-xl outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium shadow-2xs"
                                            ref={customerPaymentInputRef}
                                            autoComplete="off"
                                            disabled={isDemo}
                                        />
                                        {searchTerm && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchTerm('')}
                                                aria-label="Clear customer search"
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-bold z-10 cursor-pointer"
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>

                                    {showResults && (
                                        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white/92 dark:bg-slate-900/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/85 dark:border-white/14 z-50 max-h-48 overflow-y-auto menu-scrollbar divide-y divide-slate-200/60 dark:divide-white/[0.08]">
                                            <button
                                                type="button"
                                                className="w-full text-left py-2 px-3 text-xs font-semibold hover:bg-white/70 dark:hover:bg-white/[0.06] flex items-center gap-2 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                                                onClick={() => {
                                                    handleSelectCustomerInPayment(null);
                                                    setSearchTerm('');
                                                }}
                                                disabled={isDemo}
                                            >
                                                <span className="bg-white/70 dark:bg-white/10 p-1 rounded-lg text-slate-500 dark:text-slate-300 border border-white/80 dark:border-white/10">
                                                    <UserIcon className="w-3.5 h-3.5" />
                                                </span>
                                                Use Walk-in Customer
                                            </button>

                                            {isSearchingCustomers ? (
                                                <div className="p-3 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                                                    <span
                                                        style={{ borderTopColor: 'var(--store-accent, #6abf45)' }}
                                                        className="w-3.5 h-3.5 border-2 border-slate-300 dark:border-slate-600 rounded-full animate-spin"
                                                    />
                                                    Searching...
                                                </div>
                                            ) : results.length > 0 ? (
                                                results.map((customer) => (
                                                    <button
                                                        key={customer.id}
                                                        type="button"
                                                        className="w-full text-left py-2 px-3 hover:bg-black/5 dark:hover:bg-white/[0.05] transition-colors flex justify-between items-center group cursor-pointer"
                                                        onClick={() => {
                                                            handleSelectCustomerInPayment(customer);
                                                            setSearchTerm('');
                                                        }}
                                                        disabled={isDemo}
                                                    >
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">
                                                                {customer.name}
                                                            </span>
                                                            {customer.phone && (
                                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                                                    {customer.phone}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span
                                                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                            className="text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            Select
                                                        </span>
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="p-3 text-center">
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 mb-1.5">
                                                        No customer found.
                                                    </p>
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        className="w-full h-7 text-[11px] font-bold"
                                                        onClick={() => handleAddCustomer?.(searchTerm)}
                                                        disabled={createCustomerMutation.isPending || isDemo}
                                                    >
                                                        {createCustomerMutation.isPending
                                                            ? 'Adding...'
                                                            : `+ Add "${searchTerm}"`}
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Assigned Customer Glass Card */}
                                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/[0.04] backdrop-blur-md border border-white/80 dark:border-white/10 flex items-center justify-between shadow-2xs">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div
                                            style={tenantPillStyle}
                                            className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                                        >
                                            <UserIcon className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <span
                                                style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                className="text-[9px] font-bold uppercase tracking-wider block"
                                            >
                                                Assigned Customer
                                            </span>
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate block">
                                                {selectedCustomer
                                                    ? selectedCustomer.name
                                                    : lastCustomer?.name
                                                        ? `Walk-in (Last: ${lastCustomer.name})`
                                                        : 'Walk-in Customer'}
                                            </span>
                                            {selectedCustomer?.phone && (
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 block truncate font-mono">
                                                    {selectedCustomer.phone}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {selectedCustomer && (
                                        <button
                                            type="button"
                                            onClick={() => handleSelectCustomerInPayment(null)}
                                            className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>

                                {/* Date / Time Row */}
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 block">
                                            Date
                                        </Label>
                                        <input
                                            type="date"
                                            value={saleDate}
                                            onChange={(e) => setSaleDate(e.target.value)}
                                            className="w-full h-9 px-2.5 text-xs bg-white/60 dark:bg-slate-950/55 backdrop-blur-md border border-white/85 dark:border-white/12 rounded-xl outline-none text-slate-700 dark:text-slate-200 font-semibold cursor-pointer dark:[color-scheme:dark]"
                                            disabled={isDemo}
                                        />
                                    </div>
                                    <div>
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 block">
                                            Time
                                        </Label>
                                        <input
                                            type="time"
                                            value={saleTime}
                                            onChange={(e) => setSaleTime(e.target.value)}
                                            className="w-full h-9 px-2.5 text-xs bg-white/60 dark:bg-slate-950/55 backdrop-blur-md border border-white/85 dark:border-white/12 rounded-xl outline-none text-slate-700 dark:text-slate-200 font-semibold cursor-pointer dark:[color-scheme:dark]"
                                            disabled={isDemo}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Column 2: Payment Method, Cash Input, Denominations, & Change Due */}
                            <div id="tour-pay-method-section" className="space-y-3">
                                <div>
                                    <Label
                                        htmlFor="paymentMethod"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block"
                                    >
                                        Payment Method
                                    </Label>
                                    <Select
                                        id="paymentMethod"
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="w-full h-10 py-1 text-xs font-bold rounded-xl cursor-pointer"
                                        disabled={isDemo}
                                    >
                                        <option value="Cash" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Cash</option>
                                        <option value="Card" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Card</option>
                                        <option value="GCash" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">GCash</option>
                                        <option value="Charge" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Charge to Account (Utang)</option>
                                        <option value="Other" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Other</option>
                                    </Select>
                                </div>

                                {paymentMethod === 'Cash' ? (
                                    <div className="space-y-2.5">
                                        <div>
                                            <Label
                                                htmlFor="amountReceived"
                                                className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block"
                                            >
                                                Cash Received
                                            </Label>
                                            <div className="relative flex items-center">
                                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 font-bold text-base pointer-events-none select-none z-10">
                                                    ₱
                                                </span>
                                                <input
                                                    id="amountReceived"
                                                    type="number"
                                                    step="0.01"
                                                    inputMode="decimal"
                                                    value={amountReceived}
                                                    onChange={(e) => setAmountReceived(e.target.value)}
                                                    style={{ paddingLeft: '2.4rem' }}
                                                    className="w-full h-11 pr-3 text-lg font-black font-mono text-slate-900 dark:text-slate-100 bg-white/65 dark:bg-slate-950/55 backdrop-blur-md border border-white/85 dark:border-white/12 focus:bg-white/90 dark:focus:bg-slate-950/85 rounded-xl outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-colors shadow-2xs"
                                                    placeholder="0.00"
                                                    ref={inputRef}
                                                    disabled={isDemo}
                                                />
                                            </div>
                                        </div>

                                        {/* Frosted Denomination Chips */}
                                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setAmountReceived(Number(subtotal || 0).toFixed(2))}
                                                className="text-xs h-8.5 font-bold rounded-xl active:scale-95 transition-all cursor-pointer"
                                                disabled={isDemo}
                                            >
                                                Exact
                                            </Button>
                                            {DENOMINATIONS.map((amt) => (
                                                <Button
                                                    key={amt}
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setAmountReceived(amt.toString())}
                                                    className="text-xs h-8.5 font-bold rounded-xl font-mono active:scale-95 transition-all cursor-pointer"
                                                    disabled={isDemo}
                                                >
                                                    ₱{amt}
                                                </Button>
                                            ))}
                                        </div>

                                        {/* Frosted Change Due / Shortage Banner */}
                                        <div
                                            style={isSufficientCash ? tenantPillStyle : undefined}
                                            className={`flex justify-between items-center py-2.5 px-3.5 sm:px-4 rounded-2xl border backdrop-blur-md transition-all ${
                                                isSufficientCash
                                                    ? ''
                                                    : 'bg-rose-500/12 dark:bg-rose-950/40 border-rose-500/30 text-rose-800 dark:text-rose-300'
                                            }`}
                                        >
                                            <div className="flex flex-col">
                                                <span className="text-[10px] uppercase font-bold tracking-wider">
                                                    {isSufficientCash ? 'Change Due' : 'Shortage / Balance'}
                                                </span>
                                                <span className="text-[11px] opacity-80 font-semibold">
                                                    {isSufficientCash ? 'Return to customer' : 'Insufficient cash received'}
                                                </span>
                                            </div>
                                            <span
                                                style={isSufficientCash ? { color: 'var(--store-accent-text, var(--store-accent, #6abf45))' } : undefined}
                                                className={`text-xl sm:text-2xl font-black font-mono ${
                                                    isSufficientCash
                                                        ? ''
                                                        : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                            >
                                                {isSufficientCash
                                                    ? currency(changeDue, { symbol: '₱' }).format()
                                                    : `-₱${shortageAmount.toFixed(2)}`}
                                            </span>
                                        </div>
                                    </div>
                                ) : paymentMethod === 'Charge' ? (
                                    <div className="space-y-2">
                                        <div className="p-3 bg-amber-500/12 border border-amber-500/30 backdrop-blur-md rounded-2xl text-amber-900 dark:text-amber-200 text-xs">
                                            <span className="font-bold block">Charge to Account (Utang)</span>
                                            <span>Amount will be added to the customer&apos;s balance.</span>
                                        </div>
                                        {selectedCustomer ? (
                                            <div className="p-3 bg-white/55 dark:bg-white/[0.04] backdrop-blur-md border border-white/80 dark:border-white/10 rounded-2xl text-xs space-y-1">
                                                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                                                    <span>Current Balance:</span>
                                                    <span className="font-bold font-mono">
                                                        {currency(selectedCustomer.credit_balance || 0, { symbol: '₱' }).format()}
                                                    </span>
                                                </div>
                                                <div
                                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                    className="flex justify-between font-bold"
                                                >
                                                    <span>+ New Charge:</span>
                                                    <span className="font-mono">
                                                        {currency(subtotal, { symbol: '₱' }).format()}
                                                    </span>
                                                </div>
                                                <div className="border-t border-slate-200/70 dark:border-white/10 pt-1 flex justify-between font-black text-slate-800 dark:text-slate-100">
                                                    <span>New Balance:</span>
                                                    <span className="font-mono">
                                                        {currency((selectedCustomer.credit_balance || 0) + subtotal, { symbol: '₱' }).format()}
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="p-2.5 bg-rose-500/12 border border-rose-500/30 rounded-2xl text-rose-700 dark:text-rose-300 text-xs font-semibold text-center">
                                                ⚠ Select a registered customer to charge.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="p-4 bg-white/55 dark:bg-white/[0.04] backdrop-blur-md border border-white/80 dark:border-white/10 rounded-2xl text-center text-xs text-slate-500 dark:text-slate-400">
                                        Payment processed via {paymentMethod}.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 3. Frosted Glass Footer */}
                    <div className="px-4 sm:px-5 py-3 bg-white/45 dark:bg-slate-900/50 backdrop-blur-xl border-t border-white/75 dark:border-white/10 flex items-center justify-between gap-2.5 shrink-0 transition-colors">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsOpen(false)}
                            className="px-3.5 sm:px-4 h-10 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            id="tour-pay-confirm-btn"
                            type="button"
                            onClick={handleFinalizeSale}
                            disabled={
                                createSaleMutation.isPending ||
                                (paymentMethod === 'Cash' && parseFloat(amountReceived || 0) < parseFloat(subtotal)) ||
                                (paymentMethod === 'Cash' && !amountReceived) ||
                                (paymentMethod === 'Charge' && !selectedCustomer) ||
                                isDemo
                            }
                            variant="primary"
                            className="flex-1 sm:flex-initial px-5 sm:px-6 h-10 text-xs font-black rounded-xl active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {createSaleMutation.isPending ? 'Processing...' : 'Confirm Sale (Enter)'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <PaymentModalTour
                isModalOpen={isOpen}
                onTourActiveChange={setIsTourActive}
            />
        </>
    );
};

export default PaymentModal;