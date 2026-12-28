export function isStaffOrCashier(user) {
    if (!user || user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin || Number(user.id) === 1) {
        return false;
    }

    const roleName =
        user.categoryName ||
        user.category_name ||
        user.category?.name ||
        user.role?.name ||
        user.role ||
        user.position ||
        user.user_type ||
        user.type ||
        '';

    return ['staff', 'cashier'].includes(String(roleName).trim().toLowerCase());
}

export function canUserEditOrDeleteRecords(user) {
    return Boolean(user) && !isStaffOrCashier(user);
}