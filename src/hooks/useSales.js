// src/hooks/useSales.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';
import currency from 'currency.js';

const MOCK_SALES = [
    {
        id: 'mock-s-1',
        saleTimestamp: new Date('2026-10-23T09:00:00'),
        totalAmount: 60.00,
        amountReceived: 100.00,
        customerId: 'mock-c-1',
        customerName: 'Demo Customer A',
        sale_items: [
            { productName: 'Mock Alkaline (5 Gal)', productPrice: 35.00, quantity: 1 },
            { productName: 'Mock Purified (5 Gal)', productPrice: 25.00, quantity: 1 }
        ],
        items: [
            { productName: 'Mock Alkaline (5 Gal)', productPrice: 35.00, quantity: 1 },
            { productName: 'Mock Purified (5 Gal)', productPrice: 25.00, quantity: 1 }
        ],
        paymentMethod: 'Cash',
        status: 'Completed',
        createdBy: 'Demo Staff A'
    },
    {
        id: 'mock-s-2',
        saleTimestamp: new Date('2026-10-22T15:30:00'),
        totalAmount: 99.00,
        amountReceived: 100.00,
        customerId: 'mock-c-2',
        customerName: 'Demo Customer B',
        sale_items: [
            { productName: 'Mock Product B', productPrice: 99.00, quantity: 1 }
        ],
        items: [
            { productName: 'Mock Product B', productPrice: 99.00, quantity: 1 }
        ],
        paymentMethod: 'GCash',
        status: 'Completed',
        createdBy: 'Demo Staff B'
    }
];

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useSales({ searchTerm, startDate, endDate, productName, productId, page = 1, itemsPerPage = 10, fetchAll = false, storeId = undefined } = {}) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['sales', targetStoreId ?? 'unresolved', isDemo, searchTerm, startDate, endDate, productName, productId, page, itemsPerPage, fetchAll],
        enabled: Boolean(isDemo) || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                await new Promise(resolve => setTimeout(resolve, 400));
                let filtered = MOCK_SALES;
                if (searchTerm) {
                    const term = searchTerm.trim().toLowerCase();
                    filtered = filtered.filter(s =>
                        (s.customerName && s.customerName.toLowerCase().includes(term)) ||
                        (s.status && s.status.toLowerCase().includes(term)) ||
                        (s.paymentMethod && s.paymentMethod.toLowerCase().includes(term)) ||
                        (s.createdBy && s.createdBy.toLowerCase().includes(term))
                    );
                }
                if (productId) {
                    filtered = filtered.filter(s =>
                        s.sale_items && s.sale_items.some(i => String(i.product_id) === String(productId))
                    );
                } else if (productName) {
                    const pName = productName.trim().toLowerCase();
                    filtered = filtered.filter(s =>
                        s.sale_items && s.sale_items.some(i => i.productName.toLowerCase().includes(pName))
                    );
                }
                if (startDate) {
                    filtered = filtered.filter(s => s.saleTimestamp >= startDate);
                }
                if (endDate) {
                    filtered = filtered.filter(s => s.saleTimestamp <= endDate);
                }

                const totalCount = filtered.length;
                const totalPages = fetchAll ? 1 : Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const startIdx = fetchAll ? 0 : (page - 1) * itemsPerPage;
                const endIdx = fetchAll ? totalCount : startIdx + itemsPerPage;
                const paginated = filtered.slice(startIdx, endIdx);
                return { sales: paginated, totalPages, totalCount };
            }

            if (!targetStoreId) return { sales: [], totalPages: 1, totalCount: 0 };

            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage - 1;

            const hasProductFilter = productId || productName;
            const selectString = `
                *,
                sale_items${hasProductFilter ? '!inner' : ''} ( *, product:products ( name, price, track_stock ) ),
                users:created_by ( name, color )
            `;

            let query = supabase
                .from('sales')
                .select(selectString, { count: 'exact' })
                .eq('store_id', targetStoreId)
                .order('saletimestamp', { ascending: false });

            if (!fetchAll) {
                query = query.range(startIndex, endIndex);
            }

            if (searchTerm) {
                const term = searchTerm.trim().toLowerCase();
                query = query.or(
                    `customername.ilike.%${term}%,status.ilike.%${term}%,paymentmethod.ilike.%${term}%`
                );
            }
            if (productId) {
                query = query.eq('sale_items.product_id', productId);
            } else if (productName) {
                const pName = productName.trim().toLowerCase();
                query = query.ilike('sale_items.product_name', `%${pName}%`);
            }
            if (startDate) {
                query = query.gte('saletimestamp', startDate.toISOString());
            }
            if (endDate) {
                query = query.lte('saletimestamp', endDate.toISOString());
            }

            const { data, error, count } = await query;
            if (error) {
                console.error("useSales Error:", error);
                throw error;
            }

            if (!data || !Array.isArray(data)) return { sales: [], totalPages: 1, totalCount: 0 };

            const sales = data.map(s => ({
                id: s.id,
                saleTimestamp: s.saletimestamp ? new Date(s.saletimestamp) : new Date(),
                totalAmount: currency(s.totalamount).value || 0,
                amountReceived: currency(s.amountreceived).value || 0,
                changeGiven: currency(s.changegiven).value || 0,
                customerId: s.customerid || s.customerId,
                customerName: s.customername || 'Walk-in',
                createdBy: s.users?.name || s.created_by || 'N/A',
                userColor: s.users?.color || '#374151',
                sale_items: Array.isArray(s.sale_items) ? s.sale_items.map(item => ({
                    ...item,
                    productId: item.product_id,
                    productName: item.product?.name || item.product_name || '',
                    price_at_sale: item.price_at_sale || 0,
                    track_stock: item.product?.track_stock
                })) : [],
                paymentMethod: s.paymentmethod || 'Cash',
                status: s.status || 'Completed'
            }));

            const totalCount = count || 0;
            const totalPages = fetchAll ? 1 : Math.max(1, Math.ceil(totalCount / itemsPerPage));
            return { sales, totalPages, totalCount };
        },
        staleTime: 1000 * 60 * 2,
    });
}

