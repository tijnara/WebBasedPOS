// src/hooks/useSettings.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

function resolveTargetStoreId(override, currentUser) {
    if (override === null) {
        return null;
    }

    if (override === undefined || override === '') {
        const userStoreId = Number(currentUser?.store_id);
        return Number.isFinite(userStoreId) && userStoreId > 0 ? userStoreId : 1;
    }

    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useSettings(storeIdOverride) {
    const currentUser = useStore((s) => s.user);
    const targetStoreId = resolveTargetStoreId(storeIdOverride, currentUser);

    return useQuery({
        queryKey: ['business-settings', targetStoreId ?? 'unresolved'],
        enabled: targetStoreId !== null,
        queryFn: async () => {
            if (!targetStoreId) return null;

            const { data, error } = await supabase
                .from('business_settings')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle();

            if (error && error.code !== 'PGRST116') throw error;
            return data || null;
        },
        staleTime: 1000 * 60
    });
}

export function useUpdateSettings() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (payload) => {
            const activeUser = useStore.getState().user || currentUser;
            if (!activeUser || activeUser.isDemo || !isSameStoreAdmin(activeUser)) {
                throw new Error('Only store administrators can update business settings.');
            }

            const targetStoreId = resolveTargetStoreId(payload?.store_id, activeUser);
            if (!targetStoreId) {
                throw new Error('A valid store_id is required to update business settings.');
            }

            const { id: _ignoredId, ...cleanPayload } = payload || {};
            const record = {
                ...cleanPayload,
                store_id: targetStoreId,
                updated_at: new Date().toISOString()
            };

            const { data: existing, error: fetchError } = await supabase
                .from('business_settings')
                .select('id')
                .eq('store_id', targetStoreId)
                .order('id', { ascending: true })
                .limit(1)
                .maybeSingle();

            if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

            let result;
            if (existing?.id) {
                result = await supabase
                    .from('business_settings')
                    .update(record)
                    .eq('id', existing.id)
                    .eq('store_id', targetStoreId)
                    .select()
                    .single();
            } else {
                result = await supabase
                    .from('business_settings')
                    .insert(record)
                    .select()
                    .single();
            }

            if (result.error) {
                if (result.error.code === 'PGRST204') {
                    throw new Error(
                        'Please run the business_settings SQL migration in Supabase first so the new columns exist.'
                    );
                }
                throw result.error;
            }

            await logActivity({
                user: { ...activeUser, store_id: targetStoreId },
                action: 'UPDATE',
                entity_type: 'SETTINGS',
                description: `Updated store & page settings for store #${targetStoreId}`
            });

            return result.data;
        },
        onSuccess: (updatedRow) => {
            const storeId = Number(updatedRow?.store_id || currentUser?.store_id) || 1;
            queryClient.invalidateQueries({ queryKey: ['business-settings', storeId] });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({ queryKey: ['public-store'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
    });
}