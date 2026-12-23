// src/hooks/useStores.js
export {
    DEMO_STORE_ID,
    FREE_TIER_DAILY_SCAN_LIMIT,
    PAID_TIER_DAILY_SCAN_LIMIT,
    STORE_PAGE_CATALOG,
    ALL_STORE_PAGE_PATHS,
    FREE_TIER_ALLOWED_PATHS,
    STORE_PAGE_PRESETS,
} from '../constants/storePermissions';

export {
    isPendingStoreActivation,
    normalizeSubscriptionTier,
    resolveDailyScanLimit,
    normalizeAllowedPages,
    isRouteAllowedForStore,
} from '../utils/storeCatalogHelpers';

export {
    usePublicOrAuthStorePermissions,
    useStorePermissions,
    useStoreSubscriptionLimits,
    useStores,
    useStoreOperationalCounts,
} from './useStoreQueries';

export {
    useCreateStore,
    useUpdateStoreDetails,
    useCreateStoreStaffAccount,
    useUpdateStoreStaffAccount,
    useUpdateStoreAllowedPages,
    useToggleStoreStatus,
    useDeleteStores,
} from './useStoreMutations';