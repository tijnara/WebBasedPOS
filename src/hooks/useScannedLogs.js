// src/hooks/useScannedLogs.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const PAGE_SIZE = 1000;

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

async function fetchAllScannedLogs({ startDate, endDate }) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        let query = supabase
            .from('scanned_sales_logs')
            .select('*')
            .order('delivery_date', { ascending: false })
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

        if (startDate) {
            query = query.gte('delivery_date', startDate);
        }
        if (endDate) {
            query = query.lte('delivery_date', endDate);
        }

        const { data, error } = await query;
        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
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
    const isDemo = useStore((s) => s.user?.isDemo);
    const cleanSearch = String(searchTerm || '').trim();

    return useQuery({
        queryKey: ['scanned-sales-logs', isDemo, startDate || '', endDate || '', cleanSearch],
        queryFn: async () => {
            if (isDemo) return [];

            const rawRows = await fetchAllScannedLogs({ startDate, endDate });
            const normalizedLogs = rawRows.map((log) => ({
                ...log,
                items_snapshot: normalizeSnapshotItems(log.items_snapshot)
            }));

            if (!cleanSearch) {
                return normalizedLogs;
            }

            const term = cleanSearch.toLowerCase();
            return normalizedLogs.filter((log) => {
                const staffMatch = String(log.scanned_by_name || '').toLowerCase().includes(term);
                const dateMatch = String(log.delivery_date || '').toLowerCase().includes(term);
                const itemMatch = log.items_snapshot.some(
                    (item) =>
                        String(item?.customer_name || '').toLowerCase().includes(term) ||
                        String(item?.product_name || '').toLowerCase().includes(term)
                );
                return staffMatch || dateMatch || itemMatch;
            });
        },
        staleTime: 1000 * 60 * 2
    });
}

export function useDeleteScannedLog() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async (log) => {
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
                user,
                action: 'DELETE_SCANNED_LOG',
                entity_type: 'SCANNED_LOG',
                description: `Deleted scanned sheet #${log.id} (${log.delivery_date})`
            });

            return log.id;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['scanned-sales-logs'] });
            addToast({
                title: 'Scan Record Deleted',
                description: 'The saved scan image has been removed.',
                variant: 'success'
            });
        },
        onError: (err) => {
            addToast({
                title: 'Deletion Failed',
                description: err.message,
                variant: 'destructive'
            });
        }
    });
}