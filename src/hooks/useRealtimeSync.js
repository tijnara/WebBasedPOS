// src/hooks/useRealtimeSync.js
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

const DOMAIN_QUERY_KEYS = {
    sales: [
        ['sales'],
        ['sales-summary'],
        ['daily-sales'],
        ['weekly-growth'],
        ['monthly-growth'],
        ['monthly-performance-comparison'],
        ['dashboard-today-orders-count'],
        ['dashboard-lifetime-refills-by-product-id'],
        ['top-products-summary'],
        ['frequent-customers'],
    ],
    inventory: [['products'], ['navbar-low-stock-products']],
    customers: [
        ['customers'],
        ['customers-all-lookup'],
        ['customer_debts'],
        ['customer-stats'],
    ],
    expenses: [
        ['expenses'],
        ['expense-summary'],
        ['expense-categories'],
        ['salary-records'],
        ['incentives-history'],
    ],
    employees: [['employees']],
    debts: [['debts'], ['debt-additions'], ['salary-records']],
    scannedLogs: [['scanned-logs']],
    shifts: [['sales', 'active-shift']],
    activityLogs: [['activity-logs']],
    notes: [['notes']],
    cms: [['articles'], ['gallery']],
};

const TABLE_DOMAIN = {
    sales: 'sales',
    sale_items: 'sales',
    products: 'inventory',
    stock_movements: 'inventory',
    customers: 'customers',
    customer_debts: 'customers',
    expenses: 'expenses',
    expense_categories: 'expenses',
    incentives: 'expenses',
    employees: 'employees',
    debts: 'debts',
    debt_payments: 'debts',
    debt_additions: 'debts',
    scanned_sales_logs: 'scannedLogs',
    shifts: 'shifts',
    activity_logs: 'activityLogs',
    notes: 'notes',
    articles: 'cms',
    gallery: 'cms',
};

export function useRealtimeSync() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const timersRef = useRef({});
    const hiddenAtRef = useRef(null);

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const rawStoreId = Number(user?.store_id);
    const storeId =
        !isDemo && Number.isFinite(rawStoreId) && rawStoreId > 0 ? rawStoreId : null;

    useEffect(() => {
        if (!user?.id || isDemo || !storeId) return undefined;

        const scheduleInvalidate = (domain) => {
            const liveUser = useStore.getState()?.user;
            if (!liveUser || liveUser.isDemo || Number(liveUser.store_id) !== storeId) {
                return;
            }

            if (timersRef.current[domain]) {
                clearTimeout(timersRef.current[domain]);
            }

            timersRef.current[domain] = setTimeout(() => {
                const activeUser = useStore.getState()?.user;
                if (
                    activeUser &&
                    !activeUser.isDemo &&
                    Number(activeUser.store_id) === storeId
                ) {
                    const keys = DOMAIN_QUERY_KEYS[domain] || [];
                    keys.forEach((queryKey) => {
                        queryClient.invalidateQueries({ queryKey });
                    });
                }
                delete timersRef.current[domain];
            }, 350);
        };

        const channel = supabase
            .channel(`rt:pos-global-sync-${storeId}-${user.id}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public' },
                (payload) => {
                    const liveUser = useStore.getState()?.user;
                    if (!liveUser || liveUser.isDemo) return;

                    const domain = TABLE_DOMAIN[payload.table];
                    if (!domain) return;

                    const eventStoreId = payload.new?.store_id ?? payload.old?.store_id;
                    if (
                        eventStoreId === undefined ||
                        eventStoreId === null ||
                        Number(eventStoreId) !== storeId
                    ) {
                        return;
                    }

                    scheduleInvalidate(domain);
                }
            )
            .subscribe();

        const handleVisibilityChange = () => {
            if (useStore.getState()?.user?.isDemo) return;

            if (document.visibilityState === 'hidden') {
                hiddenAtRef.current = Date.now();
            } else if (
                document.visibilityState === 'visible' &&
                hiddenAtRef.current
            ) {
                const awayMs = Date.now() - hiddenAtRef.current;
                hiddenAtRef.current = null;

                if (awayMs > 15000) {
                    Object.keys(DOMAIN_QUERY_KEYS).forEach(scheduleInvalidate);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            Object.values(timersRef.current).forEach(clearTimeout);
            timersRef.current = {};
            supabase.removeChannel(channel);
        };
    }, [user?.id, isDemo, storeId, queryClient]);
}