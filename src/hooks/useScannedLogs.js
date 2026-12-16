// src/hooks/useScannedLogs.js
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const PAGE_SIZE = 1000;
const BASE_QUERY_KEY = 'scanned-sales-logs';

function buildDemoScannedLogsRows({ startDate, endDate }) {
    const now = new Date();
    const d0 = format(now, 'yyyy-MM-dd');
    const d1 = format(subDays(now, 1), 'yyyy-MM-dd');
    const d3 = format(subDays(now, 3), 'yyyy-MM-dd');

    const rawLogs = [
        {
            id: 'demo-scan-1',
            image_url: '/seaside.png',
            delivery_date: d0,
            items_count: 4,
            total_amount: 1120,
            scanned_by_name: 'Demo User',
            created_at: `${d0}T07:50:00+08:00`,
            items_snapshot: [
                { customer_name: 'Aling Rosa Eatery', product_name: 'Purified Water Refill (20L)', quantity: 16, unit_price: 25, total_amount: 400, payment_method: 'Credit' },
                { customer_name: 'Laois Sunrise Bakery', product_name: 'Purified Water Refill (20L)', quantity: 14, unit_price: 25, total_amount: 350, payment_method: 'Cash' },
                { customer_name: 'Marco Villanueva', product_name: 'Alkaline Mineral Refill (20L)', quantity: 7, unit_price: 30, total_amount: 210, payment_method: 'Cash' },
                { customer_name: 'Clarissa Mendoza', product_name: 'Purified Tube Ice (5kg)', quantity: 4, unit_price: 40, total_amount: 160, payment_method: 'GCash' }
            ]
        },
        {
            id: 'demo-scan-2',
            image_url: '/seaside.png',
            delivery_date: d1,
            items_count: 3,
            total_amount: 890,
            scanned_by_name: 'Demo Cashier',
            created_at: `${d1}T16:10:00+08:00`,
            items_snapshot: [
                { customer_name: 'Bombay Store', product_name: 'Purified Water Refill (20L)', quantity: 18, unit_price: 25, total_amount: 450, payment_method: 'Credit' },
                { customer_name: 'Ramon & Tessa Clinic', product_name: 'Alkaline Mineral Refill (20L)', quantity: 8, unit_price: 30, total_amount: 240, payment_method: 'Cash' },
                { customer_name: 'Jimmy Dela Cruz', product_name: 'Purified Water Refill (20L)', quantity: 8, unit_price: 25, total_amount: 200, payment_method: 'Cash' }
            ]
        },
        {
            id: 'demo-scan-3',
            image_url: '/seaside.png',
            delivery_date: d3,
            items_count: 2,
            total_amount: 975,
            scanned_by_name: 'Demo User',
            created_at: `${d3}T15:30:00+08:00`,
            items_snapshot: [
                { customer_name: 'Brgy. Laois Barangay Hall', product_name: 'Purified Water Refill (20L)', quantity: 15, unit_price: 25, total_amount: 375, payment_method: 'Cash' },
                { customer_name: 'Laois Sunrise Bakery', product_name: 'Alkaline Mineral Refill (20L)', quantity: 20, unit_price: 30, total_amount: 600, payment_method: 'Credit' }
            ]
        }
    ];

    const cleanStart = typeof startDate === 'string' ? startDate.trim() : '';
    const cleanEnd = typeof endDate === 'string' ? endDate.trim() : '';

    return rawLogs
        .filter((r) => {
            if (cleanStart && r.delivery_date < cleanStart) return false;
            if (cleanEnd && r.delivery_date > cleanEnd) return false;
            return true;
        })
        .map(enrichScannedLogRow);
}

function normalizeSnapshotItems(rawSnapshot) {
    if (Array.isArray(rawSnapshot)) return rawSnapshot;
    if (typeof rawSnapshot === 'string' && rawSnapshot.trim()) {
        try {
            const parsed = JSON.parse(rawSnapshot);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}

function enrichScannedLogRow(log) {
    const itemsSnapshot = normalizeSnapshotItems(log.items_snapshot);
    const searchableText = [
        log.scanned_by_name,
        log.delivery_date,
        ...itemsSnapshot.flatMap((item) => [
            item?.customer_name || item?.customer || item?.name,
            item?.product_name || item?.item_name || item?.product,
            item?.payment_method,
            item?.payment_method === 'Credit' ? 'utang' : 'cash'
        ])
    ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

    return {
        ...log,
        items_count: Number(log.items_count) || itemsSnapshot.length,
        items_snapshot: itemsSnapshot,
        _searchIndex: searchableText
    };
}

async function fetchAllScannedLogs({ startDate, endDate }) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    const cleanStart = typeof startDate === 'string' ? startDate.trim() : '';
    const cleanEnd = typeof endDate === 'string' ? endDate.trim() : '';

    while (hasMore) {
        let query = supabase
            .from('scanned_sales_logs')
            .select('*')
            .order('delivery_date', { ascending: false })
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

        if (cleanStart) {
            query = query.gte('delivery_date', cleanStart);
        }
        if (cleanEnd) {
            query = query.lte('delivery_date', cleanEnd);
        }

        const { data, error } = await query;
        if (error) throw error;

        if (data && data.length > 0) {
            for (let i = 0; i < data.length; i += 1) {
                rows.push(enrichScannedLogRow(data[i]));
            }
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export function useScannedLogs({ startDate, endDate, searchTerm = '' } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    const normalizedSearch = String(searchTerm || '').trim().toLowerCase();

    return useQuery({
        queryKey: [BASE_QUERY_KEY, isDemo, startDate || '', endDate || ''],
        queryFn: async () => {
            if (isDemo) return buildDemoScannedLogsRows({ startDate, endDate });
            return fetchAllScannedLogs({ startDate, endDate });
        },
        select: (rows) => {
            if (!normalizedSearch) return rows;
            return rows.filter((log) => log._searchIndex.includes(normalizedSearch));
        },
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60 * 2,
        gcTime: 1000 * 60 * 10
    });
}

export function useDeleteScannedLog() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async (log) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting scan logs is disabled.');
            }

            const currentUser = useStore.getState().user;
            const { error } = await supabase
                .from('scanned_sales_logs')
                .delete()
                .eq('id', log.id);
            if (error) throw error;

            if (log.image_url && log.image_url.includes('/scanned-sheets/')) {
                const pathPart = log.image_url.split('/scanned-sheets/')[1]?.split('?')[0];
                if (pathPart) {
                    const { error: storageError } = await supabase.storage
                        .from('scanned-sheets')
                        .remove([decodeURIComponent(pathPart)]);
                    if (storageError) {
                        console.warn('Scanned sheet storage cleanup warning:', storageError.message);
                    }
                }
            }

            await logActivity({
                user: currentUser,
                action: 'DELETE_SCANNED_LOG',
                entity_type: 'SCANNED_LOG',
                description: `Deleted scanned sheet #${log.id} (${log.delivery_date})`
            });

            return log.id;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: [BASE_QUERY_KEY] });
                queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                useStore.getState().addToast?.({
                    title: 'Scan Record Deleted',
                    description: 'The saved scan image has been removed.',
                    variant: 'success'
                });
            }
        },
        onError: (err) => {
            if (!isDemo) {
                useStore.getState().addToast?.({
                    title: 'Deletion Failed',
                    description: err.message,
                    variant: 'destructive'
                });
            }
        }
    });
}