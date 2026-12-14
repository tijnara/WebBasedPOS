// src/hooks/useProductMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const productsKey = ['products'];

export function useCreateProduct() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (newProduct) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Creating products is disabled.');
            }

            const now = new Date().toISOString();
            const payload = {
                name: newProduct.name,
                price: newProduct.price,
                image_url: newProduct.image_url,
                barcode: newProduct.barcode || null,
                stock_quantity: newProduct.stock || 0,
                min_stock_level: newProduct.minStock || 5,
                cost_price: newProduct.cost || 0,
                category: newProduct.category || 'Uncategorized',
                parent_product_id: newProduct.parent_product_id || null,
                conversion_rate: newProduct.conversion_rate || 1,
                is_hidden: newProduct.is_hidden || false,
                created_at: now,
                updated_at: now,
            };
            const { data, error } = await supabase
                .from('products')
                .insert([payload])
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'CREATE',
                entity_type: 'PRODUCT',
                description: `Created new product: ${payload.name}`
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: productsKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useUpdateProduct() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (product) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Updating products is disabled.');
            }

            const { id, ...payload } = product;
            const now = new Date().toISOString();
            const dbPayload = {
                name: payload.name,
                price: payload.price,
                image_url: payload.image_url,
                barcode: payload.barcode || null,
                stock_quantity: payload.stock,
                min_stock_level: payload.minStock,
                cost_price: payload.cost,
                category: payload.category,
                parent_product_id: payload.parent_product_id,
                conversion_rate: payload.conversion_rate,
                updated_at: now,
            };

            if (payload.is_hidden !== undefined) {
                dbPayload.is_hidden = payload.is_hidden;
            }

            Object.keys(dbPayload).forEach((key) => {
                if (dbPayload[key] === undefined) delete dbPayload[key];
            });

            const { data, error } = await supabase
                .from('products')
                .update(dbPayload)
                .eq('id', id)
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: currentUser,
                action: 'UPDATE',
                entity_type: 'PRODUCT',
                description: `Updated product details for: ${dbPayload.name || `ID #${id}`}`
            });

            return data;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: productsKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}

export function useDeleteProduct() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async (productId) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Deleting products is disabled.');
            }

            const { data: productToDelete } = await supabase
                .from('products')
                .select('name')
                .eq('id', productId)
                .maybeSingle();

            const { error } = await supabase.from('products').delete().eq('id', productId);
            if (error) throw error;

            if (productToDelete) {
                await logActivity({
                    user: currentUser,
                    action: 'DELETE',
                    entity_type: 'PRODUCT',
                    description: `Deleted product: ${productToDelete.name}`
                });
            }

            return productId;
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: productsKey });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}