// src/components/admin/userManagementHelpers.js
import React from 'react';
import { supabase } from '../../lib/supabaseClient';

export const PAGE_SIZE = 1000;

export function buildUserDirectoryFilter(searchTerm = '') {
    const safeSearchTerm = String(searchTerm || '')
        .trim()
        .toLowerCase()
        .replace(/[\\(),"]/g, '')
        .replace(/[%_]/g, '\\$&');
    return safeSearchTerm
        ? `name.ilike.%${safeSearchTerm}%,email.ilike.%${safeSearchTerm}%,phone.ilike.%${safeSearchTerm}%`
        : null;
}

export const SYSTEM_MODULE_GROUPS = [
    {
        group: 'Sales & Daily Operations',
        items: [
            {
                key: 'dashboard',
                name: 'Dashboard',
                path: '/dashboard',
                detail: 'Overview metrics, notes & shift status',
                defaultForStaff: true
            },
            {
                key: 'pos',
                name: 'POS & Shift Drawer',
                path: '/pos',
                detail: 'Process orders, start shifts & Z-Reading',
                defaultForStaff: true
            },
            {
                key: 'history',
                name: 'Sale History',
                path: '/history',
                detail: 'Review completed transactions & receipts',
                defaultForStaff: true
            },
            {
                key: 'scanned-logs',
                name: 'Scanned Logs',
                path: '/scanned-logs',
                detail: 'View & upload OCR scanned delivery sheets',
                defaultForStaff: true
            },
            {
                key: 'customer-management',
                name: 'Customer Management',
                path: '/customer-management',
                detail: 'Create customers & settle utang/credit',
                defaultForStaff: true
            },
            {
                key: 'maintenance',
                name: 'Maintenance Tracking',
                path: '/maintenance',
                detail: 'Water tests, filter & vehicle alerts',
                defaultForStaff: true
            }
        ]
    },
    {
        group: 'Catalog, Stock & Station Tools',
        items: [
            {
                key: 'product-management',
                name: 'Products',
                path: '/product-management',
                detail: 'View & manage station product catalog',
                defaultForStaff: true
            },
            {
                key: 'inventory',
                name: 'Inventory',
                path: '/inventory',
                detail: 'Monitor stock quantities & bulk break movements',
                defaultForStaff: true
            },
            {
                key: 'expenses',
                name: 'Expenses',
                path: '/expenses',
                detail: 'Record daily operational expenses',
                defaultForStaff: true
            },
            {
                key: 'refill-game',
                name: 'Refill Simulator',
                path: '/refill-game',
                detail: 'Access refill training & leaderboard',
                defaultForStaff: true
            }
        ]
    },
    {
        group: 'Finance, Payroll & Analytics',
        items: [
            {
                key: 'salary-monitoring',
                name: 'Salary Monitoring',
                path: '/salary-monitoring',
                detail: 'Auto-deduct payroll, manual payouts & staff rates',
                defaultForStaff: false
            },
            {
                key: 'debt-management',
                name: 'Debt Management',
                path: '/debt-management',
                detail: 'Track company/employee debts & deductions',
                defaultForStaff: false
            },
            {
                key: 'report',
                name: 'Financial Reports',
                path: '/report',
                detail: 'Executive sales, profit & export reports',
                defaultForStaff: false
            },
            {
                key: 'mock-sales-report',
                name: 'Mock Sales',
                path: '/mock-sales-report',
                detail: 'Test & simulate sales reporting scenarios',
                defaultForStaff: false
            }
        ]
    },
    {
        group: 'Administration & Website CMS',
        items: [
            {
                key: 'user-management',
                name: 'User Management',
                path: '/user-management',
                detail: 'Add/edit accounts, roles & module access',
                defaultForStaff: false
            },
            {
                key: 'user-approvals',
                name: 'Staff Approvals',
                path: '/admin/user-approvals',
                detail: 'Approve or reject newly registered staff accounts',
                defaultForStaff: false
            },
            {
                key: 'gallery-management',
                name: 'Gallery Management',
                path: '/gallery-management',
                detail: 'Upload & curate public landing gallery photos',
                defaultForStaff: false
            },
            {
                key: 'article-management',
                name: 'Article Management',
                path: '/article-management',
                detail: 'Publish & edit public station guides/articles',
                defaultForStaff: false
            },
            {
                key: 'activity-logs',
                name: 'Activity Logs',
                path: '/activity-logs',
                detail: 'Audit system-wide user actions & history',
                defaultForStaff: false
            },
            {
                key: 'settings',
                name: 'Page Settings',
                path: '/settings',
                detail: 'Configure business info, hours & promo floaters',
                defaultForStaff: false
            },
            {
                key: 'messages',
                name: 'Contact Messages',
                path: '/Messages',
                detail: 'Read & manage customer inquiries from website',
                defaultForStaff: false
            }
        ]
    }
];

export const ALL_SYSTEM_MODULES = SYSTEM_MODULE_GROUPS.flatMap((g) => g.items);
export const ALL_MODULE_KEYS = ALL_SYSTEM_MODULES.map((m) => m.key);
export const DEFAULT_STAFF_MODULE_KEYS = ALL_SYSTEM_MODULES
    .filter((m) => m.defaultForStaff)
    .map((m) => m.key);

export const MODULE_PRESETS = {
    cashier_pos: ['dashboard', 'pos', 'history', 'customer-management', 'expenses'],
    delivery_rider: ['pos', 'scanned-logs', 'customer-management', 'maintenance'],
    inventory_clerk: ['dashboard', 'product-management', 'inventory', 'maintenance']
};

const VALID_KEY_SET = new Set(ALL_MODULE_KEYS);

const PATH_TO_MODULE_KEY = ALL_SYSTEM_MODULES.reduce((acc, item) => {
    acc[item.path.toLowerCase()] = item.key;
    return acc;
}, {});

export function checkIsUserAdmin(u) {
    if (!u) return false;
    if (
        u.id === 1 ||
        u.isAdmin ||
        u.isadmin ||
        u.is_admin ||
        u.isSuperAdmin ||
        u.role_id === 1 ||
        u.roleId === 1
    ) {
        return true;
    }
    const roleStr = String(
        u.categoryName || u.role?.name || u.role || u.position || u.user_type || u.type || ''
    )
        .toLowerCase()
        .trim();

    return ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
        roleStr.includes(k)
    );
}

export function getDefaultModulesForRole(isAdmin = false) {
    return isAdmin ? [...ALL_MODULE_KEYS] : [...DEFAULT_STAFF_MODULE_KEYS];
}

export function normalizeAllowedModules(rawModules, isAdmin = false) {
    if (Array.isArray(rawModules)) {
        const cleaned = rawModules
            .map((k) => String(k || '').trim())
            .filter((k) => VALID_KEY_SET.has(k));
        return [...new Set(cleaned)];
    }
    if (typeof rawModules === 'string' && rawModules.trim().startsWith('[')) {
        try {
            const parsed = JSON.parse(rawModules);
            if (Array.isArray(parsed)) {
                return normalizeAllowedModules(parsed, isAdmin);
            }
        } catch {
            // Fall through to role defaults
        }
    }
    return getDefaultModulesForRole(isAdmin);
}

export function hasCustomModuleSelection(rawModules, isAdmin = false) {
    if (!Array.isArray(rawModules)) return false;
    const defaults = new Set(getDefaultModulesForRole(isAdmin));
    const current = new Set(normalizeAllowedModules(rawModules, isAdmin));
    if (defaults.size !== current.size) return true;
    for (const key of defaults) {
        if (!current.has(key)) return true;
    }
    return false;
}

export function resolveEffectiveModuleSet(user) {
    const isAdmin = checkIsUserAdmin(user);
    const raw = user?.allowedModules ?? user?.allowed_modules ?? null;
    const keys = normalizeAllowedModules(raw, isAdmin);

    // Prevent primary super-admin / ID #1 from locking themselves out of User Management
    if (Number(user?.id) === 1 && !keys.includes('user-management')) {
        keys.push('user-management');
    }
    return new Set(keys);
}

export function canUserAccessPath(user, pathname = '') {
    if (!user) return false;
    const cleanPath = String(pathname || '').split('?')[0].split('#')[0].toLowerCase();
    const moduleKey = PATH_TO_MODULE_KEY[cleanPath];
    if (!moduleKey) return true;
    if (Boolean(user?.isDemo) && moduleKey === 'gallery-management') return false;
    const allowedSet = resolveEffectiveModuleSet(user);
    return allowedSet.has(moduleKey);
}

export function getFirstAllowedPath(user) {
    if (!user) return '/';
    const allowedSet = resolveEffectiveModuleSet(user);
    const preferredOrder = ['pos', 'dashboard', ...ALL_MODULE_KEYS];
    for (const key of preferredOrder) {
        if (Boolean(user?.isDemo) && key === 'gallery-management') continue;
        if (allowedSet.has(key)) {
            const found = ALL_SYSTEM_MODULES.find((m) => m.key === key);
            if (found) return found.path;
        }
    }
    return '/';
}

export const DEMO_USERS = [
    {
        id: 'demo-user',
        name: 'Demo User',
        email: 'demo@gmail.com',
        categoryName: 'Admin',
        isAdmin: true,
        is_approved: true,
        allowedModules: [...ALL_MODULE_KEYS],
        color: '#8DB600',
        dateAdded: new Date('2026-12-01T08:00:00+08:00')
    },
    {
        id: 'demo-staff-1',
        name: 'Demo Cashier',
        email: 'cashier.demo@seaside.local',
        categoryName: 'Staff',
        isAdmin: false,
        is_approved: true,
        allowedModules: [...DEFAULT_STAFF_MODULE_KEYS],
        color: '#3B82F6',
        dateAdded: new Date('2026-12-05T09:30:00+08:00')
    }
];

export function getUserAccessProfile(
    u,
    { isDemo = false, isSelf = false, isProtectedLastAdmin = false } = {}
) {
    const isAdmin = checkIsUserAdmin(u);
    const isPendingApproval =
        !isAdmin && (u?.is_approved === false || u?.isApproved === false);

    const totalSystemCount = ALL_SYSTEM_MODULES.length;

    if (isPendingApproval) {
        return {
            level: 'pending',
            isCustom: false,
            summaryLabel: 'Pending Approval',
            summaryTone: 'amber',
            headline: 'Account awaiting administrator approval',
            description:
                'This user registered an account but cannot sign in or open internal POS modules until approved in Staff Approvals.',
            allowedCount: 0,
            restrictedCount: totalSystemCount,
            allowedGroups: [],
            restrictedGroups: SYSTEM_MODULE_GROUPS,
            guardrails: [
                'Sign-in is blocked until an administrator approves this account.',
                'Only public pages (Landing, About, Guides, Contact) are visible while logged out.'
            ]
        };
    }

    const rawModules = u?.allowedModules ?? u?.allowed_modules ?? null;
    const isCustom = hasCustomModuleSelection(rawModules, isAdmin);
    const allowedSet = resolveEffectiveModuleSet(u);

    if (isDemo) {
        allowedSet.delete('gallery-management');
    }

    const allowedGroups = [];
    const restrictedGroups = [];
    let allowedCount = 0;
    let restrictedCount = 0;

    SYSTEM_MODULE_GROUPS.forEach((group) => {
        const allowedItems = [];
        const restrictedItems = [];

        group.items.forEach((item) => {
            if (allowedSet.has(item.key)) {
                allowedItems.push(item);
                allowedCount += 1;
            } else {
                restrictedItems.push(item);
                restrictedCount += 1;
            }
        });

        if (allowedItems.length > 0) {
            allowedGroups.push({ group: group.group, items: allowedItems });
        }
        if (restrictedItems.length > 0) {
            restrictedGroups.push({ group: group.group, items: restrictedItems });
        }
    });

    const guardrails = [];
    if (isCustom) {
        guardrails.push(
            'Custom module access is active for this user — unchecked processes are hidden from navigation and blocked by URL guard.'
        );
    } else if (isAdmin) {
        guardrails.push(
            'Full default administrator visibility across POS, inventory, payroll, financial, and CMS modules.'
        );
    } else {
        guardrails.push(
            'Standard staff access active — administrative, payroll, and executive report modules remain hidden.'
        );
    }

    if (isAdmin) {
        guardrails.push(
            'Receives real-time admin alerts for pending staff sign-ups and unread website contact messages.'
        );
    }
    if (isSelf) {
        guardrails.push('Self-protection active: cannot delete your own account while signed in.');
    }
    if (isProtectedLastAdmin) {
        guardrails.push('Last-admin safeguard: cannot be deleted while it is the sole administrator.');
    }
    if (isDemo) {
        guardrails.push(
            'Demo Mode restriction: Gallery Management is hidden and all database writes (add/edit/delete) are read-only.'
        );
    }

    const summaryPrefix = isCustom
        ? 'Custom Access'
        : isAdmin
            ? 'Full Access'
            : 'Standard Access';

    return {
        level: isAdmin ? 'admin' : 'staff',
        isCustom,
        summaryLabel: `${summaryPrefix} (${allowedCount}/${totalSystemCount})`,
        summaryTone: isCustom ? 'emerald' : isAdmin ? 'purple' : 'blue',
        headline: isCustom
            ? `Customized ${isAdmin ? 'Administrator' : 'Staff'} Permissions`
            : isAdmin
                ? 'Unrestricted Administrator Access'
                : 'Operations & Cashier Access',
        description: isCustom
            ? `Explicitly permitted to view and operate ${allowedCount} of ${totalSystemCount} system processes and transactions.`
            : isAdmin
                ? 'Can view, configure, and manage operational, financial, payroll, and system administration modules.'
                : 'Equipped for daily store operations, POS checkout, customer service, inventory checks, and expense logging.',
        allowedCount,
        restrictedCount,
        allowedGroups,
        restrictedGroups,
        guardrails
    };
}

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

    while (hasMore) {
        const { data, error } = await supabase
            .from('users')
            .select('id')
            .range(from, from + PAGE_SIZE - 1);

        if (error) {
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
            password_plain: null,
            password: null
        };
    });
    return map;
}