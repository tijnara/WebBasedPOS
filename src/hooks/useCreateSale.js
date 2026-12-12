// src/hooks/useCreateSale.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import currency from 'currency.js';

const DEMO_STORE_ID = 900001;

export function useCreateSale() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (salePayload) => {
            const currentUser = useStore.getState().user || user;

            // Strictly block all sale recording, sessionStorage writes, and RPC mutations in Demo Mode
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID
            ) {
                throw new Error(
                    'Demo Mode is read-only. No sales, drawer updates, or transactions are recorded.'
                );
            }

            const storeId = Number(currentUser.store_id);
            if (!Number.isFinite(storeId) || storeId <= 0) {
                throw new Error('A valid store workspace is required to process sales.');
            }

            const staffId =
                typeof currentUser.id === 'number'
                    ? currentUser.id
                    : /^\d+$/.test(String(currentUser.id || ''))
                        ? Number(currentUser.id)
                        : null;
            const staffName = currentUser.name || currentUser.username || 'Staff';
            const saleTimestamp = salePayload?.saleTimestamp || new Date().toISOString();

            if (salePayload.paymentMethod === 'Charge') {
                if (!salePayload.customerId) {
                    throw new Error(
                        "A registered customer is required for 'Charge to Account' transactions."
                    );
                }

                const { data: customerRow, error: custLookupErr } = await supabase
                    .from('customers')
                    .select('id')
                    .eq('id', salePayload.customerId)
                    .eq('store_id', storeId)
                    .maybeSingle();

                if (custLookupErr || !customerRow) {
                    throw new Error('Selected customer does not belong to your store.');
                }

                const { error: creditError } = await supabase.rpc('update_customer_credit', {
                    p_customer_id: salePayload.customerId,
                    p_amount: salePayload.totalAmount,
                });

                if (creditError) {
                    throw new Error(`Failed to update credit balance: ${creditError.message}`);
                }
            }

            const saleDataToInsert = {
                store_id: storeId,
                saletimestamp: saleTimestamp,
                totalamount: salePayload.totalAmount,
                customerid: salePayload.customerId || null,
                customername: salePayload.customerName || 'Walk-in',
                paymentmethod: salePayload.paymentMethod,
                amountreceived:
                    salePayload.paymentMethod === 'Charge' ? 0 : salePayload.amountReceived,
                changegiven: salePayload.paymentMethod === 'Charge' ? 0 : salePayload.changeGiven,
                status: salePayload.paymentMethod === 'Charge' ? 'Unpaid' : salePayload.status,
                created_by: staffId,
            };

            const { data: saleData, error: saleError } = await supabase
                .from('sales')
                .insert(saleDataToInsert)
                .select('id')
                .single();

            if (saleError) {
                throw new Error(`Failed to create sale: ${saleError.message}`);
            }

            const newSaleId = saleData.id;

            if (salePayload.paymentMethod === 'Charge') {
                const { error: debtLogError } = await supabase.from('customer_debts').insert({
                    store_id: storeId,
                    customer_id: salePayload.customerId,
                    sale_id: newSaleId,
                    amount: salePayload.totalAmount,
                    remaining_balance: salePayload.totalAmount,
                    staff_id: staffId,
                    staff_name: staffName,
                    incurred_at: saleTimestamp,
                    status: 'Unpaid',
                    notes: `Credit transaction #${newSaleId} approved by ${staffName}`,
                });

                if (debtLogError) {
                    console.warn(
                        'useCreateSale: failed to write to customer_debts ledger:',
                        debtLogError.message
                    );
                }
            }

            const rawItems = Array.isArray(salePayload.items) ? salePayload.items : [];
            const itemsToInsert = rawItems.map((item) => {
                const base = item.basePrice ?? item.priceAtSale;
                const unitDiscount = currency(base).subtract(item.priceAtSale).value;
                const totalLineDiscount = currency(unitDiscount).multiply(item.quantity).value;

                const isCustom = Boolean(
                    item.is_custom ||
                    !item.productId ||
                    Number.isNaN(Number(item.productId)) ||
                    String(item.productId).startsWith('custom_')
                );

                return {
                    store_id: storeId,
                    sale_id: newSaleId,
                    product_id: isCustom ? null : Number(item.productId),
                    product_name: item.productName || item.name,
                    quantity: item.quantity,
                    price_at_sale: item.priceAtSale,
                    subtotal: item.subtotal,
                    cost_at_sale: item.cost_at_sale || 0,
                    notes: item.note || null,
                    discount_amount: Math.max(0, totalLineDiscount),
                    is_custom: isCustom,
                };
            });

            if (itemsToInsert.length === 0) {
                return { ...saleData, items: [] };
            }

            const { error: itemsError } = await supabase.from('sale_items').insert(itemsToInsert);

            if (itemsError) {
                throw new Error(
                    `Sale created (ID: ${newSaleId}), but failed to save items: ${itemsError.message}`
                );
            }

            for (const item of rawItems) {
                const isCustom = Boolean(
                    item.is_custom ||
                    !item.productId ||
                    Number.isNaN(Number(item.productId)) ||
                    String(item.productId).startsWith('custom_')
                );

                if (
                    !isCustom &&
                    item.track_stock !== false &&
                    item.productId &&
                    item.quantity > 0
                ) {
                    const { error: stockError } = await supabase.rpc('decrement_stock', {
                        product_id: Number(item.productId),
                        quantity_sold: item.quantity,
                        staff_id_input: staffId,
                    });
                    if (stockError) {
                        console.error(
                            'useCreateSale: Failed to decrement stock for product',
                            item.productId,
                            stockError.message
                        );
                    }
                }
            }

            if (salePayload.paymentMethod === 'Charge') {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'APPROVE_UTANG',
                    entity_type: 'CUSTOMER_CREDIT',
                    description: `Approved ₱${Number(saleDataToInsert.totalamount).toFixed(2)} utang for ${saleDataToInsert.customername} by ${staffName} on ${new Date(saleTimestamp).toLocaleString('en-US', { timeZone: 'Asia/Manila' })}`,
                });
            } else {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'CREATE',
                    entity_type: 'SALE',
                    description: `Processed POS transaction for ${saleDataToInsert.customername || 'Walk-in'} (₱${Number(saleDataToInsert.totalamount).toFixed(2)})`,
                });
            }

            return { ...saleData, items: itemsToInsert };
        },

        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['weekly-growth'] });
            queryClient.invalidateQueries({ queryKey: ['monthly-growth'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            queryClient.invalidateQueries({ queryKey: ['sales', 'active-shift'] });
        },
        onError: (error) => {
            if (!useStore.getState()?.user?.isDemo) {
                console.error('useCreateSale: Mutation failed:', error);
            }
        },
    });
}