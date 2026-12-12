// src/lib/demoSandbox.js
import { useStore } from '../store/useStore';

export const DEMO_STORE_ID = 900001;
export const DEMO_STORE_SLUG = 'demo-station';

const DEMO_EMAILS = new Set(['demo@gmail.com', 'demo@goodledger.app']);

const ALL_DEMO_ALLOWED_PAGES = [
    '/dashboard',
    '/pos',
    '/inventory',
    '/report',
    '/user-management',
    '/product-management',
    '/customer-management',
    '/gallery-management',
    '/article-management',
    '/settings',
    '/history',
    '/scanned-logs',
    '/expenses',
    '/salary-monitoring',
    '/debt-management',
    '/incentives',
    '/maintenance',
    '/activity-logs',
    '/refill-game',
];

let lastToastTimestamp = 0;

export function isDemoCredentials(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    return DEMO_EMAILS.has(cleanEmail) && password === 'demodemo';
}

export function createDemoUserPayload() {
    return {
        id: 'demo-sandbox-user',
        name: 'Demo User',
        email: 'demo@goodledger.app',
        phone: '+639000000000',
        role: 'Admin',
        isadmin: true,
        isAdmin: true,
        is_approved: true,
        isDemo: true,
        color: '#6ABF45',
        store_id: DEMO_STORE_ID,
        store_name: 'GoodLedger Demo Station',
    };
}

export function isDemoSessionActive() {
    const currentUser = useStore.getState()?.user;
    return Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
}

export function notifyDemoBlocked(
    description = 'No transactions, edits, or processes are recorded in Demo Mode.'
) {
    const now = Date.now();
    if (now - lastToastTimestamp < 1200) return;
    lastToastTimestamp = now;

    const addToast = useStore.getState()?.addToast;
    if (typeof addToast === 'function') {
        setTimeout(() => {
            addToast({
                title: 'Demo Mode — Read-Only',
                description,
                variant: 'warning',
            });
        }, 0);
    }
}

