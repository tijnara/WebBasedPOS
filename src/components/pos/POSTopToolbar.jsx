// src/components/pos/POSTopToolbar.jsx
import React from 'react';
import { Button } from '../ui';
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';
import { Search, ScanLine, Barcode, Keyboard, X } from 'lucide-react';

export default function POSTopToolbar({
                                          productSearchInputRef,
                                          searchTerm,
                                          setSearchTerm,
                                          onCameraClick,
                                          onOpenScanList,
                                          isDemo,
                                          scanQuota,
                                          availableCategories,
                                          categoryFilter,
                                          setCategoryFilter,
                                          setCurrentPage,
                                          hotkeyProducts,
                                          onQuickAdd,
                                          addToast
                                      }) {
    return (
        <>
            <div
                id="tour-pos-search-bar"
                className="p-2.5 sm:p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#111827] shrink-0"
            >
                <div className="relative flex-1 flex items-center group min-w-0">
                    <Search className="w-4 h-4 absolute left-3 text-slate-400 group-focus-within:text-emerald-500 transition-colors pointer-events-none z-10" />
                    <input
                        ref={productSearchInputRef}
                        type="text"
                        placeholder="Search product or barcode..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            paddingLeft: '2.25rem',
                            paddingRight: searchTerm ? '4.25rem' : '2.75rem'
                        }}
                        className="w-full h-9 sm:h-10 rounded-xl bg-slate-50 dark:bg-[#1a2333] border border-slate-200 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] dark:focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
                    />

                    {searchTerm ? (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchTerm('');
                                productSearchInputRef.current?.focus();
                            }}
                            aria-label="Clear search"
                            className="absolute right-8 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors z-10 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    ) : (
                        <kbd className="hidden md:inline-flex items-center justify-center absolute right-9 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-slate-400 bg-slate-200/70 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700 rounded pointer-events-none">
                            /
                        </kbd>
                    )}

                    <button
                        type="button"
                        onClick={onCameraClick}
                        className="absolute right-1.5 p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors outline-none z-10 cursor-pointer"
                        title="Open Camera Scanner"
                    >
                        <ScanLine className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <DailyScanQuotaBadge variant="compact" />

                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCameraClick}
                        title="Open Barcode Scanner"
                        aria-label="Open Barcode Scanner"
                        className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                        <Barcode className="w-3.5 h-3.5 text-[#5f7d00] dark:text-lime-400 shrink-0" />
                        <span className="hidden sm:inline">Barcode Scanner</span>
                        <span className="sm:hidden">Barcode</span>
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={onOpenScanList}
                        className={`h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl font-bold whitespace-nowrap transition-all active:scale-95 text-[11px] sm:text-xs flex items-center gap-1.5 shrink-0 cursor-pointer ${
                            !isDemo && scanQuota?.exhaustedByGoogle429
                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 opacity-75'
                                : 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50'
                        }`}
                        title={
                            isDemo
                                ? 'Scan Sales List (Demo Preview)'
                                : scanQuota
                                    ? `Scan Sales List (${scanQuota.remainingToday}/${scanQuota.dailyLimit} daily uploads left)`
                                    : 'Scan Sales List'
                        }
                    >
                        <ScanLine className="w-3.5 h-3.5 shrink-0" />
                        <span>Scan List</span>
                    </Button>
                </div>
            </div>

            <div
                id="tour-pos-categories-hotkeys"
                className="px-2.5 sm:px-3 py-2 border-b border-slate-100 dark:border-slate-800/90 flex flex-col gap-2 shrink-0 bg-slate-50/50 dark:bg-[#111827]"
            >
                <div className="category-scroll-container flex items-center gap-1.5 overflow-x-auto w-full">
                    {availableCategories.map((cat) => {
                        const isActive = categoryFilter === cat;
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                    setCategoryFilter(cat);
                                    setCurrentPage(1);
                                }}
                                className={`flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all select-none cursor-pointer ${
                                    isActive
                                        ? 'bg-[#8DB600] text-white shadow-2xs'
                                        : 'bg-white dark:bg-[#1a2333] border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {cat}
                            </button>
                        );
                    })}
                </div>

                <div className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 border-t border-slate-100 dark:border-slate-800/70">
                    <div className="flex items-center gap-1 pr-1.5 text-slate-400 shrink-0">
                        <img src="/seasidelogo_.png" alt="Seaside" className="w-3.5 h-3.5 object-contain" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">QUICK</span>
                    </div>

                    {[
                        { id: 30, key: '1' },
                        { id: 3, key: '2' },
                        { id: 2, key: '3' }
                    ].map(({ id, key }) => {
                        const prod = hotkeyProducts[id];
                        if (!prod) return null;

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    onQuickAdd(prod);
                                    addToast({
                                        title: 'Quick Add',
                                        description: `${prod.name} added.`,
                                        variant: 'success'
                                    });
                                }}
                                className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1a2333] border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500/60 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-all flex-shrink-0 active:scale-95 group cursor-pointer"
                            >
                                <kbd className="flex min-w-[15px] h-4 items-center justify-center bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-[9px] text-slate-600 dark:text-slate-300 font-bold">
                                    {key}
                                </kbd>
                                <span className="truncate max-w-[130px]">{prod.name}</span>
                                <span className="text-[#659000] dark:text-emerald-400 font-black font-mono">
                                    ₱{Number(prod.price).toFixed(2)}
                                </span>
                            </button>
                        );
                    })}

                    <div className="hidden xl:flex items-center gap-2.5 ml-auto text-[10.5px] text-slate-400 font-medium shrink-0">
                        <span className="flex items-center gap-1">
                            <Keyboard className="w-3 h-3 text-slate-500" />
                            <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">
                                F1
                            </kbd>{' '}
                            Search
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">
                                F2
                            </kbd>{' '}
                            Cust
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="font-mono font-bold text-[#5f7d00] dark:text-emerald-400 bg-lime-100 dark:bg-emerald-950/60 px-1 rounded text-[9px]">
                                F3
                            </kbd>{' '}
                            Custom
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded text-[9px]">
                                F4
                            </kbd>{' '}
                            Pay
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}