// src/utils/activateDemoSession.js
import {
    DEMO_USER,
    DEMO_PRODUCTS_CATALOG,
    buildDemoCustomers,
    buildDemoSales,
    buildDemoExpenses,
    buildDemoScannedLogs
} from './demoMockData';

export function activateDemoSession({ setUser, queryClient, addToast }) {
    const customers = buildDemoCustomers();
    const sales = buildDemoSales();
    const expenses = buildDemoExpenses();
    const scannedLogs = buildDemoScannedLogs();

    setUser?.(DEMO_USER);

    if (queryClient) {
        queryClient.setQueryData(['products'], DEMO_PRODUCTS_CATALOG);
        queryClient.setQueryData(['customers'], customers);
        queryClient.setQueryData(['sales'], sales);
        queryClient.setQueryData(['expenses'], expenses);
        queryClient.setQueryData(['scanned-sales-logs'], scannedLogs);
    }

    addToast?.({
        title: 'Demo Operation Loaded',
        description: 'Sample Seaside WRS orders, customers, inventory, and expenses are active.',
        variant: 'success'
    });
}