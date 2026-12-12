// src/components/pages/ProductManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { supabase } from '../../lib/supabaseClient';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    Button, Card, CardContent, Table, TableHeader, TableBody, TableRow,
    TableHead, TableCell, ScrollArea, Input, Label, Dialog, DialogContent,
    DialogTitle, DialogCloseButton, Select
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';

import { useProducts } from '../../hooks/useProducts';
import {
    useCreateProduct,
    useUpdateProduct,
    useDeleteProduct
} from '../../hooks/useProductMutations';

import currency from 'currency.js';
import {
    Eye, EyeOff, Download, Plus, Search, X,
    Tags, Boxes, AlertTriangle, CheckCircle2, TrendingUp,
    Pencil, Trash2
} from 'lucide-react';

import Product3DVisual, { resolveProduct3DType } from '../pos/Product3DVisual';
import ProductImageSelector, {
    PH_WRS_3D_PRESETS,
    exportPresetAsUniformFile
} from '../products/ProductImageSelector';
import ProductManagementTour from '../products/ProductManagementTour';

function isDirectImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
        url.startsWith('http://') ||
        url.startsWith('https://') ||
        url.startsWith('data:image/') ||
        url.startsWith('/')
    );
}

function UniformProductThumbnail({ product }) {
    if (isDirectImageUrl(product?.image_url)) {
        return (
            <img
                src={product.image_url}
                alt={product.name || 'Product'}
                className="w-9 h-9 aspect-square object-contain"
            />
        );
    }
    return <Product3DVisual product={product} className="w-9 h-9 aspect-square" />;
}

