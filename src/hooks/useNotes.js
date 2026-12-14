// src/hooks/useNotes.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const notesKey = ['notes'];

let MOCK_NOTES = [
    {
        id: 'mock-1',
        content: 'Follow up with supplier for 5-Gal jugs.',
        created_at: new Date().toISOString(),
        created_by: 'mock-id',
        users: { name: 'Demo Staff A', color: '#EF4444' },
    },
    {
        id: 'mock-2',
        content: 'Check inventory for 500ml PET bottles.',
        created_at: new Date().toISOString(),
        created_by: 'mock-id',
        users: { name: 'Demo Staff B', color: '#10B981' },
    },
];

export function useNotes() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: [...notesKey, isDemo],
        queryFn: async () => {
            if (isDemo) {
                return [...MOCK_NOTES].sort(
                    (a, b) => new Date(b.created_at) - new Date(a.created_at)
                );
            }

            try {
                const { data, error } = await supabase
                    .from('notes')
                    .select('*, users:users!created_by(name, color), updated_by_user:users!updated_by(name, color)')
                    .order('created_at', { ascending: false });

                if (error) {
                    console.warn('Notes fetch error:', error.message);
                    return [];
                }
                return data || [];
            } catch (err) {
                console.warn('Notes critical error:', err);
                return [];
            }
        },
    });
}

export function useCreateNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async (content) => {
            if (isDemo) {
                MOCK_NOTES.push({
                    id: `mock-${Date.now()}`,
                    content,
                    created_at: new Date().toISOString(),
                    created_by: user?.id ?? 'mock-id',
                    users: { name: user?.name || 'Demo User', color: user?.color || '#3B82F6' },
                });
                return;
            }

            if (!user || !user.id) {
                throw new Error('User not available for creating a note.');
            }

            const nowIso = new Date().toISOString();
            const { error } = await supabase.from('notes').insert([
                {
                    content,
                    created_by: user.id,
                    updated_at: nowIso,
                },
            ]);
            if (error) throw error;

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'NOTE',
                description: 'Created new dashboard note',
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: notesKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ id, content }) => {
            if (isDemo) {
                const note = MOCK_NOTES.find((n) => n.id === id);
                if (note) {
                    note.content = content;
                    note.updated_at = new Date().toISOString();
                    note.updated_by = user?.id ?? 'mock-id';
                    note.updated_by_user = {
                        name: user?.name || 'Demo User',
                        color: user?.color || '#3B82F6',
                    };
                }
                return;
            }

            if (!user || !user.id) {
                throw new Error('User not available for updating a note.');
            }

            const { error } = await supabase
                .from('notes')
                .update({
                    content,
                    updated_at: new Date().toISOString(),
                    updated_by: user.id,
                })
                .eq('id', id);
            if (error) throw error;

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'NOTE',
                description: 'Updated dashboard note',
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: notesKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useDeleteNote() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async (id) => {
            if (isDemo) {
                MOCK_NOTES = MOCK_NOTES.filter((n) => n.id !== id);
                return;
            }

            const { error } = await supabase.from('notes').delete().eq('id', id);
            if (error) throw error;

            await logActivity({
                user,
                action: 'DELETE',
                entity_type: 'NOTE',
                description: 'Deleted dashboard note',
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: notesKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}