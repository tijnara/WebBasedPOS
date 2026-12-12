// src/hooks/useGallery.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

const DEMO_GALLERY_ITEMS = [
    {
        id: 9871,
        store_id: DEMO_STORE_ID,
        title: '21-Stage Stainless RO Filtration Skid (Demo)',
        description: 'Sample gallery showcase card inside the read-only Demo Sandbox.',
        image_url: '/logo-square.png',
        category: 'Facility',
        created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
        id: 9872,
        store_id: DEMO_STORE_ID,
        title: 'Automated High-Pressure Bottle Washing Bay (Demo)',
        description: 'Sample sanitization station showcase card inside the Demo Sandbox.',
        image_url: '/logo-square.png',
        category: 'Sanitation',
        created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
    },
];

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

export function useGallery(storeIdOverride = undefined) {
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
    const targetStoreId = resolveStoreId(storeIdOverride, currentUser?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'gallery',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) return DEMO_GALLERY_ITEMS;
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
        },
    });
}