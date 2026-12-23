// src/components/pages/InventoryPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import { useProducts } from '../../hooks/useProducts';
import { logActivity } from '../../hooks/useActivityLogs';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import InventoryProductTour from '../inventory/InventoryProductTour';
import BreakBulkSection from '../inventory/BreakBulkSection';
import InventoryKpiGrid from '../inventory/InventoryKpiGrid';
import InventoryStockList from '../inventory/InventoryStockList';
import InventoryAdjustmentDialogs from '../inventory/InventoryAdjustmentDialogs';
import {
    DEMO_STORE_ID,
    isServiceProduct,
    isValidCatalogItem,
    toNumericStaffId,
} from '../inventory/inventoryHelpers';
import { Boxes } from 'lucide-react';

export default function InventoryPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const parsedStoreId = Number(user?.store_id);
    const targetStoreId = isDemo
        ? DEMO_STORE_ID
        : Number.isFinite(parsedStoreId) && parsedStoreId > 0 && parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState('inventory');
    const [statusFilter, setStatusFilter] = useState('all');
    const itemsPerPage = 10;
    const searchInputRef = useRef(null);

    const [restockModal, setRestockModal] = useState({ isOpen: false, product: null, qty: '', expiry: '' });
    const [adjustModal, setAdjustModal] = useState({ isOpen: false, product: null, qty: '', reason: 'damaged' });

    const { restockProductId } = router.query;

    useEffect(() => {
        if (isDemo || !targetStoreId) return;
        let cancelled = false;

        const fetchProductForRestock = async () => {
            if (!restockProductId) return;

            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', restockProductId)
                .eq('store_id', targetStoreId)
                .maybeSingle();

            if (!cancelled && data && !error) {
                setRestockModal({
                    isOpen: true,
                    product: {
                        id: data.id,
                        name: data.name,
                        stock: data.stock_quantity,
                        minStock: data.min_stock_level || data.min_stock || 10,
                    },
                    qty: '',
                    expiry: '',
                });
                router.replace('/inventory', undefined, { shallow: true });
            }
        };

        if (router.isReady && restockProductId) {
            fetchProductForRestock();
        }

        return () => {
            cancelled = true;
        };
    }, [router.isReady, restockProductId, isDemo, targetStoreId, router]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const { data: productsData, refetch, isLoading } = useProducts({
        searchTerm: debouncedSearchTerm,
        page: currentPage,
        itemsPerPage,
        fetchAll: viewMode === 'convert',
    });

    const rawProducts = (productsData?.products || []).filter(isValidCatalogItem);
    const totalPages = productsData?.totalPages || 1;

    const filteredProducts = rawProducts.filter((p) => {
        const isService = isServiceProduct(p);
        if (statusFilter === 'low') return !isService && p.stock <= (p.minStock || 10) && p.stock > 0;
        if (statusFilter === 'out') return !isService && p.stock === 0;
        return true;
    });

    const totalSKUs = rawProducts.length;
    const outOfStockCount = rawProducts.filter((p) => !isServiceProduct(p) && p.stock === 0).length;
    const lowStockCount = rawProducts.filter(
        (p) => !isServiceProduct(p) && p.stock <= (p.minStock || 10) && p.stock > 0
    ).length;
    const healthyStockCount = rawProducts.filter(
        (p) => isServiceProduct(p) || p.stock > (p.minStock || 10)
    ).length;

    const handleConfirmRestock = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Adding stock is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        const { product, qty, expiry } = restockModal;
        const addQty = parseInt(qty, 10);

        if (!product || Number.isNaN(addQty) || addQty <= 0) {
            addToast?.({
                title: 'Invalid Quantity',
                description: 'Enter a valid positive number.',
                variant: 'destructive',
            });
            return;
        }

        const { error: moveError } = await supabase.from('stock_movements').insert({
            store_id: targetStoreId,
            product_id: product.id,
            quantity_change: addQty,
            type: 'restock',
            expiry_date: expiry || null,
            staff_id: toNumericStaffId(user?.id),
        });

        const { error: prodError } = await supabase.rpc('increment_stock', {
            p_product_id: product.id,
            p_quantity: addQty,
        });

        if (!moveError && !prodError) {
            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Restocked +${addQty} units of ${product.name}${expiry ? ` (Expiry: ${expiry})` : ''}`,
            });

            addToast?.({
                title: 'Stock Updated',
                description: `Added ${addQty} units to ${product.name}.`,
                variant: 'success',
            });
            setRestockModal({ isOpen: false, product: null, qty: '', expiry: '' });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            refetch?.();
        } else {
            addToast?.({
                title: 'Error',
                description: 'Failed to record restock.',
                variant: 'destructive',
            });
        }
    };

    const handleConfirmAdjustment = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Adjusting stock is disabled in demo mode.',
                variant: 'warning',
            });
            return;
        }
        const { product, qty, reason } = adjustModal;
        const adjQty = parseInt(qty, 10);

        if (!product || Number.isNaN(adjQty) || adjQty <= 0) {
            addToast?.({
                title: 'Invalid Quantity',
                description: 'Enter a valid positive quantity.',
                variant: 'destructive',
            });
            return;
        }

        if (adjQty > product.stock) {
            addToast?.({
                title: 'Quantity Exceeds Stock',
                description: `Cannot remove more than the current stock (${product.stock}).`,
                variant: 'destructive',
            });
            return;
        }

        const { error: moveError } = await supabase.from('stock_movements').insert({
            store_id: targetStoreId,
            product_id: product.id,
            quantity_change: -adjQty,
            type: reason,
            staff_id: toNumericStaffId(user?.id),
        });

        const { error: prodError } = await supabase.rpc('decrement_stock', {
            p_product_id: product.id,
            p_quantity: adjQty,
        });

        if (!moveError && !prodError) {
            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Adjusted stock for ${product.name}: -${adjQty} units (Reason: ${reason})`,
            });

            addToast?.({
                title: 'Stock Adjusted',
                description: `Deducted ${adjQty} units from ${product.name}.`,
                variant: 'success',
            });
            setAdjustModal({ isOpen: false, product: null, qty: '', reason: 'damaged' });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            refetch?.();
        } else {
            addToast?.({
                title: 'Error',
                description: 'Failed to record adjustment.',
                variant: 'destructive',
            });
        }
    };

    return (
        <div className="inventory-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-6 transition-colors">
            <style>{`
                @media (max-width: 767px) {
                    .app:has(.inventory-page) .main,
                    .app:has(.inventory-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.inventory-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.inventory-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
                .inventory-page .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .inventory-page .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                        }}
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border backdrop-blur-md flex items-center justify-center shrink-0 shadow-xs"
                    >
                        <Boxes className="w-5 h-5 sm:w-5.5 sm:h-5.5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                            Inventory Management
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                            Monitor station levels, record deliveries, and manage stock losses.
                        </p>
                    </div>
                </div>

                <div
                    id="tour-inv-mode-toggle"
                    className="flex bg-white/55 dark:bg-slate-900/55 backdrop-blur-md p-1 rounded-xl w-full sm:w-auto border border-white/80 dark:border-white/12 shadow-xs"
                >
                    <button
                        type="button"
                        onClick={() => {
                            setViewMode('inventory');
                            setSearchTerm('');
                        }}
                        style={
                            viewMode === 'inventory'
                                ? { color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }
                                : undefined
                        }
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            viewMode === 'inventory'
                                ? 'bg-white dark:bg-slate-800 shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        Stock Items
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setViewMode('convert');
                            setSearchTerm('');
                        }}
                        style={
                            viewMode === 'convert'
                                ? { color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }
                                : undefined
                        }
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            viewMode === 'convert'
                                ? 'bg-white dark:bg-slate-800 shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        <Boxes className="w-3.5 h-3.5" />
                        <span>Break Bulk</span>
                    </button>
                </div>
            </div>

            {viewMode === 'inventory' && (
                <InventoryKpiGrid
                    totalSKUs={totalSKUs}
                    healthyStockCount={healthyStockCount}
                    lowStockCount={lowStockCount}
                    outOfStockCount={outOfStockCount}
                />
            )}

            {viewMode === 'convert' && (
                <div id="tour-inv-break-bulk">
                    <BreakBulkSection
                        products={rawProducts}
                        onSuccess={refetch}
                        isDemo={isDemo}
                        targetStoreId={targetStoreId}
                    />
                </div>
            )}

            {viewMode === 'inventory' && (
                <InventoryStockList
                    searchInputRef={searchInputRef}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    filteredProducts={filteredProducts}
                    isLoading={isLoading}
                    isDemo={isDemo}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    setCurrentPage={setCurrentPage}
                    onOpenRestock={(product) =>
                        setRestockModal({ isOpen: true, product, qty: '', expiry: '' })
                    }
                    onOpenAdjust={(product) =>
                        setAdjustModal({ isOpen: true, product, qty: '', reason: 'damaged' })
                    }
                />
            )}

            <InventoryAdjustmentDialogs
                isDemo={isDemo}
                restockModal={restockModal}
                setRestockModal={setRestockModal}
                onConfirmRestock={handleConfirmRestock}
                adjustModal={adjustModal}
                setAdjustModal={setAdjustModal}
                onConfirmAdjustment={handleConfirmAdjustment}
            />

            <InventoryProductTour
                isInventoryLoading={isLoading}
                viewMode={viewMode}
            />
        </div>
    );
}