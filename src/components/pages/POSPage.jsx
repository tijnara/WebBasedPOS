// src/components/pages/POSPage.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { useProducts } from '../../hooks/useProducts';
import { useCreateSale } from '../../hooks/useCreateSale';
import { useCreateCustomer } from '../../hooks/useCustomerMutations';
import { useProductByBarcode } from '../../hooks/useProductByBarcode';
import { logActivity } from '../../hooks/useActivityLogs';
import { Button } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { usePOSModals } from '../../hooks/usePOSModals';
import { usePOSCheckout, getLocalDateString, getLocalTimeString } from '../../hooks/usePOSCheckout';
import { useScanQuota } from '../../hooks/useScanQuota';
import { DEBOUNCE_DELAY_MS, DEFAULT_ITEMS_PER_PAGE, CUSTOMER_SEARCH_LIMIT } from '../../config/constants';

import {
    Search,
    ScanLine,
    Barcode,
    Keyboard,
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
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';
import { supabase } from '../../lib/supabaseClient';

const DEMO_STORE_ID = 900001;

const DEMO_HOTKEY_PRODUCTS = {
    '1': {
        id: 9201,
        store_id: DEMO_STORE_ID,
        name: 'Refill-Walk-in(20)',
        price: 20.0,
        cost: 4.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
    '2': {
        id: 9202,
        store_id: DEMO_STORE_ID,
        name: 'Refill(25)',
        price: 25.0,
        cost: 5.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
    '3': {
        id: 9203,
        store_id: DEMO_STORE_ID,
        name: 'Refill(30)',
        price: 30.0,
        cost: 6.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
};

const DEMO_POS_CUSTOMERS = [
    {
        id: 9301,
        store_id: DEMO_STORE_ID,
        name: 'Sunrise Eatery (Demo)',
        phone: '0900-000-0101',
        address: '12 Sample Market Rd (Demo)',
        credit_balance: 250,
    },
    {
        id: 9302,
        store_id: DEMO_STORE_ID,
        name: 'Greenleaf Bakery (Demo)',
        phone: '0900-000-0102',
        address: '45 Sandbox Ave (Demo)',
        credit_balance: 0,
    },
    {
        id: 9303,
        store_id: DEMO_STORE_ID,
        name: 'Casa Verde Residences (Demo)',
        phone: '0900-000-0103',
        address: 'Blk 4 Lot 8 Sample Subd. (Demo)',
        credit_balance: 150,
    },
];

function isBarcodePattern(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return false;
    return /^(?:[0-9]{3,}|DEMO-[0-9]{3,})$/i.test(trimmed);
}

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
    const itemsPerPage = DEFAULT_ITEMS_PER_PAGE;

    const [categoryFilter, setCategoryFilter] = useState('All');
    const [availableCategories, setAvailableCategories] = useState(['All']);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [customerSearchTerm, setCustomerSearchTerm] = useState('');
    const [debouncedCustomerSearchTerm, setDebouncedCustomerSearchTerm] = useState('');
    const [stockWarningKey, setStockWarningKey] = useState(null);
    const stockWarningTimerRef = useRef(null);

    const triggerStockWarning = useCallback((key) => {
        setStockWarningKey(key);
        if (stockWarningTimerRef.current) {
            clearTimeout(stockWarningTimerRef.current);
        }
        stockWarningTimerRef.current = setTimeout(() => {
            setStockWarningKey(null);
        }, 3000);
    }, []);

    useEffect(() => {
        return () => {
            if (stockWarningTimerRef.current) {
                clearTimeout(stockWarningTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (!isBarcodePattern(searchTerm)) {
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

    const {
        data: productsData = { products: [], totalPages: 1, categories: [] },
        isLoading: isLoadingProducts,
    } = useProducts({
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        page: currentPage,
        itemsPerPage,
        excludeHidden: true,
    });

    const products = useMemo(() => productsData.products || [], [productsData.products]);
    const totalPages = productsData.totalPages || 1;

    // Store-scoped POS categories; strictly in-memory during Demo Mode
    useEffect(() => {
        if (isDemo) {
            const demoCats = Array.isArray(productsData.categories) && productsData.categories.length > 0
                ? [...productsData.categories].sort()
                : ['Bottled Water', 'Containers', 'Ice Cubes/Tubes', 'Refills/Services'];
            setAvailableCategories(['All', ...demoCats]);
            return;
        }

        if (!targetStoreId) {
            setAvailableCategories(['All']);
            return;
        }

        let cancelled = false;
        const fetchCategories = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('category')
                .eq('store_id', targetStoreId)
                .not('category', 'is', null)
                .eq('is_hidden', false);

            if (!cancelled && !error && Array.isArray(data)) {
                const uniqueCats = Array.from(
                    new Set(data.map((item) => (item.category || 'General').trim()).filter(Boolean))
                );
                setAvailableCategories(['All', ...uniqueCats.sort()]);
            }
        };

        fetchCategories();
        return () => {
            cancelled = true;
        };
    }, [isDemo, targetStoreId, productsData.categories]);

    const isBarcodeScan = isBarcodePattern(searchTerm);
    const { data: scannedProduct } = useProductByBarcode(
        isBarcodeScan ? searchTerm.trim() : null
    );

    const isServiceProduct = useCallback((p) => {
        if (!p) return false;
        if (p.is_custom || p.track_stock === false || String(p.id).startsWith('custom_')) {
            return true;
        }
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
            if (typeof clearSale === 'function') {
                clearSale();
            }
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
    const [customerSearchResults, setCustomerSearchResults] = useState([]);
    const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);

    const productSearchInputRef = useRef(null);
    const desktopCustomerInputRef = useRef(null);
    const customerPaymentInputRef = useRef(null);

    const [lastCustomer, setLastCustomer] = useState(null);

    // Strictly tenant-scoped lastCustomer; always null in Demo Mode so real customer names never leak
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
            if (
                parsed &&
                (!parsed.store_id || Number(parsed.store_id) === targetStoreId)
            ) {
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
    const totalQty = Object.values(currentSale).reduce(
        (sum, item) => sum + (item.quantity || 0),
        0
    );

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

    const [hotkeyProducts, setHotkeyProducts] = useState({});

    // Store-scoped 1-2-3 Refill Hotkeys (works across Store #1, multi-tenant stores, and Demo Sandbox)
    useEffect(() => {
        if (isDemo) {
            setHotkeyProducts(DEMO_HOTKEY_PRODUCTS);
            return;
        }

        if (!targetStoreId) {
            setHotkeyProducts({});
            return;
        }

        let cancelled = false;
        const fetchHotkeys = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('is_hidden', false);

            if (cancelled || error || !Array.isArray(data)) return;

            const normalizedList = data.map((p) => ({
                ...p,
                price: Number(p.price) || 0,
                cost: Number(p.cost_price ?? p.cost) || 0,
                stock: p.stock_quantity ?? p.stock ?? 0,
            }));

            const slotMap = {};

            // 1. Explicit hotkey column ('1', '2', '3') if configured on products
            normalizedList.forEach((p) => {
                const hk = String(p.hotkey || '').trim();
                if (['1', '2', '3'].includes(hk) && !slotMap[hk]) {
                    slotMap[hk] = p;
                }
            });

            // 2. Preserve legacy Store #1 exact ID mapping [30 -> '1', 3 -> '2', 2 -> '3']
            if (targetStoreId === 1) {
                const legacyPairs = [
                    ['1', 30],
                    ['2', 3],
                    ['3', 2],
                ];
                legacyPairs.forEach(([slot, legacyId]) => {
                    if (!slotMap[slot]) {
                        const found = normalizedList.find((p) => Number(p.id) === legacyId);
                        if (found) slotMap[slot] = found;
                    }
                });
            }

            // 3. Auto-fill remaining 1-2-3 hotkey slots from this store's own Refill/Service items
            const usedIds = new Set(Object.values(slotMap).map((p) => p.id));
            const refillCandidates = normalizedList
                .filter(
                    (p) =>
                        !usedIds.has(p.id) &&
                        ((p.category || '').toLowerCase().includes('refill') ||
                            (p.name || '').toLowerCase().includes('refill'))
                )
                .sort((a, b) => a.price - b.price || Number(a.id) - Number(b.id));

            ['1', '2', '3'].forEach((slot) => {
                if (!slotMap[slot] && refillCandidates.length > 0) {
                    const nextProd = refillCandidates.shift();
                    if (nextProd) {
                        slotMap[slot] = nextProd;
                        usedIds.add(nextProd.id);
                    }
                }
            });

            setHotkeyProducts(slotMap);
        };

        fetchHotkeys();
        return () => {
            cancelled = true;
        };
    }, [isDemo, targetStoreId, productsData.totalCount]);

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
                if (isPaymentModalOpen) {
                    closePaymentModal();
                } else if (isCustomerModalOpen) {
                    closeCustomerModal();
                } else if (isCustomSaleModalOpen) {
                    closeCustomSale();
                } else if (isScannerOpen) {
                    closeScanner();
                } else if (isScanSalesModalOpen) {
                    setIsScanSalesModalOpen(false);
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
        isScannerOpen, isScanSalesModalOpen, editItemKey, isCartDrawerOpen,
        selectedCustomer, customerSearchTerm, openPaymentModal, closePaymentModal,
        openCustomerModal, closeCustomerModal, handleOpenCustomSale, closeCustomSale,
        closeScanner, closeEditItem, closeCartDrawer, hotkeyProducts,
        handleClearCart, handleAdd, handleSetSelectedCustomer, addToast
    ]);

    // Strictly tenant-scoped customer search; pure in-memory synthetic search during Demo Mode
    useEffect(() => {
        if (!debouncedCustomerSearchTerm) {
            setCustomerSearchResults([]);
            setIsSearchingCustomers(false);
            return;
        }

        if (isDemo) {
            const lower = debouncedCustomerSearchTerm.trim().toLowerCase();
            const matches = DEMO_POS_CUSTOMERS.filter(
                (c) =>
                    c.name.toLowerCase().includes(lower) ||
                    c.phone.toLowerCase().includes(lower) ||
                    c.address.toLowerCase().includes(lower)
            );
            setCustomerSearchResults(matches);
            setIsSearchingCustomers(false);
            return;
        }

        if (!targetStoreId) {
            setCustomerSearchResults([]);
            setIsSearchingCustomers(false);
            return;
        }

        let isMounted = true;

        const searchCustomers = async () => {
            setIsSearchingCustomers(true);
            try {
                const safeTerm = debouncedCustomerSearchTerm
                    .trim()
                    .replace(/[%_\\"',()]/g, '');

                if (!safeTerm) {
                    if (isMounted) setCustomerSearchResults([]);
                    return;
                }

                const { data, error } = await supabase
                    .from('customers')
                    .select('id, store_id, name, phone, address, credit_balance')
                    .eq('store_id', targetStoreId)
                    .or(
                        `name.ilike."%${safeTerm}%",phone.ilike."%${safeTerm}%",address.ilike."%${safeTerm}%"`
                    )
                    .order('name', { ascending: true })
                    .limit(CUSTOMER_SEARCH_LIMIT || 25);

                if (error) {
                    console.warn('Customer search .or() fallback engaged:', error.message);
                    const { data: fallbackData } = await supabase
                        .from('customers')
                        .select('id, store_id, name, phone, address, credit_balance')
                        .eq('store_id', targetStoreId)
                        .ilike('name', `%${safeTerm}%`)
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
    }, [debouncedCustomerSearchTerm, isDemo, targetStoreId]);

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
        const stock = product
            ? (product.stock ?? product.stock_quantity)
            : (item.stock ?? null);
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

    const handleRemoveItem = (key) => {
        removeItemFromSale(key);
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

        const product = products.find((p) => String(p.id) === String(item.productId));
        const stock = product
            ? (product.stock ?? product.stock_quantity)
            : (item.stock ?? null);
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
        setCustomerSearchTerm('');
        setDebouncedCustomerSearchTerm('');
        setCustomerSearchResults([]);
        setIsSearchingCustomers(false);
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
                <div
                    id="tour-pos-search-bar"
                    className="p-2.5 sm:p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#111827] shrink-0"
                >
                    <div className="relative flex-1 flex items-center group min-w-0">
                        <Search className="w-4 h-4 absolute left-3 text-slate-400 group-focus-within:text-emerald-500 transition-colors pointer-events-none z-10" />
                        <input
                            ref={productSearchInputRef}
                            type="text"
                            placeholder="Search product or barcode..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                paddingLeft: '2.25rem',
                                paddingRight: searchTerm ? '4.25rem' : '2.75rem',
                            }}
                            className="w-full h-9 sm:h-10 rounded-xl bg-slate-50 dark:bg-[#1a2333] border border-slate-200 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] dark:focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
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
                            <kbd className="hidden md:inline-flex items-center justify-center absolute right-9 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-slate-400 bg-slate-200/70 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700 rounded pointer-events-none">
                                /
                            </kbd>
                        )}

                        <button
                            type="button"
                            onClick={handleCameraButtonClick}
                            className="absolute right-1.5 p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors outline-none z-10 cursor-pointer"
                            title="Open Camera Scanner"
                        >
                            <ScanLine className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <DailyScanQuotaBadge variant="compact" />

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCameraButtonClick}
                            title="Open Barcode Scanner"
                            aria-label="Open Barcode Scanner"
                            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                        >
                            <Barcode className="w-3.5 h-3.5 text-[#5f7d00] dark:text-lime-400 shrink-0" />
                            <span className="hidden sm:inline">Barcode Scanner</span>
                            <span className="sm:hidden">Barcode</span>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleOpenScanList}
                            className={`h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                isDemo
                                    ? 'bg-slate-100/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                    : scanQuota?.exhaustedByGoogle429
                                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 opacity-75'
                                        : 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50'
                            }`}
                            title={
                                isDemo
                                    ? 'Disabled in Demo Mode (Read-Only)'
                                    : scanQuota
                                        ? `Scan Sales List (${scanQuota.remainingToday}/${scanQuota.dailyLimit} daily uploads left)`
                                        : 'Scan Sales List'
                            }
                        >
                            <ScanLine className="w-3.5 h-3.5 shrink-0" />
                            <span>Scan List</span>
                        </Button>
                    </div>
                </div>

                <div
                    id="tour-pos-categories-hotkeys"
                    className="px-2.5 sm:px-3 py-2 border-b border-slate-100 dark:border-slate-800/90 flex flex-col gap-2 shrink-0 bg-slate-50/50 dark:bg-[#111827]"
                >
                    <div className="category-scroll-container flex items-center gap-1.5 overflow-x-auto w-full">
                        {availableCategories.map((cat) => {
                            const isActive = categoryFilter === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => {
                                        setCategoryFilter(cat);
                                        setCurrentPage(1);
                                    }}
                                    className={`flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all select-none cursor-pointer ${
                                        isActive
                                            ? 'bg-[#8DB600] text-white shadow-2xs'
                                            : 'bg-white dark:bg-[#1a2333] border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>

                    <div className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 border-t border-slate-100 dark:border-slate-800/70">
                        <div className="flex items-center gap-1 pr-1.5 text-slate-400 shrink-0">
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                className="w-3.5 h-3.5 object-contain rounded-xs"
                            />
                            <span className="text-[10px] font-bold uppercase tracking-wider">QUICK</span>
                        </div>

                        {['1', '2', '3'].map((key) => {
                            const prod = hotkeyProducts[key];
                            if (!prod) return null;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => {
                                        handleAdd(prod);
                                        addToast({
                                            title: 'Quick Add',
                                            description: `${prod.name} added.`,
                                            variant: 'success',
                                        });
                                    }}
                                    className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1a2333] border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500/60 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-all flex-shrink-0 active:scale-95 group cursor-pointer"
                                >
                                    <kbd className="flex min-w-[15px] h-4 items-center justify-center bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-[9px] text-slate-600 dark:text-slate-300 font-bold">
                                        {key}
                                    </kbd>
                                    <span className="truncate max-w-[130px]">{prod.name}</span>
                                    <span className="text-[#659000] dark:text-emerald-400 font-black font-mono">
                                        ₱{Number(prod.price).toFixed(2)}
                                    </span>
                                </button>
                            );
                        })}

                        <div className="hidden xl:flex items-center gap-2.5 ml-auto text-[10.5px] text-slate-400 font-medium shrink-0">
                            <span className="flex items-center gap-1">
                                <Keyboard className="w-3 h-3 text-slate-500" />
                                <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">F1</kbd> Search
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">F2</kbd> Cust
                            </span>
                            {!isDemo && (
                                <span className="flex items-center gap-1">
                                    <kbd className="font-mono font-bold text-[#5f7d00] dark:text-emerald-400 bg-lime-100 dark:bg-emerald-950/60 px-1 rounded text-[9px]">F3</kbd> Custom
                                </span>
                            )}
                            <span className="flex items-center gap-1">
                                <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">F4</kbd> Pay
                            </span>
                        </div>
                    </div>
                </div>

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
                            const stock = product
                                ? (product.stock ?? product.stock_quantity)
                                : (currentSale[editItemKey]?.stock ?? null);
                            const isService = product
                                ? isServiceProduct(product)
                                : isServiceProduct(updatedItem);

                            if (
                                !isService &&
                                stock !== null &&
                                stock !== undefined &&
                                updatedItem.quantity > stock
                            ) {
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