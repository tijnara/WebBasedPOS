// src/hooks/useSales.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subDays, subHours } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import { getDemoSessionSales } from '../utils/demoSessionBuffer';
import currency from 'currency.js';

const PAGE_SIZE = 1000;

export function buildDemoSalesFeed() {
    const now = new Date();
    const specs = [
        { hoursAgo: 1, customer: 'Aling Rosa Eatery', prodId: 3, prodName: 'Refill(25)', price: 25, cost: 6, qty: 18, method: 'Credit', status: 'Unpaid', staff: 'Demo User' },
        { hoursAgo: 2, customer: 'Marco Villanueva', prodId: 2, prodName: 'Refill(30)', price: 30, cost: 8, qty: 10, method: 'Cash', status: 'Completed', staff: 'Demo Cashier' },
        { hoursAgo: 3, customer: 'Walk-in Customer', prodId: 'mock-p-6', prodName: 'Ice Tubes', price: 20, cost: 10, qty: 15, method: 'Cash', status: 'Completed', staff: 'Demo User' },
        { hoursAgo: 5, customer: 'Clarissa Mendoza', prodId: 'mock-p-4', prodName: 'Container (Slim)', price: 200, cost: 150, qty: 2, method: 'GCash', status: 'Completed', staff: 'Demo Cashier' },
        { hoursAgo: 25, customer: 'Laois Sunrise Bakery', prodId: 3, prodName: 'Refill(25)', price: 25, cost: 6, qty: 24, method: 'Credit', status: 'Unpaid', staff: 'Demo User' },
        { hoursAgo: 29, customer: 'Ramon & Tessa Clinic', prodId: 2, prodName: 'Refill(30)', price: 30, cost: 8, qty: 12, method: 'Cash', status: 'Completed', staff: 'Demo Cashier' },
        { hoursAgo: 50, customer: 'Bombay Store', prodId: 3, prodName: 'Refill(25)', price: 25, cost: 6, qty: 20, method: 'Credit', status: 'Unpaid', staff: 'Demo User' },
        { hoursAgo: 74, customer: 'Jimmy Dela Cruz', prodId: 30, prodName: 'Refill-Walk-in(20)', price: 20, cost: 5, qty: 14, method: 'Cash', status: 'Completed', staff: 'Demo Cashier' },
        { hoursAgo: 98, customer: 'Brgy. Laois Barangay Hall', prodId: 2, prodName: 'Refill(30)', price: 30, cost: 8, qty: 16, method: 'GCash', status: 'Completed', staff: 'Demo User' },
        { daysAgo: 6, customer: 'Elena Soriano', prodId: 3, prodName: 'Refill(25)', price: 25, cost: 6, qty: 12, method: 'Cash', status: 'Completed', staff: 'Demo Cashier' },
        { daysAgo: 8, customer: 'Aling Rosa Eatery', prodId: 3, prodName: 'Refill(25)', price: 25, cost: 6, qty: 22, method: 'Cash', status: 'Completed', staff: 'Demo User' },
        { daysAgo: 11, customer: 'Laois Sunrise Bakery', prodId: 2, prodName: 'Refill(30)', price: 30, cost: 8, qty: 18, method: 'GCash', status: 'Completed', staff: 'Demo User' }
    ];

    const seeded = specs.map((s, idx) => {
        const ts = s.daysAgo ? subDays(now, s.daysAgo) : subHours(now, s.hoursAgo || 1);
        const total = Number((s.qty * s.price).toFixed(2));
        return {
            id: `demo-s-${1000 + idx}`,
            saleTimestamp: ts,
            totalAmount: total,
            amountReceived: s.method === 'Credit' ? 0 : total,
            changeGiven: 0,
            customerId: `mock-c-${(idx % 6) + 1}`,
            customerName: s.customer,
            sale_items: [
                {
                    product_id: s.prodId,
                    productId: s.prodId,
                    productName: s.prodName,
                    productPrice: s.price,
                    quantity: s.qty,
                    price_at_sale: s.price,
                    cost_at_sale: s.cost,
                    subtotal: total,
                    track_stock: String(s.prodId).startsWith('mock-p-')
                }
            ],
            items: [
                {
                    product_id: s.prodId,
                    productId: s.prodId,
                    productName: s.prodName,
                    productPrice: s.price,
                    quantity: s.qty,
                    price_at_sale: s.price,
                    cost_at_sale: s.cost,
                    subtotal: total
                }
            ],
            paymentMethod: s.method,
            status: s.status,
            createdBy: s.staff,
            userColor: idx % 2 === 0 ? '#8DB600' : '#3B82F6'
        };
    });

    const sessionAdded = getDemoSessionSales().map((s) => ({
        ...s,
        saleTimestamp: s.saleTimestamp ? new Date(s.saleTimestamp) : new Date(),
        totalAmount: Number(s.totalAmount ?? s.totalamount) || 0,
        amountReceived: Number(s.amountReceived) || 0,
        changeGiven: Number(s.changeGiven) || 0,
        customerName: s.customerName || s.customername || 'Walk-in',
        paymentMethod: s.paymentMethod || s.paymentmethod || 'Cash',
        status: s.status || 'Completed',
        createdBy: s.createdBy || 'Demo User',
        sale_items: Array.isArray(s.items) ? s.items : []
    }));

    return [...sessionAdded, ...seeded];
}

