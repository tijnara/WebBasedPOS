// src/components/dashboard/DashboardProductTour.jsx
import React, { useEffect, useRef, useCallback } from 'react';
import { HelpCircle } from 'lucide-react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useStore } from '../../store/useStore';

const DASHBOARD_TOUR_STORAGE_KEY = 'seaside_has_seen_dashboard_tour';

function isElementVisible(el) {
    if (!el) return false;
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
    if (text.includes('Loading Shift...') || text.includes('Loading Workspace...')) {
        return true;
    }

    return false;
}

export default function DashboardProductTour({
                                                 isDataLoading = false,
                                                 focusSection = 'all',
                                                 onResetFocus
                                             }) {
    const darkMode = useStore((s) => s.darkMode);
    const driverInstanceRef = useRef(null);
    const hasAutoTriggeredRef = useRef(false);

    const launchTour = useCallback(() => {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;

        if (focusSection !== 'all' && typeof onResetFocus === 'function') {
            onResetFocus();
        }

        if (driverInstanceRef.current) {
            driverInstanceRef.current.destroy();
        }

        const isDesktop = window.innerWidth >= 768;
        const commandBarEl =
            document.getElementById('tour-dash-command-bar') ||
            document.querySelector('[aria-label="Workspace Command Bar"]');
        if (commandBarEl && !commandBarEl.id) {
            commandBarEl.id = 'tour-dash-command-bar';
        }

        const sidebarEl = document.getElementById('tour-dash-sidebar');
        const desktopTopbar = document.getElementById('tour-dash-topbar');
        const mobileTopbar = document.getElementById('tour-dash-mobile-topbar');
        const resolvedTopbarId =
            !isDesktop && isElementVisible(mobileTopbar)
                ? 'tour-dash-mobile-topbar'
                : isElementVisible(desktopTopbar)
                    ? 'tour-dash-topbar'
                    : null;

        const steps = [
            {
                popover: {
                    title: '📊 Welcome to Seaside Dashboard',
                    description:
                        'Explore your operations center—featuring live Manila shift metrics, focus filters, quick-sale cash drawer updates, and interactive analytics. Press Esc anytime to exit.',
                    align: 'center'
                }
            }
        ];

        if (isElementVisible(commandBarEl)) {
            steps.push({
                element: '#tour-dash-command-bar',
                popover: {
                    title: `${steps.length}. Workspace Command Bar`,
                    description:
                        'Check live Shift Active status and cash drawer balance, filter between All Metrics, Sales & Charts, or Station Ops, export a CSV summary, or jump to New POS Order.',
                    side: 'bottom',
                    align: 'start'
                }
            });
        }

        if (isElementVisible(document.getElementById('tour-dash-kpis'))) {
            steps.push({
                element: '#tour-dash-kpis',
                popover: {
                    title: `${steps.length}. Executive Sales & Quick-Sale KPIs`,
                    description:
                        'Track Today’s Sales, This Month, This Week, and All-Time Lifetime Sales with pace bars, container volume, and quick refill logging.',
                    side: 'bottom',
                    align: 'center'
                }
            });
        }

        if (isDesktop && isElementVisible(sidebarEl)) {
            steps.push({
                element: '#tour-dash-sidebar',
                popover: {
                    title: `${steps.length}. Navigation & Station Modules`,
                    description:
                        'Navigate across POS checkout, Sale History, Customers, Maintenance, Catalog & Inventory, Expenses, Debt Management, and Admin Messages.',
                    side: 'right',
                    align: 'center'
                }
            });
        }

        if (resolvedTopbarId) {
            steps.push({
                element: `#${resolvedTopbarId}`,
                popover: {
                    title: `${steps.length}. Live Clock, Alerts & Profile`,
                    description:
                        'View your cash drawer pill, live Philippine Standard Time (Asia/Manila) clock, notifications, and theme switcher.',
                    side: 'bottom',
                    align: 'end'
                }
            });
        }

        if (isElementVisible(document.getElementById('tour-dash-operations'))) {
            steps.push({
                element: '#tour-dash-operations',
                popover: {
                    title: `${steps.length}. Filtration, Fleet, Payroll & CRM`,
                    description:
                        'Monitor filter and vehicle maintenance countdowns, apply payroll deductions, and review recent customer activity.',
                    side: 'top',
                    align: 'center'
                }
            });
        }

        if (isElementVisible(document.getElementById('tour-dash-analytics'))) {
            steps.push({
                element: '#tour-dash-analytics',
                popover: {
                    title: `${steps.length}. Interactive Analytics & Top Customers`,
                    description:
                        'Switch Sales Performance views, toggle Revenue vs. Gallons in Period Comparison, inspect product share, and explore Top Customers.',
                    side: 'top',
                    align: 'center'
                }
            });
        }

        const tourObj = driver({
            showProgress: true,
            animate: true,
            allowClose: true,
            overlayOpacity: darkMode ? 0.74 : 0.52,
            stagePadding: 8,
            stageRadius: 18,
            popoverClass: darkMode
                ? 'seaside-driver-popover dark-tour'
                : 'seaside-driver-popover light-tour',
            progressText: '{{current}} of {{total}}',
            nextBtnText: 'Next →',
            prevBtnText: '← Back',
            doneBtnText: 'Done',
            onDestroyed: () => {
                try {
                    localStorage.setItem(DASHBOARD_TOUR_STORAGE_KEY, 'true');
                } catch {
                    // Ignore storage restrictions
                }
            },
            steps
        });

        driverInstanceRef.current = tourObj;
        tourObj.drive();
    }, [darkMode, focusSection, onResetFocus]);

    useEffect(() => {
        if (typeof window === 'undefined' || hasAutoTriggeredRef.current) return;

        let hasSeen = false;
        try {
            hasSeen = Boolean(localStorage.getItem(DASHBOARD_TOUR_STORAGE_KEY));
        } catch {
            hasSeen = false;
        }

        if (hasSeen) {
            hasAutoTriggeredRef.current = true;
            return;
        }

        let pollTimer = null;
        let settleTimer = null;
        let maxWaitTimer = null;
        let cancelled = false;

        const triggerOnce = () => {
            if (cancelled || hasAutoTriggeredRef.current) return;
            hasAutoTriggeredRef.current = true;
            if (pollTimer) clearInterval(pollTimer);
            if (maxWaitTimer) clearTimeout(maxWaitTimer);

            settleTimer = setTimeout(() => {
                if (!cancelled && isElementVisible(document.getElementById('tour-dash-kpis'))) {
                    launchTour();
                }
            }, 300);
        };

        const checkReady = () => {
            if (cancelled || hasAutoTriggeredRef.current) return;
            const kpisReady = isElementVisible(document.getElementById('tour-dash-kpis'));
            if (!isDataLoading && !hasActiveLoadingUi() && kpisReady) {
                triggerOnce();
            }
        };

        checkReady();
        pollTimer = setInterval(checkReady, 200);

        maxWaitTimer = setTimeout(() => {
            if (!hasActiveLoadingUi() && isElementVisible(document.getElementById('tour-dash-kpis'))) {
                triggerOnce();
            }
        }, 6000);

        return () => {
            cancelled = true;
            if (pollTimer) clearInterval(pollTimer);
            if (settleTimer) clearTimeout(settleTimer);
            if (maxWaitTimer) clearTimeout(maxWaitTimer);
        };
    }, [isDataLoading, launchTour]);

    useEffect(() => {
        return () => {
            if (driverInstanceRef.current) {
                driverInstanceRef.current.destroy();
            }
        };
    }, []);

    return (
        <>
            <style jsx global>{`
                .driver-popover.seaside-driver-popover {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    border-radius: 22px;
                    padding: 18px 20px;
                    max-width: 340px;
                    backdrop-filter: blur(18px);
                }

                .driver-popover.seaside-driver-popover.dark-tour {
                    background: linear-gradient(180deg, rgba(15, 23, 42, 0.97) 0%, rgba(10, 16, 28, 0.99) 100%);
                    color: #f1f5f9;
                    border: 1.5px solid rgba(163, 230, 53, 0.4);
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.85), 0 0 28px rgba(132, 204, 22, 0.18);
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-title {
                    font-size: 16px;
                    font-weight: 800;
                    color: #ffffff;
                    letter-spacing: -0.01em;
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-description {
                    font-size: 13px;
                    line-height: 1.55;
                    color: #cbd5e1;
                    margin-top: 6px;
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-progress-text {
                    font-size: 11px;
                    font-weight: 700;
                    color: #a3e635;
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-close-btn {
                    color: #94a3b8;
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-close-btn:hover {
                    color: #ffffff;
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-arrow-side-left.driver-popover-arrow {
                    border-left-color: rgba(15, 23, 42, 0.97);
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-arrow-side-right.driver-popover-arrow {
                    border-right-color: rgba(15, 23, 42, 0.97);
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-arrow-side-top.driver-popover-arrow {
                    border-top-color: rgba(15, 23, 42, 0.97);
                }
                .driver-popover.seaside-driver-popover.dark-tour .driver-popover-arrow-side-bottom.driver-popover-arrow {
                    border-bottom-color: rgba(15, 23, 42, 0.97);
                }

                .driver-popover.seaside-driver-popover.light-tour {
                    background: linear-gradient(155deg, #ffffff 0%, #f0fdf8 100%);
                    color: #0f172a;
                    border: 1.5px solid rgba(16, 185, 129, 0.35);
                    box-shadow: 0 22px 45px -12px rgba(15, 23, 42, 0.25);
                }
                .driver-popover.seaside-driver-popover.light-tour .driver-popover-title {
                    font-size: 16px;
                    font-weight: 800;
                    color: #0f172a;
                }
                .driver-popover.seaside-driver-popover.light-tour .driver-popover-description {
                    font-size: 13px;
                    line-height: 1.55;
                    color: #475569;
                    margin-top: 6px;
                }
                .driver-popover.seaside-driver-popover.light-tour .driver-popover-progress-text {
                    font-size: 11px;
                    font-weight: 800;
                    color: #059669;
                }

                .driver-popover.seaside-driver-popover .driver-popover-footer {
                    margin-top: 14px;
                }
                .driver-popover.seaside-driver-popover .driver-popover-prev-btn {
                    border-radius: 10px;
                    padding: 6px 11px;
                    font-size: 12px;
                    font-weight: 700;
                    text-shadow: none;
                    background: rgba(148, 163, 184, 0.14);
                    border: 1px solid rgba(148, 163, 184, 0.25);
                    color: inherit;
                }
                .driver-popover.seaside-driver-popover .driver-popover-next-btn {
                    border-radius: 10px;
                    padding: 6px 13px;
                    font-size: 12px;
                    font-weight: 800;
                    text-shadow: none;
                    background: linear-gradient(90deg, #84cc16 0%, #10b981 100%);
                    border: none;
                    color: #052e16;
                    box-shadow: 0 4px 12px rgba(132, 204, 22, 0.35);
                }
                .driver-popover.seaside-driver-popover .driver-popover-next-btn:hover {
                    filter: brightness(1.06);
                }
            `}</style>

            <button
                type="button"
                onClick={launchTour}
                title="Replay Dashboard Guide"
                aria-label="Replay Dashboard Guide"
                className={`fixed bottom-28 md:bottom-6 right-4 sm:right-6 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg ${
                    darkMode
                        ? 'bg-[#0f172a]/90 hover:bg-[#162238] border-lime-400/35 text-slate-200 shadow-black/50'
                        : 'bg-white/95 hover:bg-emerald-50 border-emerald-500/30 text-slate-700 shadow-teal-900/10'
                }`}
            >
                <HelpCircle
                    className={`w-4 h-4 ${darkMode ? 'text-lime-400' : 'text-emerald-600'}`}
                />
                <span className="hidden sm:inline">Dashboard Guide</span>
            </button>
        </>
    );
}