// src/components/products/productCatalogHelpers.js
import React from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import Product3DVisual from '../pos/Product3DVisual';

export function isDirectImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
        url.startsWith('http://') ||
        url.startsWith('https://') ||
        url.startsWith('data:image/') ||
        url.startsWith('/')
    );
}

export function UniformProductThumbnail({ product }) {
    if (isDirectImageUrl(product?.image_url)) {
        return (
            <img
                src={product.image_url}
                alt={product.name || 'Product'}
                className="w-9 h-9 aspect-square object-contain"
            />
        );
    }
    return <Product3DVisual product={product} className="w-9 h-9 aspect-square" />;
}

export async function uploadUniformProductFile(file, storeId) {
    if (!file || useStore.getState()?.user?.isDemo) return null;
    const cleanStorePrefix = Number(storeId) > 0 ? `store-${Number(storeId)}` : 'general';
    const fileName = `products/${cleanStorePrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;

    for (const bucket of ['products', 'gallery']) {
        try {
            const { error } = await supabase.storage
                .from(bucket)
                .upload(fileName, file, {
                    contentType: 'image/png',
                    upsert: true,
                });

            if (!error) {
                const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
                if (data?.publicUrl) return data.publicUrl;
            }
        } catch {
            // Try next bucket or fall back to normalized data URL
        }
    }
    return null;
}

export function formatManilaProductDate(dateStr) {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-US', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    } catch {
        return dateStr;
    }
}

export function preventEnterReload(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
    }
}