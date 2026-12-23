// src/components/pages/ProductManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import currency from 'currency.js';
import { Download, Plus, Tags } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { supabase } from '../../lib/supabaseClient';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import { Button } from '../ui';
import { useProducts } from '../../hooks/useProducts';
import {
    useCreateProduct,
    useUpdateProduct,
    useDeleteProduct,
} from '../../hooks/useProductMutations';
import { useProductCatalogCategories } from '../../hooks/useProductCatalogCategories';
import { resolveProduct3DType } from '../pos/Product3DVisual';
import { PH_WRS_3D_PRESETS, exportPresetAsUniformFile } from '../products/ProductImageSelector';
import ProductManagementTour from '../products/ProductManagementTour';
import ProductCatalogKpis from '../products/ProductCatalogKpis';
import ProductCatalogTable from '../products/ProductCatalogTable';
import ProductFormDialog from '../products/ProductFormDialog';
import { isDirectImageUrl, uploadUniformProductFile } from '../products/productCatalogHelpers';

export default function ProductManagementPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);
    const targetStoreId = Number(user?.store_id) || 1;
    const isStoreAdmin = useMemo(() => isSameStoreAdmin(user), [user]);
    const canManageCatalog = !isDemo && isStoreAdmin;

    const {
        data: productsData = { products: [], totalPages: 1, totalCount: 0, summary: null, categories: [] },
        isLoading,
    } = useProducts({
        page: currentPage,
        itemsPerPage,
        searchTerm: debouncedSearchTerm,
        category: categoryFilter,
        excludeHidden: false,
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

    const {
        mergedCategories,
        filterCategories,
        isAddingCategory,
        setIsAddingCategory,
        newCategoryName,
        setNewCategoryName,
        addCategory,
        resetCategoryComposer,
    } = useProductCatalogCategories({
        targetStoreId,
        isDemo,
        apiCategories: productsData.categories,
        products,
        setCategory,
    });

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
        const visible = products.filter((p) => !p.is_hidden).length;
        const hidden = products.filter((p) => p.is_hidden).length;
        const lowStock = products.filter((p) => {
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
        resetCategoryComposer();
        setIsHidden(false);
    };

    const startEdit = (p) => {
        if (isDemo) {
            addToast({ title: 'Demo Mode — Read-Only', description: 'Editing catalog items is disabled in the Demo Sandbox.', variant: 'warning' });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({ title: 'Admin Only', description: 'Only this store owner’s administrator can edit product details and prices.', variant: 'destructive' });
            return;
        }
        const productCategory = p?.category || 'General';
        const inferredTrackStock = typeof p?.track_stock === 'boolean' ? p.track_stock : productCategory !== 'Refills/Services';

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
            const matchedPreset = PH_WRS_3D_PRESETS.find((pr) => pr.id === existingKey);
            setSelectedPresetId(matchedPreset ? matchedPreset.id : null);
        } else {
            setPreviewImageUrl('');
            setSelectedPresetId(null);
        }

        setIsModalOpen(true);
    };

    const openModal = async () => {
        if (isDemo) {
            addToast({ title: 'Demo Mode — Read-Only', description: 'Adding new products is disabled in the Demo Sandbox.', variant: 'warning' });
            return;
        }
        if (!canManageCatalog) {
            addToast({ title: 'Admin Only', description: 'Only this store owner’s administrator can add products.', variant: 'destructive' });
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
            if (!name.trim()) setName(preset.label);
            if (!price && preset.suggestedPrice > 0) setPrice(String(preset.suggestedPrice));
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
            addToast({ title: 'Demo Mode — Read-Only', description: 'No catalog changes or uploads are recorded in Demo Mode.', variant: 'warning' });
            return;
        }
        if (!isSameStoreAdmin(user, editing)) {
            addToast({ title: 'Admin Only', description: 'Only this store owner’s administrator can save product changes.', variant: 'destructive' });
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
                if (uploadedPublicUrl) finalImageUrl = uploadedPublicUrl;
            } else if (!finalImageUrl) {
                finalImageUrl = `3d:${finalIcon3DKey}`;
            }

            const normalizedParentId = parentId ? (Number.isNaN(Number(parentId)) ? parentId : Number(parentId)) : null;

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

            const savedRecord = editing
                ? await updateProduct.mutateAsync({ ...payload, id: editing.id })
                : await createProduct.mutateAsync(payload);

            addToast({
                title: editing ? 'Product Updated' : 'Product Added',
                description: editing ? `${name} has been updated.` : `${name} created and saved to POS.`,
                variant: 'success',
            });

            const targetId = savedRecord?.id || editing?.id;
            if (targetId) {
                await supabase
                    .from('products')
                    .update({ image_url: finalImageUrl, icon_3d_key: finalIcon3DKey })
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
            addToast({ title: 'Demo Mode — Read-Only', description: 'POS visibility cannot be changed in Demo Mode.', variant: 'warning' });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({ title: 'Admin Only', description: 'Only this store owner’s administrator can change POS visibility.', variant: 'destructive' });
            return;
        }
        const newVisibility = !p.is_hidden;
        try {
            await updateProduct.mutateAsync({ id: p.id, is_hidden: newVisibility });
            addToast({
                title: newVisibility ? 'Product Hidden' : 'Product Visible',
                description: `${p.name} is now ${newVisibility ? 'hidden from POS terminal' : 'available in POS'}.`,
                variant: 'success',
            });
        } catch (err) {
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    const remove = async (p) => {
        if (isDemo) {
            addToast({ title: 'Demo Mode — Read-Only', description: 'Deleting products is disabled in Demo Mode.', variant: 'warning' });
            return;
        }
        if (!isSameStoreAdmin(user, p)) {
            addToast({ title: 'Admin Only', description: 'Only this store owner’s administrator can delete products.', variant: 'destructive' });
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
                    variant: 'destructive',
                });
            } else {
                addToast({ title: 'Error', description: e.message || 'Failed to delete product', variant: 'destructive' });
            }
        }
    };

    const handleExportCSV = () => {
        if (isDemo) {
            addToast({ title: 'Demo Mode — Read-Only', description: 'File exports are disabled in the Demo Sandbox so no data or processes are generated.', variant: 'warning' });
            return;
        }
        if (!products.length) return;
        const headers = ['ID', 'Name', 'Barcode', 'Category', 'Price', 'Cost', 'Stock', 'Min_Stock', 'Visual', 'Status'];
        const rows = products.map((p) => [
            p.id,
            `"${(p.name || '').replace(/"/g, '""')}"`,
            p.barcode || '',
            p.category || 'General',
            p.price || 0,
            p.cost ?? p.cost_price ?? 0,
            p.stock ?? p.stock_quantity ?? 0,
            p.minStock ?? p.min_stock_level ?? 5,
            isDirectImageUrl(p.image_url) ? 'Custom/Preset 400x400' : resolveProduct3DType(p),
            p.is_hidden ? 'Hidden' : 'Visible',
        ]);

        const csvString = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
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
                        max-width: 100% !important; width: 100% !important;
                        padding-left: 0 !important; padding-right: 0 !important;
                        margin-left: 0 !important; margin-right: 0 !important;
                    }
                    .app:has(.product-page) .main { padding-left: 0 !important; padding-right: 0 !important; }
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-lime-500/15 dark:bg-lime-400/15 border border-lime-500/30 dark:border-lime-400/25 backdrop-blur-md text-emerald-800 dark:text-lime-400 flex items-center justify-center shrink-0 shadow-xs">
                        <Tags className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Product Management</h1>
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
                        <Button type="button" variant="outline" onClick={handleExportCSV} className="w-full sm:w-auto h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Export CSV</span>
                        </Button>
                    )}
                    {canManageCatalog && (
                        <Button type="button" variant="primary" onClick={openModal} className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer">
                            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
                            <span>Add Product</span>
                        </Button>
                    )}
                </div>
            </div>

            <ProductCatalogKpis kpiMetrics={kpiMetrics} />

            <ProductCatalogTable
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                filterCategories={filterCategories}
                products={products}
                isLoading={isLoading}
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
                user={user}
                isDemo={isDemo}
                onRestock={(p) => router.push(`/inventory?restockProductId=${p.id}`)}
                onToggleHide={toggleHide}
                onEdit={startEdit}
                onDelete={remove}
            />

            <ProductFormDialog
                open={isModalOpen && canManageCatalog}
                onOpenChange={setIsModalOpen}
                onClose={closeModal}
                canManageCatalog={canManageCatalog}
                editing={editing}
                name={name}
                setName={setName}
                price={price}
                setPrice={setPrice}
                cost={cost}
                setCost={setCost}
                liveProfitMetrics={liveProfitMetrics}
                selectedPresetId={selectedPresetId}
                previewImageUrl={previewImageUrl}
                onImageSelection={handleImageSelection}
                category={category}
                setCategory={setCategory}
                mergedCategories={mergedCategories}
                isAddingCategory={isAddingCategory}
                setIsAddingCategory={setIsAddingCategory}
                newCategoryName={newCategoryName}
                setNewCategoryName={setNewCategoryName}
                onAddCategory={addCategory}
                barcode={barcode}
                setBarcode={setBarcode}
                trackStock={trackStock}
                setTrackStock={setTrackStock}
                stock={stock}
                setStock={setStock}
                minStock={minStock}
                setMinStock={setMinStock}
                parentId={parentId}
                setParentId={setParentId}
                conversionRate={conversionRate}
                setConversionRate={setConversionRate}
                products={products}
                onSave={handleSaveClick}
                isMutating={isMutating}
            />

            <ProductManagementTour
                isProductsLoading={isLoading}
                isModalOpen={isModalOpen && canManageCatalog}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}