// src/hooks/useGalleryMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const galleryKey = ['gallery'];
const DEMO_STORE_ID = 900001;

function resolveAdminStoreId(fallbackUser, actionLabel) {
    const user = useStore.getState().user || fallbackUser;
    if (!user || user.isDemo || Number(user.store_id) === DEMO_STORE_ID) {
        throw new Error('Demo Mode is read-only. Gallery changes are not recorded.');
    }
    if (!isSameStoreAdmin(user)) {
        throw new Error(`Only store administrators can ${actionLabel}.`);
    }
    const parsed = Number(user?.store_id);
    const storeId =
        Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID ? parsed : null;
    if (!storeId) {
        throw new Error('A valid store_id is required.');
    }
    return { user, storeId };
}

export function useCreateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (newItem) => {
            const { user, storeId } = resolveAdminStoreId(
                currentUser,
                'create gallery items'
            );

            const { id: _ignoredId, store_id: _ignoredStoreId, ...cleanPayload } =
            newItem || {};

            const { data, error } = await supabase
                .from('gallery')
                .insert([{ ...cleanPayload, store_id: storeId }])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'CREATE',
                entity_type: 'GALLERY',
                description: `Added new gallery item: ${cleanPayload.title || 'Untitled'}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (item) => {
            const { user, storeId } = resolveAdminStoreId(
                currentUser,
                'update gallery items'
            );

            const {
                id,
                store_id: _ignoredStoreId,
                created_at: _ignoredCreatedAt,
                ...payload
            } = item || {};
            if (!id) throw new Error('Gallery item ID is required.');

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
                description: `Updated gallery item: ${payload.title || `ID ${id}`}`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useDeleteGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (id) => {
            const { user, storeId } = resolveAdminStoreId(
                currentUser,
                'delete gallery items'
            );
            if (!id) throw new Error('Gallery item ID is required.');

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
                    description: `Deleted gallery item: ${item.title}`,
                });
            }

            return id;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: galleryKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}