// src/hooks/useArticles.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const DEMO_ARTICLES = [
    {
        id: 'demo-art-1',
        title: 'How 21-Stage RO & UV Purification Keeps Drinking Water Safe',
        slug: '21-stage-water-purification-guide',
        description: 'How Seaside refines raw water through sediment, carbon, reverse osmosis, mineral, and UV stages.',
        content: '<p>Every jug refilled at Seaside goes through multi-stage filtration, reverse osmosis, and UV sanitization.</p>',
        icon_name: 'Droplets',
        image_url: '/seaside.png',
        is_published: true,
        created_at: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
        id: 'demo-art-2',
        title: 'Container Washing & Delivery Schedule Guide for Households',
        slug: 'container-care-refill-tips',
        description: 'Simple steps to keep 20L round carboys and slim jugs clean between delivery days in Labrador.',
        content: '<p>Rinse jugs promptly after use, avoid harsh chemicals inside food-grade containers, and keep caps sealed.</p>',
        icon_name: 'BookOpen',
        image_url: null,
        is_published: true,
        created_at: new Date(Date.now() - 86400000 * 7).toISOString()
    },
    {
        id: 'demo-art-3',
        title: 'Understanding Low TDS Readings & Mineral Balance',
        slug: 'understanding-tds-and-mineral-balance',
        description: 'Why consistent low TDS and scheduled lab testing matter for daily hydration and tube ice.',
        content: '<p>Regular water quality checks ensure crisp taste and safe daily drinking water for homes and businesses.</p>',
        icon_name: 'Microscope',
        image_url: null,
        is_published: false,
        created_at: new Date(Date.now() - 86400000 * 12).toISOString()
    }
];

export const useArticles = () => {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['articles', isDemo],
        queryFn: async () => {
            if (isDemo) return DEMO_ARTICLES;
            const { data, error } = await supabase
                .from('articles')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw new Error(error.message);
            return data || [];
        },
    });
};

export const useCreateArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (article) => {
            if (isDemo) throw new Error('Demo Mode is read-only. Creating articles is disabled.');
            const { data, error } = await supabase.from('articles').insert([article]).select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'ARTICLE',
                description: `Created new article: ${article.title || 'Untitled'}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['articles'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
};

export const useUpdateArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async ({ id, ...updateData }) => {
            if (isDemo) throw new Error('Demo Mode is read-only. Updating articles is disabled.');
            const { data, error } = await supabase
                .from('articles')
                .update(updateData)
                .eq('id', id)
                .select();
            if (error) throw new Error(error.message);

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'ARTICLE',
                description: `Updated article: ${updateData.title || `ID ${id}`}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['articles'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
};

export const useDeleteArticle = () => {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (id) => {
            if (isDemo) throw new Error('Demo Mode is read-only. Deleting articles is disabled.');
            const { data: art } = await supabase
                .from('articles')
                .select('title')
                .eq('id', id)
                .maybeSingle();

            const { error } = await supabase.from('articles').delete().eq('id', id);
            if (error) throw new Error(error.message);

            if (art) {
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'ARTICLE',
                    description: `Deleted article: ${art.title}`,
                });
            }
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['articles'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
};

export const useUploadArticleImage = () => {
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (file) => {
            if (isDemo) throw new Error('Demo Mode is read-only. Image uploads are disabled.');
            if (!file || !ALLOWED_IMAGE_TYPES.has(file.type)) {
                throw new Error('Only JPEG, PNG, WebP, or GIF images are allowed.');
            }
            if (file.size > MAX_IMAGE_BYTES) {
                throw new Error('Image must be 5 MB or smaller.');
            }

            const rawExt = String(file?.name || '').split('.').pop() || 'jpg';
            const safeExt = rawExt.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
            const fileName = `article-${Date.now()}.${safeExt}`;
            const filePath = `articles/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('gallery')
                .upload(filePath, file, { upsert: false });
            if (uploadError) throw new Error(uploadError.message);

            const { data } = supabase.storage.from('gallery').getPublicUrl(filePath);

            await logActivity({
                user: currentUser,
                action: 'UPLOAD',
                entity_type: 'ARTICLE',
                description: `Uploaded article image: ${fileName}`,
            });

            return data.publicUrl;
        },
    });
};