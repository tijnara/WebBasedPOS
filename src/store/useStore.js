// src/store/useStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import currency from 'currency.js';
import { supabase } from '../lib/supabaseClient';
import { clearDemoSessionState } from '../utils/demoSessionStore';
import { clearDemoSessionSales } from '../utils/demoSessionBuffer';

const clearAuthAndShiftStorage = () => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.removeItem('pos_custom_user');
        localStorage.removeItem('seaside_last_active_at');
        sessionStorage.removeItem('pos_tab_initialized');

        const sessionKeysToRemove = [];
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key && (key.startsWith('pos_shift_prompted_') || key.startsWith('demo_shift_'))) {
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

            setCurrentCustomer: (cust) => set({ currentCustomer: cust }),

            addItemToSale: (product, quantity = 1, overridePrice = null) =>
                set((state) => {
                    const priceToParse = overridePrice !== null ? overridePrice : (product.price ?? 0);
                    const price = Number(priceToParse);

                    if (isNaN(price)) return {};

                    const key = `${product.id}__${price.toFixed(2)}`;
                    const existing = state.currentSale[key];
                    const currentQty = existing ? existing.quantity : 0;
                    const newQty = Math.max(0, currentQty + quantity);

                    if (newQty <= 0) {
                        const { [key]: _, ...rest } = state.currentSale;
                        return { currentSale: rest };
                    }

                    return {
                        currentSale: {
                            ...state.currentSale,
                            [key]: {
                                productId: product.id,
                                name: product.name,
                                price,
                                image_url: product.image_url,
                                basePrice: existing?.basePrice ?? (product.price ?? price),
                                quantity: newQty,
                                discountType: existing?.discountType || 'none',
                                discountValue: existing?.discountValue || 0,
                                note: existing?.note || ''
                            }
                        }
                    };
                }),

            updateCartItem: (oldKey, updates) => set((state) => {
                const item = state.currentSale[oldKey];
                if (!item) return {};

                const newPrice = updates.price !== undefined ? Number(updates.price) : item.price;
                const newQty = updates.quantity !== undefined ? Number(updates.quantity) : item.quantity;

                if (newQty <= 0) {
                    const { [oldKey]: _, ...rest } = state.currentSale;
                    return { currentSale: rest };
                }

                const newKey = `${item.productId}__${newPrice.toFixed(2)}`;

                if (newKey !== oldKey) {
                    const { [oldKey]: _, ...rest } = state.currentSale;
                    const existingTarget = rest[newKey];
                    const mergedQty = existingTarget ? existingTarget.quantity + newQty : newQty;

                    return {
                        currentSale: {
                            ...rest,
                            [newKey]: {
                                ...item,
                                ...updates,
                                quantity: mergedQty,
                                price: newPrice
                            }
                        }
                    };
                }

                return {
                    currentSale: {
                        ...state.currentSale,
                        [oldKey]: { ...item, ...updates, quantity: newQty }
                    }
                };
            }),

            removeItemFromSale: (key) => set((state) => {
                const { [key]: _, ...rest } = state.currentSale;
                return { currentSale: rest };
            }),

            clearSale: () => {
                set({ currentSale: {}, currentCustomer: null });
            },

            getTotalAmount: () => {
                const sale = get().currentSale;
                return Object.values(sale).reduce((total, item) => {
                    return total.add(currency(item.price).multiply(item.quantity));
                }, currency(0)).value;
            },

            addToast: (t) => {
                const id = Date.now() + Math.random();
                set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
                setTimeout(() => {
                    get().dismissToast(id);
                }, 2000);
            },

            dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

            syncUserAllowedModules: (allowedModules) =>
                set((state) => {
                    if (!state.user) return {};
                    return {
                        user: {
                            ...state.user,
                            allowed_modules: allowedModules,
                            allowedModules
                        }
                    };
                }),

            refreshUserPermissions: async () => {
                const activeUser = get().user;
                if (!activeUser || activeUser.isDemo || !/^\d+$/.test(String(activeUser.id))) {
                    return;
                }
                try {
                    const { data, error } = await supabase
                        .from('users')
                        .select('id, isadmin, category_id, allowed_modules')
                        .eq('id', Number(activeUser.id))
                        .maybeSingle();

                    if (error || !data) return;

                    let categoryName = data.isadmin
                        ? 'Admin'
                        : activeUser.categoryName ||
                            activeUser.category_name ||
                            activeUser.category?.name ||
                            activeUser.role?.name ||
                            (typeof activeUser.role === 'string' ? activeUser.role : '') ||
                            activeUser.position ||
                            activeUser.user_type ||
                            activeUser.type ||
                            'Staff';
                    if (data.category_id != null) {
                        const { data: categoryData, error: categoryError } = await supabase
                            .from('user_categories')
                            .select('name')
                            .eq('id', data.category_id)
                            .maybeSingle();
                        if (!categoryError && categoryData?.name) {
                            categoryName = categoryData.name;
                        }
                    }

                    set((state) => {
                        if (!state.user || String(state.user.id) !== String(data.id)) return {};
                        return {
                            user: {
                                ...state.user,
                                isadmin: Boolean(data.isadmin),
                                isAdmin: Boolean(data.isadmin),
                                category_id: data.category_id ?? state.user.category_id,
                                categoryName,
                                role: categoryName,
                                allowed_modules: Array.isArray(data.allowed_modules)
                                    ? data.allowed_modules
                                    : null,
                                allowedModules: Array.isArray(data.allowed_modules)
                                    ? data.allowed_modules
                                    : null
                            }
                        };
                    });
                } catch {
                    // Ignore background permission refresh errors when offline
                }
            },

            setAuth: (user) => {
                if (typeof window !== 'undefined') {
                    try {
                        sessionStorage.setItem('pos_tab_initialized', 'true');
                        if (user) {
                            localStorage.setItem('seaside_last_active_at', String(Date.now()));
                        } else {
                            clearAuthAndShiftStorage();
                        }
                    } catch {
                        // Ignore storage errors
                    }
                }
                set({ user: user || null, sessionLoaded: true });
                if (user && !user.isDemo) {
                    setTimeout(() => {
                        get().refreshUserPermissions();
                    }, 0);
                }
            },

            logout: async () => {
                try {
                    await supabase.auth.signOut();
                } catch (error) {
                    get().addToast({ title: 'Logout Error', description: error.message, variant: 'destructive' });
                } finally {
                    clearDemoSessionState();
                    clearDemoSessionSales();
                    clearAuthAndShiftStorage();
                    set({ user: null, sessionLoaded: true, currentSale: {}, currentCustomer: null });
                }
            },

            toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
        }),
        {
            name: 'pos_custom_user',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ user: state.user, darkMode: state.darkMode }),
            onRehydrateStorage: () => (state) => {
                if (typeof window !== 'undefined' && state?.user) {
                    try {
                        localStorage.setItem('seaside_last_active_at', String(Date.now()));
                        sessionStorage.setItem('pos_tab_initialized', 'true');
                    } catch {
                        // Ignore storage errors
                    }
                    if (!state.user.isDemo) {
                        setTimeout(() => {
                            state.refreshUserPermissions?.();
                        }, 0);
                    }
                }
                if (state && typeof state._setSessionLoaded === 'function') {
                    state._setSessionLoaded();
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