function mapSaleRow(s) {
    return {
        id: s.id,
        saleTimestamp: s.saletimestamp ? new Date(s.saletimestamp) : new Date(),
        totalAmount: currency(s.totalamount).value || 0,
        amountReceived: currency(s.amountreceived).value || 0,
        changeGiven: currency(s.changegiven).value || 0,
        customerId: s.customerid || s.customerId,
        customerName: s.customername || 'Walk-in',
        createdBy: s.users?.name || s.created_by || 'N/A',
        userColor: s.users?.color || '#374151',
        sale_items: Array.isArray(s.sale_items)
            ? s.sale_items.map((item) => ({
                ...item,
                productId: item.product_id,
                productName: item.product?.name || item.product_name || '',
                price_at_sale: item.price_at_sale || 0,
                track_stock: item.product?.track_stock
            }))
            : [],
        paymentMethod: s.paymentmethod || 'Cash',
        status: s.status || 'Completed'
    };
}

export function useSales({
                             searchTerm,
                             startDate,
                             endDate,
                             productName,
                             productId,
                             page = 1,
                             itemsPerPage = 10,
                             fetchAll = false
                         } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: [
            'sales',
            isDemo,
            searchTerm,
            startDate,
            endDate,
            productName,
            productId,
            page,
            itemsPerPage,
            fetchAll
        ],
        queryFn: async () => {
            if (isDemo) {
                let filtered = buildDemoSalesFeed();
                if (searchTerm) {
                    const term = searchTerm.trim().toLowerCase();
                    filtered = filtered.filter(
                        (s) =>
                            (s.customerName && s.customerName.toLowerCase().includes(term)) ||
                            (s.status && s.status.toLowerCase().includes(term)) ||
                            (s.paymentMethod && s.paymentMethod.toLowerCase().includes(term)) ||
                            (s.createdBy && s.createdBy.toLowerCase().includes(term))
                    );
                }
                if (productId) {
                    filtered = filtered.filter(
                        (s) =>
                            s.sale_items &&
                            s.sale_items.some((i) => String(i.product_id) === String(productId))
                    );
                } else if (productName) {
                    const pName = productName.trim().toLowerCase();
                    filtered = filtered.filter(
                        (s) =>
                            s.sale_items &&
                            s.sale_items.some((i) => (i.productName || '').toLowerCase().includes(pName))
                    );
                }
                if (startDate) {
                    filtered = filtered.filter((s) => s.saleTimestamp >= startDate);
                }
                if (endDate) {
                    filtered = filtered.filter((s) => s.saleTimestamp <= endDate);
                }

                const totalCount = filtered.length;
                const totalPages = fetchAll ? 1 : Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const startIdx = fetchAll ? 0 : (page - 1) * itemsPerPage;
                const endIdx = fetchAll ? totalCount : startIdx + itemsPerPage;
                const paginated = filtered.slice(startIdx, endIdx);
                return { sales: paginated, totalPages, totalCount };
            }

            const hasProductFilter = productId || productName;
            const selectString = `
                *,
                sale_items${hasProductFilter ? '!inner' : ''} ( *, product:products ( name, price, track_stock ) ),
                users:created_by ( name, color )
            `;

            const applyFilters = (q) => {
                let next = q;
                if (searchTerm) {
                    const term = searchTerm.trim().toLowerCase().replace(/[%_\\]/g, '\\$&');
                    next = next.or(
                        `customername.ilike.%${term}%,status.ilike.%${term}%,paymentmethod.ilike.%${term}%`
                    );
                }
                if (productId) {
                    next = next.eq('sale_items.product_id', productId);
                } else if (productName) {
                    const pName = productName.trim().toLowerCase().replace(/[%_\\]/g, '\\$&');
                    next = next.ilike('sale_items.product_name', `%${pName}%`);
                }
                if (startDate) {
                    next = next.gte('saletimestamp', startDate.toISOString());
                }
                if (endDate) {
                    next = next.lte('saletimestamp', endDate.toISOString());
                }
                return next;
            };

            if (!fetchAll) {
                const startIndex = (page - 1) * itemsPerPage;
                const endIndex = startIndex + itemsPerPage - 1;

                const query = applyFilters(
                    supabase
                        .from('sales')
                        .select(selectString, { count: 'exact' })
                        .order('saletimestamp', { ascending: false })
                        .range(startIndex, endIndex)
                );

                const { data, error, count } = await query;
                if (error) {
                    console.error('useSales Error:', error);
                    throw error;
                }

                if (!data || !Array.isArray(data)) {
                    return { sales: [], totalPages: 1, totalCount: 0 };
                }

                const totalCount = count || 0;
                const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
                return { sales: data.map(mapSaleRow), totalPages, totalCount };
            }

            let from = 0;
            let hasMore = true;
            let totalCount = 0;
            const allRows = [];

            while (hasMore) {
                const batchQuery = applyFilters(
                    supabase
                        .from('sales')
                        .select(selectString, { count: from === 0 ? 'exact' : undefined })
                        .order('saletimestamp', { ascending: false })
                        .range(from, from + PAGE_SIZE - 1)
                );

                const { data, error, count } = await batchQuery;
                if (error) {
                    console.error('useSales fetchAll Error:', error);
                    throw error;
                }

                if (from === 0 && typeof count === 'number') {
                    totalCount = count;
                }

                if (data && data.length > 0) {
                    allRows.push(...data);
                    if (data.length < PAGE_SIZE) {
                        hasMore = false;
                    } else {
                        from += PAGE_SIZE;
                    }
                } else {
                    hasMore = false;
                }
            }

            return {
                sales: allRows.map(mapSaleRow),
                totalPages: 1,
                totalCount: totalCount || allRows.length
            };
        },
        staleTime: 1000 * 60 * 2
    });
}

