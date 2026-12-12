// src/components/pos/ScanSalesListTour.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

const DEMO_STORE_ID = 900001;
const SCAN_TOUR_STORAGE_KEY = 'seaside_has_seen_scan_list_tour';

const SCAN_TOUR_STEPS = [
    {
        id: 'intro',
        targetId: null,
        title: '📷 Scan Sales Sheet Guide',
        description:
            'Extract handwritten or printed delivery logs with AI, link customers, and save the sheet photo—press Esc anytime to exit.',
        side: 'bottom'
    },
    {
        id: 'delivery-date',
        targetId: 'tour-scan-delivery-date',
        title: '1. Delivery Date',
        description:
            'Select the delivery date these scanned orders belong to before saving them to sales history.',
        side: 'bottom'
    },
    {
        id: 'sub-tabs',
        targetId: 'tour-scan-sub-tabs',
        title: '2. Scan New Sheet, Quota & Saved Images',
        description:
            'Switch between "Scan New Sheet" and "Saved Scan Images", check remaining daily scan uploads, or jump to the full archive.',
        side: 'bottom'
    },
    {
        id: 'capture-zone',
        targetId: 'tour-scan-capture-zone',
        title: '3. Take Photo or Upload Image',
        description:
            'Use "Take Photo" with your camera or "Upload Image" from your device to transcribe rows automatically (respecting daily and 1-minute scan limits).',
        side: 'bottom'
    },
    {
        id: 'save-bar',
        targetId: 'tour-scan-save-bar',
        title: '4. Save Sales & Scan Image',
        description:
            'Once rows are reviewed, click Save to record the sales, update credit/stock, and archive the scan image.',
        side: 'top'
    }
];

function isElementVisible(el) {
    if (!el || typeof window === 'undefined') return false;
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0.05 &&
        rect.width > 0 &&
        rect.height > 0
    );
}

function resolveIsDark(storeDarkMode) {
    if (typeof storeDarkMode === 'boolean') return storeDarkMode;
    if (typeof document !== 'undefined') {
        if (document.documentElement.classList.contains('dark')) return true;
        if (document.body?.classList.contains('dark')) return true;
    }
    return false;
}

