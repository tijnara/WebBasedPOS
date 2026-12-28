// src/components/admin/UserListView.jsx
import React from 'react';
import {
    Card,
    CardContent,
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import Pagination from '../Pagination';
import { Pencil, Trash2, Eye, EyeOff, Copy, Check } from 'lucide-react';
import {
    RoleBadge,
    resolveReadablePassword,
    checkIsUserAdmin,
    getUserAccessProfile
} from './userManagementHelpers';

const formatAddedDate = (dateAdded) =>
    dateAdded instanceof Date && !isNaN(dateAdded)
        ? dateAdded.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        : '—';

export default function UserListView({
                                         users,
                                         isLoading,
                                         currentUser,
                                         canManageUsers,
                                         isDemo,
                                         adminCount,
                                         adminPasswordsMap,
                                         revealedRowIds,
                                         copiedKey,
                                         onToggleRowPassword,
                                         onCopyPassword,
                                         onSelectUser,
                                         onEditUser,
                                         onDeleteUser,
                                         currentPage,
                                         totalPages,
                                         onPageChange
                                     }) {
    return (
        <>
            <div id="tour-user-desktop-table">
                <Card className="hidden md:block border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 rounded-2xl overflow-hidden transition-colors">
                    <CardContent className="p-0 overflow-x-hidden">
                        <div className="w-full overflow-hidden">
                            <Table className="w-full table-auto text-xs sm:text-sm">
                                <TableHeader>
                                    <TableRow className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200/80 dark:border-slate-800">
                                        <TableHead className="py-3 px-4 text-left">Staff Name</TableHead>
                                        <TableHead className="py-3 px-4 text-left">Email Address</TableHead>
                                        <TableHead className="py-3 px-4 text-left">Role &amp; Scope</TableHead>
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
                                            <TableCell colSpan={canManageUsers ? 6 : 5} className="py-8">
                                                <InlineWaterLoader text="Loading users..." variant="neon-ring" />
                                            </TableCell>
                                        </TableRow>
                                    ) : users.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={canManageUsers ? 6 : 5}
                                                className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs"
                                            >
                                                No users found matching your filter.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        users.map((u) => {
                                            const isSelf = String(u.id) === String(currentUser?.id);
                                            const isUserAdmin = checkIsUserAdmin(u);
                                            const isProtectedLastAdmin = isUserAdmin && adminCount <= 1;
                                            const isRevealed = Boolean(revealedRowIds[String(u.id)]);
                                            const { readable, isHashedOnly } = resolveReadablePassword(u, adminPasswordsMap);
                                            const accessSummary = getUserAccessProfile(u, {
                                                isDemo,
                                                isSelf,
                                                isProtectedLastAdmin
                                            });

                                            return (
                                                <TableRow
                                                    key={u.id}
                                                    onClick={() => onSelectUser?.(u)}
                                                    title="Click to inspect full system permissions and restrictions"
                                                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                                                >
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
                                                        <div className="flex flex-col items-start gap-0.5">
                                                            <RoleBadge categoryName={u.categoryName} isAdmin={isUserAdmin} />
                                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                                                {accessSummary.summaryLabel}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {canManageUsers && (
                                                        <TableCell className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                                                            <div className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1">
                                                                <span className="font-mono text-xs text-slate-700 dark:text-slate-200 select-all">
                                                                    {isDemo
                                                                        ? 'Demo Hidden'
                                                                        : !isRevealed
                                                                            ? '••••••••'
                                                                            : isHashedOnly
                                                                                ? 'Encrypted (Reset to view)'
                                                                                : readable || 'Not set'}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onToggleRowPassword(u.id)}
                                                                    disabled={isDemo}
                                                                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-40 p-0.5 cursor-pointer"
                                                                    title={isRevealed ? 'Hide password' : 'Show password'}
                                                                >
                                                                    {isRevealed ? (
                                                                        <EyeOff className="w-3.5 h-3.5" />
                                                                    ) : (
                                                                        <Eye className="w-3.5 h-3.5" />
                                                                    )}
                                                                </button>
                                                                {!isDemo && isRevealed && !isHashedOnly && readable && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onCopyPassword(readable, `row-${u.id}`)}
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
                                                        {formatAddedDate(u.dateAdded)}
                                                    </TableCell>

                                                    <TableCell className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                        <div className="flex items-center justify-end gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => onEditUser(u)}
                                                                disabled={isDemo || !canManageUsers}
                                                                className="w-7 h-7 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                                                title="Edit user credentials"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => onDeleteUser(u)}
                                                                disabled={isDemo || !canManageUsers || isSelf || isProtectedLastAdmin}
                                                                className={`w-7 h-7 flex items-center justify-center border rounded-lg transition-colors cursor-pointer ${
                                                                    isDemo || isSelf || isProtectedLastAdmin
                                                                        ? 'text-slate-300 dark:text-slate-600 border-slate-100 dark:border-slate-800 cursor-not-allowed bg-slate-50 dark:bg-slate-800/40'
                                                                        : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border-slate-200 dark:border-slate-700'
                                                                }`}
                                                                title={
                                                                    isDemo
                                                                        ? 'Disabled in demo mode'
                                                                        : isSelf
                                                                            ? 'Cannot delete your own active account'
                                                                            : isProtectedLastAdmin
                                                                                ? 'Cannot delete the sole remaining administrator'
                                                                                : 'Delete user account'
                                                                }
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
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
                                onPageChange={onPageChange}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div id="tour-user-mobile-list" className="space-y-2 md:hidden">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <InlineWaterLoader text="Loading users..." variant="neon-ring" />
                    </div>
                ) : users.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        No users found matching your filter.
                    </div>
                ) : (
                    users.map((u) => {
                        const isSelf = String(u.id) === String(currentUser?.id);
                        const isUserAdmin = checkIsUserAdmin(u);
                        const isProtectedLastAdmin = isUserAdmin && adminCount <= 1;
                        const isRevealed = Boolean(revealedRowIds[String(u.id)]);
                        const { readable, isHashedOnly } = resolveReadablePassword(u, adminPasswordsMap);
                        const accessSummary = getUserAccessProfile(u, {
                            isDemo,
                            isSelf,
                            isProtectedLastAdmin
                        });

                        return (
                            <div
                                key={u.id}
                                onClick={() => onSelectUser?.(u)}
                                className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2 transition-colors cursor-pointer"
                            >
                                <div className="flex items-start justify-between gap-2">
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
                                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                                        <RoleBadge categoryName={u.categoryName} isAdmin={isUserAdmin} />
                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                            {accessSummary.summaryLabel}
                                        </span>
                                    </div>
                                </div>

                                {canManageUsers && (
                                    <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs"
                                    >
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                            Password
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-mono text-slate-700 dark:text-slate-200">
                                                {isDemo
                                                    ? 'Demo Hidden'
                                                    : !isRevealed
                                                        ? '••••••••'
                                                        : isHashedOnly
                                                            ? 'Encrypted (Edit to set)'
                                                            : readable || 'Not set'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onToggleRowPassword(u.id)}
                                                disabled={isDemo}
                                                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-40 p-0.5 cursor-pointer"
                                            >
                                                {isRevealed ? (
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Eye className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500"
                                >
                                    <span>Added: {formatAddedDate(u.dateAdded)}</span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onEditUser(u)}
                                            disabled={isDemo || !canManageUsers}
                                            className="p-1.5 text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                                            title="Edit user"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteUser(u)}
                                            disabled={isDemo || !canManageUsers || isSelf || isProtectedLastAdmin}
                                            className={`p-1.5 border rounded-lg transition-colors cursor-pointer ${
                                                isDemo || isSelf || isProtectedLastAdmin
                                                    ? 'text-slate-300 dark:text-slate-600 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 cursor-not-allowed'
                                                    : 'text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 border-slate-200 dark:border-slate-700'
                                            }`}
                                            title={
                                                isDemo
                                                    ? 'Disabled in demo mode'
                                                    : isSelf
                                                        ? 'Cannot delete yourself'
                                                        : isProtectedLastAdmin
                                                            ? 'Sole admin'
                                                            : 'Delete'
                                            }
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                {users.length > 0 && (
                    <div className="pt-1.5">
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages || 1}
                            onPageChange={onPageChange}
                        />
                    </div>
                )}
            </div>
        </>
    );
}