export function useSettleSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ saleId, customerId, amount }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Settling sales is disabled.');
            }

            const payAmount = Number(amount);

            const { error: saleError } = await supabase
                .from('sales')
                .update({
                    status: 'Completed',
                    amountreceived: payAmount,
                    changegiven: 0
                })
                .eq('id', saleId);

            if (saleError) throw saleError;

            await supabase
                .from('customer_debts')
                .update({
                    remaining_balance: 0,
                    status: 'Paid'
                })
                .eq('sale_id', saleId);

            if (customerId) {
                const { data: cust } = await supabase
                    .from('customers')
                    .select('credit_balance')
                    .eq('id', customerId)
                    .maybeSingle();

                if (cust) {
                    const newBal = Math.max(0, Number(cust.credit_balance || 0) - payAmount);
                    await supabase
                        .from('customers')
                        .update({ credit_balance: newBal })
                        .eq('id', customerId);
                }
            }

            await logActivity({
                user,
                action: 'SETTLE_SALE',
                entity_type: 'SALE',
                description: `Settled unpaid transaction #${saleId} (₱${payAmount.toFixed(2)})`
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
                queryClient.invalidateQueries({ queryKey: ['customers'] });
                queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
                queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                addToast?.({
                    title: 'Payment Settled',
                    description: 'Transaction updated to Completed.',
                    variant: 'success'
                });
            }
        }
    });
}

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async (sale) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting sales is disabled.');
            }

            const saleId = sale.id;

            if (Array.isArray(sale.sale_items)) {
                for (const item of sale.sale_items) {
                    if (item.product_id && item.track_stock !== false && Number(item.quantity) > 0) {
                        const { data: prod } = await supabase
                            .from('products')
                            .select('stock_quantity, track_stock')
                            .eq('id', item.product_id)
                            .maybeSingle();

                        if (prod && prod.track_stock !== false && prod.stock_quantity !== null) {
                            await supabase
                                .from('products')
                                .update({
                                    stock_quantity: Number(prod.stock_quantity) + Number(item.quantity)
                                })
                                .eq('id', item.product_id);
                        }
                    }
                }
            }

            if (sale.paymentMethod === 'Charge') {
                await supabase
                    .from('customer_debts')
                    .delete()
                    .eq('sale_id', saleId);

                if (sale.customerId) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', sale.customerId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(
                            0,
                            Number(cust.credit_balance || 0) - Number(sale.totalAmount || 0)
                        );
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', sale.customerId);
                    }
                }
            }

            const { error: itemsErr } = await supabase
                .from('sale_items')
                .delete()
                .eq('sale_id', saleId);

            if (itemsErr) throw itemsErr;

            const { error: saleErr } = await supabase
                .from('sales')
                .delete()
                .eq('id', saleId);

            if (saleErr) throw saleErr;

            await logActivity({
                user,
                action: 'DELETE_SALE',
                entity_type: 'SALE',
                description: `Admin ${user?.name || 'Admin'} deleted sale #${saleId} (Customer: ${sale.customerName}, ₱${Number(sale.totalAmount).toFixed(2)})`
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
                queryClient.invalidateQueries({ queryKey: ['customers'] });
                queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
                queryClient.invalidateQueries({ queryKey: ['products'] });
                queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
                addToast?.({
                    title: 'Sale Deleted',
                    description: `Transaction #${saleId} has been deleted and inventory restored.`,
                    variant: 'success'
                });
            }
        },
        onError: (err) => {
            if (!isDemo) {
                addToast?.({ title: 'Deletion Failed', description: err.message, variant: 'destructive' });
            }
        }
    });
}

