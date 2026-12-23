// src/components/register-store/RegisterStoreHeader.jsx
import React from 'react';
import Link from 'next/link';
import { Sun, Moon } from 'lucide-react';

export default function RegisterStoreHeader({ brandColor, darkMode, toggleDarkMode }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/75 dark:border-white/10 pb-4">
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/15 p-1.5 shrink-0 flex items-center justify-center shadow-2xs">
                    <img
                        src="/logo-square.png"
                        alt="GoodLedger Logo"
                        className="w-full h-full object-contain rounded-md"
                    />
                </div>
                <div className="min-w-0">
                    <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                        Good
                        <span style={{ color: brandColor }}>Ledger</span> Store Setup
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                        Reserve your Free Tier workspace — approval takes less than 24 hours.
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <button
                    type="button"
                    onClick={toggleDarkMode}
                    aria-label="Toggle theme"
                    className="w-8 h-8 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-200 cursor-pointer"
                >
                    {darkMode ? (
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                        <Moon className="w-3.5 h-3.5" />
                    )}
                </button>

                <Link
                    href="/"
                    className="px-3 py-1.5 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-100 transition-colors"
                >
                    Back to Home
                </Link>
            </div>
        </div>
    );
}