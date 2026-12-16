// src/hooks/useLapsedCustomers.js
import { useQuery } from '@tanstack/react-query';
import { subMonths } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 1000;
const CUSTOMER_BATCH_SIZE = 100;

const MOCK_LAPSED_CUSTOMERS = [
    {
        id: 'mock-lapsed-1',
        name: 'Aling Nena Sari-Sari Store',
        phone: '0918 902 3341',
        registered_at: '2025-04-12T00:00:00.000+08:00',
        last_order_at: '2026-10-18T09:30:00.000+08:00',
        average_water_quantity: 14.5,
        average_container_quantity: 1.0,
    },
    {
        id: 'mock-lapsed-2',
        name: 'Tita Lorna Boarding House',
        phone: '0920 612 4478',
        registered_at: '2025-06-05T00:00:00.000+08:00',
        last_order_at: '2026-10-29T14:15:00.000+08:00',
        average_water_quantity: 22.0,
        average_container_quantity: 2.0,
    },
    {
        id: 'mock-lapsed-3',
        name: 'Cesar & Sons Auto Supply',
        phone: '0916 509 7731',
        registered_at: '2025-08-19T00:00:00.000+08:00',
        last_order_at: '2026-11-02T11:00:00.000+08:00',
        average_water_quantity: 9.0,
        average_container_quantity: 0.5,
    },
    {
        id: 'mock-lapsed-4',
        name: 'Purok 7 Household Account',
        phone: '0998 441 9082',
        registered_at: '2026-01-10T00:00:00.000+08:00',
        last_order_at: null,
        average_water_quantity: 0,
        average_container_quantity: 0,
    },
    {
        id: 'mock-lapsed-5',
        name: 'Brgy. Dulacac Supply',
        phone: '0917 773 1290',
        registered_at: '2025-02-22T00:00:00.000+08:00',
        last_order_at: '2026-09-24T15:40:00.000+08:00',
        average_water_quantity: 18.0,
        average_container_quantity: 1.5,
    },
];

async function fetchAllCustomers(cutoff) {
    const customers = [];
    let offset = 0;

    while (true) {
        const { data, error } = await supabase
            .from('customers')
            .select('id, name, phone, created_at')
            .lt('created_at', cutoff)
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

async function accumulateCustomerOrders(customerIds, orderStats) {
    let offset = 0;

    while (true) {
        const { data, error } = await supabase
            .from('sales')
            .select('customerid, saletimestamp, sale_items(quantity, product:products(category))')
            .in('customerid', customerIds)
            .order('saletimestamp', { ascending: true })
            .order('id', { ascending: true })
            .range(offset, offset + PAGE_SIZE - 1);

        if (error) throw error;

        const page = data || [];
        for (const sale of page) {
            if (!sale.customerid || !sale.saletimestamp) continue;

            const stats = orderStats.get(sale.customerid);
            if (!stats) continue;

            stats.orderCount += 1;
            stats.lastOrderAt = sale.saletimestamp;

            for (const item of sale.sale_items || []) {
                const quantity = Number(item.quantity) || 0;
                const category = item.product?.category?.toLowerCase();
                if (category === 'water') stats.waterQuantity += quantity;
                if (category === 'container') stats.containerQuantity += quantity;
            }
        }

        if (page.length < PAGE_SIZE) return;
        offset += PAGE_SIZE;
    }
}

async function fetchLapsedCustomers(cutoff) {
    const customers = await fetchAllCustomers(cutoff.toISOString());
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
            orderStats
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
        .filter((customer) => !customer.last_order_at || new Date(customer.last_order_at) < cutoff)
        .sort((a, b) => {
            if (!a.last_order_at) return 1;
            if (!b.last_order_at) return -1;
            return new Date(a.last_order_at) - new Date(b.last_order_at);
        });
}

export function useLapsedCustomers(enabled = true) {
    const isDemo = useStore((state) => Boolean(state.user?.isDemo));
    const manilaToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(
        new Date()
    );
    const anchor = new Date(`${manilaToday}T12:00:00+08:00`);
    const cutoff = subMonths(anchor, 1);

    return useQuery({
        queryKey: ['lapsed-customers', isDemo, cutoff.toISOString().slice(0, 10)],
        queryFn: async () => {
            if (isDemo) return MOCK_LAPSED_CUSTOMERS;
            return fetchLapsedCustomers(cutoff);
        },
        enabled,
        staleTime: 1000 * 60 * 5,
    });
}