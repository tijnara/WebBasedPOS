// src/hooks/useUserMutations.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import {
    ALL_MODULE_KEYS,
    DEFAULT_STAFF_MODULE_KEYS,
    buildUserDirectoryFilter,
    normalizeAllowedModules
} from '../components/admin/userManagementHelpers';

const usersTableKey = ['usersTableData'];
const categoriesTableKey = ['userCategoriesData'];

const DEMO_USERS = [
    {
        id: 'demo-u-1',
        name: 'Demo User',
        email: 'demo@gmail.com',
        phone: '0917 000 0001',
        color: '#8DB600',
        categoryId: 1,
        categoryName: 'Admin',
        isAdmin: true,
        allowedModules: [...ALL_MODULE_KEYS],
        dateAdded: new Date('2026-04-01T08:00:00+08:00')
    },
    {
        id: 'demo-u-2',
        name: 'Demo Cashier',
        email: 'cashier.demo@seaside.local',
        phone: '0918 000 0002',
        color: '#3B82F6',
        categoryId: 2,
        categoryName: 'Staff',
        isAdmin: false,
        allowedModules: [...DEFAULT_STAFF_MODULE_KEYS],
        dateAdded: new Date('2026-05-10T08:00:00+08:00')
    },
    {
        id: 'demo-u-3',
        name: 'Estelita Archita',
        email: 'estelita.demo@seaside.local',
        phone: '0927 000 0003',
        color: '#10B981',
        categoryId: 1,
        categoryName: 'Admin',
        isAdmin: true,
        allowedModules: [...ALL_MODULE_KEYS],
        dateAdded: new Date('2026-04-15T08:00:00+08:00')
    }
];

const FALLBACK_CATEGORIES = [
    { id: 1, name: 'Admin', is_admin: true },
    { id: 2, name: 'Staff', is_admin: false }
];

async function persistUserAllowedModules(userId, allowedModules) {
    if (!userId || !Array.isArray(allowedModules)) return;

    const rpcRes = await supabase.rpc('admin_set_user_allowed_modules', {
        p_user_id: Number(userId),
        p_allowed_modules: allowedModules
    });

    if (!rpcRes.error) return;

    // Fallback direct update if the helper RPC has not been created yet
    const updateQuery = supabase
        .from('users')
        .update({ allowed_modules: allowedModules })
        .eq('id', Number(userId));

    const { error: directErr } = await updateQuery;
    if (directErr && !String(directErr.message || '').includes('allowed_modules')) {
        throw directErr;
    }
}

export function useUserCategories({ enabled = true } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    const storeId = useStore((s) => s.user?.store_id ?? s.user?.storeId ?? null);

    return useQuery({
        queryKey: [...categoriesTableKey, isDemo, storeId],
        enabled: Boolean(enabled) || isDemo,
        queryFn: async () => {
            if (isDemo) {
                return FALLBACK_CATEGORIES;
            }

            const { data, error } = await supabase
                .from('user_categories')
                .select('*')
                .order('id', { ascending: true });

            if (error) {
                return FALLBACK_CATEGORIES;
            }

            return data || [];
        }
    });
}

