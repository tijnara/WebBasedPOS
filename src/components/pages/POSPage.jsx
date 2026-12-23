// src/components/pages/POSPage.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { useCreateSale } from '../../hooks/useCreateSale';
import { useCreateCustomer } from '../../hooks/useCustomerMutations';
import { useProductByBarcode } from '../../hooks/useProductByBarcode';
import { logActivity } from '../../hooks/useActivityLogs';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { usePOSModals } from '../../hooks/usePOSModals';
import { usePOSCheckout, getLocalDateString, getLocalTimeString } from '../../hooks/usePOSCheckout';
import { useScanQuota } from '../../hooks/useScanQuota';
import { usePOSCatalogData } from '../../hooks/usePOSCatalogData';
import { usePOSKeyboardShortcuts } from '../../hooks/usePOSKeyboardShortcuts';
import { DEMO_STORE_ID, isBarcodePattern } from '../../constants/posDemoData';

import POSHeaderToolbar from '../pos/POSHeaderToolbar';
import POSCart from '../pos/POSCart';
import POSProductGrid from '../pos/POSProductGrid';
import CustomerSelectionModal from '../pos/CustomerSelectionModal';
import PaymentModal from '../pos/PaymentModal';
import CustomSaleModal from '../pos/CustomSaleModal';
import MobileCartBar from '../pos/MobileCartBar';
import CartDrawer from '../pos/CartDrawer';
import EditCartItemModal from '../pos/EditCartItemModal';
import BarcodeScannerModal from '../pos/BarcodeScannerModal';
import ScanSalesListModal from '../pos/ScanSalesListModal';
import POSProductTour from '../pos/POSProductTour';

