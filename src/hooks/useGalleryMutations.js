// src/hooks/useGalleryMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const galleryKey = ['gallery'];

function resolveStoreId(override, userStoreId) {
    if (override === null || override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useCreateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (newItem) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can create gallery items.');
            }
            const storeId = resolveStoreId(newItem?.store_id, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { data, error } = await supabase
                .from('gallery')
                .insert([{ ...newItem, store_id: storeId }])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'CREATE',
                entity_type: 'GALLERY',
                description: `Added new gallery item: ${newItem.title || 'Untitled'}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (item) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can update gallery items.');
            }
            const storeId = resolveStoreId(item?.store_id, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');
            const { id, store_id: _ignoredStoreId, ...payload } = item;

            const { data, error } = await supabase
                .from('gallery')
                .update(payload)
                .eq('id', id)
                .eq('store_id', storeId)
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'GALLERY',
                description: `Updated gallery item: ${payload.title || `ID ${id}`}`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useDeleteGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async (id) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only store administrators can delete gallery items.');
            }
            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { data: item } = await supabase
                .from('gallery')
                .select('title')
                .eq('id', id)
                .eq('store_id', storeId)
                .maybeSingle();

            const { error } = await supabase
                .from('gallery')
                .delete()
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            if (item) {
                await logActivity({
                    user: { ...user, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'GALLERY',
                    description: `Deleted gallery item: ${item.title}`
                });
            }

            return id;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}