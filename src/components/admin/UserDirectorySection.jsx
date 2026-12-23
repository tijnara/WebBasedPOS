// src/components/admin/UserDirectorySection.jsx
import React from 'react';
import {
    Card, CardContent, Table, TableHeader, TableBody, TableRow,
    TableHead, TableCell, Input
} from '../ui';
import Pagination from '../Pagination';
import { Pencil, Trash2, Search, X, Eye, EyeOff, Copy, Check } from 'lucide-react';
import { RoleBadge, resolveReadablePassword, preventEnterReload } from './userManagementUtils';

export default function UserDirectorySection({
                                                 searchInputRef,
                                                 searchTerm,
                                                 setSearchTerm,
                                                 roleFilter,
                                                 setRoleFilter,
                                                 users,
                                                 filteredUsers,
                                                 adminCount,
                                                 isLoading,
                                                 canManageUsers,
                                                 isDemo,
                                                 currentUser,
                                                 adminPasswordsMap,
                                                 revealedRowIds,
                                                 toggleRowPassword,
                                                 copiedKey,
                                                 handleCopyPassword,
                                                 startEdit,
                                                 remove,
                                                 currentPage,
                                                 totalPages,
                                                 setCurrentPage,
                                             }) {
    const formatAddedDate = (d) =>
        d instanceof Date && !Number.isNaN(d.getTime())
            ? d.toLocaleDateString('en-US', {
                timeZone: 'Asia/Manila',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            })
            : '—';

    return (
        <>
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
                                                            <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                {u.name}
                                                                {isSelf && (
                                                                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded ml-1.5">
                                                                        You
                                                                    </span>
                                                                )}
                                                            </span>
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
                                                        {formatAddedDate(u.dateAdded)}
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
                                    <span>Added: {formatAddedDate(u.dateAdded)}</span>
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
        </>
    );
}