// src/hooks/useLapsedCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 1000;
const CUSTOMER_BATCH_SIZE = 100;
const DEMO_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

function getManilaOneMonthCutoff(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(now);

    let year = Number(parts.find((p) => p.type === 'year')?.value || now.getUTCFullYear());
    let month = Number(parts.find((p) => p.type === 'month')?.value || now.getUTCMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value || now.getUTCDate());

    month -= 1;
    if (month <= 0) {
        month = 12;
        year -= 1;
    }

    const maxDayInPrevMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const clampedDay = Math.min(day, maxDayInPrevMonth);
    const ymd = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;

    return {
        ymd,
        cutoffDate: new Date(`${ymd}T00:00:00+08:00`),
    };
}

function getSyntheticLapsedCustomers() {
    const now = Date.now();
    return [
        {
            id: 9391,
            name: 'Hilltop Boarding House (Demo)',
            phone: '0900-000-0401',
            registered_at: new Date(now - 180 * 86400000).toISOString(),
            last_order_at: new Date(now - 46 * 86400000).toISOString(),
            average_water_quantity: 4.5,
            average_container_quantity: 0.5,
        },
        {
            id: 9392,
            name: 'Riverside Auto Shop (Demo)',
            phone: '0900-000-0402',
            registered_at: new Date(now - 120 * 86400000).toISOString(),
            last_order_at: null,
            average_water_quantity: 0,
            average_container_quantity: 0,
        },
    ];
}

async function fetchAllCustomers(cutoffIso, storeId) {
    const customers = [];
    let offset = 0;

    while (true) {
        const { data, error } = await supabase
            .from('customers')
            .select('id, name, phone, created_at')
            .eq('store_id', storeId)
            .lt('created_at', cutoffIso)
            .order('created_at', { ascending: false })
            .order('id', { ascending: true })
            .range(offset, offset + PAGE_SIZE - 1);

        if (error) throw error;

        const page = data || [];
        customers.push(...page);
        if (page.length < PAGE_SIZE) return customers;
        offset += PAGE_SIZE;
    }
}

async function accumulateCustomerOrders(customerIds, orderStats, storeId) {
    let offset = 0;

    while (true) {
        const { data, error } = await supabase
            .from('sales')
            .select(
                'customerid, saletimestamp, status, sale_items(quantity, product_name, product:products(category))'
            )
            .eq('store_id', storeId)
            .in('customerid', customerIds)
            .order('saletimestamp', { ascending: true })
            .order('id', { ascending: true })
            .range(offset, offset + PAGE_SIZE - 1);

        if (error) throw error;

        const page = data || [];
        for (const sale of page) {
            if (!sale.customerid || !sale.saletimestamp) continue;
            const status = String(sale.status || '').trim().toLowerCase();
            if (EXCLUDED_SALE_STATUSES.has(status)) continue;

            const stats = orderStats.get(sale.customerid);
            if (!stats) continue;

            stats.orderCount += 1;
            stats.lastOrderAt = sale.saletimestamp;

            for (const item of sale.sale_items || []) {
                const quantity = Number(item.quantity) || 0;
                const category = String(item.product?.category || '').toLowerCase();
                const itemName = String(item.product_name || '').toLowerCase();

                if (
                    category.includes('water') ||
                    category.includes('refill') ||
                    itemName.includes('refill')
                ) {
                    stats.waterQuantity += quantity;
                } else if (
                    category.includes('container') ||
                    itemName.includes('container')
                ) {
                    stats.containerQuantity += quantity;
                }
            }
        }

        if (page.length < PAGE_SIZE) return;
        offset += PAGE_SIZE;
    }
}

async function fetchLapsedCustomers(cutoffDate, storeId) {
    const customers = await fetchAllCustomers(cutoffDate.toISOString(), storeId);
    const orderStats = new Map(
        customers.map((customer) => [
            customer.id,
            { orderCount: 0, lastOrderAt: null, waterQuantity: 0, containerQuantity: 0 },
        ])
    );
    const customerIds = customers.map((customer) => customer.id);

    for (let offset = 0; offset < customerIds.length; offset += CUSTOMER_BATCH_SIZE) {
        await accumulateCustomerOrders(
            customerIds.slice(offset, offset + CUSTOMER_BATCH_SIZE),
            orderStats,
            storeId
        );
    }

    return customers
        .map((customer) => {
            const stats = orderStats.get(customer.id);
            return {
                id: customer.id,
                name: customer.name,
                phone: customer.phone,
                registered_at: customer.created_at,
                last_order_at: stats.lastOrderAt,
                average_water_quantity: stats.orderCount
                    ? stats.waterQuantity / stats.orderCount
                    : 0,
                average_container_quantity: stats.orderCount
                    ? stats.containerQuantity / stats.orderCount
                    : 0,
            };
        })
        .filter(
            (customer) =>
                !customer.last_order_at || new Date(customer.last_order_at) < cutoffDate
        )
        .sort((a, b) => {
            if (!a.last_order_at) return 1;
            if (!b.last_order_at) return -1;
            return new Date(a.last_order_at) - new Date(b.last_order_at);
        });
}

export function useLapsedCustomers(enabled = true, storeId = undefined) {
    const isDemo = Boolean(useStore((state) => state.user?.isDemo));
    const userStoreId = useStore((state) => state.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);
    const { ymd: cutoffYmd, cutoffDate } = getManilaOneMonthCutoff();

    return useQuery({
        queryKey: [
            'lapsed-customers',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            cutoffYmd,
        ],
        queryFn: async () => {
            if (isDemo) return getSyntheticLapsedCustomers();
            if (!targetStoreId) return [];
            return fetchLapsedCustomers(cutoffDate, targetStoreId);
        },
        enabled: Boolean(enabled) && (isDemo || targetStoreId !== null),
        staleTime: 1000 * 60 * 5,
    });
}