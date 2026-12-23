// src/hooks/useStoreQueries.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import {
    DEMO_STORE_ID,
    FREE_TIER_ALLOWED_PATHS,
    FREE_TIER_DAILY_SCAN_LIMIT,
    PAID_TIER_DAILY_SCAN_LIMIT,
    SAFE_STORE_USER_COLUMNS,
    STORES_KEY,
} from '../constants/storePermissions';
import {
    isSystemOwnerAccount,
    normalizeAllowedPages,
    normalizeSubscriptionTier,
    resolveDailyScanLimit,
    resolveStoreId,
    safeCountByStore,
} from '../utils/storeCatalogHelpers';

export function usePublicOrAuthStorePermissions(storeSlug = null) {
    const user = useStore((s) => s.user);
    const cleanSlug =
        typeof storeSlug === 'string' ? storeSlug.trim().toLowerCase() : '';
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        cleanSlug === 'demo-station'
    );
    const authStoreId = !isDemo ? Number(user?.store_id) || 0 : DEMO_STORE_ID;

    const cacheTargetKey = isDemo
        ? 'demo-sandbox'
        : cleanSlug
            ? `slug:${cleanSlug}`
            : authStoreId > 0
                ? `id:${authStoreId}`
                : 'root';

    return useQuery({
        queryKey: ['public-or-auth-store-permissions', cacheTargetKey, isDemo],
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (isDemo) {
                return {
                    id: DEMO_STORE_ID,
                    name: 'GoodLedger Demo Station',
                    slug: 'demo-station',
                    is_active: true,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }

            if (!cleanSlug && (authStoreId === 0 || authStoreId === 1)) {
                return {
                    id: authStoreId === 1 ? 1 : null,
                    slug: null,
                    is_active: true,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }

            let query = supabase
                .from('stores')
                .select('id, name, slug, is_active, subscription_tier, daily_scan_limit, allowed_pages');
            query = cleanSlug
                ? query.eq('slug', cleanSlug)
                : query.eq('id', authStoreId);

            const { data, error } = await query.maybeSingle();

            if (error) {
                const fallbackQuery = supabase
                    .from('stores')
                    .select('id, name, slug, is_active');
                const fallbackRes = await (cleanSlug
                        ? fallbackQuery.eq('slug', cleanSlug)
                        : fallbackQuery.eq('id', authStoreId)
                ).maybeSingle();

                if (!fallbackRes.data) {
                    return {
                        id: null,
                        slug: cleanSlug || null,
                        is_active: false,
                        subscription_tier: 'free',
                        daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                        allowed_pages: FREE_TIER_ALLOWED_PATHS,
                    };
                }

                return {
                    ...fallbackRes.data,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }

            if (!data) {
                return {
                    id: null,
                    slug: cleanSlug || null,
                    is_active: false,
                    subscription_tier: 'free',
                    daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: FREE_TIER_ALLOWED_PATHS,
                };
            }

            const tier = normalizeSubscriptionTier(data.subscription_tier, data.id);
            return {
                ...data,
                subscription_tier: tier,
                daily_scan_limit: resolveDailyScanLimit(
                    tier,
                    data.daily_scan_limit,
                    data.id
                ),
                allowed_pages: normalizeAllowedPages(data.allowed_pages),
            };
        },
    });
}

export function useStorePermissions(explicitStoreId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(explicitStoreId) === DEMO_STORE_ID
    );
    const effectiveOverride = isSystemOwnerAccount(user)
        ? explicitStoreId
        : undefined;
    const storeId = resolveStoreId(effectiveOverride, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'store-permissions',
            isDemo ? 'demo-sandbox' : (storeId ?? 'unresolved'),
            isDemo,
        ],
        enabled: Boolean(user) && !isDemo && storeId !== null,
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (isDemo) {
                return {
                    id: DEMO_STORE_ID,
                    is_active: true,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }
            if (!storeId) {
                return {
                    id: null,
                    is_active: false,
                    subscription_tier: 'free',
                    daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: FREE_TIER_ALLOWED_PATHS,
                };
            }
            if (storeId === 1) {
                return {
                    id: 1,
                    is_active: true,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }

            const { data, error } = await supabase
                .from('stores')
                .select('*')
                .eq('id', storeId)
                .maybeSingle();

            if (error) {
                return {
                    id: storeId,
                    is_active: true,
                    subscription_tier: 'paid',
                    daily_scan_limit: PAID_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: null,
                };
            }

            if (!data) {
                return {
                    id: storeId,
                    is_active: false,
                    subscription_tier: 'free',
                    daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: FREE_TIER_ALLOWED_PATHS,
                };
            }

            const tier = normalizeSubscriptionTier(data.subscription_tier, data.id);
            return {
                ...data,
                subscription_tier: tier,
                daily_scan_limit: resolveDailyScanLimit(
                    tier,
                    data.daily_scan_limit,
                    data.id
                ),
                allowed_pages: normalizeAllowedPages(data?.allowed_pages),
            };
        },
    });
}

