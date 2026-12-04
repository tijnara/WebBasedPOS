// src/hooks/useStores.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const STORES_KEY = ['saas-stores'];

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
    { path: '/gallery-management', label: 'Gallery', group: 'Catalog & Inventory' },

    // Finance & Analytics
    { path: '/expenses', label: 'Expenses', group: 'Finance & Analytics' },
    { path: '/salary-monitoring', label: 'Salary Monitoring', group: 'Finance & Analytics' },
    { path: '/debt-management', label: 'Debt Management', group: 'Finance & Analytics' },
    { path: '/incentives', label: 'Incentives', group: 'Finance & Analytics' },
    { path: '/report', label: 'Sales Reports', group: 'Finance & Analytics' },
    { path: '/mock-sales-report', label: 'Mock Sales', group: 'Finance & Analytics' },
    { path: '/refill-game', label: 'Refill Simulator', group: 'Finance & Analytics' },

    // Administration & Content
    { path: '/about', label: 'About Storefront', group: 'Administration & Content' },
    { path: '/user-management', label: 'Users & Staff', group: 'Administration & Content' },
    { path: '/admin/user-approvals', label: 'Staff Approvals', group: 'Administration & Content' },
    { path: '/article-management', label: 'Resource Articles', group: 'Administration & Content' },
    { path: '/activity-logs', label: 'Activity Logs', group: 'Administration & Content' },
    { path: '/settings', label: 'Page Settings', group: 'Administration & Content' },
    { path: '/Messages', label: 'Customer Messages', group: 'Administration & Content' },
];

export const ALL_STORE_PAGE_PATHS = STORE_PAGE_CATALOG.map((p) => p.path);

export const STORE_PAGE_PRESETS = {
    starter: {
        label: 'Starter POS',
        description: 'Essential counter & delivery operations',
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
        paths: ALL_STORE_PAGE_PATHS,
    },
};

export function normalizeAllowedPages(raw) {
    if (!Array.isArray(raw)) return null;
    const set = new Set(
        raw
            .map((p) => String(p || '').trim())
            .filter(Boolean)
    );
    set.add('/pos');
    return Array.from(set);
}

const KNOWN_CATALOG_LOWER = new Set(
    STORE_PAGE_CATALOG.map((p) => p.path.toLowerCase())
);

export function isRouteAllowedForStore(pathname, allowedPages, storeId = null) {
    if (Number(storeId) === 1) return true;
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

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function usePublicOrAuthStorePermissions(storeSlug = null) {
    const user = useStore((s) => s.user);
    const cleanSlug = typeof storeSlug === 'string' ? storeSlug.trim().toLowerCase() : '';
    const authStoreId = Number(user?.store_id) || 0;

    return useQuery({
        queryKey: ['public-or-auth-store-permissions', cleanSlug || authStoreId || 'root'],
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (!cleanSlug && (authStoreId === 0 || authStoreId === 1)) {
                return { id: 1, slug: null, is_active: true, allowed_pages: null };
            }

            let query = supabase
                .from('stores')
                .select('id, name, slug, is_active, allowed_pages');

            query = cleanSlug ? query.eq('slug', cleanSlug) : query.eq('id', authStoreId);

            const { data, error } = await query.maybeSingle();
            if (error || !data) {
                return { id: authStoreId || 1, slug: cleanSlug || null, is_active: true, allowed_pages: null };
            }

            return {
                ...data,
                allowed_pages: normalizeAllowedPages(data.allowed_pages),
            };
        },
    });
}

export function useStorePermissions(explicitStoreId = undefined) {
    const user = useStore((s) => s.user);
    const storeId = resolveStoreId(explicitStoreId, user?.store_id);
    const isDemo = Boolean(user?.isDemo);

    return useQuery({
        queryKey: ['store-permissions', storeId ?? 'unresolved', isDemo],
        enabled: Boolean(user) && !isDemo && storeId !== null,
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (!storeId) {
                return { id: null, is_active: false, allowed_pages: null };
            }
            if (storeId === 1) {
                return { id: 1, is_active: true, allowed_pages: null };
            }
            const { data, error } = await supabase
                .from('stores')
                .select('id, name, slug, is_active, allowed_pages')
                .eq('id', storeId)
                .maybeSingle();

            if (error) {
                return { id: storeId, is_active: true, allowed_pages: null };
            }

            return {
                ...data,
                allowed_pages: normalizeAllowedPages(data?.allowed_pages),
            };
        },
    });
}

