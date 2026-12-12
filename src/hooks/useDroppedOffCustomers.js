// src/hooks/useDroppedOffCustomers.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const DEMO_STORE_ID = 900001;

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

/**
 * Computes the previous Sunday-to-Saturday 7-day window aligned strictly to Asia/Manila (UTC+8).
 */
function getManilaPreviousWeekRange(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(now);

    const year = Number(parts.find((p) => p.type === 'year')?.value || now.getUTCFullYear());
    const month = Number(parts.find((p) => p.type === 'month')?.value || now.getUTCMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value || now.getUTCDate());

    const manilaTodayUtc = new Date(Date.UTC(year, month - 1, day));
    const dayOfWeek = manilaTodayUtc.getUTCDay(); // 0 = Sunday

    const startOfCurrentWeekUtc = new Date(Date.UTC(year, month - 1, day - dayOfWeek));
    const effectiveEndUtc = new Date(
        Date.UTC(
            startOfCurrentWeekUtc.getUTCFullYear(),
            startOfCurrentWeekUtc.getUTCMonth(),
            startOfCurrentWeekUtc.getUTCDate() - 1
        )
    );
    const effectiveStartUtc = new Date(
        Date.UTC(
            effectiveEndUtc.getUTCFullYear(),
            effectiveEndUtc.getUTCMonth(),
            effectiveEndUtc.getUTCDate() - 6
        )
    );

    return {
        startDate: effectiveStartUtc.toISOString().slice(0, 10),
        endDate: effectiveEndUtc.toISOString().slice(0, 10),
    };
}

function getSyntheticDroppedOffCustomers() {
    const now = Date.now();
    return [
        {
            customer_name: 'Harbor View Cafe (Demo)',
            phone: '0900-000-0201',
            last_order_date: new Date(now - 9 * 86400000).toISOString(),
            previous_7_days_total: 320.0,
        },
        {
            customer_name: 'Bluewave Laundry Shop (Demo)',
            phone: '0900-000-0202',
            last_order_date: new Date(now - 10 * 86400000).toISOString(),
            previous_7_days_total: 280.0,
        },
        {
            customer_name: 'Maple Street Mini-Mart (Demo)',
            phone: '0900-000-0203',
            last_order_date: new Date(now - 11 * 86400000).toISOString(),
            previous_7_days_total: 240.0,
        },
        {
            customer_name: 'Cedar Park Boarding House (Demo)',
            phone: '0900-000-0204',
            last_order_date: new Date(now - 12 * 86400000).toISOString(),
            previous_7_days_total: 180.0,
        },
        {
            customer_name: 'Palm Grove Canteen (Demo)',
            phone: '0900-000-0205',
            last_order_date: new Date(now - 13 * 86400000).toISOString(),
            previous_7_days_total: 150.0,
        },
    ];
}

export function useDroppedOffCustomers({
                                           page = 1,
                                           itemsPerPage = 5,
                                           storeId = undefined,
                                       } = {}) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    const { startDate: finalStartDate, endDate: finalEndDate } = getManilaPreviousWeekRange();

    const queryKey = [
        'dropped-off-customers',
        {
            storeId: isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            startDate: finalStartDate,
            endDate: finalEndDate,
            isDemo,
            page,
            itemsPerPage,
        },
    ];

    return useQuery({
        queryKey,
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;

            if (isDemo) {
                const mockData = getSyntheticDroppedOffCustomers();
                const slice = mockData.slice(startIndex, endIndex + 1);
                const hasMore = slice.length > itemsPerPage;
                const pageData = slice.slice(0, itemsPerPage);
                return { customers: pageData, hasMore };
            }

            if (!targetStoreId) return { customers: [], hasMore: false };

            const { data, error } = await supabase
                .rpc('get_dropped_off_customers', {
                    p_start_date: finalStartDate,
                    p_end_date: finalEndDate,
                    p_store_id: targetStoreId,
                })
                .range(startIndex, endIndex);

            if (error) throw error;

            const list = data || [];
            const hasMore = list.length > itemsPerPage;
            const pageData = hasMore ? list.slice(0, itemsPerPage) : list;

            return { customers: pageData, hasMore };
        },
        placeholderData: (prev) => prev,
        staleTime: 1000 * 60 * 10,
    });
}