// src/hooks/useGalleryMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const galleryKey = ['gallery'];

export function useCreateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (newItem) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Adding gallery items is disabled.');
            }

            const { data, error } = await supabase
                .from('gallery')
                .insert([newItem])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'GALLERY',
                description: `Added new gallery item: ${newItem.title || 'Untitled'}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: galleryKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (item) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating gallery items is disabled.');
            }

            const { id, ...payload } = item;
            const { data, error } = await supabase
                .from('gallery')
                .update(payload)
                .eq('id', id)
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'GALLERY',
                description: `Updated gallery item: ${payload.title || `ID ${id}`}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: galleryKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useDeleteGalleryItem() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (id) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting gallery items is disabled.');
            }

            const { data: item } = await supabase
                .from('gallery')
                .select('title')
                .eq('id', id)
                .maybeSingle();

            const { error } = await supabase.from('gallery').delete().eq('id', id);
            if (error) throw error;

            if (item) {
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'GALLERY',
                    description: `Deleted gallery item: ${item.title}`,
                });
            }

            return id;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: galleryKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}