export function useStores() {
    const user = useStore((s) => s.user);
    const isSuperAdmin = isSystemOwnerAccount(user);

    return useQuery({
        queryKey: STORES_KEY,
        enabled: isSuperAdmin,
        queryFn: async () => {
            const [storesRes, settingsRes, usersRes] = await Promise.all([
                supabase.from('stores').select('*').order('id', { ascending: true }),
                supabase.from('business_settings').select('*').order('id', { ascending: true }),
                supabase.from('users').select('*').order('id', { ascending: true }),
            ]);

            if (storesRes.error) throw storesRes.error;

            const storesList = storesRes.data || [];
            const settingsList = settingsRes.data || [];
            const usersList = usersRes.data || [];

            const settingsByStore = new Map();
            for (const row of settingsList) {
                const sid = Number(row.store_id) || 1;
                settingsByStore.set(sid, row);
            }

            const usersByStore = new Map();
            for (const u of usersList) {
                const sid = Number(u.store_id) || 1;
                if (!usersByStore.has(sid)) usersByStore.set(sid, []);
                usersByStore.get(sid).push(u);
            }

            return storesList.map((store) => {
                const sid = Number(store.id);
                const settings = settingsByStore.get(sid) || null;
                const storeUsers = usersByStore.get(sid) || [];
                const ownerUser =
                    storeUsers.find((u) => u.isadmin || u.isAdmin || u.is_admin) ||
                    storeUsers[0] ||
                    null;

                return {
                    ...store,
                    logo_url: store.logo_url || settings?.logo_url || null,
                    brand_color: store.brand_color || settings?.brand_color || ownerUser?.color || '#6abf45',
                    settings,
                    owner: ownerUser,
                    users: storeUsers,
                };
            });
        },
    });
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

export function useStoreOperationalCounts(storeId) {
    const numericId = Number(storeId) || 0;
    return useQuery({
        queryKey: ['saas-store-counts', numericId],
        enabled: numericId > 0,
        staleTime: 1000 * 60 * 2,
        queryFn: async () => {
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
    if (!numericStoreId) return;

    const { count, error: countErr } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('store_id', numericStoreId);

    if (countErr || Number(count || 0) > 0) return;

    const starterProducts = [
        {
            store_id: numericStoreId,
            name: '5-Gallon Purified Refill',
            price: 25,
            stock_quantity: 0,
            min_stock_level: 10,
            track_stock: false,
        },
        {
            store_id: numericStoreId,
            name: '5-Gallon Alkaline Refill',
            price: 35,
            stock_quantity: 0,
            min_stock_level: 10,
            track_stock: false,
        },
        {
            store_id: numericStoreId,
            name: 'New 5-Gallon Slim Container',
            price: 200,
            stock_quantity: 20,
            min_stock_level: 5,
            track_stock: true,
        },
        {
            store_id: numericStoreId,
            name: 'Container Sanitization Fee',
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
            const normalizedPages = normalizeAllowedPages(allowedPages) || ALL_STORE_PAGE_PATHS;

            if (!cleanName) throw new Error('Store name is required.');
            if (!cleanSlug) throw new Error('Store slug is required.');
            if (!cleanEmail || !adminPassword) {
                throw new Error('Store owner email and password are required.');
            }

            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').ilike('email', cleanEmail).maybeSingle(),
            ]);

            if (slugCheck.data) throw new Error(`Slug "${cleanSlug}" is already taken.`);
            if (emailCheck.data) throw new Error(`Email "${cleanEmail}" is already registered.`);

            let newStore = null;
            const { data: insertedWithPages, error: storeErr } = await supabase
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

            if (storeErr) {
                if (String(storeErr.message || '').includes('allowed_pages')) {
                    const { data: fallbackStore, error: fallbackErr } = await supabase
                        .from('stores')
                        .insert([{ name: cleanName, slug: cleanSlug, is_active: true }])
                        .select()
                        .single();
                    if (fallbackErr) throw fallbackErr;
                    newStore = fallbackStore;
                } else {
                    throw storeErr;
                }
            } else {
                newStore = insertedWithPages;
            }

            const settingsPayload = {
                store_id: newStore.id,
                business_name: cleanName,
                email: cleanEmail,
                contact_number: cleanPhone,
                logo_url: String(logoUrl || '').trim() || '/logo-square.png',
                brand_color: cleanColor,
                business_hours:
                    String(businessHours || '').trim() || 'Monday - Saturday: 8:00 AM - 5:00 PM',
                physical_address: String(physicalAddress || '').trim() || null,
                hero_title: String(heroTitle || '').trim() || `${cleanName} Management System`,
                hero_subtitle: String(heroSubtitle || '').trim() || null,
                hero_tagline: String(heroTagline || '').trim() || 'Always Fresh, Cold & Pure',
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

            const { error: userErr } = await supabase.from('users').insert([userPayload]);
            if (userErr) throw userErr;

            await seedInitialCatalogIfEmpty(newStore.id, cleanName);

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'STORE',
                description: `Created store "${cleanName}" (ID #${newStore.id}, slug: ${cleanSlug}, ${normalizedPages.length} allowed pages) and owner ${cleanEmail}`,
            });

            return newStore;
        },
        onSuccess: (newStore) => {
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['public-or-auth-store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({ queryKey: ['saas-store-counts', Number(newStore.id)] });
            addToast?.({
                title: 'Store & Owner Created',
                description: `"${newStore.name}" is ready with its branding, starter items, and module access.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Create Store',
                description: err.message,
                variant: 'destructive',
            });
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
            if (!numericStoreId) throw new Error('Invalid store ID.');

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
                    throw new Error(`Storefront slug "${cleanSlug}" is already in use by another store.`);
                }
            }

            if (cleanOwnerEmail) {
                let emailQuery = supabase
                    .from('users')
                    .select('id')
                    .ilike('email', cleanOwnerEmail);
                if (ownerId) {
                    emailQuery = emailQuery.neq('id', ownerId);
                }
                const { data: existingEmailUser } = await emailQuery.maybeSingle();
                if (existingEmailUser) {
                    throw new Error(`Email "${cleanOwnerEmail}" is already used by another account.`);
                }
            }

            const { error: storeErr } = await supabase
                .from('stores')
                .update({
                    name: cleanStoreName,
                    slug: cleanSlug || null,
                })
                .eq('id', numericStoreId);
            if (storeErr) throw storeErr;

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
                    .eq('id', ownerId);
                if (userErr) throw userErr;
            } else if (cleanOwnerName || cleanOwnerEmail || cleanPassword) {
                if (!cleanOwnerEmail) {
                    throw new Error('Owner email is required when creating an owner account for a store.');
                }
                const ownerCategoryId = await resolveCategoryId({ preferAdmin: true });
                const newUserPayload = {
                    store_id: numericStoreId,
                    name: cleanOwnerName || `${cleanStoreName} Owner`,
                    email: cleanOwnerEmail,
                    ...(cleanPassword ? { password: cleanPassword, password_plain: cleanPassword } : {}),
                    phone: cleanPhone,
                    isadmin: true,
                    is_approved: true,
                    ...(ownerCategoryId != null ? { category_id: ownerCategoryId } : {}),
                    color: cleanColor,
                    dateadded: new Date().toISOString(),
                };
                const { error: insertUserErr } = await supabase.from('users').insert([newUserPayload]);
                if (insertUserErr) throw insertUserErr;
            }

            const { data: existingSettings } = await supabase
                .from('business_settings')
                .select('id')
                .eq('store_id', numericStoreId)
                .maybeSingle();

            const settingsFields = {
                business_name: cleanStoreName,
                ...(cleanOwnerEmail ? { email: cleanOwnerEmail } : {}),
                contact_number: cleanPhone,
                brand_color: cleanColor,
                physical_address: String(physicalAddress || '').trim() || null,
                business_hours: String(businessHours || '').trim() || null,
                hero_title: String(heroTitle || '').trim() || `${cleanStoreName} Management System`,
                hero_tagline: String(heroTagline || '').trim() || null,
                about_content: String(aboutContent || '').trim() || null,
                hero_subtitle: String(aboutContent || '').trim() || null,
                facebook_link: String(facebookLink || '').trim() || null,
                ...(String(logoUrl || '').trim() ? { logo_url: String(logoUrl).trim() } : {}),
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
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['public-or-auth-store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Store & Owner Saved',
                description: `Updated details and credentials for "${res.storeName}".`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Update Failed',
                description: err.message,
                variant: 'destructive',
            });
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
            if (!numericStoreId) throw new Error('Invalid store ID.');

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can create store staff accounts.');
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
                .ilike('email', cleanEmail)
                .maybeSingle();

            if (existingUser) {
                throw new Error(`Email "${cleanEmail}" is already registered.`);
            }

            const categoryId = await resolveCategoryId({ preferAdmin: Boolean(isAdmin) });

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
                color: /^#[0-9A-Fa-f]{6}$/.test(String(color || '').trim()) ? color : '#6abf45',
                dateadded: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from('users')
                .insert([payload])
                .select()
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
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Staff Account Created',
                description: `Added ${created.name} (${created.email}) to Store #${created.store_id}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Create Staff Account',
                description: err.message,
                variant: 'destructive',
            });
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
            if (!numericStoreId) throw new Error('Target store is required.');

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can update store staff accounts.');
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
                .ilike('email', cleanEmail)
                .neq('id', numericUserId)
                .maybeSingle();

            if (existingEmailUser) {
                throw new Error(`Email "${cleanEmail}" is already used by another account.`);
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
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'USER',
                description: `Updated account "${cleanName}" (${cleanEmail}) → Store #${numericStoreId}`,
            });

            return data;
        },
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast?.({
                title: 'Staff Account Updated',
                description: `Saved changes for ${updated.name} (Store #${updated.store_id}).`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Update Staff Account',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}

export function useUpdateStoreAllowedPages() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ id, storeName = '', allowedPages }) => {
            if (Number(id) === 1) {
                throw new Error('System Owner Store #1 always retains full access.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can update allowed store pages.');
            }

            const normalizedPages = normalizeAllowedPages(allowedPages) || ALL_STORE_PAGE_PATHS;

            const { data, error } = await supabase
                .from('stores')
                .update({ allowed_pages: normalizedPages })
                .eq('id', id)
                .select()
                .single();

            if (error) {
                if (String(error.message || '').includes('allowed_pages')) {
                    throw new Error(
                        'Database column "allowed_pages" is missing on public.stores. Run the ALTER TABLE SQL migration first.'
                    );
                }
                throw error;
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
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['public-or-auth-store-permissions'] });
            addToast?.({
                title: 'Page Access Updated',
                description: `Saved module permissions for "${updated.name}".`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Permission Update Failed',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}

export function useToggleStoreStatus() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ id, is_active }) => {
            if (Number(id) === 1) {
                throw new Error('Cannot deactivate the main Store #1 workspace.');
            }

            const currentUser = useStore.getState().user;
            if (!isSystemOwnerAccount(currentUser)) {
                throw new Error('Only the system owner can change store active status.');
            }

            const { data, error } = await supabase
                .from('stores')
                .update({ is_active })
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['store-permissions'] });
            queryClient.invalidateQueries({ queryKey: ['public-or-auth-store-permissions'] });
            addToast?.({
                title: updated.is_active ? 'Store Activated' : 'Store Deactivated',
                description: `${updated.name} is now ${updated.is_active ? 'active' : 'inactive'}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Update Failed',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}