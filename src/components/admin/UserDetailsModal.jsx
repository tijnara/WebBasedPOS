// src/components/admin/UserDetailsModal.jsx
import React, { useState, useEffect, useMemo } from 'react';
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
    Trash2,
    CheckCircle2,
    Lock,
    AlertTriangle,
    Info
} from 'lucide-react';
import {
    RoleBadge,
    resolveReadablePassword,
    checkIsUserAdmin,
    getUserAccessProfile
} from './userManagementHelpers';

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
    const isUserAdmin = checkIsUserAdmin(activeUser);
    const isProtectedLastAdmin = Boolean(isUserAdmin && adminCount <= 1);
    const passwordInfo = activeUser ? resolveReadablePassword(activeUser, adminPasswordsMap) : null;

    const accessProfile = useMemo(() => {
        if (!activeUser) return null;
        return getUserAccessProfile(activeUser, {
            isDemo,
            isSelf,
            isProtectedLastAdmin
        });
    }, [activeUser, isDemo, isSelf, isProtectedLastAdmin]);

    const handleOpenChange = (open) => {
        if (!open) {
            setShowPassword(false);
            onClose?.();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="p-0 sm:max-w-xl w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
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
                    <div className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto modal-scrollbar">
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
                                <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                                    <RoleBadge categoryName={activeUser.categoryName} isAdmin={isUserAdmin} />
                                    {accessProfile && (
                                        <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                accessProfile.level === 'pending'
                                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                                                    : accessProfile.level === 'admin'
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                            }`}
                                        >
                                            {accessProfile.summaryLabel}
                                        </span>
                                    )}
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

                        {/* System Access & Restrictions Section */}
                        {accessProfile && (
                            <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-3.5">
                                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-700/70">
                                    <div className="min-w-0 flex-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                            <Shield className="w-3.5 h-3.5 text-[#8DB600]" />
                                            <span>System Access &amp; Restrictions</span>
                                        </span>
                                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
                                            {accessProfile.headline}
                                        </h4>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                            {accessProfile.description}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                                            <CheckCircle2 className="w-3 h-3" />
                                            <span>{accessProfile.allowedCount} Allowed</span>
                                        </span>
                                        {accessProfile.restrictedCount > 0 && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60">
                                                <Lock className="w-3 h-3" />
                                                <span>{accessProfile.restrictedCount} Restricted</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {accessProfile.level === 'pending' && (
                                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold">Workspace Lockout Active</p>
                                            <p className="mt-0.5 opacity-90">
                                                Approve this user in <strong>Staff Approvals</strong> to unlock their standard POS &amp; operations modules.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Allowed Modules */}
                                {accessProfile.allowedGroups.length > 0 && (
                                    <div className="space-y-2.5">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-lime-400 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                            <span>Can View &amp; Use in System</span>
                                        </div>

                                        <div className="space-y-2">
                                            {accessProfile.allowedGroups.map((group) => (
                                                <div
                                                    key={group.group}
                                                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 space-y-2"
                                                >
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                                                        {group.group}
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                                        {group.items.map((item) => (
                                                            <div
                                                                key={item.name}
                                                                className="px-2.5 py-1.5 rounded-lg bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/70 flex items-start gap-2"
                                                            >
                                                                <Check className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400 shrink-0 mt-0.5 stroke-[2.5]" />
                                                                <div className="min-w-0">
                                                                    <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                                                                        {item.name}
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                                                                        {item.detail}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Restricted / Hidden Modules */}
                                {accessProfile.restrictedGroups.length > 0 && (
                                    <div className="space-y-2.5">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                                            <Lock className="w-3.5 h-3.5 shrink-0" />
                                            <span>Restricted / Hidden Modules (Admin Only)</span>
                                        </div>

                                        <div className="p-2.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50 space-y-2">
                                            {accessProfile.restrictedGroups.map((group) => (
                                                <div key={group.group} className="space-y-1.5">
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700/80 dark:text-rose-300/80">
                                                        {group.group}
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {group.items.map((item) => (
                                                            <span
                                                                key={item.name}
                                                                title={item.detail}
                                                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900/90 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60"
                                                            >
                                                                <Lock className="w-3 h-3 text-rose-500 dark:text-rose-400 shrink-0" />
                                                                <span>{item.name}</span>
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Operational Rules & Guardrails */}
                                {accessProfile.guardrails.length > 0 && (
                                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                            <Info className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                                            <span>Account Rules &amp; Guardrails</span>
                                        </div>
                                        <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                            {accessProfile.guardrails.map((note, idx) => (
                                                <li key={idx} className="flex items-start gap-2 leading-snug">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0 mt-1.5" />
                                                    <span>{note}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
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
                            className="h-9 px-3 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer inline-flex items-center gap-1"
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