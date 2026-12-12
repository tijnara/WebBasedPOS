// src/hooks/useMissedCustomersThisWeek.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isValid } from 'date-fns';

const DEMO_STORE_ID = 900001;
const EXCLUDED_SALE_STATUSES = new Set(['voided', 'cancelled', 'refunded']);

export const toManilaIso = (val, isEnd = false) => {
    if (!val) return null;
    let ymd = '';

    if (typeof val === 'string') {
        const trimmed = val.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            ymd = trimmed;
        } else {
            const d = new Date(trimmed);
            if (!isValid(d)) return null;
            ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(d);
        }
    } else if (val instanceof Date) {
        if (!isValid(val)) return null;
        ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(val);
    } else {
        return null;
    }

    const time = isEnd ? '23:59:59.999+08:00' : '00:00:00.000+08:00';
    return new Date(`${ymd}T${time}`).toISOString();
};

function shiftYmdByDays(ymd, deltaDays) {
    const [y, m, d] = String(ymd).split('-').map(Number);
    const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return shifted.toISOString().slice(0, 10);
}

const normalizeName = (name) => {
    if (!name) return '';
    return name.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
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

function getSyntheticMissedCustomers(priorEndYmd) {
    const refIso1 = new Date(`${priorEndYmd}T10:30:00+08:00`).toISOString();
    const refIso2 = new Date(`${shiftYmdByDays(priorEndYmd, -2)}T14:15:00+08:00`).toISOString();

    return [
        {
            customer_id: 9371,
            customer_name: 'Eastwood Food Hub (Demo)',
            phone: '0900-000-0501',
            last_week_total: 280,
            last_order_date: refIso1,
        },
        {
            customer_id: 9372,
            customer_name: 'Central Academy Canteen (Demo)',
            phone: '0900-000-0502',
            last_week_total: 250,
            last_order_date: refIso1,
        },
        {
            customer_id: 9373,
            customer_name: 'Parkview Dormitory (Demo)',
            phone: '0900-000-0503',
            last_week_total: 200,
            last_order_date: refIso2,
        },
    ];
}

export function useMissedCustomersThisWeek({
                                               page = 1,
                                               itemsPerPage = 10,
                                               enabled = true,
                                               startDate,
                                               endDate,
                                               currentSales = [],
                                               storeId = undefined,
                                           } = {}) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    const startIso = toManilaIso(startDate, false);
    const endIso = toManilaIso(endDate, true);

    return useQuery({
        queryKey: [
            'missed-customers-v3',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            page,
            itemsPerPage,
            startIso,
            endIso,
            isDemo,
            (currentSales || []).length,
        ],
        enabled:
            Boolean(enabled) &&
            Boolean(startIso) &&
            Boolean(endIso) &&
            (isDemo || targetStoreId !== null),
        queryFn: async () => {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;

            // Pure Manila YMD arithmetic avoids browser-local timezone date shifts
            const startYmd = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Manila',
            }).format(new Date(startIso));

            const priorStartYmd = shiftYmdByDays(startYmd, -7);
            const priorEndYmd = shiftYmdByDays(startYmd, -1);

            const priorStartIso = toManilaIso(priorStartYmd, false);
            const priorEndIso = toManilaIso(priorEndYmd, true);

            if (isDemo) {
                const mockData = getSyntheticMissedCustomers(priorEndYmd);
                const totalPages = Math.max(1, Math.ceil(mockData.length / itemsPerPage));
                return {
                    customers: mockData.slice(startIndex, endIndex),
                    hasMore: endIndex < mockData.length,
                    totalCount: mockData.length,
                    totalPages,
                };
            }

            if (!targetStoreId) {
                return { customers: [], hasMore: false, totalCount: 0, totalPages: 1 };
            }

            const [currentSalesRes, priorSalesRes, customersRes] = await Promise.all([
                supabase
                    .from('sales')
                    .select('id, customerid, customername, totalamount, saletimestamp, status, paymentmethod')
                    .eq('store_id', targetStoreId)
                    .gte('saletimestamp', startIso)
                    .lte('saletimestamp', endIso),
                supabase
                    .from('sales')
                    .select('id, customerid, customername, totalamount, saletimestamp, status, paymentmethod')
                    .eq('store_id', targetStoreId)
                    .gte('saletimestamp', priorStartIso)
                    .lte('saletimestamp', priorEndIso),
                supabase
                    .from('customers')
                    .select('id, name, phone')
                    .eq('store_id', targetStoreId),
            ]);

            if (currentSalesRes.error) throw currentSalesRes.error;
            if (priorSalesRes.error) throw priorSalesRes.error;
            if (customersRes.error) throw customersRes.error;

            const allCustomers = customersRes.data || [];
            const customerById = new Map();
            const customerByName = new Map();

            allCustomers.forEach((c) => {
                if (c.id !== null && c.id !== undefined) {
                    customerById.set(String(c.id).toLowerCase().trim(), c);
                }
                if (c.name) {
                    customerByName.set(normalizeName(c.name), c);
                }
            });

            const activeCustomerNames = new Set();
            const activeCustomerIds = new Set();

            const registerActive = (id, rawName) => {
                if (id !== null && id !== undefined && id !== '') {
                    activeCustomerIds.add(String(id).toLowerCase().trim());
                }
                const clean = (rawName || '').trim();
                const norm = normalizeName(clean);
                if (norm && norm !== 'walkin' && norm !== 'walkincustomer' && norm !== 'debtdeduction') {
                    activeCustomerNames.add(norm);
                    const matched = customerByName.get(norm);
                    if (matched) {
                        activeCustomerIds.add(String(matched.id).toLowerCase().trim());
                    }
                }
            };

            (currentSales || []).forEach((s) => {
                const status = String(s.status || '').trim().toLowerCase();
                if (EXCLUDED_SALE_STATUSES.has(status)) return;
                registerActive(s.customerId ?? s.customerid, s.customerName ?? s.customername);
            });

            (currentSalesRes.data || []).forEach((s) => {
                const status = String(s.status || '').trim().toLowerCase();
                if (EXCLUDED_SALE_STATUSES.has(status)) return;
                if (String(s.paymentmethod || '').toLowerCase() === 'debt deduction') return;
                registerActive(s.customerid, s.customername);
            });

            const missedMap = new Map();

            (priorSalesRes.data || []).forEach((s) => {
                const status = String(s.status || '').trim().toLowerCase();
                if (EXCLUDED_SALE_STATUSES.has(status)) return;
                if (String(s.paymentmethod || '').toLowerCase() === 'debt deduction') return;

                const totalAmount = Number(s.totalamount) || 0;
                if (totalAmount <= 0) return;

                const rawId =
                    s.customerid !== null && s.customerid !== undefined
                        ? String(s.customerid).toLowerCase().trim()
                        : null;
                const rawName = (s.customername || '').trim();
                const normName = normalizeName(rawName);

                if (
                    !normName ||
                    normName === 'walkin' ||
                    normName === 'walkincustomer' ||
                    normName === 'debtdeduction'
                ) {
                    return;
                }

                const matchedCustomer =
                    (rawId && customerById.get(rawId)) || customerByName.get(normName);

                const hasOrderedCurrent =
                    (rawId && activeCustomerIds.has(rawId)) ||
                    (normName && activeCustomerNames.has(normName)) ||
                    (matchedCustomer &&
                        (activeCustomerIds.has(
                                String(matchedCustomer.id).toLowerCase().trim()
                            ) ||
                            activeCustomerNames.has(normalizeName(matchedCustomer.name))));

                if (hasOrderedCurrent) {
                    return;
                }

                const canonicalKey = matchedCustomer
                    ? `id_${matchedCustomer.id}`
                    : `name_${normName}`;
                const displayName = matchedCustomer?.name || rawName;
                const phone = matchedCustomer?.phone || 'N/A';
                const saleTime = s.saletimestamp;

                if (!missedMap.has(canonicalKey)) {
                    missedMap.set(canonicalKey, {
                        customer_id: matchedCustomer?.id || canonicalKey,
                        customer_name: displayName,
                        phone,
                        last_week_total: 0,
                        last_order_date: saleTime,
                    });
                }

                const entry = missedMap.get(canonicalKey);
                entry.last_week_total += totalAmount;

                if (new Date(saleTime) > new Date(entry.last_order_date)) {
                    entry.last_order_date = saleTime;
                }
            });

            const droppedOffList = Array.from(missedMap.values()).sort(
                (a, b) => b.last_week_total - a.last_week_total
            );

            const totalCount = droppedOffList.length;
            const slice = droppedOffList.slice(startIndex, endIndex);
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            const hasMore = page < totalPages;

            return {
                customers: slice,
                hasMore,
                totalCount,
                totalPages,
            };
        },
        placeholderData: (prev) => prev,
        staleTime: 1000 * 60 * 2,
    });
}