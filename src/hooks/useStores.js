// src/hooks/useStores.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const STORES_KEY = ['saas-stores'];
export const DEMO_STORE_ID = 900001;

export const FREE_TIER_DAILY_SCAN_LIMIT = 1;
export const PAID_TIER_DAILY_SCAN_LIMIT = 100;

const SAFE_STORE_USER_COLUMNS =
    'id, store_id, name, email, phone, isadmin, is_approved, category_id, color, dateadded';

function escapeSqlLikeExact(raw) {
    return String(raw || '').replace(/[%_\\]/g, '\\$&');
}

export const STORE_PAGE_CATALOG = [
    // Core Overview
    { path: '/dashboard', label: 'Dashboard', group: 'Overview' },

    // Sales & Operations
    { path: '/pos', label: 'POS Terminal', group: 'Sales & Operations', required: true },
    { path: '/history', label: 'Sale History', group: 'Sales & Operations' },
    { path: '/scanned-logs', label: 'Scanned Logs', group: 'Sales & Operations' },
    { path: '/customer-management', label: 'Customers', group: 'Sales & Operations' },
    { path: '/maintenance', label: 'Maintenance', group: 'Sales & Operations' },

    // Catalog & Inventory
    { path: '/product-management', label: 'Products', group: 'Catalog & Inventory' },
    { path: '/inventory', label: 'Inventory', group: 'Catalog & Inventory' },
    {
        path: '/gallery-management',
        label: 'Gallery',
        group: 'Catalog & Inventory',
        adminOnly: true,
        hideInDemo: true,
    },

    // Finance & Analytics
    { path: '/expenses', label: 'Expenses', group: 'Finance & Analytics' },
    {
        path: '/salary-monitoring',
        label: 'Salary Monitoring',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    {
        path: '/debt-management',
        label: 'Debt Management',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    { path: '/incentives', label: 'Incentives', group: 'Finance & Analytics' },
    {
        path: '/report',
        label: 'Sales Reports',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    {
        path: '/mock-sales-report',
        label: 'Mock Sales',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    { path: '/refill-game', label: 'Refill Simulator', group: 'Finance & Analytics' },

    // Administration & Content
    { path: '/about', label: 'About Storefront', group: 'Administration & Content' },
    {
        path: '/user-management',
        label: 'Users & Staff',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/admin/user-approvals',
        label: 'Staff Approvals',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/article-management',
        label: 'Resource Articles',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/activity-logs',
        label: 'Activity Logs',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/settings',
        label: 'Page Settings',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/Messages',
        label: 'Customer Messages',
        group: 'Administration & Content',
        adminOnly: true,
    },
];

export const ALL_STORE_PAGE_PATHS = STORE_PAGE_CATALOG.map((p) => p.path);

// Deserving Free Tier: POS Terminal, Sale History, Customers, Products & Expenses (5 pages)
export const FREE_TIER_ALLOWED_PATHS = [
    '/pos',
    '/history',
    '/customer-management',
    '/product-management',
    '/expenses',
];

export const STORE_PAGE_PRESETS = {
    free: {
        label: 'Free Tier',
        description: '1 scan/day • POS, Sale History, Customers, Products & Expenses',
        tier: 'free',
        dailyScanLimit: FREE_TIER_DAILY_SCAN_LIMIT,
        paths: FREE_TIER_ALLOWED_PATHS,
    },
    starter: {
        label: 'Starter POS',
        description: 'Essential counter & delivery operations',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: [
            '/pos',
            '/history',
            '/customer-management',
            '/product-management',
            '/inventory',
            '/expenses',
            '/settings',
        ],
    },
    standard: {
        label: 'Standard Operations',
        description: 'POS + Analytics, Debts, Maintenance & Staff',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: [
            '/dashboard',
            '/pos',
            '/history',
            '/scanned-logs',
            '/customer-management',
            '/maintenance',
            '/product-management',
            '/inventory',
            '/expenses',
            '/salary-monitoring',
            '/debt-management',
            '/report',
            '/about',
            '/user-management',
            '/admin/user-approvals',
            '/activity-logs',
            '/settings',
            '/Messages',
        ],
    },
    full: {
        label: 'Full Suite',
        description: 'All GoodLedger modules unlocked',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: ALL_STORE_PAGE_PATHS,
    },
};

export function isPendingStoreActivation(store, salesCount = null) {
    if (
        !store ||
        store.is_active ||
        Number(store.id) === 1 ||
        Number(store.id) === DEMO_STORE_ID
    ) {
        return false;
    }
    const numericSales =
        salesCount != null
            ? Number(salesCount)
            : Number(store.sales_count ?? store.counts?.sales ?? 0);
    if (numericSales > 0) return false;
    return true;
}

export function normalizeSubscriptionTier(rawTier, storeId = null) {
    if (Number(storeId) === 1 || Number(storeId) === DEMO_STORE_ID) return 'paid';
    const clean = String(rawTier || '').trim().toLowerCase();
    if (clean === 'free') return 'free';
    if (
        clean === 'paid' ||
        clean === 'pro' ||
        clean === 'starter' ||
        clean === 'standard' ||
        clean === 'enterprise' ||
        clean === 'growth'
    ) {
        return 'paid';
    }
    return 'paid';
}

export function resolveDailyScanLimit(tier, customLimit = null, storeId = null) {
    if (Number(storeId) === 1 || Number(storeId) === DEMO_STORE_ID) {
        return Number.isFinite(Number(customLimit)) && Number(customLimit) > 0
            ? Number(customLimit)
            : PAID_TIER_DAILY_SCAN_LIMIT;
    }
    const normalizedTier = normalizeSubscriptionTier(tier, storeId);
    if (Number.isFinite(Number(customLimit)) && Number(customLimit) > 0) {
        return Number(customLimit);
    }
    return normalizedTier === 'free'
        ? FREE_TIER_DAILY_SCAN_LIMIT
        : PAID_TIER_DAILY_SCAN_LIMIT;
}

export function normalizeAllowedPages(raw) {
    if (!Array.isArray(raw)) return null;
    const set = new Set(raw.map((p) => String(p || '').trim()).filter(Boolean));
    set.add('/pos');
    return Array.from(set);
}

const KNOWN_CATALOG_LOWER = new Set(
    STORE_PAGE_CATALOG.map((p) => p.path.toLowerCase())
);

export function isRouteAllowedForStore(pathname, allowedPages, storeId = null) {
    if (Number(storeId) === 1 || Number(storeId) === DEMO_STORE_ID) return true;
    if (!Array.isArray(allowedPages)) return true;

    const clean = String(pathname || '').split('?')[0].split('#')[0].toLowerCase();
    if (!clean || clean === '/pos') return true;

    if (!KNOWN_CATALOG_LOWER.has(clean)) return true;

    return allowedPages.some((p) => String(p || '').toLowerCase() === clean);
}

function isSystemOwnerAccount(u) {
    return Boolean(
        u &&
        !u.isDemo &&
        Number(u.store_id) === 1 &&
        (u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin)
    );
}

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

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
                // Legacy schema fallback if subscription/allowed_pages columns are not yet migrated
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
    // Only System Owner may inspect permissions of an arbitrary explicitStoreId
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

async function safeCountByStore(tableName, storeId) {
    try {
        const { count, error } = await supabase
            .from(tableName)
            .select('id', { count: 'exact', head: true })
            .eq('store_id', storeId);
        if (error) return 0;
        return Number(count || 0);
    } catch {
        return 0;
    }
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

            // Exact zero-payload sales counts per store (avoids PostgREST 1000-row truncation)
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

async function resolveCategoryId({ preferAdmin = false } = {}) {
    const { data, error } = await supabase
        .from('user_categories')
        .select('id, name')
        .order('id', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) return null;

    if (preferAdmin) {
        const adminCat = data.find((c) =>
            /admin|owner|manager/i.test(String(c?.name || ''))
        );
        if (adminCat?.id != null) return adminCat.id;

        const id2 = data.find((c) => Number(c?.id) === 2);
        if (id2?.id != null) return id2.id;
    } else {
        const staffCat = data.find((c) =>
            /staff|cashier|employee|rider|crew/i.test(String(c?.name || ''))
        );
        if (staffCat?.id != null) return staffCat.id;
    }

    return data[0]?.id ?? null;
}

async function seedInitialCatalogIfEmpty(storeId, storeName) {
    const numericStoreId = Number(storeId);
    if (!numericStoreId || numericStoreId === DEMO_STORE_ID) return;

    const { count, error: countErr } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('store_id', numericStoreId);

    if (countErr || Number(count || 0) > 0) return;

    const starterProducts = [
        {
            store_id: numericStoreId,
            name: '5-Gallon Purified Refill',
            category: 'Refills/Services',
            price: 25,
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
        },
        {
            store_id: numericStoreId,
            name: '5-Gallon Alkaline Refill',
            category: 'Refills/Services',
            price: 35,
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
        },
        {
            store_id: numericStoreId,
            name: 'New 5-Gallon Slim Container',
            category: 'Containers',
            price: 200,
            stock_quantity: 20,
            min_stock_level: 5,
            track_stock: true,
        },
        {
            store_id: numericStoreId,
            name: 'Container Sanitization Fee',
            category: 'Refills/Services',
            price: 15,
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
        },
    ];

    const { error: insertErr } = await supabase
        .from('products')
        .insert(starterProducts);

    if (insertErr) {
        console.warn(
            `Starter catalog seed skipped for "${storeName}" (#${numericStoreId}):`,
            insertErr.message
        );
    }
}

export function useCreateStore() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               storeName,
                               slug,
                               adminName,
                               adminEmail,
                               adminPassword,
                               phone = '',
                               logoUrl = '',
                               brandColor = '#6abf45',
                               businessHours = '',
                               physicalAddress = '',
                               heroTitle = '',
                               heroSubtitle = '',
                               heroTagline = '',
                               facebookLink = '',
                               aboutContent = '',
                               subscriptionTier = 'paid',
                               dailyScanLimit = null,
                               allowedPages = ALL_STORE_PAGE_PATHS,
                           }) => {
            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can provision new stores.');
            }

            const cleanName = String(storeName || '').trim();
            const cleanSlug = String(slug || '')
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9-]+/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');
            const cleanEmail = String(adminEmail || '').trim().toLowerCase();
            const cleanPhone = String(phone || '').trim() || null;
            const cleanColor = /^#[0-9A-Fa-f]{6}$/.test(String(brandColor || '').trim())
                ? String(brandColor).trim()
                : '#6abf45';

            const tier = normalizeSubscriptionTier(subscriptionTier, null);
            const scanLimit = resolveDailyScanLimit(tier, dailyScanLimit, null);
            const normalizedPages =
                normalizeAllowedPages(allowedPages) ||
                (tier === 'free' ? FREE_TIER_ALLOWED_PATHS : ALL_STORE_PAGE_PATHS);

            if (!cleanName) throw new Error('Store name is required.');
            if (!cleanSlug || cleanSlug === 'demo-station') {
                throw new Error('A valid non-reserved store slug is required.');
            }
            if (!cleanEmail || !adminPassword) {
                throw new Error('Store owner email and password are required.');
            }

            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase
                    .from('users')
                    .select('id')
                    .ilike('email', escapeSqlLikeExact(cleanEmail))
                    .maybeSingle(),
            ]);

            if (slugCheck.data) throw new Error(`Slug "${cleanSlug}" is already taken.`);
            if (emailCheck.data) {
                throw new Error(`Email "${cleanEmail}" is already registered.`);
            }

            let newStore = null;
            const fullInsertPayload = {
                name: cleanName,
                slug: cleanSlug,
                is_active: true,
                subscription_tier: tier,
                daily_scan_limit: scanLimit,
                allowed_pages: normalizedPages,
            };

            const { data: insertedWithMeta, error: storeErr } = await supabase
                .from('stores')
                .insert([fullInsertPayload])
                .select()
                .single();

            if (storeErr) {
                const msg = String(storeErr.message || '');
                if (
                    msg.includes('allowed_pages') ||
                    msg.includes('subscription_tier') ||
                    msg.includes('daily_scan_limit')
                ) {
                    const { data: pagesOnlyStore, error: pagesErr } = await supabase
                        .from('stores')
                        .insert([
                            {
                                name: cleanName,
                                slug: cleanSlug,
                                is_active: true,
                                allowed_pages: normalizedPages,
                            },
                        ])
                        .select()
                        .single();

                    if (pagesErr) {
                        const { data: fallbackStore, error: fallbackErr } =
                            await supabase
                                .from('stores')
                                .insert([
                                    {
                                        name: cleanName,
                                        slug: cleanSlug,
                                        is_active: true,
                                    },
                                ])
                                .select()
                                .single();
                        if (fallbackErr) throw fallbackErr;
                        newStore = fallbackStore;
                    } else {
                        newStore = pagesOnlyStore;
                    }
                } else {
                    throw storeErr;
                }
            } else {
                newStore = insertedWithMeta;
            }

            try {
                const settingsPayload = {
                    store_id: newStore.id,
                    business_name: cleanName,
                    email: cleanEmail,
                    contact_number: cleanPhone,
                    logo_url: String(logoUrl || '').trim() || '/logo-square.png',
                    brand_color: cleanColor,
                    business_hours:
                        String(businessHours || '').trim() ||
                        'Monday - Saturday: 8:00 AM - 5:00 PM',
                    physical_address: String(physicalAddress || '').trim() || null,
                    hero_title:
                        String(heroTitle || '').trim() ||
                        `${cleanName} Management System`,
                    hero_subtitle: String(heroSubtitle || '').trim() || null,
                    hero_tagline:
                        String(heroTagline || '').trim() || 'Always Fresh, Cold & Pure',
                    facebook_link: String(facebookLink || '').trim() || null,
                    about_content: String(aboutContent || '').trim() || null,
                    updated_at: new Date().toISOString(),
                };

                const { error: settingsErr } = await supabase
                    .from('business_settings')
                    .insert([settingsPayload]);

                if (settingsErr) {
                    console.warn('business_settings setup warning:', settingsErr.message);
                }

                const ownerCategoryId = await resolveCategoryId({ preferAdmin: true });
                const userPayload = {
                    store_id: newStore.id,
                    name: String(adminName || `${cleanName} Owner`).trim(),
                    email: cleanEmail,
                    password: adminPassword,
                    password_plain: adminPassword,
                    phone: cleanPhone,
                    isadmin: true,
                    is_approved: true,
                    ...(ownerCategoryId != null ? { category_id: ownerCategoryId } : {}),
                    color: cleanColor,
                    dateadded: new Date().toISOString(),
                };

                const { error: userErr } = await supabase
                    .from('users')
                    .insert([userPayload]);
                if (userErr) throw userErr;

                await seedInitialCatalogIfEmpty(newStore.id, cleanName);
            } catch (setupErr) {
                await supabase
                    .from('business_settings')
                    .delete()
                    .eq('store_id', newStore.id);
                await supabase.from('stores').delete().eq('id', newStore.id);
                throw setupErr;
            }

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'STORE',
                description: `Created ${tier.toUpperCase()} store "${cleanName}" (ID #${newStore.id}, slug: ${cleanSlug}, scan limit: ${scanLimit}/day, ${normalizedPages.length} allowed pages) and owner ${cleanEmail}`,
            });

            return {
                ...newStore,
                subscription_tier: tier,
                daily_scan_limit: scanLimit,
            };
        },
        onSuccess: (newStore) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({
                queryKey: ['public-or-auth-store-permissions'],
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({
                queryKey: ['saas-store-counts', Number(newStore.id)],
            });
            addToast?.({
                title: 'Store & Owner Created',
                description: `"${newStore.name}" (${String(newStore.subscription_tier || 'paid').toUpperCase()} • ${newStore.daily_scan_limit} scans/day) is ready.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Failed to Create Store',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useUpdateStoreDetails() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               storeId,
                               ownerId = null,
                               storeName,
                               slug = '',
                               subscriptionTier = undefined,
                               dailyScanLimit = undefined,
                               ownerName,
                               ownerEmail,
                               ownerPassword = '',
                               phone = '',
                               brandColor = '#6abf45',
                               logoUrl = '',
                               physicalAddress = '',
                               businessHours = '',
                               heroTitle = '',
                               heroTagline = '',
                               aboutContent = '',
                               facebookLink = '',
                           }) => {
            const numericStoreId = Number(storeId);
            if (!numericStoreId || numericStoreId === DEMO_STORE_ID) {
                throw new Error('Invalid store ID.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can update store details.');
            }

            const cleanStoreName = String(storeName || '').trim();
            if (!cleanStoreName) throw new Error('Store name is required.');

            const cleanSlug = String(slug || '')
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9-]+/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');

            if (cleanSlug === 'demo-station') {
                throw new Error('The slug "demo-station" is reserved for Demo Mode.');
            }

            const cleanOwnerName = String(ownerName || '').trim();
            const cleanOwnerEmail = String(ownerEmail || '').trim().toLowerCase();
            const cleanPassword = String(ownerPassword || '');
            const cleanPhone = String(phone || '').trim() || null;
            const cleanColor = /^#[0-9A-Fa-f]{6}$/.test(String(brandColor || '').trim())
                ? String(brandColor).trim()
                : '#6abf45';

            if (cleanSlug) {
                const { data: existingSlugStore } = await supabase
                    .from('stores')
                    .select('id')
                    .eq('slug', cleanSlug)
                    .neq('id', numericStoreId)
                    .maybeSingle();
                if (existingSlugStore) {
                    throw new Error(
                        `Storefront slug "${cleanSlug}" is already in use by another store.`
                    );
                }
            }

            if (cleanOwnerEmail) {
                let emailQuery = supabase
                    .from('users')
                    .select('id')
                    .ilike('email', escapeSqlLikeExact(cleanOwnerEmail));
                if (ownerId) {
                    emailQuery = emailQuery.neq('id', ownerId);
                }
                const { data: existingEmailUser } = await emailQuery.maybeSingle();
                if (existingEmailUser) {
                    throw new Error(
                        `Email "${cleanOwnerEmail}" is already used by another account.`
                    );
                }
            }

            const storeUpdatePayload = {
                name: cleanStoreName,
                slug: cleanSlug || null,
            };

            if (subscriptionTier !== undefined) {
                const tier = normalizeSubscriptionTier(
                    subscriptionTier,
                    numericStoreId
                );
                storeUpdatePayload.subscription_tier = tier;
                storeUpdatePayload.daily_scan_limit =
                    dailyScanLimit !== undefined
                        ? resolveDailyScanLimit(tier, dailyScanLimit, numericStoreId)
                        : resolveDailyScanLimit(tier, null, numericStoreId);
            } else if (dailyScanLimit !== undefined) {
                storeUpdatePayload.daily_scan_limit = Number(dailyScanLimit);
            }

            const { error: storeErr } = await supabase
                .from('stores')
                .update(storeUpdatePayload)
                .eq('id', numericStoreId);

            if (storeErr) {
                const msg = String(storeErr.message || '');
                if (
                    msg.includes('subscription_tier') ||
                    msg.includes('daily_scan_limit')
                ) {
                    const { error: fallbackErr } = await supabase
                        .from('stores')
                        .update({ name: cleanStoreName, slug: cleanSlug || null })
                        .eq('id', numericStoreId);
                    if (fallbackErr) throw fallbackErr;
                } else {
                    throw storeErr;
                }
            }

            if (ownerId) {
                const userUpdate = {
                    store_id: numericStoreId,
                    ...(cleanOwnerName ? { name: cleanOwnerName } : {}),
                    ...(cleanOwnerEmail ? { email: cleanOwnerEmail } : {}),
                    phone: cleanPhone,
                    color: cleanColor,
                };
                if (cleanPassword.length > 0) {
                    userUpdate.password = cleanPassword;
                    userUpdate.password_plain = cleanPassword;
                }
                const { error: userErr } = await supabase
                    .from('users')
                    .update(userUpdate)
                    .eq('id', ownerId)
                    .eq('store_id', numericStoreId);
                if (userErr) throw userErr;
            } else if (cleanOwnerName || cleanOwnerEmail || cleanPassword) {
                if (!cleanOwnerEmail) {
                    throw new Error(
                        'Owner email is required when creating an owner account for a store.'
                    );
                }
                const ownerCategoryId = await resolveCategoryId({ preferAdmin: true });
                const newUserPayload = {
                    store_id: numericStoreId,
                    name: cleanOwnerName || `${cleanStoreName} Owner`,
                    email: cleanOwnerEmail,
                    ...(cleanPassword
                        ? { password: cleanPassword, password_plain: cleanPassword }
                        : {}),
                    phone: cleanPhone,
                    isadmin: true,
                    is_approved: true,
                    ...(ownerCategoryId != null
                        ? { category_id: ownerCategoryId }
                        : {}),
                    color: cleanColor,
                    dateadded: new Date().toISOString(),
                };
                const { error: insertUserErr } = await supabase
                    .from('users')
                    .insert([newUserPayload]);
                if (insertUserErr) throw insertUserErr;
            }

            const { data: existingSettings } = await supabase
                .from('business_settings')
                .select('id')
                .eq('store_id', numericStoreId)
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle();

            const settingsFields = {
                business_name: cleanStoreName,
                ...(cleanOwnerEmail ? { email: cleanOwnerEmail } : {}),
                contact_number: cleanPhone,
                brand_color: cleanColor,
                physical_address: String(physicalAddress || '').trim() || null,
                business_hours: String(businessHours || '').trim() || null,
                hero_title:
                    String(heroTitle || '').trim() ||
                    `${cleanStoreName} Management System`,
                hero_tagline: String(heroTagline || '').trim() || null,
                about_content: String(aboutContent || '').trim() || null,
                hero_subtitle: String(aboutContent || '').trim() || null,
                facebook_link: String(facebookLink || '').trim() || null,
                ...(String(logoUrl || '').trim()
                    ? { logo_url: String(logoUrl).trim() }
                    : {}),
                updated_at: new Date().toISOString(),
            };

            if (existingSettings?.id) {
                const { error: updSettingsErr } = await supabase
                    .from('business_settings')
                    .update(settingsFields)
                    .eq('id', existingSettings.id)
                    .eq('store_id', numericStoreId);
                if (updSettingsErr) throw updSettingsErr;
            } else {
                const { error: insSettingsErr } = await supabase
                    .from('business_settings')
                    .insert([
                        {
                            store_id: numericStoreId,
                            ...settingsFields,
                        },
                    ]);
                if (insSettingsErr) throw insSettingsErr;
            }

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'STORE',
                description: `Updated store "${cleanStoreName}" (#${numericStoreId}) and owner details (${cleanOwnerName || 'N/A'}, ${cleanOwnerEmail || 'N/A'})`,
            });

            return { storeId: numericStoreId, storeName: cleanStoreName };
        },
        onSuccess: (res) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({
                queryKey: ['public-or-auth-store-permissions'],
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Store & Owner Saved',
                description: `Updated details and credentials for "${res.storeName}".`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Update Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useCreateStoreStaffAccount() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               storeId,
                               storeName = '',
                               name,
                               email,
                               password,
                               phone = '',
                               isAdmin = false,
                               isApproved = true,
                               color = '#6abf45',
                           }) => {
            const numericStoreId = Number(storeId);
            if (!numericStoreId || numericStoreId === DEMO_STORE_ID) {
                throw new Error('Invalid store ID.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error(
                    'Only the system owner can create store staff accounts.'
                );
            }

            const cleanName = String(name || '').trim();
            const cleanEmail = String(email || '').trim().toLowerCase();
            const cleanPassword = String(password || '');
            const cleanPhone = String(phone || '').trim() || null;

            if (!cleanName) throw new Error('Staff full name is required.');
            if (!cleanEmail) throw new Error('Staff login email is required.');
            if (!cleanPassword) throw new Error('Initial password is required.');

            const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .ilike('email', escapeSqlLikeExact(cleanEmail))
                .maybeSingle();

            if (existingUser) {
                throw new Error(`Email "${cleanEmail}" is already registered.`);
            }

            const categoryId = await resolveCategoryId({
                preferAdmin: Boolean(isAdmin),
            });

            const payload = {
                store_id: numericStoreId,
                name: cleanName,
                email: cleanEmail,
                password: cleanPassword,
                password_plain: cleanPassword,
                phone: cleanPhone,
                isadmin: Boolean(isAdmin),
                is_approved: Boolean(isApproved),
                ...(categoryId != null ? { category_id: categoryId } : {}),
                color: /^#[0-9A-Fa-f]{6}$/.test(String(color || '').trim())
                    ? color
                    : '#6abf45',
                dateadded: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from('users')
                .insert([payload])
                .select(SAFE_STORE_USER_COLUMNS)
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'USER',
                description: `Created staff account "${cleanName}" (${cleanEmail}) for store "${storeName || `#${numericStoreId}`}" (Store #${numericStoreId})`,
            });

            return data;
        },
        onSuccess: (created) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['usersTableData'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Staff Account Created',
                description: `Added ${created.name} (${created.email}) to Store #${created.store_id}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Failed to Create Staff Account',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useUpdateStoreStaffAccount() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               userId,
                               storeId,
                               name,
                               email,
                               password = '',
                               phone = '',
                               isAdmin = false,
                               isApproved = true,
                           }) => {
            const numericUserId = Number(userId);
            const numericStoreId = Number(storeId);
            if (!numericUserId) throw new Error('Invalid user account ID.');
            if (!numericStoreId || numericStoreId === DEMO_STORE_ID) {
                throw new Error('Target store is required.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error(
                    'Only the system owner can update store staff accounts.'
                );
            }

            const cleanName = String(name || '').trim();
            const cleanEmail = String(email || '').trim().toLowerCase();
            const cleanPassword = String(password || '');
            const cleanPhone = String(phone || '').trim() || null;

            if (!cleanName) throw new Error('Account name is required.');
            if (!cleanEmail) throw new Error('Account email is required.');

            const { data: existingEmailUser } = await supabase
                .from('users')
                .select('id')
                .ilike('email', escapeSqlLikeExact(cleanEmail))
                .neq('id', numericUserId)
                .maybeSingle();

            if (existingEmailUser) {
                throw new Error(
                    `Email "${cleanEmail}" is already used by another account.`
                );
            }

            const updatePayload = {
                store_id: numericStoreId,
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                isadmin: Boolean(isAdmin),
                is_approved: Boolean(isApproved),
            };

            if (cleanPassword.length > 0) {
                updatePayload.password = cleanPassword;
                updatePayload.password_plain = cleanPassword;
            }

            const { data, error } = await supabase
                .from('users')
                .update(updatePayload)
                .eq('id', numericUserId)
                .select(SAFE_STORE_USER_COLUMNS)
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'USER',
                description: `Updated account "${cleanName}" (${cleanEmail}) -> Store #${numericStoreId}`,
            });

            return data;
        },
        onSuccess: (updated) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['usersTableData'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Staff Account Updated',
                description: `Saved changes for ${updated.name} (Store #${updated.store_id}).`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Failed to Update Staff Account',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useUpdateStoreAllowedPages() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               id,
                               storeName = '',
                               allowedPages,
                               subscriptionTier = undefined,
                               dailyScanLimit = undefined,
                           }) => {
            if (Number(id) === 1 || Number(id) === DEMO_STORE_ID) {
                throw new Error('System Owner Store #1 always retains full access.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error(
                    'Only the system owner can update allowed store pages.'
                );
            }

            const normalizedPages =
                normalizeAllowedPages(allowedPages) || ALL_STORE_PAGE_PATHS;
            const updatePayload = { allowed_pages: normalizedPages };

            if (subscriptionTier !== undefined) {
                const tier = normalizeSubscriptionTier(subscriptionTier, id);
                updatePayload.subscription_tier = tier;
                updatePayload.daily_scan_limit =
                    dailyScanLimit !== undefined
                        ? resolveDailyScanLimit(tier, dailyScanLimit, id)
                        : resolveDailyScanLimit(tier, null, id);
            }

            let { data, error } = await supabase
                .from('stores')
                .update(updatePayload)
                .eq('id', id)
                .select()
                .single();

            if (error) {
                const msg = String(error.message || '');
                if (
                    msg.includes('subscription_tier') ||
                    msg.includes('daily_scan_limit')
                ) {
                    const { data: pagesOnlyData, error: pagesErr } = await supabase
                        .from('stores')
                        .update({ allowed_pages: normalizedPages })
                        .eq('id', id)
                        .select()
                        .single();
                    if (pagesErr) throw pagesErr;
                    data = pagesOnlyData;
                } else if (msg.includes('allowed_pages')) {
                    throw new Error(
                        'Database column "allowed_pages" is missing on public.stores. Run the ALTER TABLE SQL migration first.'
                    );
                } else {
                    throw error;
                }
            }

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'STORE',
                description: `Updated allowed pages (${normalizedPages.length} modules) for store "${storeName || data.name}" (#${id})`,
            });

            return data;
        },
        onSuccess: (updated) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({
                queryKey: ['public-or-auth-store-permissions'],
            });
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
            addToast?.({
                title: 'Page Access Updated',
                description: `Saved module permissions for "${updated.name}".`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Permission Update Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useToggleStoreStatus() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ id, is_active }) => {
            if (Number(id) === 1 || Number(id) === DEMO_STORE_ID) {
                throw new Error('Cannot deactivate the main Store #1 workspace.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error(
                    'Only the system owner can change store active status.'
                );
            }

            const { data, error } = await supabase
                .from('stores')
                .update({ is_active: Boolean(is_active) })
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'STORE',
                description: `${data.is_active ? 'Activated' : 'Deactivated'} store "${data.name}" (#${data.id})`,
            });

            return data;
        },
        onSuccess: async (updated) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({
                queryKey: ['public-or-auth-store-permissions'],
            });
            queryClient.invalidateQueries({
                queryKey: ['super-admin-pending-stores'],
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            if (updated.is_active) {
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem(
                            `store_approved_prompt_${updated.id}`,
                            'true'
                        );
                    } catch {
                        // Ignore storage quota errors
                    }
                }

                let ownerEmail = '';
                let ownerName = '';
                try {
                    const { data: adminOwnerRow } = await supabase
                        .from('users')
                        .select('name, email')
                        .eq('store_id', updated.id)
                        .eq('isadmin', true)
                        .order('id', { ascending: true })
                        .limit(1)
                        .maybeSingle();

                    if (adminOwnerRow?.email) {
                        ownerEmail = adminOwnerRow.email;
                        ownerName = adminOwnerRow.name || '';
                    } else {
                        const { data: fallbackUserRow } = await supabase
                            .from('users')
                            .select('name, email')
                            .eq('store_id', updated.id)
                            .order('id', { ascending: true })
                            .limit(1)
                            .maybeSingle();
                        ownerEmail = fallbackUserRow?.email || '';
                        ownerName = fallbackUserRow?.name || '';
                    }
                } catch {
                    // Ignore lookup errors
                }

                if (!ownerEmail) {
                    try {
                        const { data: settingsRow } = await supabase
                            .from('business_settings')
                            .select('email, contact_email')
                            .eq('store_id', updated.id)
                            .order('id', { ascending: true })
                            .limit(1)
                            .maybeSingle();
                        ownerEmail =
                            settingsRow?.email || settingsRow?.contact_email || '';
                    } catch {
                        // Ignore lookup errors
                    }
                }

                if (ownerEmail && typeof fetch === 'function') {
                    const loginUrl =
                        typeof window !== 'undefined' && updated.slug
                            ? `${window.location.origin}/?store=${encodeURIComponent(updated.slug)}`
                            : updated.slug
                                ? `/?store=${encodeURIComponent(updated.slug)}`
                                : '/';

                    fetch('/api/store-lifecycle-email', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            type: 'STORE_APPROVED',
                            ownerEmail,
                            ownerName,
                            storeName: updated.name,
                            storeId: updated.id,
                            slug: updated.slug || '',
                            loginUrl,
                        }),
                    }).catch(() => {});
                }
            }

            addToast?.({
                title: updated.is_active
                    ? 'Request Approved & Store Activated'
                    : 'Store Deactivated',
                description: updated.is_active
                    ? `${updated.name}'s request is approved and the workspace is now active.`
                    : `${updated.name} is now inactive.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Update Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useDeleteStores() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async (storeIds = []) => {
            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can delete stores.');
            }

            const ids = Array.from(
                new Set(
                    (Array.isArray(storeIds) ? storeIds : [storeIds])
                        .map((id) => Number(id))
                        .filter(
                            (id) =>
                                Number.isFinite(id) &&
                                id > 1 &&
                                id !== DEMO_STORE_ID
                        )
                )
            );

            if (ids.length === 0) {
                throw new Error('Select at least one non-root store to delete.');
            }

            await Promise.all([
                supabase.from('business_settings').delete().in('store_id', ids),
                supabase.from('users').delete().in('store_id', ids),
            ]);

            const { error } = await supabase
                .from('stores')
                .delete()
                .in('id', ids);

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'DELETE',
                entity_type: 'STORE',
                description: `Deleted ${ids.length} store(s): ${ids.map((id) => `#${id}`).join(', ')}`,
            });

            return ids;
        },
        onSuccess: (deletedIds) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({
                queryKey: ['public-or-auth-store-permissions'],
            });
            queryClient.invalidateQueries({
                queryKey: ['super-admin-pending-stores'],
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: deletedIds.length === 1 ? 'Store Deleted' : 'Stores Deleted',
                description: `Removed ${deletedIds.length} store workspace${deletedIds.length === 1 ? '' : 's'}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast?.({
                    title: 'Delete Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}