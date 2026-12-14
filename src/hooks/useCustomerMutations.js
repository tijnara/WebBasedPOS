// src/hooks/useCustomerMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const customersKey = ['customers'];

export function useSaveCustomerEntry() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async ({
                               mode = 'new',
                               existingCustomerId = null,
                               name,
                               phone,
                               address,
                               email,
                               linkSales = true,
                           }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Customer changes are disabled.');
            }

            let targetCustomerId = existingCustomerId;
            let customerName = name?.trim() || '';

            if (mode === 'new') {
                if (!customerName) throw new Error('Customer name is required.');

                const payload = {
                    name: customerName,
                    phone: phone?.trim() || null,
                    address: address?.trim() || null,
                    email: email?.trim() || null,
                    created_by: currentUser?.id || null,
                    created_at: new Date().toISOString(),
                    credit_balance: 0,
                    status: 'Active',
                    is_active: true,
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
                    user: currentUser,
                    action: 'CREATE',
                    entity_type: 'CUSTOMER',
                    description: `Registered new customer: ${customerName}`,
                });
            } else {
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
                        .eq('id', targetCustomerId);

                    if (updateErr) throw updateErr;
                }

                await logActivity({
                    user: currentUser,
                    action: 'UPDATE',
                    entity_type: 'CUSTOMER',
                    description: `Merged/updated customer profile #${targetCustomerId} (${customerName})`,
                });
            }

            let linkedSalesCount = 0;
            if (linkSales && customerName && targetCustomerId) {
                const { data: updatedSales, error: salesErr } = await supabase
                    .from('sales')
                    .update({ customerid: targetCustomerId })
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
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: customersKey });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
                queryClient.invalidateQueries({ queryKey: ['sales'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                queryClient.invalidateQueries({ queryKey: ['missed-customers-v3'] });
                queryClient.invalidateQueries({ queryKey: ['missed-customers-direct-audit'] });
            }
        },
    });
}

export function useCreateCustomer() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (customerPayload) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating customers is disabled.');
            }

            const capitalizeFirst = (str) =>
                str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

            const payload = {
                name: capitalizeFirst(customerPayload.name),
                email: customerPayload.email || null,
                phone: customerPayload.phone || null,
                address: customerPayload.address || null,
                created_at: customerPayload.created_at || new Date().toISOString(),
                created_by: currentUser?.id || null,
                credit_balance: 0,
                status: 'Active',
                is_active: true,
            };

            const { data, error } = await supabase
                .from('customers')
                .insert([payload])
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'CUSTOMER',
                description: `Registered new customer: ${payload.name}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: customersKey });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateCustomer() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (customer) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating customers is disabled.');
            }

            const { id, dateAdded, ...payload } = customer;
            const { data, error } = await supabase
                .from('customers')
                .update(payload)
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'CUSTOMER',
                description: `Updated customer details for: ${payload.name || `ID #${id}`}`,
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: customersKey });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useDeleteCustomer() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (customerId) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting customers is disabled.');
            }

            const { data: customerToDelete } = await supabase
                .from('customers')
                .select('name')
                .eq('id', customerId)
                .maybeSingle();

            const { error } = await supabase
                .from('customers')
                .delete()
                .eq('id', customerId);

            if (error) throw error;

            if (customerToDelete) {
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'CUSTOMER',
                    description: `Deleted customer profile: ${customerToDelete.name}`,
                });
            }

            return customerId;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: customersKey });
                queryClient.invalidateQueries({ queryKey: ['customers-all-lookup'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useRepayDebt() {
    const queryClient = useQueryClient();
    const addToast = useStore((s) => s.addToast);
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async ({ customerId, amount }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Recording repayments is disabled.');
            }

            const { data: customer } = await supabase
                .from('customers')
                .select('name')
                .eq('id', customerId)
                .maybeSingle();

            const { error } = await supabase.rpc('update_customer_credit', {
                p_customer_id: customerId,
                p_amount: -Math.abs(amount),
            });

            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'CUSTOMER',
                description: `Recorded debt payment of ₱${amount} for ${customer?.name || `Customer #${customerId}`}`,
            });

            return { customerId, amount };
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: customersKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                addToast?.({
                    title: 'Payment Recorded',
                    description: 'Credit balance updated successfully.',
                    variant: 'success',
                });
            }
        },
        onError: (error) => {
            if (!isDemo) {
                addToast?.({
                    title: 'Error',
                    description: error.message || 'Failed to record payment.',
                    variant: 'destructive',
                });
            }
        },
    });
}