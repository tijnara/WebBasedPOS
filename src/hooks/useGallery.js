// src/hooks/useGallery.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useGallery(storeIdOverride = undefined) {
    const currentUser = useStore((s) => s.user);
    const targetStoreId = resolveStoreId(storeIdOverride, currentUser?.store_id);

    return useQuery({
        queryKey: ['gallery', targetStoreId ?? 'unresolved'],
        enabled: targetStoreId !== null,
        queryFn: async () => {
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('gallery')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('created_at', { ascending: false });

            if (error) {
                if (error.code === 'PGRST116' || error.status === 404) {
                    console.warn('Gallery table not found. Please run the SQL schema.');
                    return [];
                }
                throw error;
            }
            return data || [];
        }
    });
}