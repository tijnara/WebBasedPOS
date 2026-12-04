// src/hooks/useArticles.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export const useArticles = (storeId = undefined) => {
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['articles', targetStoreId ?? 'unresolved'],
        enabled: targetStoreId !== null,
        queryFn: async () => {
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
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (article) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can create articles.');
            }
            const storeId = resolveStoreId(article?.store_id, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { data, error } = await supabase
                .from('articles')
                .insert([{ ...article, store_id: storeId }])
                .select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'CREATE',
                entity_type: 'ARTICLE',
                description: `Created new article: ${article.title || 'Untitled'}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useUpdateArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async ({ id, ...updateData }) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can update articles.');
            }
            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { data, error } = await supabase
                .from('articles')
                .update(updateData)
                .eq('id', id)
                .eq('store_id', storeId)
                .select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'ARTICLE',
                description: `Updated article: ${updateData.title || `ID ${id}`}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useDeleteArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (id) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can delete articles.');
            }
            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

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
                    description: `Deleted article: ${art.title}`
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
};

export const useUploadArticleImage = () => {
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (file) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can upload article images.');
            }
            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const fileExt = file.name.split('.').pop();
            const fileName = `article-${Date.now()}.${fileExt}`;
            const filePath = `store-${storeId}/articles/${fileName}`;

            const { error: uploadError } = await supabase.storage.from('gallery').upload(filePath, file);
            if (uploadError) throw new Error(uploadError.message);

            const { data } = supabase.storage.from('gallery').getPublicUrl(filePath);

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'UPLOAD',
                entity_type: 'ARTICLE',
                description: `Uploaded article image: ${fileName}`
            });

            return data.publicUrl;
        },
    });
};