// src/components/admin/UserFormModals.jsx
import React, { useMemo } from 'react';
import {
    Button,
    Input,
    Label,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton,
    Select
} from '../ui';
import Checkbox from '../ui/Checkbox';
import {
    Mail,
    Lock,
    Briefcase,
    User as UserIcon,
    Eye,
    EyeOff,
    Copy,
    Check,
    ShieldCheck,
    RotateCcw
} from 'lucide-react';
import {
    resolveReadablePassword,
    SYSTEM_MODULE_GROUPS,
    ALL_MODULE_KEYS,
    MODULE_PRESETS,
    getDefaultModulesForRole
} from './userManagementHelpers';

const PALETTE_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#8DB600'];

export default function UserFormModals({
                                           isModalOpen,
                                           setIsModalOpen,
                                           onCloseUserModal,
                                           editing,
                                           name,
                                           setName,
                                           email,
                                           setEmail,
                                           categoryId,
                                           setCategoryId,
                                           onRoleChange,
                                           categories,
                                           color,
                                           setColor,
                                           allowedModules = [],
                                           setAllowedModules,
                                           isSelectedRoleAdmin = false,
                                           password,
                                           setPassword,
                                           confirmPassword,
                                           setConfirmPassword,
                                           canManageUsers,
                                           adminPasswordsMap,
                                           showCurrentModalPassword,
                                           setShowCurrentModalPassword,
                                           showFormPassword,
                                           setShowFormPassword,
                                           copiedKey,
                                           onCopyPassword,
                                           onOpenAddRoleModal,
                                           isCreatingCategory,
                                           onSaveUser,
                                           isMutating,
                                           isDemo,
                                           isAddRoleModalOpen,
                                           setIsAddRoleModalOpen,
                                           onCloseAddRoleModal,
                                           newRoleName,
                                           setNewRoleName,
                                           newRoleIsAdmin,
                                           setNewRoleIsAdmin,
                                           onAddRole,
                                           preventEnterReload
                                       }) {
    const editingPasswordInfo = editing ? resolveReadablePassword(editing, adminPasswordsMap) : null;
    const isEditingPrimarySuperAdmin = Boolean(editing && Number(editing.id) === 1);

    const selectedSet = useMemo(() => new Set(allowedModules || []), [allowedModules]);

    const toggleModuleKey = (moduleKey) => {
        if (isDemo || !setAllowedModules) return;
        if (isEditingPrimarySuperAdmin && moduleKey === 'user-management') return;

        setAllowedModules((prev = []) => {
            const set = new Set(prev);
            if (set.has(moduleKey)) {
                set.delete(moduleKey);
            } else {
                set.add(moduleKey);
            }
            return ALL_MODULE_KEYS.filter((k) => set.has(k));
        });
    };

    const toggleModuleGroup = (groupItems) => {
        if (isDemo || !setAllowedModules) return;
        const groupKeys = groupItems.map((i) => i.key);
        const allGroupChecked = groupKeys.every((k) => selectedSet.has(k));

        setAllowedModules((prev = []) => {
            const set = new Set(prev);
            if (allGroupChecked) {
                groupKeys.forEach((k) => {
                    if (!(isEditingPrimarySuperAdmin && k === 'user-management')) {
                        set.delete(k);
                    }
                });
            } else {
                groupKeys.forEach((k) => set.add(k));
            }
            return ALL_MODULE_KEYS.filter((k) => set.has(k));
        });
    };

    const applyPreset = (keys) => {
        if (isDemo || !setAllowedModules) return;
        const set = new Set(keys);
        if (isEditingPrimarySuperAdmin) {
            set.add('user-management');
        }
        setAllowedModules(ALL_MODULE_KEYS.filter((k) => set.has(k)));
    };

    const handleCategorySelect = (val) => {
        if (onRoleChange) {
            onRoleChange(val);
        } else {
            setCategoryId(val);
        }
    };

    return (
        <>
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="p-0 sm:max-w-2xl w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                {editing ? 'Edit User Credentials & Access' : 'Add New User'}
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {editing
                                    ? 'Update staff roles, allowed operations, and authentication details.'
                                    : 'Register new account and choose which system processes they can use.'}
                            </p>
                        </div>
                        <DialogCloseButton
                            type="button"
                            onClick={onCloseUserModal}
                            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        />
                    </DialogHeader>

                    <div onKeyDown={preventEnterReload} className="flex flex-col max-h-[82vh]">
                        <div className="overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 modal-scrollbar">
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
                                            disabled={isDemo}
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
                                                placeholder="staff@seaside.com"
                                                style={{ paddingLeft: '2.5rem' }}
                                                className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl h-10 focus:bg-white dark:focus:bg-slate-900"
                                                disabled={isDemo}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="category_id" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                            User Role
                                        </Label>
                                        <div className="flex items-center space-x-2 mt-1">
                                            <div className="relative flex-1">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 z-10">
                                                    <Briefcase className="w-4 h-4" />
                                                </div>
                                                <Select
                                                    id="category_id"
                                                    value={categoryId}
                                                    onChange={(e) => handleCategorySelect(e.target.value)}
                                                    style={{ paddingLeft: '2.5rem' }}
                                                    className="w-full text-xs py-2 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl h-10 appearance-none cursor-pointer focus:bg-white dark:focus:bg-slate-900"
                                                    disabled={isDemo || categories.length === 0}
                                                >
                                                    <option value="" disabled className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                                                        Select a role...
                                                    </option>
                                                    {categories.map((c) => (
                                                        <option
                                                            key={c.id}
                                                            value={c.id}
                                                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                        >
                                                            {c.name}
                                                        </option>
                                                    ))}
                                                </Select>
                                            </div>

                                            {!editing && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="h-10 px-3 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                                                    onClick={onOpenAddRoleModal}
                                                    disabled={isDemo || isCreatingCategory}
                                                    title="Add new role"
                                                >
                                                    + New
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="color" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Assigned Station Palette
                                    </Label>
                                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                                        <div className="flex items-center gap-1.5">
                                            {PALETTE_COLORS.map((presetColor) => (
                                                <button
                                                    key={presetColor}
                                                    type="button"
                                                    onClick={() => {
                                                        if (!isDemo) setColor(presetColor);
                                                    }}
                                                    disabled={isDemo}
                                                    style={{ backgroundColor: presetColor }}
                                                    className={`w-7 h-7 rounded-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-40 ${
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
                                                disabled={isDemo}
                                            />
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                                Color badge used in receipts and activity audit trails.
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Allowed Processes, Transactions & Operations Selector */}
                            <div
                                id="tour-user-modal-permissions"
                                className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-3.5"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                                            <ShieldCheck className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                                            <span>Allowed Processes, Transactions &amp; Operations</span>
                                        </span>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                            Choose which pages and operations this user can view and use in the system.
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#8DB600]/15 text-[#5f7d00] dark:text-lime-300 border border-[#8DB600]/30 shrink-0">
                                        {selectedSet.size} / {ALL_MODULE_KEYS.length} Enabled
                                    </span>
                                </div>

                                {/* Quick Preset Pills */}
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                                        Quick Presets:
                                    </span>
                                    <button
                                        type="button"
                                        disabled={isDemo}
                                        onClick={() => applyPreset(getDefaultModulesForRole(isSelectedRoleAdmin))}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] dark:hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                        <RotateCcw className="w-3 h-3 text-[#8DB600]" />
                                        <span>Role Default ({isSelectedRoleAdmin ? 'Admin' : 'Staff'})</span>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isDemo}
                                        onClick={() => applyPreset(MODULE_PRESETS.cashier_pos)}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] dark:hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                        Cashier &amp; POS
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isDemo}
                                        onClick={() => applyPreset(MODULE_PRESETS.delivery_rider)}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] dark:hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                        Delivery &amp; Logs
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isDemo}
                                        onClick={() => applyPreset(MODULE_PRESETS.inventory_clerk)}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] dark:hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                        Stock &amp; Maintenance
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isDemo}
                                        onClick={() => applyPreset(ALL_MODULE_KEYS)}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#8DB600] dark:hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                        All Modules
                                    </button>
                                </div>

                                {/* Grouped Checkboxes */}
                                <div className="space-y-2.5">
                                    {SYSTEM_MODULE_GROUPS.map((group) => {
                                        const groupSelectedCount = group.items.filter((i) =>
                                            selectedSet.has(i.key)
                                        ).length;
                                        const allGroupChecked = groupSelectedCount === group.items.length;

                                        return (
                                            <div
                                                key={group.group}
                                                className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 space-y-2"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                        {group.group} ({groupSelectedCount}/{group.items.length})
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={isDemo}
                                                        onClick={() => toggleModuleGroup(group.items)}
                                                        className="text-[11px] font-bold text-[#6b8b00] dark:text-lime-400 hover:underline cursor-pointer disabled:opacity-40"
                                                    >
                                                        {allGroupChecked ? 'Uncheck Group' : 'Select Group'}
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                    {group.items.map((item) => {
                                                        const isChecked = selectedSet.has(item.key);
                                                        const isLockedSuperAdminModule =
                                                            isEditingPrimarySuperAdmin &&
                                                            item.key === 'user-management';

                                                        return (
                                                            <label
                                                                key={item.key}
                                                                htmlFor={`mod-perm-${item.key}`}
                                                                className={`flex items-start gap-2.5 p-2 rounded-xl border text-left transition-all select-none ${
                                                                    isDemo || isLockedSuperAdminModule
                                                                        ? 'opacity-70 cursor-not-allowed'
                                                                        : 'cursor-pointer'
                                                                } ${
                                                                    isChecked
                                                                        ? 'bg-lime-50/70 dark:bg-lime-950/30 border-[#8DB600]/50 dark:border-lime-500/40'
                                                                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/70 hover:border-slate-300 dark:hover:border-slate-600'
                                                                }`}
                                                            >
                                                                <div className="pt-0.5 shrink-0">
                                                                    <Checkbox
                                                                        id={`mod-perm-${item.key}`}
                                                                        checked={isChecked}
                                                                        disabled={isDemo || isLockedSuperAdminModule}
                                                                        onChange={() => toggleModuleKey(item.key)}
                                                                    />
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight flex items-center gap-1.5">
                                                                        <span className="truncate">{item.name}</span>
                                                                        {!item.defaultForStaff && (
                                                                            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 shrink-0">
                                                                                Admin
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                                                                        {item.detail}
                                                                    </p>
                                                                </div>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div id="tour-user-modal-security" className="space-y-4 sm:space-y-5">
                                {canManageUsers && editing && editingPasswordInfo && (
                                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8DB600]">
                                                Current Account Password (Admin View)
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {!isDemo && !editingPasswordInfo.isHashedOnly && editingPasswordInfo.readable && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onCopyPassword(editingPasswordInfo.readable, 'modal-current')}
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
                                                    disabled={isDemo}
                                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#8DB600]/15 hover:bg-[#8DB600]/25 text-[#6b8b00] dark:text-[#8DB600] disabled:opacity-40 cursor-pointer"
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
                                            {isDemo
                                                ? 'Demo Hidden'
                                                : !showCurrentModalPassword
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
                                        {canManageUsers && (
                                            <button
                                                type="button"
                                                onClick={() => setShowFormPassword((prev) => !prev)}
                                                disabled={isDemo}
                                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6b8b00] dark:text-[#8DB600] hover:underline disabled:opacity-40 cursor-pointer"
                                            >
                                                {showFormPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                <span>{showFormPassword ? 'Hide Typed Password' : 'Show Typed Password'}</span>
                                            </button>
                                        )}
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
                                                    disabled={isDemo}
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
                                                    disabled={isDemo}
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
                                onClick={onCloseUserModal}
                                disabled={isMutating}
                                className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                onClick={onSaveUser}
                                disabled={isMutating || isDemo}
                                className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                            >
                                {isMutating ? 'Saving...' : editing ? 'Update User' : 'Create User'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={isAddRoleModalOpen} onOpenChange={setIsAddRoleModalOpen}>
                <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                            Add New Role Category
                        </DialogTitle>
                        <DialogCloseButton
                            type="button"
                            onClick={onCloseAddRoleModal}
                            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        />
                    </DialogHeader>
                    <div onKeyDown={preventEnterReload}>
                        <div className="p-4 sm:p-6 space-y-4">
                            <div>
                                <Label htmlFor="newRoleName" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Role Name
                                </Label>
                                <Input
                                    id="newRoleName"
                                    value={newRoleName}
                                    onChange={(e) => setNewRoleName(e.target.value)}
                                    placeholder="e.g., Manager, Cashier, Delivery Staff"
                                    autoFocus
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900"
                                />
                            </div>
                            <div className="flex items-center space-x-2 pt-1">
                                <Checkbox
                                    id="newRoleIsAdmin"
                                    checked={newRoleIsAdmin}
                                    onChange={(e) => {
                                        if (!isDemo) setNewRoleIsAdmin(e.target.checked);
                                    }}
                                />
                                <Label htmlFor="newRoleIsAdmin" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                                    Grant Administrator Privileges
                                </Label>
                            </div>
                        </div>
                        <DialogFooter className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2.5">
                            <Button
                                variant="outline"
                                type="button"
                                onClick={onCloseAddRoleModal}
                                className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                onClick={onAddRole}
                                disabled={isCreatingCategory || isDemo}
                                className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                            >
                                {isCreatingCategory ? 'Creating...' : 'Create Role'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}