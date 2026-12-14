// src/hooks/useProductByBarcode.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import currency from 'currency.js';

const MOCK_BARCODE_PRODUCTS = [
  { id: 30, name: 'Refill-Walk-in(20)', price: 20.0, category: 'Refills/Services', image_url: null, barcode: '1001', stock_quantity: 0, min_stock_level: 0, cost_price: 5.0 },
  { id: 3, name: 'Refill(25)', price: 25.0, category: 'Refills/Services', image_url: null, barcode: '1002', stock_quantity: 0, min_stock_level: 0, cost_price: 5.0 },
  { id: 2, name: 'Refill(30)', price: 30.0, category: 'Refills/Services', image_url: null, barcode: '1003', stock_quantity: 0, min_stock_level: 0, cost_price: 5.0 },
  { id: 'mock-p-4', name: 'Container (Slim)', price: 200.0, category: 'Containers', image_url: null, barcode: '1004', stock_quantity: 10, min_stock_level: 5, cost_price: 150.0 },
];

export function useProductByBarcode(barcode) {
  const isDemo = useStore((s) => Boolean(s.user?.isDemo));

  return useQuery({
    queryKey: ['product-by-barcode', isDemo, barcode],
    queryFn: async () => {
      if (!barcode) return null;

      if (isDemo) {
        const match = MOCK_BARCODE_PRODUCTS.find((item) => item.barcode === barcode);
        if (!match) return null;
        return {
          id: match.id,
          name: match.name,
          price: currency(match.price).value || 0,
          image_url: match.image_url || null,
          barcode: match.barcode,
          stock: match.stock_quantity || 0,
          minStock: match.min_stock_level || 0,
          cost: currency(match.cost_price).value || 0,
          category: match.category || 'General',
          created_at: null,
          updated_at: null,
        };
      }

      const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('barcode', barcode)
          .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw error;
      }

      const p = data;
      return {
        id: p.id,
        name: p.name || 'Unnamed Product',
        price: currency(p.price).value || 0,
        image_url: p.image_url || null,
        barcode: p.barcode || '',
        stock: p.stock_quantity || 0,
        minStock: p.min_stock_level || 0,
        cost: currency(p.cost_price).value || 0,
        category: p.category || 'General',
        created_at: p.created_at || null,
        updated_at: p.updated_at || null,
      };
    },
    enabled: Boolean(barcode && /^[0-9]{3,}$/.test(barcode)),
    retry: false,
    staleTime: 1000 * 5,
  });
}