function isoMinutesAgo(mins) {
    return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

function buildSyntheticTables() {
    const nowIso = isoMinutesAgo(5);
    const sale1Iso = isoMinutesAgo(22);
    const sale2Iso = isoMinutesAgo(68);
    const sale3Iso = isoMinutesAgo(145);
    const yesterdayIso = isoMinutesAgo(60 * 22);

    const categories = [
        { id: 9101, store_id: DEMO_STORE_ID, name: 'Refills/Services' },
        { id: 9102, store_id: DEMO_STORE_ID, name: 'Ice Cubes/Tubes' },
        { id: 9103, store_id: DEMO_STORE_ID, name: 'Bottled Water' },
        { id: 9104, store_id: DEMO_STORE_ID, name: 'Containers' },
    ];

    const products = [
        {
            id: 9201,
            store_id: DEMO_STORE_ID,
            name: 'Refill-Walk-in(20)',
            category: 'Refills/Services',
            category_id: 9101,
            categories: categories[0],
            price: 20,
            cost: 4,
            stock: null,
            quantity: null,
            track_stock: false,
            is_service: true,
            is_active: true,
            hotkey: '1',
            barcode: 'DEMO-RFL-20',
            sku: 'DEMO-RFL-20',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9202,
            store_id: DEMO_STORE_ID,
            name: 'Refill(25)',
            category: 'Refills/Services',
            category_id: 9101,
            categories: categories[0],
            price: 25,
            cost: 5,
            stock: null,
            quantity: null,
            track_stock: false,
            is_service: true,
            is_active: true,
            hotkey: '2',
            barcode: 'DEMO-RFL-25',
            sku: 'DEMO-RFL-25',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9203,
            store_id: DEMO_STORE_ID,
            name: 'Refill(30)',
            category: 'Refills/Services',
            category_id: 9101,
            categories: categories[0],
            price: 30,
            cost: 6,
            stock: null,
            quantity: null,
            track_stock: false,
            is_service: true,
            is_active: true,
            hotkey: '3',
            barcode: 'DEMO-RFL-30',
            sku: 'DEMO-RFL-30',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9204,
            store_id: DEMO_STORE_ID,
            name: 'Ice Tubes',
            category: 'Ice Cubes/Tubes',
            category_id: 9102,
            categories: categories[1],
            price: 20,
            cost: 8,
            stock: 120,
            quantity: 120,
            low_stock_threshold: 20,
            min_stock: 20,
            track_stock: true,
            is_service: false,
            is_active: true,
            barcode: 'DEMO-ICE-01',
            sku: 'DEMO-ICE-01',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9205,
            store_id: DEMO_STORE_ID,
            name: 'Pet Bottles',
            category: 'Bottled Water',
            category_id: 9103,
            categories: categories[2],
            price: 10,
            cost: 4,
            stock: 240,
            quantity: 240,
            low_stock_threshold: 30,
            min_stock: 30,
            track_stock: true,
            is_service: false,
            is_active: true,
            barcode: 'DEMO-PET-500',
            sku: 'DEMO-PET-500',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9206,
            store_id: DEMO_STORE_ID,
            name: 'Container (Slim)',
            category: 'Containers',
            category_id: 9104,
            categories: categories[3],
            price: 200,
            cost: 135,
            stock: 18,
            quantity: 18,
            low_stock_threshold: 5,
            min_stock: 5,
            track_stock: true,
            is_service: false,
            is_active: true,
            barcode: 'DEMO-CNT-SLM',
            sku: 'DEMO-CNT-SLM',
            image_url: null,
            created_at: yesterdayIso,
        },
        {
            id: 9207,
            store_id: DEMO_STORE_ID,
            name: 'Container (Round)',
            category: 'Containers',
            category_id: 9104,
            categories: categories[3],
            price: 200,
            cost: 135,
            stock: 14,
            quantity: 14,
            low_stock_threshold: 5,
            min_stock: 5,
            track_stock: true,
            is_service: false,
            is_active: true,
            barcode: 'DEMO-CNT-RND',
            sku: 'DEMO-CNT-RND',
            image_url: null,
            created_at: yesterdayIso,
        },
    ];

    const customers = [
        {
            id: 9301,
            store_id: DEMO_STORE_ID,
            name: 'Sunrise Eatery (Demo)',
            phone: '0900-000-0101',
            contact_number: '0900-000-0101',
            email: 'sunrise.demo@goodledger.app',
            address: '12 Sample Market Rd (Demo)',
            landmark: 'Across Sample Plaza Arch',
            balance: 250,
            debt: 250,
            total_debt: 250,
            borrowed_slim: 4,
            borrowed_round: 6,
            notes: 'Synthetic demo customer account',
            created_at: yesterdayIso,
        },
        {
            id: 9302,
            store_id: DEMO_STORE_ID,
            name: 'Greenleaf Bakery (Demo)',
            phone: '0900-000-0102',
            contact_number: '0900-000-0102',
            email: 'bakery.demo@goodledger.app',
            address: '45 Sandbox Ave (Demo)',
            landmark: 'Beside Sample Civic Hall',
            balance: 0,
            debt: 0,
            total_debt: 0,
            borrowed_slim: 3,
            borrowed_round: 0,
            notes: 'Synthetic demo customer account',
            created_at: yesterdayIso,
        },
        {
            id: 9303,
            store_id: DEMO_STORE_ID,
            name: 'Casa Verde Residences (Demo)',
            phone: '0900-000-0103',
            contact_number: '0900-000-0103',
            email: 'casaverde.demo@goodledger.app',
            address: 'Blk 4 Lot 8 Sample Subd. (Demo)',
            landmark: 'Near Guardhouse Gate 2',
            balance: 150,
            debt: 150,
            total_debt: 150,
            borrowed_slim: 5,
            borrowed_round: 0,
            notes: 'Synthetic demo customer account',
            created_at: yesterdayIso,
        },
    ];

    const users = [
        {
            id: 9401,
            store_id: DEMO_STORE_ID,
            name: 'Demo Admin (Sandbox)',
            email: 'demo@goodledger.app',
            phone: '+639000000001',
            role: 'Admin',
            isadmin: true,
            is_approved: true,
            category_id: 1,
            color: '#6ABF45',
            daily_rate: 550,
            per_jug_rate: 0,
            dateadded: yesterdayIso,
            created_at: yesterdayIso,
        },
        {
            id: 9402,
            store_id: DEMO_STORE_ID,
            name: 'Sample Delivery Rider (Demo)',
            email: 'rider.demo@goodledger.app',
            phone: '+639000000002',
            role: 'Staff',
            isadmin: false,
            is_approved: true,
            category_id: 2,
            color: '#06B6D4',
            daily_rate: 450,
            per_jug_rate: 3,
            dateadded: yesterdayIso,
            created_at: yesterdayIso,
        },
    ];

    const saleItems1 = [
        {
            id: 9511,
            sale_id: 9501,
            store_id: DEMO_STORE_ID,
            product_id: 9203,
            product_name: 'Refill(30)',
            name: 'Refill(30)',
            quantity: 10,
            price: 30,
            subtotal: 300,
        },
    ];
    const saleItems2 = [
        {
            id: 9512,
            sale_id: 9502,
            store_id: DEMO_STORE_ID,
            product_id: 9201,
            product_name: 'Refill-Walk-in(20)',
            name: 'Refill-Walk-in(20)',
            quantity: 6,
            price: 20,
            subtotal: 120,
        },
    ];
    const saleItems3 = [
        {
            id: 9513,
            sale_id: 9503,
            store_id: DEMO_STORE_ID,
            product_id: 9202,
            product_name: 'Refill(25)',
            name: 'Refill(25)',
            quantity: 10,
            price: 25,
            subtotal: 250,
        },
    ];

    const sales = [
        {
            id: 9501,
            store_id: DEMO_STORE_ID,
            receipt_number: 'DEMO-0103',
            customer_id: 9302,
            customer_name: 'Greenleaf Bakery (Demo)',
            customers: customers[1],
            user_id: 9401,
            cashier_name: 'Demo User',
            users: users[0],
            subtotal: 300,
            discount: 0,
            tax: 0,
            total: 300,
            total_amount: 300,
            amount_paid: 300,
            change: 0,
            payment_method: 'Cash',
            status: 'completed',
            sale_items: saleItems1,
            items: saleItems1,
            date: sale1Iso,
            created_at: sale1Iso,
        },
        {
            id: 9502,
            store_id: DEMO_STORE_ID,
            receipt_number: 'DEMO-0102',
            customer_id: null,
            customer_name: 'Walk-in Customer (Demo)',
            customers: null,
            user_id: 9401,
            cashier_name: 'Demo User',
            users: users[0],
            subtotal: 120,
            discount: 0,
            tax: 0,
            total: 120,
            total_amount: 120,
            amount_paid: 120,
            change: 0,
            payment_method: 'GCash',
            status: 'completed',
            sale_items: saleItems2,
            items: saleItems2,
            date: sale2Iso,
            created_at: sale2Iso,
        },
        {
            id: 9503,
            store_id: DEMO_STORE_ID,
            receipt_number: 'DEMO-0101',
            customer_id: 9301,
            customer_name: 'Sunrise Eatery (Demo)',
            customers: customers[0],
            user_id: 9402,
            cashier_name: 'Sample Delivery Rider (Demo)',
            users: users[1],
            subtotal: 250,
            discount: 0,
            tax: 0,
            total: 250,
            total_amount: 250,
            amount_paid: 0,
            change: 0,
            payment_method: 'Utang',
            status: 'completed',
            sale_items: saleItems3,
            items: saleItems3,
            date: sale3Iso,
            created_at: sale3Iso,
        },
    ];

    const expenses = [
        {
            id: 9601,
            store_id: DEMO_STORE_ID,
            category: 'Supplies',
            description: 'Heat Seal & Sanitary Cap Liners (Demo Sample)',
            amount: 180,
            recorded_by: 'Demo User',
            date: sale2Iso,
            created_at: sale2Iso,
        },
        {
            id: 9602,
            store_id: DEMO_STORE_ID,
            category: 'Delivery Fuel',
            description: 'Delivery Fleet Route Fuel (Demo Sample)',
            amount: 150,
            recorded_by: 'Demo User',
            date: sale3Iso,
            created_at: sale3Iso,
        },
    ];

    const debts = [
        {
            id: 9701,
            store_id: DEMO_STORE_ID,
            customer_id: 9301,
            customer_name: 'Sunrise Eatery (Demo)',
            customers: customers[0],
            amount: 250,
            remaining_amount: 250,
            balance: 250,
            status: 'unpaid',
            description: '10 × Refill(25) Delivery (Demo Sample)',
            created_at: sale3Iso,
        },
        {
            id: 9702,
            store_id: DEMO_STORE_ID,
            customer_id: 9303,
            customer_name: 'Casa Verde Residences (Demo)',
            customers: customers[2],
            amount: 150,
            remaining_amount: 150,
            balance: 150,
            status: 'unpaid',
            description: '5 × Refill(30) Delivery (Demo Sample)',
            created_at: yesterdayIso,
        },
    ];

    const stores = [
        {
            id: DEMO_STORE_ID,
            name: 'GoodLedger Demo Station',
            slug: DEMO_STORE_SLUG,
            is_active: true,
            subscription_tier: 'growth',
            daily_scan_limit: 100,
            allowed_pages: ALL_DEMO_ALLOWED_PAGES,
            address: '100 Sandbox Ave, Sample District (Demo)',
            logo_url: '/logo-square.png',
            branding: {
                primaryColor: '#6ABF45',
                operatingHours: 'Monday - Saturday: 8:00 AM - 5:00 PM',
                facebookUrl: '',
            },
            created_at: yesterdayIso,
        },
    ];

    const businessSettings = [
        {
            id: 9001,
            store_id: DEMO_STORE_ID,
            business_name: 'GoodLedger Demo Station',
            email: 'demo@goodledger.app',
            contact_number: '0900-000-0000',
            physical_address: '100 Sandbox Ave, Sample District (Demo)',
            business_hours: 'Monday - Saturday: 8:00 AM - 5:00 PM',
            facebook_link: '',
            logo_url: '/logo-square.png',
            brand_color: '#6ABF45',
            tds_reading: '002 PPM',
            jug_price_range: '₱20-₱30 / Jug',
            hero_tagline: 'Read-Only Interactive Sandbox',
            receipt_footer: 'DEMO SANDBOX — NO REAL TRANSACTION RECORDED',
            tax_rate: 0,
        },
    ];

    const shifts = [
        {
            id: 9801,
            store_id: DEMO_STORE_ID,
            user_id: 9401,
            cashier_name: 'Demo User',
            opening_cash: 1000,
            starting_cash: 1000,
            expected_cash: 1300,
            closing_cash: null,
            status: 'open',
            opened_at: sale3Iso,
            created_at: sale3Iso,
            closed_at: null,
        },
    ];

    const activityLogs = [
        {
            id: 9901,
            store_id: DEMO_STORE_ID,
            user_id: 9401,
            user_name: 'Demo User',
            action: 'INFO',
            entity_type: 'DEMO_SANDBOX',
            description: 'Interactive Demo Sandbox initialized with synthetic data (read-only).',
            created_at: nowIso,
        },
    ];

    return {
        stores,
        business_settings: businessSettings,
        categories,
        product_categories: categories,
        user_categories: [
            { id: 1, name: 'Administrator' },
            { id: 2, name: 'Delivery & Counter Staff' },
        ],
        products,
        customers,
        users,
        sales,
        orders: sales,
        transactions: sales,
        sale_items: [...saleItems1, ...saleItems2, ...saleItems3],
        expenses,
        debts,
        customer_debts: debts,
        utang_logs: debts,
        shifts,
        cash_drawer: shifts,
        drawer_sessions: shifts,
        activity_logs: activityLogs,
        // Explicitly empty sensitive / tenant-private tables
        scanned_logs: [],
        ai_scan_logs: [],
        scan_usage: [],
        contact_messages: [],
        admin_notifications: [],
        notes: [],
        scheduled_floaters: [],
    };
}

function matchesPostgrestCondition(cellValue, rawExpr) {
    const expr = String(rawExpr || '');

    if (expr === 'is.null') return cellValue === null || cellValue === undefined;
    if (expr === 'not.is.null') return cellValue !== null && cellValue !== undefined;
    if (expr === 'is.true' || expr === 'eq.true') return Boolean(cellValue) === true;
    if (expr === 'is.false' || expr === 'eq.false') return Boolean(cellValue) === false;

    if (expr.startsWith('eq.')) {
        const target = expr.slice(3);
        if (cellValue === null || cellValue === undefined) return false;
        return String(cellValue) === target;
    }

    if (expr.startsWith('neq.')) {
        const target = expr.slice(4);
        return String(cellValue ?? '') !== target;
    }

    if (expr.startsWith('ilike.') || expr.startsWith('like.')) {
        const isIlike = expr.startsWith('ilike.');
        const pattern = expr.slice(isIlike ? 6 : 5);
        const escaped = pattern
            .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
            .replace(/[%*]/g, '.*');
        const regex = new RegExp(`^${escaped}$`, isIlike ? 'i' : '');
        return regex.test(String(cellValue ?? ''));
    }

    if (expr.startsWith('in.(') && expr.endsWith(')')) {
        const inner = expr.slice(4, -1);
        const items = inner
            .split(',')
            .map((s) => s.trim().replace(/^["']|["']$/g, ''));
        return items.includes(String(cellValue ?? ''));
    }

    const cmpMatch = expr.match(/^(gte|gt|lte|lt)\.(.+)$/);
    if (cmpMatch) {
        const [, op, rawTarget] = cmpMatch;
        if (cellValue === null || cellValue === undefined) return false;

        const numA = Number(cellValue);
        const numB = Number(rawTarget);
        let a = numA;
        let b = numB;

        if (Number.isNaN(numA) || Number.isNaN(numB)) {
            const dateA = Date.parse(String(cellValue));
            const dateB = Date.parse(String(rawTarget));
            if (!Number.isNaN(dateA) && !Number.isNaN(dateB)) {
                a = dateA;
                b = dateB;
            } else {
                a = String(cellValue);
                b = String(rawTarget);
            }
        }

        if (op === 'gte') return a >= b;
        if (op === 'gt') return a > b;
        if (op === 'lte') return a <= b;
        if (op === 'lt') return a < b;
    }

    return true;
}

const RESERVED_QUERY_PARAMS = new Set([
    'select',
    'order',
    'limit',
    'offset',
    'on_conflict',
    'columns',
    'apikey',
]);

function createSandboxRestResponse(urlObj, method, reqHeaders) {
    // Root connectivity probe: HEAD /rest/v1/
    const subPath = urlObj.pathname.replace(/^\/rest\/v1\/?/, '');
    if (!subPath) {
        return new Response(null, { status: 200 });
    }

    // Block all RPC calls (stored procedures)
    if (subPath.startsWith('rpc/')) {
        notifyDemoBlocked('Database procedures and transactions are disabled in Demo Mode.');
        return new Response(
            JSON.stringify({
                code: 'DEMO_READ_ONLY',
                details: null,
                hint: null,
                message: 'Demo Mode is read-only. No processes or transactions are recorded.',
            }),
            {
                status: 403,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            }
        );
    }

    const tableName = decodeURIComponent(subPath.split('/')[0]).toLowerCase();

    // Block every write operation (POST, PATCH, PUT, DELETE) — zero persistence even in memory
    if (method !== 'GET' && method !== 'HEAD') {
        // Silently discard passive audit log writes without spamming toasts
        if (tableName === 'activity_logs') {
            return new Response(JSON.stringify([]), {
                status: 200,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            });
        }

        notifyDemoBlocked();
        return new Response(
            JSON.stringify({
                code: 'DEMO_READ_ONLY',
                details: null,
                hint: null,
                message: 'Demo Mode is read-only. No transactions or changes are recorded.',
            }),
            {
                status: 403,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            }
        );
    }

    const tables = buildSyntheticTables();
    let rows = Array.isArray(tables[tableName]) ? [...tables[tableName]] : [];

    // Apply PostgREST query filters
    for (const [key, value] of urlObj.searchParams.entries()) {
        if (RESERVED_QUERY_PARAMS.has(key)) continue;

        // Keep synthetic demo store isolated regardless of fallback store_id=1 queries
        if (key === 'store_id') continue;

        // On stores table: allow id=eq.1 or id=eq.900001 to resolve the Demo Store, but reject real tenant slugs
        if (tableName === 'stores' && key === 'id') {
            if (value === 'eq.1' || value === `eq.${DEMO_STORE_ID}`) continue;
        }

        if (key === 'or') {
            const inner = value.replace(/^\(|\)$/g, '');
            const clauses = inner.split(',');
            rows = rows.filter((row) =>
                clauses.some((clause) => {
                    const dotIdx = clause.indexOf('.');
                    if (dotIdx <= 0) return true;
                    const col = clause.slice(0, dotIdx);
                    const expr = clause.slice(dotIdx + 1);
                    return matchesPostgrestCondition(row[col], expr);
                })
            );
            continue;
        }

        rows = rows.filter((row) => matchesPostgrestCondition(row[key], value));
    }

    // Apply ordering (?order=created_at.desc)
    const orderParam = urlObj.searchParams.get('order');
    if (orderParam) {
        const firstOrder = orderParam.split(',')[0];
        const [col, dirRaw] = firstOrder.split('.');
        const desc = String(dirRaw || '').toLowerCase() === 'desc';
        if (col) {
            rows.sort((a, b) => {
                const va = a?.[col];
                const vb = b?.[col];
                if (va === vb) return 0;
                if (va === null || va === undefined) return 1;
                if (vb === null || vb === undefined) return -1;
                return (va > vb ? 1 : -1) * (desc ? -1 : 1);
            });
        }
    }

    const totalCount = rows.length;

    // Apply pagination (Range header or ?limit / ?offset)
    let rangeStart = Number(urlObj.searchParams.get('offset') || 0);
    let rangeEnd = rows.length;

    const rangeHeader = reqHeaders.get('range') || reqHeaders.get('Range');
    if (rangeHeader) {
        const m = rangeHeader.match(/(\d+)-(\d+)/);
        if (m) {
            rangeStart = Number(m[1]);
            rangeEnd = Number(m[2]) + 1;
        }
    }

    const limitParam = urlObj.searchParams.get('limit');
    if (limitParam !== null && !Number.isNaN(Number(limitParam))) {
        rangeEnd = Math.min(rangeEnd, rangeStart + Number(limitParam));
    }

    const sliced = rows.slice(rangeStart, rangeEnd);
    const accept = (reqHeaders.get('accept') || '').toLowerCase();
    const wantsSingleObject = accept.includes('application/vnd.pgrst.object+json');

    const contentRange =
        sliced.length > 0
            ? `${rangeStart}-${rangeStart + sliced.length - 1}/${totalCount}`
            : `*/${totalCount}`;

    const responseHeaders = {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Range': contentRange,
    };

    if (method === 'HEAD') {
        return new Response(null, { status: 200, headers: responseHeaders });
    }

    if (wantsSingleObject) {
        if (sliced.length === 0) {
            return new Response(
                JSON.stringify({
                    code: 'PGRST116',
                    details: 'The result contains 0 rows',
                    hint: null,
                    message: 'JSON object requested, multiple (or no) rows returned',
                }),
                { status: 406, headers: responseHeaders }
            );
        }
        return new Response(JSON.stringify(sliced[0]), {
            status: 200,
            headers: responseHeaders,
        });
    }

    return new Response(JSON.stringify(sliced), {
        status: 200,
        headers: responseHeaders,
    });
}

function createNoopRealtimeChannel(topic) {
    const channelStub = {
        topic,
        state: 'closed',
        on() {
            return channelStub;
        },
        subscribe(callback) {
            if (typeof callback === 'function') {
                setTimeout(() => callback('CLOSED'), 0);
            }
            return channelStub;
        },
        unsubscribe() {
            return Promise.resolve('ok');
        },
        send() {
            return Promise.resolve('ok');
        },
        track() {
            return Promise.resolve('ok');
        },
        untrack() {
            return Promise.resolve('ok');
        },
    };
    return channelStub;
}

/**
 * Installs a synchronous client-side Demo Firewall on window.fetch and supabase.channel.
 * Ensures zero Supabase packets or /api/* mutations ever execute while Demo Mode is active.
 */
export function installDemoFirewall(supabaseClient) {
    if (typeof window === 'undefined') return;

    // 1. Guard Supabase Realtime WebSocket channels
    if (supabaseClient && !supabaseClient.__goodledgerDemoChannelGuarded__) {
        supabaseClient.__goodledgerDemoChannelGuarded__ = true;
        if (typeof supabaseClient.channel === 'function') {
            const originalChannel = supabaseClient.channel.bind(supabaseClient);
            supabaseClient.channel = (name, opts) => {
                if (isDemoSessionActive()) {
                    return createNoopRealtimeChannel(name);
                }
                return originalChannel(name, opts);
            };
        }
    }

    // 2. Guard window.fetch before any component useEffect or query runs
    if (window.__GOODLEDGER_DEMO_FIREWALL_INSTALLED__) return;
    window.__GOODLEDGER_DEMO_FIREWALL_INSTALLED__ = true;

    const baseFetch = window.fetch.bind(window);
    const supabaseOrigin = (() => {
        try {
            return process.env.NEXT_PUBLIC_SUPABASE_URL
                ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
                : '';
        } catch {
            return '';
        }
    })();

    window.fetch = async (input, init = {}) => {
        const rawUrl =
            typeof input === 'string'
                ? input
                : input instanceof URL
                    ? input.toString()
                    : input?.url || '';

        const method = String(
            init?.method || (typeof input === 'object' && input?.method) || 'GET'
        ).toUpperCase();

        if (!isDemoSessionActive()) {
            return baseFetch(input, init);
        }

        let urlObj = null;
        try {
            urlObj = new URL(rawUrl, window.location.origin);
        } catch {
            return baseFetch(input, init);
        }

        const isSupabaseRequest =
            (supabaseOrigin && urlObj.origin === supabaseOrigin) ||
            urlObj.hostname.endsWith('.supabase.co') ||
            urlObj.pathname.startsWith('/rest/v1/') ||
            urlObj.pathname.startsWith('/storage/v1/') ||
            urlObj.pathname.startsWith('/functions/v1/');

        if (isSupabaseRequest) {
            if (method === 'OPTIONS') {
                return new Response(null, { status: 200 });
            }

            if (urlObj.pathname.startsWith('/rest/v1')) {
                const mergedHeaders = new Headers(
                    (typeof input === 'object' && input?.headers) || undefined
                );
                if (init?.headers) {
                    new Headers(init.headers).forEach((v, k) => mergedHeaders.set(k, v));
                }
                return createSandboxRestResponse(urlObj, method, mergedHeaders);
            }

            // Block Storage uploads/downloads, Auth mutations, and Edge Functions in Demo Mode
            if (method !== 'GET' && method !== 'HEAD') {
                notifyDemoBlocked('Uploads and cloud functions are disabled in Demo Mode.');
            }
            return new Response(
                JSON.stringify({
                    code: 'DEMO_READ_ONLY',
                    error: 'Demo Mode sandbox blocked external storage/function request.',
                    message: 'Demo Mode is read-only. No files or transactions are recorded.',
                }),
                {
                    status: 403,
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                }
            );
        }

        // Guard same-origin Next.js /api/* endpoints (AI scanner, emails, server mutations)
        const isSameOriginApi =
            urlObj.origin === window.location.origin &&
            urlObj.pathname.startsWith('/api/');

        if (isSameOriginApi) {
            // Allow read-only PWA build version check
            if (urlObj.pathname === '/api/version' && method === 'GET') {
                return baseFetch(input, init);
            }

            notifyDemoBlocked('Server processes, AI scans, and transactions are disabled in Demo Mode.');
            return new Response(
                JSON.stringify({
                    status: 'DEMO_BLOCKED',
                    error: 'Demo Mode is read-only. No processes or transactions are recorded.',
                    message: 'Demo Mode is read-only. No processes or transactions are recorded.',
                }),
                {
                    status: 403,
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                }
            );
        }

        return baseFetch(input, init);
    };
}

/**
 * Purges cached React Query data and closes active Supabase Realtime sockets
 * whenever transitioning into or out of Demo Mode.
 */
export function resetDemoEnvironment(queryClient, supabaseClient) {
    try {
        queryClient?.cancelQueries?.();
        queryClient?.clear?.();
    } catch {
        // Ignore query cache errors
    }

    try {
        supabaseClient?.removeAllChannels?.();
    } catch {
        // Ignore realtime cleanup errors
    }
}