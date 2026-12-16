// src/utils/demoMockData.js
import { format, subDays, subHours } from 'date-fns';

export const DEMO_USER = {
    id: 'demo-user',
    name: 'Demo User',
    username: 'demo.admin',
    email: 'demo@gmail.com',
    role: { name: 'Admin' },
    isAdmin: true,
    isDemo: true,
    store_id: 1,
    color: '#8DB600'
};

export const DEMO_PRODUCTS_CATALOG = [
    {
        id: 101,
        name: 'Purified Water Refill (20L / 5-Gal)',
        category: 'Refills/Services',
        price: 25,
        cost: 6,
        stock: 0,
        stock_quantity: 0,
        minStock: 0,
        track_stock: false,
        barcode: '890100100001',
        icon_3d_key: 'refill-25',
        image_url: '3d:refill-25',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 102,
        name: 'Alkaline Mineral Refill (20L / 5-Gal)',
        category: 'Refills/Services',
        price: 30,
        cost: 8,
        stock: 0,
        stock_quantity: 0,
        minStock: 0,
        track_stock: false,
        barcode: '890100100002',
        icon_3d_key: 'refill-30',
        image_url: '3d:refill-30',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 103,
        name: 'Slim Gallon Container w/ Faucet (20L)',
        category: 'Containers',
        price: 260,
        cost: 165,
        stock: 42,
        stock_quantity: 42,
        minStock: 15,
        track_stock: true,
        barcode: '890100100003',
        icon_3d_key: 'slim-jug',
        image_url: '3d:slim-jug',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 104,
        name: 'Round Polycarbonate Carboy (20L)',
        category: 'Containers',
        price: 280,
        cost: 180,
        stock: 29,
        stock_quantity: 29,
        minStock: 12,
        track_stock: true,
        barcode: '890100100004',
        icon_3d_key: 'round-jug',
        image_url: '3d:round-jug',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 105,
        name: 'Bottled Water 500mL (Case of 24)',
        category: 'Bottled Water',
        price: 180,
        cost: 115,
        stock: 18,
        stock_quantity: 18,
        minStock: 10,
        track_stock: true,
        barcode: '890100100005',
        icon_3d_key: 'case-24',
        image_url: '3d:case-24',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 106,
        name: 'Bottled Water 500mL (Single)',
        category: 'Bottled Water',
        price: 10,
        cost: 5,
        stock: 96,
        stock_quantity: 96,
        minStock: 24,
        track_stock: true,
        barcode: '890100100006',
        parent_product_id: 105,
        conversion_rate: 24,
        icon_3d_key: 'bottle-500',
        image_url: '3d:bottle-500',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 107,
        name: 'Purified Tube Ice (5kg Bag)',
        category: 'Ice Cubes/Tubes',
        price: 35,
        cost: 14,
        stock: 64,
        stock_quantity: 64,
        minStock: 20,
        track_stock: true,
        barcode: '890100100007',
        icon_3d_key: 'tube-ice',
        image_url: '3d:tube-ice',
        is_hidden: false,
        updated_at: new Date().toISOString()
    },
    {
        id: 108,
        name: 'Dispenser Faucet & Silicone Seal Kit',
        category: 'Accessories',
        price: 65,
        cost: 28,
        stock: 7,
        stock_quantity: 7,
        minStock: 10,
        track_stock: true,
        barcode: '890100100008',
        icon_3d_key: 'faucet-kit',
        image_url: '3d:faucet-kit',
        is_hidden: false,
        updated_at: new Date().toISOString()
    }
];

