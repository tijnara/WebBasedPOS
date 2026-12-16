// src/hooks/useCreateSale.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import { pushDemoSessionSale } from '../utils/demoSessionBuffer';
import currency from 'currency.js';

export function useCreateSale() {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async (salePayload) => {
            if (isDemo) {
                await new Promise((resolve) => setTimeout(resolve, 350));
                const demoId = `demo-sale-${Date.now()}`;
                const created = {
                    id: demoId,
                    ...salePayload,
                    saletimestamp: salePayload.saleTimestamp || new Date().toISOString(),
                    totalamount: salePayload.totalAmount,
                    customername: salePayload.customerName,
                    paymentmethod: salePayload.paymentMethod,
                    items: (salePayload.items || []).map((item) => ({
                        ...item,
                        sale_id: demoId,
                    })),
                };
                pushDemoSessionSale(created);
                return created;
            }

            const staffId = user?.id || null;
            const staffName = user?.name || user?.username || 'Staff';

            if (salePayload.paymentMethod === 'Charge') {
                if (!salePayload.customerId) {
                    throw new Error(
                        "A registered customer is required for 'Charge to Account' transactions."
                    );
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
                saletimestamp: salePayload.saleTimestamp,
                totalamount: salePayload.totalAmount,
                customerid: salePayload.customerId,
                customername: salePayload.customerName,
                paymentmethod: salePayload.paymentMethod,
                amountreceived:
                    salePayload.paymentMethod === 'Charge' ? 0 : salePayload.amountReceived,
                changegiven:
                    salePayload.paymentMethod === 'Charge' ? 0 : salePayload.changeGiven,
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
                const { error: debtLogError } = await supabase
                    .from('customer_debts')
                    .insert({
                        customer_id: salePayload.customerId,
                        sale_id: newSaleId,
                        amount: salePayload.totalAmount,
                        remaining_balance: salePayload.totalAmount,
                        staff_id: staffId,
                        staff_name: staffName,
                        incurred_at: salePayload.saleTimestamp,
                        status: 'Unpaid',
                        notes: `Credit transaction #${newSaleId} approved by ${staffName}`,
                    });

                if (debtLogError) {
                    console.warn(
                        'useCreateSale: Warning - failed to write to customer_debts ledger:',
                        debtLogError.message
                    );
                }
            }

            const itemsToInsert = (salePayload.items || []).map((item) => {
                const base = item.basePrice || item.priceAtSale;
                const unitDiscount = currency(base).subtract(item.priceAtSale).value;
                const totalLineDiscount = currency(unitDiscount).multiply(item.quantity).value;

                const isCustom = Boolean(
                    item.is_custom ||
                    !item.productId ||
                    Number.isNaN(Number(item.productId)) ||
                    String(item.productId).startsWith('custom_')
                );

                return {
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

            const { error: itemsError } = await supabase
                .from('sale_items')
                .insert(itemsToInsert);

            if (itemsError) {
                throw new Error(
                    `Sale created (ID: ${newSaleId}), but failed to save items: ${itemsError.message}`
                );
            }

            for (const item of salePayload.items || []) {
                const isCustom = Boolean(
                    item.is_custom ||
                    !item.productId ||
                    Number.isNaN(Number(item.productId)) ||
                    String(item.productId).startsWith('custom_')
                );

                if (!isCustom && item.track_stock !== false && item.productId && item.quantity > 0) {
                    const { error: stockError } = await supabase.rpc('decrement_stock', {
                        product_id: Number(item.productId),
                        quantity_sold: item.quantity,
                        staff_id_input: staffId,
                    });
                    if (stockError) {
                        console.warn(
                            'useCreateSale: Failed to decrement stock for product',
                            item.productId,
                            stockError.message
                        );
                    }
                }
            }

            const currentUser = useStore.getState().user;
            if (salePayload.paymentMethod === 'Charge') {
                await logActivity({
                    user: currentUser,
                    action: 'APPROVE_UTANG',
                    entity_type: 'CUSTOMER_CREDIT',
                    description: `Approved ₱${Number(saleDataToInsert.totalamount).toFixed(2)} utang for ${saleDataToInsert.customername} by ${staffName} on ${new Date(salePayload.saleTimestamp).toLocaleString('en-US', { timeZone: 'Asia/Manila' })}`,
                });
            } else {
                await logActivity({
                    user: currentUser,
                    action: 'CREATE',
                    entity_type: 'SALE',
                    description: `Processed POS transaction for ${saleDataToInsert.customername || 'Walk-in'} (₱${Number(saleDataToInsert.totalamount).toFixed(2)})`,
                });
            }

            return { ...saleData, items: itemsToInsert };
        },

        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
                queryClient.invalidateQueries({ queryKey: ['products'] });
                queryClient.invalidateQueries({ queryKey: ['customers'] });
                queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                queryClient.invalidateQueries({ queryKey: ['sales', 'active-shift'] });
            } else {
                queryClient.invalidateQueries({ queryKey: ['daily-sales', true] });
            }
        },
    });
}