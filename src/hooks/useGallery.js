// src/hooks/useGallery.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

export function useGallery() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['gallery', isDemo],
        queryFn: async () => {
            if (isDemo) return [];

            const { data, error } = await supabase
                .from('gallery')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                if (error.code === 'PGRST116' || error.status === 404) {
                    console.warn('Gallery table not found. Please run the SQL schema.');
                    return [];
                }
                throw error;
            }
            return data || [];
        },
    });
}