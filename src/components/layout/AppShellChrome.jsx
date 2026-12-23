// src/components/layout/AppShellChrome.jsx
import React from 'react';
import { Button } from '../ui';
import { SIDEBAR_EASE } from '../../constants/appShellConfig';

export function AppFooter({ compact = false, offsetSidebar = false, sidebarCollapsed = true, hideOnMobile = false }) {
    const leftOffsetClass = offsetSidebar
        ? sidebarCollapsed
            ? 'left-0 md:left-20'
            : 'left-0 md:left-64'
        : 'left-0';

    const visibilityClass = hideOnMobile ? 'hidden md:block' : 'block';

    return (
        <footer
            style={{ transition: `left 320ms ${SIDEBAR_EASE}, background-color 200ms ease, border-color 200ms ease` }}
            className={`${visibilityClass} fixed bottom-0 right-0 z-30 border-t border-white/75 dark:border-white/10 bg-white/65 dark:bg-slate-900/65 backdrop-blur-xl text-slate-600 dark:text-slate-400 will-change-[left] ${leftOffsetClass} ${
                compact ? 'py-1.5 px-3 sm:px-5 text-[11px]' : 'py-2 px-4 sm:px-6 text-xs'
            }`}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 min-w-0">
                    <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                    />
                    <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        Good<span className="font-extrabold" style={{ color: 'var(--store-accent-text, var(--store-accent, #6abf45))' }}>Ledger</span>
                    </span>
                </div>

                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    by: <span className="font-bold text-slate-700 dark:text-slate-200">tijnara</span>
                </div>
            </div>
        </footer>
    );
}

export const WaterRippleLoader = ({ text = 'Loading...' }) => (
    <div className="flex flex-col items-center justify-center gap-5">
        <style>{`
            @keyframes water-ripple {
                0% { transform: scale(0.1); opacity: 1; border-width: 4px; }
                100% { transform: scale(1.6); opacity: 0; border-width: 1px; }
            }
            @keyframes float-bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-4px); }
            }
        `}</style>
        <div className="relative w-20 h-20 flex items-center justify-center">
            <div
                className="absolute inset-0 rounded-full border-sky-400 opacity-0"
                style={{ animation: 'water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite' }}
            />
            <div
                className="absolute inset-0 rounded-full opacity-0"
                style={{
                    borderColor: 'var(--store-accent, #6abf45)',
                    animation: 'water-ripple 1.5s cubic-bezier(0.1, 0.8, 0.3, 1) infinite 0.4s',
                }}
            />
            <img
                src="/logo-square.png"
                alt="GoodLedger Logo"
                width={36}
                height={36}
                className="w-9 h-9 object-contain z-10 rounded-lg"
                style={{ animation: 'float-bounce 2s ease-in-out infinite' }}
            />
        </div>
        {text && (
            <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 animate-pulse">
                {text}
            </div>
        )}
    </div>
);

export class TransitionErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.warn('3D Transition skipped:', error?.message || error);
        this.props.onErrorComplete?.();
    }

    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

export class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, recoveredWebGL: false };
    }

    static getDerivedStateFromError(error) {
        const msg = String(error?.message || error || '');
        const isWebGLError =
            msg.includes('WebGL') ||
            msg.includes('THREE.') ||
            msg.includes('BindToCurrentSequence');

        if (isWebGLError && typeof window !== 'undefined' && !window.__SEASIDE_DISABLE_3D__) {
            window.__SEASIDE_DISABLE_3D__ = true;
            return { hasError: false, recoveredWebGL: true };
        }

        return { hasError: true, recoveredWebGL: isWebGLError };
    }

    componentDidCatch(error, info) {
        console.error('Client exception caught by AppErrorBoundary:', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen w-full flex items-center justify-center p-5 bg-gradient-to-br from-[#eef7e6] via-[#f0fdfa] to-[#e0f2fe] dark:from-[#040914] dark:via-[#071120] dark:to-[#050d1a] text-center">
                    <div className="max-w-sm w-full glass-panel rounded-3xl p-6 space-y-4">
                        <div
                            style={{
                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                            }}
                            className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto"
                        >
                            <img src="/logo-square.png" alt="GoodLedger" width={36} height={36} className="w-9 h-9 object-contain rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                {this.state.recoveredWebGL ? '3D Graphics Disabled on Browser' : 'Display Interrupted'}
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {this.state.recoveredWebGL
                                    ? 'WebGL is disabled in your browser settings. Tap below to continue in standard mode.'
                                    : 'An unexpected error occurred while rendering this view.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined') window.__SEASIDE_DISABLE_3D__ = true;
                                this.setState({ hasError: false });
                            }}
                            className="w-full h-10 px-4 rounded-xl text-white font-bold text-xs shadow-sm cursor-pointer active:scale-95 transition-all"
                            style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                        >
                            Continue
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export function DemoBanner({ bannerRef, onExitDemo }) {
    return (
        <>
            <div
                ref={bannerRef}
                role="status"
                className="fixed top-0 left-0 right-0 z-[45] bg-amber-50/95 dark:bg-[#191207]/95 backdrop-blur-xl border-b border-amber-300/80 dark:border-amber-500/30 shadow-2xs"
            >
                <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 min-h-[36px] flex items-center justify-between sm:justify-center gap-3 text-amber-900 dark:text-amber-200">
                    <div className="flex items-center gap-2 min-w-0">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" />
                            <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <span className="text-[11.5px] sm:text-xs font-bold leading-snug">
                            <strong className="font-black">Demo Sandbox</strong> — Synthetic data only. No transactions, scans, or changes are recorded.
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onExitDemo}
                        className="shrink-0 px-2.5 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:hover:bg-amber-400/25 border border-amber-500/35 dark:border-amber-400/30 text-[11px] font-extrabold text-amber-950 dark:text-amber-100 transition-colors cursor-pointer"
                    >
                        Exit Demo
                    </button>
                </div>
            </div>

            <div aria-hidden="true" style={{ height: 'var(--demo-banner-offset, 37px)' }} className="w-full shrink-0" />
        </>
    );
}

export function ToastStack({ toasts, dismissToast }) {
    if (!toasts.length) return null;

    return (
        <div className="toasts fixed bottom-24 md:bottom-12 right-4 z-50 flex flex-col items-end gap-3" aria-live="polite">
            {toasts.map((t) => (
                <div
                    key={t.id}
                    style={t.variant === 'success' ? { borderLeftColor: 'var(--store-accent, #6abf45)' } : undefined}
                    className={`toast bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl shadow-xl w-80 max-w-[calc(100vw-2rem)] flex items-start gap-3 border-l-4 ${
                        t.variant === 'destructive'
                            ? 'border-l-red-500'
                            : t.variant === 'success'
                                ? ''
                                : t.variant === 'warning'
                                    ? 'border-l-amber-500'
                                    : 'border-l-blue-500'
                    }`}
                >
                    <div className="flex-1">
                        <div className="toast__title font-semibold text-slate-900 dark:text-slate-100">{t.title}</div>
                        {t.description && <div className="toast__desc text-sm text-slate-600 dark:text-slate-300 mt-1">{t.description}</div>}
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="p-1 -mr-2 -mt-2 h-auto text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800 rounded-full"
                        onClick={() => dismissToast(t.id)}
                        aria-label="Dismiss toast"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                        </svg>
                    </Button>
                </div>
            ))}
        </div>
    );
}