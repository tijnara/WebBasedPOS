// src/hooks/useNotes.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const notesKey = ['notes'];
const DEMO_STORE_ID = 900001;

function getSyntheticDemoNotes() {
    const now = Date.now();
    return [
        {
            id: 9891,
            store_id: DEMO_STORE_ID,
            content: 'Check 21-stage RO sediment pre-filter pressure gauge before closing (Demo).',
            created_at: new Date(now - 45 * 60 * 1000).toISOString(),
            created_by: 9401,
            users: { name: 'Demo Admin', color: '#6ABF45' },
        },
        {
            id: 9892,
            store_id: DEMO_STORE_ID,
            content: 'Restock 20L round non-spill sanitary caps for morning route (Demo).',
            created_at: new Date(now - 3 * 3600 * 1000).toISOString(),
            created_by: 9402,
            users: { name: 'Sample Delivery Rider (Demo)', color: '#06B6D4' },
        },
    ];
}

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

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function assertWritableNoteSession(fallbackUser, actionLabel) {
    const currentUser = useStore.getState().user || fallbackUser;
    if (
        !currentUser ||
        currentUser.isDemo ||
        Number(currentUser.store_id) === DEMO_STORE_ID
    ) {
        throw new Error('Demo Mode is read-only. Dashboard notes are not recorded.');
    }

    const numericUserId = toNumericUserId(currentUser.id);
    if (!numericUserId) {
        throw new Error(`Valid user session required to ${actionLabel}.`);
    }

    const storeId = resolveStoreId(undefined, currentUser.store_id, false);
    if (!storeId) {
        throw new Error(`A valid store_id is required to ${actionLabel}.`);
    }

    return { currentUser, numericUserId, storeId };
}

export function useNotes(storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            ...notesKey,
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return getSyntheticDemoNotes();
            }
            if (!targetStoreId) return [];

            try {
                const { data, error } = await supabase
                    .from('notes')
                    .select(
                        '*, users:users!created_by(name, color), updated_by_user:users!updated_by(name, color)'
                    )
                    .eq('store_id', targetStoreId)
                    .order('created_at', { ascending: false });

                if (error) {
                    console.error('Notes fetch error:', error.message);
                    return [];
                }
                return data || [];
            } catch (err) {
                console.error('Notes critical error:', err);
                return [];
            }
        },
    });
}

export function useCreateNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (content) => {
            const { currentUser, numericUserId, storeId } = assertWritableNoteSession(
                user,
                'create a note'
            );

            const cleanContent = String(content || '').trim();
            if (!cleanContent) {
                throw new Error('Note content cannot be empty.');
            }

            const { error } = await supabase.from('notes').insert([
                {
                    store_id: storeId,
                    content: cleanContent,
                    created_by: numericUserId,
                    updated_at: new Date().toISOString(),
                },
            ]);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'NOTE',
                description: 'Created new dashboard note',
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: notesKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ id, content }) => {
            const { currentUser, numericUserId, storeId } = assertWritableNoteSession(
                user,
                'update a note'
            );
            if (!id) throw new Error('Note ID is required.');

            const cleanContent = String(content || '').trim();
            if (!cleanContent) {
                throw new Error('Note content cannot be empty.');
            }

            const { error } = await supabase
                .from('notes')
                .update({
                    content: cleanContent,
                    updated_at: new Date().toISOString(),
                    updated_by: numericUserId,
                })
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'NOTE',
                description: 'Updated dashboard note',
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: notesKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useDeleteNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (id) => {
            const { currentUser, storeId } = assertWritableNoteSession(
                user,
                'delete a note'
            );
            if (!id) throw new Error('Note ID is required.');

            const { error } = await supabase
                .from('notes')
                .delete()
                .eq('id', id)
                .eq('store_id', storeId);
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'DELETE',
                entity_type: 'NOTE',
                description: 'Deleted dashboard note',
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: notesKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}