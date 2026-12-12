// src/components/pos/MobileCartBar.jsx
import React, { useState, useEffect, useRef } from 'react';
import currency from 'currency.js';
import { ShoppingBag, ArrowRight, Trash2, ChevronUp } from 'lucide-react';
import { useStore } from '../../store/useStore';

const DEMO_STORE_ID = 900001;

export default function MobileCartBar({
                                          itemCount = 0,
                                          totalQty = 0,
                                          subtotal = 0,
                                          selectedCustomer = null,
                                          onOpenCart,
                                          onDirectCheckout,
                                          onClearCart,
                                      }) {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const confirmTimerRef = useRef(null);

    const clearSaleStore = useStore((state) => state.clearSale);
    const currentCustomer = useStore((state) => state.currentCustomer);
    const addToast = useStore((state) => state.addToast);
    const isDemo = useStore((state) =>
        Boolean(state.user?.isDemo || Number(state.user?.store_id) === DEMO_STORE_ID)
    );

    const activeCustomer = isDemo ? null : (selectedCustomer || currentCustomer);
    const hasItems = itemCount > 0 && totalQty > 0;

    const tenantPrimaryStyle = {
        background:
            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
        boxShadow:
            '0 8px 20px -4px rgba(var(--store-accent-rgb, 106, 191, 69), 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
    };

    const tenantSoftBadgeStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.16)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.38)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    useEffect(() => {
        if (!hasItems && confirmDelete) {
            setConfirmDelete(false);
        }
    }, [hasItems, confirmDelete]);

    useEffect(() => {
        return () => {
            if (confirmTimerRef.current) {
                clearTimeout(confirmTimerRef.current);
            }
        };
    }, []);

    const triggerConfirmDelete = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Modifying order state is disabled in Demo Mode.',
                variant: 'warning',
            });
            return;
        }
        setConfirmDelete(true);
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = setTimeout(() => {
            setConfirmDelete(false);
        }, 3500);
    };

    const cancelConfirmDelete = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        setConfirmDelete(false);
    };

    const handleClear = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Modifying order state is disabled in Demo Mode.',
                variant: 'warning',
            });
            setConfirmDelete(false);
            return;
        }

        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);

        if (typeof onClearCart === 'function') {
            onClearCart();
        }

        try {
            if (typeof clearSaleStore === 'function') {
                clearSaleStore();
            }
            useStore.setState({ currentSale: {} });
            if (typeof window !== 'undefined') {
                localStorage.removeItem('currentSale');
                localStorage.removeItem('pos_cart');
            }
        } catch (err) {
            console.error('Failed to clear cart from mobile bar:', err);
        }

        setConfirmDelete(false);
    };

    const handleCheckoutTrigger = (e) => {
        if (isDemo) {
            e.preventDefault();
            e.stopPropagation();
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Checkout is disabled in Demo Mode. No transactions are recorded.',
                variant: 'warning',
            });
            return;
        }
        onDirectCheckout?.(e);
    };

    return (
        <div
            className="mobile-cart-bar pos-action fixed inset-x-2.5 z-[46] md:hidden pointer-events-auto select-none animate-in slide-in-from-bottom-2 duration-200"
            style={{
                bottom: 'calc(5.65rem + env(safe-area-inset-bottom, 0px))',
            }}
        >
            <div className="mx-auto max-w-md rounded-2xl bg-white/78 dark:bg-slate-900/82 backdrop-blur-2xl border border-white/85 dark:border-white/14 shadow-[0_12px_32px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.62)] p-2 px-3 flex items-center justify-between gap-2.5 transition-colors">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                    {hasItems && !isDemo && (
                        confirmDelete ? (
                            <div
                                className="flex items-center gap-1 bg-rose-500/15 dark:bg-rose-950/80 border border-rose-500/50 rounded-xl p-1 z-50 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black active:scale-90 transition-transform cursor-pointer"
                                >
                                    Clear?
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelConfirmDelete}
                                    aria-label="Cancel clear cart"
                                    className="px-1.5 py-0.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-[10px] font-bold cursor-pointer"
                                >
                                    ✕
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={triggerConfirmDelete}
                                className="w-9 h-9 rounded-xl bg-rose-500/12 dark:bg-rose-950/45 border border-rose-500/30 dark:border-rose-800/50 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 active:scale-90 transition-all cursor-pointer"
                                title="Clear all items in cart"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )
                    )}

                    <button
                        type="button"
                        onClick={onOpenCart}
                        className="flex items-center gap-2.5 cursor-pointer select-none min-w-0 flex-1 text-left active:scale-[0.99] transition-transform"
                    >
                        <div
                            style={hasItems ? tenantSoftBadgeStyle : undefined}
                            className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                hasItems
                                    ? ''
                                    : 'bg-white/65 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 border-white/85 dark:border-white/10'
                            }`}
                        >
                            <ShoppingBag className="w-4 h-4" />
                            {hasItems && (
                                <span
                                    style={tenantPrimaryStyle}
                                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-white font-black text-[9.5px] flex items-center justify-center shadow-xs border border-white/50"
                                >
                                    {totalQty > 99 ? '99+' : totalQty}
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col min-w-0 flex-1">
                            <div className="flex items-center gap-1 min-w-0">
                                <span className="text-xs font-black text-slate-900 dark:text-white truncate leading-tight">
                                    {hasItems
                                        ? `${itemCount} ${itemCount === 1 ? 'Item' : 'Items'} (${totalQty} pcs)`
                                        : 'Current Order'}
                                </span>
                                <ChevronUp
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                />
                            </div>
                            <span className="text-[10.5px] text-slate-500 dark:text-slate-400 font-semibold truncate">
                                {hasItems
                                    ? activeCustomer?.name
                                        ? `${activeCustomer.name} • Review order`
                                        : 'Tap to review order ›'
                                    : activeCustomer?.name
                                        ? `Customer: ${activeCustomer.name}`
                                        : 'Walk-in • Tap to open order'}
                            </span>
                        </div>
                    </button>
                </div>

                {hasItems ? (
                    <button
                        type="button"
                        disabled={isDemo}
                        onClick={handleCheckoutTrigger}
                        style={!isDemo ? tenantPrimaryStyle : undefined}
                        className={`h-10 px-3.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition-all ${
                            isDemo
                                ? 'bg-slate-200 dark:bg-white/10 text-slate-400 cursor-not-allowed'
                                : 'text-white border border-white/45 active:scale-95 cursor-pointer hover:brightness-95'
                        }`}
                    >
                        <span className="font-mono">
                            Pay {currency(subtotal, { symbol: '₱' }).format()}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onOpenCart}
                        style={tenantSoftBadgeStyle}
                        className="h-9 px-3 rounded-xl hover:brightness-95 border text-xs font-extrabold shrink-0 active:scale-95 transition-all cursor-pointer"
                    >
                        Order
                    </button>
                )}
            </div>
        </div>
    );
}