export function buildDemoCustomers() {
    const now = Date.now();
    return [
        {
            id: 201,
            name: 'Aling Rosa Eatery',
            phone: '0917 812 3401',
            email: 'rosa.eatery@example.ph',
            address: 'Purok 2, Brgy. Laois (Near Public Market)',
            credit_balance: 450,
            utangApprovedAt: subDays(new Date(now), 2).toISOString(),
            utangApprovedBy: 'Demo User',
            dateAdded: subDays(new Date(now), 45).toISOString(),
            lastOrderDate: subHours(new Date(now), 2).toISOString(),
            users: { name: 'Demo User', color: '#8DB600' }
        },
        {
            id: 202,
            name: 'Marco Villanueva',
            phone: '0918 554 9021',
            email: null,
            address: 'Sitio Centro, Brgy. Dulacac',
            credit_balance: 0,
            dateAdded: subDays(new Date(now), 38).toISOString(),
            lastOrderDate: subHours(new Date(now), 4).toISOString(),
            users: { name: 'Demo Cashier', color: '#3B82F6' }
        },
        {
            id: 203,
            name: 'Laois Sunrise Bakery',
            phone: '0927 640 1188',
            email: 'sunrise.bakery@example.ph',
            address: 'National Highway, Brgy. Laois',
            credit_balance: 780,
            utangApprovedAt: subDays(new Date(now), 4).toISOString(),
            utangApprovedBy: 'Demo User',
            dateAdded: subDays(new Date(now), 60).toISOString(),
            lastOrderDate: subDays(new Date(now), 1).toISOString(),
            users: { name: 'Demo User', color: '#8DB600' }
        },
        {
            id: 204,
            name: 'Clarissa Mendoza',
            phone: '0995 310 7742',
            email: null,
            address: 'Purok 5, Brgy. Poblacion',
            credit_balance: 0,
            dateAdded: subDays(new Date(now), 27).toISOString(),
            lastOrderDate: subDays(new Date(now), 1).toISOString(),
            users: { name: 'Demo Cashier', color: '#3B82F6' }
        },
        {
            id: 205,
            name: 'Ramon & Tessa Clinic',
            phone: '0917 492 6610',
            email: 'rt.clinic@example.ph',
            address: '2nd Floor, RHU Road, Labrador',
            credit_balance: 325,
            utangApprovedAt: subDays(new Date(now), 1).toISOString(),
            utangApprovedBy: 'Demo User',
            dateAdded: subDays(new Date(now), 52).toISOString(),
            lastOrderDate: subDays(new Date(now), 2).toISOString(),
            users: { name: 'Demo User', color: '#8DB600' }
        },
        {
            id: 206,
            name: 'Joel Bautista',
            phone: '0908 771 2093',
            email: null,
            address: 'Purok 1, Brgy. Uyong',
            credit_balance: 0,
            dateAdded: subDays(new Date(now), 19).toISOString(),
            lastOrderDate: subDays(new Date(now), 3).toISOString(),
            users: { name: 'Demo Cashier', color: '#3B82F6' }
        },
        {
            id: 207,
            name: 'Golden Coast Hardware',
            phone: '0919 884 5120',
            email: 'goldencoast.hw@example.ph',
            address: 'Coastal Road, Labrador',
            credit_balance: 0,
            dateAdded: subDays(new Date(now), 33).toISOString(),
            lastOrderDate: subDays(new Date(now), 4).toISOString(),
            users: { name: 'Demo User', color: '#8DB600' }
        },
        {
            id: 208,
            name: 'Elena Soriano',
            phone: '0928 412 8890',
            email: null,
            address: 'Purok 4, Brgy. Bongalon',
            credit_balance: 150,
            utangApprovedAt: subDays(new Date(now), 5).toISOString(),
            utangApprovedBy: 'Demo Cashier',
            dateAdded: subDays(new Date(now), 21).toISOString(),
            lastOrderDate: subDays(new Date(now), 5).toISOString(),
            users: { name: 'Demo Cashier', color: '#3B82F6' }
        }
    ];
}

