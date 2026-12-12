// src/hooks/useSales.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';
import currency from 'currency.js';

const DEMO_STORE_ID = 900001;

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
}

function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

function escapePostgrestLike(raw) {
    return String(raw || '').replace(/[%_\\"]/g, '\\$&');
}

function toDateBoundary(val, isEnd = false) {
    if (!val) return null;
    if (val instanceof Date) {
        return Number.isNaN(val.getTime()) ? null : val;
    }
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return new Date(
            `${trimmed}T${isEnd ? '23:59:59.999' : '00:00:00.000'}+08:00`
        );
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getSyntheticDemoSales() {
    const now = Date.now();
    const items1 = [
        {
            id: 9511,
            product_id: 9203,
            productId: 9203,
            product_name: 'Refill(30)',
            productName: 'Refill(30)',
            price_at_sale: 30.0,
            productPrice: 30.0,
            quantity: 10,
            subtotal: 300.0,
            track_stock: false,
        },
    ];
    const items2 = [
        {
            id: 9512,
            product_id: 9201,
            productId: 9201,
            product_name: 'Refill-Walk-in(20)',
            productName: 'Refill-Walk-in(20)',
            price_at_sale: 20.0,
            productPrice: 20.0,
            quantity: 6,
            subtotal: 120.0,
            track_stock: false,
        },
    ];
    const items3 = [
        {
            id: 9513,
            product_id: 9202,
            productId: 9202,
            product_name: 'Refill(25)',
            productName: 'Refill(25)',
            price_at_sale: 25.0,
            productPrice: 25.0,
            quantity: 10,
            subtotal: 250.0,
            track_stock: false,
        },
    ];

    return [
        {
            id: 9501,
            saleTimestamp: new Date(now - 22 * 60 * 1000),
            totalAmount: 300.0,
            amountReceived: 300.0,
            changeGiven: 0.0,
            customerId: 9302,
            customerName: 'Greenleaf Bakery (Demo)',
            sale_items: items1,
            items: items1,
            paymentMethod: 'Cash',
            status: 'Completed',
            createdBy: 'Demo Admin',
            userColor: '#6ABF45',
        },
        {
            id: 9502,
            saleTimestamp: new Date(now - 68 * 60 * 1000),
            totalAmount: 120.0,
            amountReceived: 120.0,
            changeGiven: 0.0,
            customerId: null,
            customerName: 'Walk-in Customer (Demo)',
            sale_items: items2,
            items: items2,
            paymentMethod: 'GCash',
            status: 'Completed',
            createdBy: 'Demo Admin',
            userColor: '#6ABF45',
        },
        {
            id: 9503,
            saleTimestamp: new Date(now - 145 * 60 * 1000),
            totalAmount: 250.0,
            amountReceived: 0.0,
            changeGiven: 0.0,
            customerId: 9301,
            customerName: 'Sunrise Eatery (Demo)',
            sale_items: items3,
            items: items3,
            paymentMethod: 'Charge',
            status: 'Unpaid',
            createdBy: 'Sample Delivery Rider (Demo)',
            userColor: '#06B6D4',
        },
    ];
}

function assertWritableAdminSession(fallbackUser, actionLabel) {
    const currentUser = useStore.getState().user || fallbackUser;
    if (
        !currentUser ||
        currentUser.isDemo ||
        Number(currentUser.store_id) === DEMO_STORE_ID
    ) {
        throw new Error('Demo Mode is read-only. Sale transactions cannot be modified.');
    }
    if (!isSameStoreAdmin(currentUser)) {
        throw new Error(`Only this store owner’s administrator can ${actionLabel}.`);
    }
    const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
    if (!storeId) {
        throw new Error(`A valid store_id is required to ${actionLabel}.`);
    }
    return { currentUser, storeId };
}

export function useSales({
                             searchTerm,
                             startDate,
                             endDate,
                             productName,
                             productId,
                             page = 1,
                             itemsPerPage = 10,
                             fetchAll = false,
                             storeId = undefined,
                         } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const startBound = toDateBoundary(startDate, false);
    const endBound = toDateBoundary(endDate, true);

    return useQuery({
        queryKey: [
            'sales',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            searchTerm || '',
            startBound?.toISOString() || null,
            endBound?.toISOString() || null,
            productName || '',
            productId || null,
            page,
            itemsPerPage,
            fetchAll,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                let filtered = getSyntheticDemoSales();

                if (searchTerm) {
                    const term = searchTerm.trim().toLowerCase();
                    filtered = filtered.filter(
                        (s) =>
                            (s.customerName &&
                                s.customerName.toLowerCase().includes(term)) ||
                            (s.status && s.status.toLowerCase().includes(term)) ||
                            (s.paymentMethod &&
                                s.paymentMethod.toLowerCase().includes(term)) ||
                            (s.createdBy && s.createdBy.toLowerCase().includes(term))
                    );
                }
                if (productId) {
                    filtered = filtered.filter(
                        (s) =>
                            s.sale_items &&
                            s.sale_items.some(
                                (i) =>
                                    String(i.product_id ?? i.productId) ===
                                    String(productId)
                            )
                    );
                } else if (productName) {
                    const pName = productName.trim().toLowerCase();
                    filtered = filtered.filter(
                        (s) =>
                            s.sale_items &&
                            s.sale_items.some((i) =>
                                String(i.productName || '')
                                    .toLowerCase()
                                    .includes(pName)
                            )
                    );
                }
                if (startBound) {
                    filtered = filtered.filter((s) => s.saleTimestamp >= startBound);
                }
                if (endBound) {
                    filtered = filtered.filter((s) => s.saleTimestamp <= endBound);
                }

                const totalCount = filtered.length;
                const totalPages = fetchAll
                    ? 1
                    : Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), totalPages);
                const startIdx = fetchAll ? 0 : (safePage - 1) * itemsPerPage;
                const endIdx = fetchAll ? totalCount : startIdx + itemsPerPage;
                const paginated = filtered.slice(startIdx, endIdx);
                return { sales: paginated, totalPages, totalCount };
            }

            if (!targetStoreId) return { sales: [], totalPages: 1, totalCount: 0 };

            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage - 1;

            const hasProductFilter = Boolean(productId || productName);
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

            if (searchTerm && searchTerm.trim()) {
                const safeTerm = escapePostgrestLike(searchTerm.trim().toLowerCase());
                query = query.or(
                    `customername.ilike."%${safeTerm}%",status.ilike."%${safeTerm}%",paymentmethod.ilike."%${safeTerm}%"`
                );
            }
            if (productId) {
                query = query.eq('sale_items.product_id', productId);
            } else if (productName && productName.trim()) {
                const safeProd = escapePostgrestLike(productName.trim().toLowerCase());
                query = query.ilike('sale_items.product_name', `%${safeProd}%`);
            }
            if (startBound) {
                query = query.gte('saletimestamp', startBound.toISOString());
            }
            if (endBound) {
                query = query.lte('saletimestamp', endBound.toISOString());
            }

            const { data, error, count } = await query;
            if (error) {
                console.error('useSales Error:', error);
                throw error;
            }

            if (!data || !Array.isArray(data)) {
                return { sales: [], totalPages: 1, totalCount: 0 };
            }

            const sales = data.map((s) => ({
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
                        track_stock: item.product?.track_stock,
                    }))
                    : [],
                paymentMethod: s.paymentmethod || 'Cash',
                status: s.status || 'Completed',
            }));

            const totalCount = count || 0;
            const totalPages = fetchAll
                ? 1
                : Math.max(1, Math.ceil(totalCount / itemsPerPage));
            return { sales, totalPages, totalCount };
        },
        staleTime: 1000 * 60 * 2,
    });
}

