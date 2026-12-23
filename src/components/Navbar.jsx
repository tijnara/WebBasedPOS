// src/components/Navbar.jsx
import React from 'react';
import { useRouter } from 'next/router';
import { Sun, Moon, LogOut, User, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from './ui';
import { APPLE_GREEN_HEX, SIDEBAR_EASE, STANDALONE_ROUTES } from './navbar/navbarConfig';
import { useNavbarState } from '../hooks/useNavbarState';
import NavbarMobileDrawer from './navbar/NavbarMobileDrawer';
import NavbarDesktopSidebar from './navbar/NavbarDesktopSidebar';
import LiveClock from './navbar/LiveClock';
import ActiveShiftIndicator from './navbar/ActiveShiftIndicator';
import NotificationBell from './navbar/NotificationBell';
import StartShiftModal from './navbar/StartShiftModal';
import EndShiftModal from './navbar/EndShiftModal';

export default function Navbar({
                                   isCollapsed = true,
                                   onToggleCollapse,
                                   brandColor = APPLE_GREEN_HEX,
                                   brandTextColor,
                                   introLogoSpin = false,
                                   introWordmarkWave = false,
                               }) {
    const router = useRouter();
    if (STANDALONE_ROUTES.has(router.pathname)) return null;

    const nav = useNavbarState({
        router,
        isCollapsed,
        onToggleCollapse,
        brandColor,
        brandTextColor,
    });

    return (
        <>
            <NavbarMobileDrawer
                router={router}
                clientUser={nav.clientUser}
                darkMode={nav.darkMode}
                toggleDarkMode={nav.toggleDarkMode}
                isDemo={nav.isDemo}
                isAdmin={nav.isAdmin}
                isSystemOwnerAccount={nav.isSystemOwnerAccount}
                targetStoreId={nav.targetStoreId}
                tenantSlug={nav.tenantSlug}
                allowedPages={nav.allowedPages}
                brandName={nav.brandName}
                brandLogo={nav.brandLogo}
                logoError={nav.logoError}
                setLogoError={nav.setLogoError}
                ownerBgColor={nav.ownerBgColor}
                ownerTextColor={nav.ownerTextColor}
                ownerBgRgb={nav.ownerBgRgb}
                isMenuOpen={nav.isMenuOpen}
                setIsMenuOpen={nav.setIsMenuOpen}
                navCategories={nav.navCategories}
                openCategories={nav.openCategories}
                toggleCategory={nav.toggleCategory}
                getCategoryGlassStyle={nav.getCategoryGlassStyle}
                getLinkBadgeInfo={nav.getLinkBadgeInfo}
                handleBrandClick={nav.handleBrandClick}
                handleNavigate={nav.handleNavigate}
                handleOpenStartShiftTrigger={nav.handleOpenStartShiftTrigger}
                prepareZReading={nav.prepareZReading}
                markMessagesAsSeen={nav.markMessagesAsSeen}
                pendingStores={nav.pendingStores}
                pendingUsers={nav.pendingUsers}
                pendingCount={nav.pendingCount}
                unreadMessages={nav.unreadMessages}
                unreadMessageCount={nav.unreadMessageCount}
                unreadNotes={nav.unreadNotes}
                unreadNotesCount={nav.unreadNotesCount}
                filterAlerts={nav.filterAlerts}
                vehicleAlerts={nav.vehicleAlerts}
                waterTestAlert={nav.waterTestAlert}
                lowStockProducts={nav.lowStockProducts}
                activeScheduledNotice={nav.activeScheduledNotice}
                totalNotifications={nav.totalNotifications}
                maintenanceTotalCount={nav.maintenanceTotalCount - 0}
            />

            <NavbarDesktopSidebar
                router={router}
                effectiveCollapsed={nav.effectiveCollapsed}
                handleToggleSidebar={nav.handleToggleSidebar}
                brandName={nav.brandName}
                brandLogo={nav.brandLogo}
                isDefaultBrand={nav.isDefaultBrand}
                logoError={nav.logoError}
                setLogoError={nav.setLogoError}
                ownerBgColor={nav.ownerBgColor}
                ownerTextColor={nav.ownerTextColor}
                ownerBgRgb={nav.ownerBgRgb}
                introLogoSpin={introLogoSpin}
                introWordmarkWave={introWordmarkWave}
                handleBrandClick={nav.handleBrandClick}
                desktopNavRef={nav.desktopNavRef}
                activeItemRefs={nav.activeItemRefs}
                elasticPill={nav.elasticPill}
                activeLinkCrystalStyle={nav.activeLinkCrystalStyle}
                navCategories={nav.navCategories}
                openCategories={nav.openCategories}
                toggleCategory={nav.toggleCategory}
                getCategoryGlassStyle={nav.getCategoryGlassStyle}
                getLinkBadgeInfo={nav.getLinkBadgeInfo}
                handleNavigate={nav.handleNavigate}
                isDemo={nav.isDemo}
                isAdmin={nav.isAdmin}
                isSystemOwnerAccount={nav.isSystemOwnerAccount}
                targetStoreId={nav.targetStoreId}
                tenantSlug={nav.tenantSlug}
                allowedPages={nav.allowedPages}
                pendingCount={nav.pendingCount}
                unreadMessageCount={nav.unreadMessageCount}
                pendingStores={nav.pendingStores}
                maintenanceTotalCount={nav.maintenanceTotalCount}
                lowStockProducts={nav.lowStockProducts}
            />

            <header
                id="tour-dash-topbar"
                style={{ transition: `left 320ms ${SIDEBAR_EASE}, background-color 200ms ease` }}
                className={`hidden md:flex h-16 fixed top-0 right-0 z-30 items-center justify-between px-6 gap-4 will-change-[left] ${
                    nav.effectiveCollapsed ? 'left-20' : 'left-64'
                }`}
            >
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={nav.handleToggleSidebar}
                        title={nav.effectiveCollapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
                        aria-label={nav.effectiveCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        aria-expanded={!nav.effectiveCollapsed}
                        className="group inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white/80 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 backdrop-blur-md border border-slate-200/80 dark:border-white/15 text-xs font-bold transition-all duration-200 cursor-pointer select-none shadow-xs"
                    >
                        {nav.effectiveCollapsed ? (
                            <PanelLeftOpen className="w-4 h-4 transition-transform duration-200 group-hover:scale-105 shrink-0" style={{ color: nav.ownerTextColor }} />
                        ) : (
                            <PanelLeftClose className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0" style={{ color: nav.ownerTextColor }} />
                        )}
                        <span className="hidden lg:inline tracking-tight">
                            {nav.effectiveCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        </span>
                        <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10">
                            Ctrl+B
                        </kbd>
                    </button>
                </div>

                <div className="flex items-center justify-end gap-5 ml-auto">
                    {nav.clientUser && (
                        <div className="flex items-center">
                            <ActiveShiftIndicator user={nav.clientUser} onOpenStartShift={nav.handleOpenStartShiftTrigger} />
                        </div>
                    )}

                    <div className="flex items-center gap-3 border-l border-white/65 dark:border-white/10 pl-5 h-8">
                        <LiveClock />
                    </div>

                    <div className="flex items-center gap-3 border-l border-white/65 dark:border-white/10 pl-5 h-8">
                        <NotificationBell
                            isAdmin={nav.isAdmin}
                            isSystemOwner={nav.isSystemOwnerAccount}
                            pendingStores={nav.pendingStores}
                            waterTestAlert={nav.waterTestAlert}
                            filterAlerts={nav.filterAlerts}
                            vehicleAlerts={nav.vehicleAlerts}
                            lowStockProducts={nav.lowStockProducts}
                            activeScheduledNotice={nav.activeScheduledNotice}
                            pendingUsers={nav.pendingUsers}
                            pendingCount={nav.pendingCount}
                            unreadMessages={nav.unreadMessages}
                            unreadMessageCount={nav.unreadMessageCount}
                            unreadNotes={nav.unreadNotes}
                            unreadNotesCount={nav.unreadNotesCount}
                            totalNotifications={nav.totalNotifications}
                            onMarkMessagesSeen={nav.markMessagesAsSeen}
                        />
                    </div>

                    <div className="flex items-center gap-2.5 border-l border-white/65 dark:border-white/10 pl-5 h-8">
                        <div className="flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/55 dark:bg-slate-900/50 backdrop-blur-md border border-white/85 dark:border-white/12 shadow-xs">
                            <div style={{ backgroundColor: nav.ownerBgColor }} className="w-6 h-6 rounded-full text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                                {nav.clientUser?.name?.[0]?.toUpperCase() || <User className="w-3.5 h-3.5" />}
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[130px]">
                                {nav.clientUser?.name || 'Staff User'}
                            </span>
                            <span
                                style={{
                                    color: nav.ownerTextColor,
                                    backgroundColor: `rgba(${nav.ownerBgRgb}, 0.14)`,
                                    borderColor: `rgba(${nav.ownerBgRgb}, 0.3)`,
                                }}
                                className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                            >
                                {nav.isDemo ? 'Demo' : nav.isAdmin ? 'Admin' : 'Staff'}
                            </span>
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={nav.toggleDarkMode}
                            className="p-1.5 h-8 w-8 text-slate-700 dark:text-slate-200 bg-white/55 dark:bg-slate-900/50 hover:bg-white/85 dark:hover:bg-slate-800/75 backdrop-blur-md shadow-xs border border-white/85 dark:border-white/12 rounded-xl cursor-pointer"
                            title="Toggle Theme"
                        >
                            {nav.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={nav.prepareZReading}
                            className="p-1.5 h-8 w-8 text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 backdrop-blur-md shadow-xs border border-rose-400/35 dark:border-rose-400/25 rounded-xl cursor-pointer"
                            title={nav.isDemo ? 'Exit Demo Sandbox' : 'Z-Reading / End Shift'}
                        >
                            <LogOut className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </header>

            {!nav.isDemo && (
                <>
                    <StartShiftModal
                        isOpen={nav.isStartShiftModalOpen}
                        startingCash={nav.startingCash}
                        setStartingCash={nav.setStartingCash}
                        onStartShift={nav.handleStartShift}
                        onLogout={nav.handleLogout}
                    />
                    <EndShiftModal
                        isOpen={nav.isShiftModalOpen}
                        onClose={() => {
                            if (!nav.isEndingShift) nav.setIsShiftModalOpen(false);
                        }}
                        shiftStats={nav.shiftStats}
                        actualCash={nav.actualCash}
                        onCashInputChange={nav.handleCashInputChange}
                        cashShortage={nav.cashShortage}
                        onConfirmEndShift={nav.handleConfirmEndShift}
                        isSubmitting={nav.isEndingShift}
                    />
                </>
            )}
        </>
    );
}