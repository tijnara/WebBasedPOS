// src/hooks/useGallery.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_GALLERY_ITEMS = [
    {
        id: 'demo-gal-1',
        title: '21-Stage RO & UV Purification Line',
        description: 'Multi-stage sediment, carbon, reverse osmosis, and UV sanitization bay in Laois, Labrador.',
        image_url: '/seaside.png',
        category: 'Station Bay',
        created_at: new Date(Date.now() - 86400000 * 4).toISOString()
    },
    {
        id: 'demo-gal-2',
        title: 'Sanitized 20L Containers Ready for Dispatch',
        description: 'High-pressure washed and sealed 20L round carboys and slim faucet containers.',
        image_url: '/resourceswallpaper.png',
        category: 'Containers',
        created_at: new Date(Date.now() - 86400000 * 9).toISOString()
    }
];

export function useGallery() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['gallery', isDemo],
        queryFn: async () => {
            if (isDemo) return DEMO_GALLERY_ITEMS;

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