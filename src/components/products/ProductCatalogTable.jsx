// src/components/products/ProductCatalogTable.jsx
import React from 'react';
import currency from 'currency.js';
import {
    Card, CardContent, Table, TableHeader, TableBody, TableRow,
    TableHead, TableCell, ScrollArea, Input, Select
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import { resolveProduct3DType } from '../pos/Product3DVisual';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    Eye, EyeOff, Search, X, Tags, Boxes, Pencil, Trash2
} from 'lucide-react';
import {
    isDirectImageUrl,
    UniformProductThumbnail,
    formatManilaProductDate,
    preventEnterReload,
} from './productCatalogHelpers';

export default function ProductCatalogTable({
                                                searchInputRef,
                                                searchTerm,
                                                setSearchTerm,
                                                categoryFilter,
                                                setCategoryFilter,
                                                filterCategories,
                                                products,
                                                isLoading,
                                                currentPage,
                                                totalPages,
                                                setCurrentPage,
                                                user,
                                                isDemo,
                                                onRestock,
                                                onToggleHide,
                                                onEdit,
                                                onDelete,
                                            }) {
    return (
        <>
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
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={preventEnterReload}
                            style={{
                                paddingLeft: '2.5rem',
                                paddingRight: searchTerm ? '2.25rem' : '0.875rem',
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
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="text-xs sm:text-sm h-9 sm:h-10 rounded-xl dark:[color-scheme:dark] cursor-pointer"
                        >
                            {filterCategories.map((c) => (
                                <option key={c} value={c} className="bg-white dark:bg-slate-900">
                                    {c}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>
            </div>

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
                                        products.map((p) => {
                                            const stockCount = Number(p.stock ?? p.stock_quantity ?? 0) || 0;
                                            const minStockCount = Number(p.minStock ?? p.min_stock_level ?? 5) || 0;
                                            const isService = p.category === 'Refills/Services' || p.track_stock === false;
                                            const isOut = !isService && stockCount <= 0;
                                            const isLow = !isService && stockCount > 0 && stockCount <= minStockCount;
                                            const hasPhoto = isDirectImageUrl(p.image_url);
                                            const visualLabel = hasPhoto
                                                ? p.icon_3d_key ? `3D: ${p.icon_3d_key}` : 'Photo 400×400'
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
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Visible
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-300 font-medium">
                                                        {formatManilaProductDate(p.updated_at || p.created_at)}
                                                    </TableCell>

                                                    <TableCell className="px-5 py-3.5 text-right">
                                                        {allowProductAdmin ? (
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <button type="button" onClick={() => onRestock(p)} className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-[#8DB600] dark:text-lime-400 hover:bg-lime-500/15 transition-colors cursor-pointer" title="Restock in Inventory">
                                                                    <Boxes className="w-4 h-4" />
                                                                </button>
                                                                <button type="button" onClick={() => onToggleHide(p)} className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer" title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}>
                                                                    {p.is_hidden ? <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400" /> : <Eye className="w-4 h-4" />}
                                                                </button>
                                                                <button type="button" onClick={() => onEdit(p)} className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/15 transition-colors cursor-pointer" title="Edit Details & Price">
                                                                    <Pencil className="w-4 h-4" />
                                                                </button>
                                                                <button type="button" onClick={() => onDelete(p)} className="p-1.5 rounded-lg bg-white/55 dark:bg-slate-800/60 border border-white/80 dark:border-white/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer" title="Delete Product">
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
                    products.map((p) => {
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
                                                    isOut ? 'text-rose-600 dark:text-rose-400' : isLow ? 'text-amber-600 dark:text-amber-400' : 'text-[#5f7d00] dark:text-lime-400'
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
                                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 bg-slate-500/10 px-2 py-0.5 rounded-full border border-slate-400/25">Hidden</span>
                                    ) : (
                                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/25">Visible</span>
                                    )}
                                    {allowProductAdmin && (
                                        <div className="flex items-center gap-1">
                                            <button type="button" onClick={() => onRestock(p)} className="p-1.5 text-[#8DB600] dark:text-lime-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title="Restock">
                                                <Boxes className="w-3.5 h-3.5" />
                                            </button>
                                            <button type="button" onClick={() => onToggleHide(p)} className="p-1.5 text-slate-500 dark:text-slate-300 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}>
                                                {p.is_hidden ? <EyeOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
                                            </button>
                                            <button type="button" onClick={() => onEdit(p)} className="p-1.5 text-sky-600 dark:text-sky-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title="Edit Details & Price">
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button type="button" onClick={() => onDelete(p)} className="p-1.5 text-rose-600 dark:text-rose-400 bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 rounded-lg cursor-pointer" title="Delete Product">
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
        </>
    );
}