// src/hooks/useProducts.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import currency from 'currency.js';

const DEMO_SANDBOX_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

function getSyntheticDemoProducts() {
    const recentIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    return [
        {
            id: 9201,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Refill-Walk-in(20)',
            price: 20.0,
            cost_price: 4.0,
            category: 'Refills/Services',
            image_url: null,
            barcode: 'DEMO-1001',
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
            is_hidden: false,
            total_sold: 520,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9202,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Refill(25)',
            price: 25.0,
            cost_price: 5.0,
            category: 'Refills/Services',
            image_url: null,
            barcode: 'DEMO-1002',
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
            is_hidden: false,
            total_sold: 380,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9203,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Refill(30)',
            price: 30.0,
            cost_price: 6.0,
            category: 'Refills/Services',
            image_url: null,
            barcode: 'DEMO-1003',
            stock_quantity: 0,
            min_stock_level: 0,
            track_stock: false,
            is_hidden: false,
            total_sold: 240,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9204,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Ice Tubes',
            price: 20.0,
            cost_price: 8.0,
            category: 'Ice Cubes/Tubes',
            image_url: null,
            barcode: 'DEMO-1004',
            stock_quantity: 120,
            min_stock_level: 20,
            track_stock: true,
            is_hidden: false,
            total_sold: 95,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9205,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Pet Bottles',
            price: 10.0,
            cost_price: 4.0,
            category: 'Bottled Water',
            image_url: null,
            barcode: 'DEMO-1005',
            stock_quantity: 240,
            min_stock_level: 30,
            track_stock: true,
            is_hidden: false,
            total_sold: 80,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9206,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Container (Slim)',
            price: 200.0,
            cost_price: 135.0,
            category: 'Containers',
            image_url: null,
            barcode: 'DEMO-1006',
            stock_quantity: 18,
            min_stock_level: 5,
            track_stock: true,
            is_hidden: false,
            total_sold: 34,
            created_at: recentIso,
            updated_at: recentIso,
        },
        {
            id: 9207,
            store_id: DEMO_SANDBOX_STORE_ID,
            name: 'Container (Round)',
            price: 200.0,
            cost_price: 135.0,
            category: 'Containers',
            image_url: null,
            barcode: 'DEMO-1007',
            stock_quantity: 4,
            min_stock_level: 5,
            track_stock: true,
            is_hidden: false,
            total_sold: 22,
            created_at: recentIso,
            updated_at: recentIso,
        },
    ];
}

function resolveStoreId(override, userStoreId, isDemo) {
    if (isDemo) return DEMO_SANDBOX_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_SANDBOX_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_SANDBOX_STORE_ID
        ? parsedUser
        : null;
}

function normalizeProductRecord(p, productSalesMap = {}) {
    const categoryName = (p.category || 'General').trim() || 'General';
    const isRefillService =
        categoryName === 'Refills/Services' ||
        categoryName.toLowerCase().includes('refill') ||
        (p.name || '').toLowerCase().startsWith('refill');

    const inferredTrackStock =
        typeof p.track_stock === 'boolean'
            ? p.track_stock
            : categoryName !== 'Refills/Services';

    const resolvedStock = Number(p.stock_quantity ?? p.stock ?? 0) || 0;
    const resolvedMinStock =
        p.min_stock_level !== undefined && p.min_stock_level !== null
            ? Number(p.min_stock_level) || 0
            : p.minStock !== undefined && p.minStock !== null
                ? Number(p.minStock) || 0
                : inferredTrackStock
                    ? 5
                    : 0;

    const resolvedPrice = currency(p.price ?? 0).value || 0;
    const resolvedCost = currency(p.cost_price ?? p.cost ?? 0).value || 0;

    const dbSold = Number(
        p.total_sold ?? p.total_sales ?? p.sales_count ?? p.sold_quantity ?? 0
    );
    const aggregatedSold = Number(productSalesMap[p.id] || 0);
    const fallbackRefillWeight = isRefillService ? 10000 : 0;
    const effectiveSold =
        dbSold > 0 ? dbSold : aggregatedSold > 0 ? aggregatedSold : fallbackRefillWeight;

    return {
        ...p,
        id: p.id,
        name: p.name || 'Unnamed Product',
        price: resolvedPrice,
        cost: resolvedCost,
        cost_price: resolvedCost,
        image_url: p.image_url || null,
        barcode: p.barcode || '',
        stock: resolvedStock,
        stock_quantity: resolvedStock,
        minStock: resolvedMinStock,
        min_stock_level: resolvedMinStock,
        track_stock: inferredTrackStock,
        category: categoryName,
        is_hidden: Boolean(p.is_hidden),
        total_sold: effectiveSold,
        parent_product_id: p.parent_product_id || null,
        conversion_rate: p.conversion_rate || 1,
        created_at: p.created_at || p.create_at || null,
        updated_at: p.updated_at || p.created_at || p.create_at || null,
    };
}

