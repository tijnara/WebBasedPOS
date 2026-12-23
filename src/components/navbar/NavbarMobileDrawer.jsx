// src/components/navbar/NavbarMobileDrawer.jsx
import React from 'react';
import { ChevronDown, LogOut, Moon, Sun, X } from 'lucide-react';
import { Button } from '../ui';
import { MOBILE_LOGO_STYLE } from './navbarConfig';
import { HamburgerIcon } from './AutoFitBrandText';
import LiveClock from './LiveClock';
import ActiveShiftIndicator from './ActiveShiftIndicator';
import NotificationBell from './NotificationBell';
import { isRouteAllowedForStore } from '../../utils/storeCatalogHelpers';

export default function NavbarMobileDrawer({
                                               router,
                                               clientUser,
                                               darkMode,
                                               toggleDarkMode,
                                               isDemo,
                                               isAdmin,
                                               isSystemOwnerAccount,
                                               targetStoreId,
                                               tenantSlug,
                                               allowedPages,
                                               brandName,
                                               brandLogo,
                                               logoError,
                                               setLogoError,
                                               ownerBgColor,
                                               ownerTextColor,
                                               ownerBgRgb,
                                               isMenuOpen,
                                               setIsMenuOpen,
                                               navCategories,
                                               openCategories,
                                               toggleCategory,
                                               getCategoryGlassStyle,
                                               getLinkBadgeInfo,
                                               handleBrandClick,
                                               handleNavigate,
                                               handleOpenStartShiftTrigger,
                                               prepareZReading,
                                               markMessagesAsSeen,
                                               pendingStores,
                                               pendingUsers,
                                               pendingCount,
                                               unreadMessages,
                                               unreadMessageCount,
                                               unreadNotes,
                                               unreadNotesCount,
                                               filterAlerts,
                                               vehicleAlerts,
                                               waterTestAlert,
                                               lowStockProducts,
                                               activeScheduledNotice,
                                               totalNotifications,
                                               maintenanceTotalCount,
                                           }) {
    const renderMobileLogo = () => {
        if (logoError) {
            return (
                <div
                    style={{ ...MOBILE_LOGO_STYLE, backgroundColor: ownerBgColor }}
                    className="rounded-lg text-white font-black flex items-center justify-center text-sm shrink-0 shadow-2xs border border-white/40"
                >
                    {brandName[0]?.toUpperCase() || 'G'}
                </div>
            );
        }
        return (
            <img
                src={brandLogo}
                alt={`${brandName} Logo`}
                width={32}
                height={32}
                style={MOBILE_LOGO_STYLE}
                onError={() => setLogoError(true)}
                className="w-8 h-8 max-w-[32px] max-h-[32px] object-contain shrink-0 block rounded-lg"
            />
        );
    };

    return (
        <>
            <div
                id="tour-dash-mobile-topbar"
                className="navbar md:hidden flex items-center justify-between gap-2 px-3 py-2 h-14 min-h-[56px] max-h-14 z-30 sticky top-0 overflow-visible"
            >
                <div className="flex items-center gap-2 min-w-0 shrink-0">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="Open Navigation Drawer"
                        className="p-1.5 h-8 w-8 text-slate-700 dark:text-slate-200 bg-white/45 dark:bg-white/[0.06] hover:bg-white/75 dark:hover:bg-white/15 border border-white/75 dark:border-white/10 rounded-xl shrink-0"
                    >
                        <HamburgerIcon className="h-5 w-5" />
                    </Button>

                    <div
                        style={MOBILE_LOGO_STYLE}
                        className="brand flex items-center justify-center w-8 h-8 shrink-0 overflow-hidden cursor-pointer select-none"
                        onClick={handleBrandClick}
                    >
                        {renderMobileLogo()}
                    </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
                    {clientUser && (
                        <div className="scale-90 origin-right shrink-0">
                            <ActiveShiftIndicator user={clientUser} onOpenStartShift={handleOpenStartShiftTrigger} />
                        </div>
                    )}

                    <NotificationBell
                        isAdmin={isAdmin}
                        isSystemOwner={isSystemOwnerAccount}
                        pendingStores={pendingStores}
                        waterTestAlert={waterTestAlert}
                        filterAlerts={filterAlerts}
                        vehicleAlerts={vehicleAlerts}
                        lowStockProducts={lowStockProducts}
                        activeScheduledNotice={activeScheduledNotice}
                        pendingUsers={pendingUsers}
                        pendingCount={pendingCount}
                        unreadMessages={unreadMessages}
                        unreadMessageCount={unreadMessageCount}
                        unreadNotes={unreadNotes}
                        unreadNotesCount={unreadNotesCount}
                        totalNotifications={totalNotifications}
                        onMarkMessagesSeen={markMessagesAsSeen}
                        isMobile={true}
                    />

                    <div className="border-l border-white/60 dark:border-white/10 pl-1.5 sm:pl-2 shrink-0">
                        <LiveClock />
                    </div>
                </div>
            </div>

            {isMenuOpen && (
                <div
                    className="fixed inset-0 bg-slate-950/35 backdrop-blur-md z-[60] transition-opacity duration-200 md:hidden"
                    onClick={() => setIsMenuOpen(false)}
                />
            )}

            <aside
                id="main-menu-mobile"
                className={`fixed top-0 bottom-0 left-0 w-[84%] max-w-xs z-[60] flex flex-col transform transition-transform duration-200 ease-out md:hidden ${
                    isMenuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="p-4 bg-white/35 dark:bg-slate-900/35 border-b border-white/65 dark:border-white/10 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            style={{
                                backgroundColor: `rgba(${ownerBgRgb}, 0.16)`,
                                borderColor: `rgba(${ownerBgRgb}, 0.38)`,
                                color: ownerTextColor,
                            }}
                            className="w-10 h-10 rounded-full backdrop-blur-md font-black flex items-center justify-center text-sm border shrink-0 shadow-xs"
                        >
                            {clientUser?.name?.[0]?.toUpperCase() || brandName[0]?.toUpperCase() || 'G'}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">
                                {clientUser?.name || 'Staff User'}
                            </p>
                            <span
                                style={{ color: ownerTextColor }}
                                className="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/15"
                            >
                                {isDemo ? 'Demo Sandbox' : isAdmin ? 'Administrator' : 'Staff'}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(false)}
                        className="p-1.5 rounded-xl bg-white/50 dark:bg-white/10 text-slate-600 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/20 border border-white/75 dark:border-white/10 transition-colors cursor-pointer"
                        aria-label="Close Drawer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto p-3 space-y-1 menu-scrollbar">
                    {navCategories.map(({ category, links }) => {
                        const visibleLinks = links.filter((l) => {
                            if (l.hideInDemo && isDemo) return false;
                            if (l.adminOnly && !isAdmin) return false;
                            if (l.superAdminOnly && !isSystemOwnerAccount) return false;
                            if (!isRouteAllowedForStore(l.path, allowedPages, targetStoreId)) return false;
                            if (l.path === '/about') {
                                if (isDemo) return false;
                                if (targetStoreId === 1 && !isSystemOwnerAccount) return false;
                                if (targetStoreId !== 1 && !tenantSlug) return false;
                            }
                            return true;
                        });
                        if (visibleLinks.length === 0) return null;

                        const isOpen = !category || openCategories.has(category);
                        const hasAlerts =
                            !isDemo &&
                            ((category === 'Administration & Content' &&
                                    (pendingCount > 0 || unreadMessageCount > 0 || (isSystemOwnerAccount && pendingStores.length > 0))) ||
                                (category === 'Sales & Operations' && maintenanceTotalCount > 0) ||
                                (category === 'Catalog & Inventory' && lowStockProducts.length > 0));

                        return (
                            <div key={category ?? '__root__'} className="mb-2 relative z-10">
                                {category && (
                                    <button
                                        type="button"
                                        className="w-full flex items-center justify-between px-3.5 py-2.5 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all duration-200 active:scale-[0.98] cursor-pointer text-slate-800 dark:text-slate-100"
                                        style={getCategoryGlassStyle(isOpen)}
                                        onClick={() => toggleCategory(category)}
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="truncate" style={isOpen ? { color: ownerTextColor } : undefined}>
                                                {category}
                                            </span>
                                            {hasAlerts && !isOpen && (
                                                <span className="relative flex h-2 w-2">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                                                </span>
                                            )}
                                        </div>
                                        <ChevronDown
                                            className={`h-4 w-4 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : 'text-slate-400'}`}
                                            style={isOpen ? { color: ownerTextColor } : undefined}
                                        />
                                    </button>
                                )}
                                {isOpen && (
                                    <div
                                        className="pl-2 mt-1 space-y-1 border-l ml-2"
                                        style={{ borderColor: `rgba(${ownerBgRgb}, 0.25)` }}
                                    >
                                        {visibleLinks.map((link) => {
                                            const isActive = router.pathname === link.path;
                                            const isMessages = link.path.toLowerCase() === '/messages';
                                            const badge = getLinkBadgeInfo(link.path);

                                            return (
                                                <Button
                                                    key={link.name}
                                                    type="button"
                                                    variant="ghost"
                                                    className={`nav-item w-full justify-start px-3.5 py-2.5 transition-colors duration-150 rounded-xl cursor-pointer ${
                                                        isActive
                                                            ? 'text-white font-black hover:bg-transparent dark:hover:bg-transparent'
                                                            : 'text-slate-700 dark:text-slate-200 hover:bg-white/55 dark:hover:bg-white/[0.08] font-semibold'
                                                    }`}
                                                    onClick={() => handleNavigate(link.path, category, isMessages)}
                                                >
                                                    <div className="flex items-center justify-between w-full min-w-0">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <span
                                                                className={isActive ? 'text-white' : ''}
                                                                style={!isActive ? { color: ownerBgColor } : undefined}
                                                            >
                                                                {link.icon}
                                                            </span>
                                                            <span className={`text-xs truncate ${isActive ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>
                                                                {link.name}
                                                            </span>
                                                        </div>
                                                        {badge && (
                                                            <span className={`${badge.colorClass} backdrop-blur-xs text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center shadow-xs`}>
                                                                {badge.count}
                                                            </span>
                                                        )}
                                                    </div>
                                                </Button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-white/65 dark:border-white/10 bg-white/35 dark:bg-slate-900/35 flex items-center justify-between shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
                    <button
                        type="button"
                        onClick={toggleDarkMode}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/55 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/20 border border-white/80 dark:border-white/12 shadow-2xs transition-all cursor-pointer"
                    >
                        {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
                        <span>{darkMode ? 'Light' : 'Dark'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setIsMenuOpen(false);
                            prepareZReading();
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-400/35 transition-all cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>{isDemo ? 'Exit Demo' : 'Sign Out'}</span>
                    </button>
                </div>
            </aside>
        </>
    );
}