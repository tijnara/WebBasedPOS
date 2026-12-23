// src/components/Navbar.jsx
import React, { useEffect, useState, useMemo, useLayoutEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { subHours } from 'date-fns';
import currency from 'currency.js';
import {
    Sun,
    Moon,
    LogOut,
    ChevronDown,
    Landmark,
    Receipt,
    TestTube,
    History,
    X,
    User,
    Images,
    Gamepad2,
    Building2,
    Globe,
    PanelLeftClose,
    PanelLeftOpen,
    LayoutDashboard,
    ShoppingCart,
    FileClock,
    Users,
    Wrench,
    Tags,
    Boxes,
    GalleryHorizontalEnd,
    Wallet,
    BarChart3,
    UserCog,
    UserCheck,
    FileText,
    SlidersHorizontal,
    Mail
} from 'lucide-react';

import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { useNotes } from '../hooks/useNotes';
import { useMaintenanceAlerts } from '../hooks/useVehicles';
import { useSettings } from '../hooks/useSettings';
import { usePublicStore } from '../hooks/usePublicStore';
import { useStorePermissions, isRouteAllowedForStore } from '../hooks/useStores';
import { Button } from './ui';

import LiveClock from './navbar/LiveClock';
import ActiveShiftIndicator from './navbar/ActiveShiftIndicator';
import NotificationBell from './navbar/NotificationBell';
import StartShiftModal from './navbar/StartShiftModal';
import EndShiftModal from './navbar/EndShiftModal';

const DEMO_STORE_ID = 900001;
const APPLE_GREEN_HEX = '#6abf45';
const SIDEBAR_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EXCLUDED_SHIFT_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

const STANDALONE_ROUTES = new Set([
    '/owner/add-store',
    '/register-store',
]);

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function normalizeHexColor(raw, fallback = APPLE_GREEN_HEX) {
    const clean = String(raw || '').trim();
    return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
}

function hexToRgb(hex) {
    const clean = normalizeHexColor(hex);
    return {
        r: parseInt(clean.slice(1, 3), 16),
        g: parseInt(clean.slice(3, 5), 16),
        b: parseInt(clean.slice(5, 7), 16),
    };
}

function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((x) => x.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

function rgbToHsl({ r, g, b }) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));
        if (max === rn) h = ((gn - bn) / delta) % 6;
        else if (max === gn) h = (bn - rn) / delta + 2;
        else h = (rn - gn) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }
    return { h, s, l };
}

function hslToRgb({ h, s, l }) {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(1, s));
    const light = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hue < 60) { r1 = c; g1 = x; }
    else if (hue < 120) { r1 = x; g1 = c; }
    else if (hue < 180) { g1 = c; b1 = x; }
    else if (hue < 240) { g1 = x; b1 = c; }
    else if (hue < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

function getRelativeLuminance({ r, g, b }) {
    const toLin = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function adaptOwnerColor(rawHex, { isDark = false } = {}) {
    const cleanHex = normalizeHexColor(rawHex, APPLE_GREEN_HEX);
    const rgb = hexToRgb(cleanHex);
    const hsl = rgbToHsl(rgb);
    const lum = getRelativeLuminance(rgb);

    const maxL = isDark ? 0.56 : 0.42;
    const minL = isDark ? 0.44 : 0.26;
    const maxS = isDark ? 0.78 : 0.72;

    let adjL = hsl.l;
    let adjS = hsl.s;

    if (lum > 0.42 || hsl.l > maxL) {
        adjL = Math.min(hsl.l, maxL);
    } else if (hsl.l < minL) {
        adjL = minL;
    }

    if (adjS > maxS) adjS = maxS;

    const accentRgb = hslToRgb({ h: hsl.h, s: adjS, l: adjL });
    const accentHex = rgbToHex(accentRgb);

    const textRgb = hslToRgb({
        h: hsl.h,
        s: Math.min(adjS, 0.75),
        l: isDark ? Math.max(adjL, 0.66) : Math.min(adjL, 0.32),
    });

    const r = Math.round(accentRgb.r);
    const g = Math.round(accentRgb.g);
    const b = Math.round(accentRgb.b);

    return {
        accentHex,
        textHex: rgbToHex(textRgb),
        rgbTuple: `${r}, ${g}, ${b}` || '106, 191, 69',
    };
}

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function AutoFitBrandText({
                              text,
                              maxFontSize = 18,
                              minFontSize = 12,
                              step = 1,
                              maxLines = 2,
                              className = '',
                              children,
                          }) {
    const containerRef = useRef(null);
    const textRef = useRef(null);
    const [fontSize, setFontSize] = useState(maxFontSize);

    const fitText = useCallback(() => {
        const container = containerRef.current;
        const el = textRef.current;
        if (!container || !el) return;

        let currentSize = maxFontSize;
        el.style.fontSize = `${currentSize}px`;

        const availableWidth = container.clientWidth;
        if (availableWidth <= 0) return;

        if (maxLines <= 1) {
            while (currentSize > minFontSize && el.scrollWidth > availableWidth + 1) {
                currentSize = Math.max(minFontSize, currentSize - step);
                el.style.fontSize = `${currentSize}px`;
            }
        } else {
            const maxAllowedHeight = currentSize * 1.18 * maxLines + 2;
            while (
                currentSize > minFontSize &&
                (el.scrollWidth > availableWidth + 1 || el.scrollHeight > maxAllowedHeight + 1)
                ) {
                currentSize = Math.max(minFontSize, currentSize - step);
                el.style.fontSize = `${currentSize}px`;
            }
        }

        setFontSize((prev) => (prev === currentSize ? prev : currentSize));
    }, [maxFontSize, minFontSize, step, maxLines, text]);

    useIsomorphicLayoutEffect(() => {
        fitText();
    }, [fitText]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container || typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(() => fitText());
        observer.observe(container);

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(fitText).catch(() => {});
        }

        return () => observer.disconnect();
    }, [fitText]);

    const lineClass = maxLines === 2 ? 'line-clamp-2 break-words block' : 'truncate block';

    return (
        <div ref={containerRef} className="min-w-0 flex-1 overflow-hidden">
            <span
                ref={textRef}
                title={typeof text === 'string' ? text : undefined}
                style={{
                    fontSize: `${fontSize}px`,
                    lineHeight: maxLines > 1 ? 1.15 : 1.2,
                }}
                className={`${lineClass} ${className}`}
            >
                {children ?? text}
            </span>
        </div>
    );
}

