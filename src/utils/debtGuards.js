// src/utils/debtGuards.js
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';

export const DEMO_STORE_ID = 900001;

export function isLiveDemo(userObj, isDemoProp = false) {
    const storeUser = useStore.getState()?.user;
    return Boolean(
        isDemoProp ||
        userObj?.isDemo ||
        storeUser?.isDemo ||
        Number(userObj?.store_id) === DEMO_STORE_ID ||
        Number(storeUser?.store_id) === DEMO_STORE_ID
    );
}

export function resolveValidStoreId(userObj) {
    const parsed = Number(userObj?.store_id);
    return Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID ? parsed : null;
}

export function toNumericUserId(rawId) {
    if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
    if (/^\d+$/.test(String(rawId || ''))) return Number(rawId);
    return null;
}

export function isMissingStoreIdColumnError(error) {
    const msg = String(error?.message || '').toLowerCase();
    return (
        msg.includes('store_id') &&
        (error?.code === '42703' ||
            error?.code === 'PGRST204' ||
            msg.includes('does not exist') ||
            msg.includes('schema cache'))
    );
}

export async function assertDebtBelongsToStore(debtId, storeId) {
    const numericDebtId = parseInt(debtId, 10);
    if (Number.isNaN(numericDebtId) || !storeId) {
        throw new Error('Invalid debt account or store context.');
    }

    const { data, error } = await supabase
        .from('debts')
        .select('id')
        .eq('id', numericDebtId)
        .eq('store_id', storeId)
        .maybeSingle();

    if (error) {
        if (isMissingStoreIdColumnError(error) && storeId === 1) {
            const fallback = await supabase
                .from('debts')
                .select('id')
                .eq('id', numericDebtId)
                .maybeSingle();
            if (fallback.error || !fallback.data) {
                throw new Error('Debt account not found.');
            }
            return numericDebtId;
        }
        throw error;
    }

    if (!data) {
        throw new Error('Debt account does not belong to your store.');
    }

    return numericDebtId;
}

export function updateDebtRowScoped(debtId, fields, storeId) {
    return supabase
        .from('debts')
        .update(fields)
        .eq('id', debtId)
        .eq('store_id', storeId)
        .then((res) => {
            if (res.error && isMissingStoreIdColumnError(res.error) && storeId === 1) {
                return supabase.from('debts').update(fields).eq('id', debtId);
            }
            return res;
        });
}

export function guardWritableAdmin({ user, isAdmin, isDemo, addToast }) {
    const liveUser = useStore.getState()?.user || user;
    if (isLiveDemo(liveUser, isDemo)) {
        addToast({
            title: 'Demo Mode — Read-Only',
            description: 'Debt transactions and ledger edits are disabled in Demo Mode.',
            variant: 'warning',
        });
        return null;
    }
    if (!isAdmin || !isSameStoreAdmin(liveUser)) {
        addToast({
            title: 'Admin Only',
            description: 'Only store administrators can modify debt records.',
            variant: 'destructive',
        });
        return null;
    }
    const storeId = resolveValidStoreId(liveUser);
    if (!storeId) {
        addToast({
            title: 'Invalid Store Session',
            description: 'A valid store workspace is required.',
            variant: 'destructive',
        });
        return null;
    }
    return { liveUser, storeId };
}