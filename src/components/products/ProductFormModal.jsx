// src/components/products/ProductFormModal.jsx
import React from 'react';
import {
    Button,
    Input,
    Label,
    Dialog,
    DialogContent,
    DialogTitle,
    DialogCloseButton,
    Select
} from '../ui';
import { TrendingUp } from 'lucide-react';
import ProductImageSelector from './ProductImageSelector';

export default function ProductFormModal({
                                             isOpen,
                                             onOpenChange,
                                             onClose,
                                             editing,
                                             previewImageUrl,
                                             selectedPresetId,
                                             onImageSelection,
                                             name,
                                             setName,
                                             category,
                                             setCategory,
                                             setTrackStock,
                                             mergedCategories,
                                             isAddingCategory,
                                             setIsAddingCategory,
                                             newCategoryName,
                                             setNewCategoryName,
                                             onAddCategory,
                                             barcode,
                                             setBarcode,
                                             cost,
                                             setCost,
                                             price,
                                             setPrice,
                                             liveProfitMetrics,
                                             trackStock,
                                             stock,
                                             setStock,
                                             minStock,
                                             setMinStock,
                                             parentId,
                                             setParentId,
                                             conversionRate,
                                             setConversionRate,
                                             products,
                                             isDemo,
                                             isAdmin,
                                             isMutating,
                                             onSave,
                                             preventEnterReload
                                         }) {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 sm:max-w-[760px] w-[96vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <div onKeyDown={preventEnterReload}>
                    <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/95 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                {editing ? 'Edit Product Details' : 'Add New Inventory Item'}
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {editing
                                    ? `SKU Item ID: #${editing.id}`
                                    : 'Choose a 3D station product preset or upload a photo (uniform 400×400px).'}
                            </p>
                        </div>
                        <DialogCloseButton
                            type="button"
                            onClick={onClose}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full cursor-pointer"
                        />
                    </div>

                    <div className="p-4 sm:p-6 max-h-[76vh] overflow-y-auto space-y-5 sm:space-y-6 bg-white dark:bg-slate-900">
                        <div id="tour-prod-modal-visual">
                            <ProductImageSelector
                                value={previewImageUrl}
                                selectedPresetId={selectedPresetId}
                                onChange={onImageSelection}
                                disabled={isDemo}
                            />
                        </div>

                        <div id="tour-prod-modal-info-pricing" className="space-y-5 sm:space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Product Name <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="e.g. Container (Round) or Refill (25L)"
                                        className="h-10 mt-1 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] dark:focus:border-lime-500"
                                        disabled={isDemo}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                            Category
                                        </Label>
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
                                                className="h-10 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
                                                disabled={isDemo}
                                            >
                                                {mergedCategories.map((c) => (
                                                    <option
                                                        key={c}
                                                        value={c}
                                                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                    >
                                                        {c}
                                                    </option>
                                                ))}
                                            </Select>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-10 w-10 px-0 rounded-xl shrink-0 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                                onClick={() => setIsAddingCategory((prev) => !prev)}
                                                disabled={isDemo}
                                            >
                                                +
                                            </Button>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                            Barcode / SKU
                                        </Label>
                                        <Input
                                            value={barcode}
                                            onChange={(e) => setBarcode(e.target.value)}
                                            placeholder="Scan or enter code"
                                            className="h-10 mt-1 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900"
                                            disabled={isDemo}
                                        />
                                    </div>
                                </div>

                                {isAddingCategory && (
                                    <div className="flex gap-2 p-3 bg-lime-50/60 dark:bg-lime-950/30 border border-lime-200 dark:border-lime-900/60 rounded-xl">
                                        <Input
                                            placeholder="New Category Name"
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            className="bg-white dark:bg-slate-900 h-9 text-xs rounded-lg border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                            disabled={isDemo}
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={onAddCategory}
                                            className="bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs px-3 rounded-lg cursor-pointer"
                                            disabled={isDemo}
                                        >
                                            Add
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <hr className="border-slate-100 dark:border-slate-800" />

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-black uppercase tracking-wider text-[#8DB600] dark:text-lime-400">
                                        Pricing &amp; Profit Margin
                                    </h4>
                                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <TrendingUp className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400" /> Live Margin Calc
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                    <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Supplier Cost (₱)
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={cost}
                                            onChange={(e) => setCost(e.target.value)}
                                            placeholder="0.00"
                                            className="h-10 mt-1 font-mono font-bold text-slate-900 dark:text-slate-100 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                                            disabled={isDemo}
                                        />
                                    </div>

                                    <div className="p-3 sm:p-3.5 bg-lime-50/50 dark:bg-lime-950/30 rounded-xl sm:rounded-2xl border border-lime-200 dark:border-lime-900/60">
                                        <Label className="text-[10px] font-bold uppercase tracking-wider text-[#5f7d00] dark:text-lime-400">
                                            Selling Price (₱) <span className="text-rose-500">*</span>
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            placeholder="0.00"
                                            className="h-10 mt-1 font-mono font-black text-[#8DB600] dark:text-lime-400 text-base rounded-xl bg-white dark:bg-slate-900 border-lime-300 dark:border-lime-800/70"
                                            disabled={isDemo}
                                        />
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                                        Estimated Gross Profit:
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`font-mono font-bold ${
                                                liveProfitMetrics.profit >= 0
                                                    ? 'text-emerald-700 dark:text-emerald-400'
                                                    : 'text-rose-600 dark:text-rose-400'
                                            }`}
                                        >
                                            ₱{liveProfitMetrics.profit.toFixed(2)}
                                        </span>
                                        <span
                                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                                liveProfitMetrics.profit >= 0
                                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                                                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60'
                                            }`}
                                        >
                                            {liveProfitMetrics.margin}% Margin
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <hr className="border-slate-100 dark:border-slate-800" />

                        <div id="tour-prod-modal-stock-bulk" className="space-y-5 sm:space-y-6">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                        Stock &amp; Tracking Mode
                                    </h4>
                                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        <input
                                            type="checkbox"
                                            checked={trackStock}
                                            onChange={(e) => setTrackStock(e.target.checked)}
                                            disabled={isDemo}
                                            className="rounded text-[#8DB600] focus:ring-[#8DB600] dark:bg-slate-800 dark:border-slate-700"
                                        />
                                        <span>Track Physical Stock</span>
                                    </label>
                                </div>

                                {trackStock ? (
                                    <div className="grid grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                                        <div>
                                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Starting Stock On-Hand
                                            </Label>
                                            <Input
                                                type="number"
                                                value={stock}
                                                onChange={(e) => setStock(e.target.value)}
                                                disabled={(editing && !isAdmin) || isDemo}
                                                className="h-10 mt-1 font-mono font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Low Stock Alert Level
                                            </Label>
                                            <Input
                                                type="number"
                                                value={minStock}
                                                onChange={(e) => setMinStock(e.target.value)}
                                                className="h-10 mt-1 font-mono font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                                                disabled={isDemo}
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-blue-900 dark:text-blue-300 text-xs">
                                        <strong>Service Mode Selected:</strong> This item (e.g. Walk-in water refill) does not decrement warehouse units upon checkout.
                                    </div>
                                )}
                            </div>

                            <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/40 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-3">
                                <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                                    Bulk Pack Relationship (Optional)
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                                            Parent Wholesale Pack
                                        </Label>
                                        <Select
                                            value={parentId || ''}
                                            onChange={(e) => setParentId(e.target.value || null)}
                                            className="h-10 mt-1 text-xs bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800/60 text-slate-900 dark:text-slate-100 rounded-xl"
                                            disabled={isDemo}
                                        >
                                            <option value="" className="bg-white dark:bg-slate-900">
                                                -- No Parent (Standalone) --
                                            </option>
                                            {products
                                                .filter((p) => p.id !== editing?.id)
                                                .map((p) => (
                                                    <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">
                                                        {p.name}
                                                    </option>
                                                ))}
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                                            Units Per Case
                                        </Label>
                                        <Input
                                            type="number"
                                            value={conversionRate}
                                            onChange={(e) => setConversionRate(e.target.value)}
                                            disabled={!parentId || isDemo}
                                            placeholder="e.g. 24"
                                            className="h-10 mt-1 text-xs font-mono text-center bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800/60 text-slate-900 dark:text-slate-100 rounded-xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div
                        id="tour-prod-modal-footer"
                        className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/95 flex items-center justify-end gap-2.5"
                    >
                        <Button
                            variant="outline"
                            type="button"
                            onClick={onClose}
                            disabled={isMutating}
                            className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={onSave}
                            disabled={isMutating || isDemo || !isAdmin}
                            className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer"
                        >
                            {isMutating ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}