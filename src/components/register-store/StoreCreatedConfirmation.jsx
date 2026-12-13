// src/components/register-store/StoreCreatedConfirmation.jsx
import React, { useState } from 'react';
import Link from 'next/link';
import { Clock, Copy, Check, Mail, Home } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { FREE_TIER_ALLOWED_PATHS } from '../../hooks/useStores';

export default function StoreCreatedConfirmation({
                                                     createdStore,
                                                     tenantLoginUrl,
                                                     brandColor,
                                                 }) {
    const addToast = useStore((s) => s.addToast);
    const [copiedLink, setCopiedLink] = useState(false);

    const handleCopyTenantUrl = async () => {
        try {
            await navigator.clipboard?.writeText(tenantLoginUrl);
            setCopiedLink(true);
            addToast?.({
                title: 'Store Link Copied',
                description: 'Bookmark this link—it will unlock once approved (less than 24 hours).',
                variant: 'success',
            });
            setTimeout(() => setCopiedLink(false), 2200);
        } catch {
            // Ignore clipboard permission errors
        }
    };

    return (
        <div className="rounded-2xl bg-amber-500/[0.07] dark:bg-amber-500/[0.1] border border-amber-500/35 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 font-extrabold text-base text-slate-900 dark:text-white">
                    <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                    <span>Pending Owner Approval</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                    Approval &lt; 24 Hours
                </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">
                    {createdStore.store.name}
                </strong>{' '}
                has been reserved on the <strong className="text-slate-900 dark:text-white">Free Tier</strong> (1 scan/day, {FREE_TIER_ALLOWED_PATHS.length} core pages) under Reference ID{' '}
                <span className="font-mono font-black text-slate-900 dark:text-white">
                    #{createdStore.store.id}
                </span>
                . We&apos;ve sent a confirmation email to{' '}
                <strong className="text-slate-900 dark:text-white">
                    {createdStore.admin.email}
                </strong>
                —approval takes{' '}
                <strong className="text-slate-900 dark:text-white">less than 24 hours</strong>.
            </p>

            <div className="text-xs text-slate-500 dark:text-slate-300 bg-white/75 dark:bg-slate-900/90 rounded-xl p-3.5 space-y-1.5 border border-slate-200/75 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                    <span>Store Reference ID:</span>
                    <span className="font-mono font-black text-slate-900 dark:text-white">
                        #{createdStore.store.id}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Owner Login Email:</span>
                    <span className="text-slate-800 dark:text-slate-100 font-bold truncate">
                        {createdStore.admin.email}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span>Estimated Approval Time:</span>
                    <span className="text-amber-600 dark:text-amber-400 font-extrabold">
                        Less than 24 hours
                    </span>
                </div>
            </div>

            <div className="rounded-xl bg-white/80 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 p-3.5 space-y-2">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 block">
                    Reserved Store Login Link (Save for Once Approved)
                </span>
                <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-100 truncate">
                        {tenantLoginUrl}
                    </code>
                    <button
                        type="button"
                        onClick={handleCopyTenantUrl}
                        className="h-9 px-3 rounded-lg bg-slate-900/5 dark:bg-slate-800 hover:bg-slate-900/10 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                        {copiedLink ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Copied</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <Link
                    href="/contact"
                    style={{
                        backgroundColor: brandColor,
                        boxShadow: `0 10px 24px -6px ${brandColor}66`,
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                >
                    <Mail className="w-4 h-4" />
                    <span>Request Activation</span>
                </Link>

                <Link
                    href="/"
                    className="py-2.5 px-4 rounded-xl bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-100 inline-flex items-center justify-center gap-1.5"
                >
                    <Home className="w-3.5 h-3.5" />
                    <span>Return Home</span>
                </Link>
            </div>
        </div>
    );
}