async function uploadUniformProductFile(file, storeId) {
    if (!file || useStore.getState()?.user?.isDemo) return null;
    const cleanStorePrefix = Number(storeId) > 0 ? `store-${Number(storeId)}` : 'general';
    const fileName = `products/${cleanStorePrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;

    for (const bucket of ['products', 'gallery']) {
        try {
            const { error } = await supabase.storage
                .from(bucket)
                .upload(fileName, file, {
                    contentType: 'image/png',
                    upsert: true
                });

            if (!error) {
                const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
                if (data?.publicUrl) return data.publicUrl;
            }
        } catch {
            // Try next bucket or fall back to normalized data URL
        }
    }
    return null;
}

export default function ProductManagementPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const addToast = useStore(s => s.addToast);
    const user = useStore(s => s.user);
    const isDemo = Boolean(user?.isDemo);
    const targetStoreId = Number(user?.store_id) || 1;
    const isStoreAdmin = useMemo(() => isSameStoreAdmin(user), [user]);
    const canManageCatalog = !isDemo && isStoreAdmin;

    const {
        data: productsData = { products: [], totalPages: 1, totalCount: 0, summary: null, categories: [] },
        isLoading
    } = useProducts({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        excludeHidden: false
    });

    const products = productsData.products || [];
    const totalPages = productsData.totalPages || 1;

    const createProduct = useCreateProduct();
    const updateProduct = useUpdateProduct();
    const deleteProduct = useDeleteProduct();

    const [editing, setEditing] = useState(null);
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [cost, setCost] = useState('0');
    const [selectedPresetId, setSelectedPresetId] = useState('walk-in-refill');
    const [previewImageUrl, setPreviewImageUrl] = useState('');
    const [pendingImageFile, setPendingImageFile] = useState(null);
    const [legacy3DKey, setLegacy3DKey] = useState('refill-25');
    const [saving, setSaving] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [barcode, setBarcode] = useState('');
    const [category, setCategory] = useState('Refills/Services');
    const [stock, setStock] = useState(0);
    const [minStock, setMinStock] = useState(5);
    const [trackStock, setTrackStock] = useState(false);
    const [parentId, setParentId] = useState(null);
    const [conversionRate, setConversionRate] = useState('');
    const [isHidden, setIsHidden] = useState(false);

    const searchInputRef = useRef(null);

    // Tenant-scoped custom categories; strictly empty & ephemeral in Demo Mode so nothing leaks via localStorage
    const customCategoryStorageKey = `pos_custom_categories_${targetStoreId}`;
    const [customCategories, setCustomCategories] = useState([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined' || isDemo) {
            setCustomCategories([]);
            return;
        }
        try {
            const raw = localStorage.getItem(customCategoryStorageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            setCustomCategories(Array.isArray(parsed) ? parsed : []);
        } catch {
            setCustomCategories([]);
        }
    }, [customCategoryStorageKey, isDemo]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchTerm, categoryFilter]);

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

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const liveProfitMetrics = useMemo(() => {
        const sell = parseFloat(price) || 0;
        const buy = parseFloat(cost) || 0;
        const profit = sell - buy;
        const margin = sell > 0 ? ((profit / sell) * 100).toFixed(1) : '0.0';
        return { profit, margin };
    }, [price, cost]);

    const kpiMetrics = useMemo(() => {
        if (productsData.summary) {
            return {
                total: productsData.summary.totalCount,
                visible: productsData.summary.visibleCount,
                hidden: productsData.summary.hiddenCount,
                lowStock: productsData.summary.lowStockCount,
            };
        }
        const total = productsData.totalCount ?? products.length;
        const visible = products.filter(p => !p.is_hidden).length;
        const hidden = products.filter(p => p.is_hidden).length;
        const lowStock = products.filter(p => {
            const isService = p.category === 'Refills/Services' || p.track_stock === false;
            return !isService && Number(p.stock ?? p.stock_quantity ?? 0) <= Number(p.minStock ?? p.min_stock_level ?? 5);
        }).length;
        return { total, visible, hidden, lowStock };
    }, [products, productsData.summary, productsData.totalCount]);

    const applyDefaultPreset = async (presetId = 'walk-in-refill') => {
        if (typeof document === 'undefined') return;
        const { file, dataUrl } = await exportPresetAsUniformFile(presetId);
        setSelectedPresetId(presetId);
        setPreviewImageUrl(dataUrl);
        setPendingImageFile(file);
    };

    const startEdit = (p) => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Editing catalog items is disabled in the Demo Sandbox.',
                variant: 'warning'
            });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can edit product details and prices.',
                variant: 'destructive'
            });
            return;
        }
        const productCategory = p?.category || 'General';
        const inferredTrackStock =
            typeof p?.track_stock === 'boolean'
                ? p.track_stock
                : productCategory !== 'Refills/Services';

        setEditing(p);
        setName(p?.name || '');
        setPrice(p?.price != null ? String(p.price) : '');
        setCost(String(p?.cost ?? p?.cost_price ?? 0));
        setBarcode(p?.barcode || '');
        setCategory(productCategory);
        setStock(Number(p?.stock ?? p?.stock_quantity ?? 0));
        setMinStock(Number(p?.minStock ?? p?.min_stock_level ?? (inferredTrackStock ? 5 : 0)));
        setTrackStock(inferredTrackStock);
        setParentId(p?.parent_product_id || null);
        setConversionRate(p?.parent_product_id && p?.conversion_rate ? String(p.conversion_rate) : '');
        setIsHidden(Boolean(p?.is_hidden));
        setPendingImageFile(null);

        const existingKey = p?.icon_3d_key || resolveProduct3DType(p);
        setLegacy3DKey(existingKey);

        if (isDirectImageUrl(p?.image_url)) {
            setPreviewImageUrl(p.image_url);
            const matchedPreset = PH_WRS_3D_PRESETS.find(pr => pr.id === existingKey);
            setSelectedPresetId(matchedPreset ? matchedPreset.id : null);
        } else {
            setPreviewImageUrl('');
            setSelectedPresetId(null);
        }

        setIsModalOpen(true);
    };

    const openModal = async () => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Adding new products is disabled in the Demo Sandbox.',
                variant: 'warning'
            });
            return;
        }
        if (!canManageCatalog) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can add products.',
                variant: 'destructive'
            });
            return;
        }
        resetForm();
        setIsModalOpen(true);
        await applyDefaultPreset('walk-in-refill');
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    };

    const resetForm = () => {
        setEditing(null);
        setName('');
        setPrice('');
        setCost('0');
        setSelectedPresetId('walk-in-refill');
        setPreviewImageUrl('');
        setPendingImageFile(null);
        setLegacy3DKey('refill-25');
        setBarcode('');
        setCategory('Refills/Services');
        setStock(0);
        setMinStock(5);
        setTrackStock(false);
        setParentId(null);
        setConversionRate('');
        setSaving(false);
        setIsAddingCategory(false);
        setNewCategoryName('');
        setIsHidden(false);
    };

    const handleImageSelection = ({ imageUrl, file, preset, presetId, source }) => {
        if (!source) {
            setSelectedPresetId(null);
            setPreviewImageUrl('');
            setPendingImageFile(null);
            return;
        }

        setSelectedPresetId(presetId || null);
        setPreviewImageUrl(imageUrl || '');
        setPendingImageFile(file || null);

        if (preset && !editing) {
            if (!name.trim()) {
                setName(preset.label);
            }
            if (!price && preset.suggestedPrice > 0) {
                setPrice(String(preset.suggestedPrice));
            }
            if (preset.category) {
                setCategory(preset.category);
                setTrackStock(preset.category !== 'Refills/Services');
            }
        }
    };

    const handleSaveClick = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'No catalog changes or uploads are recorded in Demo Mode.',
                variant: 'warning'
            });
            return;
        }

        if (!isSameStoreAdmin(user, editing)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can save product changes.',
                variant: 'destructive'
            });
            return;
        }

        const parsedPrice = currency(price).value;

        if (!name.trim() || price === '') {
            addToast({ title: 'Missing Information', description: 'Name and Price are required.', variant: 'destructive' });
            return;
        }

        setSaving(true);

        try {
            let finalImageUrl = previewImageUrl || null;
            const finalIcon3DKey = selectedPresetId || (finalImageUrl ? null : legacy3DKey || 'refill-25');

            if (pendingImageFile) {
                const uploadedPublicUrl = await uploadUniformProductFile(pendingImageFile, targetStoreId);
                if (uploadedPublicUrl) {
                    finalImageUrl = uploadedPublicUrl;
                }
            } else if (!finalImageUrl) {
                finalImageUrl = `3d:${finalIcon3DKey}`;
            }

            const normalizedParentId = parentId
                ? (Number.isNaN(Number(parentId)) ? parentId : Number(parentId))
                : null;

            const payload = {
                name: name.trim(),
                price: parsedPrice,
                cost: currency(cost || '0').value,
                image_url: finalImageUrl,
                icon_3d_key: finalIcon3DKey,
                barcode: barcode?.trim() || null,
                stock: trackStock ? Math.max(0, parseInt(stock, 10) || 0) : 0,
                minStock: trackStock ? Math.max(0, parseInt(minStock, 10) || 0) : 0,
                track_stock: trackStock,
                category: category || 'General',
                parent_product_id: normalizedParentId,
                conversion_rate: normalizedParentId && conversionRate ? parseInt(conversionRate, 10) : null,
                is_hidden: isHidden,
            };

            let savedRecord = null;
            if (editing) {
                savedRecord = await updateProduct.mutateAsync({ ...payload, id: editing.id });
                addToast({ title: 'Product Updated', description: `${name} has been updated.`, variant: 'success' });
            } else {
                savedRecord = await createProduct.mutateAsync(payload);
                addToast({ title: 'Product Added', description: `${name} created and saved to POS.`, variant: 'success' });
            }

            const targetId = savedRecord?.id || editing?.id;
            if (targetId) {
                await supabase
                    .from('products')
                    .update({
                        image_url: finalImageUrl,
                        icon_3d_key: finalIcon3DKey
                    })
                    .eq('id', targetId)
                    .eq('store_id', targetStoreId);

                await queryClient.invalidateQueries({ queryKey: ['products'] });
            }

            closeModal();
        } catch (err) {
            addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
        } finally {
            setSaving(false);
        }
    };

    const toggleHide = async (p) => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'POS visibility cannot be changed in Demo Mode.',
                variant: 'warning'
            });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can change POS visibility.',
                variant: 'destructive'
            });
            return;
        }
        const newVisibility = !p.is_hidden;
        try {
            await updateProduct.mutateAsync({ id: p.id, is_hidden: newVisibility });
            addToast({
                title: newVisibility ? 'Product Hidden' : 'Product Visible',
                description: `${p.name} is now ${newVisibility ? 'hidden from POS terminal' : 'available in POS'}.`,
                variant: 'success'
            });
        } catch (err) {
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    const remove = async (p) => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'Deleting products is disabled in Demo Mode.',
                variant: 'warning'
            });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({
                title: 'Admin Only',
                description: 'Only this store owner’s administrator can delete products.',
                variant: 'destructive'
            });
            return;
        }
        if (!confirm(`Are you sure you want to delete ${p.name}?`)) return;
        try {
            await deleteProduct.mutateAsync(p.id);
            addToast({ title: 'Deleted', description: `${p.name} was removed.`, variant: 'success' });
        } catch (e) {
            if (e.code === '23503') {
                addToast({
                    title: 'Cannot Delete Product',
                    description: 'This item is linked to past sales or parent bulk relationships. You can hide it using the Eye icon instead.',
                    variant: 'destructive'
                });
            } else {
                addToast({ title: 'Error', description: e.message || 'Failed to delete product', variant: 'destructive' });
            }
        }
    };

    const handleExportCSV = () => {
        if (isDemo) {
            addToast({
                title: 'Demo Mode — Read-Only',
                description: 'File exports are disabled in the Demo Sandbox so no data or processes are generated.',
                variant: 'warning'
            });
            return;
        }
        if (!products.length) return;
        const headers = ['ID', 'Name', 'Barcode', 'Category', 'Price', 'Cost', 'Stock', 'Min_Stock', 'Visual', 'Status'];
        const rows = products.map(p => [
            p.id,
            `"${(p.name || '').replace(/"/g, '""')}"`,
            p.barcode || '',
            p.category || 'General',
            p.price || 0,
            p.cost ?? p.cost_price ?? 0,
            p.stock ?? p.stock_quantity ?? 0,
            p.minStock ?? p.min_stock_level ?? 5,
            isDirectImageUrl(p.image_url) ? 'Custom/Preset 400x400' : resolveProduct3DType(p),
            p.is_hidden ? 'Hidden' : 'Visible'
        ]);

        const csvString = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `goodledger_catalog_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const categoriesFromProducts = Array.from(
        new Set([
            ...(productsData.categories || []),
            ...(products || []).map(p => (p.category || 'General').trim())
        ])
    ).filter(Boolean);

    const mergedCategories = Array.from(
        new Set([
            'Refills/Services',
            'Containers',
            'Bottled Water',
            'Ice Cubes/Tubes',
            'Accessories',
            'General',
            ...categoriesFromProducts,
            ...(isDemo ? [] : customCategories)
        ])
    );
    const categories = ['All', ...mergedCategories];

    const addCategory = () => {
        if (isDemo) return;
        const cat = (newCategoryName || '').trim();
        if (!cat) return;
        if (!mergedCategories.some(c => c.toLowerCase() === cat.toLowerCase())) {
            const nextCustom = [...customCategories, cat];
            setCustomCategories(nextCustom);
            try {
                localStorage.setItem(customCategoryStorageKey, JSON.stringify(nextCustom));
            } catch {
                // Ignore storage quota errors
            }
        }
        setCategory(cat);
        setIsAddingCategory(false);
        setNewCategoryName('');
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        try {
            const d = new Date(dateStr);
            if (Number.isNaN(d.getTime())) return '—';
            return d.toLocaleDateString('en-US', {
                timeZone: 'Asia/Manila',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        } catch {
            return dateStr;
        }
    };

    const isMutating = createProduct.isPending || updateProduct.isPending || deleteProduct.isPending || saving;

    return (
        <div className="product-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 md:pb-8 space-y-2.5 sm:space-y-6 transition-colors">
            <style>{`
                @media (max-width: 767px) {
                    .app:has(.product-page) .main,
                    .app:has(.product-page) .container {
                        padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)) !important;
                    }
                }
                @media (max-width: 639px) {
                    .app:has(.product-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.product-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            {/* Header & Primary Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-lime-500/15 dark:bg-lime-400/15 border border-lime-500/30 dark:border-lime-400/25 backdrop-blur-md text-emerald-800 dark:text-lime-400 flex items-center justify-center shrink-0 shadow-xs">
                        <Tags className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                            Product Management
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                            {isDemo
                                ? 'Read-only Demo Sandbox — inspect synthetic catalog items, 3D visuals, pricing, and stock alerts.'
                                : isStoreAdmin
                                    ? 'Control refilling services, 3D station visuals, bottle inventory, pricing, and POS availability.'
                                    : 'View store products, prices, inventory levels, and POS availability.'}
                        </p>
                    </div>
                </div>

                <div
                    id="tour-prod-header-actions"
                    className={`grid ${canManageCatalog ? 'grid-cols-2' : 'grid-cols-1'} sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto`}
                >
                    {!isDemo && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleExportCSV}
                            className="w-full sm:w-auto h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Export CSV</span>
                        </Button>
                    )}
                    {canManageCatalog && (
                        <Button
                            type="button"
                            variant="primary"
                            onClick={openModal}
                            className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        >
                            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
                            <span>Add Product</span>
                        </Button>
                    )}
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div id="tour-prod-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Catalog Items</span>
                        <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">{kpiMetrics.total}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/12 dark:bg-lime-400/15 text-emerald-700 dark:text-lime-400 border border-emerald-500/20 dark:border-lime-400/20 flex items-center justify-center shrink-0">
                        <Tags className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Active in POS</span>
                        <span className="text-lg sm:text-xl font-black text-[#8DB600] dark:text-lime-400 block mt-0.5 truncate">{kpiMetrics.visible}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime-500/15 dark:bg-lime-950/50 text-[#8DB600] dark:text-lime-400 border border-lime-500/25 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Hidden Items</span>
                        <span className="text-lg sm:text-xl font-black text-slate-600 dark:text-slate-300 block mt-0.5 truncate">{kpiMetrics.hidden}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-500/10 dark:bg-slate-800 text-slate-500 dark:text-slate-300 border border-slate-400/20 flex items-center justify-center shrink-0">
                        <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider block truncate">Low / Out Stock</span>
                        <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 block mt-0.5 truncate">{kpiMetrics.lowStock}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div
                id="tour-prod-filters"
                className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs"
            >
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 w-full sm:w-auto flex-1 max-w-xl">
                    <div className="relative flex items-center w-full sm:w-72">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                        <Input
                            ref={searchInputRef}
                            type="text"
                            placeholder="Search products by name or barcode... (/)"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            onKeyDown={preventEnterReload}
                            style={{
                                paddingLeft: '2.5rem',
                                paddingRight: searchTerm ? '2.25rem' : '0.875rem'
                            }}
                            className="w-full !pl-10 text-xs sm:text-sm h-9 sm:h-10 rounded-xl"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded-full cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                    <div className="w-full sm:w-48">
                        <Select
                            value={categoryFilter}
                            onChange={e => setCategoryFilter(e.target.value)}
                            className="text-xs sm:text-sm h-9 sm:h-10 rounded-xl dark:[color-scheme:dark] cursor-pointer"
                        >
                            {categories.map(c => <option key={c} value={c} className="bg-white dark:bg-slate-900">{c}</option>)}
                        </Select>
                    </div>
                </div>
            </div>

            {/* Desktop Table View */}
            <div id="tour-prod-desktop-table">
                <Card className="hidden md:block overflow-hidden rounded-2xl">
                    <CardContent className="p-0">
                        <ScrollArea>
                            <Table>
                                <TableHeader>
                                    <TableRow className="text-slate-500 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                                        <TableHead className="w-[32%] px-5 py-3.5">Product &amp; Visual</TableHead>
                                        <TableHead className="px-4 py-3.5">Category</TableHead>
                                        <TableHead className="px-4 py-3.5">Selling Price</TableHead>
                                        <TableHead className="px-4 py-3.5">Inventory</TableHead>
                                        <TableHead className="px-4 py-3.5">POS Status</TableHead>
                                        <TableHead className="px-4 py-3.5">Last Updated</TableHead>
                                        <TableHead className="px-5 py-3.5 text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="divide-y divide-slate-200/50 dark:divide-white/[0.06] text-xs sm:text-sm">
                                    {isLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-8">
                                                <InlineWaterLoader text="Loading catalog..." variant="neon-ring" />
                                            </TableCell>
                                        </TableRow>
                                    ) : products.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-14 text-slate-400">
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <Tags className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No products matching criteria.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        products.map(p => {
                                            const stockCount = Number(p.stock ?? p.stock_quantity ?? 0) || 0;
                                            const minStockCount = Number(p.minStock ?? p.min_stock_level ?? 5) || 0;
                                            const isService = p.category === 'Refills/Services' || p.track_stock === false;
                                            const isOut = !isService && stockCount <= 0;
                                            const isLow = !isService && stockCount > 0 && stockCount <= minStockCount;
                                            const hasPhoto = isDirectImageUrl(p.image_url);
                                            const visualLabel = hasPhoto
                                                ? (p.icon_3d_key ? `3D: ${p.icon_3d_key}` : 'Photo 400×400')
                                                : `3D: ${resolveProduct3DType(p)}`;
                                            const allowProductAdmin = !isDemo && isSameStoreAdmin(user, p);

                                            return (
                                                <tr key={p.id} className={`group transition-colors ${p.is_hidden ? 'opacity-60' : ''}`}>
                                                    <TableCell className="px-5 py-3.5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-11 h-11 aspect-square rounded-xl bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs p-1">
                                                                <UniformProductThumbnail product={p} />
                                                            </div>
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{p.name}</span>
                                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                                    <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-lime-500/12 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-500/25">
                                                                        {visualLabel}
                                                                    </span>
                                                                    {p.barcode && <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{p.barcode}</span>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/60 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10">
                                                            {p.category || 'General'}
                                                        </span>
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5 font-black text-sm text-[#8DB600] dark:text-lime-400 font-mono">
                                                        {currency(p.price || 0, { symbol: '₱' }).format()}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        {isService ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10 px-2.5 py-0.5 rounded-full">
                                                                Service / Unlimited
                                                            </span>
                                                        ) : (
                                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                                                isOut
                                                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25'
                                                                    : isLow
                                                                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                                                                        : 'bg-lime-500/15 text-[#5f7d00] dark:text-lime-400 border border-lime-500/25'
                                                            }`}>
                                                                {stockCount.toLocaleString()} units
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        {p.is_hidden ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-300 bg-slate-500/10 border border-slate-400/25 px-2.5 py-0.5 rounded-full">
                                                                <EyeOff className="w-3 h-3 text-slate-400" /> Hidden
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Visible
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-300 font-medium">
                                                        {formatDate(p.updated_at || p.created_at)}
                                                    </TableCell>

                                                    <TableCell className="px-5 py-3.5 text-right">
                                                        {allowProductAdmin ? (
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => router.push(`/inventory?restockProductId=${p.id}`)}
                                                                    className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-[#8DB600] dark:text-lime-400 hover:bg-lime-500/15 transition-colors cursor-pointer"
                                                                    title="Restock in Inventory"
                                                                >
                                                                    <Boxes className="w-4 h-4" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleHide(p)}
                                                                    className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                                                    title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}
                                                                >
                                                                    {p.is_hidden ? <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400" /> : <Eye className="w-4 h-4" />}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => startEdit(p)}
                                                                    className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/15 transition-colors cursor-pointer"
                                                                    title="Edit Details & Price"
                                                                >
                                                                    <Pencil className="w-4 h-4" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => remove(p)}
                                                                    className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                                                    title="Delete Product"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                                                {isDemo ? 'Demo Read-Only' : 'View only'}
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                </tr>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        <div className="p-3.5 border-t border-slate-200/60 dark:border-white/10 flex justify-end">
                            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Mobile Card View */}
            <div id="tour-prod-mobile-list" className="block md:hidden space-y-2">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading products..." variant="neon-ring" />
                    </div>
                ) : products.length === 0 ? (
                    <div className="text-center text-slate-400 p-6 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <Tags className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p>No products found.</p>
                    </div>
                ) : (
                    products.map(p => {
                        const stockCount = Number(p.stock ?? p.stock_quantity ?? 0) || 0;
                        const minStockCount = Number(p.minStock ?? p.min_stock_level ?? 5) || 0;
                        const isService = p.category === 'Refills/Services' || p.track_stock === false;
                        const isOut = !isService && stockCount <= 0;
                        const isLow = !isService && stockCount > 0 && stockCount <= minStockCount;
                        const allowProductAdmin = !isDemo && isSameStoreAdmin(user, p);

                        return (
                            <div key={p.id} className={`group bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5 ${p.is_hidden ? 'opacity-60' : ''}`}>
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-11 h-11 aspect-square rounded-xl bg-white/60 dark:bg-slate-800/80 border border-white/80 dark:border-white/10 overflow-hidden flex items-center justify-center shrink-0 p-1">
                                        <UniformProductThumbnail product={p} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{p.name}</div>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                            <span className="truncate">{p.category || 'General'}</span>
                                            <span>•</span>
                                            {isService ? (
                                                <span className="text-slate-500 dark:text-slate-300 font-semibold shrink-0">Service</span>
                                            ) : (
                                                <span className={`font-bold shrink-0 ${
                                                    isOut
                                                        ? 'text-rose-600 dark:text-rose-400'
                                                        : isLow
                                                            ? 'text-amber-600 dark:text-amber-400'
                                                            : 'text-[#5f7d00] dark:text-lime-400'
                                                }`}>
                                                    {stockCount.toLocaleString()} units
                                                </span>
                                            )}
                                        </div>
                                        <div className="font-black text-sm text-[#8DB600] dark:text-lime-400 mt-0.5 font-mono">
                                            {currency(p.price || 0, { symbol: '₱' }).format()}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                    {p.is_hidden ? (
                                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 bg-slate-500/10 px-2 py-0.5 rounded-full border border-slate-400/25">
                                            Hidden
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/25">
                                            Visible
                                        </span>
                                    )}
                                    {allowProductAdmin && (
                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/inventory?restockProductId=${p.id}`)}
                                                className="p-1.5 text-[#8DB600] dark:text-lime-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer"
                                                title="Restock"
                                            >
                                                <Boxes className="w-3.5 h-3.5" />
                                            </button>
                                            <button type="button" onClick={() => toggleHide(p)} className="p-1.5 text-slate-500 dark:text-slate-300 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}>
                                                {p.is_hidden ? <EyeOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
                                            </button>
                                            <button type="button" onClick={() => startEdit(p)} className="p-1.5 text-sky-600 dark:text-sky-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title="Edit Details & Price">
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button type="button" onClick={() => remove(p)} className="p-1.5 text-rose-600 dark:text-rose-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title="Delete Product">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
                <div className="pt-1.5">
                    <Pagination currentPage={currentPage} totalPages={totalPages || 1} onPageChange={setCurrentPage} />
                </div>
            </div>

            {/* ADD / EDIT PRODUCT GLASS MODAL (Admin Only) */}
            <Dialog open={isModalOpen && canManageCatalog} onOpenChange={setIsModalOpen}>
                <DialogContent className="p-0 sm:max-w-[760px] w-[96vw] sm:w-full overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <div onKeyDown={preventEnterReload}>
                        {/* Header */}
                        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-lime-500/15 dark:bg-lime-400/15 border border-lime-500/30 text-emerald-800 dark:text-lime-400 flex items-center justify-center shrink-0">
                                    <Tags className="w-4 h-4" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                        {editing ? 'Edit Product Details & Price' : 'Add New Catalog Item'}
                                    </DialogTitle>
                                    <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                                        {editing ? `SKU Item ID: #${editing.id}` : 'Choose a 3D station product preset or upload a photo (uniform 400×400px).'}
                                    </p>
                                </div>
                            </div>
                            <DialogCloseButton onClick={closeModal} />
                        </div>

                        {/* Modal Body */}
                        <div className="p-4 sm:p-6 max-h-[74vh] overflow-y-auto modal-scrollbar space-y-5 sm:space-y-6">
                            <div id="tour-prod-modal-visual">
                                <ProductImageSelector
                                    value={previewImageUrl}
                                    selectedPresetId={selectedPresetId}
                                    onChange={handleImageSelection}
                                    disabled={!canManageCatalog}
                                />
                            </div>

                            <div id="tour-prod-modal-info-pricing" className="space-y-5 sm:space-y-6">
                                <div className="space-y-4">
                                    <div>
                                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Product Name <span className="text-rose-500">*</span></Label>
                                        <Input
                                            value={name}
                                            onChange={e => setName(e.target.value)}
                                            placeholder="e.g. Container (Round) or Refill (25L)"
                                            className="h-10 mt-1 text-sm rounded-xl"
                                            disabled={!canManageCatalog}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Category</Label>
                                            <div className="flex gap-1.5 mt-1">
                                                <Select
                                                    value={category}
                                                    onChange={e => {
                                                        const nextCat = e.target.value;
                                                        setCategory(nextCat);
                                                        if (!editing) {
                                                            setTrackStock(nextCat !== 'Refills/Services');
                                                        }
                                                    }}
                                                    className="h-10 text-xs rounded-xl cursor-pointer"
                                                    disabled={!canManageCatalog}
                                                >
                                                    {mergedCategories.map(c => (
                                                        <option key={c} value={c} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                                                            {c}
                                                        </option>
                                                    ))}
                                                </Select>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="h-10 w-10 px-0 rounded-xl shrink-0 cursor-pointer"
                                                    onClick={() => setIsAddingCategory(prev => !prev)}
                                                    disabled={!canManageCatalog}
                                                >
                                                    +
                                                </Button>
                                            </div>
                                        </div>
                                        <div>
                                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Barcode / SKU</Label>
                                            <Input
                                                value={barcode}
                                                onChange={e => setBarcode(e.target.value)}
                                                placeholder="Scan or enter code"
                                                className="h-10 mt-1 text-xs font-mono rounded-xl"
                                                disabled={!canManageCatalog}
                                            />
                                        </div>
                                    </div>

                                    {isAddingCategory && (
                                        <div className="flex gap-2 p-3 bg-lime-500/10 border border-lime-500/30 rounded-xl">
                                            <Input
                                                placeholder="New Category Name"
                                                value={newCategoryName}
                                                onChange={e => setNewCategoryName(e.target.value)}
                                                className="h-9 text-xs rounded-lg"
                                                disabled={!canManageCatalog}
                                            />
                                            <Button type="button" variant="primary" size="sm" onClick={addCategory} className="text-xs px-3 rounded-lg cursor-pointer" disabled={!canManageCatalog}>Add</Button>
                                        </div>
                                    )}
                                </div>

                                <hr className="border-slate-200/60 dark:border-white/10" />

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-[#8DB600] dark:text-lime-400">Pricing &amp; Profit Margin</h4>
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 flex items-center gap-1">
                                            <TrendingUp className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400" /> Live Margin Calc
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-white/10">
                                            <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Supplier Cost (₱)</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={cost}
                                                onChange={e => setCost(e.target.value)}
                                                placeholder="0.00"
                                                className="h-10 mt-1 font-mono font-bold rounded-xl"
                                                disabled={!canManageCatalog}
                                            />
                                        </div>

                                        <div className="p-3 sm:p-3.5 bg-lime-500/10 dark:bg-lime-950/35 rounded-xl sm:rounded-2xl border border-lime-500/30">
                                            <Label className="text-[10px] font-bold uppercase tracking-wider text-[#5f7d00] dark:text-lime-400">Selling Price (₱) <span className="text-rose-500">*</span></Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={price}
                                                onChange={e => setPrice(e.target.value)}
                                                placeholder="0.00"
                                                className="h-10 mt-1 font-mono font-black text-[#8DB600] dark:text-lime-400 text-base rounded-xl"
                                                disabled={!canManageCatalog}
                                            />
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs">
                                        <span className="text-slate-600 dark:text-slate-300 font-medium">Estimated Gross Profit:</span>
                                        <div className="flex items-center gap-2">
                                            <span className={`font-mono font-bold ${liveProfitMetrics.profit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                ₱{liveProfitMetrics.profit.toFixed(2)}
                                            </span>
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${liveProfitMetrics.profit >= 0 ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30'}`}>
                                                {liveProfitMetrics.margin}% Margin
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-slate-200/60 dark:border-white/10" />

                            <div id="tour-prod-modal-stock-bulk" className="space-y-5 sm:space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">Stock &amp; Tracking Mode</h4>
                                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            <input
                                                type="checkbox"
                                                checked={trackStock}
                                                onChange={e => setTrackStock(e.target.checked)}
                                                disabled={!canManageCatalog}
                                                className="rounded text-[#8DB600] focus:ring-[#8DB600]"
                                            />
                                            <span>Track Physical Stock</span>
                                        </label>
                                    </div>

                                    {trackStock ? (
                                        <div className="grid grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-white/10">
                                            <div>
                                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Starting Stock On-Hand</Label>
                                                <Input
                                                    type="number"
                                                    value={stock}
                                                    onChange={e => setStock(e.target.value)}
                                                    disabled={!canManageCatalog}
                                                    className="h-10 mt-1 font-mono font-bold rounded-xl"
                                                />
                                            </div>
                                            <div>
                                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Low Stock Alert Level</Label>
                                                <Input
                                                    type="number"
                                                    value={minStock}
                                                    onChange={e => setMinStock(e.target.value)}
                                                    className="h-10 mt-1 font-mono font-bold rounded-xl"
                                                    disabled={!canManageCatalog}
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-900 dark:text-sky-300 text-xs">
                                            <strong>Service Mode Selected:</strong> This item (e.g. Walk-in water refill) does not decrement warehouse units upon checkout.
                                        </div>
                                    )}
                                </div>

                                <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-3">
                                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                                        Bulk Pack Relationship (Optional)
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <Label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">Parent Wholesale Pack</Label>
                                            <Select
                                                value={parentId || ''}
                                                onChange={e => {
                                                    const nextParent = e.target.value || null;
                                                    setParentId(nextParent);
                                                    if (!nextParent) setConversionRate('');
                                                }}
                                                className="h-10 mt-1 text-xs rounded-xl"
                                                disabled={!canManageCatalog}
                                            >
                                                <option value="" className="bg-white dark:bg-slate-900">-- No Parent (Standalone) --</option>
                                                {products.filter(p => String(p.id) !== String(editing?.id)).map(p => (
                                                    <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">{p.name}</option>
                                                ))}
                                            </Select>
                                        </div>
                                        <div>
                                            <Label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">Units Per Case</Label>
                                            <Input
                                                type="number"
                                                value={conversionRate}
                                                onChange={e => setConversionRate(e.target.value)}
                                                disabled={!parentId || !canManageCatalog}
                                                placeholder="e.g. 24"
                                                className="h-10 mt-1 text-xs font-mono text-center rounded-xl"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div
                            id="tour-prod-modal-footer"
                            className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-end gap-2.5"
                        >
                            <Button
                                variant="outline"
                                type="button"
                                onClick={closeModal}
                                disabled={isMutating}
                                className="h-10 px-5 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                type="button"
                                onClick={handleSaveClick}
                                disabled={isMutating || !canManageCatalog}
                                className="h-10 px-6 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                {isMutating ? 'Saving...' : (editing ? 'Update Product' : 'Create Product')}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            <ProductManagementTour
                isProductsLoading={isLoading}
                isModalOpen={isModalOpen && canManageCatalog}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}