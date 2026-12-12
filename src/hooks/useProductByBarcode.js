// src/hooks/useProductByBarcode.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import currency from 'currency.js';

const DEMO_STORE_ID = 900001;

const DEMO_BARCODE_CATALOG = [
  {
    id: 9201,
    name: 'Refill-Walk-in(20)',
    price: 20,
    cost_price: 4,
    category: 'Refills/Services',
    barcode: 'DEMO-1001',
    altBarcode: '1001',
    stock_quantity: 0,
    min_stock_level: 0,
    track_stock: false,
  },
  {
    id: 9202,
    name: 'Refill(25)',
    price: 25,
    cost_price: 5,
    category: 'Refills/Services',
    barcode: 'DEMO-1002',
    altBarcode: '1002',
    stock_quantity: 0,
    min_stock_level: 0,
    track_stock: false,
  },
  {
    id: 9203,
    name: 'Refill(30)',
    price: 30,
    cost_price: 6,
    category: 'Refills/Services',
    barcode: 'DEMO-1003',
    altBarcode: '1003',
    stock_quantity: 0,
    min_stock_level: 0,
    track_stock: false,
  },
  {
    id: 9204,
    name: 'Ice Tubes',
    price: 20,
    cost_price: 8,
    category: 'Ice Cubes/Tubes',
    barcode: 'DEMO-1004',
    altBarcode: '1004',
    stock_quantity: 120,
    min_stock_level: 20,
    track_stock: true,
  },
  {
    id: 9205,
    name: 'Pet Bottles',
    price: 10,
    cost_price: 4,
    category: 'Bottled Water',
    barcode: 'DEMO-1005',
    altBarcode: '1005',
    stock_quantity: 240,
    min_stock_level: 30,
    track_stock: true,
  },
  {
    id: 9206,
    name: 'Container (Slim)',
    price: 200,
    cost_price: 135,
    category: 'Containers',
    barcode: 'DEMO-1006',
    altBarcode: '1006',
    stock_quantity: 18,
    min_stock_level: 5,
    track_stock: true,
  },
  {
    id: 9207,
    name: 'Container (Round)',
    price: 200,
    cost_price: 135,
    category: 'Containers',
    barcode: 'DEMO-1007',
    altBarcode: '1007',
    stock_quantity: 4,
    min_stock_level: 5,
    track_stock: true,
  },
];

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

function formatBarcodeProduct(p) {
  const categoryName = (p.category || 'General').trim() || 'General';
  const inferredTrackStock =
      typeof p.track_stock === 'boolean'
          ? p.track_stock
          : categoryName !== 'Refills/Services';

  return {
    id: p.id,
    name: p.name || 'Unnamed Product',
    price: currency(p.price ?? 0).value || 0,
    image_url: p.image_url || null,
    icon_3d_key: p.icon_3d_key || null,
    barcode: p.barcode || '',
    stock: Number(p.stock_quantity ?? p.stock ?? 0) || 0,
    minStock: Number(p.min_stock_level ?? p.minStock ?? 0) || 0,
    cost: currency(p.cost_price ?? p.cost ?? 0).value || 0,
    category: categoryName,
    track_stock: inferredTrackStock,
    is_hidden: Boolean(p.is_hidden),
    created_at: p.created_at || null,
    updated_at: p.updated_at || null,
  };
}

export function useProductByBarcode(barcode, storeId = undefined) {
  const user = useStore((s) => s.user);
  const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
  const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);
  const cleanBarcode = typeof barcode === 'string' ? barcode.trim() : '';
  const isValidBarcode = cleanBarcode.length >= 3 && /^[A-Za-z0-9._-]+$/.test(cleanBarcode);

  return useQuery({
    queryKey: [
      'product-by-barcode',
      isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
      isDemo,
      cleanBarcode,
    ],
    queryFn: async () => {
      if (!isValidBarcode) return null;

      if (isDemo) {
        const upper = cleanBarcode.toUpperCase();
        const matched = DEMO_BARCODE_CATALOG.find(
            (item) =>
                item.barcode.toUpperCase() === upper ||
                item.altBarcode === upper
        );
        return matched ? formatBarcodeProduct(matched) : null;
      }

      if (!targetStoreId) return null;

      const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('store_id', targetStoreId)
          .eq('barcode', cleanBarcode)
          .eq('is_hidden', false)
          .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }

      return data ? formatBarcodeProduct(data) : null;
    },
    enabled: isValidBarcode && (isDemo || targetStoreId !== null),
    retry: false,
    staleTime: 1000 * 5,
  });
}