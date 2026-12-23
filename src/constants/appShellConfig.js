// src/constants/appShellConfig.js
export const APPLE_GREEN_HEX = '#6abf45';
export const APPLE_GREEN_RGB = '106, 191, 69';
export const SIDEBAR_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const APP_PAGE_TITLES = {
    '/': 'GoodLedger | Store & Operations Platform',
    '/about': 'About | GoodLedger',
    '/owner/add-store': 'Owner Console | GoodLedger',
    '/register-store': 'Register Store | GoodLedger',
    '/admin/stores': 'Stores Management | GoodLedger',
    '/dashboard': 'Dashboard | GoodLedger',
    '/pos': 'POS | GoodLedger',
    '/inventory': 'Inventory | GoodLedger',
    '/report': 'Reports | GoodLedger',
    '/user-management': 'User Management | GoodLedger',
    '/product-management': 'Product Management | GoodLedger',
    '/customer-management': 'Customer Management | GoodLedger',
    '/gallery-management': 'Gallery Management | GoodLedger',
    '/article-management': 'Article Management | GoodLedger',
    '/settings': 'Settings | GoodLedger',
    '/history': 'History | GoodLedger',
    '/scanned-logs': 'Scanned Logs | GoodLedger',
    '/expenses': 'Expenses | GoodLedger',
    '/salary-monitoring': 'Salary Monitoring | GoodLedger',
    '/debt-management': 'Debt Management | GoodLedger',
    '/incentives': 'Incentives | GoodLedger',
    '/terms': 'Terms of Service | GoodLedger',
    '/privacy': 'Privacy Policy | GoodLedger',
    '/contact': 'Contact Us | GoodLedger',
    '/maintenance': 'Maintenance Tracking | GoodLedger',
    '/activity-logs': 'Activity Logs | GoodLedger',
    '/refill-game': 'Refill Simulator Data | GoodLedger',
};

export const NON_TRANSACTION_QUERY_KEYS = new Set([
    'notes',
    'business-settings',
    'maintenance-alerts',
    'pending-approvals-count',
    'recent-contact-messages-count',
    'activity-logs',
    'refill-game',
    'refill-leaderboard',
]);

export const RELOAD_GUARD_KEY = 'seaside_last_auto_reload_ts';
export const LAST_ACTIVE_STORAGE_KEY = 'seaside_last_active_at';
export const SIDEBAR_COLLAPSED_STORAGE_KEY = 'goodledger_sidebar_collapsed';
export const IDLE_THRESHOLD_MS = 30 * 60 * 1000;

export const isPublicRoute = (pathname) =>
    ['/', '/about', '/register-store', '/terms', '/privacy', '/contact', '/404'].includes(pathname) ||
    pathname.startsWith('/resources');

export const isStandaloneConsoleRoute = (pathname) =>
    ['/owner/add-store', '/register-store'].includes(pathname);