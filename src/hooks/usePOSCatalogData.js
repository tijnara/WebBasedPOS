// src/hooks/usePOSCatalogData.js
import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useProducts } from './useProducts';
import { CUSTOMER_SEARCH_LIMIT, DEBOUNCE_DELAY_MS, DEFAULT_ITEMS_PER_PAGE } from '../config/constants';
import { DEMO_HOTKEY_PRODUCTS, DEMO_POS_CUSTOMERS, isBarcodePattern } from '../constants/posDemoData';

export function usePOSCatalogData({
                                      isDemo,
                                      targetStoreId,
                                      searchTerm,
                                      customerSearchTerm,
                                      currentPage,
                                      setCustomerSearchTerm,
                                  }) {
    const itemsPerPage = DEFAULT_ITEMS_PER_PAGE;

    const [categoryFilter, setCategoryFilter] = useState('All');
    const [availableCategories, setAvailableCategories] = useState(['All']);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [debouncedCustomerSearchTerm, setDebouncedCustomerSearchTerm] = useState('');
    const [customerSearchResults, setCustomerSearchResults] = useState([]);
    const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
    const [hotkeyProducts, setHotkeyProducts] = useState({});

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

            normalizedList.forEach((p) => {
                const hk = String(p.hotkey || '').trim();
                if (['1', '2', '3'].includes(hk) && !slotMap[hk]) {
                    slotMap[hk] = p;
                }
            });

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

    const clearCustomerSearch = () => {
        setCustomerSearchTerm('');
        setDebouncedCustomerSearchTerm('');
        setCustomerSearchResults([]);
        setIsSearchingCustomers(false);
    };

    return {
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
    };
}