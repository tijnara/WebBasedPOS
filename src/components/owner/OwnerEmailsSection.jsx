// src/components/owner/OwnerEmailsSection.jsx
import React, { useState } from 'react';
import { Mail, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import {
    useOwnerNotificationEmails,
    useCreateOwnerNotificationEmail,
    useUpdateOwnerNotificationEmail,
    useDeleteOwnerNotificationEmail,
} from '../../hooks/useOwnerNotificationEmails';

export default function OwnerEmailsSection() {
    const { data: emails = [], isLoading } = useOwnerNotificationEmails(true);
    const createEmail = useCreateOwnerNotificationEmail();
    const updateEmail = useUpdateOwnerNotificationEmail();
    const deleteEmail = useDeleteOwnerNotificationEmail();

    const [newLabel, setNewLabel] = useState('System Owner Alert');
    const [newEmail, setNewEmail] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editLabel, setEditLabel] = useState('');
    const [editEmail, setEditEmail] = useState('');

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newEmail.trim()) return;
        try {
            await createEmail.mutateAsync({
                label: newLabel.trim() || 'System Owner Alert',
                email: newEmail.trim(),
            });
            setNewEmail('');
        } catch {
            // Toast handled by mutation
        }
    };

    const startEdit = (row) => {
        setEditingId(row.id);
        setEditLabel(row.label || 'System Owner Alert');
        setEditEmail(row.email || '');
    };

    const handleSaveEdit = async (id) => {
        if (!editEmail.trim()) return;
        try {
            await updateEmail.mutateAsync({
                id,
                label: editLabel.trim() || 'System Owner Alert',
                email: editEmail.trim(),
            });
            setEditingId(null);
        } catch {
            // Toast handled by mutation
        }
    };

    return (
        <section
            id="section-emails"
            className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl scroll-mt-20"
        >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
                <div className="flex items-center gap-3">
                    <div
                        style={{
                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.35)',
                            color: 'var(--store-accent, #6abf45)',
                        }}
                        className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                    >
                        <Mail className="w-4 h-4" />
                    </div>
                    <div>
                        <h2 className="text-sm sm:text-base font-bold text-white">
                            Console &amp; Lifecycle Notification Emails
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Add, edit, or delete email addresses used for registration &amp; approval notices.
                        </p>
                    </div>
                </div>

                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300 tabular-nums">
                    {emails.length} saved
                </span>
            </div>

            <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Label (e.g. Owner Alert)"
                    className="sm:col-span-4 h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
                />
                <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="alert-email@domain.com"
                    className="sm:col-span-5 h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
                />
                <button
                    type="submit"
                    disabled={createEmail.isPending}
                    style={{ backgroundColor: 'var(--store-accent, #6abf45)' }}
                    className="sm:col-span-3 h-9 px-3.5 rounded-xl text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{createEmail.isPending ? 'Adding...' : 'Add Email'}</span>
                </button>
            </form>

            {isLoading ? (
                <div className="text-xs text-slate-400 py-2">Loading notification emails...</div>
            ) : emails.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-400">
                    No custom console emails added yet. Add one above to use it for store registration and approval notices.
                </div>
            ) : (
                <div className="divide-y divide-slate-800/80 rounded-xl bg-slate-950/70 border border-slate-800/90 overflow-hidden">
                    {emails.map((row) => {
                        const isEditing = editingId === row.id;
                        return (
                            <div
                                key={row.id}
                                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                                {isEditing ? (
                                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            value={editLabel}
                                            onChange={(e) => setEditLabel(e.target.value)}
                                            className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                                        />
                                        <input
                                            type="email"
                                            value={editEmail}
                                            onChange={(e) => setEditEmail(e.target.value)}
                                            className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                                        />
                                    </div>
                                ) : (
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-white truncate">
                                            {row.email}
                                        </div>
                                        <div className="text-[11px] text-slate-400 truncate">
                                            {row.label || 'System Owner Alert'}
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                                    {isEditing ? (
                                        <>
                                            <button
                                                type="button"
                                                disabled={updateEmail.isPending}
                                                onClick={() => handleSaveEdit(row.id)}
                                                className="h-8 px-2.5 rounded-lg bg-lime-500/20 hover:bg-lime-500/30 text-lime-300 border border-lime-500/40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Check className="w-3.5 h-3.5" />
                                                <span>Save</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingId(null)}
                                                className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                                <span>Cancel</span>
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => startEdit(row)}
                                                className="h-8 px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={deleteEmail.isPending}
                                                onClick={() => deleteEmail.mutate(row.id)}
                                                className="h-8 px-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 border border-rose-900/60 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                <span>Delete</span>
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}