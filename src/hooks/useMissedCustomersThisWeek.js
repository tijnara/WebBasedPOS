// src/hooks/useMissedCustomersThisWeek.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { subDays, isValid } from 'date-fns';

const PAGE_SIZE = 1000;
const EMPTY_SALES = [];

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

const normalizeName = (name) => {
    if (!name) return '';
    return String(name).toLowerCase().replace(/[^a-z0-9]/g, '').trim();
};

async function fetchSalesRangeBatched(sinceIso, untilIso) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('sales')
            .select('id, customerid, customername, totalamount, saletimestamp, status')
            .gte('saletimestamp', sinceIso)
            .lte('saletimestamp', untilIso)
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

async function fetchAllCustomersBatched() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('customers')
            .select('id, name, phone')
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export function useMissedCustomersThisWeek({
                                               page = 1,
                                               itemsPerPage = 10,
                                               enabled = true,
                                               startDate,
                                               endDate,
                                               currentSales = EMPTY_SALES,
                                           } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    const startIso = toManilaIso(startDate, false);
    const endIso = toManilaIso(endDate, true);

    return useQuery({
        queryKey: ['missed-customers-v3', page, itemsPerPage, startIso, endIso, isDemo],
        enabled: Boolean(enabled && startIso && endIso),
        placeholderData: (previousData) => previousData,
        staleTime: 1000 * 60 * 2,
        queryFn: async () => {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;

            const startYmd = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Manila',
            }).format(new Date(startIso));
            const [y, m, d] = startYmd.split('-').map(Number);
            const anchorDate = new Date(y, m - 1, d, 12, 0, 0);

            const priorStartDateObj = subDays(anchorDate, 7);
            const priorEndDateObj = subDays(anchorDate, 1);

            const priorStartIso = toManilaIso(priorStartDateObj, false);
            const priorEndIso = toManilaIso(priorEndDateObj, true);

            if (isDemo) {
                const mockData = [
                    {
                        customer_id: 1,
                        customer_name: 'Laois Sunrise Bakery',
                        phone: '0927 640 1188',
                        last_week_total: 650,
                        last_order_date: '2026-12-10T10:15:00+08:00',
                    },
                    {
                        customer_id: 2,
                        customer_name: 'Ramon & Tessa Clinic',
                        phone: '0917 492 6610',
                        last_week_total: 420,
                        last_order_date: '2026-12-11T14:40:00+08:00',
                    },
                    {
                        customer_id: 3,
                        customer_name: 'Bombay Store',
                        phone: '0919 884 5120',
                        last_week_total: 375,
                        last_order_date: '2026-12-09T09:20:00+08:00',
                    },
                    {
                        customer_id: 4,
                        customer_name: 'Kuya Boy Vulcanizing',
                        phone: '0927 311 5904',
                        last_week_total: 250,
                        last_order_date: '2026-12-08T16:05:00+08:00',
                    },
                    {
                        customer_id: 5,
                        customer_name: 'Elena Soriano',
                        phone: '0928 412 8890',
                        last_week_total: 180,
                        last_order_date: '2026-12-07T11:10:00+08:00',
                    },
                ];
                return {
                    customers: mockData.slice(startIndex, endIndex),
                    hasMore: endIndex < mockData.length,
                    totalCount: mockData.length,
                    totalPages: Math.max(1, Math.ceil(mockData.length / itemsPerPage)),
                };
            }

            const [currentSalesRows, priorSalesRows, allCustomers] = await Promise.all([
                fetchSalesRangeBatched(startIso, endIso),
                fetchSalesRangeBatched(priorStartIso, priorEndIso),
                fetchAllCustomersBatched().catch(() => []),
            ]);

            const customerById = new Map();
            const customerByName = new Map();

            (allCustomers || []).forEach((c) => {
                if (c.id) customerById.set(String(c.id).toLowerCase().trim(), c);
                if (c.name) customerByName.set(normalizeName(c.name), c);
            });

            const activeCustomerNames = new Set();
            const activeCustomerIds = new Set();

            const registerActive = (id, rawName) => {
                if (id) activeCustomerIds.add(String(id).toLowerCase().trim());
                const clean = String(rawName || '').trim();
                const norm = normalizeName(clean);
                if (norm && norm !== 'walkin' && norm !== 'walkincustomer') {
                    activeCustomerNames.add(norm);
                    const matched = customerByName.get(norm);
                    if (matched) {
                        activeCustomerIds.add(String(matched.id).toLowerCase().trim());
                    }
                }
            };

            (currentSales || []).forEach((s) => {
                const status = String(s.status || '').toLowerCase();
                if (status === 'voided' || status === 'cancelled') return;
                registerActive(s.customerId || s.customerid, s.customerName || s.customername);
            });

            (currentSalesRows || []).forEach((s) => {
                const status = String(s.status || '').toLowerCase();
                if (status === 'voided' || status === 'cancelled') return;
                registerActive(s.customerid, s.customername);
            });

            const missedMap = new Map();

            (priorSalesRows || []).forEach((s) => {
                const status = String(s.status || '').toLowerCase();
                if (status === 'voided' || status === 'cancelled') return;

                const rawId = s.customerid ? String(s.customerid).toLowerCase().trim() : null;
                const rawName = String(s.customername || '').trim();
                const normName = normalizeName(rawName);

                if (!normName || normName === 'walkin' || normName === 'walkincustomer') {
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
                const totalAmount = Number(s.totalamount) || 0;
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

                if (new Date(saleTime).getTime() > new Date(entry.last_order_date).getTime()) {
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
    });
}