const HamburgerIcon = (props) => (
    <svg {...props} stroke="currentColor" fill="none" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
    </svg>
);

const navCategoriesSource = [
    {
        category: null,
        links: [
            { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="h-5 w-5 menu-icon" /> },
        ]
    },
    {
        category: 'Sales & Operations',
        links: [
            { name: 'POS', path: '/pos', icon: <ShoppingCart className="h-5 w-5 menu-icon" /> },
            { name: 'Sale History', path: '/history', icon: <FileClock className="h-5 w-5 menu-icon" /> },
            { name: 'Scanned Logs', path: '/scanned-logs', icon: <Images className="h-5 w-5 menu-icon" /> },
            { name: 'Customer', path: '/customer-management', icon: <Users className="h-5 w-5 menu-icon" /> },
            { name: 'Maintenance', path: '/maintenance', icon: <Wrench className="h-5 w-5 menu-icon" /> },
        ]
    },
    {
        category: 'Catalog & Inventory',
        links: [
            { name: 'Products', path: '/product-management', icon: <Tags className="h-5 w-5 menu-icon" /> },
            { name: 'Inventory', path: '/inventory', icon: <Boxes className="h-5 w-5 menu-icon" /> },
            { name: 'Gallery', path: '/gallery-management', icon: <GalleryHorizontalEnd className="h-5 w-5 menu-icon" />, adminOnly: true, hideInDemo: true },
        ]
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
        ]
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
        ]
    },
];

const MOBILE_LOGO_STYLE = {
    width: '32px',
    height: '32px',
    minWidth: '32px',
    minHeight: '32px',
    maxWidth: '32px',
    maxHeight: '32px',
};

const DESKTOP_LOGO_STYLE = {
    width: '36px',
    height: '36px',
    minWidth: '36px',
    minHeight: '36px',
    maxWidth: '36px',
    maxHeight: '36px',
};

export default function Navbar({
                                   isCollapsed = true,
                                   onToggleCollapse,
                                   brandColor = APPLE_GREEN_HEX,
                                   brandTextColor,
                                   introLogoSpin = false,
                                   introWordmarkWave = false,
                               }) {
    const router = useRouter();

    if (STANDALONE_ROUTES.has(router.pathname)) {
        return null;
    }

    return (
        <NavbarContent
            router={router}
            isCollapsed={isCollapsed}
            onToggleCollapse={onToggleCollapse}
            brandColor={brandColor}
            brandTextColor={brandTextColor}
            introLogoSpin={introLogoSpin}
            introWordmarkWave={introWordmarkWave}
        />
    );
}

