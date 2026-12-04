// src/hooks/usePublicStore.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function usePublicStore(slug) {
    const user = useStore((s) => s.user);
    const hasExplicitSlug = typeof slug === 'string' && slug.trim().length > 0;
    const cleanSlug = hasExplicitSlug ? slug.toLowerCase().trim() : '';
    const fallbackStoreId = Number(user?.store_id) || 1;

    return useQuery({
        queryKey: ['public-store', hasExplicitSlug ? `slug:${cleanSlug}` : `id:${fallbackStoreId}`],
        queryFn: async () => {
            if (hasExplicitSlug) {
                const { data, error } = await supabase
                    .from('stores')
                    .select('*')
                    .eq('slug', cleanSlug)
                    .eq('is_active', true)
                    .maybeSingle();

                if (error && error.code !== 'PGRST116') throw error;
                // Do not fall back to another store_id when an explicit ?store=<slug> is requested
                return data || null;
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