export function buildDemoSales() {
    const now = new Date();
    const entries = [
        { offsetHours: 1, customer: 'Aling Rosa Eatery', item: 'Purified Water Refill (20L / 5-Gal)', qty: 18, price: 25, method: 'Credit', status: 'Unpaid' },
        { offsetHours: 2, customer: 'Marco Villanueva', item: 'Alkaline Mineral Refill (20L / 5-Gal)', qty: 8, price: 30, method: 'Cash', status: 'Completed' },
        { offsetHours: 3, customer: 'Walk-in Customer', item: 'Purified Tube Ice (5kg Bag)', qty: 12, price: 35, method: 'Cash', status: 'Completed' },
        { offsetHours: 4, customer: 'Clarissa Mendoza', item: 'Slim Gallon Container w/ Faucet (20L)', qty: 2, price: 260, method: 'GCash', status: 'Completed' },
        { offsetHours: 24, customer: 'Laois Sunrise Bakery', item: 'Purified Water Refill (20L / 5-Gal)', qty: 26, price: 25, method: 'Credit', status: 'Unpaid' },
        { offsetHours: 28, customer: 'Ramon & Tessa Clinic', item: 'Alkaline Mineral Refill (20L / 5-Gal)', qty: 10, price: 30, method: 'Cash', status: 'Completed' },
        { offsetHours: 48, customer: 'Joel Bautista', item: 'Bottled Water 500mL (Case of 24)', qty: 4, price: 180, method: 'Cash', status: 'Completed' },
        { offsetHours: 72, customer: 'Golden Coast Hardware', item: 'Purified Water Refill (20L / 5-Gal)', qty: 16, price: 25, method: 'GCash', status: 'Completed' },
        { offsetHours: 96, customer: 'Elena Soriano', item: 'Alkaline Mineral Refill (20L / 5-Gal)', qty: 5, price: 30, method: 'Credit', status: 'Unpaid' },
        { offsetHours: 120, customer: 'Marco Villanueva', item: 'Purified Water Refill (20L / 5-Gal)', qty: 14, price: 25, method: 'Cash', status: 'Completed' }
    ];

    return entries.map((e, idx) => {
        const ts = subHours(now, e.offsetHours).toISOString();
        const total = e.qty * e.price;
        return {
            id: 9000 + idx,
            customerName: e.customer,
            customername: e.customer,
            totalAmount: total,
            totalamount: total,
            paymentMethod: e.method,
            paymentmethod: e.method,
            status: e.status,
            saleTimestamp: ts,
            saletimestamp: ts,
            createdBy: idx % 2 === 0 ? 'Demo User' : 'Demo Cashier',
            items: [
                {
                    product_name: e.item,
                    quantity: e.qty,
                    price_at_sale: e.price,
                    subtotal: total
                }
            ]
        };
    });
}

export function buildDemoExpenses() {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const yesterdayStr = format(subDays(now, 1), 'yyyy-MM-dd');
    const twoDaysAgoStr = format(subDays(now, 2), 'yyyy-MM-dd');

    return [
        {
            id: 501,
            category: 'Electricity',
            description: 'RO Plant & Ice Maker Power Allocation',
            amount: 420,
            expense_date: `${todayStr}T09:00:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 502,
            category: 'Fuel & Delivery',
            description: 'Multicab Delivery Route Fuel (Laois & Dulacac)',
            amount: 350,
            expense_date: `${todayStr}T11:30:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 503,
            category: 'Supplies',
            description: 'Tamper-Evident Jug Caps & Sanitizer Solution',
            amount: 680,
            expense_date: `${yesterdayStr}T14:15:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 504,
            category: 'Salary',
            employee_name: 'Demo Cashier',
            description: 'Daily Station & Delivery Crew Allowance',
            amount: 550,
            expense_date: `${twoDaysAgoStr}T17:00:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        }
    ];
}

export function buildDemoScannedLogs() {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const yesterdayStr = format(subDays(now, 1), 'yyyy-MM-dd');

    return [
        {
            id: 701,
            image_url: '/seaside.png',
            delivery_date: todayStr,
            items_count: 3,
            total_amount: 840,
            scanned_by_name: 'Demo User',
            created_at: subHours(now, 3).toISOString(),
            items_snapshot: [
                { customer_name: 'Aling Rosa Eatery', product_name: 'Purified Water Refill (20L / 5-Gal)', quantity: 18, unit_price: 25, total_amount: 450, payment_method: 'Credit' },
                { customer_name: 'Marco Villanueva', product_name: 'Alkaline Mineral Refill (20L / 5-Gal)', quantity: 8, unit_price: 30, total_amount: 240, payment_method: 'Cash' },
                { customer_name: 'Walk-in Customer', product_name: 'Purified Water Refill (20L / 5-Gal)', quantity: 6, unit_price: 25, total_amount: 150, payment_method: 'Cash' }
            ]
        },
        {
            id: 702,
            image_url: '/seaside.png',
            delivery_date: yesterdayStr,
            items_count: 2,
            total_amount: 950,
            scanned_by_name: 'Demo Cashier',
            created_at: subDays(now, 1).toISOString(),
            items_snapshot: [
                { customer_name: 'Laois Sunrise Bakery', product_name: 'Purified Water Refill (20L / 5-Gal)', quantity: 26, unit_price: 25, total_amount: 650, payment_method: 'Credit' },
                { customer_name: 'Ramon & Tessa Clinic', product_name: 'Alkaline Mineral Refill (20L / 5-Gal)', quantity: 10, unit_price: 30, total_amount: 300, payment_method: 'Cash' }
            ]
        }
    ];
}