// src/hooks/useCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 1000;
const DAY_MS = 86400000;

export const MOCK_CUSTOMERS = [
    {
        id: 'mock-c-1',
        name: 'Aling Rosa Eatery',
        phone: '0917 812 3401',
        address: 'Purok 2, Brgy. Laois, Labrador',
        credit_balance: 450,
        created_by_name: 'Demo User',
        created_by_color: '#8DB600',
        created_at: new Date(Date.now() - DAY_MS * 48),
        last_seen: new Date(Date.now() - DAY_MS * 0.2),
        utang_approved_at: new Date(Date.now() - DAY_MS * 2),
        utang_approved_by: 'Demo User',
    },
    {
        id: 'mock-c-2',
        name: 'Laois Sunrise Bakery',
        phone: '0927 640 1188',
        address: 'National Hwy, Brgy. Laois, Labrador',
        credit_balance: 780,
        created_by_name: 'Demo User',
        created_by_color: '#8DB600',
        created_at: new Date(Date.now() - DAY_MS * 62),
        last_seen: new Date(Date.now() - DAY_MS * 1),
        utang_approved_at: new Date(Date.now() - DAY_MS * 4),
        utang_approved_by: 'Demo User',
    },
    {
        id: 'mock-c-3',
        name: 'Marco Villanueva',
        phone: '0918 554 9021',
        address: 'Sitio Centro, Brgy. Dulacac, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo Cashier',
        created_by_color: '#3b82f6',
        created_at: new Date(Date.now() - DAY_MS * 35),
        last_seen: new Date(Date.now() - DAY_MS * 0.5),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-4',
        name: 'Clarissa Mendoza',
        phone: '0995 310 7742',
        address: 'Purok 5, Brgy. Poblacion, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo Cashier',
        created_by_color: '#10b981',
        created_at: new Date(Date.now() - DAY_MS * 28),
        last_seen: new Date(Date.now() - DAY_MS * 1.5),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-5',
        name: 'Ramon & Tessa Clinic',
        phone: '0917 492 6610',
        address: 'RHU Road, Brgy. Poblacion, Labrador',
        credit_balance: 325,
        created_by_name: 'Demo User',
        created_by_color: '#8DB600',
        created_at: new Date(Date.now() - DAY_MS * 54),
        last_seen: new Date(Date.now() - DAY_MS * 2),
        utang_approved_at: new Date(Date.now() - DAY_MS * 1),
        utang_approved_by: 'Demo User',
    },
    {
        id: 'mock-c-6',
        name: 'Bombay Store',
        phone: '0919 884 5120',
        address: 'Purok 3, Brgy. Poblacion, Labrador',
        credit_balance: 600,
        created_by_name: 'Demo Cashier',
        created_by_color: '#f59e0b',
        created_at: new Date(Date.now() - DAY_MS * 70),
        last_seen: new Date(Date.now() - DAY_MS * 3),
        utang_approved_at: new Date(Date.now() - DAY_MS * 3),
        utang_approved_by: 'Estelita Archita',
    },
    {
        id: 'mock-c-7',
        name: 'Jimmy Dela Cruz',
        phone: '0908 771 2093',
        address: 'Purok 1, Brgy. Laois, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo Cashier',
        created_by_color: '#3b82f6',
        created_at: new Date(Date.now() - DAY_MS * 22),
        last_seen: new Date(Date.now() - DAY_MS * 4),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-8',
        name: 'Brgy. Laois Barangay Hall',
        phone: '0917 204 8812',
        address: 'Purok 1, Brgy. Laois, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo User',
        created_by_color: '#8DB600',
        created_at: new Date(Date.now() - DAY_MS * 90),
        last_seen: new Date(Date.now() - DAY_MS * 2),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-9',
        name: 'Elena Soriano',
        phone: '0928 412 8890',
        address: 'Purok 4, Brgy. Bongalon, Labrador',
        credit_balance: 150,
        created_by_name: 'Demo Cashier',
        created_by_color: '#10b981',
        created_at: new Date(Date.now() - DAY_MS * 19),
        last_seen: new Date(Date.now() - DAY_MS * 6),
        utang_approved_at: new Date(Date.now() - DAY_MS * 5),
        utang_approved_by: 'Demo Cashier',
    },
    {
        id: 'mock-c-10',
        name: 'Kuya Boy Vulcanizing',
        phone: '0927 311 5904',
        address: 'Highway Corner, Brgy. Uyong, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo User',
        created_by_color: '#f59e0b',
        created_at: new Date(Date.now() - DAY_MS * 42),
        last_seen: new Date(Date.now() - DAY_MS * 8),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-11',
        name: 'Tita Lorna Boarding House',
        phone: '0920 612 4478',
        address: 'Purok 2, Brgy. Uyong, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo Cashier',
        created_by_color: '#3b82f6',
        created_at: new Date(Date.now() - DAY_MS * 75),
        last_seen: new Date(Date.now() - DAY_MS * 34),
        utang_approved_at: null,
        utang_approved_by: null,
    },
    {
        id: 'mock-c-12',
        name: 'Cesar & Sons Auto Supply',
        phone: '0916 509 7731',
        address: 'National Rd, Brgy. Dulacac, Labrador',
        credit_balance: 0,
        created_by_name: 'Demo User',
        created_by_color: '#8DB600',
        created_at: new Date(Date.now() - DAY_MS * 84),
        last_seen: new Date(Date.now() - DAY_MS * 41),
        utang_approved_at: null,
        utang_approved_by: null,
    },
];

