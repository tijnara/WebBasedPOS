// src/hooks/useUserManagementData.js
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useUsers } from './useUserMutations';

export function useUserManagementData({
                                          currentUser,
                                          isDemo,
                                          targetStoreId,
                                          isSystemOwner,
                                          canManageUsers,
                                          currentPage,
                                          itemsPerPage,
                                          searchTerm,
                                          roleFilter,
                                      }) {
    const { data: usersData = { users: [], totalPages: 1 }, isLoading } = useUsers({
        page: currentPage,
        itemsPerPage,
        searchTerm,
    });

    const users = useMemo(() => {
        const list = usersData.users || [];
        if (isDemo) return list;
        if (!targetStoreId) return [];
        if (isSystemOwner) return list;
        return list.filter(
            (u) => Number(u.store_id ?? targetStoreId) === targetStoreId
        );
    }, [usersData.users, isDemo, targetStoreId, isSystemOwner]);

    const totalPages = usersData.totalPages || 1;
    const userIdsKey = users.map((u) => u.id).join(',');

    const { data: adminPasswordsMap = {} } = useQuery({
        queryKey: [
            'admin-user-passwords',
            canManageUsers,
            isDemo,
            isSystemOwner,
            targetStoreId ?? 'unresolved',
            userIdsKey,
        ],
        enabled: canManageUsers && !isDemo && targetStoreId !== null,
        queryFn: async () => {
            if (!canManageUsers || isDemo || !targetStoreId) return {};

            let query = supabase
                .from('users')
                .select('id, store_id, password_plain, password');
            if (!isSystemOwner) {
                query = query.eq('store_id', targetStoreId);
            }

            const { data, error } = await query;

            if (error || !data) {
                let fallbackQuery = supabase
                    .from('users')
                    .select('id, store_id, password');
                if (!isSystemOwner) {
                    fallbackQuery = fallbackQuery.eq('store_id', targetStoreId);
                }
                const fallback = await fallbackQuery;
                const map = {};
                (fallback.data || []).forEach((row) => {
                    map[String(row.id)] = {
                        password_plain: null,
                        password: row.password,
                    };
                });
                return map;
            }

            const map = {};
            data.forEach((row) => {
                map[String(row.id)] = {
                    password_plain: row.password_plain || null,
                    password: row.password || null,
                };
            });
            return map;
        },
        staleTime: 1000 * 30,
    });

    const { data: userStats = { total: 0, admins: 0, staff: 0, pending: 0 } } = useQuery({
        queryKey: [
            'user-management-stats',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            isSystemOwner,
        ],
        enabled: Boolean(currentUser) && (isDemo || targetStoreId !== null),
        queryFn: async () => {
            if (isDemo) {
                return { total: 2, admins: 1, staff: 1, pending: 0 };
            }
            if (!targetStoreId) {
                return { total: 0, admins: 0, staff: 0, pending: 0 };
            }

            let query = supabase
                .from('users')
                .select('id, store_id, isadmin, is_admin, is_approved, category_id');
            if (!isSystemOwner) {
                query = query.eq('store_id', targetStoreId);
            }

            const { data, error } = await query;
            if (error || !data) {
                return { total: 0, admins: 0, staff: 0, pending: 0 };
            }

            let admins = 0;
            let staff = 0;
            let pending = 0;

            data.forEach((u) => {
                const isAdm = u.isadmin === true || u.is_admin === true;
                if (u.is_approved === false && !isAdm) {
                    pending += 1;
                } else if (isAdm) {
                    admins += 1;
                } else {
                    staff += 1;
                }
            });

            return { total: data.length, admins, staff, pending };
        },
        staleTime: 1000 * 60 * 2,
    });

    const adminCount = useMemo(
        () =>
            users.filter(
                (u) =>
                    u.isAdmin ||
                    u.isadmin ||
                    u.is_admin ||
                    u.categoryName?.toLowerCase() === 'admin'
            ).length,
        [users]
    );

    const filteredUsers = useMemo(() => {
        if (roleFilter === 'admin') {
            return users.filter(
                (u) =>
                    u.isAdmin ||
                    u.isadmin ||
                    u.is_admin ||
                    u.categoryName?.toLowerCase() === 'admin'
            );
        }
        if (roleFilter === 'staff') {
            return users.filter(
                (u) =>
                    !(
                        u.isAdmin ||
                        u.isadmin ||
                        u.is_admin ||
                        u.categoryName?.toLowerCase() === 'admin'
                    )
            );
        }
        return users;
    }, [users, roleFilter]);

    return {
        users,
        filteredUsers,
        totalPages,
        isLoading,
        adminPasswordsMap,
        userStats,
        adminCount,
    };
}