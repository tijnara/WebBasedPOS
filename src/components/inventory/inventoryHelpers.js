// src/components/inventory/inventoryHelpers.js
export const DEMO_PRODUCTS = [
    {
        id: 'demo-prod-1',
        name: '20L Purified Water Refill',
        category: 'Refills/Services',
        track_stock: false,
        stock: 0,
        minStock: 10
    },
    {
        id: 'demo-prod-2',
        name: 'Slim Gallon Container (5 Gal)',
        category: 'Containers',
        track_stock: true,
        barcode: '480000000002',
        stock: 48,
        minStock: 15
    },
    {
        id: 'demo-prod-3',
        name: '500mL Bottled Water (Case of 24)',
        category: 'Bottled Water',
        track_stock: true,
        barcode: '480000000003',
        stock: 6,
        minStock: 10
    },
    {
        id: 'demo-prod-4',
        name: '500mL Bottled Water (Single)',
        category: 'Bottled Water',
        track_stock: true,
        barcode: '480000000004',
        parent_product_id: 'demo-prod-3',
        conversion_rate: 24,
        stock: 30,
        minStock: 12
    }
];

export const isServiceProduct = (product) =>
    product?.category === 'Refills/Services' || product?.track_stock === false;

export const isValidCatalogItem = (product) => {
    const cleanName = (product?.name || '').trim().toLowerCase();
    return Boolean(cleanName) && cleanName !== 'unknown' && !cleanName.includes('removed');
};