const normalizeName = (name) => {
    if (!name) return '';
    return String(name).toLowerCase().replace(/[^a-z0-9]/g, '').trim();
};

const toTimestamp = (val) => {
    if (!val) return null;
    if (typeof val === 'string') {
        const trimmed = val.trim();
        if (!trimmed) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            const ms = new Date(`${trimmed}T00:00:00+08:00`).getTime();
            return Number.isNaN(ms) ? null : ms;
        }
    }
    const ms = new Date(val).getTime();
    return Number.isNaN(ms) ? null : ms;
};

const isBlankValue = (val) => {
    if (val === null || val === undefined) return true;
    if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' || trimmed === 'N/A' || trimmed === '-';
    }
    return false;
};

const compareNullable = (aVal, bVal, isAscending, compareFn) => {
    const aEmpty = isBlankValue(aVal);
    const bEmpty = isBlankValue(bVal);

    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;

    const cleanA = typeof aVal === 'string' ? aVal.trim() : aVal;
    const cleanB = typeof bVal === 'string' ? bVal.trim() : bVal;
    const result = compareFn(cleanA, cleanB);
    return isAscending ? result : -result;
};

async function fetchAllCustomersViewRows() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('customers_view')
            .select('*')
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

async function fetchAllSalesTimestamps() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('sales')
            .select('customerid, customername, saletimestamp, status')
            .order('saletimestamp', { ascending: false })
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

async function fetchAllCustomerBalances() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('customers')
            .select('credit_balance')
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

