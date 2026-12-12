// src/hooks/useProductMutations.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const productsKey = ['products'];
const DEMO_STORE_ID = 900001;

function resolveAdminSession(actionLabel) {
    const currentUser = useStore.getState()?.user;
    if (
        !currentUser ||
        currentUser.isDemo ||
        Number(currentUser.store_id) === DEMO_STORE_ID
    ) {
        throw new Error('Demo Mode is read-only. Product changes are not recorded.');
    }
    if (!isSameStoreAdmin(currentUser)) {
        throw new Error(`Only this store owner’s administrator can ${actionLabel}.`);
    }
    const parsedStoreId = Number(currentUser.store_id);
    const storeId =
        Number.isFinite(parsedStoreId) &&
        parsedStoreId > 0 &&
        parsedStoreId !== DEMO_STORE_ID
            ? parsedStoreId
            : null;
    if (!storeId) {
        throw new Error(`A valid store_id is required to ${actionLabel}.`);
    }
    return { currentUser, storeId };
}

function isOptionalColumnMismatch(error) {
    const msg = String(error?.message || '').toLowerCase();
    return (
        error?.code === 'PGRST204' ||
        error?.code === '42703' ||
        msg.includes('schema cache') ||
        msg.includes('does not exist')
    );
}

// --- Hook for CREATING Products (Store Owner Admin Only) ---
export function useCreateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (newProduct) => {
            const { currentUser, storeId } = resolveAdminSession('create products');

            const cleanName = String(newProduct?.name || '').trim();
            if (!cleanName) throw new Error('Product name is required.');

            const now = new Date().toISOString();
            const categoryName = String(newProduct?.category || 'Uncategorized').trim() || 'Uncategorized';
            const isTracked =
                typeof newProduct?.track_stock === 'boolean'
                    ? newProduct.track_stock
                    : categoryName !== 'Refills/Services';

            const corePayload = {
                store_id: storeId,
                name: cleanName,
                price: Number(newProduct.price) || 0,
                image_url: newProduct.image_url || null,
                barcode: newProduct.barcode?.trim() || null,
                stock_quantity: isTracked ? Math.max(0, Number(newProduct.stock) || 0) : 0,
                min_stock_level: isTracked
                    ? newProduct.minStock !== undefined && newProduct.minStock !== null
                        ? Math.max(0, Number(newProduct.minStock) || 0)
                        : 5
                    : 0,
                cost_price: Number(newProduct.cost) || 0,
                category: categoryName,
                parent_product_id: newProduct.parent_product_id || null,
                conversion_rate: newProduct.parent_product_id
                    ? Number(newProduct.conversion_rate) || 1
                    : 1,
                is_hidden: Boolean(newProduct.is_hidden),
                created_at: now,
                updated_at: now,
            };

            const extendedPayload = {
                ...corePayload,
                track_stock: isTracked,
                ...(newProduct.icon_3d_key !== undefined
                    ? { icon_3d_key: newProduct.icon_3d_key }
                    : {}),
            };

            let { data, error } = await supabase
                .from('products')
                .insert([extendedPayload])
                .select()
                .single();

            if (error && isOptionalColumnMismatch(error)) {
                const retry = await supabase
                    .from('products')
                    .insert([corePayload])
                    .select()
                    .single();
                data = retry.data;
                error = retry.error;
            }

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'CREATE',
                entity_type: 'PRODUCT',
                description: `Created new product: ${corePayload.name} (Store #${storeId})`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

// --- Hook for UPDATING Products (Store Owner Admin Only) ---
export function useUpdateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (product) => {
            const { currentUser, storeId } = resolveAdminSession('update products');

            const { id, store_id: _ignoredStoreId, ...payload } = product || {};
            if (!id) throw new Error('Product ID is required.');

            const now = new Date().toISOString();

            const corePayload = {
                name: payload.name !== undefined ? String(payload.name).trim() : undefined,
                price: payload.price !== undefined ? Number(payload.price) || 0 : undefined,
                image_url: payload.image_url,
                barcode:
                    payload.barcode !== undefined
                        ? payload.barcode?.trim() || null
                        : undefined,
                stock_quantity:
                    payload.stock !== undefined
                        ? Math.max(0, Number(payload.stock) || 0)
                        : undefined,
                min_stock_level:
                    payload.minStock !== undefined
                        ? Math.max(0, Number(payload.minStock) || 0)
                        : undefined,
                cost_price:
                    payload.cost !== undefined ? Number(payload.cost) || 0 : undefined,
                category: payload.category,
                parent_product_id: payload.parent_product_id,
                conversion_rate: payload.conversion_rate,
                is_hidden: payload.is_hidden,
                updated_at: now,
            };

            Object.keys(corePayload).forEach(
                (key) => corePayload[key] === undefined && delete corePayload[key]
            );

            const extendedPayload = {
                ...corePayload,
                ...(payload.track_stock !== undefined
                    ? { track_stock: Boolean(payload.track_stock) }
                    : {}),
                ...(payload.icon_3d_key !== undefined
                    ? { icon_3d_key: payload.icon_3d_key }
                    : {}),
            };

            let { data, error } = await supabase
                .from('products')
                .update(extendedPayload)
                .eq('id', id)
                .eq('store_id', storeId)
                .select()
                .single();

            if (error && isOptionalColumnMismatch(error)) {
                const retry = await supabase
                    .from('products')
                    .update(corePayload)
                    .eq('id', id)
                    .eq('store_id', storeId)
                    .select()
                    .single();
                data = retry.data;
                error = retry.error;
            }

            if (error) throw error;

            await logActivity({
                user: { ...currentUser, store_id: storeId },
                action: 'UPDATE',
                entity_type: 'PRODUCT',
                description: `Updated product details for: ${corePayload.name || `ID #${id}`} (Store #${storeId})`,
            });

            return data;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}

// --- Hook for DELETING Products (Store Owner Admin Only) ---
export function useDeleteProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (productId) => {
            const { currentUser, storeId } = resolveAdminSession('delete products');
            if (!productId) throw new Error('Product ID is required.');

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
                    description: `Deleted product: ${productToDelete.name} (Store #${storeId})`,
                });
            }

            return productId;
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: productsKey });
            queryClient.invalidateQueries({ queryKey: ['navbar-low-stock-products'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}