// src/components/pages/UserManagementPage.jsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';
import {
    Button, Card, CardContent, Table, TableHeader, TableBody, TableRow,
    TableHead, TableCell, Input, Label, Dialog, DialogContent,
    DialogHeader, DialogTitle, DialogFooter, DialogCloseButton,
    Select
} from '../ui';
import Checkbox from '../ui/Checkbox';
import Pagination from '../Pagination';
import ForgotReceiverSettingsCard from '../admin/ForgotReceiverSettingsCard';
import UserManagementTour from '../admin/UserManagementTour';

import {
    useUsers,
    useUserCategories,
    useCreateUser,
    useUpdateUser,
    useDeleteUser,
    useCreateUserCategory
} from '../../hooks/useUserMutations';

import {
    UserPlus, Pencil, Trash2, Mail,
    Lock, Briefcase, Search, User as UserIcon,
    Users, ShieldCheck, UserCheck, AlertCircle, ArrowUpRight, X,
    Eye, EyeOff, Copy, Check
} from 'lucide-react';

const DEMO_STORE_ID = 900001;

const RoleBadge = ({ categoryName, isAdmin }) => {
    return (
        <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                isAdmin
                    ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60'
                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
            }`}
        >
            {categoryName || (isAdmin ? 'Admin' : 'Staff')}
        </span>
    );
};

function resolveReadablePassword(u, passwordMap, isDemo = false) {
    if (isDemo) return { readable: '', isHashedOnly: false };
    const mapped = passwordMap?.[String(u?.id)];
    if (mapped?.password_plain) return { readable: mapped.password_plain, isHashedOnly: false };
    if (u?.password_plain) return { readable: u.password_plain, isHashedOnly: false };

    const raw = mapped?.password || u?.password || '';
    if (typeof raw === 'string' && raw.startsWith('$2')) {
        return { readable: '', isHashedOnly: true };
    }
    return { readable: raw, isHashedOnly: false };
}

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

    const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
    const [newRoleName, setNewRoleName] = useState('');
    const [newRoleIsAdmin, setNewRoleIsAdmin] = useState(false);

    const [revealedRowIds, setRevealedRowIds] = useState({});
    const [copiedKey, setCopiedKey] = useState(null);
    const [showCurrentModalPassword, setShowCurrentModalPassword] = useState(false);
    const [showFormPassword, setShowFormPassword] = useState(false);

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

    const preventEnterReload = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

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
            if (newRole) {
                setCategoryId(newRole.id);
            }
            closeAddRoleModal();
            addToast({
                title: 'Role Created',
                description: `Added role "${newRoleName.trim()}".`,
                variant: 'success',
            });
        } catch (err) {
            console.error(err);
            addToast({
                title: 'Error',
                description: err.message,
                variant: 'destructive',
            });
        }
    };

    const openAddRoleModal = () => {
        if (isDemo || !isSystemOwner) return;
        setNewRoleName('');
        setNewRoleIsAdmin(false);
        setIsAddRoleModalOpen(true);
    };

    const closeAddRoleModal = () => {
        setIsAddRoleModalOpen(false);
    };

    const { data: categories = [] } = useUserCategories();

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
    const searchInputRef = useRef(null);

    const { data: adminPasswordsMap = {} } = useQuery({
        queryKey: [
            'admin-user-passwords',
            canManageUsers,
            isDemo,
            isSystemOwner,
            targetStoreId ?? 'unresolved',
            users.map((u) => u.id).join(','),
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

            return {
                total: data.length,
                admins,
                staff,
                pending,
            };
        },
        staleTime: 1000 * 60 * 2,
    });

    const adminCount = useMemo(() => {
        return users.filter(
            (u) =>
                u.isAdmin ||
                u.isadmin ||
                u.is_admin ||
                u.categoryName?.toLowerCase() === 'admin'
        ).length;
    }, [users]);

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
    }, [isModalOpen, isAddRoleModalOpen]);

    const openModal = () => {
        if (!canManageUsers) return;
        resetForm();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setTimeout(resetForm, 200);
    };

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

    const resetForm = () => {
        setEditing(null);
        setName('');
        setEmail('');
        setCategoryId(categories.length > 0 ? categories[0].id : '');
        setColor('#3B82F6');
        setPassword('');
        setConfirmPassword('');
        setShowCurrentModalPassword(false);
        setShowFormPassword(false);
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
            addToast({
                title: 'Save Failed',
                description: err.message,
                variant: 'destructive',
            });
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
            addToast({
                title: 'Delete Failed',
                description: err.message,
                variant: 'destructive',
            });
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

            <div id="tour-user-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Total Accounts</span>
                        <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">{userStats.total || users.length}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Administrators</span>
                        <span className="text-lg sm:text-xl font-black text-purple-700 dark:text-purple-400 block mt-0.5 truncate">{userStats.admins || adminCount}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                    <div className="min-w-0">
                        <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">Staff &amp; Cashiers</span>
                        <span className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 block mt-0.5 truncate">{userStats.staff}</span>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>

                <Link href="/admin/user-approvals" className="block group min-w-0">
                    <div
                        className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex items-center justify-between gap-2 min-w-0 ${
                            userStats.pending > 0
                                ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 shadow-2xs hover:border-amber-300 dark:hover:border-amber-800'
                                : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                    >
                        <div className="min-w-0">
                            <div className="flex items-center gap-1">
                                <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                                    <span className="sm:hidden">Pending</span>
                                    <span className="hidden sm:inline">Pending Approvals</span>
                                </span>
                                <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                            </div>
                            <span className={`text-lg sm:text-xl font-black block mt-0.5 truncate ${userStats.pending > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'}`}>
                                {userStats.pending}
                            </span>
                        </div>
                        <div
                            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                userStats.pending > 0
                                    ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                            }`}
                        >
                            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                    </div>
                </Link>
            </div>

            {canManageUsers && (
                <div id="tour-user-receiver-card">
                    <ForgotReceiverSettingsCard canManageUsers={canManageUsers} />
                </div>
            )}

            <div
                id="tour-user-filters"
                className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 transition-colors"
            >
                <div className="relative w-full sm:max-w-md">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                        <Search className="w-4 h-4" />
                    </div>
                    <Input
                        ref={searchInputRef}
                        placeholder="Search users by name, email... (/)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={preventEnterReload}
                        style={{
                            paddingLeft: '2.25rem',
                            paddingRight: searchTerm ? '2.25rem' : '0.75rem',
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs sm:text-sm h-9 sm:h-10 rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] focus:ring-[#8DB600]"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer z-10"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1 hidden sm:inline">Role:</span>
                    <button
                        type="button"
                        onClick={() => setRoleFilter('all')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                            roleFilter === 'all'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({users.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setRoleFilter('admin')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                            roleFilter === 'admin'
                                ? 'bg-purple-700 dark:bg-purple-600 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Admins</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                            roleFilter === 'admin'
                                ? 'bg-purple-500 text-white'
                                : 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                        }`}>
                            {adminCount}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setRoleFilter('staff')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                            roleFilter === 'staff'
                                ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>Staff</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                            roleFilter === 'staff'
                                ? 'bg-blue-400 text-white'
                                : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        }`}>
                            {Math.max(0, users.length - adminCount)}
                        </span>
                    </button>
                </div>
            </div>

            <div id="tour-user-desktop-table">
                <Card className="hidden md:block border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-2xl overflow-hidden transition-colors">
                    <CardContent className="p-0 overflow-x-hidden">
                        <div className="w-full overflow-hidden">
                            <Table className="w-full table-auto text-xs sm:text-sm">
                                <TableHeader>
                                    <TableRow className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
                                        <TableHead className="py-3 px-4 text-left">Staff Name</TableHead>
                                        <TableHead className="py-3 px-4 text-left">Email Address</TableHead>
                                        <TableHead className="py-3 px-4 text-left">Role</TableHead>
                                        {canManageUsers && (
                                            <TableHead className="py-3 px-4 text-left">Password</TableHead>
                                        )}
                                        <TableHead className="py-3 px-4 text-left">Date Added</TableHead>
                                        <TableHead className="py-3 px-4 text-right w-24">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                                    {isLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={canManageUsers ? 6 : 5} className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs">
                                                Loading users...
                                            </TableCell>
                                        </TableRow>
                                    ) : filteredUsers.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={canManageUsers ? 6 : 5} className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs">
                                                No users found matching your filter.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredUsers.map((u) => {
                                            const isSelf = String(u.id) === String(currentUser?.id);
                                            const isUserAdmin =
                                                u.isAdmin ||
                                                u.isadmin ||
                                                u.is_admin ||
                                                u.categoryName?.toLowerCase() === 'admin';
                                            const isProtectedLastAdmin = isUserAdmin && adminCount <= 1;
                                            const isRevealed = Boolean(revealedRowIds[String(u.id)]);
                                            const { readable, isHashedOnly } = resolveReadablePassword(
                                                u,
                                                adminPasswordsMap,
                                                isDemo
                                            );

                                            return (
                                                <TableRow key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                                                    <TableCell className="py-3 px-4">
                                                        <div className="flex items-center gap-2.5">
                                                            <div
                                                                className="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-2xs"
                                                                style={{ backgroundColor: u.color || '#3B82F6' }}
                                                            >
                                                                {u.name?.charAt(0)?.toUpperCase() || 'U'}
                                                            </div>
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                    {u.name}
                                                                    {isSelf && (
                                                                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded ml-1.5">
                                                                            You
                                                                        </span>
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="py-3 px-4 text-slate-600 dark:text-slate-300 font-medium">
                                                        {u.email || '—'}
                                                    </TableCell>

                                                    <TableCell className="py-3 px-4">
                                                        <RoleBadge categoryName={u.categoryName} isAdmin={isUserAdmin} />
                                                    </TableCell>

                                                    {canManageUsers && (
                                                        <TableCell className="py-3 px-4">
                                                            <div className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1">
                                                                <span className="font-mono text-xs text-slate-700 dark:text-slate-200 select-all">
                                                                    {!isRevealed
                                                                        ? '••••••••'
                                                                        : isHashedOnly
                                                                            ? 'Encrypted (Reset to view)'
                                                                            : readable || 'Not set'}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleRowPassword(u.id)}
                                                                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                                                                    title={isRevealed ? 'Hide password' : 'Show password'}
                                                                >
                                                                    {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                                </button>
                                                                {isRevealed && !isHashedOnly && readable && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleCopyPassword(readable, `row-${u.id}`)}
                                                                        className="text-slate-400 hover:text-[#8DB600] p-0.5 cursor-pointer"
                                                                        title="Copy password"
                                                                    >
                                                                        {copiedKey === `row-${u.id}` ? (
                                                                            <Check className="w-3.5 h-3.5 text-[#8DB600]" />
                                                                        ) : (
                                                                            <Copy className="w-3.5 h-3.5" />
                                                                        )}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                    )}

                                                    <TableCell className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                        {u.dateAdded instanceof Date && !Number.isNaN(u.dateAdded.getTime())
                                                            ? u.dateAdded.toLocaleDateString('en-US', {
                                                                timeZone: 'Asia/Manila',
                                                                year: 'numeric',
                                                                month: 'short',
                                                                day: 'numeric',
                                                            })
                                                            : '—'}
                                                    </TableCell>

                                                    <TableCell className="py-3 px-4 text-right">
                                                        {canManageUsers ? (
                                                            <div className="flex items-center justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => startEdit(u)}
                                                                    className="w-7 h-7 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                                                    title="Edit user credentials"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => remove(u)}
                                                                    disabled={isSelf || isProtectedLastAdmin}
                                                                    className={`w-7 h-7 flex items-center justify-center border rounded-lg transition-colors cursor-pointer ${
                                                                        isSelf || isProtectedLastAdmin
                                                                            ? 'text-slate-300 dark:text-slate-600 border-slate-100 dark:border-slate-800 cursor-not-allowed bg-slate-50 dark:bg-slate-800/40'
                                                                            : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border-slate-200 dark:border-slate-700'
                                                                    }`}
                                                                    title={
                                                                        isSelf
                                                                            ? 'Cannot delete your own active account'
                                                                            : isProtectedLastAdmin
                                                                                ? 'Cannot delete the sole remaining administrator'
                                                                                : 'Delete user account'
                                                                    }
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                                                                {isDemo ? 'Demo Read-Only' : 'View only'}
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages || 1}
                                onPageChange={(page) => setCurrentPage(page)}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div id="tour-user-mobile-list" className="space-y-2 md:hidden">
                {isLoading ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        Loading users...
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No users found matching your filter.
                    </div>
                ) : (
                    filteredUsers.map((u) => {
                        const isSelf = String(u.id) === String(currentUser?.id);
                        const isUserAdmin =
                            u.isAdmin ||
                            u.isadmin ||
                            u.is_admin ||
                            u.categoryName?.toLowerCase() === 'admin';
                        const isProtectedLastAdmin = isUserAdmin && adminCount <= 1;
                        const isRevealed = Boolean(revealedRowIds[String(u.id)]);
                        const { readable, isHashedOnly } = resolveReadablePassword(
                            u,
                            adminPasswordsMap,
                            isDemo
                        );

                        return (
                            <div key={u.id} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2 transition-colors">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-2xs"
                                            style={{ backgroundColor: u.color || '#3B82F6' }}
                                        >
                                            {u.name?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                                {u.name}{' '}
                                                {isSelf && (
                                                    <span className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-normal ml-1">
                                                        You
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
                                        </div>
                                    </div>
                                    <RoleBadge categoryName={u.categoryName} isAdmin={isUserAdmin} />
                                </div>

                                {canManageUsers && (
                                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                            Password
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-mono text-slate-700 dark:text-slate-200">
                                                {!isRevealed
                                                    ? '••••••••'
                                                    : isHashedOnly
                                                        ? 'Encrypted (Edit to set)'
                                                        : readable || 'Not set'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => toggleRowPassword(u.id)}
                                                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                                            >
                                                {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500">
                                    <span>
                                        Added:{' '}
                                        {u.dateAdded instanceof Date && !Number.isNaN(u.dateAdded.getTime())
                                            ? u.dateAdded.toLocaleDateString('en-US', {
                                                timeZone: 'Asia/Manila',
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })
                                            : '—'}
                                    </span>
                                    {canManageUsers && (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(u)}
                                                className="p-1.5 text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                                                title="Edit user"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => remove(u)}
                                                disabled={isSelf || isProtectedLastAdmin}
                                                className={`p-1.5 border rounded-lg transition-colors cursor-pointer ${
                                                    isSelf || isProtectedLastAdmin
                                                        ? 'text-slate-300 dark:text-slate-600 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 cursor-not-allowed'
                                                        : 'text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 border-slate-200 dark:border-slate-700'
                                                }`}
                                                title={isSelf ? 'Cannot delete yourself' : isProtectedLastAdmin ? 'Sole admin' : 'Delete'}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
                {filteredUsers.length > 0 && (
                    <div className="pt-1.5">
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages || 1}
                            onPageChange={(page) => setCurrentPage(page)}
                        />
                    </div>
                )}
            </div>

            <Dialog open={isModalOpen && canManageUsers} onOpenChange={setIsModalOpen}>
                <DialogContent className="p-0 sm:max-w-xl w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                {editing ? 'Edit User Credentials' : 'Add New User'}
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {editing ? 'Update staff roles and authentication details.' : 'Register new cashier or administrator account.'}
                            </p>
                        </div>
                        <DialogCloseButton type="button" onClick={closeModal} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" />
                    </DialogHeader>

                    <div onKeyDown={preventEnterReload} className="flex flex-col max-h-[80vh]">
                        <div className="overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
                            <div id="tour-user-modal-profile" className="space-y-4 sm:space-y-5">
                                <div>
                                    <Label htmlFor="name" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Full Name <span className="text-rose-500">*</span>
                                    </Label>
                                    <div className="relative mt-1">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                            <UserIcon className="w-4 h-4" />
                                        </div>
                                        <Input
                                            id="name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            autoFocus
                                            placeholder="e.g. Juan Dela Cruz"
                                            style={{ paddingLeft: '2.5rem' }}
                                            className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl h-10 focus:bg-white dark:focus:bg-slate-900"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="email" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                            Email Address <span className="text-rose-500">*</span>
                                        </Label>
                                        <div className="relative mt-1">
                                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                                <Mail className="w-4 h-4" />
                                            </div>
                                            <Input
                                                id="email"
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="staff@company.com"
                                                style={{ paddingLeft: '2.5rem' }}
                                                className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl h-10 focus:bg-white dark:focus:bg-slate-900"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="category_id" className="text-xs font-bold text-slate-700 dark:text-slate-300">User Role</Label>
                                        <div className="flex items-center space-x-2 mt-1">
                                            <div className="relative flex-1">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                                    <Briefcase className="w-4 h-4" />
                                                </div>
                                                <Select
                                                    id="category_id"
                                                    value={categoryId}
                                                    onChange={(e) => setCategoryId(e.target.value)}
                                                    style={{ paddingLeft: '2.5rem' }}
                                                    className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl h-10 appearance-none cursor-pointer focus:bg-white dark:focus:bg-slate-900"
                                                    disabled={categories.length === 0}
                                                >
                                                    <option value="" disabled className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Select a role...</option>
                                                    {categories.map((c) => (
                                                        <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">{c.name}</option>
                                                    ))}
                                                </Select>
                                            </div>

                                            {!editing && isSystemOwner && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="h-10 px-3 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                                                    onClick={openAddRoleModal}
                                                    disabled={createCategory.isPending}
                                                    title="Add new role"
                                                >
                                                    + New
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="color" className="text-xs font-bold text-slate-700 dark:text-slate-300">Assigned Station Palette</Label>
                                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                                        <div className="flex items-center gap-1.5">
                                            {['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#8DB600'].map((presetColor) => (
                                                <button
                                                    key={presetColor}
                                                    type="button"
                                                    onClick={() => setColor(presetColor)}
                                                    style={{ backgroundColor: presetColor }}
                                                    className={`w-7 h-7 rounded-lg transition-transform active:scale-95 cursor-pointer ${
                                                        color.toLowerCase() === presetColor.toLowerCase()
                                                            ? 'ring-2 ring-offset-2 ring-slate-800 dark:ring-slate-100 scale-110'
                                                            : 'opacity-80 hover:opacity-100'
                                                    }`}
                                                    title={presetColor}
                                                />
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                id="color"
                                                type="color"
                                                value={color}
                                                onChange={(e) => setColor(e.target.value)}
                                                className="w-9 h-8 p-0.5 cursor-pointer border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-2xs"
                                            />
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Color badge used in receipts and activity audit trails.</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div id="tour-user-modal-security" className="space-y-4 sm:space-y-5">
                                {editing && editingPasswordInfo && (
                                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8DB600]">
                                                Current Account Password (Admin View)
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {!editingPasswordInfo.isHashedOnly && editingPasswordInfo.readable && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyPassword(editingPasswordInfo.readable, 'modal-current')}
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] cursor-pointer"
                                                    >
                                                        {copiedKey === 'modal-current' ? (
                                                            <>
                                                                <Check className="w-3 h-3 text-[#8DB600]" />
                                                                <span>Copied</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="w-3 h-3" />
                                                                <span>Copy</span>
                                                            </>
                                                        )}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCurrentModalPassword((prev) => !prev)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#8DB600]/15 hover:bg-[#8DB600]/25 text-[#6b8b00] dark:text-[#8DB600] cursor-pointer"
                                                >
                                                    {showCurrentModalPassword ? (
                                                        <>
                                                            <EyeOff className="w-3.5 h-3.5" />
                                                            <span>Hide</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>View Password</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-100 break-all">
                                            {!showCurrentModalPassword
                                                ? '••••••••••••'
                                                : editingPasswordInfo.isHashedOnly
                                                    ? 'Encrypted hash — enter a new password below once (or have the user log in once) to make it viewable.'
                                                    : editingPasswordInfo.readable || 'No password set'}
                                        </div>
                                    </div>
                                )}

                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                            {editing ? 'Change Password (Leave blank to keep existing)' : 'Security / Initial Password'}
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() => setShowFormPassword((prev) => !prev)}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6b8b00] dark:text-[#8DB600] hover:underline cursor-pointer"
                                        >
                                            {showFormPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                            <span>{showFormPassword ? 'Hide Typed Password' : 'Show Typed Password'}</span>
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="password" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Password {!editing && <span className="text-rose-500">*</span>}
                                            </Label>
                                            <div className="relative mt-1">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                                    <Lock className="w-4 h-4" />
                                                </div>
                                                <Input
                                                    id="password"
                                                    type={showFormPassword ? 'text' : 'password'}
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    placeholder="••••••••"
                                                    style={{ paddingLeft: '2.5rem' }}
                                                    className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl h-10 focus:bg-white dark:focus:bg-slate-900"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <Label htmlFor="confirmPassword" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Confirm Password {!editing && <span className="text-rose-500">*</span>}
                                            </Label>
                                            <div className="relative mt-1">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                                    <Lock className="w-4 h-4" />
                                                </div>
                                                <Input
                                                    id="confirmPassword"
                                                    type={showFormPassword ? 'text' : 'password'}
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    placeholder="••••••••"
                                                    style={{ paddingLeft: '2.5rem' }}
                                                    className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl h-10 focus:bg-white dark:focus:bg-slate-900"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter
                            id="tour-user-modal-footer"
                            className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2.5 mt-auto"
                        >
                            <Button
                                variant="outline"
                                type="button"
                                onClick={closeModal}
                                disabled={isMutating}
                                className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                onClick={save}
                                disabled={isMutating}
                                className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                            >
                                {isMutating ? 'Saving...' : editing ? 'Update User' : 'Create User'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={isAddRoleModalOpen && isSystemOwner} onOpenChange={setIsAddRoleModalOpen}>
                <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                            Add New Role Category
                        </DialogTitle>
                        <DialogCloseButton type="button" onClick={closeAddRoleModal} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" />
                    </DialogHeader>
                    <div onKeyDown={preventEnterReload}>
                        <div className="p-4 sm:p-6 space-y-4">
                            <div>
                                <Label htmlFor="newRoleName" className="text-xs font-bold text-slate-700 dark:text-slate-300">Role Name</Label>
                                <Input
                                    id="newRoleName"
                                    value={newRoleName}
                                    onChange={(e) => setNewRoleName(e.target.value)}
                                    placeholder="e.g., Manager, Cashier, Delivery Staff"
                                    autoFocus
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900"
                                />
                            </div>
                            <div className="flex items-center space-x-2 pt-1">
                                <Checkbox
                                    id="newRoleIsAdmin"
                                    checked={newRoleIsAdmin}
                                    onChange={(e) => setNewRoleIsAdmin(e.target.checked)}
                                />
                                <Label htmlFor="newRoleIsAdmin" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                                    Grant Administrator Privileges
                                </Label>
                            </div>
                        </div>
                        <DialogFooter className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2.5">
                            <Button variant="outline" type="button" onClick={closeAddRoleModal} className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                onClick={handleAddRole}
                                disabled={createCategory.isPending}
                                className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                            >
                                {createCategory.isPending ? 'Creating...' : 'Create Role'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <UserManagementTour
                isUsersLoading={isLoading}
                isModalOpen={isModalOpen && canManageUsers}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}