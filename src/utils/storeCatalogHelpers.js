// src/utils/storeCatalogHelpers.js
import { supabase } from '../lib/supabaseClient';
import {
    DEMO_STORE_ID,
    FREE_TIER_DAILY_SCAN_LIMIT,
    PAID_TIER_DAILY_SCAN_LIMIT,
    KNOWN_CATALOG_LOWER,
    STORE_PAGE_CATALOG,
} from '../constants/storePermissions';

void STORE_PAGE_CATALOG;

export function escapeSqlLikeExact(raw) {
    return String(raw || '').replace(/[%_\\]/g, '\\$&');
}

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

export function isRouteAllowedForStore(pathname, allowedPages, storeId = null) {
    if (Number(storeId) === 1 || Number(storeId) === DEMO_STORE_ID) return true;
    if (!Array.isArray(allowedPages)) return true;

    const clean = String(pathname || '').split('?')[0].split('#')[0].toLowerCase();
    if (!clean || clean === '/pos') return true;

    if (!KNOWN_CATALOG_LOWER.has(clean)) return true;

    return allowedPages.some((p) => String(p || '').toLowerCase() === clean);
}

export function isSystemOwnerAccount(u) {
    return Boolean(
        u &&
        !u.isDemo &&
        Number(u.store_id) === 1 &&
        (u.isadmin || u.isAdmin || u.is_admin || u.isSuperAdmin)
    );
}

export function resolveStoreId(override, userStoreId, isDemo = false) {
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

export async function safeCountByStore(tableName, storeId) {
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

export async function resolveCategoryId({ preferAdmin = false } = {}) {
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

export async function seedInitialCatalogIfEmpty(storeId, storeName) {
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