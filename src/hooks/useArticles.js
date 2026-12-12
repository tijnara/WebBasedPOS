// src/hooks/useArticles.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

const DEMO_ARTICLES = [
    {
        id: 9851,
        store_id: DEMO_STORE_ID,
        title: '21-Stage RO Filtration & Monthly Lab Testing (Demo)',
        slug: 'ro-filtration-demo',
        summary: 'Sample educational article showing how station news and hydration guides appear.',
        content:
            'This is a synthetic Demo Sandbox article. No real store articles or CMS records are queried or modified while exploring Demo Mode.',
        image_url: '/logo-square.png',
        is_published: true,
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
        id: 9852,
        store_id: DEMO_STORE_ID,
        title: 'Container Sanitization & Zero-Waste Refill Care (Demo)',
        slug: 'container-sanitization-demo',
        summary: 'Sample customer care post illustrating storefront CMS capabilities.',
        content:
            'Every container goes through automated high-pressure rinsing, food-grade sterilization, and heat-sealed capping.',
        image_url: '/logo-square.png',
        is_published: true,
        created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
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

function assertWritableAdminSession(fallbackUser) {
    const user = useStore.getState().user || fallbackUser;
    if (!user || user.isDemo || Number(user.store_id) === DEMO_STORE_ID) {
        throw new Error('Demo Mode is read-only. Article changes are not recorded.');
    }
    if (!isSameStoreAdmin(user)) {
        throw new Error('Only store administrators can manage articles.');
    }
    return user;
}

export const useArticles = (storeId = undefined) => {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: ['articles', isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'), isDemo],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return DEMO_ARTICLES;
            }
            if (!targetStoreId) return [];
            const { data, error } = await supabase
                .from('articles')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('created_at', { ascending: false });
            if (error) throw new Error(error.message);
            return data || [];
        },
    });
};

export const useCreateArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (article) => {
            const user = assertWritableAdminSession(currentUser);
            const storeId = resolveStoreId(undefined, user?.store_id, false);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { id: _ignoredId, store_id: _ignoredStoreId, ...cleanArticle } = article || {};

            const { data, error } = await supabase
                .from('articles')
                .insert([{ ...cleanArticle, store_id: storeId }])
                .select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'CREATE',
                entity_type: 'ARTICLE',
                description: `Created new article: ${cleanArticle.title || 'Untitled'}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useUpdateArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ id, ...updateData }) => {
            const user = assertWritableAdminSession(currentUser);
            const storeId = resolveStoreId(undefined, user?.store_id, false);
            if (!storeId) throw new Error('A valid store_id is required.');
            if (!id) throw new Error('Article ID is required.');

            const {
                store_id: _ignoredStoreId,
                created_at: _ignoredCreatedAt,
                ...cleanUpdate
            } = updateData;

            const { data, error } = await supabase
                .from('articles')
                .update(cleanUpdate)
                .eq('id', id)
                .eq('store_id', storeId)
                .select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'ARTICLE',
                description: `Updated article: ${cleanUpdate.title || `ID ${id}`}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useDeleteArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (id) => {
            const user = assertWritableAdminSession(currentUser);
            const storeId = resolveStoreId(undefined, user?.store_id, false);
            if (!storeId) throw new Error('A valid store_id is required.');
            if (!id) throw new Error('Article ID is required.');

            const { data: art } = await supabase
                .from('articles')
                .select('title')
                .eq('id', id)
                .eq('store_id', storeId)
                .maybeSingle();

            const { error } = await supabase
                .from('articles')
                .delete()
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw new Error(error.message);

            if (art) {
                await logActivity({
                    user: { ...user, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'ARTICLE',
                    description: `Deleted article: ${art.title}`,
                });
            }
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useUploadArticleImage = () => {
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (file) => {
            const user = assertWritableAdminSession(currentUser);
            const storeId = resolveStoreId(undefined, user?.store_id, false);
            if (!storeId) throw new Error('A valid store_id is required.');
            if (!file) throw new Error('An image file is required.');

            const rawExt = String(file.name || '').split('.').pop() || 'png';
            const safeExt = rawExt.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'png';
            const fileName = `article-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
            const filePath = `store-${storeId}/articles/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('gallery')
                .upload(filePath, file, {
                    contentType: file.type || 'image/png',
                    upsert: false,
                });
            if (uploadError) throw new Error(uploadError.message);

            const { data } = supabase.storage.from('gallery').getPublicUrl(filePath);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'UPLOAD',
                entity_type: 'ARTICLE',
                description: `Uploaded article image: ${fileName}`,
            });

            return data.publicUrl;
        },
    });
};