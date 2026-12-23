// src/hooks/useNavbarState.js
import { useEffect, useState, useMemo, useLayoutEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { subHours } from 'date-fns';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { useNotes } from './useNotes';
import { useMaintenanceAlerts } from './useVehicles';
import { useSettings } from './useSettings';
import { usePublicStore } from './usePublicStore';
import { useStorePermissions, isRouteAllowedForStore } from './useStores';
import {
    DEMO_STORE_ID,
    EXCLUDED_SHIFT_SALE_STATUSES,
    navCategoriesSource,
    resolveAdaptedTheme,
    toNumericUserId,
} from '../components/navbar/navbarConfig';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useNavbarState({ router, isCollapsed, onToggleCollapse, brandColor, brandTextColor }) {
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
        if (typeof onToggleCollapse === 'function') onToggleCollapse();
        else setLocalCollapsed((prev) => !prev);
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

    const isAdmin = useMemo(() => isSameStoreAdmin(clientUser), [clientUser]);
    const isSystemOwnerAccount = Boolean(targetStoreId === 1 && isAdmin && !isDemo);

    const [lastSeenMessageTime, setLastSeenMessageTime] = useState(null);
    const [lastSeenNotesTime, setLastSeenNotesTime] = useState(0);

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

    useEffect(() => {
        if (typeof window === 'undefined' || isDemo || !targetStoreId) {
            setLastSeenMessageTime(null);
            setLastSeenNotesTime(0);
            return;
        }
        try {
            const storedMsgTime = localStorage.getItem(`last_seen_contact_message_time_${targetStoreId}`);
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
        return () => window.removeEventListener('open-mobile-drawer', handleOpenDrawerEvent);
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('mobile-drawer-state', { detail: { open: isMenuOpen } }));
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

    const adaptedTheme = useMemo(
        () => resolveAdaptedTheme({ isDemo, targetStoreId, brandColor, darkMode }),
        [isDemo, targetStoreId, brandColor, darkMode]
    );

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
        : businessSettings?.logo_url || publicStore?.logo_url || '/logo-square.png';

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
        return [...(maintenanceAlerts?.overdueFilters || []), ...(maintenanceAlerts?.dueSoonFilters || [])];
    }, [isDemo, maintenanceAlerts]);

    const vehicleAlerts = useMemo(() => {
        if (isDemo) return [];
        return [...(maintenanceAlerts?.overdueVehicles || []), ...(maintenanceAlerts?.dueSoonVehicles || [])];
    }, [isDemo, maintenanceAlerts]);

    const waterTestAlert = isDemo ? null : (maintenanceAlerts?.waterTestAlert || null);

    const activeScheduledNotice = useMemo(() => {
        if (isDemo || !businessSettings || businessSettings.promo_floater_enabled === false) return null;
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
            day: '2-digit',
        }).format(new Date());
        const [, month, day] = dateStr.split('-').map(Number);

        const targetMonth = Number(businessSettings.promo_floater_month ?? 0);
        const startDay = Math.min(31, Math.max(1, Number(businessSettings.promo_floater_start_day ?? 10)));
        const endDay = Math.min(31, Math.max(1, Number(businessSettings.promo_floater_end_day ?? 15)));

        const monthMatches = targetMonth === 0 || targetMonth === month;
        const dayMatches = startDay <= endDay ? day >= startDay && day <= endDay : day >= startDay || day <= endDay;

        if (!monthMatches || !dayMatches) return null;
        return { title: title || 'Staff Announcement', content };
    }, [isDemo, businessSettings, isAdmin]);

    const maintenanceTotalCount = (waterTestAlert ? 1 : 0) + filterAlerts.length + vehicleAlerts.length;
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
            if (eventStoreId === undefined || eventStoreId === null) return payload?.eventType === 'DELETE';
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
                    if (isSameStore(payload)) queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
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
                .map((cat) => ({ ...cat, links: cat.links.filter((l) => !l.hideInDemo) }))
                .filter((cat) => cat.links.length > 0);
        }
        return navCategoriesSource;
    }, [isDemo]);

    useEffect(() => {
        const activeCat = navCategories.find(({ links }) => links.some((l) => l.path === router.pathname))?.category;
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
            setElasticPill({
                visible: true,
                top: stretchTop,
                left: nextLeft,
                width: nextWidth,
                height: Math.max(nextHeight, stretchBottom - stretchTop),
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
        prevRectRef.current = { top: nextTop, left: nextLeft, width: nextWidth, height: nextHeight };
    }, [router.pathname]);

    useIsomorphicLayoutEffect(() => {
        syncElasticPill(true);
    }, [router.pathname, openCategories, syncElasticPill]);

    useEffect(() => {
        syncElasticPill(false);
        if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
        settleTimerRef.current = setTimeout(() => syncElasticPill(false), 340);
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
            if (router.asPath !== loginLandingUrl) await router.replace(loginLandingUrl);
            else if (typeof window !== 'undefined') window.location.assign(loginLandingUrl);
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
        if (user) checkActiveShift(user);
        else {
            setIsStartShiftModalOpen(false);
            setIsShiftModalOpen(false);
        }
        const handleRouteChange = () => setIsMenuOpen(false);
        router.events?.on('routeChangeComplete', handleRouteChange);
        return () => router.events?.off('routeChangeComplete', handleRouteChange);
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
        const parsedStart = parseFloat(startingCash);
        if (startingCash === '' || Number.isNaN(parsedStart) || parsedStart < 0) return;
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
        if (!user || isDemo || Number(user.store_id) === DEMO_STORE_ID) return handleLogout();
        const storeId = Number(user?.store_id);
        const numericStaffId = toNumericUserId(user?.id);
        if (!Number.isFinite(storeId) || storeId <= 0 || !numericStaffId) return handleLogout();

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
                if (EXCLUDED_SHIFT_SALE_STATUSES.has(String(s?.status || '').trim().toLowerCase())) return sum;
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
        const rawCash = submittedCash !== undefined && submittedCash !== null && submittedCash !== '' ? submittedCash : actualCash;
        const endingCashValue = Number.isNaN(parseFloat(rawCash)) ? 0 : parseFloat(rawCash);

        setIsEndingShift(true);
        try {
            if (Number.isFinite(storeId) && storeId > 0 && numericStaffId) {
                await supabase
                    .from('shifts')
                    .update({ end_time: new Date().toISOString(), ending_cash: endingCashValue, status: 'CLOSED' })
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
        if (router.pathname !== target) router.push(target);
    };

    const handleNavigate = (path, category, isMessages) => {
        if (category) setOpenCategories(new Set([category]));
        if (isMessages) markMessagesAsSeen();
        setIsMenuOpen(false);

        let targetUrl = path;
        if (path === '/about') {
            if (isDemo) targetUrl = '/pos';
            else if (targetStoreId === 1) targetUrl = isSystemOwnerAccount ? '/about' : '/pos';
            else targetUrl = tenantSlug ? `/about?store=${encodeURIComponent(tenantSlug)}` : '/pos';
        }
        if (router.asPath !== targetUrl) router.push(targetUrl);
    };

    const getCategoryGlassStyle = (isOpenCat) =>
        darkMode
            ? {
                background: isOpenCat
                    ? `linear-gradient(135deg, rgba(${ownerBgRgb}, 0.24) 0%, rgba(${ownerBgRgb}, 0.12) 100%)`
                    : 'linear-gradient(135deg, rgba(30, 41, 59, 0.56) 0%, rgba(15, 23, 42, 0.4) 100%)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: isOpenCat ? `1px solid rgba(${ownerBgRgb}, 0.42)` : '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
            }
            : {
                background: isOpenCat
                    ? `linear-gradient(135deg, rgba(${ownerBgRgb}, 0.2) 0%, rgba(${ownerBgRgb}, 0.1) 100%)`
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.52) 100%)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: isOpenCat ? `1px solid rgba(${ownerBgRgb}, 0.42)` : '1px solid rgba(255, 255, 255, 0.88)',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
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

    return {
        user,
        clientUser,
        darkMode,
        toggleDarkMode,
        isDemo,
        isAdmin,
        isSystemOwnerAccount,
        targetStoreId,
        tenantSlug,
        allowedPages,
        ownerBgColor,
        ownerTextColor,
        ownerBgRgb,
        brandName,
        brandLogo,
        isDefaultBrand,
        logoError,
        setLogoError,
        effectiveCollapsed,
        handleToggleSidebar,
        isMenuOpen,
        setIsMenuOpen,
        navCategories,
        openCategories,
        toggleCategory,
        desktopNavRef,
        activeItemRefs,
        elasticPill,
        activeLinkCrystalStyle,
        getCategoryGlassStyle,
        getLinkBadgeInfo,
        handleBrandClick,
        handleNavigate,
        handleLogout,
        handleOpenStartShiftTrigger,
        handleStartShift,
        prepareZReading,
        handleCashInputChange,
        handleConfirmEndShift,
        markMessagesAsSeen,
        isStartShiftModalOpen,
        setIsStartShiftModalOpen,
        startingCash,
        setStartingCash,
        isShiftModalOpen,
        setIsShiftModalOpen,
        shiftStats,
        actualCash,
        cashShortage,
        isEndingShift,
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
    };
}