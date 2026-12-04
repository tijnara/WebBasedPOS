// src/hooks/useDeleteSale.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async ({ saleId, reason }) => {
            const currentUser = useStore.getState().user || user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only store administrators can delete or void sales.');
            }
            const storeId = Number(currentUser?.store_id) || 1;

            const { data: saleToDelete } = await supabase
                .from('sales')
                .select('customername, totalamount')
                .eq('id', saleId)
                .eq('store_id', storeId)
                .maybeSingle();

            const { data: items, error: fetchError } = await supabase
                .from('sale_items')
                .select('product_id, quantity, product_name')
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            if (fetchError) throw fetchError;

            if (items && items.length > 0) {
                for (const item of items) {
                    if (!item.product_id) continue;

                    const { error: stockError } = await supabase.rpc('increment_stock', {
                        p_product_id: item.product_id,
                        p_quantity: item.quantity
                    });

                    if (stockError) console.error(`Stock restore failed for ${item.product_name}`);

                    await supabase.from('stock_movements').insert({
                        store_id: storeId,
                        product_id: item.product_id,
                        quantity_change: item.quantity,
                        type: 'correction',
                        staff_id: currentUser?.id,
                        remarks: `Sale ${saleId} deleted. Reason: ${reason}`
                    });
                }
            }

            const { error: itemsDeleteError } = await supabase
                .from('sale_items')
                .delete()
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            if (itemsDeleteError) throw itemsDeleteError;

            const { error: saleError } = await supabase
                .from('sales')
                .delete()
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (saleError) throw saleError;

            if (saleToDelete) {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'SALE',
                    description: `Voided sale #${saleId} for ${saleToDelete.customername || 'Walk-in'} (₱${saleToDelete.totalamount}). Reason: ${reason}`
                });
            }

            return saleId;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['spoilage-report'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            addToast({
                title: 'Transaction deleted successfully',
                description: 'Inventory has been updated.',
                variant: 'success'
            });
        },
        onError: (error) => {
            addToast({ title: 'Delete Failed', description: error.message, variant: 'destructive' });
        }
    });
}