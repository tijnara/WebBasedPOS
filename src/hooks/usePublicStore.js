// src/hooks/usePublicStore.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

const DEMO_SANDBOX_STORE = {
    id: DEMO_STORE_ID,
    name: 'GoodLedger Demo Station',
    slug: 'demo-station',
    is_active: true,
    subscription_tier: 'growth',
    daily_scan_limit: 100,
    address: '100 Sandbox Ave, Sample District (Demo)',
    logo_url: '/logo-square.png',
    branding: {
        primaryColor: '#6ABF45',
        operatingHours: 'Monday - Saturday: 8:00 AM - 5:00 PM',
        facebookUrl: '',
    },
};

export function usePublicStore(slug) {
    const user = useStore((s) => s.user);
    const hasExplicitSlug = typeof slug === 'string' && slug.trim().length > 0;
    const cleanSlug = hasExplicitSlug ? slug.toLowerCase().trim() : '';

    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        cleanSlug === 'demo-station'
    );

    const parsedUserStoreId = Number(user?.store_id);
    const authenticatedStoreId =
        !isDemo && Number.isFinite(parsedUserStoreId) && parsedUserStoreId > 0
            ? parsedUserStoreId
            : null;

    // Only run when viewing an explicit public ?store=<slug>, in Demo Mode, or logged into a real store.
    // Prevents leaking Store #1's database record to anonymous visitors on the "/" SaaS homepage.
    const shouldFetch = isDemo || hasExplicitSlug || authenticatedStoreId !== null;

    const queryIdentifier = isDemo
        ? 'demo-sandbox'
        : hasExplicitSlug
            ? `slug:${cleanSlug}`
            : authenticatedStoreId
                ? `id:${authenticatedStoreId}`
                : 'none';

    return useQuery({
        queryKey: ['public-store', queryIdentifier, isDemo],
        enabled: shouldFetch,
        queryFn: async () => {
            if (isDemo) {
                return DEMO_SANDBOX_STORE;
            }

            if (hasExplicitSlug) {
                const { data, error } = await supabase
                    .from('stores')
                    .select('*')
                    .eq('slug', cleanSlug)
                    .eq('is_active', true)
                    .maybeSingle();

                if (error && error.code !== 'PGRST116') throw error;
                return data || null;
            }

            if (!authenticatedStoreId) {
                return null;
            }

            const { data: ownStore, error: ownStoreError } = await supabase
                .from('stores')
                .select('*')
                .eq('id', authenticatedStoreId)
                .maybeSingle();

            if (ownStoreError && ownStoreError.code !== 'PGRST116') throw ownStoreError;
            return ownStore || null;
        },
        staleTime: 1000 * 60 * 5,
    });
}