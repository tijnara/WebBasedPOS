// src/components/pos/POSCart.jsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '../ui';
import currency from 'currency.js';
import {
    Trash2,
    ShoppingBag,
    User,
    UserCheck,
    UserPlus,
    Banknote,
    Wallet,
    Search,
    X,
    Check,
    Phone,
    MapPin,
    Loader2
} from 'lucide-react';

const PAYMENT_METHODS = [
    {
        id: 'Cash',
        label: 'Cash',
        badge: null,
        useTenantAccent: true,
    },
    {
        id: 'GCash',
        label: 'GCash',
        badge: 'G',
        activeStyle: {
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.92) 0%, rgba(37, 99, 235, 0.86) 100%)',
            boxShadow: '0 6px 16px -3px rgba(14, 165, 233, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        },
    },
    {
        id: 'Maya',
        label: 'Maya',
        badge: 'M',
        activeStyle: {
            background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.92) 0%, rgba(16, 185, 129, 0.86) 100%)',
            boxShadow: '0 6px 16px -3px rgba(20, 184, 166, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        },
    },
];

const QUICK_TENDERS = [
    { label: 'Exact', value: 'exact' },
    { label: '₱50', value: 50 },
    { label: '₱100', value: 100 },
    { label: '₱500', value: 500 },
    { label: '₱1,000', value: 1000 }
];

