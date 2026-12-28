// src/components/pages/ProductManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useStore } from '../../store/useStore';
import { supabase } from '../../lib/supabaseClient';
import { Button } from '../ui';

import { useProducts } from '../../hooks/useProducts';
import {
    useCreateProduct,
    useUpdateProduct,
    useDeleteProduct
} from '../../hooks/useProductMutations';

import currency from 'currency.js';
import { Download, Plus } from 'lucide-react';

import { resolveProduct3DType } from '../pos/Product3DVisual';
import {
    PH_WRS_3D_PRESETS,
    exportPresetAsUniformFile
} from '../products/ProductImageSelector';
import ProductManagementTour from '../products/ProductManagementTour';
import ProductKpiAndFilterBar from '../products/ProductKpiAndFilterBar';
import ProductCatalogList from '../products/ProductCatalogList';
import ProductFormModal from '../products/ProductFormModal';
import {
    isDirectImageUrl,
    uploadUniformProductFile,
    exportProductsCsv
} from '../products/productManagementHelpers';
import { canUserEditOrDeleteRecords } from '../../utils/rolePermissions';

export default function ProductManagementPage({ isDemo: propIsDemo }) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);
    const canEditDeleteRecords = canUserEditOrDeleteRecords(user);

    const { data: productsData = { products: [], totalPages: 1 }, isLoading: isLiveLoading } = useProducts({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        isHidden: true
    });
    const isLoading = Boolean(isLiveLoading && !isDemo);

    const products = productsData.products || [];
    const totalPages = productsData.totalPages || 1;

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin) return true;
        const role = String(user.role?.name || user.role || user.position || user.user_type || '')
            .toLowerCase()
            .trim();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager'].some((k) => role.includes(k));
    }, [user]);

    const guardLiveMutation = useCallback(
        (actionLabel = 'Product changes') => {
            if (isDemo) {
                addToast({
                    title: 'Demo Mode',
                    description: `${actionLabel} are disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            if (!isAdmin) {
                addToast({
                    title: 'Access Denied',
                    description: 'Administrator privileges are required.',
                    variant: 'destructive'
                });
                return false;
            }
            return true;
        },
        [isDemo, isAdmin, addToast]
    );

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

    const [customCategories, setCustomCategories] = useState(() => {
        if (typeof window === 'undefined') return [];
        try {
            return JSON.parse(localStorage.getItem('pos_custom_categories') || '[]');
        } catch {
            return [];
        }
    });
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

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
        const margin = sell > 0 ? ((profit / sell) * 100).toFixed(1) : 0;
        return { profit, margin };
    }, [price, cost]);

    const kpiMetrics = useMemo(() => {
        const total = productsData.totalCount ?? products.length;
        const visible = products.filter((p) => !p.is_hidden).length;
        const hidden = products.filter((p) => p.is_hidden).length;
        const lowStock = products.filter((p) => {
            const isService = p.category === 'Refills/Services' || p.track_stock === false;
            return !isService && Number(p.stock || 0) <= Number(p.minStock || 5);
        }).length;
        return { total, visible, hidden, lowStock };
    }, [products, productsData.totalCount]);

    const applyDefaultPreset = async (presetId = 'walk-in-refill') => {
        if (typeof document === 'undefined') return;
        const { file, dataUrl } = await exportPresetAsUniformFile(presetId);
        setSelectedPresetId(presetId);
        setPreviewImageUrl(dataUrl);
        setPendingImageFile(file);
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

    const startEdit = (p) => {
        if (!guardLiveMutation('Editing products')) return;
        setEditing(p);
        setName(p?.name || '');
        setPrice(p?.price != null ? String(p.price) : '');
        setCost(String(p?.cost ?? 0));
        setBarcode(p?.barcode || '');
        setCategory(p?.category || 'General');
        setStock(Number(p?.stock ?? 0));
        setMinStock(Number(p?.minStock ?? 5));
        setTrackStock(p?.track_stock !== false);
        setParentId(p?.parent_product_id || null);
        setConversionRate(p?.conversion_rate ? String(p.conversion_rate) : '');
        setIsHidden(p?.is_hidden || false);
        setPendingImageFile(null);

        const existingKey = p?.icon_3d_key || resolveProduct3DType(p);
        setLegacy3DKey(existingKey);

        if (isDirectImageUrl(p?.image_url)) {
            setPreviewImageUrl(p.image_url);
            const matchedPreset = PH_WRS_3D_PRESETS.find((pr) => pr.id === existingKey);
            setSelectedPresetId(matchedPreset ? matchedPreset.id : null);
        } else {
            setPreviewImageUrl('');
            setSelectedPresetId(null);
        }

        setIsModalOpen(true);
    };

    const openModal = async () => {
        if (!guardLiveMutation('Adding products')) return;
        resetForm();
        setIsModalOpen(true);
        await applyDefaultPreset('walk-in-refill');
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    };

    const handleImageSelection = ({ imageUrl, file, preset, presetId, source }) => {
        if (isDemo) return;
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
        if (!guardLiveMutation('Saving products')) return;

        const parsedPrice = currency(price).value;

        if (!name.trim() || !price) {
            addToast({
                title: 'Missing Information',
                description: 'Name and Price are required.',
                variant: 'destructive'
            });
            return;
        }

        setSaving(true);

        try {
            let finalImageUrl = previewImageUrl || null;
            const finalIcon3DKey =
                selectedPresetId || (finalImageUrl ? null : legacy3DKey || 'refill-25');

            if (pendingImageFile) {
                const uploadedPublicUrl = await uploadUniformProductFile(pendingImageFile);
                if (uploadedPublicUrl) {
                    finalImageUrl = uploadedPublicUrl;
                }
            } else if (!finalImageUrl) {
                finalImageUrl = `3d:${finalIcon3DKey}`;
            }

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
                parent_product_id: parentId,
                conversion_rate: conversionRate ? parseInt(conversionRate, 10) : null,
                is_hidden: isHidden,
            };

            let savedRecord = null;
            if (editing) {
                savedRecord = await updateProduct.mutateAsync({ ...payload, id: editing.id });
                addToast({
                    title: 'Product Updated',
                    description: `${name} has been updated.`,
                    variant: 'success'
                });
            } else {
                savedRecord = await createProduct.mutateAsync(payload);
                addToast({
                    title: 'Product Added',
                    description: `${name} created and saved to POS.`,
                    variant: 'success'
                });
            }

            const targetId = savedRecord?.id || editing?.id;
            if (!isDemo && targetId) {
                await supabase
                    .from('products')
                    .update({
                        image_url: finalImageUrl,
                        icon_3d_key: finalIcon3DKey
                    })
                    .eq('id', targetId);
            }

            closeModal();
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
            }
        } finally {
            setSaving(false);
        }
    };

    const toggleHide = async (p) => {
        if (!guardLiveMutation('Updating product visibility')) return;
        const newVisibility = !p.is_hidden;
        try {
            await updateProduct.mutateAsync({ id: p.id, is_hidden: newVisibility });
            addToast({
                title: newVisibility ? 'Product Hidden' : 'Product Visible',
                description: `${p.name} is now ${
                    newVisibility ? 'hidden from POS terminal' : 'available in POS'
                }.`,
                variant: 'success'
            });
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                addToast({ title: 'Error', description: err.message, variant: 'destructive' });
            }
        }
    };

    const remove = async (p) => {
        if (!guardLiveMutation('Deleting products')) return;
        if (!confirm(`Are you sure you want to delete ${p.name}?`)) return;
        try {
            await deleteProduct.mutateAsync(p.id);
            addToast({ title: 'Deleted', description: `${p.name} was removed.`, variant: 'success' });
        } catch (e) {
            if (e.message?.includes('Demo Mode')) return;
            if (e.code === '23503') {
                addToast({
                    title: 'Cannot Delete Product',
                    description:
                        'This item is linked to past sales or parent bulk relationships. You can hide it using the Eye icon instead.',
                    variant: 'destructive'
                });
            } else {
                addToast({
                    title: 'Error',
                    description: e.message || 'Failed to delete product',
                    variant: 'destructive'
                });
            }
        }
    };

    const categoriesFromProducts = Array.from(
        new Set((products || []).map((p) => (p.category || 'General').trim()))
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
            ...customCategories
        ])
    );
    const categories = ['All', ...mergedCategories];

    const addCategory = () => {
        if (!guardLiveMutation('Adding categories')) return;
        const cat = (newCategoryName || '').trim();
        if (!cat) return;
        if (!mergedCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
            setCustomCategories((prev) => [...prev, cat]);
            try {
                localStorage.setItem(
                    'pos_custom_categories',
                    JSON.stringify([...customCategories, cat])
                );
            } catch {}
        }
        setCategory(cat);
        setIsAddingCategory(false);
        setNewCategoryName('');
    };

    const isMutating =
        createProduct.isPending || updateProduct.isPending || deleteProduct.isPending || saving;

    return (
        <div className="product-page w-full max-w-7xl mx-auto px-1.5 pt-2 pb-32 sm:px-6 sm:pt-6 sm:pb-32 md:pb-8 space-y-2.5 sm:space-y-6 transition-colors">
            <style jsx global>{`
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

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <span>Product Management</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isDemo
                            ? 'Viewing catalog items in read-only demo mode.'
                            : 'Control refilling services, 3D station visuals, bottle inventory, and POS availability.'}
                    </p>
                </div>

                <div
                    id="tour-prod-header-actions"
                    className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto"
                >
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => exportProductsCsv(products)}
                        className="w-full sm:w-auto h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Export CSV</span>
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        onClick={openModal}
                        className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        disabled={isDemo || !isAdmin}
                    >
                        <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
                        <span>Add Product</span>
                    </Button>
                </div>
            </div>

            <ProductKpiAndFilterBar
                kpiMetrics={kpiMetrics}
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                categories={categories}
                preventEnterReload={preventEnterReload}
            />

            <ProductCatalogList
                products={products}
                isLoading={isLoading}
                isDemo={isDemo}
                isAdmin={isAdmin}
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
                onRestock={(p) => {
                    if (!guardLiveMutation('Restocking products')) return;
                    router.push(`/inventory?restockProductId=${p.id}`);
                }}
                onToggleHide={toggleHide}
                onEdit={canEditDeleteRecords ? startEdit : undefined}
                onDelete={canEditDeleteRecords ? remove : undefined}
                canEditDeleteRecords={canEditDeleteRecords}
            />

            <ProductFormModal
                isOpen={isModalOpen}
                onOpenChange={setIsModalOpen}
                onClose={closeModal}
                editing={editing}
                previewImageUrl={previewImageUrl}
                selectedPresetId={selectedPresetId}
                onImageSelection={handleImageSelection}
                name={name}
                setName={setName}
                category={category}
                setCategory={setCategory}
                setTrackStock={setTrackStock}
                mergedCategories={mergedCategories}
                isAddingCategory={isAddingCategory}
                setIsAddingCategory={setIsAddingCategory}
                newCategoryName={newCategoryName}
                setNewCategoryName={setNewCategoryName}
                onAddCategory={addCategory}
                barcode={barcode}
                setBarcode={setBarcode}
                cost={cost}
                setCost={setCost}
                price={price}
                setPrice={setPrice}
                liveProfitMetrics={liveProfitMetrics}
                trackStock={trackStock}
                stock={stock}
                setStock={setStock}
                minStock={minStock}
                setMinStock={setMinStock}
                parentId={parentId}
                setParentId={setParentId}
                conversionRate={conversionRate}
                setConversionRate={setConversionRate}
                products={products}
                isDemo={isDemo}
                isAdmin={isAdmin}
                isMutating={isMutating}
                onSave={handleSaveClick}
                preventEnterReload={preventEnterReload}
            />

            <ProductManagementTour
                isProductsLoading={isLoading}
                isModalOpen={isModalOpen}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}