export function useStoreSubscriptionLimits(explicitStoreId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(explicitStoreId) === DEMO_STORE_ID
    );
    const effectiveOverride = isSystemOwnerAccount(user)
        ? explicitStoreId
        : undefined;
    const storeId = resolveStoreId(effectiveOverride, user?.store_id, isDemo);
    const { data: perm, isLoading } = useStorePermissions(effectiveOverride);

    if (isDemo) {
        return {
            storeId: DEMO_STORE_ID,
            tier: 'paid',
            isFreeTier: false,
            isPaidTier: true,
            dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
            isLoading: false,
        };
    }

    if (storeId === 1) {
        return {
            storeId: 1,
            tier: 'paid',
            isFreeTier: false,
            isPaidTier: true,
            dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
            isLoading: false,
        };
    }

    if (!perm && isLoading) {
        return {
            storeId,
            tier: 'free',
            isFreeTier: true,
            isPaidTier: false,
            dailyScanLimit: FREE_TIER_DAILY_SCAN_LIMIT,
            isLoading: true,
        };
    }

    const tier = normalizeSubscriptionTier(perm?.subscription_tier, storeId);
    const isFreeTier = tier === 'free';
    const dailyScanLimit = resolveDailyScanLimit(
        tier,
        perm?.daily_scan_limit,
        storeId
    );

    return {
        storeId,
        tier,
        isFreeTier,
        isPaidTier: !isFreeTier,
        dailyScanLimit,
        isLoading,
    };
}

export function useStores() {
    const user = useStore((s) => s.user);
    const isSuperAdmin = isSystemOwnerAccount(user);

    return useQuery({
        queryKey: STORES_KEY,
        enabled: isSuperAdmin,
        queryFn: async () => {
            if (!isSystemOwnerAccount(useStore.getState()?.user)) {
                return [];
            }

            const [storesRes, settingsRes, usersRes] = await Promise.all([
                supabase.from('stores').select('*').order('id', { ascending: true }),
                supabase
                    .from('business_settings')
                    .select('*')
                    .order('id', { ascending: true }),
                supabase
                    .from('users')
                    .select(SAFE_STORE_USER_COLUMNS)
                    .order('id', { ascending: true }),
            ]);

            if (storesRes.error) throw storesRes.error;

            const storesList = (storesRes.data || []).filter(
                (st) => Number(st.id) !== DEMO_STORE_ID
            );
            const settingsList = settingsRes.data || [];
            const usersList = usersRes.data || [];

            const salesCounts = await Promise.all(
                storesList.map((st) => safeCountByStore('sales', Number(st.id)))
            );
            const salesCountByStore = new Map();
            storesList.forEach((st, idx) => {
                salesCountByStore.set(Number(st.id), salesCounts[idx] || 0);
            });

            const settingsByStore = new Map();
            for (const row of settingsList) {
                const sid = Number(row.store_id);
                if (!Number.isFinite(sid) || sid <= 0) continue;
                if (!settingsByStore.has(sid)) {
                    settingsByStore.set(sid, row);
                }
            }

            const usersByStore = new Map();
            for (const u of usersList) {
                const sid = Number(u.store_id);
                if (!Number.isFinite(sid) || sid <= 0) continue;
                if (!usersByStore.has(sid)) usersByStore.set(sid, []);
                usersByStore.get(sid).push(u);
            }

            return storesList.map((store) => {
                const sid = Number(store.id);
                const settings = settingsByStore.get(sid) || null;
                const storeUsers = usersByStore.get(sid) || [];
                const ownerUser =
                    storeUsers.find(
                        (u) => u.isadmin || u.isAdmin || u.is_admin
                    ) ||
                    storeUsers[0] ||
                    null;

                const tier = normalizeSubscriptionTier(store.subscription_tier, sid);
                const dailyScanLimit = resolveDailyScanLimit(
                    tier,
                    store.daily_scan_limit,
                    sid
                );
                const salesCount = salesCountByStore.get(sid) || 0;

                return {
                    ...store,
                    subscription_tier: tier,
                    daily_scan_limit: dailyScanLimit,
                    sales_count: salesCount,
                    logo_url: store.logo_url || settings?.logo_url || null,
                    brand_color:
                        store.brand_color ||
                        settings?.brand_color ||
                        ownerUser?.color ||
                        '#6abf45',
                    settings,
                    owner: ownerUser,
                    users: storeUsers,
                };
            });
        },
    });
}

export function useStoreOperationalCounts(storeId) {
    const user = useStore((s) => s.user);
    const isSuperAdmin = isSystemOwnerAccount(user);
    const numericId = Number(storeId) || 0;

    return useQuery({
        queryKey: ['saas-store-counts', numericId],
        enabled: isSuperAdmin && numericId > 0 && numericId !== DEMO_STORE_ID,
        staleTime: 1000 * 60 * 2,
        queryFn: async () => {
            if (
                !isSystemOwnerAccount(useStore.getState()?.user) ||
                numericId === DEMO_STORE_ID
            ) {
                return { products: 0, customers: 0, sales: 0 };
            }

            const [products, customers, sales] = await Promise.all([
                safeCountByStore('products', numericId),
                safeCountByStore('customers', numericId),
                safeCountByStore('sales', numericId),
            ]);
            return { products, customers, sales };
        },
    });
}