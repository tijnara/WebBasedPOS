// src/hooks/usePOSModals.js
import { useState, useCallback, useEffect } from 'react';
import { useStore } from '../store/useStore';

export const usePOSModals = () => {
    const userId = useStore((s) => s.user?.id ?? null);
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));

    const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
    const [isCustomSaleModalOpen, setIsCustomSaleModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [editItemKey, setEditItemKey] = useState(null);

    const openCustomerModal = useCallback(() => setIsCustomerModalOpen(true), []);
    const closeCustomerModal = useCallback(() => setIsCustomerModalOpen(false), []);

    const openCustomSale = useCallback(() => setIsCustomSaleModalOpen(true), []);
    const closeCustomSale = useCallback(() => setIsCustomSaleModalOpen(false), []);

    const openPaymentModal = useCallback(() => setIsPaymentModalOpen(true), []);
    const closePaymentModal = useCallback(() => setIsPaymentModalOpen(false), []);

    const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
    const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

    const openScanner = useCallback(() => setIsScannerOpen(true), []);
    const closeScanner = useCallback(() => setIsScannerOpen(false), []);

    const openEditItem = useCallback((key) => setEditItemKey(key), []);
    const closeEditItem = useCallback(() => setEditItemKey(null), []);

    const closeAllModals = useCallback(() => {
        setIsCustomerModalOpen(false);
        setIsCustomSaleModalOpen(false);
        setIsPaymentModalOpen(false);
        setIsCartDrawerOpen(false);
        setIsScannerOpen(false);
        setEditItemKey(null);
    }, []);

    // Reset open modals whenever switching users or entering/exiting Demo Mode
    useEffect(() => {
        closeAllModals();
    }, [userId, isDemo, closeAllModals]);

    return {
        isCustomerModalOpen,
        openCustomerModal,
        closeCustomerModal,
        isCustomSaleModalOpen,
        openCustomSale,
        closeCustomSale,
        isPaymentModalOpen,
        openPaymentModal,
        closePaymentModal,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
        isScannerOpen,
        openScanner,
        closeScanner,
        editItemKey,
        openEditItem,
        closeEditItem,
        closeAllModals,
    };
};