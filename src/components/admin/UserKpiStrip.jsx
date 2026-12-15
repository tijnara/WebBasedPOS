// src/components/admin/UserKpiStrip.jsx
import React from 'react';
import Link from 'next/link';
import { Users, ShieldCheck, UserCheck, AlertCircle, ArrowUpRight } from 'lucide-react';

export default function UserKpiStrip({ totalCount, adminCount, userStats }) {
    return (
        <div id="tour-user-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                        Total Accounts
                    </span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 block mt-0.5 truncate">
                        {userStats.total || totalCount}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                        Administrators
                    </span>
                    <span className="text-lg sm:text-xl font-black text-purple-700 dark:text-purple-400 block mt-0.5 truncate">
                        {userStats.admins || adminCount}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2 min-w-0 transition-colors">
                <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                        Staff &amp; Cashiers
                    </span>
                    <span className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 block mt-0.5 truncate">
                        {userStats.staff}
                    </span>
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            <Link href="/admin/user-approvals" className="block group min-w-0">
                <div
                    className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex items-center justify-between gap-2 min-w-0 ${
                        userStats.pending > 0
                            ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 shadow-2xs hover:border-amber-300 dark:hover:border-amber-800'
                            : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                >
                    <div className="min-w-0">
                        <div className="flex items-center gap-1">
                            <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
                                <span className="sm:hidden">Pending</span>
                                <span className="hidden sm:inline">Pending Approvals</span>
                            </span>
                            <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                        </div>
                        <span
                            className={`text-lg sm:text-xl font-black block mt-0.5 truncate ${
                                userStats.pending > 0
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-slate-900 dark:text-slate-100'
                            }`}
                        >
                            {userStats.pending}
                        </span>
                    </div>
                    <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            userStats.pending > 0
                                ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                        }`}
                    >
                        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                </div>
            </Link>
        </div>
    );
}