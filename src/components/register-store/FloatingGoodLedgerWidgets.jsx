// src/components/register-store/FloatingGoodLedgerWidgets.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    Receipt,
    ScanLine,
    Droplets,
    Sparkles,
    Activity,
    Wallet,
} from 'lucide-react';
import {
    MOCK_SCAN_ROWS,
    MOCK_POS_HOTKEYS,
    MOCK_LAB_TELEMETRY,
} from './registerStoreHelpers';

export default function FloatingGoodLedgerWidgets({ brandColor, storeName, previewSlug }) {
    const [activeHotkey, setActiveHotkey] = useState(0);

    useEffect(() => {
        const id = setInterval(() => {
            setActiveHotkey((prev) => (prev + 1) % MOCK_POS_HOTKEYS.length);
        }, 1400);
        return () => clearInterval(id);
    }, []);

    const liveTitle = String(storeName || '').trim() || 'ClearSpring Station';

    return (
        <div
            aria-hidden="true"
            className="hidden xl:block pointer-events-none fixed inset-0 z-[2] overflow-hidden select-none"
        >
            <motion.div
                animate={{ y: [0, -10, 0], rotateY: [8, 12, 8], rotateX: [3, -2, 3] }}
                transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute top-16 left-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)]"
            >
                <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                        <div
                            className="w-7 h-7 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: `${brandColor}22`, color: brandColor }}
                        >
                            <ScanLine className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                                AI Sheet Scanner
                            </div>
                            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-300">
                                Rider Notebook OCR
                            </div>
                        </div>
                    </div>
                    <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-mono font-extrabold border"
                        style={{
                            backgroundColor: `${brandColor}18`,
                            color: brandColor,
                            borderColor: `${brandColor}45`,
                        }}
                    >
                        MOCK
                    </span>
                </div>

                <div className="relative rounded-xl p-2 bg-slate-100/90 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 overflow-hidden space-y-1.5">
                    <div
                        className="gl-scan-laser absolute inset-x-0 h-[2px] z-10"
                        style={{
                            background: `linear-gradient(90deg, transparent, ${brandColor}, #38bdf8, transparent)`,
                            boxShadow: `0 0 10px ${brandColor}`,
                        }}
                    />
                    {MOCK_SCAN_ROWS.map((row) => (
                        <div
                            key={row.customer}
                            className="flex items-center justify-between px-2 py-1 rounded-lg bg-white/90 dark:bg-slate-900/90 text-[10px]"
                        >
                            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                {row.customer}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                <span className="text-slate-500 dark:text-slate-300">{row.qty}</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded font-sans font-extrabold text-[9px] ${
                                        row.tag === 'Utang'
                                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                            : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                >
                                    {row.tag}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </motion.div>

            <motion.div
                animate={{ y: [0, 10, 0], rotateY: [10, 6, 10], rotateX: [-2, 3, -2] }}
                transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute bottom-16 left-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        Live Tenant Preview
                    </span>
                    <Sparkles className="w-3.5 h-3.5" style={{ color: brandColor }} />
                </div>

                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-100/85 dark:bg-slate-950/85 border border-slate-200/75 dark:border-white/10">
                    <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs transition-colors duration-300"
                        style={{ backgroundColor: brandColor }}
                    >
                        {liveTitle.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                            {liveTitle}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-300 truncate">
                            /?store={previewSlug}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: brandColor }}
                        />
                        Isolated Store Data
                    </span>
                    <span className="font-mono">{brandColor.toUpperCase()}</span>
                </div>
            </motion.div>

            <motion.div
                animate={{ y: [0, -11, 0], rotateY: [-8, -12, -8], rotateX: [2, -3, 2] }}
                transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute top-16 right-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div
                            className="w-7 h-7 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: `${brandColor}22`, color: brandColor }}
                        >
                            <Receipt className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                                Spatial Counter POS
                            </div>
                            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-300">
                                1-Key Checkout &amp; Z-Read
                            </div>
                        </div>
                    </div>
                    <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                    {MOCK_POS_HOTKEYS.map((hk, idx) => {
                        const isLit = idx === activeHotkey;
                        return (
                            <div
                                key={hk.key}
                                style={
                                    isLit
                                        ? {
                                            borderColor: brandColor,
                                            backgroundColor: `${brandColor}20`,
                                            boxShadow: `0 4px 12px -2px ${brandColor}45`,
                                        }
                                        : undefined
                                }
                                className={`px-2 py-1.5 rounded-xl border text-[10px] flex items-center gap-1.5 transition-all duration-300 ${
                                    isLit
                                        ? 'scale-[1.03]'
                                        : 'bg-slate-100/80 dark:bg-slate-950/80 border-slate-200/75 dark:border-white/10'
                                }`}
                            >
                                <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-300/80 dark:border-white/15 font-mono font-black text-[9px] text-slate-900 dark:text-white shadow-2xs">
                                    {hk.key}
                                </kbd>
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                    {hk.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </motion.div>

            <motion.div
                animate={{ y: [0, 9, 0], rotateY: [-10, -6, -10], rotateX: [-3, 2, -3] }}
                transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute bottom-16 right-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 44 44" className="w-10 h-10 gl-ro-ring">
                            <circle
                                cx="22"
                                cy="22"
                                r="18"
                                stroke="currentColor"
                                className="text-slate-200 dark:text-slate-800"
                                strokeWidth="3.5"
                                fill="none"
                            />
                            <circle
                                cx="22"
                                cy="22"
                                r="18"
                                stroke={brandColor}
                                strokeWidth="3.5"
                                strokeDasharray="76 38"
                                strokeLinecap="round"
                                fill="none"
                            />
                        </svg>
                        <Droplets className="w-4 h-4 text-sky-500 absolute" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-[11px] font-black text-slate-900 dark:text-white">
                            RO Filter &amp; Lab Sync
                        </div>
                        <div className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-300">
                            {MOCK_LAB_TELEMETRY.tdsReading}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-100/85 dark:bg-slate-950/85 border border-slate-200/75 dark:border-white/10 text-[10px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                        <Wallet className="w-3.5 h-3.5" style={{ color: brandColor }} />
                        {MOCK_LAB_TELEMETRY.payrollLabel}
                    </span>
                    <span className="font-mono font-black" style={{ color: brandColor }}>
                        {MOCK_LAB_TELEMETRY.payrollStatus}
                    </span>
                </div>
            </motion.div>
        </div>
    );
}