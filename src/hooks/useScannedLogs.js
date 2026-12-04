// src/hooks/useScannedLogs.js
import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseItemsSnapshot(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}

export function useScannedLogs({ startDate, endDate, searchTerm = '', storeId = undefined } = {}) {
    const isDemo = useStore((s) => s.user?.isDemo);
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    const filterLogs = useCallback(
        (data) => {
            const logs = Array.isArray(data) ? data : [];
            const term = searchTerm.trim().toLowerCase();
            if (!term) return logs;

            return logs.filter((log) => {
                const staffMatch = (log.scanned_by_name || '').toLowerCase().includes(term);
                const dateMatch = (log.delivery_date || '').includes(term);
                const items = parseItemsSnapshot(log.items_snapshot);
                const itemMatch = items.some(
                    (item) =>
                        (item.customer_name || item.customer || item.name || '').toLowerCase().includes(term) ||
                        (item.product_name || item.item_name || item.product || '').toLowerCase().includes(term)
                );
                return staffMatch || dateMatch || itemMatch;
            });
        },
        [searchTerm]
    );

    return useQuery({
        queryKey: ['scanned-sales-logs', targetStoreId ?? 'unresolved', isDemo, startDate || '', endDate || ''],
        enabled: !isDemo && targetStoreId !== null,
        queryFn: async () => {
            if (!targetStoreId) return [];

            let query = supabase
                .from('scanned_sales_logs')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('delivery_date', { ascending: false })
                .order('created_at', { ascending: false })
                .limit(200);

            if (startDate) {
                query = query.gte('delivery_date', startDate);
            }
            if (endDate) {
                query = query.lte('delivery_date', endDate);
            }

            const { data, error } = await query;
            if (error) throw error;

            return data || [];
        },
        select: filterLogs,
        staleTime: 1000 * 60 * 2,
    });
}

export function useDeleteScannedLog() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async (log) => {
            const currentUser = useStore.getState().user || user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can delete scanned logs.');
            }
            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { error } = await supabase
                .from('scanned_sales_logs')
                .delete()
                .eq('id', log.id)
                .eq('store_id', storeId);

            if (error) throw error;

            if (log.image_url && log.image_url.includes('/scanned-sheets/')) {
                const pathPart = log.image_url.split('/scanned-sheets/')[1]?.split('?')[0];
                if (pathPart) {
                    await supabase.storage.from('scanned-sheets').remove([decodeURIComponent(pathPart)]);
                }
            }

            await logActivity({
                user: { ...currentUser, store_id: storeId },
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
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast({
                title: 'Deletion Failed',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}