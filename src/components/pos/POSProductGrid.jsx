// src/components/pos/POSProductGrid.jsx
import React, { useState, useEffect } from 'react';
import currency from 'currency.js';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import Product3DVisual from './Product3DVisual';

const DEMO_STORE_ID = 900001;

function isDirectImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
        url.startsWith('http://') ||
        url.startsWith('https://') ||
        url.startsWith('data:image/') ||
        url.startsWith('/')
    );
}

function UniformPOSProductVisual({ product }) {
    const [imgError, setImgError] = useState(false);
    const imageUrl = product?.image_url;

    useEffect(() => {
        setImgError(false);
    }, [imageUrl]);

    const showImage = isDirectImageUrl(imageUrl) && !imgError;

    return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 aspect-square rounded-2xl bg-white/40 dark:bg-white/[0.04] border border-white/60 dark:border-white/[0.06] p-1 flex items-center justify-center overflow-hidden shrink-0">
            {showImage ? (
                <img
                    src={imageUrl}
                    alt={product?.name || 'Product'}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200 select-none"
                />
            ) : (
                <Product3DVisual
                    product={product}
                    className="w-full h-full group-hover:scale-105 transition-transform duration-200"
                />
            )}
        </div>
    );
}

const POSProductGrid = ({
                            isLoading,
                            products = [],
                            handleAdd,
                            openCustomSale,
                            currentPage = 1,
                            totalPages = 1,
                            setCurrentPage,
                            currentSale = {},
                            isDemo: propIsDemo = false,
                        }) => {
    const addToast = useStore((s) => s.addToast);
    const storeIsDemo = useStore((s) =>
        Boolean(s.user?.isDemo || Number(s.user?.store_id) === DEMO_STORE_ID)
    );
    const isDemo = Boolean(propIsDemo || storeIsDemo);

    const tenantActiveFillStyle = {
        background:
            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
        boxShadow:
            '0 6px 14px -3px rgba(var(--store-accent-rgb, 106, 191, 69), 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
    };

    const tenantSoftBadgeStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
    };

    const isServiceItem = (p) => {
        if (!p) return false;
        if (p.is_custom || p.track_stock === false) return true;
        const cat = (p.category || '').toLowerCase();
        const name = (p.name || '').toLowerCase();
        return cat.includes('refill') || cat.includes('service') || name.startsWith('refill');
    };

    const validProducts = products.filter(
        (p) =>
            !p.is_hidden &&
            (Number(p.price) > 0 || p.is_custom) &&
            p.name?.toLowerCase() !== 'unknown' &&
            !p.name?.toLowerCase().includes('removed')
    );

    const handleProductCardClick = (p) => {
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Order cart mutations are disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        handleAdd?.(p);
    };

    const handleCustomSaleClick = () => {
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Custom items are disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        openCustomSale?.();
    };

    return (
        <div className="w-full flex-1 flex flex-col justify-between min-h-0">
            {isLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <div
                            key={i}
                            className="animate-pulse bg-white/50 dark:bg-slate-900/45 backdrop-blur-md rounded-2xl border border-white/75 dark:border-white/10 p-3 h-44 sm:h-48 flex flex-col justify-between"
                        >
                            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto my-auto bg-white/60 dark:bg-white/[0.06] rounded-2xl" />
                            <div className="space-y-1.5 mt-2">
                                <div className="h-2 bg-white/60 dark:bg-white/[0.06] rounded w-1/3" />
                                <div className="h-3 bg-white/60 dark:bg-white/[0.06] rounded w-3/4" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 items-stretch">
                        {!isDemo && (
                            <button
                                type="button"
                                onClick={handleCustomSaleClick}
                                style={{ borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.42)' }}
                                className="pos-product-card group relative flex flex-col items-center justify-center text-center p-3 sm:p-4 min-h-[164px] sm:min-h-[186px] rounded-2xl border-2 border-dashed bg-white/45 dark:bg-slate-900/45 hover:bg-white/65 dark:hover:bg-slate-800/60 backdrop-blur-xl transition-all duration-150 cursor-pointer active:scale-[0.98] select-none shadow-xs"
                            >
                                <div
                                    style={tenantSoftBadgeStyle}
                                    className="w-11 h-11 rounded-2xl border group-hover:scale-105 flex items-center justify-center mb-2.5 transition-all shadow-2xs"
                                >
                                    <Plus className="w-5 h-5 stroke-[2.5]" style={{ color: 'var(--store-accent, #6abf45)' }} />
                                </div>
                                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 leading-snug">
                                    Open Sale • Custom Item (P)
                                </span>
                                <span className="text-[10.5px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                                    Tap to add custom price
                                </span>
                            </button>
                        )}

                        {validProducts.map((p) => {
                            const hotkey = p.id === 30 ? '1' : p.id === 3 ? '2' : p.id === 2 ? '3' : null;
                            const stockNum = Number(p.stock ?? p.stock_quantity ?? 0);
                            const isService = isServiceItem(p);
                            const isOutOfStock = !isService && stockNum <= 0;

                            const qtyInCart = Object.values(currentSale || {}).reduce((sum, item) => {
                                const matches = item.productId === p.id || item.id === p.id;
                                return matches ? sum + (item.quantity || 0) : sum;
                            }, 0);

                            const formattedStock = new Intl.NumberFormat('en-US', {
                                maximumFractionDigits: 3,
                            }).format(stockNum);

                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => handleProductCardClick(p)}
                                    disabled={isOutOfStock}
                                    style={
                                        !isOutOfStock && qtyInCart > 0
                                            ? {
                                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.12)',
                                                borderColor: 'var(--store-accent, #6abf45)',
                                                boxShadow: '0 0 0 1px rgba(var(--store-accent-rgb, 106, 191, 69), 0.45)',
                                            }
                                            : undefined
                                    }
                                    className={`pos-product-card text-left rounded-2xl border p-3 sm:p-3.5 flex flex-col justify-between relative group select-none backdrop-blur-xl transition-all duration-150 outline-none min-h-[164px] sm:min-h-[186px] ${
                                        isOutOfStock
                                            ? 'opacity-45 cursor-not-allowed border-white/50 dark:border-white/[0.06] bg-white/30 dark:bg-slate-950/35'
                                            : qtyInCart > 0
                                                ? 'shadow-md active:scale-[0.98] cursor-pointer'
                                                : 'bg-white/62 dark:bg-slate-900/52 hover:bg-white/82 dark:hover:bg-slate-800/65 border-white/85 dark:border-white/12 shadow-xs hover:shadow-md active:scale-[0.98] cursor-pointer'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1 w-full z-10">
                                        <div className="flex items-center gap-1">
                                            {hotkey && (
                                                <span className="min-w-[18px] h-[18px] px-1.5 py-0.5 flex items-center justify-center bg-slate-900/85 dark:bg-white/15 text-white font-mono text-[9px] font-black rounded-md border border-white/20 shadow-2xs">
                                                    {hotkey}
                                                </span>
                                            )}
                                            {qtyInCart > 0 && (
                                                <span
                                                    style={tenantActiveFillStyle}
                                                    className="text-white text-[9.5px] font-black px-2 py-0.5 rounded-full shadow-xs font-mono border border-white/35"
                                                >
                                                    {qtyInCart} in cart
                                                </span>
                                            )}
                                        </div>

                                        {isService ? (
                                            <span
                                                style={tenantSoftBadgeStyle}
                                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border"
                                            >
                                                Available
                                            </span>
                                        ) : isOutOfStock ? (
                                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                                                0 left
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                                                {formattedStock} left
                                            </span>
                                        )}
                                    </div>

                                    <div className="w-full my-auto py-1 flex items-center justify-center">
                                        <UniformPOSProductVisual product={p} />
                                    </div>

                                    <div className="w-full space-y-0.5 z-10">
                                        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400 block truncate">
                                            {p.category || 'GENERAL'}
                                        </span>
                                        <h4
                                            className="font-extrabold text-xs sm:text-[13px] text-slate-900 dark:text-white line-clamp-1 leading-snug transition-colors"
                                            title={p.name}
                                        >
                                            {p.name}
                                        </h4>

                                        <div className="flex items-center justify-between pt-1 w-full">
                                            <span
                                                style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}
                                                className="text-xs sm:text-sm font-black font-mono tracking-tight"
                                            >
                                                {currency(p.price, { symbol: '₱' }).format()}
                                            </span>

                                            <span
                                                style={qtyInCart > 0 ? tenantActiveFillStyle : undefined}
                                                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center transition-all duration-150 shrink-0 ${
                                                    qtyInCart > 0
                                                        ? 'text-white border border-white/40 shadow-xs'
                                                        : 'bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/15 text-slate-700 dark:text-slate-200'
                                                }`}
                                            >
                                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                            </span>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between bg-white/55 dark:bg-slate-900/55 backdrop-blur-xl px-3.5 py-2 mt-3 rounded-xl border border-white/80 dark:border-white/12 text-[11px] text-slate-600 dark:text-slate-300 shadow-xs">
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                                Page <strong className="text-slate-800 dark:text-slate-100">{currentPage}</strong> of {totalPages}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() => setCurrentPage?.((prev) => Math.max(1, prev - 1))}
                                    className="h-7 px-2.5 bg-white/65 dark:bg-white/[0.06] border border-white/85 dark:border-white/12 rounded-lg hover:bg-white/90 dark:hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </button>
                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages}
                                    onClick={() => setCurrentPage?.((prev) => Math.min(totalPages, prev + 1))}
                                    className="h-7 px-2.5 bg-white/65 dark:bg-white/[0.06] border border-white/85 dark:border-white/12 rounded-lg hover:bg-white/90 dark:hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default POSProductGrid;