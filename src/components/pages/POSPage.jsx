// src/components/pages/POSPage.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { useProducts } from '../../hooks/useProducts';
import { useCreateSale } from '../../hooks/useCreateSale';
import { useCreateCustomer } from '../../hooks/useCustomerMutations';
import { useProductByBarcode } from '../../hooks/useProductByBarcode';
import { logActivity } from '../../hooks/useActivityLogs';
import { Button } from '../ui';
import { usePOSModals } from '../../hooks/usePOSModals';
import { usePOSCheckout, getLocalDateString, getLocalTimeString } from '../../hooks/usePOSCheckout';
import { DEBOUNCE_DELAY_MS, DEFAULT_ITEMS_PER_PAGE, CUSTOMER_SEARCH_LIMIT } from '../../config/constants';

import {
    Search,
    ScanLine,
    Barcode,
    Keyboard,
    ShoppingCart,
    Zap,
    X
} from 'lucide-react';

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
import { supabase } from '../../lib/supabaseClient';

export default function POSPage() {
    const queryClient = useQueryClient();

    // Lock outer page scrolling while on POS split-terminal view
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
    const [debouncedCustomerSearchTerm, setDebouncedCustomerSearchTerm] = useState('');
    const [stockWarningKey, setStockWarningKey] = useState(null);

    const { user } = useStore();
    const isDemo = user?.isDemo;
    const targetStoreId = Number(user?.store_id) || 1;

    const triggerStockWarning = (key) => {
        setStockWarningKey(key);
        setTimeout(() => setStockWarningKey(null), 3000);
    };

    // Multi-tenant scoped category fetch
    useEffect(() => {
        const fetchCategories = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('category')
                .eq('store_id', targetStoreId)
                .not('category', 'is', null)
                .eq('is_hidden', false);

            if (!error && data) {
                const uniqueCats = Array.from(
                    new Set(data.map((item) => item.category || 'General'))
                );
                setAvailableCategories(['All', ...uniqueCats.sort()]);
            }
        };
        fetchCategories();
    }, [targetStoreId, isScanSalesModalOpen]);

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

    useEffect(() => {
        const trimmed = (customerSearchTerm || '').trim();
        if (!trimmed) {
            setDebouncedCustomerSearchTerm('');
            setCustomerSearchResults([]);
            setIsSearchingCustomers(false);
            return;
        }

        setIsSearchingCustomers(true);
        const handler = setTimeout(() => {
            setDebouncedCustomerSearchTerm(trimmed);
        }, 150);

        return () => clearTimeout(handler);
    }, [customerSearchTerm]);

    const { data: productsData = { products: [], totalPages: 1 }, isLoading: isLoadingProducts } = useProducts({
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        page: currentPage,
        itemsPerPage,
        excludeHidden: true
    });
    const products = productsData.products || [];
    const totalPages = productsData.totalPages || 1;

    const isBarcodeScan = /^[0-9]{3,}$/.test(searchTerm.trim());
    const { data: scannedProduct } = useProductByBarcode(isBarcodeScan ? searchTerm.trim() : null);

    const {
        currentSale, addItemToSale, clearSale, getTotalAmount, addToast,
        currentCustomer, setCurrentCustomer, updateCartItem
    } = useStore();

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
    const [customerSearchResults, setCustomerSearchResults] = useState([]);
    const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);

    const productSearchInputRef = useRef(null);
    const desktopCustomerInputRef = useRef(null);
    const customerPaymentInputRef = useRef(null);

    const [lastCustomer, setLastCustomer] = useState(() => {
        try {
            const stored = localStorage.getItem(`lastCustomer_${targetStoreId}`) || localStorage.getItem('lastCustomer');
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        setSelectedCustomer(currentCustomer);
    }, [currentCustomer]);

    const handleSetSelectedCustomer = (customer) => {
        setSelectedCustomer(customer);
        setCurrentCustomer(customer);
    };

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
    }, [subtotal]);

    const handleScanResult = (code) => {
        closeScanner();
        setSearchTerm(code);
        addToast({ title: 'Scanned', description: `Searching for code: ${code}`, variant: 'info' });
    };

    useEffect(() => {
        if (scannedProduct) {
            if (scannedProduct.store_id && Number(scannedProduct.store_id) !== targetStoreId) {
                return;
            }
            handleAdd(scannedProduct);
            addToast({ title: 'Added', description: `${scannedProduct.name} added to cart.`, variant: 'success' });
            logActivity({
                user,
                action: 'SCAN',
                entity_type: 'SALE',
                description: `Scanned barcode for ${scannedProduct.name} (₱${Number(scannedProduct.price).toFixed(2)}) in POS`
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            setSearchTerm('');
            productSearchInputRef.current?.focus();
        }
    }, [scannedProduct, targetStoreId]);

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
        setCustomerSearchResults([]);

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
        isCartDrawerOpen, closeCartDrawer, openPaymentModalHandler
    ]);

    // Multi-Tenant Aware Quick Hotkey Products (Keys '1', '2', '3')
    const [hotkeyItems, setHotkeyItems] = useState([]);

    useEffect(() => {
        let cancelled = false;
        const fetchHotkeys = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('is_hidden', false)
                .order('id', { ascending: true })
                .limit(20);

            if (cancelled || error || !Array.isArray(data) || data.length === 0) {
                if (!cancelled) setHotkeyItems([]);
                return;
            }

            const normalizeProd = (p) => ({
                ...p,
                price: Number(p.price) || 0,
                stock: p.stock_quantity ?? p.stock ?? 0,
            });

            const preferredOrder = [30, 3, 2]
                .map((pid) => data.find((row) => Number(row.id) === pid))
                .filter(Boolean);

            const chosen = preferredOrder.length > 0 ? preferredOrder : data.slice(0, 3);
            setHotkeyItems(
                chosen.slice(0, 3).map((prod, idx) => ({
                    key: String(idx + 1),
                    product: normalizeProd(prod),
                }))
            );
        };

        fetchHotkeys();
        return () => {
            cancelled = true;
        };
    }, [productsData, targetStoreId]);

    const isServiceProduct = (p) => {
        if (!p) return false;
        if (p.is_custom || p.track_stock === false || String(p.id).startsWith('custom_')) return true;
        const cat = (p.category || '').toLowerCase();
        const name = (p.name || '').toLowerCase();
        return cat.includes('refill') || cat.includes('service') || name.startsWith('refill');
    };

    const handleAdd = (product) => {
        if (!product) return;
        const itemKey = `${product.id}__${Number(product.price).toFixed(2)}`;
        const currentQtyInCart = currentSale[itemKey]?.quantity || 0;
        const stock = product.stock ?? product.stock_quantity;
        const isService = isServiceProduct(product);

        if (!isService && stock !== null && stock !== undefined && currentQtyInCart + 1 > stock) {
            addToast({ title: 'Stock Limit', description: `Cannot add more than the ${stock} available.`, variant: 'warning' });
            triggerStockWarning(itemKey);
            return;
        }

        addItemToSale({ ...product, stock }, 1);
    };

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
                const match = hotkeyItems.find((h) => h.key === event.key);
                if (match?.product) {
                    event.preventDefault();
                    handleAdd(match.product);
                    addToast({
                        title: 'Quick Add',
                        description: `${match.product.name} added to cart.`,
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
        closeEditItem, closeCartDrawer, setSearchTerm, hotkeyItems, handleClearCart
    ]);

    // Multi-Tenant Scoped Resilient Customer Search
    useEffect(() => {
        if (!debouncedCustomerSearchTerm) {
            setCustomerSearchResults([]);
            setIsSearchingCustomers(false);
            return;
        }

        let isMounted = true;

        const searchCustomers = async () => {
            setIsSearchingCustomers(true);
            try {
                const term = debouncedCustomerSearchTerm.trim();
                const sanitized = term.replace(/["',()]/g, '');

                const { data, error } = await supabase
                    .from('customers')
                    .select('id, name, phone, address, credit_balance')
                    .eq('store_id', targetStoreId)
                    .or(`name.ilike."*${sanitized}*",phone.ilike."*${sanitized}*",address.ilike."*${sanitized}*"`)
                    .order('name', { ascending: true })
                    .limit(CUSTOMER_SEARCH_LIMIT || 25);

                if (error) {
                    console.warn('Customer search .or() fallback engaged:', error.message);
                    const { data: fallbackData } = await supabase
                        .from('customers')
                        .select('id, name, phone, address, credit_balance')
                        .eq('store_id', targetStoreId)
                        .ilike('name', `%${sanitized}%`)
                        .order('name', { ascending: true })
                        .limit(CUSTOMER_SEARCH_LIMIT || 25);

                    if (isMounted) setCustomerSearchResults(fallbackData || []);
                } else if (isMounted) {
                    setCustomerSearchResults(data || []);
                }
            } catch (err) {
                console.error('Customer search exception:', err);
                if (isMounted) setCustomerSearchResults([]);
            } finally {
                if (isMounted) setIsSearchingCustomers(false);
            }
        };

        searchCustomers();

        return () => {
            isMounted = false;
        };
    }, [debouncedCustomerSearchTerm, targetStoreId]);

    const handleIncreaseQuantity = (key) => {
        const item = currentSale[key];
        if (item) {
            const isCustom = item.is_custom || item.track_stock === false || String(item.productId || item.id).startsWith('custom_');
            if (isCustom) {
                addItemToSale({ ...item, id: item.productId || item.id, stock: null }, 1);
                return;
            }

            const product = products.find(p => p.id === item.productId);
            const stock = product ? (product.stock ?? product.stock_quantity) : null;
            const isService = isServiceProduct(product);

            if (product && !isService && stock !== null && item.quantity + 1 > stock) {
                addToast({ title: 'Stock Limit', description: `Cannot add more than the ${stock} available.`, variant: 'warning' });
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

        const isCustom = item.is_custom || item.track_stock === false || String(item.productId || item.id).startsWith('custom_');
        if (isCustom) {
            updateCartItem(key, { quantity: qty });
            return;
        }

        const product = products.find(p => p.id === item.productId);
        const stock = product ? (product.stock ?? product.stock_quantity) : null;
        const isService = isServiceProduct(product);
        let finalQty = qty;

        if (product && !isService && stock !== null && stock !== undefined) {
            if (qty > stock) {
                addToast({ title: 'Stock Limit', description: `Cannot add more than the ${stock} available.`, variant: 'warning' });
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
        setDebouncedCustomerSearchTerm('');
        setCustomerSearchResults([]);
        setIsSearchingCustomers(false);
    };

    const handleAddCustomer = async (name) => {
        if (!name?.trim()) return;
        try {
            const added = await createCustomerMutation.mutateAsync({ name: name.trim() });
            handleSelectCustomerFromModal(added);
            if (isPaymentModalOpen) handleSelectCustomerInPayment(added);
        } catch (e) {
            addToast({ title: 'Error', description: e.message, variant: 'destructive' });
        }
    };

    const handleCameraButtonClick = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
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
        setIsScanSalesModalOpen(true);
        logActivity({
            user,
            action: 'SCAN',
            entity_type: 'SCAN_LIST',
            description: 'Opened Scan Sales List modal on POS'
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
        <div className="pos-page flex flex-col md:flex-row gap-2.5 h-full max-h-full w-full overflow-hidden p-1.5 md:p-2.5 bg-transparent box-border">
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
                .app:has(.pos-page) > main.main > .container {
                    max-width: 100% !important;
                }
            `}</style>

            {/* --- LEFT PANEL: FROSTED GLASS CATALOG & ACTIONS --- */}
            <div className="flex-1 flex flex-col min-w-0 glass-panel rounded-2xl overflow-hidden relative z-10 h-full max-h-full min-h-0">

                {/* Frosted Top Search & Scanner Action Row */}
                <div
                    id="tour-pos-search-bar"
                    className="p-2.5 sm:p-3 border-b border-white/75 dark:border-white/10 flex items-center gap-2 bg-white/45 dark:bg-slate-900/45 backdrop-blur-xl shrink-0"
                >
                    <div
                        title="POS Terminal"
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                        }}
                        className="hidden sm:flex w-9 h-9 sm:w-10 sm:h-10 rounded-xl border items-center justify-center shrink-0 shadow-2xs"
                    >
                        <ShoppingCart className="w-4 h-4 sm:w-4.5 sm:h-4.5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                    </div>

                    <div className="relative flex-1 flex items-center group min-w-0">
                        <Search
                            className="w-4 h-4 absolute left-3 text-slate-400 transition-colors pointer-events-none z-10"
                        />
                        <input
                            ref={productSearchInputRef}
                            type="text"
                            placeholder="Search product or barcode..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                paddingLeft: '2.25rem',
                                paddingRight: searchTerm ? '4.25rem' : '2.75rem'
                            }}
                            className="w-full h-9 sm:h-10 rounded-xl bg-white/65 dark:bg-slate-900/55 backdrop-blur-md border border-white/85 dark:border-white/12 focus:bg-white/92 dark:focus:bg-slate-900/85 focus:ring-2 transition-all font-medium text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none shadow-2xs"
                        />

                        {searchTerm ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchTerm('');
                                    productSearchInputRef.current?.focus();
                                }}
                                aria-label="Clear search"
                                className="absolute right-8 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors z-10 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        ) : (
                            <kbd className="hidden md:inline-flex items-center justify-center absolute right-9 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-white/75 dark:bg-slate-800/80 border border-white/90 dark:border-white/12 rounded pointer-events-none">
                                /
                            </kbd>
                        )}

                        <button
                            type="button"
                            onClick={handleCameraButtonClick}
                            className="absolute right-1.5 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-white/10 rounded-lg transition-colors outline-none z-10 cursor-pointer"
                            title="Open Camera Scanner"
                        >
                            <ScanLine className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleOpenScanList}
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
                                color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                            }}
                            className="h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl hover:brightness-95 font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                            title="Scan Sales List"
                        >
                            <ScanLine className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            <span>Scan List</span>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCameraButtonClick}
                            className="h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                            title="Scan Barcode"
                        >
                            <Barcode className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--store-accent, #6abf45)' }} />
                            <span>Scan Barcode</span>
                        </Button>
                    </div>
                </div>

                {/* Frosted Category Pill Strip + Desktop Quick-Add Hotkeys */}
                <div
                    id="tour-pos-categories-hotkeys"
                    className="px-2.5 sm:px-3 py-2 border-b border-white/70 dark:border-white/10 flex flex-col gap-2 shrink-0 bg-white/30 dark:bg-slate-900/30 backdrop-blur-md"
                >
                    <div className="category-scroll-container flex items-center gap-1.5 overflow-x-auto w-full">
                        {availableCategories.map((cat) => {
                            const isActive = categoryFilter === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => { setCategoryFilter(cat); setCurrentPage(1); }}
                                    style={
                                        isActive
                                            ? {
                                                background:
                                                    'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
                                                boxShadow:
                                                    '0 6px 14px -3px rgba(var(--store-accent-rgb, 106, 191, 69), 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                                            }
                                            : undefined
                                    }
                                    className={`flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all select-none cursor-pointer ${
                                        isActive
                                            ? 'text-white border border-white/40'
                                            : 'bg-white/60 dark:bg-slate-800/60 backdrop-blur-md border border-white/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-white/85 dark:hover:bg-slate-800/90'
                                    }`}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>

                    {hotkeyItems.length > 0 && (
                        <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar pt-1.5 mt-0.5 border-t border-white/60 dark:border-white/10">
                            <div
                                style={{
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border shrink-0"
                            >
                                <Zap className="w-3 h-3" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                <span
                                    style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                    className="text-[10px] font-black uppercase tracking-wider"
                                >
                                    QUICK
                                </span>
                            </div>

                            {hotkeyItems.map(({ key, product: prod }) => (
                                <button
                                    key={`${prod.id}-${key}`}
                                    type="button"
                                    onClick={() => {
                                        handleAdd(prod);
                                        addToast({ title: 'Quick Add', description: `${prod.name} added.`, variant: 'success' });
                                    }}
                                    className="flex items-center gap-1.5 px-2.5 py-1 bg-white/65 dark:bg-slate-800/65 backdrop-blur-md border border-white/85 dark:border-white/12 hover:bg-white/90 dark:hover:bg-slate-800/90 rounded-lg text-[11px] font-bold text-slate-800 dark:text-slate-100 shadow-2xs transition-all flex-shrink-0 active:scale-95 group cursor-pointer"
                                >
                                    <kbd className="flex min-w-[16px] h-4 items-center justify-center bg-white/80 dark:bg-slate-900/80 border border-slate-300/80 dark:border-white/15 rounded text-[9.5px] text-slate-700 dark:text-slate-200 font-mono font-extrabold">
                                        {key}
                                    </kbd>
                                    <span className="truncate max-w-[130px]">{prod.name}</span>
                                    <span
                                        style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                        className="font-black font-mono"
                                    >
                                        ₱{Number(prod.price).toFixed(2)}
                                    </span>
                                </button>
                            ))}

                            <div className="hidden xl:flex items-center gap-2.5 ml-auto text-[11px] text-slate-600 dark:text-slate-300 font-semibold shrink-0">
                                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold">
                                    <Keyboard className="w-3.5 h-3.5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                    <span>Shortcuts:</span>
                                </span>
                                {[
                                    { k: 'F1', label: 'Search' },
                                    { k: 'F2', label: 'Cust' },
                                    { k: 'F3', label: 'Custom', accent: true },
                                    { k: 'F4', label: 'Pay' },
                                ].map((sc) => (
                                    <span key={sc.k} className="inline-flex items-center gap-1">
                                        <kbd
                                            style={
                                                sc.accent
                                                    ? {
                                                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                                                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                                                    }
                                                    : undefined
                                            }
                                            className={`font-mono font-extrabold px-1.5 py-0.5 rounded text-[9.5px] shadow-2xs border ${
                                                sc.accent
                                                    ? ''
                                                    : 'text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-800/80 border-white/85 dark:border-white/12'
                                            }`}
                                        >
                                            {sc.k}
                                        </kbd>
                                        <span>{sc.label}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* --- Scrollable 3D Product Grid Region --- */}
                <div
                    id="tour-pos-product-grid"
                    className="pos-product-scroll-area menu-scrollbar flex-1 p-2.5 sm:p-3.5 pb-36 md:pb-3.5 bg-transparent relative min-h-0 overflow-y-auto"
                >
                    <POSProductGrid
                        isLoading={isLoadingProducts}
                        products={products}
                        handleAdd={handleAdd}
                        openCustomSale={openCustomSale}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        setCurrentPage={setCurrentPage}
                        currentSale={currentSale}
                    />
                </div>
            </div>

            {/* --- RIGHT PANEL: CURRENT ORDER (Desktop Split View) --- */}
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

            {/* Mobile-Only Customer Selection Modal */}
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
                lastCustomer={lastCustomer}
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
                isOpen={isCustomSaleModalOpen}
                onClose={closeCustomSale}
                products={products}
                onAddItem={(product, quantity, price) => {
                    addItemToSale(product, quantity, price);
                    logActivity({
                        user,
                        action: 'CREATE',
                        entity_type: 'SALE',
                        description: `Added custom POS item: ${product.name} × ${quantity} @ ₱${Number(price).toFixed(2)}`
                    });
                    queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                }}
                isDemo={isDemo}
            />

            {editItemKey && (
                <EditCartItemModal
                    isOpen={!!editItemKey}
                    onClose={closeEditItem}
                    item={currentSale[editItemKey]}
                    onSave={(updatedItem) => {
                        const isCustom = updatedItem.is_custom || updatedItem.track_stock === false || String(updatedItem.productId || updatedItem.id).startsWith('custom_');
                        if (!isCustom) {
                            const product = products.find(p => p.id === updatedItem.productId);
                            const stock = product ? (product.stock ?? product.stock_quantity) : null;
                            const isService = isServiceProduct(product);
                            if (product && !isService && stock !== null && updatedItem.quantity > stock) {
                                addToast({ title: 'Stock Limit', description: `Limited to ${stock} items.`, variant: 'warning' });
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

            <ScanSalesListModal
                isOpen={isScanSalesModalOpen}
                onClose={() => setIsScanSalesModalOpen(false)}
                products={products}
                onSuccess={() => {
                    queryClient.invalidateQueries({ queryKey: ['products'] });
                    queryClient.invalidateQueries({ queryKey: ['sales'] });
                    queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
                    queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                    queryClient.invalidateQueries({ queryKey: ['weekly-growth'] });
                    queryClient.invalidateQueries({ queryKey: ['monthly-growth'] });
                    queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                }}
            />

            {/* Mobile Cart Floating Action Bar */}
            {!isAnyModalOpen && (
                <div id="tour-pos-mobile-cart">
                    <MobileCartBar
                        itemCount={Object.keys(currentSale).length}
                        totalQty={totalQty}
                        subtotal={subtotal}
                        selectedCustomer={selectedCustomer}
                        onOpenCart={openCartDrawer}
                        onDirectCheckout={openPaymentModal}
                        onClearCart={handleClearCart}
                    />
                </div>
            )}

            {/* Mobile Slide-Up Cart Drawer (Full Parity with PC Current Order) */}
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
                lastCustomer={lastCustomer}
                selectedCustomer={selectedCustomer}
                onSelectCustomer={handleSetSelectedCustomer}
                customerSearchTerm={customerSearchTerm}
                setCustomerSearchTerm={setCustomerSearchTerm}
                debouncedCustomerSearchTerm={debouncedCustomerSearchTerm}
                customerSearchResults={customerSearchResults}
                isSearchingCustomers={isSearchingCustomers}
                handleAddCustomer={handleAddCustomer}
                createCustomerMutation={createCustomerMutation}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                amountReceived={amountReceived}
                setAmountReceived={setAmountReceived}
            />

            <POSProductTour isProductsLoading={isLoadingProducts} />
        </div>
    );
}