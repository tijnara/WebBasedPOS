// src/hooks/usePublicStore.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function usePublicStore(slug) {
    const user = useStore((s) => s.user);
    const fallbackStoreId = Number(user?.store_id) || 1;
    const cleanSlug = typeof slug === 'string' ? slug.toLowerCase().trim() : '';

    return useQuery({
        queryKey: ['public-store', cleanSlug || fallbackStoreId],
        queryFn: async () => {
            if (cleanSlug) {
                const { data, error } = await supabase
                    .from('stores')
                    .select('*')
                    .eq('slug', cleanSlug)
                    .eq('is_active', true)
                    .maybeSingle();

                if (!error && data) return data;
            }

            const { data: fallback, error: fallbackError } = await supabase
                .from('stores')
                .select('*')
                .eq('id', fallbackStoreId)
                .maybeSingle();

            if (fallbackError && fallbackError.code !== 'PGRST116') throw fallbackError;
            return fallback || null;
        },
        staleTime: 1000 * 60 * 5,
    });
}