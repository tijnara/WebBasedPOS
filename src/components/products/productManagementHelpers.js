// src/components/products/productManagementHelpers.js
import React from 'react';
import { supabase } from '../../lib/supabaseClient';
import Product3DVisual, { resolveProduct3DType } from '../pos/Product3DVisual';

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

export async function uploadUniformProductFile(file) {
    if (!file) return null;
    const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;

    for (const bucket of ['products', 'gallery']) {
        try {
            const { error } = await supabase.storage
                .from(bucket)
                .upload(fileName, file, {
                    contentType: 'image/png',
                    upsert: true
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

export function exportProductsCsv(products) {
    if (!products?.length) return;
    const headers = [
        'ID',
        'Name',
        'Barcode',
        'Category',
        'Price',
        'Cost',
        'Stock',
        'Min_Stock',
        'Visual',
        'Status'
    ];
    const rows = products.map((p) => [
        p.id,
        `"${(p.name || '').replace(/"/g, '""')}"`,
        p.barcode || '',
        p.category || 'General',
        p.price || 0,
        p.cost || 0,
        p.stock || 0,
        p.minStock || 5,
        isDirectImageUrl(p.image_url) ? 'Custom/Preset 400x400' : resolveProduct3DType(p),
        p.is_hidden ? 'Hidden' : 'Visible'
    ]);

    const csvString =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvString);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
        'download',
        `seaside_catalog_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}