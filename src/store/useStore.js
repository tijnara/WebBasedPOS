// src/store/useStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';

export const DEMO_STORE_ID = 900001;

function sanitizeUserForState(rawUser) {
    if (!rawUser || typeof rawUser !== 'object') return null;

    const {
        password: _pw,
        password_plain: _pwPlain,
        password_hash: _pwHash,
        encrypted_password: _encPw,
        ...safeFields
    } = rawUser;

    const isDemo = Boolean(
        safeFields.isDemo || Number(safeFields.store_id) === DEMO_STORE_ID
    );

    if (isDemo) {
        return {
            ...safeFields,
            isDemo: true,
            store_id: DEMO_STORE_ID,
            store_name: safeFields.store_name || 'GoodLedger Demo Station',
        };
    }

    const parsedStoreId = Number(safeFields.store_id);
    if (!Number.isFinite(parsedStoreId) || parsedStoreId <= 0) {
        return null;
    }

    return {
        ...safeFields,
        isDemo: false,
        store_id: parsedStoreId,
    };
}

const clearAuthAndShiftStorage = () => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.removeItem('pos_custom_user');
        localStorage.removeItem('seaside_last_active_at');
        localStorage.removeItem('lastCustomer');
        sessionStorage.removeItem('pos_tab_initialized');

        const sessionKeysToRemove = [];
        for (let i = 0; i < sessionStorage.length; i += 1) {
            const key = sessionStorage.key(i);
            if (
                key &&
                (key.startsWith('pos_shift_prompted_') ||
                    key.startsWith('demo_shift_'))
            ) {
                sessionKeysToRemove.push(key);
            }
        }
        sessionKeysToRemove.forEach((key) => sessionStorage.removeItem(key));
    } catch {
        // Ignore storage access errors
    }
};

