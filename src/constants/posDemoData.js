// src/constants/posDemoData.js
export const DEMO_STORE_ID = 900001;

export const DEMO_HOTKEY_PRODUCTS = {
    '1': {
        id: 9201,
        store_id: DEMO_STORE_ID,
        name: 'Refill-Walk-in(20)',
        price: 20.0,
        cost: 4.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
    '2': {
        id: 9202,
        store_id: DEMO_STORE_ID,
        name: 'Refill(25)',
        price: 25.0,
        cost: 5.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
    '3': {
        id: 9203,
        store_id: DEMO_STORE_ID,
        name: 'Refill(30)',
        price: 30.0,
        cost: 6.0,
        category: 'Refills/Services',
        stock: 0,
        track_stock: false,
    },
};

export const DEMO_POS_CUSTOMERS = [
    {
        id: 9301,
        store_id: DEMO_STORE_ID,
        name: 'Sunrise Eatery (Demo)',
        phone: '0900-000-0101',
        address: '12 Sample Market Rd (Demo)',
        credit_balance: 250,
    },
    {
        id: 9302,
        store_id: DEMO_STORE_ID,
        name: 'Greenleaf Bakery (Demo)',
        phone: '0900-000-0102',
        address: '45 Sandbox Ave (Demo)',
        credit_balance: 0,
    },
    {
        id: 9303,
        store_id: DEMO_STORE_ID,
        name: 'Casa Verde Residences (Demo)',
        phone: '0900-000-0103',
        address: 'Blk 4 Lot 8 Sample Subd. (Demo)',
        credit_balance: 150,
    },
];

export function isBarcodePattern(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return false;
    return /^(?:[0-9]{3,}|DEMO-[0-9]{3,})$/i.test(trimmed);
}