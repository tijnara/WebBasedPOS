// src/hooks/useUserMutations.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const usersTableKey = ['usersTableData'];
const categoriesTableKey = ['userCategoriesData'];

function isSystemOwnerUser(u) {
    if (!u || u.isDemo) return false;
    const isAdminFlag = Boolean(u.isAdmin || u.isadmin || u.is_admin || u.isSuperAdmin);
    return Number(u.store_id) === 1 && isAdminFlag;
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

export function useUserCategories() {
    const isDemo = useStore(s => s.user?.isDemo);

    return useQuery({
        queryKey: categoriesTableKey.concat([isDemo]),
        queryFn: async () => {
            if (isDemo) {
                return [
                    { id: 1, name: 'Admin', is_admin: true },
                    { id: 2, name: 'Staff', is_admin: false }
                ];
            }

            const { data, error } = await supabase
                .from('user_categories')
                .select('*')
                .order('id', { ascending: true });

            if (error) {
                console.error('Error fetching categories:', error);
                return [
                    { id: 1, name: 'Admin', is_admin: true },
                    { id: 2, name: 'Staff', is_admin: false }
                ];
            }

            return data || [];
        }
    });
}

export function useUsers({ page = 1, itemsPerPage = 10, searchTerm = '', storeId = undefined } = {}) {
    const isDemo = useStore(s => s.user?.isDemo);
    const currentUser = useStore(s => s.user);
    const userStoreId = Number(currentUser?.store_id) || 1;
    const isSystemOwner = isSystemOwnerUser(currentUser);
    const targetStoreId = isSystemOwner
        ? resolveStoreId(storeId, userStoreId)
        : resolveStoreId(undefined, userStoreId);

    return useQuery({
        queryKey: usersTableKey.concat([targetStoreId ?? 'unresolved', isSystemOwner, isDemo, page, itemsPerPage, searchTerm]),
        enabled: !isDemo && targetStoreId !== null,
        queryFn: async () => {
            if (isDemo || !targetStoreId) return { users: [], totalPages: 1, totalCount: 0 };

            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage - 1;

            let query = supabase
                .from('users')
                .select(`
                    id, store_id, name, email, phone, dateadded, category_id, color, isadmin, is_approved,
                    user_categories:category_id ( id, name, is_admin )
                `, { count: 'exact' })
                .eq('store_id', targetStoreId)
                .order('name', { ascending: true })
                .range(startIndex, endIndex);

            if (searchTerm) {
                const term = searchTerm.trim().toLowerCase();
                query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
            }

            const { data, error, count } = await query;
            if (error) throw error;

            if (!data || !Array.isArray(data)) return { users: [], totalPages: 1, totalCount: 0 };

            const users = data.map(u => ({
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
                dateAdded: u.dateadded ? new Date(u.dateadded) : null
            }));

            const totalCount = count || 0;
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            return { users, totalPages, totalCount };
        },
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore(s => s.addToast);
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (userData) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can create user accounts.');
            }
            if (!userData.password) throw new Error('Password is required.');

            const isSystemOwner = isSystemOwnerUser(user);
            const storeId = isSystemOwner && userData?.store_id
                ? Number(userData.store_id)
                : Number(user?.store_id) || 1;
            const cleanEmail = String(userData.email || '').trim().toLowerCase();
            if (!cleanEmail) throw new Error('Email is required.');

            const capitalizeFirst = str => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

            const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .ilike('email', cleanEmail)
                .maybeSingle();
            if (existingUser) throw new Error(`Email ${cleanEmail} already exists.`);

            const isAdminRole = Boolean(userData.isAdmin ?? userData.isadmin);
            const payload = {
                store_id: storeId,
                name: capitalizeFirst(String(userData.name || '').trim()),
                email: cleanEmail,
                phone: userData.phone || null,
                password: userData.password,
                password_plain: userData.password,
                category_id: userData.categoryId,
                isadmin: isAdminRole,
                is_approved: userData.isApproved ?? true,
                color: userData.color || '#3B82F6',
                dateadded: new Date().toISOString()
            };

            const { data, error } = await supabase.from('users').insert([payload]).select().single();
            if (error) throw error;

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'USER',
                description: `Created new user: ${payload.name} (${cleanEmail}) in Store #${storeId}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({ title: 'User Created', description: 'User created successfully.', variant: 'success' });
        },
        onError: (error) => {
            addToast({ title: 'Create Failed', description: error.message, variant: 'destructive' });
        }
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    const addToast = useStore(s => s.addToast);
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (userData) => {
            const { id, ...payload } = userData;
            if (!id) throw new Error('User ID required.');

            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can update user accounts.');
            }

            const isSystemOwner = isSystemOwnerUser(user);
            const targetStoreId = isSystemOwner && payload?.store_id
                ? Number(payload.store_id)
                : Number(user?.store_id) || 1;

            const updateData = {
                name: payload.name,
                email: payload.email ? String(payload.email).trim().toLowerCase() : payload.email,
                phone: payload.phone || null,
                category_id: payload.categoryId,
                color: payload.color,
            };

            if (typeof payload.isAdmin === 'boolean' || typeof payload.isadmin === 'boolean') {
                updateData.isadmin = Boolean(payload.isAdmin ?? payload.isadmin);
            }

            if (payload.password && payload.password.trim() !== '') {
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

            const { data, error } = await updateQuery.select().single();
            if (error) throw error;

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'USER',
                description: `Updated user details for: ${updateData.name} (Store #${targetStoreId})`
            });

            return data;
        },
        onSuccess: () => {
            addToast({ title: 'User Updated', description: 'User details updated.', variant: 'success' });
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
        onError: (error) => {
            addToast({ title: 'Update Failed', description: error.message, variant: 'destructive' });
        }
    });
}