export const useStore = create(
    persist(
        (set, get) => ({
            user: null,
            sessionLoaded: false,
            currentSale: {},
            currentCustomer: null,
            toasts: [],
            darkMode: false,

            _setSessionLoaded: () => set({ sessionLoaded: true }),

            getStoreId: () => {
                const u = get().user;
                if (!u) return null;
                if (u.isDemo || Number(u.store_id) === DEMO_STORE_ID) {
                    return DEMO_STORE_ID;
                }
                const parsed = Number(u.store_id);
                return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
            },

            setCurrentCustomer: (cust) => set({ currentCustomer: cust }),

            addItemToSale: (product, quantity = 1, overridePrice = null) =>
                set((state) => {
                    if (!product) return {};
                    const priceToParse =
                        overridePrice !== null ? overridePrice : (product.price ?? 0);
                    const price = Number(priceToParse);

                    if (Number.isNaN(price)) return {};

                    const key = `${product.id}__${price.toFixed(2)}`;
                    const existing = state.currentSale[key];
                    const currentQty = existing ? existing.quantity : 0;
                    const newQty = Math.max(0, currentQty + quantity);

                    if (newQty <= 0) {
                        const { [key]: _removed, ...rest } = state.currentSale;
                        return { currentSale: rest };
                    }

                    const inferredTrackStock =
                        typeof product.track_stock === 'boolean'
                            ? product.track_stock
                            : product.category !== 'Refills/Services';

                    return {
                        currentSale: {
                            ...state.currentSale,
                            [key]: {
                                id: product.id,
                                productId: product.id,
                                name: product.name,
                                price,
                                cost:
                                    existing?.cost ??
                                    (Number(product.cost ?? product.cost_price ?? 0) || 0),
                                category:
                                    existing?.category ?? (product.category || 'General'),
                                track_stock:
                                    existing?.track_stock ?? inferredTrackStock,
                                is_custom: Boolean(
                                    existing?.is_custom ?? product.is_custom
                                ),
                                image_url: product.image_url ?? existing?.image_url ?? null,
                                icon_3d_key:
                                    product.icon_3d_key ?? existing?.icon_3d_key ?? null,
                                basePrice:
                                    existing?.basePrice ?? (product.price ?? price),
                                quantity: newQty,
                                discountType: existing?.discountType || 'none',
                                discountValue: existing?.discountValue || 0,
                                note: existing?.note || '',
                            },
                        },
                    };
                }),

            updateCartItem: (oldKey, updates) =>
                set((state) => {
                    const item = state.currentSale[oldKey];
                    if (!item) return {};

                    const newPrice =
                        updates.price !== undefined ? Number(updates.price) : item.price;
                    const newQty =
                        updates.quantity !== undefined
                            ? Number(updates.quantity)
                            : item.quantity;

                    if (Number.isNaN(newPrice) || newQty <= 0) {
                        const { [oldKey]: _removed, ...rest } = state.currentSale;
                        return { currentSale: rest };
                    }

                    const newKey = `${item.productId}__${newPrice.toFixed(2)}`;

                    if (newKey !== oldKey) {
                        const { [oldKey]: _removed, ...rest } = state.currentSale;
                        const existingTarget = rest[newKey];
                        const mergedQty = existingTarget
                            ? existingTarget.quantity + newQty
                            : newQty;

                        return {
                            currentSale: {
                                ...rest,
                                [newKey]: {
                                    ...item,
                                    ...updates,
                                    quantity: mergedQty,
                                    price: newPrice,
                                },
                            },
                        };
                    }

                    return {
                        currentSale: {
                            ...state.currentSale,
                            [oldKey]: { ...item, ...updates, quantity: newQty },
                        },
                    };
                }),

            removeItemFromSale: (key) =>
                set((state) => {
                    const { [key]: _removed, ...rest } = state.currentSale;
                    return { currentSale: rest };
                }),

            clearSale: () => {
                set({ currentSale: {}, currentCustomer: null });
            },

            getTotalAmount: () => {
                const sale = get().currentSale;
                return Object.values(sale).reduce(
                    (total, item) =>
                        total.add(currency(item.price).multiply(item.quantity)),
                    currency(0)
                ).value;
            },

            addToast: (t) => {
                const id = Date.now() + Math.random();
                const duration = Number(t?.duration) > 0 ? Number(t.duration) : 3200;
                set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
                setTimeout(() => {
                    get().dismissToast(id);
                }, duration);
            },

            dismissToast: (id) =>
                set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

            setAuth: (user) => {
                const normalizedUser = sanitizeUserForState(user);

                if (typeof window !== 'undefined') {
                    try {
                        // Always clear legacy un-scoped lastCustomer so tenant customer names never leak
                        localStorage.removeItem('lastCustomer');

                        if (!normalizedUser) {
                            clearAuthAndShiftStorage();
                        } else if (normalizedUser.isDemo) {
                            // Never write Demo sessions or activity timestamps to persistent disk storage
                            localStorage.removeItem('seaside_last_active_at');
                            const sessionKeysToRemove = [];
                            for (let i = 0; i < sessionStorage.length; i += 1) {
                                const key = sessionStorage.key(i);
                                if (key && key.startsWith('demo_shift_')) {
                                    sessionKeysToRemove.push(key);
                                }
                            }
                            sessionKeysToRemove.forEach((k) =>
                                sessionStorage.removeItem(k)
                            );
                        } else {
                            sessionStorage.setItem('pos_tab_initialized', 'true');
                            localStorage.setItem(
                                'seaside_last_active_at',
                                String(Date.now())
                            );
                        }
                    } catch {
                        // Ignore storage errors
                    }
                }

                // Reset active cart & selected customer whenever changing auth sessions
                set({
                    user: normalizedUser,
                    sessionLoaded: true,
                    currentSale: {},
                    currentCustomer: null,
                });
            },

            logout: async () => {
                const wasDemo = Boolean(get().user?.isDemo);
                if (!wasDemo) {
                    try {
                        await supabase.auth.signOut();
                    } catch {
                        // Ignore signOut error when using custom public.users session
                    }
                }
                clearAuthAndShiftStorage();
                set({
                    user: null,
                    sessionLoaded: true,
                    currentSale: {},
                    currentCustomer: null,
                });
            },

            toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
        }),
        {
            name: 'pos_custom_user',
            storage: createJSONStorage(() => localStorage),
            // Never persist Demo Sandbox users or password fields to localStorage
            partialize: (state) => ({
                user: state.user?.isDemo
                    ? null
                    : sanitizeUserForState(state.user),
                darkMode: state.darkMode,
            }),
            onRehydrateStorage: () => (state) => {
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.removeItem('lastCustomer');
                    } catch {
                        // Ignore storage restrictions
                    }
                }

                if (state?.user) {
                    const sanitized = state.user.isDemo
                        ? null
                        : sanitizeUserForState(state.user);
                    useStore.setState({ user: sanitized, sessionLoaded: true });
                } else {
                    useStore.setState({ sessionLoaded: true });
                }
            },
        }
    )
);

if (typeof window !== 'undefined') {
    const markHydrated = () => {
        if (!useStore.getState().sessionLoaded) {
            useStore.setState({ sessionLoaded: true });
        }
    };
    if (useStore.persist?.hasHydrated?.()) {
        markHydrated();
    } else {
        queueMicrotask(markHydrated);
    }
}

export default useStore;