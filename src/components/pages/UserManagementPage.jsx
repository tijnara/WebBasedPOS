// src/components/pages/UserManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import { Button } from '../ui';
import ForgotReceiverSettingsCard from '../admin/ForgotReceiverSettingsCard';
import UserManagementTour from '../admin/UserManagementTour';
import UserKpiCards from '../admin/UserKpiCards';
import UserDirectorySection from '../admin/UserDirectorySection';
import UserFormDialog from '../admin/UserFormDialog';
import AddRoleDialog from '../admin/AddRoleDialog';
import { DEMO_STORE_ID, resolveReadablePassword } from '../admin/userManagementUtils';
import { useUserManagementData } from '../../hooks/useUserManagementData';
import {
    useUserCategories,
    useCreateUser,
    useUpdateUser,
    useDeleteUser,
    useCreateUserCategory,
} from '../../hooks/useUserMutations';
import { UserPlus } from 'lucide-react';

export default function UserManagementPage() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);

    const isDemo = Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
    const parsedStoreId = Number(currentUser?.store_id);
    const targetStoreId = isDemo
        ? DEMO_STORE_ID
        : Number.isFinite(parsedStoreId) &&
        parsedStoreId > 0 &&
        parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;

    const isSystemOwner = useMemo(() => {
        if (!currentUser || isDemo || targetStoreId !== 1) return false;
        return isSameStoreAdmin(currentUser);
    }, [currentUser, isDemo, targetStoreId]);

    const canManageUsers = useMemo(() => {
        if (!currentUser || isDemo || !targetStoreId) return false;
        return isSameStoreAdmin(currentUser);
    }, [currentUser, isDemo, targetStoreId]);

    const createUser = useCreateUser();
    const updateUser = useUpdateUser();
    const deleteUser = useDeleteUser();
    const createCategory = useCreateUserCategory();
    const { data: categories = [] } = useUserCategories();

    const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
    const [newRoleName, setNewRoleName] = useState('');
    const [newRoleIsAdmin, setNewRoleIsAdmin] = useState(false);

    const [revealedRowIds, setRevealedRowIds] = useState({});
    const [copiedKey, setCopiedKey] = useState(null);
    const [showCurrentModalPassword, setShowCurrentModalPassword] = useState(false);
    const [showFormPassword, setShowFormPassword] = useState(false);

    const [roleFilter, setRoleFilter] = useState('all');
    const [editing, setEditing] = useState(null);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [color, setColor] = useState('#3B82F6');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const searchInputRef = useRef(null);

    const {
        users,
        filteredUsers,
        totalPages,
        isLoading,
        adminPasswordsMap,
        userStats,
        adminCount,
    } = useUserManagementData({
        currentUser,
        isDemo,
        targetStoreId,
        isSystemOwner,
        canManageUsers,
        currentPage,
        itemsPerPage,
        searchTerm,
        roleFilter,
    });

    const toggleRowPassword = (userId) => {
        if (isDemo) return;
        const key = String(userId);
        setRevealedRowIds((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleCopyPassword = (text, key) => {
        if (!text || isDemo) return;
        navigator.clipboard?.writeText(text);
        setCopiedKey(key);
        setTimeout(() => {
            setCopiedKey((prev) => (prev === key ? null : prev));
        }, 1800);
    };

    const resetForm = useCallback(() => {
        setEditing(null);
        setName('');
        setEmail('');
        setCategoryId(categories.length > 0 ? categories[0].id : '');
        setColor('#3B82F6');
        setPassword('');
        setConfirmPassword('');
        setShowCurrentModalPassword(false);
        setShowFormPassword(false);
    }, [categories]);

    const openModal = () => {
        if (!canManageUsers) return;
        resetForm();
        setIsModalOpen(true);
    };

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    }, [resetForm]);

    const openAddRoleModal = () => {
        if (isDemo || !isSystemOwner) return;
        setNewRoleName('');
        setNewRoleIsAdmin(false);
        setIsAddRoleModalOpen(true);
    };

    const closeAddRoleModal = useCallback(() => {
        setIsAddRoleModalOpen(false);
    }, []);

    const handleAddRole = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        if (isDemo || !isSystemOwner) {
            addToast?.({
                title: isDemo ? 'Demo Mode — Read-Only' : 'System Owner Only',
                description: isDemo
                    ? 'Creating roles is disabled in the Demo Sandbox.'
                    : 'Only the System Owner can create global user roles.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }

        if (!newRoleName || newRoleName.trim() === '') {
            addToast({
                title: 'Error',
                description: 'Role name is required.',
                variant: 'destructive',
            });
            return;
        }

        try {
            const newRole = await createCategory.mutateAsync({
                name: newRoleName.trim(),
                isAdmin: newRoleIsAdmin,
            });
            if (newRole) setCategoryId(newRole.id);
            closeAddRoleModal();
            addToast({
                title: 'Role Created',
                description: `Added role "${newRoleName.trim()}".`,
                variant: 'success',
            });
        } catch (err) {
            console.error(err);
            addToast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    useEffect(() => {
        if (!editing && categories.length > 0 && !categoryId) {
            setCategoryId(categories[0].id);
        }
    }, [categories, editing, categoryId]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, roleFilter]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isModalOpen) {
                closeModal();
                return;
            }
            if (e.key === 'Escape' && isAddRoleModalOpen) {
                closeAddRoleModal();
                return;
            }
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
                return;
            }
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isModalOpen, isAddRoleModalOpen, closeModal, closeAddRoleModal]);

    const startEdit = (u) => {
        if (!canManageUsers || (!isSystemOwner && !isSameStoreAdmin(currentUser, u))) {
            addToast({
                title: 'Access Denied',
                description: 'You can only edit users in your own store.',
                variant: 'destructive',
            });
            return;
        }
        setEditing(u);
        setName(u?.name || '');
        setEmail(u?.email || '');
        setCategoryId(u?.categoryId || (categories.length > 0 ? categories[0].id : ''));
        setColor(u?.color || '#3B82F6');
        setPassword('');
        setConfirmPassword('');
        setShowCurrentModalPassword(false);
        setShowFormPassword(false);
        setIsModalOpen(true);
    };

    const save = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        if (!canManageUsers || !targetStoreId) {
            addToast({
                title: isDemo ? 'Demo Mode — Read-Only' : 'Access Denied',
                description: isDemo
                    ? 'User management changes are disabled in the Demo Sandbox.'
                    : 'Only store administrators can manage users.',
                variant: isDemo ? 'warning' : 'destructive',
            });
            return;
        }

        if (!name.trim() || !email.trim()) {
            addToast({
                title: 'Missing Fields',
                description: 'Full Name and Email Address are required.',
                variant: 'destructive',
            });
            return;
        }

        if (!editing && !password) {
            addToast({
                title: 'Password Required',
                description: 'Please enter an initial password.',
                variant: 'destructive',
            });
            return;
        }

        if (password && password !== confirmPassword) {
            addToast({
                title: 'Password Mismatch',
                description: 'Passwords do not match.',
                variant: 'destructive',
            });
            return;
        }

        const cleanEmail = email.trim().toLowerCase();
        const assignedStoreId = editing
            ? Number(editing.store_id ?? targetStoreId)
            : targetStoreId;

        const payload = {
            name: name.trim(),
            email: cleanEmail,
            categoryId: Number(categoryId),
            store_id: assignedStoreId,
            color,
        };
        if (password) payload.password = password;

        try {
            if (editing) {
                await updateUser.mutateAsync({ ...payload, id: editing.id });
                if (password) {
                    await supabase
                        .from('users')
                        .update({ password_plain: password })
                        .eq('id', editing.id)
                        .eq('store_id', assignedStoreId);
                }
                addToast({
                    title: 'User Updated',
                    description: `${name} was successfully updated.`,
                    variant: 'success',
                });
            } else {
                const created = await createUser.mutateAsync(payload);
                const newUserId = created?.user_id || created?.id;
                if (password) {
                    const safeLikeEmail = cleanEmail.replace(/[%_\\]/g, '\\$&');
                    if (newUserId) {
                        await supabase
                            .from('users')
                            .update({ password_plain: password, store_id: assignedStoreId })
                            .eq('id', newUserId)
                            .eq('store_id', assignedStoreId);
                    } else {
                        await supabase
                            .from('users')
                            .update({ password_plain: password })
                            .eq('store_id', assignedStoreId)
                            .ilike('email', safeLikeEmail);
                    }
                }
                addToast({
                    title: 'User Created',
                    description: `${name} has been added to the system.`,
                    variant: 'success',
                });
            }
            queryClient.invalidateQueries({ queryKey: ['admin-user-passwords'] });
            queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
            closeModal();
        } catch (err) {
            console.error(err);
            addToast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
        }
    };

    const remove = async (u) => {
        if (!canManageUsers || (!isSystemOwner && !isSameStoreAdmin(currentUser, u))) {
            addToast({
                title: 'Access Denied',
                description: 'You can only delete users in your own store.',
                variant: 'destructive',
            });
            return;
        }
        const isSelf = String(u.id) === String(currentUser?.id);
        if (isSelf) {
            addToast({
                title: 'Action Blocked',
                description: 'You cannot delete your own account while logged in.',
                variant: 'destructive',
            });
            return;
        }

        const isUserAdmin =
            u.isAdmin ||
            u.isadmin ||
            u.is_admin ||
            u.categoryName?.toLowerCase() === 'admin';
        if (isUserAdmin && adminCount <= 1) {
            addToast({
                title: 'Action Blocked',
                description: 'Cannot delete the last remaining admin account.',
                variant: 'destructive',
            });
            return;
        }

        if (!confirm(`Delete ${u.name}? This action cannot be undone.`)) return;

        try {
            await deleteUser.mutateAsync(u.id);
            queryClient.invalidateQueries({ queryKey: ['admin-user-passwords'] });
            queryClient.invalidateQueries({ queryKey: ['user-management-stats'] });
            addToast({
                title: 'Deleted',
                description: `${u.name} was removed.`,
                variant: 'success',
            });
        } catch (err) {
            console.error(err);
            addToast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
        }
    };

    const isMutating =
        createUser.isPending || updateUser.isPending || deleteUser.isPending;
    const editingPasswordInfo =
        editing && canManageUsers
            ? resolveReadablePassword(editing, adminPasswordsMap, isDemo)
            : null;

    return (
        <div className="user-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 space-y-2.5 sm:space-y-6 pb-24 md:pb-8 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <style>{`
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
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">User Management</h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Add, edit, or manage staff and administrator credentials.</p>
                </div>

                {canManageUsers && (
                    <div id="tour-user-add-btn" className="flex items-center gap-2 w-full sm:w-auto">
                        <Button
                            type="button"
                            onClick={openModal}
                            variant="primary"
                            className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        >
                            <UserPlus className="w-4 h-4 stroke-[2.5]" />
                            <span>Add User</span>
                        </Button>
                    </div>
                )}
            </div>

            <UserKpiCards
                userStats={userStats}
                usersCount={users.length}
                adminCount={adminCount}
            />

            {canManageUsers && (
                <div id="tour-user-receiver-card">
                    <ForgotReceiverSettingsCard canManageUsers={canManageUsers} />
                </div>
            )}

            <UserDirectorySection
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                roleFilter={roleFilter}
                setRoleFilter={setRoleFilter}
                users={users}
                filteredUsers={filteredUsers}
                adminCount={adminCount}
                isLoading={isLoading}
                canManageUsers={canManageUsers}
                isDemo={isDemo}
                currentUser={currentUser}
                adminPasswordsMap={adminPasswordsMap}
                revealedRowIds={revealedRowIds}
                toggleRowPassword={toggleRowPassword}
                copiedKey={copiedKey}
                handleCopyPassword={handleCopyPassword}
                startEdit={startEdit}
                remove={remove}
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
            />

            <UserFormDialog
                open={isModalOpen && canManageUsers}
                onOpenChange={setIsModalOpen}
                onClose={closeModal}
                editing={editing}
                name={name}
                setName={setName}
                email={email}
                setEmail={setEmail}
                categoryId={categoryId}
                setCategoryId={setCategoryId}
                categories={categories}
                isSystemOwner={isSystemOwner}
                openAddRoleModal={openAddRoleModal}
                isCreatingCategory={createCategory.isPending}
                color={color}
                setColor={setColor}
                editingPasswordInfo={editingPasswordInfo}
                showCurrentModalPassword={showCurrentModalPassword}
                setShowCurrentModalPassword={setShowCurrentModalPassword}
                showFormPassword={showFormPassword}
                setShowFormPassword={setShowFormPassword}
                copiedKey={copiedKey}
                handleCopyPassword={handleCopyPassword}
                password={password}
                setPassword={setPassword}
                confirmPassword={confirmPassword}
                setConfirmPassword={setConfirmPassword}
                onSave={save}
                isMutating={isMutating}
            />

            <AddRoleDialog
                open={isAddRoleModalOpen && isSystemOwner}
                onOpenChange={setIsAddRoleModalOpen}
                onClose={closeAddRoleModal}
                newRoleName={newRoleName}
                setNewRoleName={setNewRoleName}
                newRoleIsAdmin={newRoleIsAdmin}
                setNewRoleIsAdmin={setNewRoleIsAdmin}
                onAddRole={handleAddRole}
                isPending={createCategory.isPending}
            />

            <UserManagementTour
                isUsersLoading={isLoading}
                isModalOpen={isModalOpen && canManageUsers}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}