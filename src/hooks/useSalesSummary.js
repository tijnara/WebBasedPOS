// src/hooks/useSalesSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const MOCK_SALES = [
    {
        id: 'mock-s-1',
        saleTimestamp: new Date('2025-11-03T09:00:00'),
        totalAmount: 60.00,
        costAmount: 40.00,
        items: [{ product_id: 'p1', productName: 'Refill(20)', quantity: 2, price_at_sale: 30, cost_at_sale: 20 }]
    },
    {
        id: 'mock-s-2',
        saleTimestamp: new Date('2025-11-02T15:30:00'),
        totalAmount: 99.00,
        costAmount: 70.00,
        items: [{ product_id: 'p2', productName: 'Refill(25)', quantity: 3, price_at_sale: 33, cost_at_sale: 23 }]
    }
];

const LEGACY_REFILL_IDS = ['3', '2', '30'];

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isRefillProduct(productId, productName = '', category = '') {
    if (LEGACY_REFILL_IDS.includes(String(productId))) return true;
    const lowerName = String(productName || '').toLowerCase();
    const lowerCat = String(category || '').toLowerCase();
    return lowerName.includes('refill') || lowerCat.includes('refill');
}

export function useSalesSummary({ startDate, endDate, productName, productId, storeId = undefined } = {}) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['sales-summary', targetStoreId ?? 'unresolved', isDemo, startDate, endDate, productName, productId],
        enabled: Boolean(isDemo) || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                let filtered = MOCK_SALES;
                if (startDate) filtered = filtered.filter(s => s.saleTimestamp >= startDate);
                if (endDate) filtered = filtered.filter(s => s.saleTimestamp <= endDate);

                let totalRevenue = 0;
                let totalProfit = 0;
                let totalGallons = 0;
                let productQuantities = {};
                let firstTransactionDate = null;
                let firstTransactionAmount = 0;
                let monthlyRevenue = {};
                let weeklyRevenue = {};
                let weeklyGallons = {};
                let monthlyGallons = {};

                filtered.forEach(sale => {
                    const sDate = new Date(sale.saleTimestamp);
                    if (!firstTransactionDate || sDate < firstTransactionDate) {
                        firstTransactionDate = sDate;
                        firstTransactionAmount = sale.totalAmount || 0;
                    }

                    if (sale.items) {
                        const monthKey = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
                        if (!monthlyRevenue[monthKey]) monthlyRevenue[monthKey] = 0;
                        if (!monthlyGallons[monthKey]) monthlyGallons[monthKey] = 0;

                        const d = new Date(sale.saleTimestamp);
                        const day = d.getDay();
                        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                        const monday = new Date(d);
                        monday.setDate(diff);
                        const weekKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
                        if (!weeklyRevenue[weekKey]) weeklyRevenue[weekKey] = 0;
                        if (!weeklyGallons[weekKey]) weeklyGallons[weekKey] = 0;

                        let saleRevenueForPeriod = 0;
                        let saleGallonsForPeriod = 0;

                        sale.items.forEach(item => {
                            const name = (item.productName || '').trim();
                            if (productId && String(item.product_id) !== String(productId)) return;
                            else if (!productId && productName && !name.toLowerCase().includes(productName.toLowerCase())) return;

                            const qty = item.quantity || 0;
                            const revenue = (item.price_at_sale || 0) * qty;
                            const cost = (item.cost_at_sale || 0) * qty;

                            totalRevenue += revenue;
                            saleRevenueForPeriod += revenue;
                            totalProfit += (revenue - cost);

                            if (isRefillProduct(item.product_id, name)) {
                                totalGallons += qty;
                                saleGallonsForPeriod += qty;
                            }

                            const pid = item.product_id || name;
                            if (pid) {
                                if (!productQuantities[pid]) {
                                    productQuantities[pid] = { name, quantity: 0 };
                                }
                                productQuantities[pid].quantity += qty;
                            }
                        });

                        monthlyRevenue[monthKey] += saleRevenueForPeriod;
                        weeklyRevenue[weekKey] += saleRevenueForPeriod;
                        weeklyGallons[weekKey] += saleGallonsForPeriod;
                        monthlyGallons[monthKey] += saleGallonsForPeriod;
                    }
                });

                return { totalRevenue, totalProfit, totalGallons, productQuantities, firstTransactionDate, firstTransactionAmount, monthlyRevenue, weeklyRevenue, weeklyGallons, monthlyGallons };
            }

            if (!targetStoreId) {
                return {
                    totalRevenue: 0,
                    totalProfit: 0,
                    totalGallons: 0,
                    productQuantities: {},
                    firstTransactionDate: null,
                    firstTransactionAmount: 0,
                    monthlyRevenue: {},
                    weeklyRevenue: {},
                    weeklyGallons: {},
                    monthlyGallons: {}
                };
            }

            let allSales = [];
            let from = 0;
            const step = 1000;
            let hasMore = true;

            while (hasMore) {
                let query = supabase
                    .from('sales')
                    .select(`
                        id,
                        totalamount,
                        saletimestamp,
                        status,
                        users ( name, color ),
                        sale_items (
                            product_id,
                            quantity,
                            price_at_sale,
                            cost_at_sale,
                            products (
                                id,
                                name,
                                category
                            )
                        )
                    `)
                    .eq('store_id', targetStoreId)
                    .order('saletimestamp', { ascending: true })
                    .range(from, from + step - 1);

                if (startDate) query = query.gte('saletimestamp', startDate.toISOString());
                if (endDate) query = query.lte('saletimestamp', endDate.toISOString());

                const { data, error } = await query;
                if (error) throw error;

                if (data && data.length > 0) {
                    allSales.push(...data);
                }

                if (!data || data.length < step) {
                    hasMore = false;
                } else {
                    from += step;
                }
            }

            let totalRevenue = 0;
            let totalProfit = 0;
            let totalGallons = 0;
            let productQuantities = {};
            let firstTransactionDate = null;
            let firstTransactionAmount = 0;
            let monthlyRevenue = {};
            let weeklyRevenue = {};
            let weeklyGallons = {};
            let monthlyGallons = {};

            allSales.forEach(sale => {
                const isPaid = sale.status === 'Completed';
                const sDate = new Date(sale.saletimestamp);

                if (!firstTransactionDate || sDate < firstTransactionDate) {
                    firstTransactionDate = sDate;
                    firstTransactionAmount = sale.totalamount || 0;
                }

                const monthKey = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
                if (!monthlyRevenue[monthKey]) monthlyRevenue[monthKey] = 0;
                if (!monthlyGallons[monthKey]) monthlyGallons[monthKey] = 0;

                const d = new Date(sale.saletimestamp);
                const day = d.getDay();
                const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                const monday = new Date(d);
                monday.setDate(diff);
                const weekKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
                if (!weeklyRevenue[weekKey]) weeklyRevenue[weekKey] = 0;
                if (!weeklyGallons[weekKey]) weeklyGallons[weekKey] = 0;

                let saleRevenueForPeriod = 0;
                let saleGallonsForPeriod = 0;

                if (sale.sale_items && Array.isArray(sale.sale_items)) {
                    sale.sale_items.forEach(item => {
                        const qty = item.quantity || 0;
                        const revenue = (item.price_at_sale || 0) * qty;
                        const cost = (item.cost_at_sale || 0) * qty;

                        const pid = item.product_id;
                        const name = item.products?.name || 'Unknown Product';
                        const category = item.products?.category || '';

                        if (isRefillProduct(pid, name, category)) {
                            if (isPaid) {
                                totalGallons += qty;
                                saleGallonsForPeriod += qty;
                            }
                        }

                        if (productId) {
                            if (String(pid) !== String(productId)) return;
                        } else if (productName) {
                            if (!name.toLowerCase().includes(productName.toLowerCase())) return;
                        }

                        if (isPaid) {
                            totalProfit += (revenue - cost);
                        }

                        if (pid) {
                            if (!productQuantities[pid]) {
                                productQuantities[pid] = { name, quantity: 0 };
                            }
                            productQuantities[pid].quantity += qty;
                        }
                    });

                    if (isPaid) {
                        totalRevenue += (sale.totalamount || 0);
                        saleRevenueForPeriod += (sale.totalamount || 0);
                    }
                } else if (isPaid) {
                    totalRevenue += (sale.totalamount || 0);
                    saleRevenueForPeriod += (sale.totalamount || 0);
                }

                if (isPaid) {
                    monthlyRevenue[monthKey] += saleRevenueForPeriod;
                    weeklyRevenue[weekKey] += saleRevenueForPeriod;
                    weeklyGallons[weekKey] += saleGallonsForPeriod;
                    monthlyGallons[monthKey] += saleGallonsForPeriod;
                }
            });

            return { totalRevenue, totalProfit, totalGallons, productQuantities, firstTransactionDate, firstTransactionAmount, monthlyRevenue, weeklyRevenue, weeklyGallons, monthlyGallons };
        },
        staleTime: 1000 * 60 * 3,
    });
}