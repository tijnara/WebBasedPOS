// src/hooks/useSalesSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 1000;
const TARGET_REFILL_IDS = new Set(['3', '2', '30']);

const MOCK_SALES = [
    {
        id: 'mock-s-1',
        saleTimestamp: new Date('2025-11-03T09:00:00+08:00'),
        totalAmount: 60.0,
        costAmount: 40.0,
        items: [{ product_id: 'p1', productName: 'Refill(20)', quantity: 2, price_at_sale: 30, cost_at_sale: 20 }]
    },
    {
        id: 'mock-s-2',
        saleTimestamp: new Date('2025-11-02T15:30:00+08:00'),
        totalAmount: 99.0,
        costAmount: 70.0,
        items: [{ product_id: 'p2', productName: 'Refill(25)', quantity: 3, price_at_sale: 33, cost_at_sale: 23 }]
    }
];

function toManilaBoundaryIso(val, isEnd = false) {
    if (!val) return null;
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
        const suffix = isEnd ? '23:59:59.999+08:00' : '00:00:00.000+08:00';
        return new Date(`${val.trim()}T${suffix}`).toISOString();
    }
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
}

function getMondayKey(dateObj) {
    const day = dateObj.getDay();
    const diff = dateObj.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(dateObj);
    monday.setDate(diff);
    return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

export function useSalesSummary({ startDate, endDate, productName, productId } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    const startIso = toManilaBoundaryIso(startDate, false);
    const endIso = toManilaBoundaryIso(endDate, true);

    return useQuery({
        queryKey: ['sales-summary', isDemo, startIso, endIso, productName, productId],
        queryFn: async () => {
            if (isDemo) {
                const startMs = startIso ? new Date(startIso).getTime() : null;
                const endMs = endIso ? new Date(endIso).getTime() : null;

                let filtered = MOCK_SALES;
                if (startMs !== null) {
                    filtered = filtered.filter((s) => new Date(s.saleTimestamp).getTime() >= startMs);
                }
                if (endMs !== null) {
                    filtered = filtered.filter((s) => new Date(s.saleTimestamp).getTime() <= endMs);
                }

                let totalRevenue = 0;
                let totalProfit = 0;
                let totalGallons = 0;
                const productQuantities = {};
                let firstTransactionDate = null;
                let firstTransactionAmount = 0;
                const monthlyRevenue = {};
                const weeklyRevenue = {};
                const weeklyGallons = {};
                const monthlyGallons = {};

                filtered.forEach((sale) => {
                    const sDate = new Date(sale.saleTimestamp);
                    if (!firstTransactionDate || sDate < firstTransactionDate) {
                        firstTransactionDate = sDate;
                        firstTransactionAmount = sale.totalAmount || 0;
                    }

                    if (sale.items) {
                        const monthKey = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
                        monthlyRevenue[monthKey] = monthlyRevenue[monthKey] || 0;
                        monthlyGallons[monthKey] = monthlyGallons[monthKey] || 0;

                        const weekKey = getMondayKey(sDate);
                        weeklyRevenue[weekKey] = weeklyRevenue[weekKey] || 0;
                        weeklyGallons[weekKey] = weeklyGallons[weekKey] || 0;

                        let saleRevenueForPeriod = 0;
                        let saleGallonsForPeriod = 0;

                        sale.items.forEach((item) => {
                            const name = (item.productName || '').trim();
                            if (productId && String(item.product_id) !== String(productId)) return;
                            if (!productId && productName && !name.toLowerCase().includes(productName.toLowerCase())) return;

                            const qty = Number(item.quantity) || 0;
                            const revenue = (Number(item.price_at_sale) || 0) * qty;
                            const cost = (Number(item.cost_at_sale) || 0) * qty;

                            totalRevenue += revenue;
                            saleRevenueForPeriod += revenue;
                            totalProfit += revenue - cost;

                            if (TARGET_REFILL_IDS.has(String(item.product_id))) {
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

                return {
                    totalRevenue,
                    totalProfit,
                    totalGallons,
                    productQuantities,
                    firstTransactionDate,
                    firstTransactionAmount,
                    monthlyRevenue,
                    weeklyRevenue,
                    weeklyGallons,
                    monthlyGallons
                };
            }

            const allSales = [];
            let from = 0;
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
                                name
                            )
                        )
                    `)
                    .order('saletimestamp', { ascending: true })
                    .range(from, from + PAGE_SIZE - 1);

                if (startIso) query = query.gte('saletimestamp', startIso);
                if (endIso) query = query.lte('saletimestamp', endIso);

                const { data, error } = await query;
                if (error) throw error;

                if (data && data.length > 0) {
                    allSales.push(...data);
                    if (data.length < PAGE_SIZE) {
                        hasMore = false;
                    } else {
                        from += PAGE_SIZE;
                    }
                } else {
                    hasMore = false;
                }
            }

            let totalRevenue = 0;
            let totalProfit = 0;
            let totalGallons = 0;
            const productQuantities = {};
            let firstTransactionDate = null;
            let firstTransactionAmount = 0;
            const monthlyRevenue = {};
            const weeklyRevenue = {};
            const weeklyGallons = {};
            const monthlyGallons = {};

            allSales.forEach((sale) => {
                const isPaid = sale.status === 'Completed';
                const sDate = new Date(sale.saletimestamp);

                if (!firstTransactionDate || sDate < firstTransactionDate) {
                    firstTransactionDate = sDate;
                    firstTransactionAmount = Number(sale.totalamount) || 0;
                }

                const monthKey = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
                monthlyRevenue[monthKey] = monthlyRevenue[monthKey] || 0;
                monthlyGallons[monthKey] = monthlyGallons[monthKey] || 0;

                const weekKey = getMondayKey(sDate);
                weeklyRevenue[weekKey] = weeklyRevenue[weekKey] || 0;
                weeklyGallons[weekKey] = weeklyGallons[weekKey] || 0;

                let saleRevenueForPeriod = 0;
                let saleGallonsForPeriod = 0;

                if (Array.isArray(sale.sale_items)) {
                    sale.sale_items.forEach((item) => {
                        const qty = Number(item.quantity) || 0;
                        const revenue = (Number(item.price_at_sale) || 0) * qty;
                        const cost = (Number(item.cost_at_sale) || 0) * qty;
                        const pid = item.product_id;
                        const name = item.products?.name || 'Unknown Product';

                        if (TARGET_REFILL_IDS.has(String(pid)) && isPaid) {
                            totalGallons += qty;
                            saleGallonsForPeriod += qty;
                        }

                        if (productId) {
                            if (String(pid) !== String(productId)) return;
                        } else if (productName) {
                            if (!name.toLowerCase().includes(productName.toLowerCase())) return;
                        }

                        if (isPaid) {
                            totalProfit += revenue - cost;
                        }

                        if (pid) {
                            if (!productQuantities[pid]) {
                                productQuantities[pid] = { name, quantity: 0 };
                            }
                            productQuantities[pid].quantity += qty;
                        }
                    });

                    if (isPaid) {
                        const saleAmt = Number(sale.totalamount) || 0;
                        totalRevenue += saleAmt;
                        saleRevenueForPeriod += saleAmt;
                    }
                } else if (isPaid) {
                    const saleAmt = Number(sale.totalamount) || 0;
                    totalRevenue += saleAmt;
                    saleRevenueForPeriod += saleAmt;
                }

                if (isPaid) {
                    monthlyRevenue[monthKey] += saleRevenueForPeriod;
                    weeklyRevenue[weekKey] += saleRevenueForPeriod;
                    weeklyGallons[weekKey] += saleGallonsForPeriod;
                    monthlyGallons[monthKey] += saleGallonsForPeriod;
                }
            });

            return {
                totalRevenue,
                totalProfit,
                totalGallons,
                productQuantities,
                firstTransactionDate,
                firstTransactionAmount,
                monthlyRevenue,
                weeklyRevenue,
                weeklyGallons,
                monthlyGallons
            };
        },
        staleTime: 1000 * 60 * 3
    });
}