// src/utils/demoSessionStore.js
import { format, subDays, subHours } from 'date-fns';
import {
    DEMO_PRODUCTS_CATALOG,
    buildDemoCustomers,
    buildDemoSales,
    buildDemoExpenses,
    buildDemoScannedLogs
} from './demoMockData';

function expandDemoDataset() {
    const now = new Date();
    const extraCustomers = [
        { id: 209, name: 'Brgy. Laois Barangay Hall', phone: '0917 204 8812', address: 'Purok 1, Brgy. Laois', credit_balance: 0, dateAdded: subDays(now, 75).toISOString(), lastOrderDate: subHours(now, 5).toISOString(), users: { name: 'Demo User', color: '#8DB600' } },
        { id: 210, name: 'Nena Sari-Sari Store', phone: '0918 902 3341', address: 'Purok 6, Brgy. Dulacac', credit_balance: 600, utangApprovedAt: subDays(now, 3).toISOString(), utangApprovedBy: 'Demo User', dateAdded: subDays(now, 50).toISOString(), lastOrderDate: subDays(now, 2).toISOString(), users: { name: 'Demo Cashier', color: '#3B82F6' } },
        { id: 211, name: 'Kuya Boy Vulcanizing', phone: '0927 311 5904', address: 'Highway Corner, Labrador', credit_balance: 0, dateAdded: subDays(now, 40).toISOString(), lastOrderDate: subDays(now, 3).toISOString(), users: { name: 'Demo User', color: '#8DB600' } },
        { id: 212, name: 'Marites Garcia', phone: '0998 441 9082', address: 'Purok 3, Brgy. Poblacion', credit_balance: 225, utangApprovedAt: subDays(now, 6).toISOString(), utangApprovedBy: 'Demo Cashier', dateAdded: subDays(now, 29).toISOString(), lastOrderDate: subDays(now, 6).toISOString(), users: { name: 'Demo Cashier', color: '#3B82F6' } },
        { id: 213, name: 'Seaside Beach Resort Annex', phone: '0917 773 1290', address: 'Shoreline Rd, Brgy. Laois', credit_balance: 1150, utangApprovedAt: subDays(now, 2).toISOString(), utangApprovedBy: 'Demo User', dateAdded: subDays(now, 90).toISOString(), lastOrderDate: subDays(now, 1).toISOString(), users: { name: 'Demo User', color: '#8DB600' } },
        { id: 214, name: 'Tita Lorna Boarding House', phone: '0920 612 4478', address: 'Purok 2, Brgy. Uyong', credit_balance: 0, dateAdded: subDays(now, 65).toISOString(), lastOrderDate: subDays(now, 38).toISOString(), users: { name: 'Demo Cashier', color: '#3B82F6' } },
        { id: 215, name: 'Cesar & Sons Auto Supply', phone: '0916 509 7731', address: 'National Rd, Labrador', credit_balance: 0, dateAdded: subDays(now, 80).toISOString(), lastOrderDate: subDays(now, 45).toISOString(), users: { name: 'Demo User', color: '#8DB600' } }
    ];

    const baseSales = buildDemoSales();
    const extraSales = Array.from({ length: 14 }, (_, idx) => {
        const dayOffset = idx + 1;
        const ts = subHours(now, dayOffset * 11 + (idx % 4)).toISOString();
        const isAlkaline = idx % 2 === 1;
        const qty = 8 + (idx % 12);
        const price = isAlkaline ? 30 : 25;
        const total = qty * price;
        const cust = extraCustomers[idx % extraCustomers.length];
        const method = idx % 4 === 0 ? 'GCash' : idx % 5 === 0 ? 'Credit' : 'Cash';
        return {
            id: 9100 + idx,
            customerName: cust.name,
            customername: cust.name,
            totalAmount: total,
            totalamount: total,
            paymentMethod: method,
            paymentmethod: method,
            status: method === 'Credit' ? 'Unpaid' : 'Completed',
            saleTimestamp: ts,
            saletimestamp: ts,
            createdBy: idx % 2 === 0 ? 'Demo User' : 'Demo Cashier',
            items: [
                {
                    product_name: isAlkaline
                        ? 'Alkaline Mineral Refill (20L / 5-Gal)'
                        : 'Purified Water Refill (20L / 5-Gal)',
                    quantity: qty,
                    price_at_sale: price,
                    subtotal: total
                }
            ]
        };
    });

    const todayStr = format(now, 'yyyy-MM-dd');
    const extraExpenses = [
        ...buildDemoExpenses(),
        {
            id: 505,
            category: 'Water & Filtration',
            description: 'RO Pre-Filter & Mineral Cartridge Replacement',
            amount: 1250,
            expense_date: `${todayStr}T08:15:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        }
    ];

    return {
        products: DEMO_PRODUCTS_CATALOG.map((p) => ({ ...p })),
        customers: [...buildDemoCustomers(), ...extraCustomers],
        sales: [...baseSales, ...extraSales],
        expenses: extraExpenses,
        scannedLogs: buildDemoScannedLogs()
    };
}

let sessionState = null;

export function initDemoSessionState(forceReset = false) {
    if (!sessionState || forceReset) {
        sessionState = expandDemoDataset();
    }
    return sessionState;
}

export function getDemoSessionState() {
    return initDemoSessionState(false);
}

export function clearDemoSessionState() {
    sessionState = null;
}

export function recordDemoSale(saleEntry) {
    const state = getDemoSessionState();
    const newSale = {
        id: Date.now(),
        ...saleEntry,
        saleTimestamp: saleEntry.saleTimestamp || new Date().toISOString(),
        saletimestamp: saleEntry.saletimestamp || new Date().toISOString()
    };
    state.sales = [newSale, ...state.sales];

    if (Array.isArray(saleEntry.items)) {
        saleEntry.items.forEach((line) => {
            const prod = state.products.find(
                (p) => String(p.id) === String(line.productId || line.product_id)
            );
            if (prod && prod.track_stock !== false && prod.category !== 'Refills/Services') {
                const nextStock = Math.max(0, Number(prod.stock || 0) - Number(line.quantity || 0));
                prod.stock = nextStock;
                prod.stock_quantity = nextStock;
            }
        });
    }

    if ((saleEntry.paymentMethod === 'Credit' || saleEntry.paymentmethod === 'Credit') && saleEntry.customerId) {
        const cust = state.customers.find((c) => String(c.id) === String(saleEntry.customerId));
        if (cust) {
            cust.credit_balance =
                Number(cust.credit_balance || 0) +
                Number(saleEntry.totalAmount || saleEntry.totalamount || 0);
            cust.lastOrderDate = newSale.saleTimestamp;
        }
    }

    return newSale;
}

export function recordDemoRepayment(customerId, amount) {
    const state = getDemoSessionState();
    const cust = state.customers.find((c) => String(c.id) === String(customerId));
    if (cust) {
        cust.credit_balance = Math.max(0, Number(cust.credit_balance || 0) - Number(amount || 0));
    }
    return cust;
}