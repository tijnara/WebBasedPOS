// src/hooks/useCustomerMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const customersKey = ['customers'];

function resolveStoreId(override, userStoreId) {
    if (override === null || override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useSaveCustomerEntry() {
    const queryClient = useQueryClient();
    const currentUserId = useStore(s => s.user?.id);
    const currentUser = useStore(s => s.user);

    return useMutation({
        mutationFn: async ({
                               mode = 'new',
                               existingCustomerId = null,
                               name,
                               phone,
                               address,
                               email,
                               linkSales = true
                           }) => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo) {
                throw new Error('Customer registration is not available in demo mode.');
            }

            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to save customer records.');
            }

            let targetCustomerId = existingCustomerId;
            let customerName = name?.trim() || '';

            if (mode === 'new') {
                if (!customerName) throw new Error('Customer name is required.');

                const payload = {
                    store_id: storeId,
                    name: customerName,
                    phone: phone?.trim() || null,
                    address: address?.trim() || null,
                    email: email?.trim() || null,
                    created_by: currentUserId || user?.id || null,
                    created_at: new Date().toISOString(),
                    credit_balance: 0,
                    status: 'Active',
                    is_active: true
                };

                const { data: newCust, error: insertErr } = await supabase
                    .from('customers')
                    .insert([payload])
                    .select()
                    .single();

                if (insertErr) throw insertErr;
                targetCustomerId = newCust.id;
                customerName = newCust.name;

                await logActivity({
                    user: { ...user, store_id: storeId },
                    action: 'CREATE',
                    entity_type: 'CUSTOMER',
                    description: `Registered new customer: ${customerName} (Store #${storeId})`
                });
            } else {
                if (!isSameStoreAdmin(user)) {
                    throw new Error('Only this store owner’s administrator can merge or update existing customer profiles.');
                }
                if (!targetCustomerId) throw new Error('Please select an existing customer account.');

                const updates = {};
                if (phone !== undefined && phone !== null && phone.trim()) updates.phone = phone.trim();
                if (address !== undefined && address !== null && address.trim()) updates.address = address.trim();
                if (email !== undefined && email !== null && email.trim()) updates.email = email.trim();
                updates.status = 'Active';
                updates.is_active = true;

                if (Object.keys(updates).length > 0) {
                    const { error: updateErr } = await supabase
                        .from('customers')
                        .update(updates)
                        .eq('id', targetCustomerId)
                        .eq('store_id', storeId);

                    if (updateErr) throw updateErr;
                }

                await logActivity({
                    user: { ...user, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'CUSTOMER',
                    description: `Merged/updated customer profile #${targetCustomerId} (${customerName}) in Store #${storeId}`
                });
            }

            let linkedSalesCount = 0;
            if (linkSales && customerName && targetCustomerId) {
                const { data: updatedSales, error: salesErr } = await supabase
                    .from('sales')
                    .update({ customerid: targetCustomerId })
                    .eq('store_id', storeId)
                    .is('customerid', null)
                    .ilike('customername', customerName)
                    .select('id');

                if (!salesErr && updatedSales) {
                    linkedSalesCount = updatedSales.length;
                }
            }

            return { customerId: targetCustomerId, customerName, linkedSalesCount };
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: customersKey });
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            queryClient.invalidateQueries({ queryKey: ['missed-customers-v3'] });
            queryClient.invalidateQueries({ queryKey: ['missed-customers-direct-audit'] });
        }
    });
}

export function useCreateCustomer() {
    const queryClient = useQueryClient();
    const currentUserId = useStore(s => s.user?.id);

    return useMutation({
        mutationFn: async (customerPayload) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo) {
                throw new Error('Customer registration is not available in demo mode.');
            }

            const storeId = resolveStoreId(customerPayload?.store_id, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to register a customer.');
            }

            const capitalizeFirst = str => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

            const payload = {
                store_id: storeId,
                name: capitalizeFirst(customerPayload.name),
                email: customerPayload.email || null,
                phone: customerPayload.phone || null,
                address: customerPayload.address || null,
                created_at: customerPayload.created_at || new Date().toISOString(),
                created_by: currentUserId || currentUser?.id || null,
                credit_balance: 0,
                status: 'Active',
                is_active: true
            };

            const { data, error } = await supabase
                .from('customers')
                .insert([payload])
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'CUSTOMER',
                description: `Registered new customer: ${payload.name} (Store #${storeId})`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: customersKey });
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useUpdateCustomer() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (customer) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can update customer details.');
            }

            const storeId = resolveStoreId(customer?.store_id, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to update a customer.');
            }

            const { id, dateAdded, store_id: _ignoredStoreId, ...payload } = customer;
            if (!id) throw new Error('Customer ID is required.');

            const { data, error } = await supabase
                .from('customers')
                .update(payload)
                .eq('id', id)
                .eq('store_id', storeId)
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'CUSTOMER',
                description: `Updated customer details for: ${payload.name || `ID #${id}`} (Store #${storeId})`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: customersKey });
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useDeleteCustomer() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (customerId) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can delete customers.');
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to delete a customer.');
            }

            const { data: customerToDelete } = await supabase
                .from('customers')
                .select('name')
                .eq('id', customerId)
                .eq('store_id', storeId)
                .maybeSingle();

            const { error } = await supabase
                .from('customers')
                .delete()
                .eq('id', customerId)
                .eq('store_id', storeId);

            if (error) throw error;

            if (customerToDelete) {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'CUSTOMER',
                    description: `Deleted customer profile: ${customerToDelete.name} (Store #${storeId})`
                });
            }

            return customerId;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: customersKey });
            queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

export function useRepayDebt() {
    const queryClient = useQueryClient();
    const addToast = useStore(s => s.addToast);

    return useMutation({
        mutationFn: async ({ customerId, amount }) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can record debt repayments.');
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to record a repayment.');
            }

            const payAmount = Math.abs(Number(amount));
            if (!Number.isFinite(payAmount) || payAmount <= 0) {
                throw new Error('A valid positive payment amount is required.');
            }

            const { data: customer, error: lookupError } = await supabase
                .from('customers')
                .select('id, name, credit_balance')
                .eq('id', customerId)
                .eq('store_id', storeId)
                .maybeSingle();

            if (lookupError || !customer) {
                throw new Error('Customer not found in your store.');
            }

            const { error } = await supabase.rpc('update_customer_credit', {
                p_customer_id: customerId,
                p_amount: -payAmount
            });

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'CUSTOMER',
                description: `Recorded debt payment of ₱${payAmount} for ${customer?.name || `Customer #${customerId}`} (Store #${storeId})`
            });

            return { customerId, amount: payAmount };
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: customersKey });
            queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            addToast({ title: 'Payment Recorded', description: `Credit balance updated successfully.`, variant: 'success' });
        },
        onError: (error) => {
            console.error(error);
            addToast({ title: 'Error', description: error.message || 'Failed to record payment.', variant: 'destructive' });
        }
    });
}