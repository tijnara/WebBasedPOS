// src/components/admin/userManagementUtils.js
import React from 'react';

export const DEMO_STORE_ID = 900001;

export const RoleBadge = ({ categoryName, isAdmin }) => (
    <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
            isAdmin
                ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60'
                : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
        }`}
    >
        {categoryName || (isAdmin ? 'Admin' : 'Staff')}
    </span>
);

export function resolveReadablePassword(u, passwordMap, isDemo = false) {
    if (isDemo) return { readable: '', isHashedOnly: false };
    const mapped = passwordMap?.[String(u?.id)];
    if (mapped?.password_plain) return { readable: mapped.password_plain, isHashedOnly: false };
    if (u?.password_plain) return { readable: u.password_plain, isHashedOnly: false };

    const raw = mapped?.password || u?.password || '';
    if (typeof raw === 'string' && raw.startsWith('$2')) {
        return { readable: '', isHashedOnly: true };
    }
    return { readable: raw, isHashedOnly: false };
}

export const preventEnterReload = (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
    }
};