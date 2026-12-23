// src/hooks/usePOSKeyboardShortcuts.js
import { useEffect } from 'react';

export function usePOSKeyboardShortcuts({
                                            productSearchInputRef,
                                            desktopCustomerInputRef,
                                            selectedCustomer,
                                            handleSetSelectedCustomer,
                                            hotkeyProducts,
                                            handleAdd,
                                            addToast,
                                            handleOpenCustomSale,
                                            openPaymentModal,
                                            handleClearCart,
                                            isPaymentModalOpen,
                                            closePaymentModal,
                                            isCustomerModalOpen,
                                            openCustomerModal,
                                            closeCustomerModal,
                                            isCustomSaleModalOpen,
                                            closeCustomSale,
                                            isScannerOpen,
                                            closeScanner,
                                            isScanSalesModalOpen,
                                            setIsScanSalesModalOpen,
                                            editItemKey,
                                            closeEditItem,
                                            isCartDrawerOpen,
                                            closeCartDrawer,
                                            customerSearchTerm,
                                            setCustomerSearchTerm,
                                            setSearchTerm,
                                        }) {
    useEffect(() => {
        const handleKeyDown = (event) => {
            const activeEl = document.activeElement;
            const isTyping =
                ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl?.tagName) ||
                activeEl?.isContentEditable;

            if (event.key === 'F1' || (!isTyping && event.key === '/')) {
                event.preventDefault();
                productSearchInputRef.current?.focus();
            }

            if (event.key === 'F2') {
                event.preventDefault();
                if (!isPaymentModalOpen) {
                    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
                        if (selectedCustomer) {
                            handleSetSelectedCustomer(null);
                        }
                        setTimeout(() => {
                            desktopCustomerInputRef.current?.focus();
                        }, 10);
                    } else if (!isCustomerModalOpen) {
                        openCustomerModal();
                    }
                }
            }

            if (!isTyping && ['1', '2', '3'].includes(event.key)) {
                const product = hotkeyProducts[event.key];
                if (product) {
                    event.preventDefault();
                    handleAdd(product);
                    addToast({
                        title: 'Quick Add',
                        description: `${product.name} added to cart.`,
                        variant: 'success',
                    });
                }
            }

            if (event.key === 'F3' || (!isTyping && (event.key === 'p' || event.key === 'P'))) {
                event.preventDefault();
                if (!isCustomSaleModalOpen && !isPaymentModalOpen) {
                    handleOpenCustomSale();
                }
            }

            if (event.key === 'F4') {
                event.preventDefault();
                if (!isPaymentModalOpen) {
                    openPaymentModal();
                }
            }

            if (event.shiftKey && event.key === 'Delete') {
                event.preventDefault();
                handleClearCart();
            }

            if (event.key === 'Escape') {
                if (isPaymentModalOpen) closePaymentModal();
                else if (isCustomerModalOpen) closeCustomerModal();
                else if (isCustomSaleModalOpen) closeCustomSale();
                else if (isScannerOpen) closeScanner();
                else if (isScanSalesModalOpen) setIsScanSalesModalOpen(false);
                else if (editItemKey) closeEditItem();
                else if (isCartDrawerOpen) closeCartDrawer();
                else if (customerSearchTerm) setCustomerSearchTerm('');
                else setSearchTerm('');
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        productSearchInputRef,
        desktopCustomerInputRef,
        selectedCustomer,
        handleSetSelectedCustomer,
        hotkeyProducts,
        handleAdd,
        addToast,
        handleOpenCustomSale,
        openPaymentModal,
        handleClearCart,
        isPaymentModalOpen,
        closePaymentModal,
        isCustomerModalOpen,
        openCustomerModal,
        closeCustomerModal,
        isCustomSaleModalOpen,
        closeCustomSale,
        isScannerOpen,
        closeScanner,
        isScanSalesModalOpen,
        setIsScanSalesModalOpen,
        editItemKey,
        closeEditItem,
        isCartDrawerOpen,
        closeCartDrawer,
        customerSearchTerm,
        setCustomerSearchTerm,
        setSearchTerm,
    ]);
}