export function useCustomers({
                                 searchTerm = '',
                                 page = 1,
                                 itemsPerPage = 10,
                                 balanceFilter = 'all',
                                 sortBy = 'name',
                                 sortDirection = 'asc',
                                 startDate = null,
                                 endDate = null,
                             } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: [
            'customers',
            isDemo,
            searchTerm,
            page,
            itemsPerPage,
            balanceFilter,
            sortBy,
            sortDirection,
            startDate?.toISOString?.() || startDate || null,
            endDate?.toISOString?.() || endDate || null,
        ],
        queryFn: async () => {
            const term = searchTerm.trim().toLowerCase();
            const isAscending = sortDirection === 'asc';

            if (isDemo) {
                let enriched = MOCK_CUSTOMERS.map((c) => ({
                    ...c,
                    dateAdded: c.created_at ? new Date(c.created_at) : null,
                    lastOrderDate: c.last_seen || null,
                    lastSeen: c.last_seen || null,
                    utangApprovedAt: c.utang_approved_at || null,
                    utangApprovedBy: c.utang_approved_by || null,
                    users: { name: c.created_by_name, color: c.created_by_color },
                }));

                if (term) {
                    enriched = enriched.filter(
                        (c) =>
                            (c.name && c.name.toLowerCase().includes(term)) ||
                            (c.phone && c.phone.toLowerCase().includes(term)) ||
                            (c.address && c.address.toLowerCase().includes(term)) ||
                            (c.utangApprovedBy && c.utangApprovedBy.toLowerCase().includes(term))
                    );
                }

                if (balanceFilter === 'debt') {
                    enriched = enriched.filter((c) => Number(c.credit_balance) > 0);
                } else if (balanceFilter === 'zero') {
                    enriched = enriched.filter((c) => Number(c.credit_balance) <= 0);
                }

                enriched.sort((a, b) => sortCustomers(a, b, sortBy, isAscending));

                const totalCount = enriched.length;
                const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), totalPages);
                const startIdx = (safePage - 1) * itemsPerPage;
                const paginated = enriched.slice(startIdx, startIdx + itemsPerPage);

                return { customers: paginated, totalPages, totalCount };
            }

            const [customerRows, salesRows] = await Promise.all([
                fetchAllCustomersViewRows(),
                fetchAllSalesTimestamps().catch((err) => {
                    console.warn('Could not load sales timestamps for customer sorting:', err?.message || err);
                    return [];
                }),
            ]);

            const latestById = new Map();
            const latestByName = new Map();

            (salesRows || []).forEach((s) => {
                const status = String(s.status || '').toLowerCase();
                if (status === 'voided' || status === 'cancelled') return;
                if (!s.saletimestamp) return;

                const ms = toTimestamp(s.saletimestamp);
                if (ms === null) return;

                if (s.customerid !== null && s.customerid !== undefined) {
                    const idKey = String(s.customerid);
                    const existing = latestById.get(idKey);
                    if (!existing || ms > existing.ms) {
                        latestById.set(idKey, { raw: s.saletimestamp, ms });
                    }
                }

                const norm = normalizeName(s.customername);
                if (norm && norm !== 'walkin' && norm !== 'walkincustomer') {
                    const existing = latestByName.get(norm);
                    if (!existing || ms > existing.ms) {
                        latestByName.set(norm, { raw: s.saletimestamp, ms });
                    }
                }
            });

            let allCustomers = (customerRows || []).map((c) => {
                const byId = latestById.get(String(c.id));
                const byName = latestByName.get(normalizeName(c.name));
                const viewMs = toTimestamp(c.last_seen);

                const candidates = [
                    byId,
                    byName,
                    viewMs !== null ? { raw: c.last_seen, ms: viewMs } : null,
                ].filter(Boolean);

                candidates.sort((a, b) => b.ms - a.ms);
                const resolvedLastOrder = candidates[0]?.raw || null;

                return {
                    ...c,
                    dateAdded: c.created_at ? new Date(c.created_at) : null,
                    lastOrderDate: resolvedLastOrder,
                    lastSeen: resolvedLastOrder,
                    utangApprovedAt: c.utang_approved_at || null,
                    utangApprovedBy: c.utang_approved_by || null,
                    users: {
                        name: c.created_by_name || null,
                        color: c.created_by_color || null,
                    },
                };
            });

            if (balanceFilter === 'debt') {
                allCustomers = allCustomers.filter((c) => Number(c.credit_balance || 0) > 0);
            } else if (balanceFilter === 'zero') {
                allCustomers = allCustomers.filter((c) => Number(c.credit_balance || 0) <= 0);
            }

            if (startDate) {
                const startIso =
                    startDate instanceof Date
                        ? startDate.toISOString()
                        : new Date(`${String(startDate).trim()}T00:00:00+08:00`).toISOString();
                const startMs = new Date(startIso).getTime();
                allCustomers = allCustomers.filter((c) => {
                    const createdMs = toTimestamp(c.created_at);
                    return createdMs !== null && createdMs >= startMs;
                });
            }

            if (endDate) {
                const endIso =
                    endDate instanceof Date
                        ? endDate.toISOString()
                        : new Date(`${String(endDate).trim()}T23:59:59.999+08:00`).toISOString();
                const endMs = new Date(endIso).getTime();
                allCustomers = allCustomers.filter((c) => {
                    const createdMs = toTimestamp(c.created_at);
                    return createdMs !== null && createdMs <= endMs;
                });
            }

            if (term) {
                allCustomers = allCustomers.filter(
                    (c) =>
                        (c.name && c.name.toLowerCase().includes(term)) ||
                        (c.email && c.email.toLowerCase().includes(term)) ||
                        (c.phone && c.phone.toLowerCase().includes(term)) ||
                        (c.address && c.address.toLowerCase().includes(term)) ||
                        (c.utangApprovedBy && c.utangApprovedBy.toLowerCase().includes(term))
                );
            }

            allCustomers.sort((a, b) => sortCustomers(a, b, sortBy, isAscending));

            const totalCount = allCustomers.length;
            const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
            const safePage = Math.min(Math.max(1, page), totalPages);
            const startIndex = (safePage - 1) * itemsPerPage;
            const paginatedCustomers = allCustomers.slice(startIndex, startIndex + itemsPerPage);

            return {
                customers: paginatedCustomers,
                totalPages,
                totalCount,
            };
        },
        staleTime: 1000 * 60 * 2,
    });
}

