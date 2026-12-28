// src/components/products/ProductCatalogList.jsx
import React from 'react';
import currency from 'currency.js';
import {
    Card,
    CardContent,
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
    ScrollArea
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import { EditIcon, DeleteIcon } from '../Icons';
import { Eye, EyeOff, Boxes } from 'lucide-react';
import { resolveProduct3DType } from '../pos/Product3DVisual';
import { isDirectImageUrl, UniformProductThumbnail } from './productManagementHelpers';

const formatUpdatedDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    } catch {
        return dateStr;
    }
};

export default function ProductCatalogList({
                                               products,
                                               isLoading,
                                               isDemo,
                                               isAdmin,
                                               currentPage,
                                               totalPages,
                                               setCurrentPage,
                                               onRestock,
                                               onToggleHide,
                                               onEdit,
                                               onDelete,
                                               canEditDeleteRecords = true
                                           }) {
    return (
        <>
            <div id="tour-prod-desktop-table">
                <Card className="hidden md:block border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 overflow-hidden rounded-2xl">
                    <CardContent className="p-0">
                        <ScrollArea>
                            <Table>
                                <TableHeader>
                                    <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
                                        <TableHead className="w-[32%] px-5 py-3.5">Product &amp; Visual</TableHead>
                                        <TableHead className="px-4 py-3.5">Category</TableHead>
                                        <TableHead className="px-4 py-3.5">Selling Price</TableHead>
                                        <TableHead className="px-4 py-3.5">Inventory</TableHead>
                                        <TableHead className="px-4 py-3.5">POS Status</TableHead>
                                        <TableHead className="px-4 py-3.5">Last Updated</TableHead>
                                        <TableHead className="px-5 py-3.5 text-right">Actions</TableHead>
                                    </tr>
                                </TableHeader>
                                <TableBody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                                    {isLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-8">
                                                <InlineWaterLoader text="Loading catalog..." variant="neon-ring" />
                                            </TableCell>
                                        </TableRow>
                                    ) : products.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                                                No products matching criteria.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        products.map((p) => {
                                            const isService =
                                                p.category === 'Refills/Services' || p.track_stock === false;
                                            const isLow =
                                                !isService &&
                                                Number(p.stock) <= Number(p.minStock || 5) &&
                                                Number(p.stock) > 0;
                                            const isOut = !isService && Number(p.stock) === 0;
                                            const hasPhoto = isDirectImageUrl(p.image_url);
                                            const visualLabel = hasPhoto
                                                ? p.icon_3d_key
                                                    ? `3D: ${p.icon_3d_key}`
                                                    : 'Photo 400×400'
                                                : `3D: ${resolveProduct3DType(p)}`;

                                            return (
                                                <tr
                                                    key={p.id}
                                                    className={`group hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors ${
                                                        p.is_hidden
                                                            ? 'opacity-60 bg-slate-50/40 dark:bg-slate-800/20'
                                                            : ''
                                                    }`}
                                                >
                                                    <TableCell className="px-5 py-3.5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-11 h-11 aspect-square rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs p-1">
                                                                <UniformProductThumbnail product={p} />
                                                            </div>
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                    {p.name}
                                                                </span>
                                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                                    <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-lime-50 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 border border-lime-200/70 dark:border-lime-800/50">
                                                                        {visualLabel}
                                                                    </span>
                                                                    {p.barcode && (
                                                                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                                                            {p.barcode}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                                                            {p.category || 'General'}
                                                        </span>
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5 font-black text-sm text-[#8DB600] dark:text-lime-400 font-mono">
                                                        {currency(p.price || 0, { symbol: '₱' }).format()}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        {isService ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                                                                Service / Unlimited
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                                                    isOut
                                                                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
                                                                        : isLow
                                                                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50'
                                                                            : 'bg-lime-50 dark:bg-lime-950/40 text-[#5f7d00] dark:text-lime-400 border border-lime-200 dark:border-lime-900/50'
                                                                }`}
                                                            >
                                                                {Number(p.stock || 0).toLocaleString()} units
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5">
                                                        {p.is_hidden ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-full">
                                                                <EyeOff className="w-3 h-3 text-slate-400" /> Hidden
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Visible
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                                        {formatUpdatedDate(p.updated_at)}
                                                    </TableCell>

                                                    <TableCell className="px-5 py-3.5 text-right">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => onRestock?.(p)}
                                                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#8DB600] dark:text-lime-400 hover:bg-lime-50 dark:hover:bg-lime-950/40 hover:border-lime-300 transition-colors cursor-pointer"
                                                                title="Restock in Inventory"
                                                                disabled={isDemo || !isAdmin}
                                                            >
                                                                <Boxes className="w-4 h-4" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => onToggleHide?.(p)}
                                                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                                                title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}
                                                                disabled={isDemo || !isAdmin}
                                                            >
                                                                {p.is_hidden ? (
                                                                    <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                                ) : (
                                                                    <Eye className="w-4 h-4" />
                                                                )}
                                                            </button>

                                                            {canEditDeleteRecords && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onEdit?.(p)}
                                                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                                                                        title="Edit Details & Visual"
                                                                        disabled={isDemo || !isAdmin}
                                                                    >
                                                                        <EditIcon className="w-4 h-4" />
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onDelete?.(p)}
                                                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                                                        title="Delete Product"
                                                                        disabled={isDemo || !isAdmin}
                                                                    >
                                                                        <DeleteIcon className="w-4 h-4" />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </tr>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                            />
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
                    <div className="text-center text-slate-400 p-6 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No products found.
                    </div>
                ) : (
                    products.map((p) => {
                        const isService =
                            p.category === 'Refills/Services' || p.track_stock === false;
                        const isLow =
                            !isService &&
                            Number(p.stock) <= Number(p.minStock || 5) &&
                            Number(p.stock) > 0;
                        const isOut = !isService && Number(p.stock) === 0;

                        return (
                            <div
                                key={p.id}
                                className={`group bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5 ${
                                    p.is_hidden
                                        ? 'opacity-60 bg-slate-50 dark:bg-slate-800/40'
                                        : ''
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-11 h-11 aspect-square rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 p-1">
                                        <UniformProductThumbnail product={p} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                            {p.name}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                                            <span className="truncate">{p.category || 'General'}</span>
                                            <span>•</span>
                                            {isService ? (
                                                <span className="text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                                                    Service
                                                </span>
                                            ) : (
                                                <span
                                                    className={`font-bold shrink-0 ${
                                                        isOut
                                                            ? 'text-rose-600 dark:text-rose-400'
                                                            : isLow
                                                                ? 'text-amber-600 dark:text-amber-400'
                                                                : 'text-[#5f7d00] dark:text-lime-400'
                                                    }`}
                                                >
                                                    {Number(p.stock || 0).toLocaleString()} units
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
                                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                                            Hidden
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                                            Visible
                                        </span>
                                    )}
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => onRestock?.(p)}
                                            className="p-1.5 text-[#8DB600] dark:text-lime-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-lime-50 dark:hover:bg-lime-950/30 cursor-pointer"
                                            title="Restock"
                                            disabled={isDemo || !isAdmin}
                                        >
                                            <Boxes className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onToggleHide?.(p)}
                                            className="p-1.5 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                                            disabled={isDemo || !isAdmin}
                                            title={p.is_hidden ? 'Show on POS' : 'Hide from POS'}
                                        >
                                            {p.is_hidden ? (
                                                <EyeOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                            ) : (
                                                <Eye className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                        {canEditDeleteRecords && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit?.(p)}
                                                    className="p-1.5 text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                                                    disabled={isDemo || !isAdmin}
                                                    title="Edit Product"
                                                >
                                                    <EditIcon className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDelete?.(p)}
                                                    className="p-1.5 text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                                                    disabled={isDemo || !isAdmin}
                                                    title="Delete Product"
                                                >
                                                    <DeleteIcon className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div className="pt-1.5">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages || 1}
                        onPageChange={setCurrentPage}
                    />
                </div>
            </div>
        </>
    );
}