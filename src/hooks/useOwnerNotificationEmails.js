// src/hooks/useOwnerNotificationEmails.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const EMAILS_KEY = ['owner-notification-emails'];

export function useOwnerNotificationEmails(enabled = true) {
    return useQuery({
        queryKey: EMAILS_KEY,
        enabled,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('owner_notification_emails')
                .select('*')
                .eq('store_id', 1)
                .order('id', { ascending: true });

            if (error) {
                if (error.code === '42P01' || error.code === 'PGRST205') return [];
                throw error;
            }
            return Array.isArray(data) ? data : [];
        },
    });
}

export function useCreateOwnerNotificationEmail() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ label = 'System Owner Alert', email }) => {
            const cleanEmail = String(email || '').trim().toLowerCase();
            const cleanLabel = String(label || 'System Owner Alert').trim() || 'System Owner Alert';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                throw new Error('Please enter a valid email address.');
            }

            const { data, error } = await supabase
                .from('owner_notification_emails')
                .insert([{
                    store_id: 1,
                    label: cleanLabel,
                    email: cleanEmail,
                    is_active: true,
                }])
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: (created) => {
            queryClient.invalidateQueries({ queryKey: EMAILS_KEY });
            addToast?.({
                title: 'Console Email Added',
                description: `Added ${created.email} (${created.label}).`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Add Email',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}

export function useUpdateOwnerNotificationEmail() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async ({ id, label, email, is_active }) => {
            const cleanEmail = String(email || '').trim().toLowerCase();
            const cleanLabel = String(label || 'System Owner Alert').trim() || 'System Owner Alert';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                throw new Error('Please enter a valid email address.');
            }

            const payload = {
                label: cleanLabel,
                email: cleanEmail,
                ...(typeof is_active === 'boolean' ? { is_active } : {}),
            };

            const { data, error } = await supabase
                .from('owner_notification_emails')
                .update(payload)
                .eq('id', id)
                .eq('store_id', 1)
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: EMAILS_KEY });
            addToast?.({
                title: 'Console Email Updated',
                description: `Saved ${updated.email}.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Update Email',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}

export function useDeleteOwnerNotificationEmail() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);

    return useMutation({
        mutationFn: async (id) => {
            const { error } = await supabase
                .from('owner_notification_emails')
                .delete()
                .eq('id', id)
                .eq('store_id', 1);

            if (error) throw error;
            return id;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: EMAILS_KEY });
            addToast?.({
                title: 'Console Email Deleted',
                description: 'Removed email address from Owner Console.',
                variant: 'success',
            });
        },
        onError: (err) => {
            addToast?.({
                title: 'Failed to Delete Email',
                description: err.message,
                variant: 'destructive',
            });
        },
    });
}