export function useDeleteUser() {
    const queryClient = useQueryClient();
    const addToast = useStore(s => s.addToast);
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (userId) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can delete user accounts.');
            }
            if (String(userId) === String(user?.id)) {
                throw new Error('You cannot delete your own account while logged in.');
            }

            const isSystemOwner = isSystemOwnerUser(user);
            const targetStoreId = Number(user?.store_id) || 1;

            let lookupQuery = supabase
                .from('users')
                .select('name, store_id')
                .eq('id', userId);
            if (!isSystemOwner) {
                lookupQuery = lookupQuery.eq('store_id', targetStoreId);
            }
            const { data: userToDelete } = await lookupQuery.maybeSingle();

            let deleteQuery = supabase
                .from('users')
                .delete()
                .eq('id', userId);
            if (!isSystemOwner) {
                deleteQuery = deleteQuery.eq('store_id', targetStoreId);
            }
            const { error } = await deleteQuery;
            if (error) throw error;

            if (userToDelete) {
                await logActivity({
                    user,
                    action: 'DELETE',
                    entity_type: 'USER',
                    description: `Deleted user: ${userToDelete.name} (Store #${userToDelete.store_id ?? targetStoreId})`
                });
            }

            return userId;
        },
        onSuccess: () => {
            addToast({ title: 'User Deleted', description: 'User deleted successfully.', variant: 'success' });
            queryClient.invalidateQueries({ queryKey: usersTableKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
        onError: (error) => {
            addToast({ title: 'Delete Failed', description: error.message, variant: 'destructive' });
        }
    });
}

export function useCreateUserCategory() {
    const queryClient = useQueryClient();
    const addToast = useStore(s => s.addToast);
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (payload) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can create user roles.');
            }

            const { data, error } = await supabase
                .from('user_categories')
                .insert([{ name: payload.name, is_admin: payload.isAdmin }])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'ROLE',
                description: `Created new user role: ${payload.name}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['userCategoriesData'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({ title: 'Role Created', description: 'New role added successfully.', variant: 'success' });
        },
        onError: (error) => {
            addToast({ title: 'Create Failed', description: error.message, variant: 'destructive' });
        }
    });
}