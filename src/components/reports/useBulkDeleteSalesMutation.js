// src/components/reports/useBulkDeleteSalesMutation.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { logActivity } from '../../hooks/useActivityLogs';

export function useBulkDeleteSalesMutation({
                                               isDemo,
                                               user,
                                               addToast,
                                               onClearedSelection
                                           }) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ targetSales, reason }) => {
            if (isDemo) {
                throw new Error('Demo Mode: Deleting transactions is disabled.');
            }
            if (!targetSales || targetSales.length === 0) return 0;

            const saleIds = targetSales.map((s) => s.id);
            const totalDeletedAmount = targetSales.reduce(
                (sum, s) => sum + (Number(s.totalAmount || s.totalamount) || 0),
                0
            );

            const { data: itemsToRestock } = await supabase
                .from('sale_items')
                .select('sale_id, product_id, quantity')
                .in('sale_id', saleIds);

            if (Array.isArray(itemsToRestock) && itemsToRestock.length > 0) {
                const restockMap = {};
                itemsToRestock.forEach((item) => {
                    if (item.product_id && Number(item.quantity) > 0) {
                        restockMap[item.product_id] =
                            (restockMap[item.product_id] || 0) + Number(item.quantity);
                    }
                });

                for (const [prodIdStr, qtyToAdd] of Object.entries(restockMap)) {
                    const prodId = Number(prodIdStr);
                    const { data: prod } = await supabase
                        .from('products')
                        .select('*')
                        .eq('id', prodId)
                        .single();

                    if (prod && prod.track_stock !== false) {
                        const stockField = [
                            'stock_quantity',
                            'stock',
                            'quantity',
                            'inventory',
                            'current_stock'
                        ].find((field) => prod[field] !== undefined && prod[field] !== null);
                        if (stockField) {
                            await supabase
                                .from('products')
                                .update({ [stockField]: Number(prod[stockField]) + qtyToAdd })
                                .eq('id', prodId);
                        }
                    }
                }
            }

            const chargeSales = targetSales.filter(
                (s) =>
                    s.paymentMethod === 'Charge' ||
                    s.paymentMethod === 'Credit' ||
                    s.paymentmethod === 'Charge' ||
                    s.paymentmethod === 'Credit'
            );

            if (chargeSales.length > 0) {
                const chargeSaleIds = chargeSales.map((s) => s.id);
                await supabase.from('customer_debts').delete().in('sale_id', chargeSaleIds);

                const debtDeductions = {};
                chargeSales.forEach((s) => {
                    const cId = s.customerId || s.customerid;
                    if (cId) {
                        debtDeductions[cId] =
                            (debtDeductions[cId] || 0) +
                            (Number(s.totalAmount || s.totalamount) || 0);
                    }
                });

                for (const [custIdStr, deductAmt] of Object.entries(debtDeductions)) {
                    const custId = Number(custIdStr);
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', custId)
                        .single();

                    if (cust) {
                        const newBal = Math.max(0, Number(cust.credit_balance || 0) - deductAmt);
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', custId);
                    }
                }
            }

            const { error: itemsErr } = await supabase
                .from('sale_items')
                .delete()
                .in('sale_id', saleIds);

            if (itemsErr) throw itemsErr;

            const { error: salesErr } = await supabase
                .from('sales')
                .delete()
                .in('id', saleIds);

            if (salesErr) throw salesErr;

            const reasonSuffix = reason ? ` — Reason: ${reason}` : '';
            logActivity({
                user,
                action: saleIds.length > 1 ? 'BULK_DELETE_SALES' : 'DELETE_SALE',
                entity_type: 'SALE',
                description: `Admin ${user?.name || 'Admin'} deleted ${
                    saleIds.length
                } transaction(s) (Total: ₱${totalDeletedAmount.toFixed(2)})${reasonSuffix}`
            });

            return saleIds.length;
        },
        onSuccess: (deletedCount) => {
            onClearedSelection?.();

            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['weekly-growth'] });
            queryClient.invalidateQueries({ queryKey: ['monthly-growth'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });

            addToast({
                title: deletedCount > 1 ? 'Transactions Deleted' : 'Transaction Deleted',
                description: `Successfully removed ${deletedCount} transaction(s) and synchronized inventory.`,
                variant: 'success'
            });
        },
        onError: (err) => {
            if (!isDemo && !err.message?.includes('Demo Mode')) {
                addToast({
                    title: 'Deletion Failed',
                    description: err.message || 'Could not delete selected transactions.',
                    variant: 'destructive'
                });
            }
        }
    });
}