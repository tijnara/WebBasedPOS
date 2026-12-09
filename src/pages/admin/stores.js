// src/pages/admin/stores.js
import React, { useState } from 'react';
import { Store, Plus, CheckCircle2, XCircle, Building2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useStores, useCreateStore, useToggleStoreStatus } from '../../hooks/useStores';

export default function StoresManagementPage() {
    const user = useStore((s) => s.user);
    const isSuperAdmin = Boolean(
        user &&
        Number(user.store_id) === 1 &&
        (user.isadmin || user.isAdmin || user.is_admin || user.isSuperAdmin)
    );

    const { data: stores = [], isLoading } = useStores();
    const createStore = useCreateStore();
    const toggleStatus = useToggleStoreStatus();

    const [form, setForm] = useState({
        storeName: '',
        slug: '',
        adminName: '',
        adminEmail: '',
        adminPassword: '',
        phone: '',
    });

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        const autoSlug = storeName
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        setForm((prev) => ({ ...prev, storeName, slug: autoSlug }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createStore.mutateAsync(form);
            setForm({
                storeName: '',
                slug: '',
                adminName: '',
                adminEmail: '',
                adminPassword: '',
                phone: '',
            });
        } catch {
            // Toast already handled in hook
        }
    };

    if (!isSuperAdmin) {
        return (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                Access restricted to Super Administrators (Store #1).
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-lime-100 dark:bg-lime-900/40 text-green-700 dark:text-lime-400">
                    <Building2 className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-xl font-black text-slate-900 dark:text-white">
                        GoodLedger Stores Management
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Create and manage isolated client stores directly without manual SQL.
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4"
            >
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-green-600" />
                    Add New Client Store
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Store Name *
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. ClearSpring Hub"
                            value={form.storeName}
                            onChange={handleNameChange}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            URL Slug *
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. clearspring-hub"
                            value={form.slug}
                            onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Store Admin Name *
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. Juan Dela Cruz"
                            value={form.adminName}
                            onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Admin Email (Login) *
                        </label>
                        <input
                            type="email"
                            required
                            placeholder="admin@store.com"
                            value={form.adminEmail}
                            onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Admin Password *
                        </label>
                        <input
                            type="password"
                            required
                            placeholder="Temporary password"
                            value={form.adminPassword}
                            onChange={(e) => setForm((prev) => ({ ...prev, adminPassword: e.target.value }))}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Phone Number
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. 0917 123 4567"
                            value={form.phone}
                            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                    </div>
                </div>

                <div className="flex justify-end pt-1">
                    <button
                        type="submit"
                        disabled={createStore.isPending}
                        className="py-2.5 px-5 rounded-xl text-sm font-bold text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        {createStore.isPending ? 'Creating Store...' : 'Create Store'}
                    </button>
                </div>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Store className="w-4 h-4 text-green-600" />
                        Tenant Stores ({stores.length})
                    </h2>
                </div>

                {isLoading ? (
                    <div className="p-6 text-sm text-slate-500">Loading stores...</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-3">ID</th>
                                <th className="px-5 py-3">Store Name</th>
                                <th className="px-5 py-3">Slug</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Action</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {stores.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="px-5 py-3 font-mono text-xs text-slate-500">#{s.id}</td>
                                    <td className="px-5 py-3 font-bold text-slate-900 dark:text-white">{s.name}</td>
                                    <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{s.slug}</td>
                                    <td className="px-5 py-3">
                                        {s.is_active ? (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 bg-green-100 dark:bg-green-900/40 dark:text-green-400 px-2.5 py-0.5 rounded-full">
                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 dark:bg-rose-900/40 dark:text-rose-400 px-2.5 py-0.5 rounded-full">
                                                    <XCircle className="w-3.5 h-3.5" /> Inactive
                                                </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                        {Number(s.id) === 1 ? (
                                            <span className="text-xs font-semibold text-slate-400">Main Workspace</span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleStatus.mutate({
                                                        id: s.id,
                                                        is_active: !s.is_active,
                                                        store_id: s.id,
                                                        isadmin: true,
                                                    })
                                                }
                                                className="text-xs font-bold px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                            >
                                                {s.is_active ? 'Deactivate' : 'Activate'}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}