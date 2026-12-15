// src/components/pages/InventoryPage.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useProducts } from '../../hooks/useProducts';
import { logActivity } from '../../hooks/useActivityLogs';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import InventoryProductTour from '../inventory/InventoryProductTour';
import BreakBulkSection from '../inventory/BreakBulkSection';
import InventoryKpiAndFilterBar from '../inventory/InventoryKpiAndFilterBar';
import InventoryStockList from '../inventory/InventoryStockList';
import InventoryActionModals from '../inventory/InventoryActionModals';
import {
    DEMO_PRODUCTS,
    isServiceProduct,
    isValidCatalogItem
} from '../inventory/inventoryHelpers';
import { useQueryClient } from '@tanstack/react-query';
import { Boxes } from 'lucide-react';

export default function InventoryPage({ isDemo: propIsDemo }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { user, addToast } = useStore();
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState('inventory');
    const [statusFilter, setStatusFilter] = useState('all');
    const itemsPerPage = 10;
    const searchInputRef = useRef(null);

    const [restockModal, setRestockModal] = useState({
        isOpen: false,
        product: null,
        qty: '',
        expiry: ''
    });
    const [adjustModal, setAdjustModal] = useState({
        isOpen: false,
        product: null,
        qty: '',
        reason: 'damaged'
    });

    const { restockProductId } = router.query;

    const handleBlockDemo = useCallback(
        (actionLabel = 'Inventory changes') => {
            addToast({
                title: 'Demo Mode',
                description: `${actionLabel} are disabled in demo mode.`,
                variant: 'warning'
            });
        },
        [addToast]
    );

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    useEffect(() => {
        if (isDemo) return;
        const fetchProductForRestock = async () => {
            if (!restockProductId) return;

            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', restockProductId)
                .single();

            if (data && !error) {
                setRestockModal({
                    isOpen: true,
                    product: {
                        id: data.id,
                        name: data.name,
                        stock: data.stock_quantity,
                        minStock: data.min_stock_level || data.min_stock || 10
                    },
                    qty: '',
                    expiry: ''
                });
                router.replace('/inventory', undefined, { shallow: true });
            }
        };

        if (router.isReady && restockProductId) {
            fetchProductForRestock();
        }
    }, [isDemo, router.isReady, restockProductId, router]);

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

    const { data: productsData, refetch, isLoading: isLiveLoading } = useProducts({
        searchTerm: debouncedSearchTerm,
        page: currentPage,
        itemsPerPage,
        fetchAll: viewMode === 'convert',
        enabled: !isDemo
    });

    const isLoading = Boolean(isLiveLoading && !isDemo);
    const rawProducts = (
        isDemo
            ? DEMO_PRODUCTS.filter((p) => {
                const q = debouncedSearchTerm.trim().toLowerCase();
                if (!q) return true;
                return (
                    p.name?.toLowerCase().includes(q) ||
                    p.barcode?.toLowerCase().includes(q)
                );
            })
            : productsData?.products || []
    ).filter(isValidCatalogItem);
    const totalPages = isDemo ? 1 : productsData?.totalPages || 1;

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
        if (isDemo) {
            handleBlockDemo('Adding stock');
            return;
        }
        const { product, qty, expiry } = restockModal;
        const addQty = parseInt(qty, 10);

        if (!product || isNaN(addQty) || addQty <= 0) {
            addToast({
                title: 'Invalid Quantity',
                description: 'Enter a valid positive number.',
                variant: 'destructive'
            });
            return;
        }

        const { error: moveError } = await supabase.from('stock_movements').insert({
            product_id: product.id,
            quantity_change: addQty,
            type: 'restock',
            expiry_date: expiry || null,
            staff_id: user?.id
        });

        const { error: prodError } = await supabase.rpc('increment_stock', {
            p_product_id: product.id,
            p_quantity: addQty
        });

        if (!moveError && !prodError) {
            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Restocked +${addQty} units of ${product.name}${expiry ? ` (Expiry: ${expiry})` : ''}`
            });

            addToast({
                title: 'Stock Updated',
                description: `Added ${addQty} units to ${product.name}.`,
                variant: 'success'
            });
            setRestockModal({ isOpen: false, product: null, qty: '', expiry: '' });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            refetch();
        } else {
            addToast({
                title: 'Error',
                description: 'Failed to record restock.',
                variant: 'destructive'
            });
        }
    };

    const handleConfirmAdjustment = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isDemo) {
            handleBlockDemo('Adjusting stock');
            return;
        }
        const { product, qty, reason } = adjustModal;
        const adjQty = parseInt(qty, 10);

        if (!product || isNaN(adjQty) || adjQty <= 0) {
            addToast({
                title: 'Invalid Quantity',
                description: 'Enter a valid positive quantity.',
                variant: 'destructive'
            });
            return;
        }

        if (adjQty > product.stock) {
            addToast({
                title: 'Quantity Exceeds Stock',
                description: `Cannot remove more than the current stock (${product.stock}).`,
                variant: 'destructive'
            });
            return;
        }

        const { error: moveError } = await supabase.from('stock_movements').insert({
            product_id: product.id,
            quantity_change: -adjQty,
            type: reason,
            staff_id: user?.id
        });

        const { error: prodError } = await supabase.rpc('decrement_stock', {
            p_product_id: product.id,
            p_quantity: adjQty
        });

        if (!moveError && !prodError) {
            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Adjusted stock for ${product.name}: -${adjQty} units (Reason: ${reason})`
            });

            addToast({
                title: 'Stock Adjusted',
                description: `Deducted ${adjQty} units from ${product.name}.`,
                variant: 'success'
            });
            setAdjustModal({ isOpen: false, product: null, qty: '', reason: 'damaged' });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            refetch();
        } else {
            addToast({
                title: 'Error',
                description: 'Failed to record adjustment.',
                variant: 'destructive'
            });
        }
    };

    return (
        <div className="inventory-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-5 sm:pt-5 sm:pb-32 md:p-6 space-y-2.5 sm:space-y-6 transition-colors">
            <style jsx global>{`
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
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <span>Inventory Management</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                        {isDemo
                            ? 'Viewing sample inventory levels in read-only demo mode.'
                            : 'Monitor station levels, record deliveries, and manage stock losses.'}
                    </p>
                </div>

                <div
                    id="tour-inv-mode-toggle"
                    className="flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl w-full sm:w-auto border border-slate-200/80 dark:border-slate-700/80 shadow-2xs"
                >
                    <button
                        type="button"
                        onClick={() => {
                            setViewMode('inventory');
                            setSearchTerm('');
                        }}
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            viewMode === 'inventory'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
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
                        className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            viewMode === 'convert'
                                ? 'bg-white dark:bg-slate-900 text-[#8DB600] dark:text-lime-400 shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                    >
                        <Boxes className="w-3.5 h-3.5" />
                        <span>Break Bulk</span>
                    </button>
                </div>
            </div>

            {viewMode === 'inventory' && (
                <InventoryKpiAndFilterBar
                    totalSKUs={totalSKUs}
                    healthyStockCount={healthyStockCount}
                    lowStockCount={lowStockCount}
                    outOfStockCount={outOfStockCount}
                    searchInputRef={searchInputRef}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    preventEnterReload={preventEnterReload}
                />
            )}

            {viewMode === 'convert' && (
                <BreakBulkSection
                    products={rawProducts}
                    onSuccess={refetch}
                    isDemo={isDemo}
                    onBlockDemo={handleBlockDemo}
                />
            )}

            {viewMode === 'inventory' && (
                <div className="space-y-2.5 sm:space-y-4">
                    <InventoryStockList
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
                </div>
            )}

            <InventoryActionModals
                restockModal={restockModal}
                setRestockModal={setRestockModal}
                onConfirmRestock={handleConfirmRestock}
                adjustModal={adjustModal}
                setAdjustModal={setAdjustModal}
                onConfirmAdjustment={handleConfirmAdjustment}
                isDemo={isDemo}
                preventEnterReload={preventEnterReload}
            />

            <InventoryProductTour
                isInventoryLoading={isLoading}
                viewMode={viewMode}
            />
        </div>
    );
}