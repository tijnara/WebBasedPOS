// src/components/owner/StoreStaffTab.jsx
import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Save, UserPlus } from 'lucide-react';
import { formatManilaDateTime, generateStrongPassword } from './ownerStoreUtils';
import { APPLE_GREEN_HEX } from './operatingHoursUtils';

export default function StoreStaffTab({
                                          store,
                                          allStores = [],
                                          staffUsers = [],
                                          brandColor = APPLE_GREEN_HEX,
                                          inputClass,
                                          onCreateStaffAccount,
                                          isCreatingStaff,
                                          onUpdateStaffAccount,
                                          isUpdatingStaff,
                                      }) {
    const [showAddStaffForm, setShowAddStaffForm] = useState(false);
    const [newStaffForm, setNewStaffForm] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        isAdmin: false,
        isApproved: true,
    });
    const [revealNewStaffPass, setRevealNewStaffPass] = useState(false);
    const [editingStaffRow, setEditingStaffRow] = useState(null);
    const [revealedStaffPassIds, setRevealedStaffPassIds] = useState(() => new Set());

    const toggleStaffPasswordReveal = (id) => {
        setRevealedStaffPassIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleCreateStaffSubmit = async (e) => {
        e.preventDefault();
        try {
            await onCreateStaffAccount({
                storeId: store.id,
                storeName: store.name,
                name: newStaffForm.name,
                email: newStaffForm.email,
                password: newStaffForm.password,
                phone: newStaffForm.phone,
                isAdmin: newStaffForm.isAdmin,
                isApproved: newStaffForm.isApproved,
                color: brandColor,
            });
            setNewStaffForm({
                name: '',
                email: '',
                password: '',
                phone: '',
                isAdmin: false,
                isApproved: true,
            });
            setRevealNewStaffPass(false);
            setShowAddStaffForm(false);
        } catch {
            // Toast handled in mutation
        }
    };

    const handleSaveStaffEdit = async (e) => {
        e.preventDefault();
        if (!editingStaffRow) return;
        try {
            await onUpdateStaffAccount({
                userId: editingStaffRow.id,
                storeId: editingStaffRow.store_id,
                name: editingStaffRow.name,
                email: editingStaffRow.email,
                password: editingStaffRow.newPassword,
                phone: editingStaffRow.phone,
                isAdmin: editingStaffRow.isAdmin,
                isApproved: editingStaffRow.isApproved,
            });
            setEditingStaffRow(null);
        } catch {
            // Toast handled in mutation
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h4 style={{ color: brandColor }} className="text-xs font-black uppercase tracking-wider">
                        Registered Store Accounts ({staffUsers.length})
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Create new staff logins for {store.name} or edit/reassign existing accounts.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setEditingStaffRow(null);
                        setShowAddStaffForm((v) => !v);
                    }}
                    style={{ backgroundColor: brandColor }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer transition-opacity hover:opacity-90"
                >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{showAddStaffForm ? 'Close Form' : 'Add Staff Account'}</span>
                </button>
            </div>

            {showAddStaffForm && (
                <form
                    onSubmit={handleCreateStaffSubmit}
                    autoComplete="off"
                    className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3.5"
                >
                    <div style={{ color: brandColor }} className="text-xs font-black uppercase tracking-wider">
                        New Account for Store #{store.id} ({store.name})
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Full Name <span className="text-rose-400">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Elena Reyes"
                                value={newStaffForm.name}
                                onChange={(e) =>
                                    setNewStaffForm((p) => ({ ...p, name: e.target.value }))
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Login Email <span className="text-rose-400">*</span>
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="staff@store.com"
                                value={newStaffForm.email}
                                onChange={(e) =>
                                    setNewStaffForm((p) => ({ ...p, email: e.target.value }))
                                }
                                className={`${inputClass} font-mono`}
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-slate-300">
                                    Password <span className="text-rose-400">*</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNewStaffForm((p) => ({
                                            ...p,
                                            password: generateStrongPassword(10),
                                        }));
                                        setRevealNewStaffPass(true);
                                    }}
                                    style={{ color: brandColor }}
                                    className="text-[10px] font-bold hover:underline cursor-pointer"
                                >
                                    Generate
                                </button>
                            </div>
                            <div className="relative flex items-center">
                                <input
                                    type={revealNewStaffPass ? 'text' : 'password'}
                                    required
                                    placeholder="Set password"
                                    value={newStaffForm.password}
                                    onChange={(e) =>
                                        setNewStaffForm((p) => ({
                                            ...p,
                                            password: e.target.value,
                                        }))
                                    }
                                    className={`${inputClass} pr-9 font-mono`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setRevealNewStaffPass((v) => !v)}
                                    className="absolute right-2 p-1 text-slate-400 hover:text-white cursor-pointer"
                                >
                                    {revealNewStaffPass ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Phone (Optional)
                            </label>
                            <input
                                type="text"
                                placeholder="0917 000 0000"
                                value={newStaffForm.phone}
                                onChange={(e) =>
                                    setNewStaffForm((p) => ({ ...p, phone: e.target.value }))
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-4 text-xs text-slate-300">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={newStaffForm.isAdmin}
                                    onChange={(e) =>
                                        setNewStaffForm((p) => ({
                                            ...p,
                                            isAdmin: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-slate-600 bg-slate-900"
                                />
                                <span>Store Admin privilege</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={newStaffForm.isApproved}
                                    onChange={(e) =>
                                        setNewStaffForm((p) => ({
                                            ...p,
                                            isApproved: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-slate-600 bg-slate-900"
                                />
                                <span>Approved immediately</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={isCreatingStaff}
                            style={{ backgroundColor: brandColor }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                        >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{isCreatingStaff ? 'Creating...' : 'Create Staff Account'}</span>
                        </button>
                    </div>
                </form>
            )}

            {editingStaffRow && (
                <form
                    onSubmit={handleSaveStaffEdit}
                    className="p-4 rounded-2xl bg-slate-950/90 border border-sky-500/35 space-y-3.5"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-sky-400">
                            Editing Account #{editingStaffRow.id}
                        </span>
                        <button
                            type="button"
                            onClick={() => setEditingStaffRow(null)}
                            className="text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Name <span className="text-rose-400">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={editingStaffRow.name}
                                onChange={(e) =>
                                    setEditingStaffRow((p) => ({ ...p, name: e.target.value }))
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Email <span className="text-rose-400">*</span>
                            </label>
                            <input
                                type="email"
                                required
                                value={editingStaffRow.email}
                                onChange={(e) =>
                                    setEditingStaffRow((p) => ({ ...p, email: e.target.value }))
                                }
                                className={`${inputClass} font-mono`}
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Assigned Store
                            </label>
                            <select
                                value={editingStaffRow.store_id}
                                onChange={(e) =>
                                    setEditingStaffRow((p) => ({
                                        ...p,
                                        store_id: Number(e.target.value),
                                    }))
                                }
                                className={inputClass}
                            >
                                {allStores.map((st) => (
                                    <option key={st.id} value={st.id}>
                                        #{st.id} — {st.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                New Password (leave blank to keep current)
                            </label>
                            <input
                                type="text"
                                placeholder="Set new password..."
                                value={editingStaffRow.newPassword}
                                onChange={(e) =>
                                    setEditingStaffRow((p) => ({
                                        ...p,
                                        newPassword: e.target.value,
                                    }))
                                }
                                className={`${inputClass} font-mono`}
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                Phone
                            </label>
                            <input
                                type="text"
                                value={editingStaffRow.phone}
                                onChange={(e) =>
                                    setEditingStaffRow((p) => ({ ...p, phone: e.target.value }))
                                }
                                className={inputClass}
                            />
                        </div>

                        <div className="flex items-end gap-4 pb-1 text-xs text-slate-300">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={editingStaffRow.isAdmin}
                                    onChange={(e) =>
                                        setEditingStaffRow((p) => ({
                                            ...p,
                                            isAdmin: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-slate-600 bg-slate-900"
                                />
                                <span>Admin</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={editingStaffRow.isApproved}
                                    onChange={(e) =>
                                        setEditingStaffRow((p) => ({
                                            ...p,
                                            isApproved: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-slate-600 bg-slate-900"
                                />
                                <span>Approved</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setEditingStaffRow(null)}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isUpdatingStaff}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-xs font-black text-slate-950 cursor-pointer"
                        >
                            <Save className="w-3.5 h-3.5" />
                            <span>{isUpdatingStaff ? 'Saving...' : 'Save Account'}</span>
                        </button>
                    </div>
                </form>
            )}

            {staffUsers.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-sm text-slate-400">
                    No user accounts are registered under this store yet. Click &ldquo;Add Staff Account&rdquo; above to create one.
                </div>
            ) : (
                <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950/70">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                            <tr>
                                <th className="px-4 py-3">User</th>
                                <th className="px-4 py-3">Email &amp; Phone</th>
                                <th className="px-4 py-3">Password</th>
                                <th className="px-4 py-3">Role &amp; Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80">
                            {staffUsers.map((u) => {
                                const isUserAdmin = Boolean(
                                    u.isadmin || u.isAdmin || u.is_admin
                                );
                                const staffPwd = u.password_plain || u.password || '';
                                const isRevealed = revealedStaffPassIds.has(u.id);
                                return (
                                    <tr
                                        key={u.id}
                                        className="hover:bg-slate-900/60 transition-colors"
                                    >
                                        <td className="px-4 py-3 font-bold text-white">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-slate-950 shrink-0"
                                                    style={{
                                                        backgroundColor:
                                                            u.color || brandColor,
                                                    }}
                                                >
                                                    {(u.name?.[0] || 'U').toUpperCase()}
                                                </span>
                                                <div>
                                                    <div>{u.name || `User #${u.id}`}</div>
                                                    <div className="text-[10px] text-slate-500 font-normal">
                                                        Added {formatManilaDateTime(u.dateadded)}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-slate-300">
                                            <div>{u.email || '—'}</div>
                                            {u.phone && (
                                                <div className="text-[11px] text-slate-500">
                                                    {u.phone}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            {staffPwd ? (
                                                <div className="inline-flex items-center gap-1">
                                                    <span className="text-slate-200">
                                                        {isRevealed ? staffPwd : '••••••••'}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStaffPasswordReveal(u.id)}
                                                        className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                                                        title={isRevealed ? 'Hide password' : 'Show password'}
                                                    >
                                                        {isRevealed ? (
                                                            <EyeOff className="w-3.5 h-3.5" />
                                                        ) : (
                                                            <Eye className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-slate-500 italic">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-col gap-1">
                                                <span
                                                    className={`w-fit px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                                        isUserAdmin
                                                            ? 'bg-lime-500/15 text-lime-400 border-lime-500/30'
                                                            : 'bg-slate-800 text-slate-300 border-slate-700'
                                                    }`}
                                                >
                                                    {isUserAdmin ? 'Owner / Admin' : 'Staff'}
                                                </span>
                                                <span className="text-[11px] font-bold">
                                                    {u.is_approved === false ? (
                                                        <span className="text-amber-400">
                                                            Pending Approval
                                                        </span>
                                                    ) : (
                                                        <span className="text-emerald-400">
                                                            Approved
                                                        </span>
                                                    )}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowAddStaffForm(false);
                                                    setEditingStaffRow({
                                                        id: u.id,
                                                        store_id: Number(u.store_id) || Number(store.id),
                                                        name: u.name || '',
                                                        email: u.email || '',
                                                        phone: u.phone || '',
                                                        newPassword: '',
                                                        isAdmin: isUserAdmin,
                                                        isApproved: u.is_approved !== false,
                                                    });
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
                                            >
                                                <Pencil className="w-3 h-3 text-sky-400" />
                                                <span>Edit</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}