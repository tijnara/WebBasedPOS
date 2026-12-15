// src/components/admin/userManagementHelpers.js
import React from 'react';
import { supabase } from '../../lib/supabaseClient';

export const PAGE_SIZE = 1000;

export const DEMO_USERS = [
    {
        id: 'demo-user',
        name: 'Demo User',
        email: 'demo@gmail.com',
        categoryName: 'Admin',
        isAdmin: true,
        color: '#8DB600',
        dateAdded: new Date('2026-12-01T08:00:00+08:00')
    },
    {
        id: 'demo-staff-1',
        name: 'Demo Cashier',
        email: 'cashier.demo@seaside.local',
        categoryName: 'Staff',
        isAdmin: false,
        color: '#3B82F6',
        dateAdded: new Date('2026-12-05T09:30:00+08:00')
    }
];

export const RoleBadge = ({ categoryName, isAdmin }) => {
    return (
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
};

export function resolveReadablePassword(u, passwordMap) {
    const mapped = passwordMap?.[String(u?.id)];
    if (mapped?.password_plain) return { readable: mapped.password_plain, isHashedOnly: false };
    if (u?.password_plain) return { readable: u.password_plain, isHashedOnly: false };

    const raw = mapped?.password || u?.password || '';
    if (typeof raw === 'string' && raw.startsWith('$2')) {
        return { readable: '', isHashedOnly: true };
    }
    return { readable: raw, isHashedOnly: false };
}

export async function fetchAllUserPasswordRows() {
    let from = 0;
    let hasMore = true;
    const rows = [];
    let supportsPlainColumn = true;

    while (hasMore) {
        const selectCols = supportsPlainColumn ? 'id, password_plain, password' : 'id, password';
        const { data, error } = await supabase
            .from('users')
            .select(selectCols)
            .range(from, from + PAGE_SIZE - 1);

        if (error) {
            if (supportsPlainColumn && from === 0) {
                supportsPlainColumn = false;
                continue;
            }
            throw error;
        }

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    const map = {};
    rows.forEach((row) => {
        map[String(row.id)] = {
            password_plain: row.password_plain || null,
            password: row.password || null
        };
    });
    return map;
}