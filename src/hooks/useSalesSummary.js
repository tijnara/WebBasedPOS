// src/hooks/useSalesSummary.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;
const LEGACY_REFILL_IDS = ['3', '2', '30', '9201', '9202', '9203'];

const EMPTY_SUMMARY = {
    totalRevenue: 0,
    totalProfit: 0,
    totalGallons: 0,
    productQuantities: {},
    firstTransactionDate: null,
    firstTransactionAmount: 0,
    monthlyRevenue: {},
    weeklyRevenue: {},
    weeklyGallons: {},
    monthlyGallons: {},
};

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

function toBoundaryDate(val, isEnd = false) {
    if (!val) return null;
    if (val instanceof Date) {
        return Number.isNaN(val.getTime()) ? null : val;
    }
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return new Date(
            `${trimmed}T${isEnd ? '23:59:59.999' : '00:00:00.000'}+08:00`
        );
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getManilaMonthAndMondayKeys(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const ymd = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(d);

    const [year, month, day] = ymd.split('-').map(Number);
    const utcAnchor = new Date(Date.UTC(year, month - 1, day));
    const dow = utcAnchor.getUTCDay(); // 0 = Sun, 1 = Mon
    const offsetToMonday = dow === 0 ? -6 : 1 - dow;
    const mondayUtc = new Date(Date.UTC(year, month - 1, day + offsetToMonday));

    return {
        monthKey: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`,
        weekKey: mondayUtc.toISOString().slice(0, 10),
    };
}

function isRefillProduct(productId, productName = '', category = '') {
    if (LEGACY_REFILL_IDS.includes(String(productId))) return true;
    const lowerName = String(productName || '').toLowerCase();
    const lowerCat = String(category || '').toLowerCase();
    return lowerName.includes('refill') || lowerCat.includes('refill');
}

function getSyntheticDemoSummarySales() {
    const now = Date.now();
    const DAY = 86400000;

    return [
        {
            id: 9501,
            saleTimestamp: new Date(now - 2 * 3600 * 1000),
            totalAmount: 1400,
            items: [
                {
                    product_id: 9201,
                    productName: 'Refill-Walk-in(20)',
                    category: 'Refills/Services',
                    quantity: 40,
                    price_at_sale: 20,
                    cost_at_sale: 4,
                },
                {
                    product_id: 9203,
                    productName: 'Refill(30)',
                    category: 'Refills/Services',
                    quantity: 20,
                    price_at_sale: 30,
                    cost_at_sale: 6,
                },
            ],
        },
        {
            id: 9502,
            saleTimestamp: new Date(now - 2 * DAY),
            totalAmount: 2000,
            items: [
                {
                    product_id: 9202,
                    productName: 'Refill(25)',
                    category: 'Refills/Services',
                    quantity: 64,
                    price_at_sale: 25,
                    cost_at_sale: 5,
                },
                {
                    product_id: 9204,
                    productName: 'Ice Tubes',
                    category: 'Ice Cubes/Tubes',
                    quantity: 20,
                    price_at_sale: 20,
                    cost_at_sale: 8,
                },
            ],
        },
        {
            id: 9503,
            saleTimestamp: new Date(now - 8 * DAY),
            totalAmount: 1750,
            items: [
                {
                    product_id: 9202,
                    productName: 'Refill(25)',
                    category: 'Refills/Services',
                    quantity: 50,
                    price_at_sale: 25,
                    cost_at_sale: 5,
                },
                {
                    product_id: 9201,
                    productName: 'Refill-Walk-in(20)',
                    category: 'Refills/Services',
                    quantity: 25,
                    price_at_sale: 20,
                    cost_at_sale: 4,
                },
            ],
        },
        {
            id: 9504,
            saleTimestamp: new Date(now - 34 * DAY),
            totalAmount: 2800,
            items: [
                {
                    product_id: 9201,
                    productName: 'Refill-Walk-in(20)',
                    category: 'Refills/Services',
                    quantity: 80,
                    price_at_sale: 20,
                    cost_at_sale: 4,
                },
                {
                    product_id: 9203,
                    productName: 'Refill(30)',
                    category: 'Refills/Services',
                    quantity: 40,
                    price_at_sale: 30,
                    cost_at_sale: 6,
                },
            ],
        },
    ];
}

export function useSalesSummary({
                                    startDate,
                                    endDate,
                                    productName,
                                    productId,
                                    storeId = undefined,
                                } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    const startBound = toBoundaryDate(startDate, false);
    const endBound = toBoundaryDate(endDate, true);
    const hasProductFilter = Boolean(productId || (productName && productName.trim()));
    const cleanProdName = String(productName || '').trim().toLowerCase();

    return useQuery({
        queryKey: [
            'sales-summary',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            startBound?.toISOString() || null,
            endBound?.toISOString() || null,
            cleanProdName,
            productId || null,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                let filtered = getSyntheticDemoSummarySales();
                if (startBound) {
                    filtered = filtered.filter((s) => s.saleTimestamp >= startBound);
                }
                if (endBound) {
                    filtered = filtered.filter((s) => s.saleTimestamp <= endBound);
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

                    const { monthKey, weekKey } = getManilaMonthAndMondayKeys(sDate);
                    if (!monthlyRevenue[monthKey]) monthlyRevenue[monthKey] = 0;
                    if (!monthlyGallons[monthKey]) monthlyGallons[monthKey] = 0;
                    if (!weeklyRevenue[weekKey]) weeklyRevenue[weekKey] = 0;
                    if (!weeklyGallons[weekKey]) weeklyGallons[weekKey] = 0;

                    let saleRevenueForPeriod = 0;
                    let saleGallonsForPeriod = 0;

                    (sale.items || []).forEach((item) => {
                        const name = (item.productName || '').trim();
                        if (productId && String(item.product_id) !== String(productId)) {
                            return;
                        }
                        if (
                            !productId &&
                            cleanProdName &&
                            !name.toLowerCase().includes(cleanProdName)
                        ) {
                            return;
                        }

                        const qty = Number(item.quantity) || 0;
                        const revenue = (Number(item.price_at_sale) || 0) * qty;
                        const cost = (Number(item.cost_at_sale) || 0) * qty;

                        totalRevenue += revenue;
                        saleRevenueForPeriod += revenue;
                        totalProfit += revenue - cost;

                        if (isRefillProduct(item.product_id, name, item.category)) {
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
                    monthlyGallons,
                };
            }

            if (!targetStoreId) {
                return { ...EMPTY_SUMMARY, productQuantities: {} };
            }

            const allSales = [];
            let from = 0;
            const step = 1000;
            let hasMore = true;

            while (hasMore) {
                let query = supabase
                    .from('sales')
                    .select(
                        `
                        id,
                        totalamount,
                        saletimestamp,
                        status,
                        users ( name, color ),
                        sale_items (
                            product_id,
                            product_name,
                            quantity,
                            price_at_sale,
                            cost_at_sale,
                            products (
                                id,
                                name,
                                category
                            )
                        )
                    `
                    )
                    .eq('store_id', targetStoreId)
                    .order('saletimestamp', { ascending: true })
                    .range(from, from + step - 1);

                if (startBound) {
                    query = query.gte('saletimestamp', startBound.toISOString());
                }
                if (endBound) {
                    query = query.lte('saletimestamp', endBound.toISOString());
                }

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
                if (Number.isNaN(sDate.getTime())) return;

                if (!firstTransactionDate || sDate < firstTransactionDate) {
                    firstTransactionDate = sDate;
                    firstTransactionAmount = Number(sale.totalamount) || 0;
                }

                const { monthKey, weekKey } = getManilaMonthAndMondayKeys(sDate);
                if (!monthlyRevenue[monthKey]) monthlyRevenue[monthKey] = 0;
                if (!monthlyGallons[monthKey]) monthlyGallons[monthKey] = 0;
                if (!weeklyRevenue[weekKey]) weeklyRevenue[weekKey] = 0;
                if (!weeklyGallons[weekKey]) weeklyGallons[weekKey] = 0;

                let saleRevenueForPeriod = 0;
                let saleGallonsForPeriod = 0;

                if (Array.isArray(sale.sale_items) && sale.sale_items.length > 0) {
                    let matchedItemsRevenue = 0;

                    sale.sale_items.forEach((item) => {
                        const qty = Number(item.quantity) || 0;
                        const revenue = (Number(item.price_at_sale) || 0) * qty;
                        const cost = (Number(item.cost_at_sale) || 0) * qty;

                        const pid = item.product_id;
                        const name =
                            item.products?.name ||
                            item.product_name ||
                            'Unknown Product';
                        const category = item.products?.category || '';

                        if (productId) {
                            if (String(pid) !== String(productId)) return;
                        } else if (cleanProdName) {
                            if (!name.toLowerCase().includes(cleanProdName)) return;
                        }

                        if (isPaid) {
                            matchedItemsRevenue += revenue;
                            totalProfit += revenue - cost;

                            if (isRefillProduct(pid, name, category)) {
                                totalGallons += qty;
                                saleGallonsForPeriod += qty;
                            }
                        }

                        const bucketId = pid || name;
                        if (bucketId) {
                            if (!productQuantities[bucketId]) {
                                productQuantities[bucketId] = { name, quantity: 0 };
                            }
                            productQuantities[bucketId].quantity += qty;
                        }
                    });

                    if (isPaid) {
                        const effectiveSaleRev = hasProductFilter
                            ? matchedItemsRevenue
                            : Number(sale.totalamount) || 0;
                        totalRevenue += effectiveSaleRev;
                        saleRevenueForPeriod += effectiveSaleRev;
                    }
                } else if (isPaid && !hasProductFilter) {
                    const fallbackRev = Number(sale.totalamount) || 0;
                    totalRevenue += fallbackRev;
                    saleRevenueForPeriod += fallbackRev;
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
                monthlyGallons,
            };
        },
        staleTime: 1000 * 60 * 3,
    });
}