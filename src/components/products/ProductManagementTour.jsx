// src/components/products/ProductManagementTour.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

const PROD_PAGE_TOUR_KEY = 'seaside_has_seen_product_management_tour';
const PROD_MODAL_TOUR_KEY = 'seaside_has_seen_product_modal_tour';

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
        text.includes('Loading catalog...') ||
        text.includes('Loading products...')
    ) {
        return true;
    }

    return false;
}

function findStepElement(step) {
    if (!step || typeof document === 'undefined') return null;

    if (step.id === 'pm-intro') {
        return (
            document.getElementById('tour-prod-modal-card') ||
            document.getElementById('tour-prod-modal-footer')?.closest('[class*="max-w-"]') ||
            document.getElementById('tour-prod-modal-visual')?.closest('[class*="max-w-"]') ||
            null
        );
    }

    if (step.id === 'p-catalog') {
        const desktopTable = document.getElementById('tour-prod-desktop-table');
        if (isElementVisible(desktopTable)) return desktopTable;
        const mobileList = document.getElementById('tour-prod-mobile-list');
        if (isElementVisible(mobileList)) return mobileList;
        return null;
    }

    if (!step.targetId) return null;
    const cleanId = String(step.targetId).replace(/^#/, '');
    return document.getElementById(cleanId);
}

function computeTargetRect(el, step, isInsideModal) {
    if (!el || !isElementVisible(el) || typeof window === 'undefined') return null;

    const rect = el.getBoundingClientRect();
    const pad = step?.id === 'pm-intro' ? 4 : 6;

    let top = rect.top - pad;
    let left = rect.left - pad;
    let right = rect.right + pad;
    let bottom = rect.bottom + pad;

    // Clamp inner modal sections to the modal's scrollable body so highlights don't overlap sticky headers/footers
    if (isInsideModal && step?.id !== 'pm-intro' && step?.id !== 'pm-footer') {
        const scrollParent = el.closest('.overflow-y-auto');
        if (scrollParent && !scrollParent.classList.contains('fixed')) {
            const spRect = scrollParent.getBoundingClientRect();
            top = Math.max(top, spRect.top + 4);
            bottom = Math.min(bottom, spRect.bottom - 4);
        }
    }

    const clampedTop = Math.max(8, top);
    const clampedLeft = Math.max(8, left);
    const clampedWidth = Math.max(0, Math.min(window.innerWidth - 8, right) - clampedLeft);
    const clampedHeight = Math.max(0, Math.min(window.innerHeight - 8, bottom) - clampedTop);

    if (clampedWidth < 12 || clampedHeight < 12) return null;

    return {
        top: clampedTop,
        left: clampedLeft,
        width: clampedWidth,
        height: clampedHeight
    };
}

export default function ProductManagementTour({
                                                  isProductsLoading = false,
                                                  isModalOpen = false,
                                                  isEditing = false
                                              }) {
    const storeDarkMode = useStore((s) => s.darkMode);
    const isDark = resolveIsDark(storeDarkMode);

    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState(null);
    const [triggeredContexts, setTriggeredContexts] = useState({});

    useEffect(() => {
        setMounted(true);
    }, []);

    const contextKey = useMemo(() => (isModalOpen ? 'modal' : 'page'), [isModalOpen]);
    const prevContextRef = useRef(contextKey);

    const storageKey = useMemo(
        () => (contextKey === 'modal' ? PROD_MODAL_TOUR_KEY : PROD_PAGE_TOUR_KEY),
        [contextKey]
    );

    // Reset active tour cleanly when switching between the page and Add/Edit Product modal
    useEffect(() => {
        if (prevContextRef.current !== contextKey) {
            prevContextRef.current = contextKey;
            setIsOpen(false);
            setStepIndex(0);
            setTargetRect(null);
        }
    }, [contextKey]);

    const baseSteps = useMemo(() => {
        if (contextKey === 'modal') {
            return [
                {
                    id: 'pm-intro',
                    targetId: 'tour-prod-modal-card',
                    centerPopover: true,
                    isIntro: true,
                    title: isEditing ? '✏️ Edit Product Guide' : '➕ Add New Inventory Item Guide',
                    description: isEditing
                        ? 'Update the product visual, pricing, stock tracking, or bulk pack settings—press Esc anytime to exit.'
                        : 'Choose a 3D station visual or upload a photo, set pricing and profit margin, and configure stock tracking—press Esc anytime to exit.',
                    side: 'bottom'
                },
                {
                    id: 'pm-visual',
                    targetId: 'tour-prod-modal-visual',
                    title: 'Product Visual (3D Preset or Upload Photo)',
                    description:
                        'Select a 3D station preset (such as Purified Refill, Slim/Round Jug, or Bottled Water) or click "Upload Photo" for a uniform 400×400px image.',
                    side: 'bottom'
                },
                {
                    id: 'pm-info-pricing',
                    targetId: 'tour-prod-modal-info-pricing',
                    title: 'Details & Pricing / Profit Margin',
                    description:
                        'Enter Product Name, Category, and Barcode/SKU, then set Supplier Cost and Selling Price to preview live gross profit and margin.',
                    side: 'bottom'
                },
                {
                    id: 'pm-stock-bulk',
                    targetId: 'tour-prod-modal-stock-bulk',
                    title: 'Stock & Tracking Mode + Bulk Pack',
                    description:
                        'Toggle "Track Physical Stock" for inventory items (or keep service mode for walk-in refills) and optionally set a parent pack and units per case.',
                    side: 'top'
                },
                {
                    id: 'pm-footer',
                    targetId: 'tour-prod-modal-footer',
                    title: isEditing ? 'Update or Cancel' : 'Create Product or Cancel',
                    description: isEditing
                        ? 'Click "Update Product" to save your changes, or "Cancel" to close.'
                        : 'Click "Create Product" to save the new item to your POS catalog, or "Cancel" to close.',
                    side: 'top'
                }
            ];
        }

        return [
            {
                id: 'p-intro',
                targetId: null,
                centerPopover: true,
                isIntro: true,
                title: '📦 Product Management Guide',
                description:
                    'Manage refilling services, product visuals, stock levels, and POS visibility—press Esc anytime to exit.',
                side: 'bottom'
            },
            {
                id: 'p-actions',
                targetId: 'tour-prod-header-actions',
                title: 'Export CSV & Add Product',
                description:
                    'Download a CSV snapshot of your catalog or click "+ Add Product" to create a new item.',
                side: 'bottom'
            },
            {
                id: 'p-kpis',
                targetId: 'tour-prod-kpis',
                title: 'Catalog & Stock Summary',
                description:
                    'Quickly see total catalog items, items active in POS, hidden items, and low or out-of-stock products.',
                side: 'bottom'
            },
            {
                id: 'p-filters',
                targetId: 'tour-prod-filters',
                title: 'Search & Category Filter',
                description:
                    'Press / to search by product name or barcode, and filter the catalog by category.',
                side: 'bottom'
            },
            {
                id: 'p-catalog',
                targetId: 'tour-prod-desktop-table',
                title: 'Catalog & Quick Actions',
                description:
                    'Jump to Inventory to restock, toggle POS visibility with the eye icon, edit details/visuals, or delete an item.',
                side: 'top'
            }
        ];
    }, [contextKey, isEditing]);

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
            // In modal scroll containers, elements exist in DOM even if scrolled slightly out of view
            if (contextKey === 'modal') {
                return Boolean(findStepElement(step));
            }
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
    }, [baseSteps, isOpen, contextKey]);

    const closeTour = useCallback(() => {
        setIsOpen(false);
        try {
            localStorage.setItem(storageKey, 'true');
        } catch {
            // Ignore storage restrictions
        }
    }, [storageKey]);

    const openTour = useCallback(() => {
        setStepIndex(0);
        setIsOpen(true);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || triggeredContexts[contextKey]) return;
        if (contextKey === 'page' && isProductsLoading) return;
        if (contextKey === 'modal' && !isModalOpen) return;

        let hasSeen = false;
        try {
            hasSeen = Boolean(localStorage.getItem(storageKey));
        } catch {
            hasSeen = false;
        }

        if (hasSeen) {
            setTriggeredContexts((prev) => ({ ...prev, [contextKey]: true }));
            return;
        }

        let pollTimer = null;
        let settleTimer = null;
        let cancelled = false;

        const checkReady = () => {
            if (cancelled || triggeredContexts[contextKey]) return;
            if (contextKey === 'page' && (isProductsLoading || hasActiveLoadingUi())) return;

            const readyAnchor =
                contextKey === 'modal'
                    ? document.getElementById('tour-prod-modal-footer')
                    : document.getElementById('tour-prod-kpis');

            if (isElementVisible(readyAnchor)) {
                setTriggeredContexts((prev) => ({ ...prev, [contextKey]: true }));
                if (pollTimer) clearInterval(pollTimer);
                settleTimer = setTimeout(() => {
                    if (!cancelled) {
                        setStepIndex(0);
                        setIsOpen(true);
                    }
                }, 220);
            }
        };

        checkReady();
        pollTimer = setInterval(checkReady, 180);

        return () => {
            cancelled = true;
            if (pollTimer) clearInterval(pollTimer);
            if (settleTimer) clearTimeout(settleTimer);
        };
    }, [contextKey, storageKey, isProductsLoading, isModalOpen, triggeredContexts]);

    // Center each visible target step and measure its spotlight cutout box
    useEffect(() => {
        if (!isOpen || typeof window === 'undefined') {
            setTargetRect(null);
            return;
        }

        const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
        const step = steps[safeIdx];
        if (!step || (!step.targetId && step.id !== 'pm-intro' && step.id !== 'p-catalog')) {
            setTargetRect(null);
            return;
        }

        const isInsideModal = contextKey === 'modal';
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

            if (!hasScrolled && !step.isIntro && step.id !== 'pm-footer') {
                hasScrolled = true;
                currentEl.scrollIntoView({ behavior: 'auto', block: 'center' });
            }

            setTargetRect(computeTargetRect(currentEl, step, isInsideModal));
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
            if (currentEl && isElementVisible(currentEl) && !step.isIntro && step.id !== 'pm-footer') {
                currentEl.scrollIntoView({ behavior: 'auto', block: 'center' });
            }
            measureStepTarget();
        }, 180);

        const t2 = setTimeout(() => measureStepTarget(), 360);

        const onViewportChange = () => {
            setTargetRect(computeTargetRect(findStepElement(step), step, isInsideModal));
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
    }, [isOpen, stepIndex, steps, contextKey]);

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
    const isInsideModal = contextKey === 'modal';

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

    // Single-layer translucent dim so underlying workspace/modal remains clearly visible
    const dimColor = isDark ? 'rgba(2, 6, 23, 0.48)' : 'rgba(15, 23, 42, 0.34)';

    return createPortal(
        <>
            <style jsx global>{`
                .seaside-prod-tour-overlay-root {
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
                    title="Replay Product Guide"
                    aria-label="Replay Product Guide"
                    style={{
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.38)',
                    }}
                    className={`fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-4 sm:right-6 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg ${
                        isInsideModal ? 'z-[10001]' : 'z-40'
                    } ${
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
                    <span className="hidden sm:inline">
                        {isInsideModal ? 'Product Form Guide' : 'Product Guide'}
                    </span>
                </button>
            )}

            {isOpen && (
                <div
                    className="seaside-prod-tour-overlay-root fixed inset-0 z-[10000] pointer-events-auto"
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