export function useSettleSale() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async ({ saleId, customerId, amount }) => {
            const currentUser = useStore.getState().user || user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can settle credit sales.');
            }
            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const payAmount = Number(amount);

            const { error: saleError } = await supabase
                .from('sales')
                .update({
                    status: 'Completed',
                    amountreceived: payAmount,
                    changegiven: 0
                })
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (saleError) throw saleError;

            await supabase
                .from('customer_debts')
                .update({
                    remaining_balance: 0,
                    status: 'Paid'
                })
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            if (customerId) {
                const { data: cust } = await supabase
                    .from('customers')
                    .select('credit_balance')
                    .eq('id', customerId)
                    .eq('store_id', storeId)
                    .maybeSingle();

                if (cust) {
                    const newBal = Math.max(0, Number(cust.credit_balance || 0) - payAmount);
                    await supabase
                        .from('customers')
                        .update({ credit_balance: newBal })
                        .eq('id', customerId)
                        .eq('store_id', storeId);
                }
            }

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'SETTLE_SALE',
                entity_type: 'SALE',
                description: `Settled unpaid transaction #${saleId} (₱${payAmount.toFixed(2)})`
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            addToast({ title: 'Payment Settled', description: 'Transaction updated to Completed.', variant: 'success' });
        },
        onError: (err) => {
            addToast({ title: 'Settlement Failed', description: err.message, variant: 'destructive' });
        }
    });
}

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async (sale) => {
            const currentUser = useStore.getState().user || user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can delete sales.');
            }
            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const saleId = sale.id;

            if (Array.isArray(sale.sale_items)) {
                for (const item of sale.sale_items) {
                    if (item.product_id && item.track_stock !== false && Number(item.quantity) > 0) {
                        const { data: prod } = await supabase
                            .from('products')
                            .select('stock_quantity, track_stock')
                            .eq('id', item.product_id)
                            .eq('store_id', storeId)
                            .maybeSingle();

                        if (prod && prod.track_stock !== false && prod.stock_quantity !== null) {
                            await supabase
                                .from('products')
                                .update({
                                    stock_quantity: Number(prod.stock_quantity) + Number(item.quantity)
                                })
                                .eq('id', item.product_id)
                                .eq('store_id', storeId);
                        }
                    }
                }
            }

            if (sale.paymentMethod === 'Charge') {
                await supabase
                    .from('customer_debts')
                    .delete()
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId);

                if (sale.customerId) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', sale.customerId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(0, Number(cust.credit_balance || 0) - Number(sale.totalAmount || 0));
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', sale.customerId)
                            .eq('store_id', storeId);
                    }
                }
            }

            const { error: itemsErr } = await supabase
                .from('sale_items')
                .delete()
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            if (itemsErr) throw itemsErr;

            const { error: saleErr } = await supabase
                .from('sales')
                .delete()
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (saleErr) throw saleErr;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'DELETE_SALE',
                entity_type: 'SALE',
                description: `Admin ${currentUser?.name || 'Admin'} deleted sale #${saleId} (Customer: ${sale.customerName}, ₱${Number(sale.totalAmount).toFixed(2)})`
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            addToast({ title: 'Sale Deleted', description: `Transaction #${saleId} has been deleted and inventory restored.`, variant: 'success' });
        },
        onError: (err) => {
            addToast({ title: 'Deletion Failed', description: err.message, variant: 'destructive' });
        }
    });
}

