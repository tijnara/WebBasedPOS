// src/components/navbar/NavbarDesktopSidebar.jsx
import React from 'react';
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '../ui';
import { DESKTOP_LOGO_STYLE, SIDEBAR_EASE } from './navbarConfig';
import { AutoFitBrandText } from './AutoFitBrandText';
import { isRouteAllowedForStore } from '../../utils/storeCatalogHelpers';

export default function NavbarDesktopSidebar({
                                                 router,
                                                 effectiveCollapsed,
                                                 handleToggleSidebar,
                                                 brandName,
                                                 brandLogo,
                                                 isDefaultBrand,
                                                 logoError,
                                                 setLogoError,
                                                 ownerBgColor,
                                                 ownerTextColor,
                                                 ownerBgRgb,
                                                 introLogoSpin,
                                                 introWordmarkWave,
                                                 handleBrandClick,
                                                 desktopNavRef,
                                                 activeItemRefs,
                                                 elasticPill,
                                                 activeLinkCrystalStyle,
                                                 navCategories,
                                                 openCategories,
                                                 toggleCategory,
                                                 getCategoryGlassStyle,
                                                 getLinkBadgeInfo,
                                                 handleNavigate,
                                                 isDemo,
                                                 isAdmin,
                                                 isSystemOwnerAccount,
                                                 targetStoreId,
                                                 tenantSlug,
                                                 allowedPages,
                                                 pendingCount,
                                                 unreadMessageCount,
                                                 pendingStores,
                                                 maintenanceTotalCount,
                                                 lowStockProducts,
                                             }) {
    const renderBrandLogo = () => {
        if (logoError) {
            return (
                <div
                    style={{ ...DESKTOP_LOGO_STYLE, backgroundColor: ownerBgColor }}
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
                width={36}
                height={36}
                style={DESKTOP_LOGO_STYLE}
                onError={() => setLogoError(true)}
                className="w-9 h-9 max-w-[36px] max-h-[36px] object-contain shrink-0 block rounded-lg"
            />
        );
    };

    const registerActiveRef = (isActive, path) => (el) => {
        if (!isActive) return;
        if (el) activeItemRefs.current.set(path, el);
        else activeItemRefs.current.delete(path);
    };

    return (
        <aside
            id="tour-dash-sidebar"
            style={{ transition: `width 320ms ${SIDEBAR_EASE}` }}
            className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-40 will-change-[width] ${
                effectiveCollapsed ? 'w-20' : 'w-64'
            }`}
        >
            <div
                onClick={handleBrandClick}
                title={effectiveCollapsed ? brandName : undefined}
                className={`min-h-16 py-2 flex items-center border-b border-white/65 dark:border-white/10 shrink-0 cursor-pointer hover:bg-white/40 dark:hover:bg-white/[0.05] transition-all duration-200 ${
                    effectiveCollapsed ? 'justify-center px-2' : 'px-4'
                }`}
            >
                <div
                    className={`p-1 rounded-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 shadow-2xs shrink-0 ${
                        introLogoSpin ? 'gl-intro-logo-spin' : ''
                    }`}
                >
                    {renderBrandLogo()}
                </div>

                {!effectiveCollapsed && (
                    <AutoFitBrandText
                        text={brandName}
                        maxFontSize={18}
                        minFontSize={12}
                        maxLines={2}
                        className={`font-black text-slate-900 dark:text-white ml-2.5 tracking-tight animate-in fade-in duration-200 ${
                            introWordmarkWave ? 'gl-intro-wordmark-wave' : ''
                        }`}
                    >
                        {isDefaultBrand ? (
                            <>
                                Good<span style={{ color: ownerTextColor }}>Ledger</span>
                            </>
                        ) : (
                            <span style={{ color: ownerTextColor }}>{brandName}</span>
                        )}
                    </AutoFitBrandText>
                )}
            </div>

            <nav ref={desktopNavRef} className="relative flex-1 overflow-y-auto py-3 menu-scrollbar flex flex-col gap-0.5">
                {elasticPill.visible && (
                    <div
                        aria-hidden="true"
                        style={{
                            ...activeLinkCrystalStyle,
                            top: `${elasticPill.top}px`,
                            left: `${elasticPill.left}px`,
                            width: `${elasticPill.width}px`,
                            height: `${elasticPill.height}px`,
                            transform: `scaleY(${elasticPill.scaleY})`,
                            transformOrigin: 'center center',
                            transition: elasticPill.stretching
                                ? `top 240ms ${SIDEBAR_EASE}, height 240ms ${SIDEBAR_EASE}, transform 240ms ${SIDEBAR_EASE}, left 280ms ${SIDEBAR_EASE}, width 280ms ${SIDEBAR_EASE}`
                                : `top 300ms cubic-bezier(0.34, 1.56, 0.64, 1), height 300ms cubic-bezier(0.34, 1.56, 0.64, 1), transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), left 280ms ${SIDEBAR_EASE}, width 280ms ${SIDEBAR_EASE}`,
                        }}
                        className="pointer-events-none absolute z-0 rounded-2xl will-change-[top,left,width,height,transform]"
                    />
                )}

                {navCategories.map(({ category, links }, catIdx) => {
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

                    if (effectiveCollapsed) {
                        return (
                            <div key={category ?? '__root__'} className="px-2.5 mb-1.5 relative z-10">
                                {catIdx > 0 && <div className="my-2 mx-2 border-t border-slate-300/50 dark:border-white/10" />}
                                <div className="flex flex-col items-center gap-1">
                                    {visibleLinks.map((link) => {
                                        const isActive = router.pathname === link.path;
                                        const isMessages = link.path.toLowerCase() === '/messages';
                                        const badge = getLinkBadgeInfo(link.path);

                                        return (
                                            <button
                                                key={link.name}
                                                ref={registerActiveRef(isActive, link.path)}
                                                type="button"
                                                title={category ? `${link.name} (${category})` : link.name}
                                                aria-label={link.name}
                                                style={isActive ? { color: '#ffffff' } : { color: ownerBgColor }}
                                                onClick={() => handleNavigate(link.path, category, isMessages)}
                                                className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-colors duration-150 cursor-pointer active:scale-95 ${
                                                    isActive ? 'text-white' : 'hover:bg-white/60 dark:hover:bg-white/10'
                                                }`}
                                            >
                                                {link.icon}
                                                {badge && (
                                                    <span className={`absolute -top-1 -right-1 ${badge.colorClass} text-[9px] font-black px-1 min-w-[16px] h-4 rounded-full flex items-center justify-center shadow-xs ring-2 ring-white/80 dark:ring-slate-900/80`}>
                                                        {badge.count > 99 ? '99+' : badge.count}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    }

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
                                    className="w-[calc(100%-1.5rem)] mx-3 flex items-center justify-between px-3.5 py-2.5 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all duration-200 active:scale-[0.98] cursor-pointer text-slate-800 dark:text-slate-100"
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
                                    className="pl-3 ml-5 mt-1 space-y-0.5 border-l mr-2"
                                    style={{ borderColor: `rgba(${ownerBgRgb}, 0.25)` }}
                                >
                                    {visibleLinks.map((link) => {
                                        const isActive = router.pathname === link.path;
                                        const isMessages = link.path.toLowerCase() === '/messages';
                                        const badge = getLinkBadgeInfo(link.path);

                                        return (
                                            <div key={link.name} ref={registerActiveRef(isActive, link.path)}>
                                                <Button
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
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>

            <div className="p-2.5 border-t border-white/65 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 shrink-0 flex justify-center">
                <button
                    type="button"
                    onClick={handleToggleSidebar}
                    title={effectiveCollapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
                    aria-label={effectiveCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                    style={{
                        transition: `width 280ms ${SIDEBAR_EASE}, background-color 200ms ease, border-color 200ms ease`,
                        ...(effectiveCollapsed
                            ? {
                                backgroundColor: `rgba(${ownerBgRgb}, 0.14)`,
                                borderColor: `rgba(${ownerBgRgb}, 0.38)`,
                                color: ownerTextColor,
                            }
                            : undefined),
                    }}
                    className={`h-9 rounded-xl backdrop-blur-md border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-2xs ${
                        effectiveCollapsed
                            ? 'w-11'
                            : 'w-full px-3 bg-white/70 dark:bg-white/[0.08] hover:bg-white/90 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 border-white/85 dark:border-white/12'
                    }`}
                >
                    {effectiveCollapsed ? (
                        <PanelLeftOpen className="w-4 h-4" style={{ color: ownerTextColor }} />
                    ) : (
                        <>
                            <PanelLeftClose className="w-4 h-4 shrink-0" style={{ color: ownerTextColor }} />
                            <span className="truncate">Collapse Menu</span>
                            <kbd className="ml-auto px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-white/10">
                                Ctrl+B
                            </kbd>
                        </>
                    )}
                </button>
            </div>
        </aside>
    );
}