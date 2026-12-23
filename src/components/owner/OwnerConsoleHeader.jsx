// src/components/owner/OwnerConsoleHeader.jsx
import React, { useState } from 'react';
import Link from 'next/link';
import {
    ShieldCheck,
    ArrowLeft,
    LogOut,
    Store,
    CheckCircle2,
    XCircle,
} from 'lucide-react';

export function OwnerConsoleTopBar({ user, onLogout }) {
    const [headerLogoError, setHeaderLogoError] = useState(false);

    return (
        <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    {headerLogoError ? (
                        <div
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                            className="w-10 h-10 rounded-xl text-slate-950 font-black flex items-center justify-center text-base shrink-0 shadow-md"
                        >
                            G
                        </div>
                    ) : (
                        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 p-1.5 flex items-center justify-center shrink-0">
                            <img
                                src="/logo-square.png"
                                alt="GoodLedger"
                                onError={() => setHeaderLogoError(true)}
                                className="w-full h-full object-contain"
                            />
                        </div>
                    )}

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                                Good
                                <span style={{ color: 'var(--store-accent, #6abf45)' }}>
                                    Ledger
                                </span>{' '}
                                Owner Console
                            </h1>
                            <span
                                style={{
                                    backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                                    color: 'var(--store-accent, #6abf45)',
                                }}
                                className="hidden sm:inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                            >
                                <ShieldCheck className="w-3 h-3" /> System Owner
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                            Signed in as{' '}
                            <span className="text-slate-200 font-semibold">
                                {user?.name || user?.email}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Workspace</span>
                    </Link>

                    <button
                        type="button"
                        onClick={onLogout}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-rose-950/70 text-slate-200 hover:text-rose-300 border border-slate-800 hover:border-rose-900/60 transition-colors cursor-pointer"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                    </button>
                </div>
            </div>
        </header>
    );
}

export function OwnerKpiStrip({ metrics }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 flex items-center justify-between shadow-lg hover:border-slate-700/80 transition-colors">
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Tenants
                    </span>
                    <span className="text-2xl font-black text-white mt-1 block tabular-nums">
                        {metrics.total}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Provisioned workspaces
                    </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-800/90 text-slate-300 border border-slate-700/60 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                </div>
            </div>

            <div
                style={{
                    borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                    boxShadow: '0 10px 28px -14px rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                }}
                className="bg-slate-900/90 border rounded-2xl p-4 flex items-center justify-between transition-colors"
            >
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Active Stores
                    </span>
                    <span
                        style={{ color: 'var(--store-accent, #6abf45)' }}
                        className="text-2xl font-black mt-1 block tabular-nums"
                    >
                        {metrics.active}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Live storefronts &amp; POS
                    </span>
                </div>
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                        color: 'var(--store-accent, #6abf45)',
                    }}
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                >
                    <CheckCircle2 className="w-5 h-5" />
                </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 flex items-center justify-between shadow-lg hover:border-slate-700/80 transition-colors">
                <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Pending / Suspended
                    </span>
                    <span className="text-2xl font-black text-slate-200 mt-1 block tabular-nums">
                        {metrics.inactive}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Awaiting activation or paused
                    </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-800/90 text-slate-400 border border-slate-700/60 flex items-center justify-center shrink-0">
                    <XCircle className="w-5 h-5" />
                </div>
            </div>
        </div>
    );
}