function NavbarContent({
                           router,
                           isCollapsed = true,
                           onToggleCollapse,
                           brandColor = APPLE_GREEN_HEX,
                           brandTextColor,
                           introLogoSpin = false,
                           introWordmarkWave = false,
                       }) {
    const queryClient = useQueryClient();

    const user = useStore((s) => s.user);
    const logout = useStore((s) => s.logout);
    const addToast = useStore((s) => s.addToast);
    const darkMode = useStore((s) => s.darkMode);
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);

    const [clientUser, setClientUser] = useState(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [logoError, setLogoError] = useState(false);
    const [localCollapsed, setLocalCollapsed] = useState(true);

    const isDemo = Boolean(
        user?.isDemo ||
        clientUser?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(clientUser?.store_id) === DEMO_STORE_ID
    );

    const rawStoreId = Number(clientUser?.store_id ?? user?.store_id);
    const targetStoreId = isDemo
        ? DEMO_STORE_ID
        : Number.isFinite(rawStoreId) && rawStoreId > 0 && rawStoreId !== DEMO_STORE_ID
            ? rawStoreId
            : null;

    const desktopNavRef = useRef(null);
    const activeItemRefs = useRef(new Map());
    const prevRectRef = useRef(null);
    const snapTimerRef = useRef(null);
    const settleTimerRef = useRef(null);
    const [elasticPill, setElasticPill] = useState({
        visible: false,
        top: 0,
        left: 0,
        width: 0,
        height: 0,
        scaleY: 1,
        stretching: false,
    });

    const effectiveCollapsed = typeof onToggleCollapse === 'function' ? isCollapsed : localCollapsed;
    const handleToggleSidebar = useCallback(() => {
        if (typeof onToggleCollapse === 'function') {
            onToggleCollapse();
        } else {
            setLocalCollapsed((prev) => !prev);
        }
    }, [onToggleCollapse]);

    const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
    const [actualCash, setActualCash] = useState('');
    const [shiftStats, setShiftStats] = useState({ start: 0, sales: 0, expected: 0 });
    const [cashShortage, setCashShortage] = useState(null);
    const [isStartShiftModalOpen, setIsStartShiftModalOpen] = useState(false);
    const [startingCash, setStartingCash] = useState('');
    const [isEndingShift, setIsEndingShift] = useState(false);

    const [openCategories, setOpenCategories] = useState(() => new Set(['Sales & Operations']));
    const toggleCategory = (cat) =>
        setOpenCategories((prev) => {
            const next = new Set(prev);
            next.has(cat) ? next.delete(cat) : next.add(cat);
            return next;
        });

    const { data: storePermissions } = useStorePermissions(targetStoreId ?? undefined);
    const allowedPages = storePermissions?.allowed_pages ?? null;

    useEffect(() => {
        if (
            !clientUser ||
            isDemo ||
            !targetStoreId ||
            targetStoreId === 1 ||
            !Array.isArray(allowedPages)
        ) {
            return;
        }

        if (!isRouteAllowedForStore(router.pathname, allowedPages, targetStoreId)) {
            addToast?.({
                title: 'Module Not Enabled',
                description: 'This page is not enabled for your store plan.',
                variant: 'warning',
            });
            router.replace('/pos');
        }
    }, [router.pathname, allowedPages, targetStoreId, clientUser, isDemo, router, addToast]);

    const isAdmin = useMemo(() => isSameStoreAdmin(clientUser), [clientUser]);
    const isSystemOwnerAccount = Boolean(targetStoreId === 1 && isAdmin && !isDemo);

    const [lastSeenMessageTime, setLastSeenMessageTime] = useState(null);
    const [lastSeenNotesTime, setLastSeenNotesTime] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined' || isDemo || !targetStoreId) {
            setLastSeenMessageTime(null);
            setLastSeenNotesTime(0);
            return;
        }
        try {
            const storedMsgTime = localStorage.getItem(
                `last_seen_contact_message_time_${targetStoreId}`
            );
            if (storedMsgTime) setLastSeenMessageTime(storedMsgTime);
            if (clientUser?.id) {
                const storedNotesTime = parseInt(
                    localStorage.getItem(`notes_last_seen_${targetStoreId}_${clientUser.id}`) ||
                    localStorage.getItem(`notes_last_seen_${clientUser.id}`) ||
                    '0',
                    10
                );
                setLastSeenNotesTime(Number.isFinite(storedNotesTime) ? storedNotesTime : 0);
            }
        } catch {
            // Ignore storage restrictions
        }
    }, [clientUser?.id, targetStoreId, isDemo]);

    useEffect(() => {
        if (isDemo || !targetStoreId) return;
        if (router.pathname.toLowerCase() === '/messages') {
            const now = new Date().toISOString();
            try {
                localStorage.setItem(`last_seen_contact_message_time_${targetStoreId}`, now);
            } catch {
                // Ignore storage restrictions
            }
            setLastSeenMessageTime(now);
        }
    }, [router.pathname, targetStoreId, isDemo]);

    const markMessagesAsSeen = useCallback(() => {
        const now = new Date().toISOString();
        setLastSeenMessageTime(now);
        if (isDemo || !targetStoreId || typeof window === 'undefined') return;
        try {
            localStorage.setItem(`last_seen_contact_message_time_${targetStoreId}`, now);
        } catch {
            // Ignore storage restrictions
        }
    }, [isDemo, targetStoreId]);

    useEffect(() => {
        const handleOpenDrawerEvent = () => setIsMenuOpen(true);
        window.addEventListener('open-mobile-drawer', handleOpenDrawerEvent);

        return () => {
            window.removeEventListener('open-mobile-drawer', handleOpenDrawerEvent);
        };
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('mobile-drawer-state', { detail: { open: isMenuOpen } })
            );
        }
    }, [isMenuOpen]);

    const { data: pendingStores = [] } = useQuery({
        queryKey: ['super-admin-pending-stores', isSystemOwnerAccount],
        queryFn: async () => {
            if (!isSystemOwnerAccount) return [];
            const { data, error } = await supabase
                .from('stores')
                .select('id, name, slug, is_active')
                .gt('id', 1)
                .neq('id', DEMO_STORE_ID)
                .eq('is_active', false)
                .order('id', { ascending: false });
            return error ? [] : data || [];
        },
        enabled: isSystemOwnerAccount,
        refetchOnWindowFocus: false,
    });

    const { data: pendingUsers = [] } = useQuery({
        queryKey: ['pending-approvals-count', targetStoreId ?? 'unresolved', clientUser?.id, isAdmin],
        queryFn: async () => {
            if (!isAdmin || isDemo || !targetStoreId) return [];
            const { data, error } = await supabase
                .from('users')
                .select('id, name, email, phone, dateadded')
                .eq('store_id', targetStoreId)
                .eq('is_approved', false)
                .eq('isadmin', false)
                .order('dateadded', { ascending: false });
            return error ? [] : data || [];
        },
        enabled: Boolean(isAdmin) && !isDemo && targetStoreId !== null,
        refetchOnWindowFocus: false,
    });

    const { data: recentMessages = [] } = useQuery({
        queryKey: ['recent-contact-messages-count', targetStoreId ?? 'unresolved', clientUser?.id, isAdmin],
        queryFn: async () => {
            if (!isAdmin || isDemo || !targetStoreId) return [];
            const fortyEightHoursAgo = subHours(new Date(), 48).toISOString();
            const { data, error } = await supabase
                .from('contact_messages')
                .select('id, email, message, created_at')
                .eq('store_id', targetStoreId)
                .gte('created_at', fortyEightHoursAgo)
                .order('created_at', { ascending: false });
            return error ? [] : data || [];
        },
        enabled: Boolean(isAdmin) && !isDemo && targetStoreId !== null,
        refetchOnWindowFocus: false,
    });

    const { data: lowStockProducts = [] } = useQuery({
        queryKey: ['navbar-low-stock-products', targetStoreId ?? 'unresolved', clientUser?.id, isDemo],
        queryFn: async () => {
            if (!clientUser || isDemo || !targetStoreId) return [];
            const { data, error } = await supabase
                .from('products')
                .select('id, name, stock_quantity, min_stock_level')
                .eq('store_id', targetStoreId)
                .gt('min_stock_level', 0);

            if (error || !Array.isArray(data)) return [];
            return data
                .filter((p) => Number(p.stock_quantity ?? 0) <= Number(p.min_stock_level ?? 0))
                .sort((a, b) => Number(a.stock_quantity ?? 0) - Number(b.stock_quantity ?? 0));
        },
        enabled: Boolean(clientUser) && !isDemo && targetStoreId !== null,
        refetchOnWindowFocus: false,
    });

    const { data: maintenanceAlerts } = useMaintenanceAlerts();
    const { data: businessSettings } = useSettings();
    const { data: publicStore } = usePublicStore();
    const { data: notes = [] } = useNotes();

    const adaptedTheme = useMemo(() => {
        const base =
            isDemo || !targetStoreId || targetStoreId === 1
                ? APPLE_GREEN_HEX
                : normalizeHexColor(brandColor, APPLE_GREEN_HEX);
        return adaptOwnerColor(base, { isDark: darkMode });
    }, [isDemo, targetStoreId, brandColor, darkMode]);

    const ownerBgColor = adaptedTheme.accentHex;
    const ownerTextColor = brandTextColor || adaptedTheme.textHex;
    const ownerBgRgb = adaptedTheme.rgbTuple;

    const tenantSlug = useMemo(() => {
        if (isDemo) return null;
        const rawSlug = storePermissions?.slug || publicStore?.slug || null;
        return rawSlug && rawSlug !== 'demo-station' ? rawSlug : null;
    }, [isDemo, storePermissions?.slug, publicStore?.slug]);

    const brandName = (
        (isDemo ? 'GoodLedger Demo Station' : null) ||
        businessSettings?.business_name ||
        publicStore?.name ||
        clientUser?.store_name ||
        'GoodLedger'
    ).trim();

    const brandLogo = isDemo
        ? '/logo-square.png'
        : businessSettings?.logo_url ||
        publicStore?.logo_url ||
        '/logo-square.png';

    const isDefaultBrand = brandName.toLowerCase() === 'goodledger';

    useEffect(() => {
        setLogoError(false);
    }, [brandLogo]);

    const pendingCount = isDemo ? 0 : pendingUsers.length;
    const unreadMessages = useMemo(() => {
        if (isDemo || !recentMessages.length) return [];
        if (!lastSeenMessageTime) {
            const oneDayAgo = subHours(new Date(), 24);
            return recentMessages.filter((m) => new Date(m.created_at) > oneDayAgo);
        }
        return recentMessages.filter((m) => new Date(m.created_at) > new Date(lastSeenMessageTime));
    }, [isDemo, recentMessages, lastSeenMessageTime]);

    const unreadMessageCount = unreadMessages.length;

    const unreadNotes = useMemo(() => {
        if (isDemo || !notes.length || !clientUser) return [];
        const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
        return notes.filter((n) => {
            const noteTime = new Date(n.created_at).getTime();
            return (
                noteTime > lastSeenNotesTime &&
                noteTime > twentyFourHoursAgo &&
                String(n.created_by) !== String(clientUser.id)
            );
        });
    }, [isDemo, notes, lastSeenNotesTime, clientUser]);

    const unreadNotesCount = unreadNotes.length;

    const filterAlerts = useMemo(() => {
        if (isDemo) return [];
        const overdue = maintenanceAlerts?.overdueFilters || [];
        const dueSoon = maintenanceAlerts?.dueSoonFilters || [];
        return [...overdue, ...dueSoon];
    }, [isDemo, maintenanceAlerts]);

    const vehicleAlerts = useMemo(() => {
        if (isDemo) return [];
        const overdue = maintenanceAlerts?.overdueVehicles || [];
        const dueSoon = maintenanceAlerts?.dueSoonVehicles || [];
        return [...overdue, ...dueSoon];
    }, [isDemo, maintenanceAlerts]);

    const waterTestAlert = isDemo ? null : (maintenanceAlerts?.waterTestAlert || null);

    const activeScheduledNotice = useMemo(() => {
        if (isDemo || !businessSettings || businessSettings.promo_floater_enabled === false) {
            return null;
        }
        const audience = businessSettings.promo_floater_audience || 'pos';
        if (audience === 'admin' && !isAdmin) return null;

        const title = (businessSettings.promo_floater_title || '').trim();
        const content = (businessSettings.promo_floater_content || '').trim();
        if (!title && !content) return null;

        const frequency = businessSettings.promo_floater_frequency || 'once_a_day';
        if (frequency === 'testing' || frequency === 'every_day_all_month') {
            return { title: title || 'Staff Announcement', content };
        }

        const dateStr = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());
        const [, month, day] = dateStr.split('-').map(Number);

        const targetMonth = Number(businessSettings.promo_floater_month ?? 0);
        const startDay = Math.min(31, Math.max(1, Number(businessSettings.promo_floater_start_day ?? 10)));
        const endDay = Math.min(31, Math.max(1, Number(businessSettings.promo_floater_end_day ?? 15)));

        const monthMatches = targetMonth === 0 || targetMonth === month;
        const dayMatches = startDay <= endDay
            ? day >= startDay && day <= endDay
            : day >= startDay || day <= endDay;

        if (!monthMatches || !dayMatches) return null;
        return { title: title || 'Staff Announcement', content };
    }, [isDemo, businessSettings, isAdmin]);

    const maintenanceTotalCount =
        (waterTestAlert ? 1 : 0) +
        filterAlerts.length +
        vehicleAlerts.length;

    const totalNotifications =
        (isAdmin ? pendingCount + unreadMessageCount : 0) +
        (isSystemOwnerAccount ? pendingStores.length : 0) +
        unreadNotesCount +
        maintenanceTotalCount +
        lowStockProducts.length +
        (activeScheduledNotice ? 1 : 0);

    useEffect(() => {
        if (!clientUser?.id || isDemo || !targetStoreId) return undefined;

        const isSameStore = (payload) => {
            if (useStore.getState()?.user?.isDemo) return false;
            const eventStoreId = payload?.new?.store_id ?? payload?.old?.store_id;
            if (eventStoreId === undefined || eventStoreId === null) {
                return payload?.eventType === 'DELETE';
            }
            return Number(eventStoreId) === targetStoreId;
        };

        const basePrefix = `rt:navbar-${targetStoreId}-${clientUser.id}`;
        supabase.getChannels().forEach((ch) => {
            if (
                ch.topic === basePrefix ||
                ch.topic === `realtime:${basePrefix}` ||
                ch.topic.startsWith(`${basePrefix}-`) ||
                ch.topic.startsWith(`realtime:${basePrefix}-`)
            ) {
                supabase.removeChannel(ch);
            }
        });

        const uniqueChannelName = `${basePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const navChannel = supabase.channel(uniqueChannelName);

        if (isAdmin) {
            navChannel
                .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, (payload) => {
                    if (isSameStore(payload)) {
                        queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
                    }
                })
                .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, (payload) => {
                    if (isSameStore(payload)) {
                        queryClient.invalidateQueries({ queryKey: ['recent-contact-messages-count'] });
                        queryClient.invalidateQueries({ queryKey: ['contact-messages'] });
                    }
                });
        }

        navChannel
            .on('postgres_changes', { event: '*', schema: 'public', table: 'stores' }, (payload) => {
                if (useStore.getState()?.user?.isDemo) return;
                const changedId = payload?.new?.id ?? payload?.old?.id;
                if (isSystemOwnerAccount) {
                    queryClient.invalidateQueries({ queryKey: ['super-admin-pending-stores'] });
                    queryClient.invalidateQueries({ queryKey: ['saas-stores'] });
                }
                if (!changedId || Number(changedId) === targetStoreId) {
                    queryClient.invalidateQueries({ queryKey: ['store-permissions', targetStoreId] });
                    queryClient.invalidateQueries({ queryKey: ['public-or-auth-store-permissions'] });
                }
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['notes'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'water_test_schedules' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'maintenance_history' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'filter_configs' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['maintenance-alerts'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'business_settings' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
                if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            })
            .subscribe();

        return () => {
            supabase.removeChannel(navChannel);
        };
    }, [isAdmin, isSystemOwnerAccount, clientUser?.id, targetStoreId, isDemo, queryClient]);

    const navCategories = useMemo(() => {
        if (isDemo) {
            return navCategoriesSource
                .map((cat) => ({
                    ...cat,
                    links: cat.links.filter((l) => !l.hideInDemo),
                }))
                .filter((cat) => cat.links.length > 0);
        }
        return navCategoriesSource;
    }, [isDemo]);

    useEffect(() => {
        const activeCat = navCategories.find(({ links }) =>
            links.some((l) => l.path === router.pathname)
        )?.category;
        if (activeCat) setOpenCategories(new Set([activeCat]));
    }, [router.pathname, navCategories]);

    const syncElasticPill = useCallback((shouldStretch = false) => {
        const navEl = desktopNavRef.current;
        const activeEl = activeItemRefs.current.get(router.pathname);
        if (!navEl || !activeEl || !navEl.contains(activeEl)) {
            setElasticPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
            return;
        }

        const navRect = navEl.getBoundingClientRect();
        const itemRect = activeEl.getBoundingClientRect();
        const nextTop = itemRect.top - navRect.top + navEl.scrollTop;
        const nextLeft = itemRect.left - navRect.left;
        const nextWidth = itemRect.width;
        const nextHeight = itemRect.height;

        if (snapTimerRef.current) {
            clearTimeout(snapTimerRef.current);
            snapTimerRef.current = null;
        }

        const prev = prevRectRef.current;
        if (shouldStretch && prev && prev.height > 0) {
            const stretchTop = Math.min(prev.top, nextTop);
            const stretchBottom = Math.max(prev.top + prev.height, nextTop + nextHeight);
            const stretchHeight = Math.max(nextHeight, stretchBottom - stretchTop);

            setElasticPill({
                visible: true,
                top: stretchTop,
                left: nextLeft,
                width: nextWidth,
                height: stretchHeight,
                scaleY: 1.1,
                stretching: true,
            });

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setElasticPill({
                        visible: true,
                        top: nextTop,
                        left: nextLeft,
                        width: nextWidth,
                        height: nextHeight,
                        scaleY: 1,
                        stretching: false,
                    });
                });
            });

            snapTimerRef.current = setTimeout(() => {
                setElasticPill((cur) => ({ ...cur, stretching: false, scaleY: 1 }));
            }, 380);
        } else {
            setElasticPill({
                visible: true,
                top: nextTop,
                left: nextLeft,
                width: nextWidth,
                height: nextHeight,
                scaleY: 1,
                stretching: false,
            });
        }

        prevRectRef.current = {
            top: nextTop,
            left: nextLeft,
            width: nextWidth,
            height: nextHeight,
        };
    }, [router.pathname]);

    useIsomorphicLayoutEffect(() => {
        syncElasticPill(true);
    }, [router.pathname, openCategories, syncElasticPill]);

    useEffect(() => {
        syncElasticPill(false);
        if (settleTimerRef.current) {
            clearTimeout(settleTimerRef.current);
        }
        settleTimerRef.current = setTimeout(() => {
            syncElasticPill(false);
        }, 340);

        return () => {
            if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
        };
    }, [effectiveCollapsed, syncElasticPill]);

    useEffect(() => {
        const navEl = desktopNavRef.current;
        if (!navEl) return undefined;

        const onScrollOrResize = () => syncElasticPill(false);
        navEl.addEventListener('scroll', onScrollOrResize, { passive: true });
        window.addEventListener('resize', onScrollOrResize);

        return () => {
            navEl.removeEventListener('scroll', onScrollOrResize);
            window.removeEventListener('resize', onScrollOrResize);
            if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
        };
    }, [syncElasticPill]);

    const handleLogout = useCallback(async () => {
        const loginLandingUrl =
            !isDemo && targetStoreId && targetStoreId !== 1 && tenantSlug
                ? `/?store=${encodeURIComponent(tenantSlug)}`
                : '/';

        try {
            if (logout) await logout();
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            queryClient.clear();
            if (router.asPath !== loginLandingUrl) {
                await router.replace(loginLandingUrl);
            } else if (typeof window !== 'undefined') {
                window.location.assign(loginLandingUrl);
            }
        }
    }, [isDemo, targetStoreId, tenantSlug, logout, queryClient, router]);

    const checkActiveShift = useCallback(async (activeUser) => {
        if (!activeUser || activeUser.isDemo || Number(activeUser.store_id) === DEMO_STORE_ID) {
            setIsStartShiftModalOpen(false);
            return;
        }

        const storeId = Number(activeUser.store_id);
        const numericStaffId = toNumericUserId(activeUser.id);
        if (!Number.isFinite(storeId) || storeId <= 0 || !numericStaffId) return;

        const promptKey = `pos_shift_prompted_${storeId}_${numericStaffId}`;
        try {
            if (sessionStorage.getItem(promptKey) === 'true') return;
        } catch {
            // Ignore storage restrictions
        }

        try {
            const { data: shifts, error } = await supabase
                .from('shifts')
                .select('id')
                .eq('store_id', storeId)
                .eq('staff_id', numericStaffId)
                .eq('status', 'OPEN')
                .limit(1);
            if (error && error.code !== 'PGRST116') return;
            if (!shifts?.[0]) {
                setStartingCash('');
                setIsStartShiftModalOpen(true);
            }
            try {
                sessionStorage.setItem(promptKey, 'true');
            } catch {
                // Ignore storage restrictions
            }
        } catch (err) {
            console.error('Shift check error:', err);
        }
    }, []);

    useEffect(() => {
        setClientUser(user);
        if (user) {
            checkActiveShift(user);
        } else {
            setIsStartShiftModalOpen(false);
            setIsShiftModalOpen(false);
        }

        const handleRouteChange = () => setIsMenuOpen(false);
        router.events?.on('routeChangeComplete', handleRouteChange);

        return () => {
            router.events?.off('routeChangeComplete', handleRouteChange);
        };
    }, [user, router.events, checkActiveShift]);

    const handleOpenStartShiftTrigger = useCallback(() => {
        if (isDemo) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Shift drawer opening and cash recording are disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        setStartingCash('');
        setIsStartShiftModalOpen(true);
    }, [isDemo, addToast]);

    const handleStartShift = async () => {
        if (!user || isDemo || Number(user.store_id) === DEMO_STORE_ID) {
            setIsStartShiftModalOpen(false);
            return;
        }
        if (startingCash === '' || startingCash === null || startingCash === undefined) return;
        const parsedStart = parseFloat(startingCash);
        if (Number.isNaN(parsedStart) || parsedStart < 0) return;

        const storeId = Number(user?.store_id);
        const numericStaffId = toNumericUserId(user?.id);
        if (!Number.isFinite(storeId) || storeId <= 0 || !numericStaffId) return;

        const { error } = await supabase.from('shifts').insert({
            store_id: storeId,
            staff_id: numericStaffId,
            start_time: new Date().toISOString(),
            starting_cash: parsedStart,
            status: 'OPEN',
        });
        if (!error) {
            setIsStartShiftModalOpen(false);
            await queryClient.invalidateQueries({ queryKey: ['sales', 'active-shift'] });
        }
    };

    const prepareZReading = async () => {
        if (!user || isDemo || Number(user.store_id) === DEMO_STORE_ID) {
            return handleLogout();
        }

        const storeId = Number(user?.store_id);
        const numericStaffId = toNumericUserId(user?.id);
        if (!Number.isFinite(storeId) || storeId <= 0 || !numericStaffId) {
            return handleLogout();
        }

        const { data: shifts } = await supabase
            .from('shifts')
            .select('*')
            .eq('store_id', storeId)
            .eq('staff_id', numericStaffId)
            .eq('status', 'OPEN')
            .order('start_time', { ascending: false })
            .limit(1);

        if (!shifts?.[0]) return handleLogout();

        const { data: sales } = await supabase
            .from('sales')
            .select('totalamount, status')
            .eq('store_id', storeId)
            .eq('created_by', numericStaffId)
            .eq('paymentmethod', 'Cash')
            .gte('saletimestamp', shifts[0].start_time);

        const totalSales = Array.isArray(sales)
            ? sales.reduce((sum, s) => {
                const status = String(s?.status || '').trim().toLowerCase();
                if (EXCLUDED_SHIFT_SALE_STATUSES.has(status)) return sum;
                return sum.add(s.totalamount || 0);
            }, currency(0)).value
            : 0;

        const expected = currency(shifts[0].starting_cash || 0).add(totalSales).value;
        setShiftStats({ start: shifts[0].starting_cash || 0, sales: totalSales, expected });
        setCashShortage(null);
        setActualCash('');
        setIsShiftModalOpen(true);
    };

    const handleCashInputChange = (e) => {
        const val = e.target.value;
        setActualCash(val);
        const numVal = parseFloat(val);
        if (!Number.isNaN(numVal) && numVal < shiftStats.expected) {
            setCashShortage(currency(shiftStats.expected).subtract(numVal).value);
        } else {
            setCashShortage(null);
        }
    };

    const handleConfirmEndShift = async (submittedCash) => {
        const activeUser = user || clientUser;
        if (!activeUser || isEndingShift) return;

        if (activeUser.isDemo || Number(activeUser.store_id) === DEMO_STORE_ID) {
            setIsShiftModalOpen(false);
            await handleLogout();
            return;
        }

        const storeId = Number(activeUser.store_id);
        const numericStaffId = toNumericUserId(activeUser.id);
        const rawCash =
            submittedCash !== undefined && submittedCash !== null && submittedCash !== ''
                ? submittedCash
                : actualCash;
        const parsedEndingCash = parseFloat(rawCash);
        const endingCashValue = Number.isNaN(parsedEndingCash) ? 0 : parsedEndingCash;

        setIsEndingShift(true);
        try {
            if (Number.isFinite(storeId) && storeId > 0 && numericStaffId) {
                await supabase
                    .from('shifts')
                    .update({
                        end_time: new Date().toISOString(),
                        ending_cash: endingCashValue,
                        status: 'CLOSED',
                    })
                    .eq('store_id', storeId)
                    .eq('staff_id', numericStaffId)
                    .eq('status', 'OPEN');

                try {
                    sessionStorage.removeItem(`pos_shift_prompted_${storeId}_${numericStaffId}`);
                } catch {
                    // Ignore storage restrictions
                }
            }
        } catch (err) {
            console.error('End shift error:', err);
        } finally {
            setIsShiftModalOpen(false);
            setIsEndingShift(false);
            await handleLogout();
        }
    };

    const handleBrandClick = () => {
        const target = isSystemOwnerAccount ? '/owner/add-store' : '/pos';
        if (router.pathname !== target) {
            router.push(target);
        }
    };

    const handleNavigate = (path, category, isMessages) => {
        if (category) setOpenCategories(new Set([category]));
        if (isMessages) markMessagesAsSeen();
        setIsMenuOpen(false);

        let targetUrl = path;
        if (path === '/about') {
            if (isDemo) {
                targetUrl = '/pos';
            } else if (targetStoreId === 1) {
                targetUrl = isSystemOwnerAccount ? '/about' : '/pos';
            } else {
                targetUrl = tenantSlug ? `/about?store=${encodeURIComponent(tenantSlug)}` : '/pos';
            }
        }

        if (router.asPath !== targetUrl) {
            router.push(targetUrl);
        }
    };

    const getCategoryGlassStyle = (isOpenCat) => {
        if (darkMode) {
            return {
                background: isOpenCat
                    ? `linear-gradient(135deg, rgba(${ownerBgRgb}, 0.24) 0%, rgba(${ownerBgRgb}, 0.12) 100%)`
                    : 'linear-gradient(135deg, rgba(30, 41, 59, 0.56) 0%, rgba(15, 23, 42, 0.4) 100%)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: isOpenCat
                    ? `1px solid rgba(${ownerBgRgb}, 0.42)`
                    : '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
            };
        }

        return {
            background: isOpenCat
                ? `linear-gradient(135deg, rgba(${ownerBgRgb}, 0.2) 0%, rgba(${ownerBgRgb}, 0.1) 100%)`
                : 'linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.52) 100%)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: isOpenCat
                ? `1px solid rgba(${ownerBgRgb}, 0.42)`
                : '1px solid rgba(255, 255, 255, 0.88)',
            boxShadow:
                '0 4px 14px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
        };
    };

    const activeLinkCrystalStyle = {
        background: `linear-gradient(135deg, rgba(${ownerBgRgb}, 0.95) 0%, rgba(${ownerBgRgb}, 0.82) 100%)`,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.45)',
        boxShadow: `0 8px 20px -4px rgba(${ownerBgRgb}, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.45)`,
    };

    const getLinkBadgeInfo = (path) => {
        if (isDemo) return null;
        if (path === '/owner/add-store' && isSystemOwnerAccount && pendingStores.length > 0) {
            return { count: pendingStores.length, colorClass: 'bg-amber-400 text-slate-950' };
        }
        if (path === '/maintenance' && maintenanceTotalCount > 0) {
            return { count: maintenanceTotalCount, colorClass: 'bg-cyan-500 text-white' };
        }
        if (path === '/inventory' && lowStockProducts.length > 0) {
            return { count: lowStockProducts.length, colorClass: 'bg-amber-500 text-white' };
        }
        if (path === '/dashboard' && unreadNotesCount > 0) {
            return { count: unreadNotesCount, colorClass: 'bg-amber-400 text-amber-950' };
        }
        if (path === '/admin/user-approvals' && pendingCount > 0) {
            return { count: pendingCount, colorClass: 'bg-rose-500 text-white' };
        }
        if (path.toLowerCase() === '/messages' && unreadMessageCount > 0) {
            return { count: unreadMessageCount, colorClass: 'bg-blue-500 text-white' };
        }
        return null;
    };

    const registerDesktopActiveRef = (isSidebar, collapsedMode, isActive, path) => (el) => {
        if (!isSidebar || !isActive) return;
        if (el) {
            activeItemRefs.current.set(path, el);
        } else {
            activeItemRefs.current.delete(path);
        }
        void collapsedMode;
    };

    const renderLinks = (isSidebar, collapsedMode = false) =>
        navCategories.map(({ category, links }, catIdx) => {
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

            if (isSidebar && collapsedMode) {
                return (
                    <div key={category ?? '__root__'} className="px-2.5 mb-1.5 relative z-10">
                        {catIdx > 0 && (
                            <div className="my-2 mx-2 border-t border-slate-300/50 dark:border-white/10" />
                        )}
                        <div className="flex flex-col items-center gap-1">
                            {visibleLinks.map((link) => {
                                const isActive = router.pathname === link.path;
                                const isMessages = link.path.toLowerCase() === '/messages';
                                const badge = getLinkBadgeInfo(link.path);

                                return (
                                    <button
                                        key={link.name}
                                        ref={registerDesktopActiveRef(isSidebar, collapsedMode, isActive, link.path)}
                                        type="button"
                                        title={category ? `${link.name} (${category})` : link.name}
                                        aria-label={link.name}
                                        style={isActive ? { color: '#ffffff' } : { color: ownerBgColor }}
                                        onClick={() => handleNavigate(link.path, category, isMessages)}
                                        className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-colors duration-150 cursor-pointer active:scale-95 ${
                                            isActive
                                                ? 'text-white'
                                                : 'hover:bg-white/60 dark:hover:bg-white/10'
                                        }`}
                                    >
                                        {link.icon}
                                        {badge && (
                                            <span
                                                className={`absolute -top-1 -right-1 ${badge.colorClass} text-[9px] font-black px-1 min-w-[16px] h-4 rounded-full flex items-center justify-center shadow-xs ring-2 ring-white/80 dark:ring-slate-900/80`}
                                            >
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
                        (pendingCount > 0 ||
                            unreadMessageCount > 0 ||
                            (isSystemOwnerAccount && pendingStores.length > 0))) ||
                    (category === 'Sales & Operations' && maintenanceTotalCount > 0) ||
                    (category === 'Catalog & Inventory' && lowStockProducts.length > 0));

            return (
                <div key={category ?? '__root__'} className="mb-2 relative z-10">
                    {category && (
                        <button
                            type="button"
                            className={`${
                                isSidebar ? 'w-[calc(100%-1.5rem)] mx-3' : 'w-full'
                            } flex items-center justify-between px-3.5 py-2.5 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all duration-200 active:scale-[0.98] cursor-pointer text-slate-800 dark:text-slate-100`}
                            style={getCategoryGlassStyle(isOpen)}
                            onClick={() => toggleCategory(category)}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="truncate"
                                    style={isOpen ? { color: ownerTextColor } : undefined}
                                >
                                    {category}
                                </span>
                                {hasAlerts && !isOpen && (
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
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
                            className={isSidebar ? 'pl-3 ml-5 mt-1 space-y-0.5 border-l mr-2' : 'pl-2 mt-1 space-y-1 border-l ml-2'}
                            style={{ borderColor: `rgba(${ownerBgRgb}, 0.25)` }}
                        >
                            {visibleLinks.map((link) => {
                                const isActive = router.pathname === link.path;
                                const isMessages = link.path.toLowerCase() === '/messages';
                                const badge = getLinkBadgeInfo(link.path);

                                return (
                                    <div
                                        key={link.name}
                                        ref={registerDesktopActiveRef(isSidebar, collapsedMode, isActive, link.path)}
                                    >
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
        });

    const renderBrandLogo = (size) => {
        const isMobile = size === 'mobile';
        const style = isMobile ? MOBILE_LOGO_STYLE : DESKTOP_LOGO_STYLE;
        const px = isMobile ? 32 : 36;

        if (logoError) {
            return (
                <div
                    style={{ ...style, backgroundColor: ownerBgColor }}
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
                width={px}
                height={px}
                style={style}
                onError={() => setLogoError(true)}
                className={`${isMobile ? 'w-8 h-8 max-w-[32px] max-h-[32px]' : 'w-9 h-9 max-w-[36px] max-h-[36px]'} object-contain shrink-0 block rounded-lg`}
            />
        );
    };

    return (
        <>
            {/* MOBILE HEADER BAR */}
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
                        {renderBrandLogo('mobile')}
                    </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
                    {clientUser && (
                        <div className="scale-90 origin-right shrink-0">
                            <ActiveShiftIndicator
                                user={clientUser}
                                onOpenStartShift={handleOpenStartShiftTrigger}
                            />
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

            {/* MOBILE SLIDE-OVER GLASS DRAWER */}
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
                                {isDemo ? 'Demo Sandbox' : (isAdmin ? 'Administrator' : 'Staff')}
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
                    {renderLinks(false, false)}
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

            {/* COLLAPSIBLE DESKTOP SIDEBAR (w-20 Collapsed <-> w-64 Expanded) */}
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
                        {renderBrandLogo('desktop')}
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
                    {renderLinks(true, effectiveCollapsed)}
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

            {/* DESKTOP TOP HEADER (Synchronized Left Offset) */}
            <header
                id="tour-dash-topbar"
                style={{ transition: `left 320ms ${SIDEBAR_EASE}, background-color 200ms ease` }}
                className={`hidden md:flex h-16 fixed top-0 right-0 z-30 items-center justify-between px-6 gap-4 will-change-[left] ${
                    effectiveCollapsed ? 'left-20' : 'left-64'
                }`}
            >
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleToggleSidebar}
                        title={effectiveCollapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
                        aria-label={effectiveCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        aria-expanded={!effectiveCollapsed}
                        className="group inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white/80 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 backdrop-blur-md border border-slate-200/80 dark:border-white/15 text-xs font-bold transition-all duration-200 cursor-pointer select-none shadow-xs"
                    >
                        {effectiveCollapsed ? (
                            <PanelLeftOpen
                                className="w-4 h-4 transition-transform duration-200 group-hover:scale-105 shrink-0"
                                style={{ color: ownerTextColor }}
                            />
                        ) : (
                            <PanelLeftClose
                                className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0"
                                style={{ color: ownerTextColor }}
                            />
                        )}
                        <span className="hidden lg:inline tracking-tight">
                            {effectiveCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        </span>
                        <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10">
                            Ctrl+B
                        </kbd>
                    </button>
                </div>

                <div className="flex items-center justify-end gap-5 ml-auto">
                    {clientUser && (
                        <div className="flex items-center">
                            <ActiveShiftIndicator
                                user={clientUser}
                                onOpenStartShift={handleOpenStartShiftTrigger}
                            />
                        </div>
                    )}

                    <div className="flex items-center gap-3 border-l border-white/65 dark:border-white/10 pl-5 h-8">
                        <LiveClock />
                    </div>

                    <div className="flex items-center gap-3 border-l border-white/65 dark:border-white/10 pl-5 h-8">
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
                        />
                    </div>

                    <div className="flex items-center gap-2.5 border-l border-white/65 dark:border-white/10 pl-5 h-8">
                        <div className="flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/55 dark:bg-slate-900/50 backdrop-blur-md border border-white/85 dark:border-white/12 shadow-xs">
                            <div
                                style={{ backgroundColor: ownerBgColor }}
                                className="w-6 h-6 rounded-full text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs"
                            >
                                {clientUser?.name?.[0]?.toUpperCase() || <User className="w-3.5 h-3.5" />}
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[130px]">
                                {clientUser?.name || 'Staff User'}
                            </span>
                            <span
                                style={{
                                    color: ownerTextColor,
                                    backgroundColor: `rgba(${ownerBgRgb}, 0.14)`,
                                    borderColor: `rgba(${ownerBgRgb}, 0.3)`,
                                }}
                                className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                            >
                                {isDemo ? 'Demo' : (isAdmin ? 'Admin' : 'Staff')}
                            </span>
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={toggleDarkMode}
                            className="p-1.5 h-8 w-8 text-slate-700 dark:text-slate-200 bg-white/55 dark:bg-slate-900/50 hover:bg-white/85 dark:hover:bg-slate-800/75 backdrop-blur-md shadow-xs border border-white/85 dark:border-white/12 rounded-xl cursor-pointer"
                            title="Toggle Theme"
                        >
                            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={prepareZReading}
                            className="p-1.5 h-8 w-8 text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 backdrop-blur-md shadow-xs border border-rose-400/35 dark:border-rose-400/25 rounded-xl cursor-pointer"
                            title={isDemo ? 'Exit Demo Sandbox' : 'Z-Reading / End Shift'}
                        >
                            <LogOut className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </header>

            {!isDemo && (
                <>
                    <StartShiftModal
                        isOpen={isStartShiftModalOpen}
                        startingCash={startingCash}
                        setStartingCash={setStartingCash}
                        onStartShift={handleStartShift}
                        onLogout={handleLogout}
                    />

                    <EndShiftModal
                        isOpen={isShiftModalOpen}
                        onClose={() => {
                            if (!isEndingShift) setIsShiftModalOpen(false);
                        }}
                        shiftStats={shiftStats}
                        actualCash={actualCash}
                        onCashInputChange={handleCashInputChange}
                        cashShortage={cashShortage}
                        onConfirmEndShift={handleConfirmEndShift}
                        isSubmitting={isEndingShift}
                    />
                </>
            )}
        </>
    );
}