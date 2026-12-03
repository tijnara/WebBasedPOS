// src/utils/storePermissions.js

export function normalizeStoreId(record) {
    if (!record) return null;
    const raw =
        record.store_id ??
        record.storeId ??
        record.tenant_id ??
        record.tenantId ??
        record.owner_id ??
        record.ownerId ??
        null;
    if (raw === null || raw === undefined || raw === '') return null;
    const num = Number(raw);
    return Number.isNaN(num) ? String(raw).trim() : num;
}

export function isSameStoreAdmin(user, targetRecord = null) {
    if (!user) return false;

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
        ['staff', 'cashier', 'crew', 'employee'].includes(roleStr) &&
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
        ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
            roleStr.includes(k)
        )
    );

    if (!hasAdminFlag) return false;

    const userStoreId = normalizeStoreId(user);
    const targetStoreId = normalizeStoreId(targetRecord);

    if (userStoreId !== null && targetStoreId !== null) {
        return String(userStoreId) === String(targetStoreId);
    }

    return true;
}