export function useUsers({ page = 1, itemsPerPage = 10, searchTerm = '', enabled = true } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: [...usersTableKey, isDemo, page, itemsPerPage, searchTerm],
        enabled: Boolean(enabled) || isDemo,
        queryFn: async () => {
            if (isDemo) {
                let filtered = [...DEMO_USERS];
                if (searchTerm && searchTerm.trim()) {
                    const term = searchTerm.trim().toLowerCase();
                    filtered = filtered.filter(
                        (u) =>
                            String(u.name || '').toLowerCase().includes(term) ||
                            String(u.email || '').toLowerCase().includes(term) ||
                            String(u.phone || '').toLowerCase().includes(term) ||
                            String(u.categoryName || '').toLowerCase().includes(term)
                    );
                }
                const totalCount = filtered.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), totalPages);
                const startIndex = (safePage - 1) * itemsPerPage;
                return {
                    users: filtered.slice(startIndex, startIndex + itemsPerPage),
                    totalPages,
                    totalCount
                };
            }

            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage - 1;

            const buildQuery = (selectCols) => {
                let q = supabase
                    .from('users')
                    .select(selectCols, { count: 'exact' })
                    .order('name', { ascending: true })
                    .range(startIndex, endIndex);

                const filter = buildUserDirectoryFilter(searchTerm);
                if (filter) q = q.or(filter);
                return q;
            };

            let { data, error, count } = await buildQuery(
                'id, name, email, phone, dateadded, category_id, color, isadmin, is_approved, allowed_modules'
            );

            // Graceful fallback if allowed_modules migration hasn't been executed yet
            if (error && String(error.message || '').includes('allowed_modules')) {
                const fallbackRes = await buildQuery(
                    'id, name, email, phone, dateadded, category_id, color, isadmin, is_approved'
                );
                data = fallbackRes.data;
                error = fallbackRes.error;
                count = fallbackRes.count;
            }

            if (error) throw error;

            if (!data || !Array.isArray(data)) {
                return { users: [], totalPages: 1, totalCount: 0 };
            }

            const categoryIds = [...new Set(data.map((u) => u.category_id).filter(Boolean))];
            let categoryMap = new Map();

            if (categoryIds.length > 0) {
                const { data: catRows } = await supabase
                    .from('user_categories')
                    .select('id, name, is_admin')
                    .in('id', categoryIds);

                if (Array.isArray(catRows)) {
                    categoryMap = new Map(catRows.map((c) => [Number(c.id), c]));
                }
            }

            const users = data.map((u) => {
                const catRow = categoryMap.get(Number(u.category_id));
                const categoryName =
                    catRow?.name || (u.isadmin ? 'Admin' : 'Staff');
                const isAdmin =
                    Boolean(u.isadmin) ||
                    Boolean(catRow?.is_admin) ||
                    String(categoryName).toLowerCase() === 'admin';

                const rawAllowed = Array.isArray(u.allowed_modules) ? u.allowed_modules : null;

                return {
                    id: u.id,
                    name: u.name || 'Unnamed User',
                    email: u.email,
                    phone: u.phone || 'N/A',
                    color: u.color || '#3B82F6',
                    categoryId: u.category_id,
                    categoryName,
                    isAdmin,
                    isadmin: Boolean(u.isadmin),
                    isApproved: u.is_approved !== false,
                    is_approved: u.is_approved !== false,
                    allowed_modules: rawAllowed,
                    allowedModules: normalizeAllowedModules(rawAllowed, isAdmin),
                    dateAdded: u.dateadded ? new Date(u.dateadded) : null
                };
            });

            const totalCount = count || 0;
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            return { users, totalPages, totalCount };
        }
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (userData) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating users is disabled.');
            }
            if (!userData.password) throw new Error('Password is required.');

            const cleanName = String(userData.name || '').trim();
            const isAdminCategory =
                typeof userData.isAdmin === 'boolean'
                    ? userData.isAdmin
                    : Number(userData.categoryId) === 1;

            const { data, error } = await supabase.rpc('create_new_user', {
                p_name: cleanName,
                p_password: userData.password,
                p_email: userData.email ? userData.email.trim().toLowerCase() : null,
                p_phone: userData.phone ? userData.phone.trim() : null,
                p_category_id: Number(userData.categoryId || 2),
                p_color: userData.color || '#3B82F6',
                p_isadmin: isAdminCategory,
                p_is_approved: true
            });

            if (error) throw error;
            if (!data?.success) throw new Error(data?.message || 'Failed to create user.');

            const createdUserId = data?.user_id ?? data?.id ?? null;

            // Persist per-user module access after the creation RPC returns the new ID.
            if (createdUserId) {
                if (Array.isArray(userData.allowedModules)) {
                    await persistUserAllowedModules(createdUserId, userData.allowedModules);
                }
            }

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'USER',
                description: `Created new user: ${cleanName} (${
                    Array.isArray(userData.allowedModules)
                        ? `${userData.allowedModules.length} modules enabled`
                        : isAdminCategory
                            ? 'Admin'
                            : 'Staff'
                })`
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: usersTableKey });
                queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                addToast?.({ title: 'User Created', description: 'User created successfully.', variant: 'success' });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({ title: 'Create Failed', description: error.message, variant: 'destructive' });
            }
        }
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const syncUserAllowedModules = useStore((s) => s.syncUserAllowedModules);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (userData) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating users is disabled.');
            }

            const { id, ...payload } = userData;
            if (!id) throw new Error('User ID required.');

            const isAdminCategory =
                typeof payload.isAdmin === 'boolean'
                    ? payload.isAdmin
                    : Number(payload.categoryId) === 1;
            const newPassword =
                payload.password && payload.password.trim() !== '' ? payload.password : null;

            const { data, error } = await supabase.rpc('admin_update_user_credentials', {
                p_user_id: Number(id),
                p_name: String(payload.name || '').trim(),
                p_email: String(payload.email || '').trim().toLowerCase(),
                p_isadmin: isAdminCategory,
                p_category_id: Number(payload.categoryId || 2),
                p_color: payload.color || '#3B82F6',
                p_new_password: newPassword
            });

            if (error) throw error;

            if (Array.isArray(payload.allowedModules)) {
                await persistUserAllowedModules(id, payload.allowedModules);

                if (String(id) === String(currentUser?.id)) {
                    syncUserAllowedModules?.(payload.allowedModules);
                }
            }

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'USER',
                description: `Updated user details & permissions for: ${payload.name}`
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                addToast?.({ title: 'User Updated', description: 'User details and permissions updated.', variant: 'success' });
                queryClient.invalidateQueries({ queryKey: usersTableKey });
                queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({ title: 'Update Failed', description: error.message, variant: 'destructive' });
            }
        }
    });
}

export function useDeleteUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (userId) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting users is disabled.');
            }

            let fetchQuery = supabase
                .from('users')
                .select('name')
                .eq('id', userId);

            const { data: userToDelete } = await fetchQuery.maybeSingle();

            const deleteQuery = supabase.from('users').delete().eq('id', userId);

            const { error } = await deleteQuery;
            if (error) throw error;

            if (userToDelete) {
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'USER',
                    description: `Deleted user: ${userToDelete.name}`
                });
            }

            return userId;
        },
        onSuccess: () => {
            if (!isDemo) {
                addToast?.({ title: 'User Deleted', description: 'User deleted successfully.', variant: 'success' });
                queryClient.invalidateQueries({ queryKey: usersTableKey });
                queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({ title: 'Delete Failed', description: error.message, variant: 'destructive' });
            }
        }
    });
}

export function useCreateUserCategory() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);
    const storeId = currentUser?.store_id ?? currentUser?.storeId ?? null;

    return useMutation({
        mutationFn: async (payload) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating roles is disabled.');
            }

            const insertRow = {
                name: payload.name,
                is_admin: Boolean(payload.isAdmin)
            };
            if (storeId) {
                insertRow.store_id = Number(storeId);
            }

            const { data, error } = await supabase
                .from('user_categories')
                .insert([insertRow])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'ROLE',
                description: `Created new user role: ${payload.name}`
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: categoriesTableKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                addToast?.({ title: 'Role Created', description: 'New role added successfully.', variant: 'success' });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({ title: 'Create Failed', description: error.message, variant: 'destructive' });
            }
        }
    });
}