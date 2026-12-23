// src/components/inventory/inventoryHelpers.js
export const DEMO_STORE_ID = 900001;

export const isServiceProduct = (product) =>
    product?.category === 'Refills/Services' || product?.track_stock === false;

export const isValidCatalogItem = (product) => {
    const cleanName = (product?.name || '').trim().toLowerCase();
    return Boolean(cleanName) && cleanName !== 'unknown' && !cleanName.includes('removed');
};

export const toNumericStaffId = (rawId) => {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
};

export const preventEnterReload = (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
    }
};