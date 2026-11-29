// src/hooks/useStores.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const STORES_KEY = ['saas-stores'];

export function useStores() {
    const user = useStore((s) => s.user);
    const isSuperAdmin = Boolean(
        user &&
        !user.isDemo &&
        Number(user.store_id) === 1 &&
        (user.isadmin || user.isAdmin || user.is_admin || user.isSuperAdmin)
    );

    return useQuery({
        queryKey: STORES_KEY,
        enabled: isSuperAdmin,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('stores')
                .select('*')
                .order('id', { ascending: true });

            if (error) throw error;
            return data || [];
        },
    });
}

async function getNextBusinessSettingsId() {
    const { data, error } = await supabase
        .from('business_settings')
        .select('id')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        return null;
    }

    return Number(data?.id || 0) + 1;
}

async function resolveOwnerCategoryId() {
    const { data, error } = await supabase
        .from('user_categories')
        .select('id, name')
        .order('id', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) {
        return null;
    }

    const adminCat = data.find((c) =>
        /admin|owner|manager/i.test(String(c?.name || ''))
    );
    if (adminCat?.id != null) return adminCat.id;

    const id2 = data.find((c) => Number(c?.id) === 2);
    if (id2?.id != null) return id2.id;

    return data[0]?.id ?? null;
}

export function useCreateStore() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({
                               storeName,
                               slug,
                               adminName,
                               adminEmail,
                               adminPassword,
                               phone = '',
                               logoUrl = '',
                               brandColor = '#6abf45',
                               businessHours = '',
                               physicalAddress = '',
                               heroTitle = '',
                               heroSubtitle = '',
                               heroTagline = '',
                               facebookLink = '',
                               aboutContent = '',
                           }) => {
            const currentUser = useStore.getState().user;
            const cleanName = String(storeName || '').trim();
            const cleanSlug = String(slug || '')
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9-]+/g, '-')
                .replace(/^-|-$/g, '');
            const cleanEmail = String(adminEmail || '').trim().toLowerCase();
            const cleanPhone = String(phone || '').trim() || null;

            if (!cleanName) throw new Error('Store name is required.');
            if (!cleanSlug) throw new Error('Store slug is required.');
            if (!cleanEmail || !adminPassword) {
                throw new Error('Store owner email and password are required.');
            }

            // 1. Check duplicate slug or email
            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle(),
            ]);

            if (slugCheck.data) {
                throw new Error(`Slug "${cleanSlug}" is already taken.`);
            }
            if (emailCheck.data) {
                throw new Error(`Email "${cleanEmail}" is already registered.`);
            }

            // 2. Insert new tenant store
            const { data: newStore, error: storeErr } = await supabase
                .from('stores')
                .insert([{ name: cleanName, slug: cleanSlug, is_active: true }])
                .select()
                .single();

            if (storeErr) throw storeErr;

            // 3. Insert business_settings row with explicit next id + frontend branding fields
            const nextSettingsId = await getNextBusinessSettingsId();
            const settingsPayload = {
                ...(nextSettingsId ? { id: nextSettingsId } : {}),
                store_id: newStore.id,
                business_name: cleanName,
                email: cleanEmail,
                contact_number: cleanPhone,
                logo_url: String(logoUrl || '').trim() || '/logo-square.png',
                business_hours: String(businessHours || '').trim() || 'Monday - Saturday: 8:00 AM - 5:00 PM',
                physical_address: String(physicalAddress || '').trim() || null,
                hero_title: String(heroTitle || '').trim() || `${cleanName} Management System`,
                hero_subtitle: String(heroSubtitle || '').trim() || null,
                hero_tagline: String(heroTagline || '').trim() || 'Always Fresh, Cold & Pure',
                facebook_link: String(facebookLink || '').trim() || null,
                about_content: String(aboutContent || '').trim() || null,
                updated_at: new Date().toISOString(),
            };

            const { error: settingsErr } = await supabase
                .from('business_settings')
                .insert([settingsPayload]);

            if (settingsErr) {
                console.warn('business_settings setup warning:', settingsErr.message);
            }

            // 4. Resolve a valid category_id and create initial Admin / Store Owner account
            const ownerCategoryId = await resolveOwnerCategoryId();
            const userPayload = {
                store_id: newStore.id,
                name: String(adminName || `${cleanName} Owner`).trim(),
                email: cleanEmail,
                password: adminPassword,
                password_plain: adminPassword,
                phone: cleanPhone,
                isadmin: true,
                is_approved: true,
                ...(ownerCategoryId != null ? { category_id: ownerCategoryId } : {}),
                color: brandColor || '#6abf45',
                dateadded: new Date().toISOString(),
            };

            const { error: userErr } = await supabase
                .from('users')
                .insert([userPayload]);

            if (userErr) throw userErr;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'STORE',
                description: `Created store "${cleanName}" (ID #${newStore.id}, slug: ${cleanSlug}) and owner ${cleanEmail}`,
            });

            return newStore;
        },
        onSuccess: (newStore) => {
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            queryClient.invalidateQueries({ queryKey: ['business-settings'] });
            addToast?.({
                title: 'Store & Owner Created',
                description: `"${newStore.name}" is ready with its frontend branding.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Create Store',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}

export function useToggleStoreStatus() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ id, is_active }) => {
            if (Number(id) === 1) {
                throw new Error('Cannot deactivate the main Store #1 workspace.');
            }

            const { data, error } = await supabase
                .from('stores')
                .update({ is_active })
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: STORES_KEY });
            addToast?.({
                title: updated.is_active ? 'Store Activated' : 'Store Deactivated',
                description: `${updated.name} is now ${updated.is_active ? 'active' : 'inactive'}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Update Failed',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}