export default function ScanSalesListTour({ isModalOpen = false, isBusy = false }) {
    const storeDarkMode = useStore((s) => s.darkMode);
    const isDemo = useStore((s) =>
        Boolean(s.user?.isDemo || Number(s.user?.store_id) === DEMO_STORE_ID)
    );
    const isDark = resolveIsDark(storeDarkMode);

    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState(null);
    const [hasAutoTriggered, setHasAutoTriggered] = useState(false);
    const scrollTimerRef = useRef(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    const closeTour = useCallback(() => {
        setIsOpen(false);
        if (isDemo || typeof window === 'undefined') return;
        try {
            localStorage.setItem(SCAN_TOUR_STORAGE_KEY, 'true');
        } catch {
            // Ignore storage restrictions
        }
    }, [isDemo]);

    const openTour = useCallback(() => {
        if (!isModalOpen) return;
        setStepIndex(0);
        setIsOpen(true);
    }, [isModalOpen]);

    useEffect(() => {
        if (!isModalOpen && isOpen) {
            setIsOpen(false);
        }
    }, [isModalOpen, isOpen]);

    useEffect(() => {
        if (!isModalOpen || hasAutoTriggered || isBusy || typeof window === 'undefined') {
            return undefined;
        }

        let hasSeen = false;
        if (!isDemo) {
            try {
                hasSeen = Boolean(localStorage.getItem(SCAN_TOUR_STORAGE_KEY));
            } catch {
                hasSeen = false;
            }
        }

        if (hasSeen) {
            setHasAutoTriggered(true);
            return undefined;
        }

        const timer = setTimeout(() => {
            const tabsReady = isElementVisible(document.getElementById('tour-scan-sub-tabs'));
            if (tabsReady && !isBusy) {
                setHasAutoTriggered(true);
                setStepIndex(0);
                setIsOpen(true);
            }
        }, 280);

        return () => clearTimeout(timer);
    }, [isModalOpen, isDemo, hasAutoTriggered, isBusy]);

    useEffect(() => {
        if (!isOpen || typeof window === 'undefined') {
            setTargetRect(null);
            return undefined;
        }

        const step = SCAN_TOUR_STEPS[stepIndex];
        if (!step?.targetId) {
            setTargetRect(null);
            return undefined;
        }

        const el = document.getElementById(step.targetId);
        if (!el || !isElementVisible(el)) {
            setTargetRect(null);
            return undefined;
        }

        if (step.id !== 'save-bar') {
            if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
            scrollTimerRef.current = setTimeout(() => {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 30);
        }

        const updateRect = () => {
            const currentEl = document.getElementById(step.targetId);
            if (!currentEl || !isElementVisible(currentEl)) {
                setTargetRect(null);
                return;
            }
            const rect = currentEl.getBoundingClientRect();
            const pad = 6;
            setTargetRect({
                top: Math.max(8, rect.top - pad),
                left: Math.max(8, rect.left - pad),
                width: Math.min(window.innerWidth - 16, rect.width + pad * 2),
                height: Math.min(window.innerHeight - 16, rect.height + pad * 2)
            });
        };

        const t1 = setTimeout(updateRect, 60);
        const t2 = setTimeout(updateRect, 240);

        window.addEventListener('resize', updateRect);
        window.addEventListener('scroll', updateRect, true);

        return () => {
            if (scrollTimerRef.current) {
                clearTimeout(scrollTimerRef.current);
                scrollTimerRef.current = null;
            }
            clearTimeout(t1);
            clearTimeout(t2);
            window.removeEventListener('resize', updateRect);
            window.removeEventListener('scroll', updateRect, true);
        };
    }, [isOpen, stepIndex]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeTour();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setStepIndex((prev) =>
                    prev < SCAN_TOUR_STEPS.length - 1 ? prev + 1 : prev
                );
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [isOpen, closeTour]);

    if (!mounted || !isModalOpen || typeof document === 'undefined' || !document.body) {
        return null;
    }

    const currentStep = SCAN_TOUR_STEPS[stepIndex] || SCAN_TOUR_STEPS[0];
    const isLastStep = stepIndex === SCAN_TOUR_STEPS.length - 1;

    const getPopoverStyle = () => {
        if (typeof window === 'undefined') return {};
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const width = Math.min(340, vw - 24);

        if (!targetRect) {
            return {
                top: '50%',
                left: '50%',
                width: `${width}px`,
                transform: 'translate(-50%, -50%)'
            };
        }

        const estHeight = 205;
        const gap = 12;
        const clampedLeft = Math.min(
            Math.max(12, targetRect.left + targetRect.width / 2 - width / 2),
            vw - width - 12
        );

        const belowTop = targetRect.top + targetRect.height + gap;
        const aboveTop = targetRect.top - estHeight - gap;

        if (currentStep.side === 'top') {
            if (aboveTop >= 12) {
                return { top: `${aboveTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
            }
            if (belowTop + estHeight <= vh - 12) {
                return { top: `${belowTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
            }
        } else {
            if (belowTop + estHeight <= vh - 12) {
                return { top: `${belowTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
            }
            if (aboveTop >= 12) {
                return { top: `${aboveTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
            }
        }

        return {
            top: `${Math.min(Math.max(12, vh / 2 - estHeight / 2), vh - estHeight - 12)}px`,
            left: `${clampedLeft}px`,
            width: `${width}px`
        };
    };

    const popoverStyle = {
        ...getPopoverStyle(),
        background: isDark
            ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(10, 16, 28, 0.99) 100%)'
            : 'linear-gradient(155deg, #ffffff 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.08) 100%)',
        color: isDark ? '#f1f5f9' : '#0f172a',
        border: '1.5px solid rgba(var(--store-accent-rgb, 106, 191, 69), 0.42)',
        boxShadow: isDark
            ? '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 28px rgba(var(--store-accent-rgb, 106, 191, 69), 0.22)'
            : '0 22px 45px -12px rgba(15, 23, 42, 0.25)'
    };

    const highlightBorderColor = isDark
        ? 'var(--store-accent, #6abf45)'
        : 'var(--store-accent-text, var(--store-accent, #6abf45))';

    return createPortal(
        <>
            {!isOpen && (
                <button
                    type="button"
                    onClick={openTour}
                    title="Replay Scan Guide"
                    aria-label="Replay Scan Guide"
                    style={{
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.38)',
                    }}
                    className={`fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-4 sm:right-6 z-[10001] flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg ${
                        isDark
                            ? 'bg-[#0f172a]/90 hover:bg-[#162238] text-slate-200 shadow-black/50'
                            : 'bg-white/95 hover:bg-white text-slate-700 shadow-slate-900/10'
                    }`}
                >
                    <HelpCircle
                        className="w-4 h-4"
                        style={{
                            color: isDark
                                ? 'var(--store-accent, #6abf45)'
                                : 'var(--store-accent-text, var(--store-accent, #6abf45))',
                        }}
                    />
                    <span className="hidden sm:inline">Scan Guide</span>
                </button>
            )}

            {isOpen && (
                <div
                    className="fixed inset-0 z-[10000] pointer-events-auto"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Scan Sales Sheet Guide"
                >
                    <div
                        onClick={closeTour}
                        className="fixed inset-0"
                        style={{
                            background: isDark ? 'rgba(2, 6, 23, 0.72)' : 'rgba(15, 23, 42, 0.48)'
                        }}
                    />

                    {targetRect && (
                        <div
                            className="fixed rounded-2xl pointer-events-none transition-all duration-200"
                            style={{
                                top: `${targetRect.top}px`,
                                left: `${targetRect.left}px`,
                                width: `${targetRect.width}px`,
                                height: `${targetRect.height}px`,
                                border: `2px solid ${highlightBorderColor}`,
                                boxShadow: isDark
                                    ? '0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 24px rgba(var(--store-accent-rgb, 106, 191, 69), 0.45)'
                                    : '0 0 0 9999px rgba(15, 23, 42, 0.48), 0 0 22px rgba(var(--store-accent-rgb, 106, 191, 69), 0.36)'
                            }}
                        />
                    )}

                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={popoverStyle}
                        className="fixed z-[10002] rounded-[22px] p-4 sm:p-5 backdrop-blur-xl transition-all duration-200"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <h3
                                className="text-[15px] sm:text-base font-extrabold tracking-tight leading-snug"
                                style={{ color: isDark ? '#ffffff' : '#0f172a' }}
                            >
                                {currentStep.title}
                            </h3>
                            <button
                                type="button"
                                onClick={closeTour}
                                aria-label="Close guide"
                                className="p-1 rounded-lg transition-colors cursor-pointer shrink-0"
                                style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p
                            className="text-xs sm:text-[13px] leading-relaxed mt-1.5"
                            style={{ color: isDark ? '#cbd5e1' : '#475569' }}
                        >
                            {currentStep.description}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-2">
                            <span
                                className="text-[11px] font-bold"
                                style={{
                                    color: isDark
                                        ? 'var(--store-accent, #6abf45)'
                                        : 'var(--store-accent-text, var(--store-accent, #6abf45))'
                                }}
                            >
                                {stepIndex + 1} of {SCAN_TOUR_STEPS.length}
                            </span>

                            <div className="flex items-center gap-1.5">
                                {stepIndex > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                                        className="px-2.5 py-1.5 rounded-[10px] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                        style={{
                                            background: isDark
                                                ? 'rgba(148, 163, 184, 0.16)'
                                                : 'rgba(15, 23, 42, 0.06)',
                                            border: isDark
                                                ? '1px solid rgba(148, 163, 184, 0.25)'
                                                : '1px solid rgba(15, 23, 42, 0.14)',
                                            color: isDark ? '#e2e8f0' : '#334155'
                                        }}
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                        <span>Back</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (isLastStep) {
                                            closeTour();
                                        } else {
                                            setStepIndex((i) =>
                                                Math.min(SCAN_TOUR_STEPS.length - 1, i + 1)
                                            );
                                        }
                                    }}
                                    className="px-3 py-1.5 rounded-[10px] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-all hover:brightness-95"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
                                        border: '1px solid rgba(255, 255, 255, 0.35)',
                                        color: '#ffffff',
                                        boxShadow:
                                            '0 4px 12px rgba(var(--store-accent-rgb, 106, 191, 69), 0.36)'
                                    }}
                                >
                                    <span>{isLastStep ? 'Got It' : 'Next →'}</span>
                                    {!isLastStep && <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>,
        document.body
    );
}