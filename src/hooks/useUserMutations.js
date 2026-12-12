// src/hooks/useUserMutations.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const usersTableKey = ['usersTableData'];
const categoriesTableKey = ['userCategoriesData'];
const DEMO_STORE_ID = 900001;

const SAFE_USER_SELECT = `
    id, store_id, name, email, phone, dateadded, category_id, color, isadmin, is_approved,
    user_categories:category_id ( id, name, is_admin )
`;

const DEFAULT_USER_CATEGORIES = [
    { id: 1, name: 'Admin', is_admin: true },
    { id: 2, name: 'Staff', is_admin: false },
];

function isSystemOwnerUser(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(
        u.isAdmin || u.isadmin || u.is_admin || u.isSuperAdmin
    );
    return Number(u.store_id) === 1 && isAdminFlag;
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

function escapePostgrestLike(raw) {
    return String(raw || '').replace(/[%_\\"]/g, '\\$&');
}

function escapeSqlLikeExact(raw) {
    return String(raw || '').replace(/[%_\\]/g, '\\$&');
}

function getSyntheticDemoUsers() {
    const recentDate = new Date(Date.now() - 10 * 86400000);
    return [
        {
            id: 9401,
            store_id: DEMO_STORE_ID,
            name: 'Demo Admin (Sandbox)',
            email: 'demo@goodledger.app',
            phone: '0900-000-0001',
            color: '#6ABF45',
            categoryId: 1,
            categoryName: 'Admin',
            isAdmin: true,
            isApproved: true,
            dateAdded: recentDate,
        },
        {
            id: 9402,
            store_id: DEMO_STORE_ID,
            name: 'Sample Delivery Rider (Demo)',
            email: 'rider.demo@goodledger.app',
            phone: '0900-000-0002',
            color: '#06B6D4',
            categoryId: 2,
            categoryName: 'Staff',
            isAdmin: false,
            isApproved: true,
            dateAdded: recentDate,
        },
    ];
}

export function useUserCategories() {
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
    const hasValidAuth = Boolean(currentUser && resolveStoreId(undefined, currentUser.store_id, false));

    return useQuery({
        queryKey: [...categoriesTableKey, isDemo ? 'demo-sandbox' : (hasValidAuth ? 'auth' : 'guest')],
        queryFn: async () => {
            if (isDemo || !hasValidAuth) {
                return DEFAULT_USER_CATEGORIES;
            }

            const { data, error } = await supabase
                .from('user_categories')
                .select('*')
                .order('id', { ascending: true });

            if (error || !Array.isArray(data) || data.length === 0) {
                if (error) console.error('Error fetching categories:', error);
                return DEFAULT_USER_CATEGORIES;
            }

            return data;
        },
        staleTime: 1000 * 60 * 10,
    });
}

export function useUsers({
                             page = 1,
                             itemsPerPage = 10,
                             searchTerm = '',
                             storeId = undefined,
                         } = {}) {
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
    const isSystemOwner = isSystemOwnerUser(currentUser);
    const targetStoreId = isDemo
        ? DEMO_STORE_ID
        : isSystemOwner
            ? resolveStoreId(storeId, currentUser?.store_id, false)
            : resolveStoreId(undefined, currentUser?.store_id, false);

    return useQuery({
        queryKey: usersTableKey.concat([
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isSystemOwner,
            isDemo,
            page,
            itemsPerPage,
            searchTerm,
        ]),
        enabled: Boolean(currentUser) && (isDemo || targetStoreId !== null),
        queryFn: async () => {
            const term = String(searchTerm || '').trim().toLowerCase();

            if (isDemo) {
                let demoUsers = getSyntheticDemoUsers();
                if (term) {
                    demoUsers = demoUsers.filter(
                        (u) =>
                            u.name.toLowerCase().includes(term) ||
                            String(u.email || '').toLowerCase().includes(term) ||
                            String(u.phone || '').toLowerCase().includes(term)
                    );
                }
                const totalCount = demoUsers.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), totalPages);
                const startIdx = (safePage - 1) * itemsPerPage;

                return {
                    users: demoUsers.slice(startIdx, startIdx + itemsPerPage),
                    totalPages,
                    totalCount,
                };
            }

            if (!currentUser || !targetStoreId) {
                return { users: [], totalPages: 1, totalCount: 0 };
            }

            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage - 1;

            let query = supabase
                .from('users')
                .select(SAFE_USER_SELECT, { count: 'exact' })
                .eq('store_id', targetStoreId)
                .order('name', { ascending: true })
                .range(startIndex, endIndex);

            if (term) {
                const safeTerm = escapePostgrestLike(term);
                query = query.or(
                    `name.ilike."%${safeTerm}%",email.ilike."%${safeTerm}%",phone.ilike."%${safeTerm}%"`
                );
            }

            const { data, error, count } = await query;
            if (error) throw error;

            if (!data || !Array.isArray(data)) {
                return { users: [], totalPages: 1, totalCount: 0 };
            }

            const users = data.map((u) => ({
                id: u.id,
                store_id: u.store_id,
                name: u.name || 'Unnamed User',
                email: u.email,
                phone: u.phone || 'N/A',
                color: u.color || '#3B82F6',
                categoryId: u.category_id,
                categoryName: u.user_categories?.name || 'Unknown',
                isAdmin: Boolean(u.isadmin || u.user_categories?.is_admin),
                isApproved: u.is_approved !== false,
                dateAdded: u.dateadded ? new Date(u.dateadded) : null,
            }));

            const totalCount = count || 0;
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            return { users, totalPages, totalCount };
        },
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (userData) => {
            const user = useStore.getState().user || currentUser;
            if (
                !user ||
                user.isDemo ||
                Number(user.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(user)
            ) {
                throw new Error(
                    'Only store administrators can create user accounts (disabled in Demo Mode).'
                );
            }
            if (!userData?.password || String(userData.password).length < 6) {
                throw new Error('A password of at least 6 characters is required.');
            }

            const isSystemOwner = isSystemOwnerUser(user);
            const storeId = isSystemOwner
                ? resolveStoreId(userData?.store_id, user?.store_id, false)
                : resolveStoreId(undefined, user?.store_id, false);

            if (!storeId) {
                throw new Error('A valid store_id is required to create a user.');
            }

            const cleanEmail = String(userData.email || '').trim().toLowerCase();
            if (!cleanEmail) throw new Error('Email is required.');

            const rawName = String(userData.name || '').trim();
            if (!rawName) throw new Error('Full name is required.');
            const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

            const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .ilike('email', escapeSqlLikeExact(cleanEmail))
                .maybeSingle();

            if (existingUser) {
                throw new Error(`Email ${cleanEmail} already exists.`);
            }

            const isAdminRole = Boolean(userData.isAdmin ?? userData.isadmin);
            const payload = {
                store_id: storeId,
                name: formattedName,
                email: cleanEmail,
                phone: userData.phone ? String(userData.phone).trim() : null,
                password: userData.password,
                password_plain: userData.password,
                category_id: userData.categoryId ?? null,
                isadmin: isAdminRole,
                is_approved: userData.isApproved ?? true,
                color: userData.color || '#3B82F6',
                dateadded: new Date().toISOString(),
            };

            const { data, error } = await supabase
                .from('users')
                .insert([payload])
                .select(SAFE_USER_SELECT)
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'CREATE',
                entity_type: 'USER',
                description: `Created new user: ${payload.name} (${cleanEmail}) in Store #${storeId}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({
                title: 'User Created',
                description: 'User created successfully.',
                variant: 'success',
            });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Create Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (userData) => {
            const { id, ...payload } = userData || {};
            if (!id) throw new Error('User ID required.');

            const user = useStore.getState().user || currentUser;
            if (
                !user ||
                user.isDemo ||
                Number(user.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(user)
            ) {
                throw new Error(
                    'Only store administrators can update user accounts (disabled in Demo Mode).'
                );
            }

            const isSystemOwner = isSystemOwnerUser(user);
            const targetStoreId = isSystemOwner
                ? resolveStoreId(payload?.store_id, user?.store_id, false)
                : resolveStoreId(undefined, user?.store_id, false);

            if (!targetStoreId) {
                throw new Error('A valid store_id is required to update a user.');
            }

            const cleanEmail = payload.email
                ? String(payload.email).trim().toLowerCase()
                : undefined;

            if (cleanEmail) {
                const { data: existingEmailUser } = await supabase
                    .from('users')
                    .select('id')
                    .ilike('email', escapeSqlLikeExact(cleanEmail))
                    .neq('id', id)
                    .maybeSingle();

                if (existingEmailUser) {
                    throw new Error(`Email ${cleanEmail} is already used by another account.`);
                }
            }

            const updateData = {
                ...(payload.name !== undefined
                    ? { name: String(payload.name).trim() }
                    : {}),
                ...(cleanEmail !== undefined ? { email: cleanEmail } : {}),
                ...(payload.phone !== undefined
                    ? { phone: payload.phone ? String(payload.phone).trim() : null }
                    : {}),
                ...(payload.categoryId !== undefined
                    ? { category_id: payload.categoryId }
                    : {}),
                ...(payload.color !== undefined ? { color: payload.color } : {}),
            };

            if (
                typeof payload.isAdmin === 'boolean' ||
                typeof payload.isadmin === 'boolean'
            ) {
                updateData.isadmin = Boolean(payload.isAdmin ?? payload.isadmin);
            }

            if (
                typeof payload.isApproved === 'boolean' ||
                typeof payload.is_approved === 'boolean'
            ) {
                updateData.is_approved = Boolean(
                    payload.isApproved ?? payload.is_approved
                );
            }

            if (payload.password && String(payload.password).trim() !== '') {
                updateData.password = payload.password;
                updateData.password_plain = payload.password;
            }

            let updateQuery = supabase
                .from('users')
                .update(updateData)
                .eq('id', id);

            if (!isSystemOwner) {
                updateQuery = updateQuery.eq('store_id', targetStoreId);
            }

            const { data, error } = await updateQuery
                .select(SAFE_USER_SELECT)
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'UPDATE',
                entity_type: 'USER',
                description: `Updated user details for: ${data?.name || updateData.name || `ID #${id}`} (Store #${targetStoreId})`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            addToast({
                title: 'User Updated',
                description: 'User details updated.',
                variant: 'success',
            });
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Update Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useDeleteUser() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (userId) => {
            const user = useStore.getState().user || currentUser;
            if (
                !user ||
                user.isDemo ||
                Number(user.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(user)
            ) {
                throw new Error(
                    'Only store administrators can delete user accounts (disabled in Demo Mode).'
                );
            }
            if (!userId) throw new Error('User ID is required.');
            if (String(userId) === String(user?.id)) {
                throw new Error('You cannot delete your own account while logged in.');
            }

            const isSystemOwner = isSystemOwnerUser(user);
            const targetStoreId = resolveStoreId(undefined, user?.store_id, false);
            if (!targetStoreId) {
                throw new Error('A valid store_id is required to delete a user.');
            }

            let lookupQuery = supabase
                .from('users')
                .select('id, name, store_id')
                .eq('id', userId);
            if (!isSystemOwner) {
                lookupQuery = lookupQuery.eq('store_id', targetStoreId);
            }
            const { data: userToDelete, error: lookupErr } =
                await lookupQuery.maybeSingle();
            if (lookupErr) throw lookupErr;
            if (!userToDelete) {
                throw new Error('User account not found in your store.');
            }

            let deleteQuery = supabase.from('users').delete().eq('id', userId);
            if (!isSystemOwner) {
                deleteQuery = deleteQuery.eq('store_id', targetStoreId);
            }
            const { error } = await deleteQuery;
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: userToDelete.store_id ?? targetStoreId },
                action: 'DELETE',
                entity_type: 'USER',
                description: `Deleted user: ${userToDelete.name} (Store #${userToDelete.store_id ?? targetStoreId})`,
            });

            return userId;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            addToast({
                title: 'User Deleted',
                description: 'User deleted successfully.',
                variant: 'success',
            });
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Delete Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useCreateUserCategory() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (payload) => {
            const user = useStore.getState().user || currentUser;
            // user_categories is a shared global table; restrict mutations to System Owner so tenant role names never leak across stores
            if (!isSystemOwnerUser(user)) {
                throw new Error('Only the System Owner can create global user roles.');
            }

            const cleanRoleName = String(payload?.name || '').trim();
            if (!cleanRoleName) {
                throw new Error('Role name is required.');
            }

            const { data, error } = await supabase
                .from('user_categories')
                .insert([{ name: cleanRoleName, is_admin: Boolean(payload?.isAdmin) }])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'ROLE',
                description: `Created new user role: ${cleanRoleName}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: categoriesTableKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({
                title: 'Role Created',
                description: 'New role added successfully.',
                variant: 'success',
            });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Create Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}