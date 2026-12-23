// src/components/inventory/InventoryStockList.jsx
import React from 'react';
import { Button, Input } from '../ui';
import Pagination from '../Pagination';
import {
    Plus, Minus, Search, AlertTriangle, CheckCircle2,
    Boxes, XCircle, X, Infinity as InfinityIcon
} from 'lucide-react';
import { isServiceProduct, preventEnterReload } from './inventoryHelpers';

function StockBadge({ isService, isOut, isLow, compact = false }) {
    const sizeCls = compact ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5';

    if (isService) {
        return (
            <span
                style={{
                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                    color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                }}
                className={`inline-flex items-center gap-1 font-bold border rounded-full shrink-0 ${sizeCls}`}
            >
                <InfinityIcon className="w-3 h-3" /> {compact ? 'Service' : 'SERVICE'}
            </span>
        );
    }
    if (isOut) {
        return (
            <span className={`inline-flex items-center gap-1 font-black text-rose-700 dark:text-rose-400 bg-rose-500/15 border border-rose-500/25 rounded-full shrink-0 ${sizeCls}`}>
                <XCircle className="w-3 h-3" /> OUT
            </span>
        );
    }
    if (isLow) {
        return (
            <span className={`inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 bg-amber-500/15 border border-amber-500/25 rounded-full shrink-0 ${sizeCls}`}>
                <AlertTriangle className="w-3 h-3" /> {compact ? 'LOW' : 'LOW'}
            </span>
        );
    }
    return (
        <span
            style={{
                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
            }}
            className={`inline-flex items-center gap-1 font-bold border rounded-full shrink-0 ${sizeCls}`}
        >
            <CheckCircle2 className="w-3 h-3" /> OK
        </span>
    );
}

export default function InventoryStockList({
                                               searchInputRef,
                                               searchTerm,
                                               setSearchTerm,
                                               statusFilter,
                                               setStatusFilter,
                                               filteredProducts,
                                               isLoading,
                                               isDemo,
                                               currentPage,
                                               totalPages,
                                               setCurrentPage,
                                               onOpenRestock,
                                               onOpenAdjust,
                                           }) {
    return (
        <div className="space-y-2.5 sm:space-y-4">
            <div
                id="tour-inv-filters"
                className="bg-white dark:bg-slate-900 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3"
            >
                <div className="relative flex items-center flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none z-10" />
                    <Input
                        ref={searchInputRef}
                        placeholder="Search by item name or barcode... (/)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={preventEnterReload}
                        style={{
                            paddingLeft: '2.5rem',
                            paddingRight: searchTerm ? '2.25rem' : '0.875rem',
                        }}
                        className="!pl-10 h-9 sm:h-10 text-xs sm:text-sm rounded-xl"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                        { id: 'all', label: 'All Items' },
                        { id: 'low', label: 'Low Stock Only' },
                        { id: 'out', label: 'Out of Stock' },
                    ].map((filter) => {
                        const isFilterActive = statusFilter === filter.id;
                        return (
                            <button
                                key={filter.id}
                                type="button"
                                onClick={() => setStatusFilter(filter.id)}
                                style={
                                    isFilterActive
                                        ? {
                                            backgroundColor: 'var(--store-accent, #6abf45)',
                                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.5)',
                                        }
                                        : undefined
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                                    isFilterActive
                                        ? 'text-white shadow-xs border'
                                        : 'bg-white/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 hover:bg-white/85 dark:hover:bg-slate-700'
                                }`}
                            >
                                {filter.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div id="tour-inv-mobile-list" className="block md:hidden space-y-2">
                {isLoading ? (
                    <div className="text-center text-slate-400 p-6 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        Loading station inventory...
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center text-slate-400 p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <Boxes className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No matching items found</p>
                        <p className="text-[11px] text-slate-400">Try adjusting your search or active filter</p>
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
                                    <StockBadge isService={isService} isOut={isOut} isLow={isLow} compact />
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/10 gap-2">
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
                                                    <span className="text-[10px] font-semibold text-slate-400">/ min {minStock}</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={() => onOpenRestock(product)}
                                            className="h-8 px-2.5 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                                            disabled={isDemo}
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Restock</span>
                                        </Button>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => onOpenAdjust(product)}
                                            className="h-8 px-2.5 hover:text-rose-600 dark:hover:text-rose-400 font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer"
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
                        <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                        <tr>
                            <th className="px-5 py-3.5">Product Name</th>
                            <th className="px-4 py-3.5">Status</th>
                            <th className="px-4 py-3.5 text-right">Min Stock</th>
                            <th className="px-4 py-3.5 text-right">Current Stock</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.06]">
                        {isLoading ? (
                            <tr>
                                <td colSpan="5" className="px-5 py-12 text-center text-slate-400 dark:text-slate-500">
                                    Loading station inventory...
                                </td>
                            </tr>
                        ) : filteredProducts.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-5 py-14 text-center text-slate-400 dark:text-slate-500">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <Boxes className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No matching items found</p>
                                        <p className="text-[11px] text-slate-400 dark:text-slate-500">Try adjusting your search or active filter</p>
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
                                    <tr key={product.id} className="transition-colors">
                                        <td className="px-5 py-3.5">
                                            <div className="font-bold text-slate-900 dark:text-slate-100">{product.name}</div>
                                            {product.barcode && (
                                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">{product.barcode}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <StockBadge isService={isService} isOut={isOut} isLow={isLow} />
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
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => onOpenRestock(product)}
                                                    className="h-8 px-2.5 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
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
                                                    onClick={() => onOpenAdjust(product)}
                                                    className="h-8 px-2.5 hover:text-rose-600 dark:hover:text-rose-400 font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer"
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

                <div className="p-3 border-t border-slate-200/60 dark:border-white/10 flex justify-end">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => setCurrentPage(page)}
                    />
                </div>
            </div>
        </div>
    );
}