function sortCustomers(a, b, sortBy, isAscending) {
    let primary = 0;

    switch (sortBy) {
        case 'name':
            primary = compareNullable(a.name, b.name, isAscending, (x, y) =>
                String(x).localeCompare(String(y), undefined, { sensitivity: 'base' })
            );
            break;

        case 'phone':
            primary = compareNullable(a.phone, b.phone, isAscending, (x, y) =>
                String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' })
            );
            break;

        case 'address':
            primary = compareNullable(a.address, b.address, isAscending, (x, y) =>
                String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' })
            );
            break;

        case 'dateAdded':
        case 'created_at':
            primary = compareNullable(
                toTimestamp(a.dateAdded || a.created_at),
                toTimestamp(b.dateAdded || b.created_at),
                isAscending,
                (x, y) => x - y
            );
            break;

        case 'lastOrderDate':
        case 'last_order_date':
        case 'lastSeen':
        case 'last_seen':
            primary = compareNullable(
                toTimestamp(a.lastOrderDate || a.lastSeen),
                toTimestamp(b.lastOrderDate || b.lastSeen),
                isAscending,
                (x, y) => x - y
            );
            break;

        case 'credit_balance': {
            const rawA = Number(a.credit_balance);
            const rawB = Number(b.credit_balance);
            const balA = Number.isFinite(rawA) ? rawA : 0;
            const balB = Number.isFinite(rawB) ? rawB : 0;
            primary = isAscending ? balA - balB : balB - balA;
            break;
        }

        case 'utangDate':
        case 'utang_approved_at': {
            const hasDebtA = Number(a.credit_balance || 0) > 0;
            const hasDebtB = Number(b.credit_balance || 0) > 0;
            const timeA = hasDebtA ? toTimestamp(a.utangApprovedAt || a.utang_approved_at) : null;
            const timeB = hasDebtB ? toTimestamp(b.utangApprovedAt || b.utang_approved_at) : null;

            const tierA = hasDebtA ? (timeA !== null ? 0 : 1) : 2;
            const tierB = hasDebtB ? (timeB !== null ? 0 : 1) : 2;

            if (tierA !== tierB) {
                primary = tierA - tierB;
            } else if (tierA === 0) {
                primary = isAscending ? timeA - timeB : timeB - timeA;
            }
            break;
        }

        default:
            primary = compareNullable(a.name, b.name, isAscending, (x, y) =>
                String(x).localeCompare(String(y), undefined, { sensitivity: 'base' })
            );
            break;
    }

    if (primary === 0 && sortBy !== 'name') {
        return String(a.name || '').trim().localeCompare(String(b.name || '').trim(), undefined, {
            sensitivity: 'base',
        });
    }

    return primary;
}

export function useCustomerStats() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['customer-stats', isDemo],
        queryFn: async () => {
            if (isDemo) {
                const totalCustomers = MOCK_CUSTOMERS.length;
                let totalDebt = 0;
                let customersWithDebt = 0;

                MOCK_CUSTOMERS.forEach((c) => {
                    const bal = parseFloat(c.credit_balance) || 0;
                    if (bal > 0) {
                        totalDebt += bal;
                        customersWithDebt += 1;
                    }
                });

                return {
                    totalCustomers,
                    totalDebt,
                    customersWithDebt,
                    cleanAccounts: Math.max(0, totalCustomers - customersWithDebt),
                };
            }

            const rows = await fetchAllCustomerBalances();
            const totalCustomers = rows.length;
            let totalDebt = 0;
            let customersWithDebt = 0;

            rows.forEach((c) => {
                const bal = parseFloat(c.credit_balance) || 0;
                if (bal > 0) {
                    totalDebt += bal;
                    customersWithDebt += 1;
                }
            });

            return {
                totalCustomers,
                totalDebt,
                customersWithDebt,
                cleanAccounts: Math.max(0, totalCustomers - customersWithDebt),
            };
        },
        staleTime: 1000 * 60 * 2,
    });
}