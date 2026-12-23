// src/components/products/ProductFormDialog.jsx
import React from 'react';
import { Button, Input, Label, Dialog, DialogContent, DialogTitle, DialogCloseButton, Select } from '../ui';
import ProductImageSelector from './ProductImageSelector';
import { Tags, TrendingUp } from 'lucide-react';
import { preventEnterReload } from './productCatalogHelpers';

export default function ProductFormDialog({
                                              open,
                                              onOpenChange,
                                              onClose,
                                              canManageCatalog,
                                              editing,
                                              name,
                                              setName,
                                              price,
                                              setPrice,
                                              cost,
                                              setCost,
                                              liveProfitMetrics,
                                              selectedPresetId,
                                              previewImageUrl,
                                              onImageSelection,
                                              category,
                                              setCategory,
                                              mergedCategories,
                                              isAddingCategory,
                                              setIsAddingCategory,
                                              newCategoryName,
                                              setNewCategoryName,
                                              onAddCategory,
                                              barcode,
                                              setBarcode,
                                              trackStock,
                                              setTrackStock,
                                              stock,
                                              setStock,
                                              minStock,
                                              setMinStock,
                                              parentId,
                                              setParentId,
                                              conversionRate,
                                              setConversionRate,
                                              products,
                                              onSave,
                                              isMutating,
                                          }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 sm:max-w-[760px] w-[96vw] sm:w-full overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <div onKeyDown={preventEnterReload}>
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
                        <DialogCloseButton onClick={onClose} />
                    </div>

                    <div className="p-4 sm:p-6 max-h-[74vh] overflow-y-auto modal-scrollbar space-y-5 sm:space-y-6">
                        <div id="tour-prod-modal-visual">
                            <ProductImageSelector
                                value={previewImageUrl}
                                selectedPresetId={selectedPresetId}
                                onChange={onImageSelection}
                                disabled={!canManageCatalog}
                            />
                        </div>

                        <div id="tour-prod-modal-info-pricing" className="space-y-5 sm:space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                        Product Name <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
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
                                                onChange={(e) => {
                                                    const nextCat = e.target.value;
                                                    setCategory(nextCat);
                                                    if (!editing) {
                                                        setTrackStock(nextCat !== 'Refills/Services');
                                                    }
                                                }}
                                                className="h-10 text-xs rounded-xl cursor-pointer"
                                                disabled={!canManageCatalog}
                                            >
                                                {mergedCategories.map((c) => (
                                                    <option key={c} value={c} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                                                        {c}
                                                    </option>
                                                ))}
                                            </Select>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-10 w-10 px-0 rounded-xl shrink-0 cursor-pointer"
                                                onClick={() => setIsAddingCategory((prev) => !prev)}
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
                                            onChange={(e) => setBarcode(e.target.value)}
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
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            className="h-9 text-xs rounded-lg"
                                            disabled={!canManageCatalog}
                                        />
                                        <Button type="button" variant="primary" size="sm" onClick={onAddCategory} className="text-xs px-3 rounded-lg cursor-pointer" disabled={!canManageCatalog}>
                                            Add
                                        </Button>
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
                                            onChange={(e) => setCost(e.target.value)}
                                            placeholder="0.00"
                                            className="h-10 mt-1 font-mono font-bold rounded-xl"
                                            disabled={!canManageCatalog}
                                        />
                                    </div>

                                    <div className="p-3 sm:p-3.5 bg-lime-500/10 dark:bg-lime-950/35 rounded-xl sm:rounded-2xl border border-lime-500/30">
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-[#5f7d00] dark:text-lime-400">
                                            Selling Price (₱) <span className="text-rose-500">*</span>
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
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
                                            onChange={(e) => setTrackStock(e.target.checked)}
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
                                            <Input type="number" value={stock} onChange={(e) => setStock(e.target.value)} disabled={!canManageCatalog} className="h-10 mt-1 font-mono font-bold rounded-xl" />
                                        </div>
                                        <div>
                                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Low Stock Alert Level</Label>
                                            <Input type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} disabled={!canManageCatalog} className="h-10 mt-1 font-mono font-bold rounded-xl" />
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
                                            onChange={(e) => {
                                                const nextParent = e.target.value || null;
                                                setParentId(nextParent);
                                                if (!nextParent) setConversionRate('');
                                            }}
                                            className="h-10 mt-1 text-xs rounded-xl"
                                            disabled={!canManageCatalog}
                                        >
                                            <option value="" className="bg-white dark:bg-slate-900">-- No Parent (Standalone) --</option>
                                            {products
                                                .filter((p) => String(p.id) !== String(editing?.id))
                                                .map((p) => (
                                                    <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">
                                                        {p.name}
                                                    </option>
                                                ))}
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">Units Per Case</Label>
                                        <Input
                                            type="number"
                                            value={conversionRate}
                                            onChange={(e) => setConversionRate(e.target.value)}
                                            disabled={!parentId || !canManageCatalog}
                                            placeholder="e.g. 24"
                                            className="h-10 mt-1 text-xs font-mono text-center rounded-xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div
                        id="tour-prod-modal-footer"
                        className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-end gap-2.5"
                    >
                        <Button variant="outline" type="button" onClick={onClose} disabled={isMutating} className="h-10 px-5 rounded-xl text-xs font-bold cursor-pointer">
                            Cancel
                        </Button>
                        <Button variant="primary" type="button" onClick={onSave} disabled={isMutating || !canManageCatalog} className="h-10 px-6 rounded-xl text-xs font-bold cursor-pointer">
                            {isMutating ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}