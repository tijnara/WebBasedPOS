// src/pages/register-store.js
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Building2, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from '../hooks/useActivityLogs';

export default function RegisterStorePage() {
    const router = useRouter();
    const setUser = useStore((s) => s.setUser);
    const addToast = useStore((s) => s.addToast);

    const [form, setForm] = useState({
        storeName: '',
        slug: '',
        adminName: '',
        email: '',
        password: '',
        phone: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [createdStore, setCreatedStore] = useState(null);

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
        setErrorMsg('');

        const cleanName = form.storeName.trim();
        const cleanSlug = form.slug
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-|-$/g, '');
        const cleanEmail = form.email.trim().toLowerCase();
        const cleanAdminName = form.adminName.trim();

        if (!cleanName || !cleanSlug || !cleanAdminName || !cleanEmail || !form.password) {
            setErrorMsg('Please fill out all required fields.');
            return;
        }

        setSubmitting(true);
        try {
            // 1. Check duplicate slug or email
            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle(),
            ]);

            if (slugCheck.data) {
                throw new Error(`The store slug "${cleanSlug}" is already taken. Please choose another.`);
            }
            if (emailCheck.data) {
                throw new Error(`The email "${cleanEmail}" is already registered.`);
            }

            // 2. Insert new store
            const { data: newStore, error: storeErr } = await supabase
                .from('stores')
                .insert([{ name: cleanName, slug: cleanSlug, is_active: true }])
                .select()
                .single();

            if (storeErr) throw storeErr;

            // 3. Create initial business_settings row for the new store
            const { error: settingsErr } = await supabase
                .from('business_settings')
                .insert([{
                    store_id: newStore.id,
                    business_name: cleanName,
                    contact_email: cleanEmail,
                    contact_phone: form.phone.trim() || null,
                }]);

            if (settingsErr) {
                console.warn('business_settings setup warning:', settingsErr.message);
            }

            // 4. Create initial Admin user for this store
            const { data: newAdmin, error: userErr } = await supabase
                .from('users')
                .insert([{
                    store_id: newStore.id,
                    name: cleanAdminName,
                    email: cleanEmail,
                    password: form.password,
                    phone: form.phone.trim() || null,
                    isadmin: true,
                    is_approved: true,
                    category_id: 1,
                    color: '#6abf45',
                    dateadded: new Date().toISOString(),
                }])
                .select()
                .single();

            if (userErr) throw userErr;

            await logActivity({
                user: newAdmin,
                action: 'CREATE',
                entity_type: 'STORE_REGISTRATION',
                description: `Self-registered new store "${cleanName}" (ID #${newStore.id}, slug: ${cleanSlug})`,
            });

            setCreatedStore({ store: newStore, admin: newAdmin });
            addToast?.({
                title: 'Store Created!',
                description: `${cleanName} is ready to use on GoodLedger.`,
                variant: 'success',
            });
        } catch (err) {
            setErrorMsg(err.message || 'Could not complete store registration.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEnterDashboard = () => {
        if (createdStore?.admin && setUser) {
            setUser(createdStore.admin);
        }
        router.push('/pos');
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center p-4 sm:p-6">
            <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                        <img
                            src="/logo-square.png"
                            alt="GoodLedger Logo"
                            className="w-10 h-10 rounded-xl object-contain bg-slate-800 p-1"
                        />
                        <div>
                            <h1 className="text-xl font-black tracking-tight">
                                Good<span className="text-lime-400">Ledger</span> Store Setup
                            </h1>
                            <p className="text-xs text-slate-400">
                                Create a dedicated store workspace with isolated data and settings.
                            </p>
                        </div>
                    </div>
                    <Link href="/" className="text-xs font-semibold text-lime-400 hover:underline">
                        Back to Login
                    </Link>
                </div>

                {createdStore ? (
                    <div className="bg-slate-800/70 border border-lime-500/40 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center gap-2.5 text-lime-400 font-bold text-base">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                            <span>Your Store Is Ready!</span>
                        </div>
                        <p className="text-sm text-slate-300">
                            <strong className="text-white">{createdStore.store.name}</strong> has been created with Store ID{' '}
                            <span className="font-mono text-lime-300">#{createdStore.store.id}</span> and slug{' '}
                            <span className="font-mono text-lime-300">{createdStore.store.slug}</span>.
                        </p>
                        <div className="text-xs text-slate-400 bg-slate-900/90 rounded-xl p-3.5 space-y-1">
                            <div>Admin Account: <span className="text-slate-200 font-semibold">{createdStore.admin.email}</span></div>
                            <div>Store Isolation: <span className="text-lime-400 font-semibold">Enabled (store_id = {createdStore.store.id})</span></div>
                        </div>
                        <button
                            type="button"
                            onClick={handleEnterDashboard}
                            className="w-full py-2.5 px-4 rounded-xl bg-lime-500 hover:bg-lime-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                            <span>Go to Store POS</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {errorMsg && (
                            <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-medium">
                                {errorMsg}
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Store / Business Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. ClearSpring Water Hub"
                                    value={form.storeName}
                                    onChange={handleNameChange}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Store URL Slug *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. clearspring-water-hub"
                                    value={form.slug}
                                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Owner / Admin Full Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Maria Santos"
                                    value={form.adminName}
                                    onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Phone Number
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. 0917 123 4567"
                                    value={form.phone}
                                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Admin Email (Login) *
                                </label>
                                <input
                                    type="email"
                                    required
                                    placeholder="owner@business.com"
                                    value={form.email}
                                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1">
                                    Password *
                                </label>
                                <input
                                    type="password"
                                    required
                                    placeholder="Create a password"
                                    value={form.password}
                                    onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-lime-400"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                            <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
                            <span>Each store gets its own isolated records, settings, and admin account.</span>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 px-4 rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                            <Building2 className="w-4 h-4" />
                            <span>{submitting ? 'Creating Store...' : 'Create My Store'}</span>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}