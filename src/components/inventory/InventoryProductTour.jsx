// src/components/inventory/InventoryProductTour.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

const INV_TOUR_STORAGE_KEY = 'seaside_has_seen_inventory_page_tour';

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

function hasActiveLoadingUi() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;

    const loadingNodes = document.querySelectorAll(
        '[data-loading="true"], [class*="loading-screen"], [class*="preloader"], div.fixed.inset-0.z-\\[999\\]'
    );
    for (const node of loadingNodes) {
        const rect = node.getBoundingClientRect();
        if (isElementVisible(node) && rect.width > 120 && rect.height > 120) {
            return true;
        }
    }

    const text = document.body?.innerText || '';
    if (
        text.includes('Loading Workspace...') ||
        text.includes('Loading Shift...') ||
        text.includes('Loading station inventory...')
    ) {
        return true;
    }

    return false;
}

function findStepElement(step) {
    if (!step || typeof document === 'undefined') return null;

    if (step.id === 'inv-list') {
        const desktopTable = document.getElementById('tour-inv-desktop-table');
        if (isElementVisible(desktopTable)) return desktopTable;
        const mobileList = document.getElementById('tour-inv-mobile-list');
        if (isElementVisible(mobileList)) return mobileList;
        return null;
    }

    if (!step.targetId) return null;
    const cleanId = String(step.targetId).replace(/^#/, '');
    return document.getElementById(cleanId);
}

function computeTargetRect(el) {
    if (!el || !isElementVisible(el) || typeof window === 'undefined') return null;

    const rect = el.getBoundingClientRect();
    const pad = 6;
    const clampedTop = Math.max(8, rect.top - pad);
    const clampedLeft = Math.max(8, rect.left - pad);
    const clampedWidth = Math.max(
        0,
        Math.min(window.innerWidth - 8, rect.right + pad) - clampedLeft
    );
    const clampedHeight = Math.max(
        0,
        Math.min(window.innerHeight - 8, rect.bottom + pad) - clampedTop
    );

    if (clampedWidth < 12 || clampedHeight < 12) return null;

    return {
        top: clampedTop,
        left: clampedLeft,
        width: clampedWidth,
        height: clampedHeight
    };
}

export default function InventoryProductTour({
                                                 isInventoryLoading = false,
                                                 viewMode = 'inventory'
                                             }) {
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

    const baseSteps = useMemo(() => {
        const list = [
            {
                id: 'inv-intro',
                targetId: null,
                centerPopover: true,
                isIntro: true,
                title: '📦 Inventory Management Guide',
                description:
                    'Track stock levels, filter low or out-of-stock items, record restocks or adjustments, and unbox bulk cases—press Esc anytime to exit.',
                side: 'bottom'
            },
            {
                id: 'inv-mode-toggle',
                targetId: 'tour-inv-mode-toggle',
                title: 'Stock Items vs. Break Bulk',
                description:
                    'Switch between "Stock Items" for standard inventory tracking and "Break Bulk" to convert wholesale cases into individual units.',
                side: 'bottom'
            }
        ];

        if (viewMode === 'convert') {
            list.push({
                id: 'inv-break-bulk',
                targetId: 'tour-inv-break-bulk',
                title: 'Case Conversion & Bulk Breaking',
                description:
                    'Open a parent wholesale pack to automatically add its converted units into child product stock.',
                side: 'top'
            });
            return list;
        }

        list.push(
            {
                id: 'inv-kpis',
                targetId: 'tour-inv-kpis',
                title: 'Stock Health KPIs',
                description:
                    'View Total SKUs, Healthy/Service items, Low Stock alerts, and Out of Stock counts at a glance.',
                side: 'bottom'
            },
            {
                id: 'inv-filters',
                targetId: 'tour-inv-filters',
                title: 'Search & Stock Status Filters',
                description:
                    'Press / to search by item name or barcode, and filter between All Items, Low Stock Only, or Out of Stock.',
                side: 'bottom'
            },
            {
                id: 'inv-list',
                targetId: 'tour-inv-desktop-table',
                title: 'Stock Levels, Restock & Adjust',
                description:
                    'Check current stock against minimum thresholds, click "+ Restock" to log incoming stock, or "− Adjust" for damage, loss, or corrections.',
                side: 'top'
            }
        );

        return list;
    }, [viewMode]);

    const steps = useMemo(() => {
        if (!isOpen || typeof document === 'undefined') {
            let n = 0;
            return baseSteps.map((s) => {
                if (s.isIntro) return s;
                n += 1;
                return { ...s, title: `${n}. ${s.title}` };
            });
        }

        const visible = baseSteps.filter((step) => {
            if (step.isIntro) return true;
            return isElementVisible(findStepElement(step));
        });

        let num = 0;
        return visible.map((step) => {
            if (step.isIntro) return step;
            num += 1;
            return {
                ...step,
                title: `${num}. ${step.title}`
            };
        });
    }, [baseSteps, isOpen]);

    const closeTour = useCallback(() => {
        setIsOpen(false);
        try {
            localStorage.setItem(INV_TOUR_STORAGE_KEY, 'true');
        } catch {
            // Ignore storage restrictions
        }
    }, []);

    const openTour = useCallback(() => {
        setStepIndex(0);
        setIsOpen(true);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || hasAutoTriggered) return;

        let hasSeen = false;
        try {
            hasSeen = Boolean(localStorage.getItem(INV_TOUR_STORAGE_KEY));
        } catch {
            hasSeen = false;
        }

        if (hasSeen) {
            setHasAutoTriggered(true);
            return;
        }

        let pollTimer = null;
        let settleTimer = null;
        let maxWaitTimer = null;
        let cancelled = false;

        const triggerOnce = () => {
            if (cancelled || hasAutoTriggered) return;
            setHasAutoTriggered(true);
            if (pollTimer) clearInterval(pollTimer);
            if (maxWaitTimer) clearTimeout(maxWaitTimer);

            settleTimer = setTimeout(() => {
                if (!cancelled) {
                    setStepIndex(0);
                    setIsOpen(true);
                }
            }, 260);
        };

        const checkReady = () => {
            if (cancelled || hasAutoTriggered) return;
            const anchorReady = Boolean(
                document.getElementById('tour-inv-mode-toggle') ||
                document.getElementById('tour-inv-kpis')
            );
            if (!isInventoryLoading && !hasActiveLoadingUi() && anchorReady) {
                triggerOnce();
            }
        };

        checkReady();
        pollTimer = setInterval(checkReady, 200);

        maxWaitTimer = setTimeout(() => {
            if (!hasActiveLoadingUi()) {
                triggerOnce();
            }
        }, 6000);

        return () => {
            cancelled = true;
            if (pollTimer) clearInterval(pollTimer);
            if (settleTimer) clearTimeout(settleTimer);
            if (maxWaitTimer) clearTimeout(maxWaitTimer);
        };
    }, [isInventoryLoading, hasAutoTriggered]);

    // Center each visible target step and measure its spotlight cutout box
    useEffect(() => {
        if (!isOpen || typeof window === 'undefined') {
            setTargetRect(null);
            return;
        }

        const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
        const step = steps[safeIdx];
        if (!step || (!step.targetId && step.id !== 'inv-list')) {
            setTargetRect(null);
            return;
        }

        let hasScrolled = false;
        let attempts = 0;

        const measureStepTarget = () => {
            const currentEl = findStepElement(step);
            if (!currentEl || !isElementVisible(currentEl)) {
                attempts += 1;
                if (attempts < 16) {
                    return false;
                }
                setTargetRect(null);
                return true;
            }

            if (!hasScrolled && !step.isIntro) {
                hasScrolled = true;
                currentEl.scrollIntoView({ behavior: 'auto', block: 'center' });
            }

            setTargetRect(computeTargetRect(currentEl));
            return true;
        };

        measureStepTarget();

        const retryTimer = setInterval(() => {
            if (measureStepTarget()) {
                clearInterval(retryTimer);
            }
        }, 50);

        const t1 = setTimeout(() => {
            const currentEl = findStepElement(step);
            if (currentEl && isElementVisible(currentEl) && !step.isIntro) {
                currentEl.scrollIntoView({ behavior: 'auto', block: 'center' });
            }
            measureStepTarget();
        }, 180);

        const t2 = setTimeout(() => measureStepTarget(), 340);

        const onViewportChange = () => {
            setTargetRect(computeTargetRect(findStepElement(step)));
        };

        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);

        return () => {
            clearInterval(retryTimer);
            clearTimeout(t1);
            clearTimeout(t2);
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('scroll', onViewportChange, true);
        };
    }, [isOpen, stepIndex, steps]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeTour();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [isOpen, closeTour, steps.length]);

    if (!mounted) return null;

    const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
    const currentStep = steps[safeIdx] || steps[0];
    const isLastStep = safeIdx === steps.length - 1;

    const getPopoverStyle = () => {
        if (typeof window === 'undefined') return {};
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const width = Math.min(340, vw - 24);

        if (!targetRect || currentStep?.centerPopover) {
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

        if (currentStep?.side === 'top' && aboveTop >= 12) {
            return { top: `${aboveTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
        }
        if (belowTop + estHeight <= vh - 12) {
            return { top: `${belowTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
        }
        if (aboveTop >= 12) {
            return { top: `${aboveTop}px`, left: `${clampedLeft}px`, width: `${width}px` };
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

    // Single-layer translucent dim so underlying workspace remains clearly visible
    const dimColor = isDark ? 'rgba(2, 6, 23, 0.48)' : 'rgba(15, 23, 42, 0.34)';

    return createPortal(
        <>
            <style jsx global>{`
                .seaside-inv-tour-overlay-root {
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
                    title="Replay Inventory Guide"
                    aria-label="Replay Inventory Guide"
                    style={{
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.38)',
                    }}
                    className={`fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-4 sm:right-6 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg ${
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
                    <span className="hidden sm:inline">Inventory Guide</span>
                </button>
            )}

            {isOpen && (
                <div
                    className="seaside-inv-tour-overlay-root fixed inset-0 z-[10000] pointer-events-auto"
                    style={{ background: 'transparent', backgroundColor: 'transparent' }}
                >
                    {/* Click-catcher: transparent when targetRect draws the cutout shadow so spotlighted areas never double-darken */}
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
                        aria-label={currentStep.title}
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
                                {safeIdx + 1} of {steps.length}
                            </span>

                            <div className="flex items-center gap-1.5">
                                {safeIdx > 0 && (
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
                                            setStepIndex((i) => Math.min(steps.length - 1, i + 1));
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