// src/components/admin/UserDetailsModal.jsx
import React, { useState, useEffect } from 'react';
import {
    Button,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton
} from '../ui';
import {
    Mail,
    Calendar,
    Shield,
    Palette,
    KeyRound,
    Eye,
    EyeOff,
    Copy,
    Check,
    Pencil,
    Trash2
} from 'lucide-react';
import { RoleBadge, resolveReadablePassword } from './userManagementHelpers';

export default function UserDetailsModal({
                                             selectedUser,
                                             onClose,
                                             currentUser,
                                             canManageUsers,
                                             isDemo,
                                             adminCount,
                                             adminPasswordsMap,
                                             copiedKey,
                                             onCopyPassword,
                                             onEditUser,
                                             onDeleteUser
                                         }) {
    const [showPassword, setShowPassword] = useState(false);
    const [cachedUser, setCachedUser] = useState(null);

    useEffect(() => {
        if (selectedUser) {
            setCachedUser(selectedUser);
            setShowPassword(false);
        }
    }, [selectedUser]);

    const activeUser = selectedUser || cachedUser;
    const isOpen = Boolean(selectedUser);

    const isSelf = activeUser && String(activeUser.id) === String(currentUser?.id);
    const isUserAdmin =
        activeUser &&
        (activeUser.isAdmin ||
            activeUser.isadmin ||
            activeUser.is_admin ||
            activeUser.categoryName?.toLowerCase() === 'admin');
    const isProtectedLastAdmin = Boolean(isUserAdmin && adminCount <= 1);
    const passwordInfo = activeUser ? resolveReadablePassword(activeUser, adminPasswordsMap) : null;

    const handleOpenChange = (open) => {
        if (!open) {
            setShowPassword(false);
            onClose?.();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="p-0 sm:max-w-lg w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-base shrink-0 shadow-2xs"
                            style={{ backgroundColor: activeUser?.color || '#3B82F6' }}
                        >
                            {activeUser?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight truncate">
                                {activeUser?.name || 'User Details'}
                                {isSelf && (
                                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded ml-1.5 align-middle">
                                        You
                                    </span>
                                )}
                            </DialogTitle>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                                ID #{activeUser?.id ?? '—'}
                            </p>
                        </div>
                    </div>
                    <DialogCloseButton
                        type="button"
                        onClick={() => handleOpenChange(false)}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    />
                </DialogHeader>

                {activeUser && (
                    <div className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Email Address</span>
                                </span>
                                <div className="font-semibold text-slate-900 dark:text-white break-all">
                                    {activeUser.email || '—'}
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Shield className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Role &amp; Access</span>
                                </span>
                                <div className="pt-0.5">
                                    <RoleBadge categoryName={activeUser.categoryName} isAdmin={isUserAdmin} />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Date Added</span>
                                </span>
                                <div className="font-bold text-slate-800 dark:text-slate-100">
                                    {activeUser.dateAdded instanceof Date && !isNaN(activeUser.dateAdded)
                                        ? activeUser.dateAdded.toLocaleDateString('en-US', {
                                            weekday: 'short',
                                            year: 'numeric',
                                            month: 'short',
                                            day: 'numeric'
                                        })
                                        : '—'}
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Palette className="w-3.5 h-3.5 text-[#8DB600]" />
                                    <span>Station Color</span>
                                </span>
                                <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                                    <span
                                        className="w-4 h-4 rounded-md border border-slate-300 dark:border-slate-600 shrink-0"
                                        style={{ backgroundColor: activeUser.color || '#3B82F6' }}
                                    />
                                    <span>{activeUser.color || '#3B82F6'}</span>
                                </div>
                            </div>
                        </div>

                        {canManageUsers && passwordInfo && (
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                        <KeyRound className="w-3.5 h-3.5 text-[#8DB600]" />
                                        <span>Account Password</span>
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {!isDemo && !passwordInfo.isHashedOnly && passwordInfo.readable && (
                                            <button
                                                type="button"
                                                onClick={() => onCopyPassword?.(passwordInfo.readable, `detail-${activeUser.id}`)}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] cursor-pointer"
                                            >
                                                {copiedKey === `detail-${activeUser.id}` ? (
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
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            disabled={isDemo}
                                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#8DB600]/15 hover:bg-[#8DB600]/25 text-[#6b8b00] dark:text-[#8DB600] disabled:opacity-40 cursor-pointer"
                                        >
                                            {showPassword ? (
                                                <>
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                    <span>Hide</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>View</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-100 break-all">
                                    {isDemo
                                        ? 'Demo Hidden'
                                        : !showPassword
                                            ? '••••••••••••'
                                            : passwordInfo.isHashedOnly
                                                ? 'Encrypted hash — edit user to set a new password.'
                                                : passwordInfo.readable || 'Not set'}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <DialogFooter className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (!activeUser) return;
                                const target = activeUser;
                                handleOpenChange(false);
                                onDeleteUser?.(target);
                            }}
                            disabled={isDemo || !canManageUsers || isSelf || isProtectedLastAdmin || !activeUser}
                            className="h-9 px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer inline-flex items-center gap-1"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (!activeUser) return;
                                const target = activeUser;
                                handleOpenChange(false);
                                onEditUser?.(target);
                            }}
                            disabled={isDemo || !canManageUsers || !activeUser}
                            className="h-9 px-3 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                        </Button>
                    </div>

                    <Button
                        type="button"
                        onClick={() => handleOpenChange(false)}
                        className="h-9 px-4 rounded-xl text-xs font-bold bg-[#8DB600] hover:bg-[#7ca000] text-white cursor-pointer"
                    >
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}