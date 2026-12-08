// src/hooks/useScannedLogs.js
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const PAGE_SIZE = 1000;
const BASE_QUERY_KEY = 'scanned-sales-logs';

let storeIdColumnSupported = true;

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

async function fetchAllScannedLogs({ storeId, filterByStore, startDate, endDate }) {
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

        if (filterByStore && storeIdColumnSupported) {
            query = query.eq('store_id', storeId);
        }
        if (cleanStart) {
            query = query.gte('delivery_date', cleanStart);
        }
        if (cleanEnd) {
            query = query.lte('delivery_date', cleanEnd);
        }

        const { data, error } = await query;

        if (error) {
            const missingStoreCol =
                filterByStore &&
                storeIdColumnSupported &&
                (error.code === '42703' ||
                    error.code === 'PGRST204' ||
                    String(error.message || '').includes('store_id'));

            if (missingStoreCol) {
                storeIdColumnSupported = false;
                continue;
            }
            throw error;
        }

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
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);
    const hasExplicitStore = Boolean(user?.store_id);
    const storeId = Number(user?.store_id) || 1;
    const normalizedSearch = String(searchTerm || '').trim().toLowerCase();

    return useQuery({
        queryKey: [
            BASE_QUERY_KEY,
            hasExplicitStore ? storeId : 'default',
            isDemo,
            startDate || '',
            endDate || ''
        ],
        queryFn: async () => {
            if (isDemo) return [];
            return fetchAllScannedLogs({
                storeId,
                filterByStore: hasExplicitStore,
                startDate,
                endDate
            });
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

    return useMutation({
        mutationFn: async (log) => {
            const currentUser = useStore.getState().user;
            let deleteQuery = supabase
                .from('scanned_sales_logs')
                .delete()
                .eq('id', log.id);

            if (currentUser?.store_id && storeIdColumnSupported && log?.store_id) {
                deleteQuery = deleteQuery.eq('store_id', Number(currentUser.store_id));
            }

            const { error } = await deleteQuery;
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
            queryClient.invalidateQueries({ queryKey: [BASE_QUERY_KEY] });
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            useStore.getState().addToast({
                title: 'Scan Record Deleted',
                description: 'The saved scan image has been removed.',
                variant: 'success'
            });
        },
        onError: (err) => {
            useStore.getState().addToast({
                title: 'Deletion Failed',
                description: err.message,
                variant: 'destructive'
            });
        }
    });
}