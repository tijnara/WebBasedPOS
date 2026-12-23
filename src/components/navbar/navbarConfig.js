// src/components/navbar/navbarConfig.js
import React from 'react';
import {
    LayoutDashboard,
    ShoppingCart,
    FileClock,
    Images,
    Users,
    Wrench,
    Tags,
    Boxes,
    GalleryHorizontalEnd,
    Receipt,
    Wallet,
    Landmark,
    BarChart3,
    TestTube,
    Gamepad2,
    Building2,
    Globe,
    UserCog,
    UserCheck,
    FileText,
    History,
    SlidersHorizontal,
    Mail,
} from 'lucide-react';
import { adaptOwnerColor, normalizeHexColor } from '../../lib/storeThemeColor';

export const DEMO_STORE_ID = 900001;
export const APPLE_GREEN_HEX = '#6abf45';
export const SIDEBAR_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EXCLUDED_SHIFT_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);
export const STANDALONE_ROUTES = new Set(['/owner/add-store', '/register-store']);

export const MOBILE_LOGO_STYLE = {
    width: '32px',
    height: '32px',
    minWidth: '32px',
    minHeight: '32px',
    maxWidth: '32px',
    maxHeight: '32px',
};

export const DESKTOP_LOGO_STYLE = {
    width: '36px',
    height: '36px',
    minWidth: '36px',
    minHeight: '36px',
    maxWidth: '36px',
    maxHeight: '36px',
};

export function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

export function resolveAdaptedTheme({ isDemo, targetStoreId, brandColor, darkMode }) {
    const base =
        isDemo || !targetStoreId || targetStoreId === 1
            ? APPLE_GREEN_HEX
            : normalizeHexColor(brandColor, APPLE_GREEN_HEX);
    return adaptOwnerColor(base, { isDark: darkMode });
}

export const navCategoriesSource = [
    {
        category: null,
        links: [
            { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="h-5 w-5 menu-icon" /> },
        ],
    },
    {
        category: 'Sales & Operations',
        links: [
            { name: 'POS', path: '/pos', icon: <ShoppingCart className="h-5 w-5 menu-icon" /> },
            { name: 'Sale History', path: '/history', icon: <FileClock className="h-5 w-5 menu-icon" /> },
            { name: 'Scanned Logs', path: '/scanned-logs', icon: <Images className="h-5 w-5 menu-icon" /> },
            { name: 'Customer', path: '/customer-management', icon: <Users className="h-5 w-5 menu-icon" /> },
            { name: 'Maintenance', path: '/maintenance', icon: <Wrench className="h-5 w-5 menu-icon" /> },
        ],
    },
    {
        category: 'Catalog & Inventory',
        links: [
            { name: 'Products', path: '/product-management', icon: <Tags className="h-5 w-5 menu-icon" /> },
            { name: 'Inventory', path: '/inventory', icon: <Boxes className="h-5 w-5 menu-icon" /> },
            { name: 'Gallery', path: '/gallery-management', icon: <GalleryHorizontalEnd className="h-5 w-5 menu-icon" />, adminOnly: true, hideInDemo: true },
        ],
    },
    {
        category: 'Finance & Analytics',
        links: [
            { name: 'Expenses', path: '/expenses', icon: <Receipt className="h-5 w-5 menu-icon" /> },
            { name: 'Salary', path: '/salary-monitoring', icon: <Wallet className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Debt Management', path: '/debt-management', icon: <Landmark className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Report', path: '/report', icon: <BarChart3 className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Mock Sales', path: '/mock-sales-report', icon: <TestTube className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Refill Simulator', path: '/refill-game', icon: <Gamepad2 className="h-5 w-5 menu-icon" /> },
        ],
    },
    {
        category: 'Administration & Content',
        links: [
            { name: 'Stores', path: '/admin/stores', icon: <Building2 className="h-5 w-5 menu-icon" />, adminOnly: true, superAdminOnly: true },
            { name: 'About Storefront', path: '/about', icon: <Globe className="h-5 w-5 menu-icon" />, hideInDemo: true },
            { name: 'Users', path: '/user-management', icon: <UserCog className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Staff Approvals', path: '/admin/user-approvals', icon: <UserCheck className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Articles', path: '/article-management', icon: <FileText className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Activity Logs', path: '/activity-logs', icon: <History className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Page Settings', path: '/settings', icon: <SlidersHorizontal className="h-5 w-5 menu-icon" />, adminOnly: true },
            { name: 'Messages', path: '/Messages', icon: <Mail className="h-5 w-5 menu-icon" />, adminOnly: true },
        ],
    },
];