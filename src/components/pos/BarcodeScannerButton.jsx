// src/components/pos/BarcodeScannerButton.jsx
import React from 'react';
import { Barcode } from 'lucide-react';
import { useStore } from '../../store/useStore';

const DEMO_STORE_ID = 900001;

export default function BarcodeScannerButton({
                                                 onClick,
                                                 disabled = false,
                                                 className = '',
                                             }) {
    const addToast = useStore((s) => s.addToast);
    const isDemo = useStore((s) =>
        Boolean(s.user?.isDemo || Number(s.user?.store_id) === DEMO_STORE_ID)
    );

    const isEffectivelyDisabled = Boolean(disabled || isDemo);

    const handlePress = (e) => {
        if (isDemo) {
            e.preventDefault();
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Barcode scanner actions are disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        if (disabled) return;
        onClick?.(e);
    };

    return (
        <button
            type="button"
            data-testid="pos-barcode-scanner-button"
            onClick={handlePress}
            disabled={isEffectivelyDisabled}
            aria-disabled={isEffectivelyDisabled}
            title={isDemo ? 'Disabled in Demo Mode (Read-Only)' : 'Open Barcode Scanner'}
            aria-label="Open Barcode Scanner"
            className={`h-9 sm:h-10 px-3 rounded-xl text-xs font-extrabold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${className}`}
        >
            <Barcode className="w-4 h-4 text-[#5f7d00] dark:text-lime-400 shrink-0" />
            <span>Barcode Scanner</span>
        </button>
    );
}