// src/hooks/useSettings.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

const DEMO_BUSINESS_SETTINGS = {
    id: 9001,
    store_id: DEMO_STORE_ID,
    business_name: 'GoodLedger Demo Station',
    email: 'demo@goodledger.app',
    contact_number: '0900-000-0000',
    physical_address: '100 Sandbox Ave, Sample District (Demo)',
    business_hours: 'Monday - Saturday: 8:00 AM - 5:00 PM',
    facebook_link: '',
    logo_url: '/logo-square.png',
    brand_color: '#6ABF45',
    hero_title: 'GoodLedger Demo Station',
    hero_subtitle: 'Interactive Read-Only Sandbox',
    hero_tagline: 'Always Fresh, Cold & Pure (Demo)',
    tds_reading: '002 PPM',
    jug_price_range: '₱20-₱30 / Jug',
    receipt_footer: 'DEMO SANDBOX — NO REAL TRANSACTION RECORDED',
    tax_rate: 0,
};

function isSystemOwnerUser(userObj) {
    return Boolean(
        userObj &&
        !userObj.isDemo &&
        Number(userObj.store_id) === 1 &&
        (userObj.isadmin ||
            userObj.isAdmin ||
            userObj.is_admin ||
            userObj.isSuperAdmin)
    );
}

function resolveTargetStoreId(override, currentUser, isDemo = false) {
    if (isDemo || Number(override) === DEMO_STORE_ID) {
        return DEMO_STORE_ID;
    }

    if (override === null) {
        return null;
    }

    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }

    // Never fall back to Store #1 for anonymous visitors; only resolve from authenticated user's store
    const userStoreId = Number(currentUser?.store_id);
    return Number.isFinite(userStoreId) &&
    userStoreId > 0 &&
    userStoreId !== DEMO_STORE_ID
        ? userStoreId
        : null;
}

export function useSettings(storeIdOverride) {
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(
        currentUser?.isDemo ||
        Number(currentUser?.store_id) === DEMO_STORE_ID ||
        Number(storeIdOverride) === DEMO_STORE_ID
    );
    const targetStoreId = resolveTargetStoreId(
        storeIdOverride,
        currentUser,
        isDemo
    );

    return useQuery({
        queryKey: [
            'business-settings',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo || targetStoreId === DEMO_STORE_ID) {
                return DEMO_BUSINESS_SETTINGS;
            }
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
        staleTime: 1000 * 60,
    });
}

export function useUpdateSettings() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (payload) => {
            const activeUser = useStore.getState().user || currentUser;
            if (
                !activeUser ||
                activeUser.isDemo ||
                Number(activeUser.store_id) === DEMO_STORE_ID
            ) {
                throw new Error(
                    'Demo Mode is read-only. Business settings cannot be modified.'
                );
            }
            if (!isSameStoreAdmin(activeUser)) {
                throw new Error(
                    'Only store administrators can update business settings.'
                );
            }

            // Only System Owner may target another store_id via payload; tenant admins stay locked to their own store
            const requestedOverride = isSystemOwnerUser(activeUser)
                ? payload?.store_id
                : undefined;
            const targetStoreId = resolveTargetStoreId(
                requestedOverride,
                activeUser,
                false
            );

            if (!targetStoreId) {
                throw new Error(
                    'A valid store_id is required to update business settings.'
                );
            }

            const {
                id: _ignoredId,
                store_id: _ignoredStoreId,
                created_at: _ignoredCreatedAt,
                ...cleanPayload
            } = payload || {};

            const record = {
                ...cleanPayload,
                store_id: targetStoreId,
                updated_at: new Date().toISOString(),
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
                description: `Updated store & page settings for store #${targetStoreId}`,
            });

            return result.data;
        },
        onSuccess: (updatedRow) => {
            if (useStore.getState()?.user?.isDemo) return;
            const storeId = Number(
                updatedRow?.store_id || useStore.getState()?.user?.store_id
            );
            if (Number.isFinite(storeId) && storeId > 0) {
                queryClient.invalidateQueries({
                    queryKey: ['business-settings', storeId],
                });
            }
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            queryClient.invalidateQueries({ queryKey: ['public-store'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}