function buildCatalogSummary(allNormalizedProducts) {
    let visibleCount = 0;
    let hiddenCount = 0;
    let lowStockCount = 0;

    for (const p of allNormalizedProducts) {
        if (p.is_hidden) {
            hiddenCount += 1;
        } else {
            visibleCount += 1;
        }
        const isService = p.category === 'Refills/Services' || p.track_stock === false;
        if (!isService && Number(p.stock || 0) <= Number(p.minStock ?? 5)) {
            lowStockCount += 1;
        }
    }

    return {
        totalCount: allNormalizedProducts.length,
        visibleCount,
        hiddenCount,
        lowStockCount,
    };
}

export function useProducts({
                                searchTerm = '',
                                category = '',
                                page = 1,
                                itemsPerPage = 10,
                                fetchAll = false,
                                excludeHidden = false,
                                sortBy = 'highest_sold',
                                storeId = undefined,
                            } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_SANDBOX_STORE_ID ||
        Number(storeId) === DEMO_SANDBOX_STORE_ID
    );
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'products',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            searchTerm,
            category,
            page,
            itemsPerPage,
            fetchAll,
            excludeHidden,
            sortBy,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const term = searchTerm.trim().toLowerCase();
            const cat = (category || '').trim();

            const sortList = (list) => {
                const copy = [...list];
                switch (sortBy) {
                    case 'highest_sold':
                        return copy.sort((a, b) => {
                            const soldA = Number(a.total_sold || 0);
                            const soldB = Number(b.total_sold || 0);
                            if (soldB !== soldA) return soldB - soldA;

                            const aRefill =
                                (a.category || '').toLowerCase().includes('refill') ||
                                (a.name || '').toLowerCase().startsWith('refill');
                            const bRefill =
                                (b.category || '').toLowerCase().includes('refill') ||
                                (b.name || '').toLowerCase().startsWith('refill');
                            if (aRefill && !bRefill) return -1;
                            if (!aRefill && bRefill) return 1;
                            return (a.name || '').localeCompare(b.name || '');
                        });
                    case 'stock_desc':
                        return copy.sort(
                            (a, b) =>
                                Number(b.stock ?? b.stock_quantity ?? 0) -
                                Number(a.stock ?? a.stock_quantity ?? 0)
                        );
                    case 'stock_asc':
                        return copy.sort(
                            (a, b) =>
                                Number(a.stock ?? a.stock_quantity ?? 0) -
                                Number(b.stock ?? b.stock_quantity ?? 0)
                        );
                    case 'price_asc':
                        return copy.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
                    case 'price_desc':
                        return copy.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
                    default:
                        return copy;
                }
            };

            if (isDemo || targetStoreId === DEMO_SANDBOX_STORE_ID) {
                const allDemoNormalized = getSyntheticDemoProducts().map((p) =>
                    normalizeProductRecord(p)
                );
                const summary = buildCatalogSummary(allDemoNormalized);
                const catalogCategories = Array.from(
                    new Set(allDemoNormalized.map((p) => p.category))
                ).filter(Boolean);

                let filtered = allDemoNormalized;
                if (excludeHidden) {
                    filtered = filtered.filter((p) => !p.is_hidden);
                }
                if (term) {
                    filtered = filtered.filter(
                        (p) =>
                            p.name.toLowerCase().includes(term) ||
                            p.category.toLowerCase().includes(term) ||
                            String(p.barcode || '').toLowerCase().includes(term)
                    );
                }
                if (cat && cat.toLowerCase() !== 'all') {
                    filtered = filtered.filter(
                        (p) => p.category.toLowerCase() === cat.toLowerCase()
                    );
                }

                filtered = sortList(filtered);

                const totalCount = filtered.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), totalPages);
                const startIdx = (safePage - 1) * itemsPerPage;
                const paginated = fetchAll
                    ? filtered
                    : filtered.slice(startIdx, startIdx + itemsPerPage);

                return {
                    products: paginated,
                    totalPages,
                    totalCount,
                    summary,
                    categories: catalogCategories,
                };
            }

            if (!targetStoreId) {
                return {
                    products: [],
                    totalPages: 1,
                    totalCount: 0,
                    summary: {
                        totalCount: 0,
                        visibleCount: 0,
                        hiddenCount: 0,
                        lowStockCount: 0,
                    },
                    categories: [],
                };
            }

            const productSalesMap = {};
            try {
                const { data: saleItemsData, error: saleItemsError } = await supabase
                    .from('sale_items')
                    .select('product_id, quantity, sales!inner(status)')
                    .eq('store_id', targetStoreId);

                if (!saleItemsError && Array.isArray(saleItemsData)) {
                    saleItemsData.forEach((item) => {
                        const status = String(item.sales?.status || '').trim().toLowerCase();
                        if (EXCLUDED_SALE_STATUSES.has(status)) return;
                        const pId = item.product_id;
                        if (pId) {
                            productSalesMap[pId] =
                                (productSalesMap[pId] || 0) + Number(item.quantity || 1);
                        }
                    });
                } else {
                    const { data: fallbackItems } = await supabase
                        .from('sale_items')
                        .select('product_id, quantity')
                        .eq('store_id', targetStoreId);

                    (fallbackItems || []).forEach((item) => {
                        const pId = item.product_id;
                        if (pId) {
                            productSalesMap[pId] =
                                (productSalesMap[pId] || 0) + Number(item.quantity || 1);
                        }
                    });
                }
            } catch {
                // Graceful fallback if sales aggregation is unavailable
            }

            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('store_id', targetStoreId);

            if (error) throw error;

            const allStoreProducts = (data || []).map((p) =>
                normalizeProductRecord(p, productSalesMap)
            );
            const summary = buildCatalogSummary(allStoreProducts);
            const catalogCategories = Array.from(
                new Set(allStoreProducts.map((p) => p.category))
            ).filter(Boolean);

            let filtered = allStoreProducts;
            if (excludeHidden) {
                filtered = filtered.filter((p) => !p.is_hidden);
            }
            if (term) {
                filtered = filtered.filter(
                    (p) =>
                        p.name.toLowerCase().includes(term) ||
                        p.category.toLowerCase().includes(term) ||
                        String(p.barcode || '').toLowerCase().includes(term)
                );
            }
            if (cat && cat.toLowerCase() !== 'all') {
                filtered = filtered.filter(
                    (p) => p.category.toLowerCase() === cat.toLowerCase()
                );
            }

            filtered = sortList(filtered);

            const totalCount = filtered.length;
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            const safePage = Math.min(Math.max(1, page), totalPages);
            const startIdx = (safePage - 1) * itemsPerPage;
            const paginated = fetchAll
                ? filtered
                : filtered.slice(startIdx, startIdx + itemsPerPage);

            return {
                products: paginated,
                totalPages,
                totalCount,
                summary,
                categories: catalogCategories,
            };
        },
        staleTime: 1000 * 60 * 10,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        placeholderData: (prev) => prev,
    });
}