export function useSettleSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ saleId, customerId, amount }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'settle credit sales'
            );

            const { data: existingSale, error: lookupErr } = await supabase
                .from('sales')
                .select('id, status, totalamount, customerid')
                .eq('id', saleId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (lookupErr) throw lookupErr;
            if (!existingSale) {
                throw new Error('Sale transaction not found in your store.');
            }
            if (String(existingSale.status || '').toLowerCase() === 'completed') {
                throw new Error('This transaction has already been settled.');
            }

            const payAmount = Math.max(
                0,
                Number(amount ?? existingSale.totalamount) || 0
            );

            const { error: saleError } = await supabase
                .from('sales')
                .update({
                    status: 'Completed',
                    amountreceived: payAmount,
                    changegiven: 0,
                })
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (saleError) throw saleError;

            await supabase
                .from('customer_debts')
                .update({
                    remaining_balance: 0,
                    status: 'Paid',
                })
                .eq('sale_id', saleId)
                .eq('store_id', storeId);

            const resolvedCustomerId = customerId || existingSale.customerid;
            if (resolvedCustomerId && payAmount > 0) {
                const { data: cust } = await supabase
                    .from('customers')
                    .select('credit_balance')
                    .eq('id', resolvedCustomerId)
                    .eq('store_id', storeId)
                    .maybeSingle();

                if (cust) {
                    const newBal = Math.max(
                        0,
                        Number(cust.credit_balance || 0) - payAmount
                    );
                    await supabase
                        .from('customers')
                        .update({ credit_balance: newBal })
                        .eq('id', resolvedCustomerId)
                        .eq('store_id', storeId);
                }
            }

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'SETTLE_SALE',
                entity_type: 'SALE',
                description: `Settled unpaid transaction #${saleId} (₱${payAmount.toFixed(2)})`,
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({
                title: 'Payment Settled',
                description: 'Transaction updated to Completed.',
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Settlement Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useDeleteSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async (sale) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'delete sales'
            );

            const saleId = sale?.id ?? sale?.saleId;
            if (!saleId) throw new Error('A valid sale ID is required.');

            // Verify ownership in DB before adjusting stock or credit balances
            const { data: dbSale, error: lookupErr } = await supabase
                .from('sales')
                .select('id, customerid, customername, totalamount, paymentmethod, status')
                .eq('id', saleId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (lookupErr) throw lookupErr;
            if (!dbSale) {
                throw new Error('Sale transaction not found in your store.');
            }

            let lineItems = Array.isArray(sale?.sale_items) ? sale.sale_items : null;
            if (!lineItems) {
                const { data: fetchedItems } = await supabase
                    .from('sale_items')
                    .select('product_id, quantity')
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId);
                lineItems = fetchedItems || [];
            }

            for (const item of lineItems) {
                const prodId = item.product_id ?? item.productId;
                const qty = Number(item.quantity) || 0;
                if (prodId && item.track_stock !== false && qty > 0) {
                    const { data: prod } = await supabase
                        .from('products')
                        .select('stock_quantity, track_stock, category')
                        .eq('id', prodId)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (
                        prod &&
                        prod.track_stock !== false &&
                        prod.category !== 'Refills/Services' &&
                        prod.stock_quantity !== null
                    ) {
                        await supabase
                            .from('products')
                            .update({
                                stock_quantity: Number(prod.stock_quantity) + qty,
                            })
                            .eq('id', prodId)
                            .eq('store_id', storeId);
                    }
                }
            }

            if (dbSale.paymentmethod === 'Charge') {
                const { data: debtRow } = await supabase
                    .from('customer_debts')
                    .select('id, remaining_balance')
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId)
                    .maybeSingle();

                // Only reverse remaining unpaid balance (avoid subtracting already-settled charge sales)
                const unpaidToReverse = debtRow
                    ? Number(debtRow.remaining_balance) || 0
                    : String(dbSale.status || '').toLowerCase() === 'unpaid'
                        ? Number(dbSale.totalamount) || 0
                        : 0;

                await supabase
                    .from('customer_debts')
                    .delete()
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId);

                if (dbSale.customerid && unpaidToReverse > 0) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', dbSale.customerid)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(
                            0,
                            Number(cust.credit_balance || 0) - unpaidToReverse
                        );
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', dbSale.customerid)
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
                description: `Admin ${currentUser?.name || 'Admin'} deleted sale #${saleId} (Customer: ${dbSale.customername || 'Walk-in'}, ₱${Number(dbSale.totalamount || 0).toFixed(2)})`,
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({
                title: 'Sale Deleted',
                description: `Transaction #${saleId} has been deleted and inventory restored.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Deletion Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}

export function useUpdateSale() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ saleId, originalSale, updates }) => {
            const { currentUser, storeId } = assertWritableAdminSession(
                user,
                'update sales'
            );

            const { data: existingSale, error: lookupErr } = await supabase
                .from('sales')
                .select('id, status, totalamount, customerid, paymentmethod')
                .eq('id', saleId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (lookupErr) throw lookupErr;
            if (!existingSale) {
                throw new Error('Sale transaction not found in your store.');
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

            if (
                existingSale.paymentmethod === 'Charge' &&
                newPaymentMethod !== 'Charge'
            ) {
                const { data: debtRow } = await supabase
                    .from('customer_debts')
                    .select('remaining_balance')
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId)
                    .maybeSingle();

                const unpaidToClear = debtRow
                    ? Number(debtRow.remaining_balance) || 0
                    : String(existingSale.status || '').toLowerCase() === 'unpaid'
                        ? Number(existingSale.totalamount) || 0
                        : 0;

                await supabase
                    .from('customer_debts')
                    .update({ status: 'Paid', remaining_balance: 0 })
                    .eq('sale_id', saleId)
                    .eq('store_id', storeId);

                if (existingSale.customerid && unpaidToClear > 0) {
                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', existingSale.customerid)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        const newBal = Math.max(
                            0,
                            Number(cust.credit_balance || 0) - unpaidToClear
                        );
                        await supabase
                            .from('customers')
                            .update({ credit_balance: newBal })
                            .eq('id', existingSale.customerid)
                            .eq('store_id', storeId);
                    }
                }
            } else if (
                existingSale.paymentmethod !== 'Charge' &&
                newPaymentMethod === 'Charge'
            ) {
                if (existingSale.customerid) {
                    const incurredIso =
                        originalSale.saleTimestamp?.toISOString?.() ||
                        new Date().toISOString();

                    await supabase.from('customer_debts').insert({
                        store_id: storeId,
                        customer_id: existingSale.customerid,
                        sale_id: saleId,
                        amount: existingSale.totalamount,
                        remaining_balance: existingSale.totalamount,
                        staff_id: toNumericUserId(currentUser?.id),
                        staff_name: currentUser?.name || 'Admin',
                        incurred_at: incurredIso,
                        status: 'Unpaid',
                        notes: `Converted to Charge by Admin ${currentUser?.name || ''}`,
                    });

                    const { data: cust } = await supabase
                        .from('customers')
                        .select('credit_balance')
                        .eq('id', existingSale.customerid)
                        .eq('store_id', storeId)
                        .maybeSingle();

                    if (cust) {
                        await supabase
                            .from('customers')
                            .update({
                                credit_balance:
                                    Number(cust.credit_balance || 0) +
                                    Number(existingSale.totalamount || 0),
                            })
                            .eq('id', existingSale.customerid)
                            .eq('store_id', storeId);
                    }
                }
            }

            const updatedTimestampIso = updates.saleTimestamp
                ? updates.saleTimestamp instanceof Date
                    ? updates.saleTimestamp.toISOString()
                    : new Date(updates.saleTimestamp).toISOString()
                : undefined;

            const { error: updateErr } = await supabase
                .from('sales')
                .update({
                    paymentmethod: newPaymentMethod,
                    status: newStatus,
                    amountreceived: newAmountReceived,
                    changegiven: newChangeGiven,
                    customername: newCustomerName,
                    ...(updatedTimestampIso ? { saletimestamp: updatedTimestampIso } : {}),
                })
                .eq('id', saleId)
                .eq('store_id', storeId);

            if (updateErr) throw updateErr;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE_SALE',
                entity_type: 'SALE',
                description: `Admin ${currentUser?.name || 'Admin'} updated sale #${saleId} (Status: ${newStatus}, Payment: ${newPaymentMethod})`,
            });

            return saleId;
        },
        onSuccess: (saleId) => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customer_debts'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
            queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({
                title: 'Sale Updated',
                description: `Transaction #${saleId} details updated successfully.`,
                variant: 'success',
            });
        },
        onError: (err) => {
            if (!useStore.getState()?.user?.isDemo) {
                addToast({
                    title: 'Update Failed',
                    description: err.message,
                    variant: 'destructive',
                });
            }
        },
    });
}