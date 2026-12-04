// src/lib/storeOnboarding.js
import { supabase } from './supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from '../hooks/useActivityLogs';
import { slugifyStoreName } from './tenantSlug';

async function generateUniqueStoreSlug(storeName) {
    const baseSlug = slugifyStoreName(storeName) || 'store';
    let candidate = baseSlug;
    let suffix = 2;

    while (true) {
        const { data, error } = await supabase
            .from('stores')
            .select('id')
            .ilike('slug', candidate)
            .maybeSingle();

        if (error) throw error;
        if (!data) return candidate;

        candidate = `${baseSlug.slice(0, 52)}-${suffix}`;
        suffix += 1;
    }
}

export async function createStoreWithTenantSetup({
                                                     name,
                                                     address = '',
                                                     phone = '',
                                                     ownerUserId = null,
                                                     brandColor = '#6abf45'
                                                 }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
        throw new Error('Store name is required.');
    }

    const currentUser = useStore.getState().user;
    const uniqueSlug = await generateUniqueStoreSlug(cleanName);

    const { data: createdStore, error: storeError } = await supabase
        .from('stores')
        .insert({
            name: cleanName,
            slug: uniqueSlug,
            address: String(address || '').trim() || null,
            phone: String(phone || '').trim() || null,
            is_active: true
        })
        .select('id, name, slug, address, phone, is_active')
        .single();

    if (storeError) throw storeError;

    const newStoreId = Number(createdStore.id);

    const { error: settingsError } = await supabase
        .from('business_settings')
        .upsert(
            {
                store_id: newStoreId,
                business_name: cleanName,
                physical_address: String(address || '').trim() || null,
                brand_color: brandColor
            },
            { onConflict: 'store_id' }
        );

    if (settingsError) {
        console.warn('Initial business_settings seed warning:', settingsError.message);
    }

    if (ownerUserId) {
        const { error: userError } = await supabase
            .from('users')
            .update({
                store_id: newStoreId,
                isadmin: true,
                is_approved: true
            })
            .eq('id', ownerUserId);

        if (userError) throw userError;
    }

    await logActivity({
        user: currentUser,
        action: 'CREATE',
        entity_type: 'STORE',
        description: `Provisioned store "${cleanName}" (#${newStoreId}, slug: ${uniqueSlug})`
    });

    return createdStore;
}