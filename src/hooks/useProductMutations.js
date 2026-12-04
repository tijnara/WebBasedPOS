// src/hooks/useProductMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const productsKey = ['products'];

function resolveStoreId(override, userStoreId) {
    if (override === null || override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

// --- Hook for CREATING Products (Store Owner Admin Only) ---
export function useCreateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newProduct) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can create products.');
            }

            const storeId = resolveStoreId(newProduct?.store_id, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to create a product.');
            }

            const now = new Date().toISOString();

            const payload = {
                store_id: storeId,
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
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'PRODUCT',
                description: `Created new product: ${payload.name} (Store #${storeId})`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

// --- Hook for UPDATING Products (Store Owner Admin Only) ---
export function useUpdateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (product) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can update products.');
            }

            const storeId = resolveStoreId(product?.store_id, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to update a product.');
            }

            const { id, store_id: _ignoredStoreId, ...payload } = product;
            if (!id) throw new Error('Product ID is required.');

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

            Object.keys(dbPayload).forEach(key => dbPayload[key] === undefined && delete dbPayload[key]);

            const { data, error } = await supabase
                .from('products')
                .update(dbPayload)
                .eq('id', id)
                .eq('store_id', storeId)
                .select()
                .single();
            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'PRODUCT',
                description: `Updated product details for: ${dbPayload.name || `ID #${id}`} (Store #${storeId})`
            });

            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

// --- Hook for DELETING Products (Store Owner Admin Only) ---
export function useDeleteProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (productId) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only this store owner’s administrator can delete products.');
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) {
                throw new Error('A valid store_id is required to delete a product.');
            }

            const { data: productToDelete } = await supabase
                .from('products')
                .select('name')
                .eq('id', productId)
                .eq('store_id', storeId)
                .maybeSingle();

            const { error } = await supabase
                .from('products')
                .delete()
                .eq('id', productId)
                .eq('store_id', storeId);
            if (error) throw error;

            if (productToDelete) {
                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'DELETE',
                    entity_type: 'PRODUCT',
                    description: `Deleted product: ${productToDelete.name} (Store #${storeId})`
                });
            }

            return productId;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}