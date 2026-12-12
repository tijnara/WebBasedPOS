// src/utils/storePermissions.js

export const DEMO_STORE_ID = 900001;

export function isDemoUser(user) {
    if (!user) return false;
    return Boolean(user.isDemo || Number(user.store_id ?? user.storeId) === DEMO_STORE_ID);
}

export function isSystemOwner(user) {
    if (!user || isDemoUser(user)) return false;
    const isAdminFlag = Boolean(
        user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin
    );
    return Number(user.store_id ?? user.storeId) === 1 && isAdminFlag;
}

export function normalizeStoreId(record) {
    if (record === null || record === undefined || record === '') return null;

    const raw =
        typeof record === 'number' || typeof record === 'string'
            ? record
            : record.store_id ??
            record.storeId ??
            record.tenant_id ??
            record.tenantId ??
            null;

    if (raw === null || raw === undefined || raw === '') return null;
    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) return num;
    const str = String(raw).trim();
    return str || null;
}

export function isSameStoreAdmin(user, targetRecord = null) {
    if (!user) return false;
    if (user.is_approved === false || user.isApproved === false) return false;

    const roleStr = String(
        user.role?.name ||
        user.role ||
        user.position ||
        user.user_type ||
        user.type ||
        ''
    )
        .toLowerCase()
        .trim();

    const explicitlyStaffOnly =
        ['staff', 'cashier', 'crew', 'employee', 'rider'].includes(roleStr) &&
        !user.isAdmin &&
        !user.isadmin &&
        !user.is_admin &&
        !user.isSuperAdmin;

    if (explicitlyStaffOnly) return false;

    const hasAdminFlag = Boolean(
        user.isAdmin ||
        user.isadmin ||
        user.is_admin ||
        user.isSuperAdmin ||
        user.role_id === 1 ||
        user.roleId === 1 ||
        ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some(
            (k) => roleStr.includes(k)
        )
    );

    if (!hasAdminFlag) return false;

    const userStoreId = normalizeStoreId(user);
    if (userStoreId === null) return false;

    const targetStoreId = normalizeStoreId(targetRecord);
    const userIsDemo = isDemoUser(user);

    if (userIsDemo) {
        if (targetStoreId !== null) {
            return Number(targetStoreId) === DEMO_STORE_ID;
        }
        // Allow Demo Mode to view read-only admin dashboards when no record is targeted
        return true;
    }

    // Real tenant admins never match Demo Sandbox records
    if (
        Number(userStoreId) === DEMO_STORE_ID ||
        Number(targetStoreId) === DEMO_STORE_ID
    ) {
        return false;
    }

    if (targetStoreId !== null) {
        return String(userStoreId) === String(targetStoreId);
    }

    return true;
}

export function canEditStoreRecord(user, targetRecord = null) {
    if (isDemoUser(user)) return false;
    return isSameStoreAdmin(user, targetRecord);
}