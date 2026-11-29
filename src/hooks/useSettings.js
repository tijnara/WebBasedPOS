// src/hooks/useSettings.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

async function getNextBusinessSettingsId() {
    const { data, error } = await supabase
        .from('business_settings')
        .select('id')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) return null;
    return Number(data?.id || 0) + 1;
}

export function useSettings(storeIdOverride) {
    const currentUser = useStore((s) => s.user);
    const targetStoreId = Number(storeIdOverride || currentUser?.store_id) || 1;

    return useQuery({
        queryKey: ['business-settings', targetStoreId],
        queryFn: async () => {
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
            const targetStoreId = Number(payload?.store_id || currentUser?.store_id) || 1;
            const record = {
                ...payload,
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
                    .select()
                    .single();
            } else {
                const nextId = await getNextBusinessSettingsId();
                const insertRecord = nextId ? { ...record, id: nextId } : record;
                result = await supabase
                    .from('business_settings')
                    .insert(insertRecord)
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
                user: { ...currentUser, store_id: targetStoreId },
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