const POSCart = ({
                     currentSale = {},
                     clearSale,
                     subtotal = 0,
                     handleIncreaseQuantity,
                     handleDecreaseQuantity,
                     handleRemoveItem,
                     openPaymentModal,
                     createSaleMutation,
                     lastCustomer,
                     onEditItem,
                     handleSetQuantity,
                     stockWarningKey,
                     selectedCustomer,
                     onSelectCustomer,
                     desktopCustomerInputRef,
                     customerSearchTerm = '',
                     setCustomerSearchTerm,
                     debouncedCustomerSearchTerm = '',
                     customerSearchResults = [],
                     isSearchingCustomers = false,
                     handleAddCustomer,
                     createCustomerMutation,
                     isDemo = false,
                     paymentMethod: controlledPaymentMethod,
                     setPaymentMethod: controlledSetPaymentMethod,
                     amountReceived: controlledAmountReceived,
                     setAmountReceived: controlledSetAmountReceived
                 }) => {
    const [localPaymentMethod, setLocalPaymentMethod] = useState('Cash');
    const [localAmountReceived, setLocalAmountReceived] = useState('');

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isEditingSelected, setIsEditingSelected] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);

    const internalInputRef = useRef(null);
    const inputRef = desktopCustomerInputRef || internalInputRef;
    const searchContainerRef = useRef(null);

    const paymentMethod = controlledPaymentMethod ?? localPaymentMethod;
    const setPaymentMethod = controlledSetPaymentMethod ?? setLocalPaymentMethod;
    const amountReceived = controlledAmountReceived ?? localAmountReceived;
    const setAmountReceived = controlledSetAmountReceived ?? setLocalAmountReceived;

    const tenantPrimaryStyle = {
        background:
            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
        boxShadow:
            '0 8px 20px -4px rgba(var(--store-accent-rgb, 106, 191, 69), 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
    };

    const tenantSoftPillStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.36)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
                setIsDropdownOpen(false);
                setIsEditingSelected(false);
                setHighlightedIndex(-1);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        setHighlightedIndex(customerSearchResults.length > 0 ? 0 : -1);
    }, [customerSearchResults]);

    useEffect(() => {
        if (selectedCustomer) {
            setIsEditingSelected(false);
            setIsDropdownOpen(false);
        }
    }, [selectedCustomer]);

    const items = Object.entries(currentSale || {});
    const isEmpty = items.length === 0;

    const orderNumber = useMemo(() => {
        const seed = items.reduce((acc, [, it]) => acc + (it.quantity || 1) * 17, 428);
        return `#ORD-${String(seed).padStart(4, '0')}`;
    }, [items]);

    const discountAmount = useMemo(() => {
        return items.reduce((sum, [, item]) => {
            if (!item.discountType || item.discountType === 'none' || !item.discountValue) {
                return sum;
            }
            const qty = Number(item.quantity) || 1;
            const origPrice = Number(item.originalPrice ?? item.price) || 0;
            if (item.discountType === 'percent') {
                return sum + origPrice * qty * (Number(item.discountValue) / 100);
            }
            return sum + Number(item.discountValue) * qty;
        }, 0);
    }, [items]);

    const numericTendered = parseFloat(amountReceived);
    const changeDue =
        paymentMethod === 'Cash' && !isNaN(numericTendered) && numericTendered > subtotal
            ? numericTendered - subtotal
            : 0;

    const handleQuickTender = (val) => {
        if (isEmpty) return;
        setPaymentMethod('Cash');
        const target = val === 'exact' ? subtotal : Number(val);
        setAmountReceived(target.toFixed(2));
    };

    const handleChooseCustomer = (customer) => {
        onSelectCustomer?.(customer);
        setCustomerSearchTerm?.('');
        setIsDropdownOpen(false);
        setIsEditingSelected(false);
        setHighlightedIndex(-1);
    };

    const handleSwitchToSearch = () => {
        setIsEditingSelected(true);
        setCustomerSearchTerm?.('');
        setIsDropdownOpen(true);
        setTimeout(() => {
            inputRef.current?.focus();
        }, 10);
    };

    const lastTxTotal = Number(lastCustomer?.lastAmount ?? lastCustomer?.total ?? 0);
    const selectedBalance = Number(selectedCustomer?.credit_balance || 0);
    const trimmedSearch = (customerSearchTerm || '').trim();

    const hasExactNameMatch = useMemo(() => {
        const q = (debouncedCustomerSearchTerm || '').trim().toLowerCase();
        if (!q) return true;
        return customerSearchResults.some(
            (c) => String(c.name || '').trim().toLowerCase() === q
        );
    }, [debouncedCustomerSearchTerm, customerSearchResults]);

    const handleSearchKeyDown = async (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (customerSearchResults.length > 0) {
                setIsDropdownOpen(true);
                setHighlightedIndex((prev) =>
                    prev < customerSearchResults.length - 1 ? prev + 1 : 0
                );
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (customerSearchResults.length > 0) {
                setIsDropdownOpen(true);
                setHighlightedIndex((prev) =>
                    prev > 0 ? prev - 1 : customerSearchResults.length - 1
                );
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (highlightedIndex >= 0 && customerSearchResults[highlightedIndex]) {
                handleChooseCustomer(customerSearchResults[highlightedIndex]);
            } else if (debouncedCustomerSearchTerm && !hasExactNameMatch && handleAddCustomer && !isDemo) {
                await handleAddCustomer(debouncedCustomerSearchTerm);
                setIsDropdownOpen(false);
                setIsEditingSelected(false);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            setCustomerSearchTerm?.('');
            setIsDropdownOpen(false);
            setIsEditingSelected(false);
            setHighlightedIndex(-1);
            inputRef.current?.blur();
        }
    };

    const showSearchInput = !selectedCustomer || isEditingSelected;
    const showRecommendations =
        isDropdownOpen && (trimmedSearch.length > 0 || (lastCustomer && lastCustomer.id));

    return (
        <Card className="glass-panel flex flex-col rounded-2xl overflow-hidden h-full max-h-full transition-colors select-none">
            {/* TOP HEADER: Current Order + Direct Customer Search Field */}
            <CardHeader className="bg-white/40 dark:bg-slate-900/45 backdrop-blur-xl border-b border-white/75 dark:border-white/10 p-3.5 sm:p-4 flex-shrink-0 space-y-2.5 z-30">
                <div className="flex justify-between items-center gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white tracking-tight leading-tight">
                                Current Order
                            </h3>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-white/65 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 border border-white/85 dark:border-white/12 shadow-2xs">
                                {orderNumber}
                            </span>
                        </div>
                    </div>

                    {!isEmpty && (
                        <button
                            type="button"
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/15 rounded-xl border border-transparent hover:border-rose-500/25 transition-all disabled:opacity-50 cursor-pointer shrink-0"
                            onClick={clearSale}
                            disabled={isDemo}
                            title="Clear Order (Shift + Delete)"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Customer Search Field / Active Registered Customer Bar */}
                <div ref={searchContainerRef} className="relative">
                    {showSearchInput ? (
                        <div className="relative flex items-center">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Walk-in Customer (type to search)..."
                                value={customerSearchTerm}
                                onFocus={() => setIsDropdownOpen(true)}
                                onChange={(e) => {
                                    setCustomerSearchTerm?.(e.target.value);
                                    setIsDropdownOpen(true);
                                }}
                                onKeyDown={handleSearchKeyDown}
                                style={{
                                    paddingLeft: '2.15rem',
                                    paddingRight: '2.25rem'
                                }}
                                className="w-full h-9 sm:h-10 rounded-xl bg-white/65 dark:bg-slate-950/55 backdrop-blur-md border border-white/85 dark:border-white/12 focus:bg-white/92 dark:focus:bg-slate-950/85 focus:ring-2 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none transition-all shadow-2xs"
                            />

                            {trimmedSearch || isEditingSelected ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCustomerSearchTerm?.('');
                                        setIsDropdownOpen(false);
                                        setIsEditingSelected(false);
                                    }}
                                    aria-label="Clear search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer z-10"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            ) : (
                                <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-white/75 dark:bg-slate-800/80 border border-white/90 dark:border-white/12 rounded pointer-events-none">
                                    F2
                                </kbd>
                            )}
                        </div>
                    ) : (
                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.36)',
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 backdrop-blur-md border rounded-xl transition-all"
                        >
                            <button
                                type="button"
                                onClick={handleSwitchToSearch}
                                title="Click to search another customer"
                                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                            >
                                <UserCheck
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                />
                                <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                    {selectedCustomer.name}
                                </span>
                                {selectedBalance > 0 && (
                                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                                        ₱{selectedBalance.toFixed(0)}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => handleChooseCustomer(null)}
                                title="Reset to Walk-in Customer"
                                aria-label="Reset to Walk-in Customer"
                                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/60 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Floating Registered Customer Glass Dropdown */}
                    {showRecommendations && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl bg-white/90 dark:bg-slate-900/92 backdrop-blur-2xl border border-white/85 dark:border-white/14 shadow-2xl z-50 overflow-hidden">
                            <div className="max-h-60 overflow-y-auto menu-scrollbar p-1.5 space-y-1">
                                {!trimmedSearch && lastCustomer && lastCustomer.id && (
                                    <>
                                        <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                            Recent Customer
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleChooseCustomer(lastCustomer)}
                                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs bg-white/65 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 hover:bg-white/90 font-bold transition-colors cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                <span className="truncate">{lastCustomer.name}</span>
                                            </div>
                                            <span
                                                style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                className="text-[10px] font-bold shrink-0"
                                            >
                                                Select
                                            </span>
                                        </button>
                                    </>
                                )}

                                {trimmedSearch.length > 0 && (
                                    <>
                                        <div className="px-2 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                            <span>Registered Customers</span>
                                            {isSearchingCustomers && (
                                                <Loader2
                                                    className="w-3 h-3 animate-spin"
                                                    style={{ color: 'var(--store-accent, #6abf45)' }}
                                                />
                                            )}
                                        </div>

                                        {isSearchingCustomers && customerSearchResults.length === 0 ? (
                                            <div className="py-4 text-center text-[11px] font-medium text-slate-400">
                                                Searching registered names...
                                            </div>
                                        ) : (
                                            <>
                                                {customerSearchResults.map((customer, idx) => {
                                                    const isSelected = selectedCustomer?.id === customer.id;
                                                    const isHighlighted = highlightedIndex === idx;
                                                    const bal = Number(customer.credit_balance || 0);

                                                    return (
                                                        <button
                                                            key={customer.id}
                                                            type="button"
                                                            onMouseEnter={() => setHighlightedIndex(idx)}
                                                            onClick={() => handleChooseCustomer(customer)}
                                                            style={
                                                                isHighlighted || isSelected
                                                                    ? tenantSoftPillStyle
                                                                    : undefined
                                                            }
                                                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                                                                isHighlighted || isSelected
                                                                    ? 'font-extrabold border'
                                                                    : 'text-slate-800 dark:text-slate-100 hover:bg-white/65 dark:hover:bg-white/[0.06] font-semibold'
                                                            }`}
                                                        >
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                    <span className="truncate">{customer.name}</span>
                                                                    {bal > 0 && (
                                                                        <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 shrink-0">
                                                                            ₱{bal.toFixed(0)}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {(customer.phone || customer.address) && (
                                                                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 truncate">
                                                                        {customer.phone && (
                                                                            <span className="inline-flex items-center gap-0.5 shrink-0">
                                                                                <Phone className="w-2.5 h-2.5" />
                                                                                {customer.phone}
                                                                            </span>
                                                                        )}
                                                                        {customer.address && (
                                                                            <span className="inline-flex items-center gap-0.5 truncate">
                                                                                <MapPin className="w-2.5 h-2.5 shrink-0" />
                                                                                <span className="truncate">{customer.address}</span>
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {isSelected && (
                                                                <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                                                            )}
                                                        </button>
                                                    );
                                                })}

                                                {!isSearchingCustomers && customerSearchResults.length === 0 && (
                                                    <div className="py-2.5 px-2 text-center text-[11px] text-slate-400">
                                                        No registered customer named &ldquo;{trimmedSearch}&rdquo;
                                                    </div>
                                                )}

                                                {!isSearchingCustomers &&
                                                    debouncedCustomerSearchTerm &&
                                                    !hasExactNameMatch &&
                                                    handleAddCustomer && (
                                                        <div className="pt-1 border-t border-slate-200/60 dark:border-white/10">
                                                            <button
                                                                type="button"
                                                                onClick={async () => {
                                                                    await handleAddCustomer(debouncedCustomerSearchTerm);
                                                                    setIsDropdownOpen(false);
                                                                    setIsEditingSelected(false);
                                                                }}
                                                                disabled={createCustomerMutation?.isPending || isDemo}
                                                                style={tenantPrimaryStyle}
                                                                className="w-full h-8 px-2.5 rounded-xl hover:brightness-95 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50 transition-all"
                                                            >
                                                                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                                                                <span className="truncate">
                                                                    {createCustomerMutation?.isPending
                                                                        ? 'Adding...'
                                                                        : `+ Register "${debouncedCustomerSearchTerm}"`}
                                                                </span>
                                                            </button>
                                                        </div>
                                                    )}
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </CardHeader>

            {/* MIDDLE: Transparent Frosted Order Items Area */}
            <CardContent className="p-0 flex-1 relative flex flex-col min-h-0 bg-transparent overflow-hidden">
                {isEmpty ? (
                    <div className="flex flex-col items-center justify-center text-center p-5 h-full gap-2.5">
                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.12)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.28)',
                                color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                            }}
                            className="w-12 h-12 rounded-2xl backdrop-blur-md border flex items-center justify-center shadow-xs"
                        >
                            <ShoppingBag className="w-5 h-5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                        </div>
                        <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                            Cart is empty
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[190px] leading-relaxed">
                            Scan a barcode or tap 3D products to ring up items
                        </p>
                    </div>
                ) : (
                    <div className="overflow-y-auto menu-scrollbar w-full flex-1 scroll-smooth px-3 sm:px-3.5 py-2 space-y-1.5">
                        {items.map(([key, item]) => {
                            const isCustom =
                                item.is_custom ||
                                String(item.id || item.productId).startsWith('custom_');

                            return (
                                <div
                                    key={key}
                                    className={`p-2.5 flex items-center justify-between gap-2 group rounded-xl border transition-all cursor-pointer ${
                                        stockWarningKey === key
                                            ? 'ring-2 ring-rose-500 bg-rose-500/15 border-rose-500/40'
                                            : 'bg-white/50 dark:bg-white/[0.04] hover:bg-white/75 dark:hover:bg-white/[0.08] border-white/75 dark:border-white/[0.08]'
                                    }`}
                                    onClick={() => onEditItem && onEditItem(key)}
                                >
                                    <div className="flex-1 min-w-0 pr-1">
                                        <div className="font-bold text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 leading-snug flex items-center gap-1.5">
                                            <span className="truncate">{item.name}</span>
                                            {isCustom && (
                                                <span
                                                    style={tenantSoftPillStyle}
                                                    className="text-[8.5px] font-bold px-1.5 py-0.2 rounded border shrink-0"
                                                >
                                                    Custom
                                                </span>
                                            )}
                                        </div>
                                        {(item.quantity > 1 ||
                                            (item.discountType && item.discountType !== 'none')) && (
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5 flex items-center gap-1.5">
                                                <span>
                                                    {currency(item.price, { symbol: '₱' }).format()} ea
                                                </span>
                                                {item.discountType && item.discountType !== 'none' && (
                                                    <span
                                                        style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                        className="font-bold"
                                                    >
                                                        (-
                                                        {item.discountType === 'percent'
                                                            ? `${item.discountValue}%`
                                                            : `₱${item.discountValue}`}
                                                        )
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        {stockWarningKey === key && (
                                            <span className="text-[9px] text-rose-500 font-bold block mt-0.5">
                                                Stock Limit Reached
                                            </span>
                                        )}
                                    </div>

                                    {/* Compact Frosted Quantity Stepper */}
                                    <div
                                        className="flex items-center gap-1 bg-white/70 dark:bg-slate-950/60 border border-white/85 dark:border-white/12 rounded-lg px-1.5 py-1 shrink-0 shadow-2xs"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            className="w-5 h-5 flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-rose-500/15 hover:text-rose-500 font-bold text-xs transition-colors cursor-pointer"
                                            onClick={() =>
                                                item.quantity <= 1
                                                    ? handleRemoveItem(key)
                                                    : handleDecreaseQuantity(key)
                                            }
                                            disabled={isDemo}
                                            aria-label="Decrease quantity"
                                        >
                                            -
                                        </button>
                                        <input
                                            type="number"
                                            min="1"
                                            className="w-6 text-center text-xs font-black text-slate-900 dark:text-white bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            value={item.quantity}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value, 10);
                                                if (!isNaN(val) && val > 0 && handleSetQuantity) {
                                                    handleSetQuantity(key, val);
                                                }
                                            }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                e.target.select();
                                            }}
                                            onFocus={(e) => e.target.select()}
                                            disabled={isDemo}
                                        />
                                        <button
                                            type="button"
                                            className="w-5 h-5 flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10 font-bold text-xs transition-colors cursor-pointer"
                                            onClick={() => handleIncreaseQuantity(key)}
                                            disabled={isDemo}
                                            aria-label="Increase quantity"
                                        >
                                            +
                                        </button>
                                    </div>

                                    <div className="w-16 text-right text-xs sm:text-[13px] font-black font-mono text-slate-900 dark:text-white shrink-0">
                                        {currency(
                                            Number(item.price) * Number(item.quantity),
                                            { symbol: '₱' }
                                        ).format()}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>

            {/* BOTTOM FOOTER: Frosted Totals, Crystal Payment Options, Quick Tender & Charge */}
            <div className="bg-white/45 dark:bg-slate-950/55 backdrop-blur-xl border-t border-white/75 dark:border-white/10 p-3.5 sm:p-4 flex-shrink-0 z-20 space-y-3 transition-colors">
                <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 font-semibold">
                        <span>Subtotal</span>
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                            {currency(subtotal + discountAmount, { symbol: '₱' }).format()}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 font-semibold">
                        <span>Discount / Tax</span>
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                            {currency(discountAmount, { symbol: '₱' }).format()}
                        </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200/70 dark:border-white/10">
                        <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                            Total
                        </span>
                        <span
                            style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                            className="text-base sm:text-lg font-black font-mono tracking-tight"
                        >
                            {currency(subtotal, { symbol: '₱' }).format()}
                        </span>
                    </div>
                </div>

                {/* Crystal Glass Payment Method Pills: Cash / GCash / Maya */}
                <div className="grid grid-cols-3 gap-1.5">
                    {PAYMENT_METHODS.map((pm) => {
                        const isSelected = paymentMethod === pm.id;
                        const activeBtnStyle = isSelected
                            ? pm.useTenantAccent
                                ? tenantPrimaryStyle
                                : pm.activeStyle
                            : undefined;

                        return (
                            <button
                                key={pm.id}
                                type="button"
                                onClick={() => setPaymentMethod(pm.id)}
                                style={activeBtnStyle}
                                className={`h-9 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
                                    isSelected
                                        ? 'text-white border-white/45'
                                        : 'bg-white/60 dark:bg-white/[0.06] hover:bg-white/85 dark:hover:bg-white/[0.12] border-white/85 dark:border-white/12 text-slate-700 dark:text-slate-200 shadow-2xs'
                                }`}
                            >
                                {pm.badge ? (
                                    <span
                                        className={`w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center ${
                                            isSelected
                                                ? 'bg-white/25 text-white'
                                                : pm.id === 'GCash'
                                                    ? 'bg-sky-500/20 text-sky-600 dark:text-sky-400'
                                                    : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                        }`}
                                    >
                                        {pm.badge}
                                    </span>
                                ) : (
                                    <Banknote className="w-3.5 h-3.5" />
                                )}
                                <span>{pm.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Frosted Quick Tender Presets: Exact / ₱50 / ₱100 / ₱500 / ₱1,000 */}
                <div className="flex items-center justify-between gap-1">
                    {QUICK_TENDERS.map((preset) => {
                        const targetVal = preset.value === 'exact' ? subtotal : Number(preset.value);
                        const isActive =
                            !isEmpty &&
                            paymentMethod === 'Cash' &&
                            !isNaN(numericTendered) &&
                            Math.abs(numericTendered - targetVal) < 0.01;

                        return (
                            <button
                                key={preset.label}
                                type="button"
                                disabled={isEmpty}
                                onClick={() => handleQuickTender(preset.value)}
                                style={isActive ? tenantSoftPillStyle : undefined}
                                className={`flex-1 py-1.5 rounded-lg text-[10.5px] font-extrabold border transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                    isActive
                                        ? 'shadow-2xs'
                                        : 'bg-white/55 dark:bg-white/[0.05] hover:bg-white/85 dark:hover:bg-white/[0.12] border-white/80 dark:border-white/10 text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                {preset.label}
                            </button>
                        );
                    })}
                </div>

                {changeDue > 0 && (
                    <div
                        style={tenantSoftPillStyle}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-[11px] font-bold"
                    >
                        <span>Tendered: {currency(numericTendered, { symbol: '₱' }).format()}</span>
                        <span>Change: {currency(changeDue, { symbol: '₱' }).format()}</span>
                    </div>
                )}

                {/* Glossy Crystal Charge CTA Button */}
                <button
                    type="button"
                    style={
                        !isEmpty && !isDemo && !createSaleMutation?.isPending
                            ? tenantPrimaryStyle
                            : undefined
                    }
                    className={`w-full h-11 text-xs sm:text-sm rounded-xl font-black flex items-center justify-center gap-2 transition-all active:scale-[0.985] ${
                        isEmpty || isDemo || createSaleMutation?.isPending
                            ? 'bg-slate-200/70 dark:bg-white/[0.06] border border-white/60 dark:border-white/10 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                            : 'text-white border border-white/45 hover:brightness-95 cursor-pointer'
                    }`}
                    onClick={openPaymentModal}
                    disabled={isEmpty || createSaleMutation?.isPending || isDemo}
                >
                    <Wallet className="w-4 h-4" />
                    <span>
                        {createSaleMutation?.isPending
                            ? 'Processing...'
                            : `Charge ${currency(subtotal, { symbol: '₱' }).format()} (F4)`}
                    </span>
                </button>

                <div className="text-center pt-0.5">
                    <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                        Last Transaction:{' '}
                        <strong className="text-slate-700 dark:text-slate-200 font-bold">
                            {lastCustomer ? lastCustomer.name : 'Walk-in'}
                            {lastTxTotal > 0 ? ` • ${currency(lastTxTotal, { symbol: '₱' }).format()}` : ''}
                        </strong>
                    </span>
                </div>
            </div>
        </Card>
    );
};

export default POSCart;