// src/components/pages/UserManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { Button } from '../ui';
import ForgotReceiverSettingsCard from '../admin/ForgotReceiverSettingsCard';
import UserManagementTour from '../admin/UserManagementTour';
import UserKpiStrip from '../admin/UserKpiStrip';
import UserFiltersBar from '../admin/UserFiltersBar';
import UserListView from '../admin/UserListView';
import UserDetailsModal from '../admin/UserDetailsModal';
import UserFormModals from '../admin/UserFormModals';
import {
    DEMO_USERS,
    fetchAllUserPasswordRows,
    checkIsUserAdmin,
    getDefaultModulesForRole,
    normalizeAllowedModules
} from '../admin/userManagementHelpers';

import {
    useUsers,
    useUserCategories,
    useCreateUser,
    useUpdateUser,
    useDeleteUser,
    useCreateUserCategory
} from '../../hooks/useUserMutations';

import { UserPlus } from 'lucide-react';

export default function UserManagementPage({ isDemo: propIsDemo }) {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(propIsDemo ?? currentUser?.isDemo);

    const canManageUsers = useMemo(() => {
        if (!currentUser) return false;
        if (
            currentUser.id === 1 ||
            currentUser.isAdmin ||
            currentUser.isadmin ||
            currentUser.is_admin ||
            currentUser.isSuperAdmin ||
            currentUser.role_id === 1 ||
            currentUser.roleId === 1
        ) {
            return true;
        }
        const role = String(
            currentUser.role?.name || currentUser.role || currentUser.position || currentUser.user_type || ''
        )
            .toLowerCase()
            .trim();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager'].some((k) => role.includes(k));
    }, [currentUser]);

    const guardLiveMutation = useCallback(
        (actionLabel = 'User management changes') => {
            if (isDemo) {
                addToast({
                    title: 'Demo Mode',
                    description: `${actionLabel} are disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            if (!canManageUsers) {
                addToast({
                    title: 'Access Denied',
                    description: 'Administrator privileges are required.',
                    variant: 'destructive'
                });
                return false;
            }
            return true;
        },
        [isDemo, canManageUsers, addToast]
    );

    const createUser = useCreateUser();
    const updateUser = useUpdateUser();
    const deleteUser = useDeleteUser();
    const createCategory = useCreateUserCategory();

    const [selectedDetailUser, setSelectedDetailUser] = useState(null);
    const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
    const [newRoleName, setNewRoleName] = useState('');
    const [newRoleIsAdmin, setNewRoleIsAdmin] = useState(false);

    const [revealedRowIds, setRevealedRowIds] = useState({});
    const [copiedKey, setCopiedKey] = useState(null);
    const [showCurrentModalPassword, setShowCurrentModalPassword] = useState(false);
    const [showFormPassword, setShowFormPassword] = useState(false);

    const toggleRowPassword = (userId) => {
        const key = String(userId);
        setRevealedRowIds((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleCopyPassword = (text, key) => {
        if (!text) return;
        navigator.clipboard?.writeText(text);
        setCopiedKey(key);
        setTimeout(() => {
            setCopiedKey((prev) => (prev === key ? null : prev));
        }, 1800);
    };

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const { data: categories = [] } = useUserCategories({ enabled: !isDemo && canManageUsers });

    const [roleFilter, setRoleFilter] = useState('all');
    const [editing, setEditing] = useState(null);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [allowedModules, setAllowedModules] = useState([]);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [color, setColor] = useState('#3B82F6');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data: liveUsersData = { users: [], totalPages: 1 }, isLoading: isLiveLoading } = useUsers({
        page: currentPage,
        itemsPerPage,
        searchTerm,
        enabled: !isDemo
    });

    const isLoading = Boolean(isLiveLoading && !isDemo);
    const users = useMemo(() => {
        if (!isDemo) return liveUsersData.users || [];
        const q = searchTerm.trim().toLowerCase();
        if (!q) return DEMO_USERS;
        return DEMO_USERS.filter(
            (u) => u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
        );
    }, [isDemo, liveUsersData.users, searchTerm]);
    const totalPages = isDemo ? 1 : (liveUsersData.totalPages || 1);
    const searchInputRef = useRef(null);

    const { data: adminPasswordsMap = {} } = useQuery({
        queryKey: ['admin-user-passwords', canManageUsers, isDemo],
        enabled: canManageUsers && !isDemo,
        queryFn: async () => {
            try {
                return await fetchAllUserPasswordRows();
            } catch {
                return {};
            }
        },
        staleTime: 1000 * 30
    });

    const { data: userStats = { total: 0, admins: 0, staff: 0, pending: 0 } } = useQuery({
        queryKey: ['user-management-stats', isDemo, canManageUsers],
        enabled: isDemo || canManageUsers,
        queryFn: async () => {
            if (isDemo) {
                return { total: 2, admins: 1, staff: 1, pending: 0 };
            }
            let query = supabase
                .from('users')
                .select('id, isadmin, is_approved, category_id');
            const { data, error } = await query;

            if (error || !data) return { total: 0, admins: 0, staff: 0, pending: 0 };

            let admins = 0;
            let staff = 0;
            let pending = 0;

            data.forEach((u) => {
                const isAdm = u.isadmin === true;
                if (u.is_approved === false && !isAdm) {
                    pending += 1;
                } else if (isAdm) {
                    admins += 1;
                } else {
                    staff += 1;
                }
            });

            return {
                total: data.length,
                admins,
                staff,
                pending
            };
        },
        staleTime: 1000 * 60 * 2
    });

    const adminCount = useMemo(() => {
        return users.filter(
            (u) => u.isAdmin || u.isadmin || u.categoryName?.toLowerCase() === 'admin'
        ).length;
    }, [users]);

    const filteredUsers = useMemo(() => {
        if (roleFilter === 'admin') {
            return users.filter(
                (u) => u.isAdmin || u.isadmin || u.categoryName?.toLowerCase() === 'admin'
            );
        }
        if (roleFilter === 'staff') {
            return users.filter(
                (u) => !(u.isAdmin || u.isadmin || u.categoryName?.toLowerCase() === 'admin')
            );
        }
        return users;
    }, [users, roleFilter]);

    useEffect(() => {
        if (!editing && categories.length > 0 && !categoryId) {
            setCategoryId(categories[0].id);
        }
    }, [categories, editing, categoryId]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, roleFilter]);

    const openAddRoleModal = () => {
        if (!guardLiveMutation('Adding roles')) return;
        setNewRoleName('');
        setNewRoleIsAdmin(false);
        setIsAddRoleModalOpen(true);
    };

    const closeAddRoleModal = () => {
        setIsAddRoleModalOpen(false);
    };

    const handleAddRole = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();
        if (!guardLiveMutation('Adding roles')) return;

        if (!newRoleName || newRoleName.trim() === '') {
            addToast({ title: 'Error', description: 'Role name is required.', variant: 'destructive' });
            return;
        }

        try {
            const newRole = await createCategory.mutateAsync({
                name: newRoleName.trim(),
                isAdmin: newRoleIsAdmin
            });
            if (newRole) {
                setCategoryId(newRole.id);
            }
            closeAddRoleModal();
            addToast({
                title: 'Role Created',
                description: `Added role "${newRoleName.trim()}".`,
                variant: 'success'
            });
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                console.error(err);
                addToast({ title: 'Error', description: err.message, variant: 'destructive' });
            }
        }
    };

    const resetForm = useCallback(() => {
        const defaultCategory = categories[0] || {};
        const defaultCategoryIsAdmin = checkIsUserAdmin({
            ...defaultCategory,
            categoryName: defaultCategory.name
        });
        setEditing(null);
        setName('');
        setEmail('');
        setCategoryId(defaultCategory.id || '');
        setAllowedModules(getDefaultModulesForRole(defaultCategoryIsAdmin));
        setColor('#3B82F6');
        setPassword('');
        setConfirmPassword('');
        setShowCurrentModalPassword(false);
        setShowFormPassword(false);
    }, [categories]);

    const openModal = () => {
        if (!guardLiveMutation('Adding users')) return;
        resetForm();
        setIsModalOpen(true);
    };

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    }, [resetForm]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && selectedDetailUser) {
                setSelectedDetailUser(null);
                return;
            }
            if (e.key === 'Escape' && isModalOpen) {
                closeModal();
                return;
            }
            if (e.key === 'Escape' && isAddRoleModalOpen) {
                closeAddRoleModal();
                return;
            }
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedDetailUser, isModalOpen, isAddRoleModalOpen, closeModal]);

    const startEdit = (u) => {
        if (!guardLiveMutation('Editing users')) return;
        setSelectedDetailUser(null);
        setEditing(u);
        setName(u?.name || '');
        setEmail(u?.email || '');
        setCategoryId(u?.categoryId || (categories.length > 0 ? categories[0].id : ''));
        setAllowedModules(
            normalizeAllowedModules(
                u?.allowedModules ?? u?.allowed_modules,
                checkIsUserAdmin(u)
            )
        );
        setColor(u?.color || '#3B82F6');
        setPassword('');
        setConfirmPassword('');
        setShowCurrentModalPassword(false);
        setShowFormPassword(false);
        setIsModalOpen(true);
    };

    const handleUserRoleChange = (nextCategoryId) => {
        const nextCategory = categories.find((category) => String(category.id) === String(nextCategoryId));
        const isAdminRole = checkIsUserAdmin({
            ...nextCategory,
            categoryName: nextCategory?.name
        });
        setCategoryId(nextCategoryId);
        setAllowedModules(getDefaultModulesForRole(isAdminRole));
    };

    const selectedCategory = categories.find((category) => String(category.id) === String(categoryId));
    const isSelectedRoleAdmin = checkIsUserAdmin({
        ...selectedCategory,
        categoryName: selectedCategory?.name
    });

    const save = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();
        if (!guardLiveMutation('Saving user changes')) return;

        if (!name.trim() || !email.trim()) {
            addToast({
                title: 'Missing Fields',
                description: 'Full Name and Email Address are required.',
                variant: 'destructive'
            });
            return;
        }

        if (!editing && !password) {
            addToast({
                title: 'Password Required',
                description: 'Please enter an initial password.',
                variant: 'destructive'
            });
            return;
        }

        if (password && password !== confirmPassword) {
            addToast({
                title: 'Password Mismatch',
                description: 'Passwords do not match.',
                variant: 'destructive'
            });
            return;
        }

        const payload = {
            name: name.trim(),
            email: email.trim(),
            categoryId: Number(categoryId),
            color,
            allowedModules
        };
        if (password) payload.password = password;

        try {
            if (editing) {
                await updateUser.mutateAsync({ ...payload, id: editing.id });
                addToast({
                    title: 'User Updated',
                    description: `${name} was successfully updated.`,
                    variant: 'success'
                });
            } else {
                await createUser.mutateAsync(payload);
                addToast({
                    title: 'User Created',
                    description: `${name} has been added to the system.`,
                    variant: 'success'
                });
            }
            queryClient.invalidateQueries({ queryKey: ['admin-user-passwords'] });
            queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
            closeModal();
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                console.error(err);
                addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
            }
        }
    };

    const remove = async (u) => {
        if (!guardLiveMutation('Deleting users')) return;

        const isSelf = String(u.id) === String(currentUser?.id);
        if (isSelf) {
            addToast({
                title: 'Action Blocked',
                description: 'You cannot delete your own account while logged in.',
                variant: 'destructive'
            });
            return;
        }

        const isUserAdmin =
            u.isAdmin || u.isadmin || u.categoryName?.toLowerCase() === 'admin';
        if (isUserAdmin && adminCount <= 1) {
            addToast({
                title: 'Action Blocked',
                description: 'Cannot delete the last remaining admin account.',
                variant: 'destructive'
            });
            return;
        }

        if (!confirm(`Delete ${u.name}? This action cannot be undone.`)) return;

        try {
            await deleteUser.mutateAsync(u.id);
            if (selectedDetailUser && String(selectedDetailUser.id) === String(u.id)) {
                setSelectedDetailUser(null);
            }
            queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
            addToast({ title: 'Deleted', description: `${u.name} was removed.`, variant: 'success' });
        } catch (err) {
            if (!err.message?.includes('Demo Mode')) {
                console.error(err);
                addToast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
            }
        }
    };

    const isMutating = createUser.isPending || updateUser.isPending || deleteUser.isPending;

    return (
        <div className="user-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 space-y-2.5 sm:space-y-6 pb-24 md:pb-8 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <style jsx global>{`
                @media (max-width: 639px) {
                    .app:has(.user-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.user-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <span>User Management</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {isDemo
                            ? 'Viewing sample user accounts in read-only demo mode.'
                            : 'Add, edit, or manage staff and administrator credentials.'}
                    </p>
                </div>

                <div id="tour-user-add-btn" className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                        type="button"
                        onClick={openModal}
                        variant="primary"
                        disabled={isDemo || !canManageUsers}
                        className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                        title={!canManageUsers ? 'Only Admins can add users' : ''}
                    >
                        <UserPlus className="w-4 h-4 stroke-[2.5]" />
                        <span>Add User</span>
                    </Button>
                </div>
            </div>

            <UserKpiStrip
                totalCount={users.length}
                adminCount={adminCount}
                userStats={userStats}
            />

            <div id="tour-user-receiver-card">
                <ForgotReceiverSettingsCard canManageUsers={canManageUsers && !isDemo} isDemo={isDemo} />
            </div>

            <UserFiltersBar
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                roleFilter={roleFilter}
                setRoleFilter={setRoleFilter}
                totalUsers={users.length}
                adminCount={adminCount}
                preventEnterReload={preventEnterReload}
            />

            <UserListView
                users={filteredUsers}
                isLoading={isLoading}
                currentUser={currentUser}
                canManageUsers={canManageUsers}
                isDemo={isDemo}
                adminCount={adminCount}
                adminPasswordsMap={adminPasswordsMap}
                revealedRowIds={revealedRowIds}
                copiedKey={copiedKey}
                onToggleRowPassword={toggleRowPassword}
                onCopyPassword={handleCopyPassword}
                onSelectUser={setSelectedDetailUser}
                onEditUser={startEdit}
                onDeleteUser={remove}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
            />

            <UserDetailsModal
                selectedUser={selectedDetailUser}
                onClose={() => setSelectedDetailUser(null)}
                currentUser={currentUser}
                canManageUsers={canManageUsers}
                isDemo={isDemo}
                adminCount={adminCount}
                adminPasswordsMap={adminPasswordsMap}
                copiedKey={copiedKey}
                onCopyPassword={handleCopyPassword}
                onEditUser={startEdit}
                onDeleteUser={remove}
            />

            <UserFormModals
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                onCloseUserModal={closeModal}
                editing={editing}
                name={name}
                setName={setName}
                email={email}
                setEmail={setEmail}
                categoryId={categoryId}
                setCategoryId={setCategoryId}
                onRoleChange={handleUserRoleChange}
                categories={categories}
                color={color}
                setColor={setColor}
                allowedModules={allowedModules}
                setAllowedModules={setAllowedModules}
                isSelectedRoleAdmin={isSelectedRoleAdmin}
                password={password}
                setPassword={setPassword}
                confirmPassword={confirmPassword}
                setConfirmPassword={setConfirmPassword}
                canManageUsers={canManageUsers}
                adminPasswordsMap={adminPasswordsMap}
                showCurrentModalPassword={showCurrentModalPassword}
                setShowCurrentModalPassword={setShowCurrentModalPassword}
                showFormPassword={showFormPassword}
                setShowFormPassword={setShowFormPassword}
                copiedKey={copiedKey}
                onCopyPassword={handleCopyPassword}
                onOpenAddRoleModal={openAddRoleModal}
                isCreatingCategory={createCategory.isPending}
                onSaveUser={save}
                isMutating={isMutating}
                isDemo={isDemo}
                isAddRoleModalOpen={isAddRoleModalOpen}
                setIsAddRoleModalOpen={setIsAddRoleModalOpen}
                onCloseAddRoleModal={closeAddRoleModal}
                newRoleName={newRoleName}
                setNewRoleName={setNewRoleName}
                newRoleIsAdmin={newRoleIsAdmin}
                setNewRoleIsAdmin={setNewRoleIsAdmin}
                onAddRole={handleAddRole}
                preventEnterReload={preventEnterReload}
            />

            <UserManagementTour
                isUsersLoading={isLoading}
                isModalOpen={isModalOpen}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}