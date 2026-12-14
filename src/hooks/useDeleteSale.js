// src/hooks/useDeleteSale.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ saleId, reason }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting sales is disabled.');
            }

            const { data: saleToDelete } = await supabase
                .from('sales')
                .select('customername, totalamount')
                .eq('id', saleId)
                .maybeSingle();

            const { data: items, error: fetchError } = await supabase
                .from('sale_items')
                .select('product_id, quantity, product_name')
                .eq('sale_id', saleId);

            if (fetchError) throw fetchError;

            if (items && items.length > 0) {
                for (const item of items) {
                    if (!item.product_id) continue;
                    const { error: stockError } = await supabase.rpc('increment_stock', {
                        p_product_id: item.product_id,
                        p_quantity: item.quantity,
                    });

                    if (stockError) {
                        console.warn(`Stock restore failed for ${item.product_name}`);
                    }

                    await supabase.from('stock_movements').insert({
                        product_id: item.product_id,
                        quantity_change: item.quantity,
                        type: 'correction',
                        staff_id: user?.id ?? null,
                        remarks: `Sale ${saleId} deleted. Reason: ${reason}`,
                    });
                }
            }

            const { error: itemsDeleteError } = await supabase
                .from('sale_items')
                .delete()
                .eq('sale_id', saleId);

            if (itemsDeleteError) throw itemsDeleteError;

            const { error: saleError } = await supabase
                .from('sales')
                .delete()
                .eq('id', saleId);

            if (saleError) throw saleError;

            if (saleToDelete) {
                const currentUser = useStore.getState().user;
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'SALE',
                    description: `Voided sale #${saleId} for ${saleToDelete.customername || 'Walk-in'} (₱${saleToDelete.totalamount}). Reason: ${reason}`,
                });
            }

            return saleId;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                queryClient.invalidateQueries({ queryKey: ['products'] });
                queryClient.invalidateQueries({ queryKey: ['spoilage-report'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

                addToast?.({
                    title: 'Transaction deleted successfully',
                    description: 'Inventory has been updated.',
                    variant: 'success',
                });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({
                    title: 'Delete Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}