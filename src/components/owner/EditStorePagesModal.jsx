// src/components/owner/EditStorePagesModal.jsx
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X, ScanLine } from 'lucide-react';
import {
    ALL_STORE_PAGE_PATHS,
    FREE_TIER_DAILY_SCAN_LIMIT,
    PAID_TIER_DAILY_SCAN_LIMIT,
    normalizeSubscriptionTier,
    resolveDailyScanLimit,
} from '../../hooks/useStores';
import AllowedPagesSelector from './AllowedPagesSelector';

export default function EditStorePagesModal({
                                                store,
                                                selectedPaths = [],
                                                onChangePaths,
                                                onClose,
                                                onSave,
                                                isSaving = false,
                                            }) {
    const [subscriptionTier, setSubscriptionTier] = useState('paid');
    const [dailyScanLimit, setDailyScanLimit] = useState(PAID_TIER_DAILY_SCAN_LIMIT);

    useEffect(() => {
        if (!store) return;
        const normalizedTier = normalizeSubscriptionTier(store.subscription_tier, store.id);
        setSubscriptionTier(normalizedTier);
        setDailyScanLimit(resolveDailyScanLimit(normalizedTier, store.daily_scan_limit, store.id));
    }, [store]);

    useEffect(() => {
        if (!store || typeof document === 'undefined') return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [store, onClose]);

    if (!store || typeof document === 'undefined') return null;

    const handleTierChange = (nextTier) => {
        const cleanTier = nextTier === 'free' ? 'free' : 'paid';
        setSubscriptionTier(cleanTier);
        setDailyScanLimit(
            cleanTier === 'free' ? FREE_TIER_DAILY_SCAN_LIMIT : PAID_TIER_DAILY_SCAN_LIMIT
        );
    };

    const handlePresetSelect = (_presetKey, preset) => {
        if (preset?.tier) {
            handleTierChange(preset.tier);
        }
    };

    const handleSaveClick = () => {
        onSave({
            allowedPages: selectedPaths,
            subscriptionTier,
            dailyScanLimit,
        });
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[210] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={`Edit Page Access for ${store.name}`}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-4xl h-[88dvh] max-h-[820px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
            >
                <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 bg-slate-950/90">
                    <div>
                        <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                            <SlidersHorizontal
                                className="w-4 h-4"
                                style={{ color: 'var(--store-accent, #6abf45)' }}
                            />
                            <span>Page Access &amp; Plan — {store.name}</span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Configure allowed pages and daily scan quota for Store #{store.id}.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-0.5 text-xs font-bold">
                            <button
                                type="button"
                                onClick={() => handleTierChange('free')}
                                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                                    subscriptionTier === 'free'
                                        ? 'bg-amber-400 text-slate-950 font-black'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Free (1/day)
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTierChange('paid')}
                                style={
                                    subscriptionTier === 'paid'
                                        ? { backgroundColor: 'var(--store-accent, #6abf45)' }
                                        : undefined
                                }
                                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                                    subscriptionTier === 'paid'
                                        ? 'text-slate-950 font-black'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Paid (100/day)
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close page access modal"
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="owner-modal-scroll p-5 sm:p-6 overflow-y-auto flex-1 min-h-0 bg-slate-900">
                    <AllowedPagesSelector
                        selectedPaths={selectedPaths}
                        onChange={onChangePaths}
                        onPresetSelect={handlePresetSelect}
                    />
                </div>

                <div className="px-5 sm:px-6 py-4 border-t border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 text-xs font-bold text-slate-300 tabular-nums">
                        <span>
                            {selectedPaths.length} of {ALL_STORE_PAGE_PATHS.length} pages selected
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono">
                            <ScanLine
                                className="w-3 h-3"
                                style={{ color: 'var(--store-accent, #6abf45)' }}
                            />
                            <span>
                                {subscriptionTier === 'free' ? 'Free Tier' : 'Paid Tier'}: {dailyScanLimit}/day
                            </span>
                        </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={handleSaveClick}
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                            className="px-5 py-2 rounded-xl hover:opacity-95 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                        >
                            {isSaving ? 'Saving...' : 'Save Page Access'}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}