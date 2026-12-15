// src/components/pos/posPageHelpers.js
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { CUSTOMER_SEARCH_LIMIT } from '../../config/constants';

export const isServiceProduct = (p) => {
    if (!p) return false;
    if (p.is_custom || p.track_stock === false || String(p.id).startsWith('custom_')) return true;
    const cat = (p.category || '').toLowerCase();
    const name = (p.name || '').toLowerCase();
    return cat.includes('refill') || cat.includes('service') || name.startsWith('refill');
};

export function useDebouncedCustomerSearch(customerSearchTerm) {
    const [debouncedTerm, setDebouncedTerm] = useState('');
    const [results, setResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const trimmed = (customerSearchTerm || '').trim();
        if (!trimmed) {
            setDebouncedTerm('');
            setResults([]);
            setIsSearching(false);
            return;
        }

        setIsSearching(true);
        const handler = setTimeout(() => {
            setDebouncedTerm(trimmed);
        }, 150);

        return () => clearTimeout(handler);
    }, [customerSearchTerm]);

    useEffect(() => {
        if (!debouncedTerm) {
            setResults([]);
            setIsSearching(false);
            return;
        }

        let isMounted = true;

        const searchCustomers = async () => {
            setIsSearching(true);
            try {
                const term = debouncedTerm.trim();
                const sanitized = term.replace(/["',()]/g, '');

                const { data, error } = await supabase
                    .from('customers')
                    .select('id, name, phone, address, credit_balance')
                    .or(
                        `name.ilike."*${sanitized}*",phone.ilike."*${sanitized}*",address.ilike."*${sanitized}*"`
                    )
                    .order('name', { ascending: true })
                    .limit(CUSTOMER_SEARCH_LIMIT || 25);

                if (error) {
                    console.warn('Customer search .or() fallback engaged:', error.message);
                    const { data: fallbackData } = await supabase
                        .from('customers')
                        .select('id, name, phone, address, credit_balance')
                        .ilike('name', `%${sanitized}%`)
                        .order('name', { ascending: true })
                        .limit(CUSTOMER_SEARCH_LIMIT || 25);

                    if (isMounted) setResults(fallbackData || []);
                } else if (isMounted) {
                    setResults(data || []);
                }
            } catch (err) {
                console.error('Customer search exception:', err);
                if (isMounted) setResults([]);
            } finally {
                if (isMounted) setIsSearching(false);
            }
        };

        searchCustomers();

        return () => {
            isMounted = false;
        };
    }, [debouncedTerm]);

    const resetSearch = () => {
        setDebouncedTerm('');
        setResults([]);
        setIsSearching(false);
    };

    return {
        debouncedCustomerSearchTerm: debouncedTerm,
        customerSearchResults: results,
        isSearchingCustomers: isSearching,
        resetCustomerSearch: resetSearch
    };
}

export function useHotkeyProducts(productsData) {
    const [hotkeyProducts, setHotkeyProducts] = useState({});

    useEffect(() => {
        const fetchHotkeys = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .in('id', [30, 3, 2]);

            if (!error && data) {
                const mapping = {};
                data.forEach((p) => {
                    mapping[p.id] = {
                        ...p,
                        price: Number(p.price) || 0,
                        stock: p.stock_quantity ?? p.stock ?? 0,
                    };
                });
                setHotkeyProducts(mapping);
            }
        };
        fetchHotkeys();
    }, [productsData]);

    return hotkeyProducts;
}