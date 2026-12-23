// src/constants/storePermissions.js
export const STORES_KEY = ['saas-stores'];
export const DEMO_STORE_ID = 900001;

export const FREE_TIER_DAILY_SCAN_LIMIT = 1;
export const PAID_TIER_DAILY_SCAN_LIMIT = 100;

export const SAFE_STORE_USER_COLUMNS =
    'id, store_id, name, email, phone, isadmin, is_approved, category_id, color, dateadded';

export const STORE_PAGE_CATALOG = [
    // Core Overview
    { path: '/dashboard', label: 'Dashboard', group: 'Overview' },

    // Sales & Operations
    { path: '/pos', label: 'POS Terminal', group: 'Sales & Operations', required: true },
    { path: '/history', label: 'Sale History', group: 'Sales & Operations' },
    { path: '/scanned-logs', label: 'Scanned Logs', group: 'Sales & Operations' },
    { path: '/customer-management', label: 'Customers', group: 'Sales & Operations' },
    { path: '/maintenance', label: 'Maintenance', group: 'Sales & Operations' },

    // Catalog & Inventory
    { path: '/product-management', label: 'Products', group: 'Catalog & Inventory' },
    { path: '/inventory', label: 'Inventory', group: 'Catalog & Inventory' },
    {
        path: '/gallery-management',
        label: 'Gallery',
        group: 'Catalog & Inventory',
        adminOnly: true,
        hideInDemo: true,
    },

    // Finance & Analytics
    { path: '/expenses', label: 'Expenses', group: 'Finance & Analytics' },
    {
        path: '/salary-monitoring',
        label: 'Salary Monitoring',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    {
        path: '/debt-management',
        label: 'Debt Management',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    { path: '/incentives', label: 'Incentives', group: 'Finance & Analytics' },
    {
        path: '/report',
        label: 'Sales Reports',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    {
        path: '/mock-sales-report',
        label: 'Mock Sales',
        group: 'Finance & Analytics',
        adminOnly: true,
    },
    { path: '/refill-game', label: 'Refill Simulator', group: 'Finance & Analytics' },

    // Administration & Content
    { path: '/about', label: 'About Storefront', group: 'Administration & Content' },
    {
        path: '/user-management',
        label: 'Users & Staff',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/admin/user-approvals',
        label: 'Staff Approvals',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/article-management',
        label: 'Resource Articles',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/activity-logs',
        label: 'Activity Logs',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/settings',
        label: 'Page Settings',
        group: 'Administration & Content',
        adminOnly: true,
    },
    {
        path: '/Messages',
        label: 'Customer Messages',
        group: 'Administration & Content',
        adminOnly: true,
    },
];

export const ALL_STORE_PAGE_PATHS = STORE_PAGE_CATALOG.map((p) => p.path);

// Deserving Free Tier: POS Terminal, Sale History, Customers, Products & Expenses (5 pages)
export const FREE_TIER_ALLOWED_PATHS = [
    '/pos',
    '/history',
    '/customer-management',
    '/product-management',
    '/expenses',
];

export const STORE_PAGE_PRESETS = {
    free: {
        label: 'Free Tier',
        description: '1 scan/day • POS, Sale History, Customers, Products & Expenses',
        tier: 'free',
        dailyScanLimit: FREE_TIER_DAILY_SCAN_LIMIT,
        paths: FREE_TIER_ALLOWED_PATHS,
    },
    starter: {
        label: 'Starter POS',
        description: 'Essential counter & delivery operations',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: [
            '/pos',
            '/history',
            '/customer-management',
            '/product-management',
            '/inventory',
            '/expenses',
            '/settings',
        ],
    },
    standard: {
        label: 'Standard Operations',
        description: 'POS + Analytics, Debts, Maintenance & Staff',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: [
            '/dashboard',
            '/pos',
            '/history',
            '/scanned-logs',
            '/customer-management',
            '/maintenance',
            '/product-management',
            '/inventory',
            '/expenses',
            '/salary-monitoring',
            '/debt-management',
            '/report',
            '/about',
            '/user-management',
            '/admin/user-approvals',
            '/activity-logs',
            '/settings',
            '/Messages',
        ],
    },
    full: {
        label: 'Full Suite',
        description: 'All GoodLedger modules unlocked',
        tier: 'paid',
        dailyScanLimit: PAID_TIER_DAILY_SCAN_LIMIT,
        paths: ALL_STORE_PAGE_PATHS,
    },
};

export const KNOWN_CATALOG_LOWER = new Set(
    STORE_PAGE_CATALOG.map((p) => p.path.toLowerCase())
);