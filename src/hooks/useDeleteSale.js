// src/hooks/useDeleteSale.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ saleId, reason }) => {
            const currentUser = useStore.getState().user || user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(currentUser)
            ) {
                throw new Error(
                    'Only store administrators can delete or void sales (disabled in Demo Mode).'
                );
            }

            const storeId = Number(currentUser?.store_id);
            if (!Number.isFinite(storeId) || storeId <= 0) {
                throw new Error('A valid store_id is required to delete sales.');
            }

            const { data: saleToDelete, error: saleLookupErr } = await supabase
                .from('sales')
                .select('id, customerid, customername, totalamount, paymentmethod, status')
                .eq('id', saleId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (saleLookupErr) throw saleLookupErr;
            if (!saleToDelete) {
                throw new Error('Sale transaction not found in your store.');
            }

            const { data: items, error: fetchError } = await supabase
                .from('sale_items')
                .select('product_id, quantity, product_name')
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            if (fetchError) throw fetchError;

            // Only restore inventory for physical tracked products (skip service refills)
            if (items && items.length > 0) {
                const productIds = Array.from(
                    new Set(items.map((i) => i.product_id).filter(Boolean))
                );
                const trackedProductMap = new Map();

                if (productIds.length > 0) {
                    const { data: prodRows } = await supabase
                        .from('products')
                        .select('id, category, track_stock')
                        .eq('store_id', storeId)
                        .in('id', productIds);

                    (prodRows || []).forEach((pr) => {
                        const isTracked =
                            pr.track_stock !== false && pr.category !== 'Refills/Services';
                        trackedProductMap.set(Number(pr.id), isTracked);
                    });
                }

                const numericStaffId = toNumericUserId(currentUser?.id);

                for (const item of items) {
                    if (!item.product_id) continue;
                    const shouldRestore =
                        trackedProductMap.get(Number(item.product_id)) ?? true;
                    if (!shouldRestore) continue;

                    const { error: stockError } = await supabase.rpc('increment_stock', {
                        p_product_id: item.product_id,
                        p_quantity: item.quantity,
                    });

                    if (stockError) {
                        console.error(`Stock restore failed for ${item.product_name}`);
                    }

                    await supabase.from('stock_movements').insert({
                        store_id: storeId,
                        product_id: item.product_id,
                        quantity_change: item.quantity,
                        type: 'correction',
                        staff_id: numericStaffId,
                        remarks: `Sale ${saleId} deleted. Reason: ${reason || 'Admin void'}`,
                    });
                }
            }

            // Reverse unpaid customer utang/credit balance if this sale was charged to account
            if (saleToDelete.customerid) {
                try {
                    const { data: debtRow } = await supabase
                        .from('customer_debts')
                        .select('id, remaining_balance')
                        .eq('sale_id', saleId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    const unpaidReversalAmount = debtRow
                        ? Number(debtRow.remaining_balance) || 0
                        : String(saleToDelete.paymentmethod || '').toLowerCase() === 'charge' &&
                        String(saleToDelete.status || '').toLowerCase() === 'unpaid'
                            ? Number(saleToDelete.totalamount) || 0
                            : 0;

                    if (unpaidReversalAmount > 0) {
                        await supabase.rpc('update_customer_credit', {
                            p_customer_id: saleToDelete.customerid,
                            p_amount: -unpaidReversalAmount,
                        });
                    }

                    if (debtRow?.id) {
                        await supabase
                            .from('customer_debts')
                            .delete()
                            .eq('id', debtRow.id)
                            .eq('store_id', storeId);
                    }
                } catch (creditErr) {
                    console.warn(
                        'useDeleteSale: optional customer_debts reversal skipped:',
                        creditErr?.message || creditErr
                    );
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

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'DELETE',
                entity_type: 'SALE',
                description: `Voided sale #${saleId} for ${saleToDelete.customername || 'Walk-in'} (₱${saleToDelete.totalamount}). Reason: ${reason || 'Unspecified'}`,
            });

            return saleId;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['spoilage-report'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            addToast({
                title: 'Transaction deleted successfully',
                description: 'Inventory and ledger balances have been updated.',
                variant: 'success',
            });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Delete Failed',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        },
    });
}