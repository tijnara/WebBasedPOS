// src/components/tracking/MaintenanceTrackingTour.jsx
import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import { HelpCircle } from 'lucide-react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useStore } from '../../store/useStore';

const MAINT_PAGE_TOUR_KEY = 'seaside_has_seen_maintenance_page_tour';
const MAINT_WATER_MODAL_TOUR_KEY = 'seaside_has_seen_water_test_modal_tour';
const MAINT_VEHICLE_MODAL_TOUR_KEY = 'seaside_has_seen_manage_vehicles_modal_tour';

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
    if (
        text.includes('Loading Workspace...') ||
        text.includes('Loading Shift...') ||
        text.includes('Loading maintenance records...')
    ) {
        return true;
    }

    return false;
}

export default function MaintenanceTrackingTour({
                                                    isDataLoading = false,
                                                    activeTab = 'filters',
                                                    isWaterTestModalOpen = false,
                                                    isManageVehiclesModalOpen = false
                                                }) {
    const darkMode = useStore((s) => s.darkMode);
    const driverInstanceRef = useRef(null);
    const triggeredContextsRef = useRef({});

    const contextKey = useMemo(() => {
        if (isWaterTestModalOpen) return 'water-modal';
        if (isManageVehiclesModalOpen) return 'vehicle-modal';
        return 'page';
    }, [isWaterTestModalOpen, isManageVehiclesModalOpen]);

    const storageKey = useMemo(() => {
        if (contextKey === 'water-modal') return MAINT_WATER_MODAL_TOUR_KEY;
        if (contextKey === 'vehicle-modal') return MAINT_VEHICLE_MODAL_TOUR_KEY;
        return MAINT_PAGE_TOUR_KEY;
    }, [contextKey]);

    const launchTour = useCallback(() => {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;

        if (driverInstanceRef.current) {
            driverInstanceRef.current.destroy();
        }

        let steps = [];

        if (contextKey === 'water-modal') {
            steps = [
                {
                    popover: {
                        title: '🧪 Water Test Schedule Guide',
                        description:
                            'Configure lab test types, recurring intervals, schedule date/time, and status notes—press Esc anytime to exit.',
                        align: 'center'
                    }
                }
            ];

            if (isElementVisible(document.getElementById('tour-wt-type-section'))) {
                steps.push({
                    element: '#tour-wt-type-section',
                    popover: {
                        title: `${steps.length}. Test Title & Laboratory Type`,
                        description:
                            'Choose a saved water test type or click "Add New Type" to create and save a custom test cycle.',
                        side: 'bottom',
                        align: 'start'
                    }
                });
            }

            if (isElementVisible(document.getElementById('tour-wt-schedule-fields'))) {
                steps.push({
                    element: '#tour-wt-schedule-fields',
                    popover: {
                        title: `${steps.length}. Schedule Date, Time & Cycle`,
                        description:
                            'Set the next scheduled test date, Manila time, recurring cycle interval in days, and instructions.',
                        side: 'bottom',
                        align: 'center'
                    }
                });
            }

            if (isElementVisible(document.getElementById('tour-wt-footer'))) {
                steps.push({
                    element: '#tour-wt-footer',
                    popover: {
                        title: `${steps.length}. Save or Cancel`,
                        description:
                            'Click "Save Schedule" to update the live countdown card, or "Cancel" to close.',
                        side: 'top',
                        align: 'end'
                    }
                });
            }
        } else if (contextKey === 'vehicle-modal') {
            steps = [
                {
                    popover: {
                        title: '🚚 Manage Vehicles Guide',
                        description:
                            'Add, edit, or remove delivery vehicles and set their maintenance intervals—press Esc anytime to exit.',
                        align: 'center'
                    }
                }
            ];

            if (isElementVisible(document.getElementById('tour-veh-form'))) {
                steps.push({
                    element: '#tour-veh-form',
                    popover: {
                        title: `${steps.length}. Add or Edit Vehicle`,
                        description:
                            'Enter the vehicle name, maintenance interval in days, last maintained date, and servicing notes.',
                        side: 'bottom',
                        align: 'start'
                    }
                });
            }

            if (isElementVisible(document.getElementById('tour-veh-list'))) {
                steps.push({
                    element: '#tour-veh-list',
                    popover: {
                        title: `${steps.length}. Registered Fleet List`,
                        description:
                            'Edit an existing vehicle or delete a vehicle from the fleet.',
                        side: 'top',
                        align: 'center'
                    }
                });
            }
        } else {
            steps = [
                {
                    popover: {
                        title: '🛠️ Filter & Maintenance Guide',
                        description:
                            'Track filtration stage lifespans, water quality test schedules, and delivery fleet servicing—press Esc anytime to exit.',
                        align: 'center'
                    }
                }
            ];

            if (isElementVisible(document.getElementById('tour-maint-admin-actions'))) {
                steps.push({
                    element: '#tour-maint-admin-actions',
                    popover: {
                        title: `${steps.length}. Water Test & Vehicle Controls`,
                        description:
                            'Open "Water Test Schedule" to configure lab test dates/types, or "Manage Vehicles" to add and edit fleet units.',
                        side: 'bottom',
                        align: 'start'
                    }
                });
            }

            if (isElementVisible(document.getElementById('tour-maint-tabs'))) {
                steps.push({
                    element: '#tour-maint-tabs',
                    popover: {
                        title: `${steps.length}. Water Filters & Fleet Tabs`,
                        description:
                            'Switch between "Water Filters" and "Fleet & Logistics" to view lifespans and overdue badges.',
                        side: 'bottom',
                        align: 'center'
                    }
                });
            }

            if (activeTab === 'filters') {
                if (isElementVisible(document.getElementById('tour-maint-filter-list'))) {
                    steps.push({
                        element: '#tour-maint-filter-list',
                        popover: {
                            title: `${steps.length}. Filter Lifespan & Volume Cards`,
                            description:
                                'Inspect days remaining, container volume progress, replacement history, and record replacements.',
                            side: 'top',
                            align: 'center'
                        }
                    });
                }

                if (isElementVisible(document.getElementById('tour-maint-filter-sidebar'))) {
                    steps.push({
                        element: '#tour-maint-filter-sidebar',
                        popover: {
                            title: `${steps.length}. Filter Alerts & Water Test Countdown`,
                            description:
                                'View overdue filter status and track the upcoming water quality test countdown or log a completed test.',
                            side: 'left',
                            align: 'center'
                        }
                    });
                }
            } else if (isElementVisible(document.getElementById('tour-maint-vehicle-list'))) {
                steps.push({
                    element: '#tour-maint-vehicle-list',
                    popover: {
                        title: `${steps.length}. Vehicle Fleet Maintenance Cards`,
                        description:
                            'Check elapsed days and remaining time for each vehicle, view maintenance history, or record servicing.',
                        side: 'top',
                        align: 'center'
                    }
                });
            }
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
            doneBtnText: 'Got It',
            onDestroyed: () => {
                try {
                    localStorage.setItem(storageKey, 'true');
                } catch {
                    // Ignore storage restrictions
                }
            },
            steps
        });

        driverInstanceRef.current = tourObj;
        tourObj.drive();
    }, [darkMode, contextKey, activeTab, storageKey]);

    useEffect(() => {
        if (!isWaterTestModalOpen && !isManageVehiclesModalOpen) return;
        const activeModalKey = isWaterTestModalOpen ? 'water-modal' : 'vehicle-modal';
        return () => {
            if (
                driverInstanceRef.current &&
                contextKey === activeModalKey
            ) {
                driverInstanceRef.current.destroy();
            }
        };
    }, [isWaterTestModalOpen, isManageVehiclesModalOpen, contextKey]);

    useEffect(() => {
        if (typeof window === 'undefined' || triggeredContextsRef.current[contextKey]) return;

        if (contextKey === 'page' && isDataLoading) return;
        if (contextKey === 'water-modal' && !isWaterTestModalOpen) return;
        if (contextKey === 'vehicle-modal' && !isManageVehiclesModalOpen) return;

        let hasSeen = false;
        try {
            hasSeen = Boolean(localStorage.getItem(storageKey));
        } catch {
            hasSeen = false;
        }

        if (hasSeen) {
            triggeredContextsRef.current[contextKey] = true;
            return;
        }

        let pollTimer = null;
        let settleTimer = null;
        let maxWaitTimer = null;
        let cancelled = false;

        const triggerOnce = () => {
            if (cancelled || triggeredContextsRef.current[contextKey]) return;
            triggeredContextsRef.current[contextKey] = true;
            if (pollTimer) clearInterval(pollTimer);
            if (maxWaitTimer) clearTimeout(maxWaitTimer);

            settleTimer = setTimeout(() => {
                if (!cancelled) {
                    launchTour();
                }
            }, 250);
        };

        const checkReady = () => {
            if (cancelled || triggeredContextsRef.current[contextKey]) return;
            if (contextKey === 'page' && (isDataLoading || hasActiveLoadingUi())) return;

            const readyAnchor =
                contextKey === 'water-modal'
                    ? document.getElementById('tour-wt-footer')
                    : contextKey === 'vehicle-modal'
                        ? document.getElementById('tour-veh-form')
                        : document.getElementById('tour-maint-tabs');

            if (isElementVisible(readyAnchor)) {
                triggerOnce();
            }
        };

        checkReady();
        pollTimer = setInterval(checkReady, 180);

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
    }, [
        contextKey,
        storageKey,
        isDataLoading,
        isWaterTestModalOpen,
        isManageVehiclesModalOpen,
        launchTour
    ]);

    useEffect(() => {
        return () => {
            if (driverInstanceRef.current) {
                driverInstanceRef.current.destroy();
            }
        };
    }, []);

    const isInsideModal = contextKey !== 'page';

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
                title="Replay Maintenance Guide"
                aria-label="Replay Maintenance Guide"
                className={`fixed bottom-28 md:bottom-6 right-4 sm:right-6 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg ${
                    isInsideModal ? 'z-[10001]' : 'z-40'
                } ${
                    darkMode
                        ? 'bg-[#0f172a]/90 hover:bg-[#162238] border-lime-400/35 text-slate-200 shadow-black/50'
                        : 'bg-white/95 hover:bg-emerald-50 border-emerald-500/30 text-slate-700 shadow-teal-900/10'
                }`}
            >
                <HelpCircle
                    className={`w-4 h-4 ${darkMode ? 'text-lime-400' : 'text-emerald-600'}`}
                />
                <span className="hidden sm:inline">
                    {contextKey === 'water-modal'
                        ? 'Schedule Guide'
                        : contextKey === 'vehicle-modal'
                            ? 'Fleet Modal Guide'
                            : 'Maintenance Guide'}
                </span>
            </button>
        </>
    );
}