// src/components/pos/ScanSalesListTour.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

const SCAN_TOUR_STORAGE_KEY = 'seaside_has_seen_scan_list_tour';

const BASE_SCAN_TOUR_STEPS = [
    {
        id: 'intro',
        targetId: 'tour-scan-modal-card',
        centerPopover: true,
        title: '📷 Scan Sales Sheet Guide',
        description:
            'Extract handwritten or printed delivery logs with AI, link customers, and save the sheet photo—press Esc anytime to exit.',
        side: 'bottom'
    },
    {
        id: 'delivery-date',
        targetId: 'tour-scan-delivery-date',
        title: 'Delivery Date',
        description:
            'Select the delivery date these scanned orders belong to before saving them to sales history.',
        side: 'bottom'
    },
    {
        id: 'sub-tabs',
        targetId: 'tour-scan-sub-tabs',
        title: 'Scan New Sheet, Quota & Saved Images',
        description:
            'Switch between "Scan New Sheet" and "Saved Scan Images", check remaining daily scan uploads, or jump to the full archive.',
        side: 'bottom'
    },
    {
        id: 'capture-zone',
        targetId: 'tour-scan-capture-zone',
        title: 'Take Photo or Upload Image',
        description:
            'Use "Take Photo" with your camera or "Upload Image" from your device to transcribe rows automatically.',
        side: 'bottom'
    },
    {
        id: 'save-bar',
        targetId: 'tour-scan-save-bar',
        title: 'Save Sales & Scan Image',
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

function findStepElement(step) {
    if (!step || typeof document === 'undefined') return null;
    if (step.id === 'intro') {
        return (
            document.getElementById('tour-scan-modal-card') ||
            document.getElementById('tour-scan-sub-tabs')?.parentElement ||
            null
        );
    }
    return step.targetId ? document.getElementById(step.targetId) : null;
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
    const isDark = resolveIsDark(storeDarkMode);

    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState(null);
    const [hasAutoTriggered, setHasAutoTriggered] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const activeSteps = useMemo(() => {
        if (!isOpen || typeof document === 'undefined') return BASE_SCAN_TOUR_STEPS;

        const visible = BASE_SCAN_TOUR_STEPS.filter((step) => {
            if (step.id === 'intro') return true;
            const el = findStepElement(step);
            return isElementVisible(el);
        });

        let num = 0;
        return visible.map((step) => {
            if (step.id === 'intro') return step;
            num += 1;
            return {
                ...step,
                title: `${num}. ${step.title}`
            };
        });
    }, [isOpen]);

    const closeTour = useCallback(() => {
        setIsOpen(false);
        try {
            localStorage.setItem(SCAN_TOUR_STORAGE_KEY, 'true');
        } catch {
            // Ignore storage restrictions
        }
    }, []);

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

    // Auto-launch once on first time opening ScanSalesListModal after UI settles
    useEffect(() => {
        if (!isModalOpen || hasAutoTriggered || isBusy || typeof window === 'undefined') return;

        let hasSeen = false;
        try {
            hasSeen = Boolean(localStorage.getItem(SCAN_TOUR_STORAGE_KEY));
        } catch {
            hasSeen = false;
        }

        if (hasSeen) {
            setHasAutoTriggered(true);
            return;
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
    }, [isModalOpen, hasAutoTriggered, isBusy]);

    // Measure active target element for clear spotlight cutout
    useEffect(() => {
        if (!isOpen || typeof window === 'undefined') {
            setTargetRect(null);
            return;
        }

        const step = activeSteps[stepIndex] || activeSteps[0];
        const el = findStepElement(step);

        if (!el || !isElementVisible(el)) {
            setTargetRect(null);
            return;
        }

        if (step.id !== 'save-bar' && step.id !== 'intro') {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        const updateRect = () => {
            const currentEl = findStepElement(step);
            if (!currentEl || !isElementVisible(currentEl)) {
                setTargetRect(null);
                return;
            }
            const rect = currentEl.getBoundingClientRect();
            const pad = step.id === 'intro' ? 4 : 6;
            setTargetRect({
                top: Math.max(6, rect.top - pad),
                left: Math.max(6, rect.left - pad),
                width: Math.min(window.innerWidth - 12, rect.width + pad * 2),
                height: Math.min(window.innerHeight - 12, rect.height + pad * 2)
            });
        };

        updateRect();
        const t1 = setTimeout(updateRect, 60);
        const t2 = setTimeout(updateRect, 240);

        window.addEventListener('resize', updateRect);
        window.addEventListener('scroll', updateRect, true);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            window.removeEventListener('resize', updateRect);
            window.removeEventListener('scroll', updateRect, true);
        };
    }, [isOpen, stepIndex, activeSteps]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeTour();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setStepIndex((prev) =>
                    prev < activeSteps.length - 1 ? prev + 1 : prev
                );
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [isOpen, closeTour, activeSteps.length]);

    if (!mounted || !isModalOpen) return null;

    const safeIndex = Math.min(stepIndex, Math.max(0, activeSteps.length - 1));
    const currentStep = activeSteps[safeIndex] || activeSteps[0];
    const isLastStep = safeIndex === activeSteps.length - 1;

    const getPopoverStyle = () => {
        if (typeof window === 'undefined') return {};
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const width = Math.min(340, vw - 24);

        if (!targetRect || currentStep.centerPopover) {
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
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
        background: isDark
            ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.96) 0%, rgba(10, 16, 28, 0.98) 100%)'
            : 'linear-gradient(155deg, #ffffff 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.08) 100%)',
        color: isDark ? '#f1f5f9' : '#0f172a',
        border: '1.5px solid rgba(var(--store-accent-rgb, 106, 191, 69), 0.45)',
        boxShadow: isDark
            ? '0 25px 50px -12px rgba(0, 0, 0, 0.85), 0 0 24px rgba(var(--store-accent-rgb, 106, 191, 69), 0.2)'
            : '0 22px 45px -12px rgba(15, 23, 42, 0.25)'
    };

    const highlightBorderColor = isDark
        ? 'var(--store-accent, #6abf45)'
        : 'var(--store-accent-text, var(--store-accent, #6abf45))';

    // Single-layer dim outside the spotlight cutout (never double-stacks over the modal)
    const dimColor = isDark ? 'rgba(2, 6, 23, 0.46)' : 'rgba(15, 23, 42, 0.34)';

    return createPortal(
        <>
            <style jsx global>{`
                .seaside-scan-tour-overlay-root {
                    background: transparent !important;
                    background-color: transparent !important;
                    background-image: none !important;
                    backdrop-filter: none !important;
                    -webkit-backdrop-filter: none !important;
                }
            `}</style>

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
                    className="seaside-scan-tour-overlay-root fixed inset-0 z-[10000] pointer-events-auto"
                    style={{ background: 'transparent', backgroundColor: 'transparent' }}
                >
                    {/* Click-catcher: transparent whenever targetRect provides the cutout shadow so the spotlighted area stays 100% bright */}
                    <div
                        onClick={closeTour}
                        className="fixed inset-0"
                        style={{
                            background: targetRect ? 'transparent' : dimColor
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
                                background: 'transparent',
                                border: `2px solid ${highlightBorderColor}`,
                                boxShadow: `0 0 0 9999px ${dimColor}, 0 0 22px rgba(var(--store-accent-rgb, 106, 191, 69), 0.4)`
                            }}
                        />
                    )}

                    {/* Dialog role lives on the popover card itself, NOT on the full-screen wrapper */}
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Scan Sales Sheet Guide"
                        onClick={(e) => e.stopPropagation()}
                        style={popoverStyle}
                        className="fixed z-[10002] rounded-[22px] p-4 sm:p-5 backdrop-blur-xl transition-all duration-200"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div
                                role="heading"
                                aria-level={3}
                                className="text-[15px] sm:text-base font-extrabold tracking-tight leading-snug"
                                style={{
                                    color: isDark ? '#ffffff' : '#0f172a',
                                    textShadow: 'none'
                                }}
                            >
                                {currentStep.title}
                            </div>
                            <button
                                type="button"
                                onClick={closeTour}
                                aria-label="Close guide"
                                className="p-1 rounded-lg transition-colors cursor-pointer shrink-0 hover:opacity-80"
                                style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p
                            className="text-xs sm:text-[13px] leading-relaxed mt-1.5"
                            style={{
                                color: isDark ? '#cbd5e1' : '#475569',
                                textShadow: 'none'
                            }}
                        >
                            {currentStep.description}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-2">
                            <span
                                className="text-[11px] font-bold"
                                style={{
                                    color: isDark
                                        ? 'var(--store-accent, #6abf45)'
                                        : 'var(--store-accent-text, var(--store-accent, #6abf45))',
                                    textShadow: 'none'
                                }}
                            >
                                {safeIndex + 1} of {activeSteps.length}
                            </span>

                            <div className="flex items-center gap-1.5">
                                {safeIndex > 0 && (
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
                                            color: isDark ? '#e2e8f0' : '#334155',
                                            textShadow: 'none'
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
                                                Math.min(activeSteps.length - 1, i + 1)
                                            );
                                        }
                                    }}
                                    className="px-3 py-1.5 rounded-[10px] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-all hover:brightness-95"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.82) 100%)',
                                        border: '1px solid rgba(255, 255, 255, 0.35)',
                                        color: '#ffffff',
                                        textShadow: 'none',
                                        boxShadow:
                                            '0 4px 12px rgba(var(--store-accent-rgb, 106, 191, 69), 0.36)'
                                    }}
                                >
                                    <span>{isLastStep ? 'Got It' : 'Next'}</span>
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