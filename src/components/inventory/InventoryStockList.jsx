// src/components/inventory/InventoryStockList.jsx
import React from 'react';
import { Button } from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { PackageIcon } from '../Icons';
import Pagination from '../Pagination';
import {
    Plus,
    Minus,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Infinity as InfinityIcon
} from 'lucide-react';
import { isServiceProduct } from './inventoryHelpers';

function StockStatusBadge({ isService, isOut, isLow, compact = false }) {
    if (isService) {
        return (
            <span
                className={`inline-flex items-center gap-1 ${
                    compact ? 'text-[10px] font-bold px-2' : 'text-[11px] font-bold px-2.5'
                } text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800/60 py-0.5 rounded-full shrink-0`}
            >
                <InfinityIcon className="w-3 h-3" /> {compact ? 'Service' : 'SERVICE'}
            </span>
        );
    }
    if (isOut) {
        return (
            <span
                className={`inline-flex items-center gap-1 ${
                    compact ? 'text-[10px] px-2' : 'text-[11px] px-2.5'
                } font-black text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 py-0.5 rounded-full shrink-0`}
            >
                <XCircle className="w-3 h-3" /> OUT
            </span>
        );
    }
    if (isLow) {
        return (
            <span
                className={`inline-flex items-center gap-1 ${
                    compact ? 'text-[10px] px-2' : 'text-[11px] px-2.5'
                } font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 py-0.5 rounded-full shrink-0`}
            >
                <AlertTriangle className="w-3 h-3" /> LOW
            </span>
        );
    }
    return (
        <span
            className={`inline-flex items-center gap-1 ${
                compact ? 'text-[10px] px-2' : 'text-[11px] px-2.5'
            } font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 py-0.5 rounded-full shrink-0`}
        >
            <CheckCircle2 className="w-3 h-3" /> OK
        </span>
    );
}

export default function InventoryStockList({
                                               filteredProducts,
                                               isLoading,
                                               isDemo,
                                               currentPage,
                                               totalPages,
                                               setCurrentPage,
                                               onOpenRestock,
                                               onOpenAdjust
                                           }) {
    return (
        <>
            <div id="tour-inv-mobile-list" className="block md:hidden space-y-2">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading station inventory..." variant="neon-ring" />
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center text-slate-400 p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <PackageIcon className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            No matching items found
                        </p>
                        <p className="text-[11px] text-slate-400">
                            Try adjusting your search or active filter
                        </p>
                    </div>
                ) : (
                    filteredProducts.map((product) => {
                        const isService = isServiceProduct(product);
                        const minStock = product.minStock || 10;
                        const isOut = !isService && product.stock === 0;
                        const isLow = !isService && product.stock <= minStock && !isOut;

                        return (
                            <div
                                key={product.id}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                            {product.name}
                                        </h3>
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                                            <span className="truncate">{product.category || 'General'}</span>
                                            {product.barcode && (
                                                <>
                                                    <span>•</span>
                                                    <span className="font-mono">{product.barcode}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <StockStatusBadge
                                        isService={isService}
                                        isOut={isOut}
                                        isLow={isLow}
                                        compact
                                    />
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
                                    <div className="flex items-baseline gap-2.5 min-w-0">
                                        <div>
                                            <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                                                Stock
                                            </span>
                                            {isService ? (
                                                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                                    Unlimited
                                                </span>
                                            ) : (
                                                <span
                                                    className={`font-mono font-black text-sm ${
                                                        isOut
                                                            ? 'text-rose-600 dark:text-rose-400'
                                                            : isLow
                                                                ? 'text-amber-600 dark:text-amber-400'
                                                                : 'text-slate-900 dark:text-slate-100'
                                                    }`}
                                                >
                                                    {product.stock.toLocaleString()}{' '}
                                                    <span className="text-[10px] font-semibold text-slate-400">
                                                        / min {minStock}
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => onOpenRestock?.(product)}
                                            className="h-8 px-2.5 bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs rounded-lg shadow-2xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                                            disabled={isDemo}
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Restock</span>
                                        </Button>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => onOpenAdjust?.(product)}
                                            className="h-8 px-2.5 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:text-rose-600 dark:hover:text-rose-400 font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                                            disabled={isDemo}
                                        >
                                            <Minus className="w-3.5 h-3.5" />
                                            <span>Adjust</span>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}

                <div className="pt-1.5">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => setCurrentPage(page)}
                    />
                </div>
            </div>

            <div
                id="tour-inv-desktop-table"
                className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors"
            >
                <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                        <tr>
                            <th className="px-5 py-3.5">Product Name</th>
                            <th className="px-4 py-3.5">Status</th>
                            <th className="px-4 py-3.5 text-right">Min Stock</th>
                            <th className="px-4 py-3.5 text-right">Current Stock</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {isLoading ? (
                            <tr>
                                <td colSpan="5" className="py-10">
                                    <InlineWaterLoader text="Loading station inventory..." variant="neon-ring" />
                                </td>
                            </tr>
                        ) : filteredProducts.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-5 py-12 text-center text-slate-400 dark:text-slate-500">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <PackageIcon className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            No matching items found
                                        </p>
                                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                            Try adjusting your search or active filter
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredProducts.map((product) => {
                                const isService = isServiceProduct(product);
                                const minStock = product.minStock || 10;
                                const isOut = !isService && product.stock === 0;
                                const isLow = !isService && product.stock <= minStock && !isOut;

                                return (
                                    <tr
                                        key={product.id}
                                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-slate-900 dark:text-slate-100">
                                                {product.name}
                                            </div>
                                            {product.barcode && (
                                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                                                    {product.barcode}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <StockStatusBadge
                                                isService={isService}
                                                isOut={isOut}
                                                isLow={isLow}
                                            />
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-mono text-slate-400 dark:text-slate-500">
                                            {isService ? '—' : minStock}
                                        </td>
                                        <td
                                            className={`px-4 py-3.5 text-right font-mono font-black text-sm ${
                                                isService
                                                    ? 'text-slate-500 dark:text-slate-400 font-semibold text-xs'
                                                    : isOut
                                                        ? 'text-rose-600 dark:text-rose-400'
                                                        : isLow
                                                            ? 'text-amber-600 dark:text-amber-400'
                                                            : 'text-slate-800 dark:text-slate-100'
                                            }`}
                                        >
                                            {isService ? 'Unlimited' : product.stock.toLocaleString()}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => onOpenRestock?.(product)}
                                                    className="h-8 px-2.5 bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs rounded-lg shadow-2xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                                                    disabled={isDemo}
                                                    title="Add Stock from Supplier"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>Restock</span>
                                                </Button>

                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => onOpenAdjust?.(product)}
                                                    className="h-8 px-2.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-900 font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                                                    disabled={isDemo}
                                                    title="Record Breakage, Loss, or Correction"
                                                >
                                                    <Minus className="w-3.5 h-3.5" />
                                                    <span>Adjust</span>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>

                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => setCurrentPage(page)}
                    />
                </div>
            </div>
        </>
    );
}