export default function POSPage() {
    const queryClient = useQueryClient();
    const { data: scanQuota } = useScanQuota();

    const user = useStore((s) => s.user);
    const currentSale = useStore((s) => s.currentSale);
    const addItemToSale = useStore((s) => s.addItemToSale);
    const clearSale = useStore((s) => s.clearSale);
    const getTotalAmount = useStore((s) => s.getTotalAmount);
    const addToast = useStore((s) => s.addToast);
    const currentCustomer = useStore((s) => s.currentCustomer);
    const setCurrentCustomer = useStore((s) => s.setCurrentCustomer);
    const updateCartItem = useStore((s) => s.updateCartItem);
    const removeItemFromSale = useStore((s) => s.removeItemFromSale);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const parsedStoreId = Number(user?.store_id);
    const targetStoreId =
        !isDemo && Number.isFinite(parsedStoreId) && parsedStoreId > 0
            ? parsedStoreId
            : null;

    useEffect(() => {
        const originalBodyOverflow = document.body.style.overflow;
        const originalHtmlOverflow = document.documentElement.style.overflow;

        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = originalBodyOverflow;
            document.documentElement.style.overflow = originalHtmlOverflow;
        };
    }, []);

    const {
        isCustomerModalOpen, openCustomerModal, closeCustomerModal,
        isCustomSaleModalOpen, openCustomSale, closeCustomSale,
        isPaymentModalOpen, openPaymentModal: openPaymentModalHandler, closePaymentModal,
        isCartDrawerOpen, openCartDrawer, closeCartDrawer,
        isScannerOpen, openScanner, closeScanner,
        editItemKey, openEditItem, closeEditItem
    } = usePOSModals();

    const [isScanSalesModalOpen, setIsScanSalesModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [customerSearchTerm, setCustomerSearchTerm] = useState('');
    const [stockWarningKey, setStockWarningKey] = useState(null);
    const stockWarningTimerRef = useRef(null);

    const triggerStockWarning = useCallback((key) => {
        setStockWarningKey(key);
        if (stockWarningTimerRef.current) clearTimeout(stockWarningTimerRef.current);
        stockWarningTimerRef.current = setTimeout(() => setStockWarningKey(null), 3000);
    }, []);

    useEffect(() => () => {
        if (stockWarningTimerRef.current) clearTimeout(stockWarningTimerRef.current);
    }, []);

    const {
        products,
        totalPages,
        isLoadingProducts,
        categoryFilter,
        setCategoryFilter,
        availableCategories,
        hotkeyProducts,
        debouncedCustomerSearchTerm,
        customerSearchResults,
        isSearchingCustomers,
        clearCustomerSearch,
    } = usePOSCatalogData({
        isDemo,
        targetStoreId,
        searchTerm,
        customerSearchTerm,
        currentPage,
        setCustomerSearchTerm,
    });

    const isBarcodeScan = isBarcodePattern(searchTerm);
    const { data: scannedProduct } = useProductByBarcode(isBarcodeScan ? searchTerm.trim() : null);

    const isServiceProduct = useCallback((p) => {
        if (!p) return false;
        if (p.is_custom || p.track_stock === false || String(p.id).startsWith('custom_')) return true;
        const cat = (p.category || '').toLowerCase();
        const name = (p.name || '').toLowerCase();
        return cat.includes('refill') || cat.includes('service') || name.startsWith('refill');
    }, []);

    const handleAdd = useCallback((product) => {
        if (!product) return;
        const itemKey = `${product.id}__${Number(product.price).toFixed(2)}`;
        const currentQtyInCart = currentSale[itemKey]?.quantity || 0;
        const stock = product.stock ?? product.stock_quantity;
        const isService = isServiceProduct(product);

        if (!isService && stock !== null && stock !== undefined && currentQtyInCart + 1 > stock) {
            addToast({
                title: 'Stock Limit',
                description: `Cannot add more than the ${stock} available.`,
                variant: 'warning',
            });
            triggerStockWarning(itemKey);
            return;
        }

        addItemToSale({ ...product, stock: isService ? null : stock }, 1);
    }, [currentSale, isServiceProduct, addItemToSale, addToast, triggerStockWarning]);

    const handleOpenCustomSale = useCallback(() => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Custom open-price items are disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        openCustomSale();
    }, [isDemo, addToast, openCustomSale]);

    const handleClearCart = useCallback(() => {
        try {
            if (typeof clearSale === 'function') clearSale();
        } catch (err) {
            console.error('Error invoking clearSale action:', err);
        }

        try {
            useStore.setState({ currentSale: {}, currentCustomer: null });
            if (!isDemo && typeof window !== 'undefined') {
                localStorage.removeItem('currentSale');
                localStorage.removeItem('pos_cart');
            }
        } catch (err) {
            console.error('Error wiping cart state:', err);
        }

        closeCartDrawer();
        addToast({
            title: 'Cart Cleared',
            description: 'All items removed from current order.',
            variant: 'info',
        });
    }, [clearSale, isDemo, closeCartDrawer, addToast]);

    const createSaleMutation = useCreateSale();
    const createCustomerMutation = useCreateCustomer();

    const [selectedCustomer, setSelectedCustomer] = useState(currentCustomer);
    const productSearchInputRef = useRef(null);
    const desktopCustomerInputRef = useRef(null);
    const customerPaymentInputRef = useRef(null);
    const [lastCustomer, setLastCustomer] = useState(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            localStorage.removeItem('lastCustomer');
        } catch {
            // Ignore storage restrictions
        }

        if (isDemo || !targetStoreId) {
            setLastCustomer(null);
            return;
        }

        try {
            const scopedRaw = localStorage.getItem(`lastCustomer_store_${targetStoreId}`);
            if (!scopedRaw) {
                setLastCustomer(null);
                return;
            }
            const parsed = JSON.parse(scopedRaw);
            if (parsed && (!parsed.store_id || Number(parsed.store_id) === targetStoreId)) {
                setLastCustomer(parsed);
            } else {
                setLastCustomer(null);
            }
        } catch {
            setLastCustomer(null);
        }
    }, [isDemo, targetStoreId]);

    useEffect(() => {
        setSelectedCustomer(currentCustomer);
    }, [currentCustomer]);

    const handleSetSelectedCustomer = useCallback((customer) => {
        setSelectedCustomer(customer);
        setCurrentCustomer(customer);
    }, [setCurrentCustomer]);

    const subtotal = getTotalAmount();
    const totalQty = Object.values(currentSale).reduce((sum, item) => sum + (item.quantity || 0), 0);

    const {
        paymentMethod, setPaymentMethod,
        amountReceived, setAmountReceived,
        saleDate, setSaleDate,
        saleTime, setSaleTime,
        handleFinalizeSale,
    } = usePOSCheckout({
        subtotal,
        selectedCustomer,
        createSaleMutation,
        handleSetSelectedCustomer,
        setLastCustomer,
        closePaymentModal,
        setSearchTerm,
    });

    useEffect(() => {
        const cur = parseFloat(amountReceived);
        if (subtotal <= 0 || Number.isNaN(cur) || cur < subtotal) {
            setAmountReceived(subtotal > 0 ? subtotal.toFixed(2) : '');
        }
    }, [subtotal, amountReceived, setAmountReceived]);

    const handleScanResult = (code) => {
        closeScanner();
        setSearchTerm(code);
        addToast({
            title: 'Scanned',
            description: `Searching for code: ${code}`,
            variant: 'info',
        });
    };

    useEffect(() => {
        if (scannedProduct) {
            handleAdd(scannedProduct);
            addToast({
                title: 'Added',
                description: `${scannedProduct.name} added to cart.`,
                variant: 'success',
            });
            if (!isDemo) {
                logActivity({
                    user,
                    action: 'SCAN',
                    entity_type: 'SALE',
                    description: `Scanned barcode for ${scannedProduct.name} (₱${Number(scannedProduct.price).toFixed(2)}) in POS`,
                });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
            setSearchTerm('');
            productSearchInputRef.current?.focus();
        }
    }, [scannedProduct, handleAdd, addToast, isDemo, user, queryClient]);

    const openPaymentModal = useCallback(() => {
        const currentTotal = getTotalAmount();
        if (Object.keys(currentSale).length === 0) {
            addToast({
                title: 'Empty Cart',
                description: 'Add items before proceeding.',
                variant: 'warning',
            });
            return;
        }

        const currentTendered = parseFloat(amountReceived);
        if (!amountReceived || Number.isNaN(currentTendered) || currentTendered < currentTotal) {
            setAmountReceived(currentTotal.toFixed(2));
        }
        if (!paymentMethod) setPaymentMethod('Cash');
        setSaleDate(getLocalDateString());
        setSaleTime(getLocalTimeString());
        clearCustomerSearch();

        if (isCartDrawerOpen) {
            closeCartDrawer();
            setTimeout(() => openPaymentModalHandler(), 120);
        } else {
            openPaymentModalHandler();
        }
    }, [
        getTotalAmount, currentSale, addToast, amountReceived, setAmountReceived,
        paymentMethod, setPaymentMethod, setSaleDate, setSaleTime, clearCustomerSearch,
        isCartDrawerOpen, closeCartDrawer, openPaymentModalHandler,
    ]);

    usePOSKeyboardShortcuts({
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
    });

    const handleIncreaseQuantity = (key) => {
        const item = currentSale[key];
        if (!item) return;

        const isCustom =
            item.is_custom ||
            item.track_stock === false ||
            String(item.productId || item.id).startsWith('custom_');

        if (isCustom) {
            addItemToSale({ ...item, id: item.productId || item.id, stock: null }, 1);
            return;
        }

        const product = products.find((p) => String(p.id) === String(item.productId));
        const stock = product ? (product.stock ?? product.stock_quantity) : (item.stock ?? null);
        const isService = product ? isServiceProduct(product) : isServiceProduct(item);

        if (!isService && stock !== null && stock !== undefined && item.quantity + 1 > stock) {
            addToast({
                title: 'Stock Limit',
                description: `Cannot add more than the ${stock} available.`,
                variant: 'warning',
            });
            triggerStockWarning(key);
            return;
        }
        addItemToSale({ ...item, id: item.productId, stock }, 1);
    };

    const handleDecreaseQuantity = (key) => {
        const item = currentSale[key];
        if (item) addItemToSale({ ...item, id: item.productId || item.id }, -1);
    };

    const handleRemoveItem = (key) => removeItemFromSale(key);

    const handleSetQuantity = (key, qty) => {
        const item = currentSale[key];
        if (!item) return;

        const isCustom =
            item.is_custom ||
            item.track_stock === false ||
            String(item.productId || item.id).startsWith('custom_');

        if (isCustom) {
            updateCartItem(key, { quantity: qty });
            return;
        }

        const product = products.find((p) => String(p.id) === String(item.productId));
        const stock = product ? (product.stock ?? product.stock_quantity) : (item.stock ?? null);
        const isService = product ? isServiceProduct(product) : isServiceProduct(item);
        let finalQty = qty;

        if (!isService && stock !== null && stock !== undefined && qty > stock) {
            addToast({
                title: 'Stock Limit',
                description: `Cannot add more than the ${stock} available.`,
                variant: 'warning',
            });
            triggerStockWarning(key);
            finalQty = stock;
        }

        updateCartItem(key, { quantity: finalQty });
    };

    const handleSelectCustomerFromModal = (c) => {
        handleSetSelectedCustomer(c);
        setCustomerSearchTerm('');
        closeCustomerModal();
    };

    const handleSelectCustomerInPayment = (c) => {
        handleSetSelectedCustomer(c);
        clearCustomerSearch();
    };

    const handleAddCustomer = async (name) => {
        if (!name?.trim()) return;
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Creating new customer accounts is disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        try {
            const added = await createCustomerMutation.mutateAsync({ name: name.trim() });
            handleSelectCustomerFromModal(added);
            if (isPaymentModalOpen) handleSelectCustomerInPayment(added);
        } catch (e) {
            addToast({ title: 'Error', description: e.message, variant: 'destructive' });
        }
    };

    const handleCameraButtonClick = async () => {
        if (!navigator?.mediaDevices || !navigator?.mediaDevices?.getUserMedia) {
            addToast({
                title: 'Camera Blocked',
                description: 'Camera access requires HTTPS or localhost.',
                variant: 'destructive',
            });
            return;
        }
        openScanner();
    };

    const handleOpenScanList = () => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description:
                    'AI Delivery Sheet uploads and batch sales encoding are disabled in Demo Mode so no scans or transactions are recorded.',
                variant: 'warning',
            });
            return;
        }

        if (scanQuota?.exhaustedByGoogle429) {
            addToast({
                title: 'Daily Scan Limit Reached',
                description: `All daily Gemini scan uploads have been used. Quota resets at ${scanQuota.manilaResetTime} PHT (${scanQuota.countdownText}).`,
                variant: 'destructive',
            });
            return;
        }

        if (scanQuota?.isLimitReached) {
            addToast({
                title: 'Daily Quota Warning',
                description: `Daily scan quota (${scanQuota.usedToday}/${scanQuota.dailyLimit}) reached. Uploads may be rate-limited until ${scanQuota.manilaResetTime} PHT.`,
                variant: 'warning',
            });
        } else if (scanQuota?.isMinuteThrottled && scanQuota?.cooldownSeconds > 0) {
            addToast({
                title: '1-Minute Speed Limit Cooldown',
                description: `Please wait ~${scanQuota.cooldownSeconds}s before starting the next image scan.`,
                variant: 'warning',
            });
        }

        setIsScanSalesModalOpen(true);
        logActivity({
            user,
            action: 'SCAN',
            entity_type: 'SCAN_LIST',
            description: 'Opened Scan Sales List modal on POS',
        });
        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
    };

    const isAnyModalOpen =
        isCartDrawerOpen ||
        isPaymentModalOpen ||
        isCustomerModalOpen ||
        isCustomSaleModalOpen ||
        Boolean(editItemKey) ||
        isScannerOpen ||
        isScanSalesModalOpen;

    return (
        <div className="pos-page flex flex-col md:flex-row gap-2.5 h-full max-h-full w-full overflow-hidden p-1.5 md:p-2.5 bg-slate-100 dark:bg-[#0b111e] box-border">
            <style>{`
                .pos-page .category-scroll-container,
                .pos-page .no-scrollbar {
                    -ms-overflow-style: none !important;
                    scrollbar-width: none !important;
                }
                .pos-page .category-scroll-container::-webkit-scrollbar,
                .pos-page .no-scrollbar::-webkit-scrollbar {
                    display: none !important;
                    width: 0 !important;
                    height: 0 !important;
                }
            `}</style>

            <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#111827] rounded-2xl shadow-2xs border border-slate-200 dark:border-slate-800 overflow-hidden relative z-10 h-full max-h-full min-h-0">
                <POSHeaderToolbar
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    productSearchInputRef={productSearchInputRef}
                    handleCameraButtonClick={handleCameraButtonClick}
                    handleOpenScanList={handleOpenScanList}
                    scanQuota={scanQuota}
                    isDemo={isDemo}
                    availableCategories={availableCategories}
                    categoryFilter={categoryFilter}
                    setCategoryFilter={setCategoryFilter}
                    setCurrentPage={setCurrentPage}
                    hotkeyProducts={hotkeyProducts}
                    handleAdd={handleAdd}
                    addToast={addToast}
                />

                <div
                    id="tour-pos-product-grid"
                    className="pos-product-scroll-area flex-1 p-2.5 sm:p-3.5 pb-36 md:pb-3.5 bg-slate-50/50 dark:bg-[#0e1525] relative min-h-0 overflow-y-auto"
                >
                    {isLoadingProducts ? (
                        <InlineWaterLoader text="Loading products..." variant="neon-ring" />
                    ) : (
                        <POSProductGrid
                            isLoading={false}
                            products={products}
                            handleAdd={handleAdd}
                            openCustomSale={handleOpenCustomSale}
                            currentPage={currentPage}
                            totalPages={totalPages}
                            setCurrentPage={setCurrentPage}
                            currentSale={currentSale}
                            isDemo={isDemo}
                        />
                    )}
                </div>
            </div>

            <div
                id="tour-pos-cart-panel"
                className="hidden md:flex w-full md:w-[340px] lg:w-[385px] xl:w-[410px] flex-shrink-0 flex-col h-full max-h-full z-10 min-h-0"
            >
                <POSCart
                    currentSale={currentSale}
                    clearSale={handleClearCart}
                    subtotal={subtotal}
                    handleIncreaseQuantity={handleIncreaseQuantity}
                    handleDecreaseQuantity={handleDecreaseQuantity}
                    handleRemoveItem={handleRemoveItem}
                    openPaymentModal={openPaymentModal}
                    createSaleMutation={createSaleMutation}
                    lastCustomer={isDemo ? null : lastCustomer}
                    selectedCustomer={selectedCustomer}
                    onSelectCustomer={handleSetSelectedCustomer}
                    desktopCustomerInputRef={desktopCustomerInputRef}
                    customerSearchTerm={customerSearchTerm}
                    setCustomerSearchTerm={setCustomerSearchTerm}
                    debouncedCustomerSearchTerm={debouncedCustomerSearchTerm}
                    customerSearchResults={customerSearchResults}
                    isSearchingCustomers={isSearchingCustomers}
                    handleAddCustomer={handleAddCustomer}
                    createCustomerMutation={createCustomerMutation}
                    onEditItem={openEditItem}
                    handleSetQuantity={handleSetQuantity}
                    stockWarningKey={stockWarningKey}
                    isDemo={isDemo}
                    paymentMethod={paymentMethod}
                    setPaymentMethod={setPaymentMethod}
                    amountReceived={amountReceived}
                    setAmountReceived={setAmountReceived}
                />
            </div>

            <div className="md:hidden">
                <CustomerSelectionModal
                    isOpen={isCustomerModalOpen}
                    setIsOpen={closeCustomerModal}
                    searchTerm={customerSearchTerm}
                    setSearchTerm={setCustomerSearchTerm}
                    selectedCustomer={selectedCustomer}
                    handleSelectCustomerFromModal={handleSelectCustomerFromModal}
                    isSearchingCustomers={isSearchingCustomers}
                    customerSearchResults={customerSearchResults}
                    debouncedSearchTerm={debouncedCustomerSearchTerm}
                    handleAddCustomer={handleAddCustomer}
                    createCustomerMutation={createCustomerMutation}
                    isDemo={isDemo}
                />
            </div>

            <PaymentModal
                isOpen={isPaymentModalOpen}
                setIsOpen={closePaymentModal}
                searchTerm={customerSearchTerm}
                setSearchTerm={setCustomerSearchTerm}
                selectedCustomer={selectedCustomer}
                handleSelectCustomerInPayment={handleSelectCustomerInPayment}
                isSearchingCustomers={isSearchingCustomers}
                customerSearchResults={customerSearchResults}
                handleAddCustomer={handleAddCustomer}
                createCustomerMutation={createCustomerMutation}
                lastCustomer={isDemo ? null : lastCustomer}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                amountReceived={amountReceived}
                setAmountReceived={setAmountReceived}
                subtotal={subtotal}
                saleDate={saleDate}
                setSaleDate={setSaleDate}
                saleTime={saleTime}
                setSaleTime={setSaleTime}
                handleFinalizeSale={handleFinalizeSale}
                createSaleMutation={createSaleMutation}
                customerPaymentInputRef={customerPaymentInputRef}
                isDemo={isDemo}
            />

            <CustomSaleModal
                isOpen={isCustomSaleModalOpen && !isDemo}
                onClose={closeCustomSale}
                products={products}
                onAddItem={(product, quantity, price) => {
                    if (isDemo) return;
                    addItemToSale(product, quantity, price);
                    logActivity({
                        user,
                        action: 'CREATE',
                        entity_type: 'SALE',
                        description: `Added custom POS item: ${product.name} × ${quantity} @ ₱${Number(price).toFixed(2)}`,
                    });
                    queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                }}
                isDemo={isDemo}
            />

            {editItemKey && (
                <EditCartItemModal
                    isOpen={Boolean(editItemKey)}
                    onClose={closeEditItem}
                    item={currentSale[editItemKey]}
                    onSave={(updatedItem) => {
                        const targetProductId = updatedItem.productId || updatedItem.id;
                        const isCustom =
                            updatedItem.is_custom ||
                            updatedItem.track_stock === false ||
                            String(targetProductId).startsWith('custom_');

                        if (!isCustom) {
                            const product = products.find(
                                (p) => String(p.id) === String(targetProductId)
                            );
                            const stock = product ? (product.stock ?? product.stock_quantity) : (currentSale[editItemKey]?.stock ?? null);
                            const isService = product ? isServiceProduct(product) : isServiceProduct(updatedItem);

                            if (!isService && stock !== null && stock !== undefined && updatedItem.quantity > stock) {
                                addToast({
                                    title: 'Stock Limit',
                                    description: `Limited to ${stock} items.`,
                                    variant: 'warning',
                                });
                                updatedItem.quantity = stock;
                            }
                        }
                        updateCartItem(editItemKey, updatedItem);
                        closeEditItem();
                    }}
                    isDemo={isDemo}
                />
            )}

            {isScannerOpen && (
                <BarcodeScannerModal
                    isOpen={isScannerOpen}
                    onClose={closeScanner}
                    onScan={handleScanResult}
                />
            )}

            {!isDemo && (
                <ScanSalesListModal
                    isOpen={isScanSalesModalOpen}
                    onClose={() => {
                        setIsScanSalesModalOpen(false);
                        queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                    }}
                    products={products}
                    onSuccess={() => {
                        if (useStore.getState()?.user?.isDemo) return;
                        queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                        queryClient.invalidateQueries({ queryKey: ['scanned-sales-logs'] });
                        queryClient.invalidateQueries({ queryKey: ['products'] });
                        queryClient.invalidateQueries({ queryKey: ['sales'] });
                        queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
                        queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                        queryClient.invalidateQueries({ queryKey: ['weekly-growth'] });
                        queryClient.invalidateQueries({ queryKey: ['monthly-growth'] });
                        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                    }}
                />
            )}

            {!isAnyModalOpen && (
                <div id="tour-pos-mobile-cart">
                    <MobileCartBar
                        itemCount={Object.keys(currentSale).length}
                        totalQty={totalQty}
                        subtotal={subtotal}
                        onOpenCart={openCartDrawer}
                        onDirectCheckout={openPaymentModal}
                        onClearCart={handleClearCart}
                    />
                </div>
            )}

            <CartDrawer
                isOpen={isCartDrawerOpen}
                onClose={closeCartDrawer}
                currentSale={currentSale}
                subtotal={subtotal}
                handleIncreaseQuantity={handleIncreaseQuantity}
                handleDecreaseQuantity={handleDecreaseQuantity}
                handleRemoveItem={handleRemoveItem}
                openPaymentModal={openPaymentModal}
                createSaleMutation={createSaleMutation}
                clearSale={handleClearCart}
                onClearSale={handleClearCart}
                onEditItem={openEditItem}
                handleSetQuantity={handleSetQuantity}
                stockWarningKey={stockWarningKey}
                isDemo={isDemo}
            />

            <POSProductTour isProductsLoading={isLoadingProducts} />
        </div>
    );
}