export function useUpdateSale() {
    const queryClient = useQueryClient();
    const { addToast, user } = useStore();

    return useMutation({
        mutationFn: async ({ saleId, originalSale, updates }) => {
            const currentUser = useStore.getState().user || user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can update sales.');
            }
            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const newPaymentMethod = updates.paymentMethod || originalSale.paymentMethod;
            const newStatus = updates.status || originalSale.status;
            const newAmountReceived = updates.amountReceived !== undefined ? Number(updates.amountReceived) : originalSale.amountReceived;
            const newChangeGiven = updates.changeGiven !== undefined ? Number(updates.changeGiven) : originalSale.changeGiven;
            const newCustomerName = updates.customerName || originalSale.customerName;

            if (originalSale.paymentMethod === 'Charge' && newPaymentMethod !== 'Charge') {
                await supabase
                    .from('customer_debts')
                    .update({ status: 'Paid', remaining_balance: 0 })
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId);

                if (originalSale.customerId) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', originalSale.customerId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(0, Number(cust.credit_balance || 0) - Number(originalSale.totalAmount || 0));
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', originalSale.customerId)
                            .eq('store_id', storeId);
                    }
                }
            } else if (originalSale.paymentMethod !== 'Charge' && newPaymentMethod === 'Charge') {
                if (originalSale.customerId) {
                    await supabase.from('customer_debts').insert({
                        store_id: storeId,
                        customer_id: originalSale.customerId,
                        sale_id: saleId,
                        amount: originalSale.totalAmount,
                        remaining_balance: originalSale.totalAmount,
                        staff_id: currentUser?.id,
                        staff_name: currentUser?.name || 'Admin',
                        incurred_at: originalSale.saleTimestamp?.toISOString?.() || new Date().toISOString(),
                        status: 'Unpaid',
                        notes: `Converted to Charge by Admin ${currentUser?.name || ''}`
                    });

                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', originalSale.customerId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        await supabase
                            .from('customers')
                            .update({ credit_balance: Number(cust.credit_balance || 0) + Number(originalSale.totalAmount) })
                            .eq('id', originalSale.customerId)
                            .eq('store_id', storeId);
                    }
                }
            }

            const { error: updateErr } = await supabase
                .from('sales')
                .update({
                    paymentmethod: newPaymentMethod,
                    status: newStatus,
                    amountreceived: newAmountReceived,
                    changegiven: newChangeGiven,
                    customername: newCustomerName,
                    ...(updates.saleTimestamp ? { saletimestamp: updates.saleTimestamp.toISOString() } : {})
                })
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (updateErr) throw updateErr;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE_SALE',
                entity_type: 'SALE',
                description: `Admin ${currentUser?.name || 'Admin'} updated sale #${saleId} (Status: ${newStatus}, Payment: ${newPaymentMethod})`
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            addToast({ title: 'Sale Updated', description: `Transaction #${saleId} details updated successfully.`, variant: 'success' });
        },
        onError: (err) => {
            addToast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
        }
    });
}