export function useUpdateSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);

    return useMutation({
        mutationFn: async ({ saleId, originalSale, updates }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating sales is disabled.');
            }

            const newPaymentMethod = updates.paymentMethod || originalSale.paymentMethod;
            const newStatus = updates.status || originalSale.status;
            const newAmountReceived =
                updates.amountReceived !== undefined
                    ? Number(updates.amountReceived)
                    : originalSale.amountReceived;
            const newChangeGiven =
                updates.changeGiven !== undefined
                    ? Number(updates.changeGiven)
                    : originalSale.changeGiven;
            const newCustomerName = updates.customerName || originalSale.customerName;

            if (originalSale.paymentMethod === 'Charge' && newPaymentMethod !== 'Charge') {
                await supabase
                    .from('customer_debts')
                    .update({ status: 'Paid', remaining_balance: 0 })
                    .eq('sale_id', saleId);

                if (originalSale.customerId) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', originalSale.customerId)
                        .maybeSingle();
                    if (cust) {
                        const newBal = Math.max(
                            0,
                            Number(cust.credit_balance || 0) - Number(originalSale.totalAmount || 0)
                        );
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', originalSale.customerId);
                    }
                }
            } else if (originalSale.paymentMethod !== 'Charge' && newPaymentMethod === 'Charge') {
                if (originalSale.customerId) {
                    await supabase.from('customer_debts').insert({
                        customer_id: originalSale.customerId,
                        sale_id: saleId,
                        amount: originalSale.totalAmount,
                        remaining_balance: originalSale.totalAmount,
                        staff_id: user?.id ?? null,
                        staff_name: user?.name || 'Admin',
                        incurred_at:
                            originalSale.saleTimestamp?.toISOString?.() || new Date().toISOString(),
                        status: 'Unpaid',
                        notes: `Converted to Charge by Admin ${user?.name || ''}`
                    });

                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', originalSale.customerId)
                        .maybeSingle();
                    if (cust) {
                        await supabase
                            .from('customers')
                            .update({
                                credit_balance:
                                    Number(cust.credit_balance || 0) +
                                    Number(originalSale.totalAmount)
                            })
                            .eq('id', originalSale.customerId);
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
                    ...(updates.saleTimestamp
                        ? { saletimestamp: updates.saleTimestamp.toISOString() }
                        : {})
                })
                .eq('id', saleId);

            if (updateErr) throw updateErr;

            await logActivity({
                user,
                action: 'UPDATE_SALE',
                entity_type: 'SALE',
                description: `Admin ${user?.name || 'Admin'} updated sale #${saleId} (Status: ${newStatus}, Payment: ${newPaymentMethod})`
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
                queryClient.invalidateQueries({ queryKey: ['customers'] });
                queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
                queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                addToast?.({
                    title: 'Sale Updated',
                    description: `Transaction #${saleId} details updated successfully.`,
                    variant: 'success'
                });
            }
        },
        onError: (err) => {
            if (!isDemo) {
                addToast?.({ title: 'Update Failed', description: err.message, variant: 'destructive' });
            }
        }
    });
}