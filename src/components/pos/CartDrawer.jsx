// src/components/pos/CartDrawer.jsx
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import POSCart from './POSCart';

export default function CartDrawer({
                                       isOpen,
                                       onClose,
                                       currentSale = {},
                                       subtotal = 0,
                                       handleIncreaseQuantity,
                                       handleDecreaseQuantity,
                                       handleRemoveItem,
                                       openPaymentModal,
                                       createSaleMutation = { isPending: false },
                                       clearSale,
                                       onClearSale,
                                       onEditItem,
                                       handleSetQuantity,
                                       stockWarningKey,
                                       isDemo = false,
                                       lastCustomer,
                                       selectedCustomer,
                                       onSelectCustomer,
                                       customerSearchTerm = '',
                                       setCustomerSearchTerm,
                                       debouncedCustomerSearchTerm = '',
                                       customerSearchResults = [],
                                       isSearchingCustomers = false,
                                       handleAddCustomer,
                                       createCustomerMutation,
                                       paymentMethod,
                                       setPaymentMethod,
                                       amountReceived,
                                       setAmountReceived,
                                   }) {
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen || typeof document === 'undefined') return null;

    const portalTarget = document.getElementById('modal-root') || document.body;

    return createPortal(
        <div
            className="pos-cart-drawer-backdrop md:hidden fixed inset-0 z-[120] bg-slate-950/55 backdrop-blur-sm flex flex-col justify-end animate-in fade-in duration-150"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="pos-cart-drawer w-full max-h-[90dvh] h-[86dvh] rounded-t-3xl overflow-hidden flex flex-col bg-white/88 dark:bg-slate-950/90 backdrop-blur-2xl border-t border-white/85 dark:border-white/15 shadow-2xl"
            >
                {/* Grab Handle + Minimize Bar */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Current Order Drawer"
                    className="w-full py-2 px-4 flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-white/40 dark:bg-slate-900/50 border-b border-white/60 dark:border-white/10 shrink-0 cursor-pointer"
                >
                    <span className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <ChevronDown className="w-3.5 h-3.5 ml-1" />
                </button>

                {/* Full Desktop-Parity Current Order Component */}
                <div className="flex-1 min-h-0 overflow-hidden p-2">
                    <POSCart
                        currentSale={currentSale}
                        clearSale={clearSale || onClearSale}
                        subtotal={subtotal}
                        handleIncreaseQuantity={handleIncreaseQuantity}
                        handleDecreaseQuantity={handleDecreaseQuantity}
                        handleRemoveItem={handleRemoveItem}
                        openPaymentModal={openPaymentModal}
                        createSaleMutation={createSaleMutation}
                        lastCustomer={lastCustomer}
                        selectedCustomer={selectedCustomer}
                        onSelectCustomer={onSelectCustomer}
                        customerSearchTerm={customerSearchTerm}
                        setCustomerSearchTerm={setCustomerSearchTerm}
                        debouncedCustomerSearchTerm={debouncedCustomerSearchTerm}
                        customerSearchResults={customerSearchResults}
                        isSearchingCustomers={isSearchingCustomers}
                        handleAddCustomer={handleAddCustomer}
                        createCustomerMutation={createCustomerMutation}
                        onEditItem={onEditItem}
                        handleSetQuantity={handleSetQuantity}
                        stockWarningKey={stockWarningKey}
                        isDemo={isDemo}
                        paymentMethod={paymentMethod}
                        setPaymentMethod={setPaymentMethod}
                        amountReceived={amountReceived}
                        setAmountReceived={setAmountReceived}
                    />
                </div>
            </div>
        </div>,
        portalTarget
    );
}