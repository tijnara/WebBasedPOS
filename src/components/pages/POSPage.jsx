// src/components/pages/POSPage.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { useProducts } from '../../hooks/useProducts';
import { useCreateSale } from '../../hooks/useCreateSale';
import { useCreateCustomer } from '../../hooks/useCustomerMutations';
import { useProductByBarcode } from '../../hooks/useProductByBarcode';
import { logActivity } from '../../hooks/useActivityLogs';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { usePOSModals } from '../../hooks/usePOSModals';
import { usePOSCheckout, getLocalDateString, getLocalTimeString } from '../../hooks/usePOSCheckout';
import { useScanQuota } from '../../hooks/useScanQuota';
import { DEBOUNCE_DELAY_MS, DEFAULT_ITEMS_PER_PAGE } from '../../config/constants';

import POSCart from '../pos/POSCart';
import POSProductGrid from '../pos/POSProductGrid';
import POSProductTour from '../pos/POSProductTour';
import POSTopToolbar from '../pos/POSTopToolbar';
import POSModalsHost from '../pos/POSModalsHost';
import {
    isServiceProduct,
    useDebouncedCustomerSearch,
    useHotkeyProducts
} from '../pos/posPageHelpers';
import { supabase } from '../../lib/supabaseClient';

export default function POSPage() {
    const queryClient = useQueryClient();
    const { data: scanQuota } = useScanQuota();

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
    const itemsPerPage = DEFAULT_ITEMS_PER_PAGE;

    const [categoryFilter, setCategoryFilter] = useState('All');
    const [availableCategories, setAvailableCategories] = useState(['All']);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [customerSearchTerm, setCustomerSearchTerm] = useState('');
    const [stockWarningKey, setStockWarningKey] = useState(null);
    const { user } = useStore();
    const isDemo = Boolean(user?.isDemo);

    const {
        debouncedCustomerSearchTerm,
        customerSearchResults,
        isSearchingCustomers,
        resetCustomerSearch
    } = useDebouncedCustomerSearch(customerSearchTerm);

    const guardLiveAction = useCallback(
        (actionLabel = 'POS changes') => {
            if (isDemo) {
                useStore.getState().addToast({
                    title: 'Demo Mode',
                    description: `${actionLabel} are disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            return true;
        },
        [isDemo]
    );

    const triggerStockWarning = (key) => {
        setStockWarningKey(key);
        setTimeout(() => setStockWarningKey(null), 3000);
    };

    useEffect(() => {
        const fetchCategories = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('category')
                .not('category', 'is', null)
                .eq('is_hidden', false);

            if (!error && data) {
                const uniqueCats = Array.from(new Set(data.map((item) => item.category || 'General')));
                setAvailableCategories(['All', ...uniqueCats.sort()]);
            }
        };
        fetchCategories();
    }, []);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (!/^[0-9]{3,}$/.test(searchTerm)) {
                setDebouncedSearchTerm(searchTerm);
            } else {
                setDebouncedSearchTerm('');
            }
        }, DEBOUNCE_DELAY_MS);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const { data: productsData = { products: [], totalPages: 1 }, isLoading: isProductsRawLoading } = useProducts({
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        page: currentPage,
        itemsPerPage,
        excludeHidden: true
    });
    const isLoadingProducts = Boolean(isProductsRawLoading && !isDemo);
    const products = productsData.products || [];
    const totalPages = productsData.totalPages || 1;

    const isBarcodeScan = /^[0-9]{3,}$/.test(searchTerm.trim());
    const { data: scannedProduct } = useProductByBarcode(isBarcodeScan ? searchTerm.trim() : null);

    const {
        currentSale, addItemToSale, clearSale, getTotalAmount, addToast,
        currentCustomer, setCurrentCustomer, updateCartItem
    } = useStore();

    const handleAdd = useCallback(
        (product) => {
            if (!product) return;
            const itemKey = `${product.id}__${Number(product.price).toFixed(2)}`;
            const currentQtyInCart = currentSale[itemKey]?.quantity || 0;
            const stock = product.stock ?? product.stock_quantity;
            const isService = isServiceProduct(product);

            if (!isService && stock !== null && stock !== undefined && currentQtyInCart + 1 > stock) {
                addToast({
                    title: 'Stock Limit',
                    description: `Cannot add more than the ${stock} available.`,
                    variant: 'warning'
                });
                triggerStockWarning(itemKey);
                return;
            }

            addItemToSale({ ...product, stock }, 1);
        },
        [currentSale, addItemToSale, addToast]
    );

    const handleClearCart = useCallback(() => {
        try {
            if (typeof clearSale === 'function') {
                clearSale();
            }
        } catch (err) {
            console.error('Error invoking clearSale action:', err);
        }

        try {
            useStore.setState({ currentSale: {} });
            localStorage.removeItem('currentSale');
            localStorage.removeItem('pos_cart');
        } catch (err) {
            console.error('Error wiping cart state:', err);
        }

        closeCartDrawer();

        addToast({
            title: 'Cart Cleared',
            description: 'All items removed from current order.',
            variant: 'info'
        });
    }, [clearSale, closeCartDrawer, addToast]);

    const createSaleMutation = useCreateSale();
    const createCustomerMutation = useCreateCustomer();

    const [selectedCustomer, setSelectedCustomer] = useState(currentCustomer);

    const productSearchInputRef = useRef(null);
    const desktopCustomerInputRef = useRef(null);
    const customerPaymentInputRef = useRef(null);

    const [lastCustomer, setLastCustomer] = useState(() => {
        try {
            const stored = localStorage.getItem('lastCustomer');
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        setSelectedCustomer(currentCustomer);
    }, [currentCustomer]);

    const handleSetSelectedCustomer = useCallback(
        (customer) => {
            setSelectedCustomer(customer);
            setCurrentCustomer(customer);
        },
        [setCurrentCustomer]
    );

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
        if (subtotal <= 0 || isNaN(cur) || cur < subtotal) {
            setAmountReceived(subtotal > 0 ? subtotal.toFixed(2) : '');
        }
    }, [subtotal, amountReceived, setAmountReceived]);

    const handleScanResult = (code) => {
        closeScanner();
        setSearchTerm(code);
        addToast({ title: 'Scanned', description: `Searching for code: ${code}`, variant: 'info' });
    };

    useEffect(() => {
        if (scannedProduct) {
            handleAdd(scannedProduct);
            addToast({ title: 'Added', description: `${scannedProduct.name} added to cart.`, variant: 'success' });
            if (!isDemo) {
                logActivity({
                    user,
                    action: 'SCAN',
                    entity_type: 'SALE',
                    description: `Scanned barcode for ${scannedProduct.name} (₱${Number(scannedProduct.price).toFixed(2)}) in POS`
                });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
            setSearchTerm('');
            productSearchInputRef.current?.focus();
        }
    }, [scannedProduct, handleAdd, addToast, user, queryClient, isDemo]);

    const openPaymentModal = useCallback(() => {
        const currentTotal = getTotalAmount();
        if (Object.keys(currentSale).length === 0) {
            addToast({ title: 'Empty Cart', description: 'Add items before proceeding.', variant: 'warning' });
            return;
        }

        const currentTendered = parseFloat(amountReceived);
        if (!amountReceived || isNaN(currentTendered) || currentTendered < currentTotal) {
            setAmountReceived(currentTotal.toFixed(2));
        }
        if (!paymentMethod) {
            setPaymentMethod('Cash');
        }
        setSaleDate(getLocalDateString());
        setSaleTime(getLocalTimeString());

        setCustomerSearchTerm('');
        resetCustomerSearch();

        if (isCartDrawerOpen) {
            closeCartDrawer();
            setTimeout(() => {
                openPaymentModalHandler();
            }, 120);
        } else {
            openPaymentModalHandler();
        }
    }, [
        getTotalAmount, currentSale, addToast, amountReceived, setAmountReceived,
        paymentMethod, setPaymentMethod, setSaleDate, setSaleTime,
        isCartDrawerOpen, closeCartDrawer, openPaymentModalHandler, resetCustomerSearch
    ]);

    const hotkeyProducts = useHotkeyProducts(productsData);

    useEffect(() => {
        const handleKeyDown = (event) => {
            const isTyping =
                ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) ||
                document.activeElement?.isContentEditable;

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
                const idMap = { '1': 30, '2': 3, '3': 2 };
                const productId = idMap[event.key];
                const product = hotkeyProducts[productId];

                if (product) {
                    event.preventDefault();
                    handleAdd(product);
                    addToast({
                        title: 'Quick Add',
                        description: `${product.name} added to cart.`,
                        variant: 'success'
                    });
                }
            }

            if (event.key === 'F3' || (!isTyping && (event.key === 'p' || event.key === 'P'))) {
                event.preventDefault();
                if (!isCustomSaleModalOpen && !isPaymentModalOpen && !isDemo) {
                    openCustomSale();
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
                if (isPaymentModalOpen) {
                    closePaymentModal();
                } else if (isCustomerModalOpen) {
                    closeCustomerModal();
                } else if (isCustomSaleModalOpen) {
                    closeCustomSale();
                } else if (isScannerOpen) {
                    closeScanner();
                } else if (editItemKey) {
                    closeEditItem();
                } else if (isCartDrawerOpen) {
                    closeCartDrawer();
                } else if (customerSearchTerm) {
                    setCustomerSearchTerm('');
                } else {
                    setSearchTerm('');
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        isPaymentModalOpen, isCustomerModalOpen, isCustomSaleModalOpen,
        isScannerOpen, editItemKey, isCartDrawerOpen, isDemo, selectedCustomer,
        customerSearchTerm, openPaymentModal, closePaymentModal, openCustomerModal,
        closeCustomerModal, openCustomSale, closeCustomSale, closeScanner,
        closeEditItem, closeCartDrawer, setSearchTerm, hotkeyProducts,
        handleClearCart, handleAdd, addToast, handleSetSelectedCustomer
    ]);

    const handleIncreaseQuantity = (key) => {
        const item = currentSale[key];
        if (item) {
            const isCustom =
                item.is_custom ||
                item.track_stock === false ||
                String(item.productId || item.id).startsWith('custom_');
            if (isCustom) {
                addItemToSale({ ...item, id: item.productId || item.id, stock: null }, 1);
                return;
            }

            const product = products.find((p) => p.id === item.productId);
            const stock = product ? (product.stock ?? product.stock_quantity) : null;
            const isService = isServiceProduct(product);

            if (product && !isService && stock !== null && item.quantity + 1 > stock) {
                addToast({
                    title: 'Stock Limit',
                    description: `Cannot add more than the ${stock} available.`,
                    variant: 'warning'
                });
                triggerStockWarning(key);
                return;
            }
            addItemToSale({ ...item, id: item.productId, stock }, 1);
        }
    };

    const handleDecreaseQuantity = (key) => {
        const item = currentSale[key];
        if (item) addItemToSale({ ...item, id: item.productId || item.id }, -1);
    };

    const handleRemoveItem = (key) => {
        useStore.getState().removeItemFromSale(key);
    };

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

        const product = products.find((p) => p.id === item.productId);
        const stock = product ? (product.stock ?? product.stock_quantity) : null;
        const isService = isServiceProduct(product);
        let finalQty = qty;

        if (product && !isService && stock !== null && stock !== undefined) {
            if (qty > stock) {
                addToast({
                    title: 'Stock Limit',
                    description: `Cannot add more than the ${stock} available.`,
                    variant: 'warning'
                });
                triggerStockWarning(key);
                finalQty = stock;
            }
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
        setCustomerSearchTerm('');
        resetCustomerSearch();
    };

    const handleAddCustomer = async (name) => {
        if (!guardLiveAction('Creating customers') || !name?.trim()) return;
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
        if (!isDemo) {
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
        }

        setIsScanSalesModalOpen(true);
        if (!isDemo) {
            logActivity({
                user,
                action: 'SCAN',
                entity_type: 'SCAN_LIST',
                description: 'Opened Scan Sales List modal on POS'
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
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
            <style jsx global>{`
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
                <POSTopToolbar
                    productSearchInputRef={productSearchInputRef}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    onCameraClick={handleCameraButtonClick}
                    onOpenScanList={handleOpenScanList}
                    isDemo={isDemo}
                    scanQuota={scanQuota}
                    availableCategories={availableCategories}
                    categoryFilter={categoryFilter}
                    setCategoryFilter={setCategoryFilter}
                    setCurrentPage={setCurrentPage}
                    hotkeyProducts={hotkeyProducts}
                    onQuickAdd={handleAdd}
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
                            openCustomSale={openCustomSale}
                            currentPage={currentPage}
                            totalPages={totalPages}
                            setCurrentPage={setCurrentPage}
                            currentSale={currentSale}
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
                    lastCustomer={lastCustomer}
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

            <POSModalsHost
                isCustomerModalOpen={isCustomerModalOpen}
                closeCustomerModal={closeCustomerModal}
                isCustomSaleModalOpen={isCustomSaleModalOpen}
                closeCustomSale={closeCustomSale}
                isPaymentModalOpen={isPaymentModalOpen}
                closePaymentModal={closePaymentModal}
                isCartDrawerOpen={isCartDrawerOpen}
                openCartDrawer={openCartDrawer}
                closeCartDrawer={closeCartDrawer}
                isScannerOpen={isScannerOpen}
                closeScanner={closeScanner}
                isScanSalesModalOpen={isScanSalesModalOpen}
                setIsScanSalesModalOpen={setIsScanSalesModalOpen}
                editItemKey={editItemKey}
                closeEditItem={closeEditItem}
                isAnyModalOpen={isAnyModalOpen}
                currentSale={currentSale}
                subtotal={subtotal}
                totalQty={totalQty}
                products={products}
                selectedCustomer={selectedCustomer}
                customerSearchTerm={customerSearchTerm}
                setCustomerSearchTerm={setCustomerSearchTerm}
                debouncedCustomerSearchTerm={debouncedCustomerSearchTerm}
                customerSearchResults={customerSearchResults}
                isSearchingCustomers={isSearchingCustomers}
                handleSelectCustomerFromModal={handleSelectCustomerFromModal}
                handleSelectCustomerInPayment={handleSelectCustomerInPayment}
                handleAddCustomer={handleAddCustomer}
                createCustomerMutation={createCustomerMutation}
                lastCustomer={lastCustomer}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                amountReceived={amountReceived}
                setAmountReceived={setAmountReceived}
                saleDate={saleDate}
                setSaleDate={setSaleDate}
                saleTime={saleTime}
                setSaleTime={setSaleTime}
                handleFinalizeSale={handleFinalizeSale}
                createSaleMutation={createSaleMutation}
                customerPaymentInputRef={customerPaymentInputRef}
                handleClearCart={handleClearCart}
                handleIncreaseQuantity={handleIncreaseQuantity}
                handleDecreaseQuantity={handleDecreaseQuantity}
                handleRemoveItem={handleRemoveItem}
                handleSetQuantity={handleSetQuantity}
                openEditItem={openEditItem}
                openPaymentModal={openPaymentModal}
                stockWarningKey={stockWarningKey}
                handleScanResult={handleScanResult}
                addItemToSale={addItemToSale}
                updateCartItem={updateCartItem}
                addToast={addToast}
                user={user}
                isDemo={isDemo}
            />

            <POSProductTour isProductsLoading={isLoadingProducts} />
        </div>
    );
}