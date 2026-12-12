// src/lib/api.js
import { supabase } from './supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from '../hooks/useActivityLogs';
import {
    DEMO_STORE_ID,
    createDemoUserPayload,
    isDemoCredentials,
} from './demoSandbox';

const RESERVED_DEMO_EMAILS = new Set(['demo@gmail.com', 'demo@goodledger.app']);

function stripSensitiveUserFields(rawUser) {
    if (!rawUser || typeof rawUser !== 'object') return null;
    const {
        password: _pw,
        password_plain: _pwPlain,
        password_hash: _pwHash,
        encrypted_password: _encPw,
        ...safeUser
    } = rawUser;
    return safeUser;
}

export async function login(credentials, fallbackPassword) {
    let identifier = '';
    let password = '';

    if (typeof credentials === 'object' && credentials !== null) {
        identifier =
            credentials.email ||
            credentials.name ||
            credentials.username ||
            credentials.identifier ||
            '';
        password = credentials.password || '';
    } else if (typeof credentials === 'string') {
        identifier = credentials;
        password = fallbackPassword || '';
    }

    if (!identifier || !password) {
        return {
            status: 'INVALID_CREDENTIALS',
            message: 'Email and password are required.',
        };
    }

    const normalizedIdentifier = identifier.trim().toLowerCase();

    // Handle reserved Demo credentials purely in-memory: zero RPC calls, zero login audit logs
    if (RESERVED_DEMO_EMAILS.has(normalizedIdentifier)) {
        if (isDemoCredentials(normalizedIdentifier, password)) {
            return {
                ...createDemoUserPayload(),
                status: 'SUCCESS',
            };
        }
        return {
            status: 'INVALID_CREDENTIALS',
            message: 'The email or password you entered is incorrect. Please try again.',
        };
    }

    try {
        const { data, error } = await supabase.rpc('authenticate_user', {
            p_email: normalizedIdentifier,
            p_password: password,
        });

        if (error) {
            return {
                status: 'ERROR',
                message: handleError(error),
            };
        }

        const rawUser = data?.user || (data?.id ? data : null);
        const user = stripSensitiveUserFields(rawUser);

        let resolvedStoreId = user?.store_id ?? null;
        let dbIsApproved = user?.is_approved;
        let dbIsAdmin = user?.isadmin;

        if (user?.id) {
            try {
                const { data: userRow } = await supabase
                    .from('users')
                    .select('store_id, is_approved, isadmin')
                    .eq('id', user.id)
                    .maybeSingle();

                if (userRow) {
                    if (userRow.store_id !== undefined && userRow.store_id !== null) {
                        resolvedStoreId = userRow.store_id;
                    }
                    if (userRow.is_approved !== undefined) {
                        dbIsApproved = userRow.is_approved;
                    }
                    if (userRow.isadmin !== undefined) {
                        dbIsAdmin = userRow.isadmin;
                    }
                }
            } catch {
                // Non-blocking if secondary lookup fails
            }
        }

        const numericStoreId = Number(resolvedStoreId);
        const isRootAdmin =
            numericStoreId === 1 &&
            (dbIsAdmin === true ||
                String(dbIsAdmin).trim().toLowerCase() === 'true' ||
                user?.role === 'Admin');

        // Block unapproved users (including unapproved tenant store owners awaiting activation)
        const isPendingApproval =
            data?.status === 'PENDING_APPROVAL' ||
            (typeof data?.message === 'string' &&
                data.message.toLowerCase().includes('pending administrator approval')) ||
            (user && dbIsApproved === false && !isRootAdmin);

        if (isPendingApproval) {
            return {
                status: 'PENDING_APPROVAL',
                message:
                    data?.message ||
                    'Your account is pending administrator approval before you can access the system.',
                user: user ? { ...user, is_approved: false } : null,
            };
        }

        if (!user || !user.id || data?.success === false) {
            return {
                status: 'INVALID_CREDENTIALS',
                message:
                    data?.message ||
                    'The email or password you entered is incorrect. Please try again.',
            };
        }

        if (
            !Number.isFinite(numericStoreId) ||
            numericStoreId <= 0 ||
            numericStoreId === DEMO_STORE_ID
        ) {
            return {
                status: 'ERROR',
                message: 'This account is not linked to an active store workspace.',
            };
        }

        if (numericStoreId !== 1) {
            const { data: storeRow, error: storeErr } = await supabase
                .from('stores')
                .select('id, is_active')
                .eq('id', numericStoreId)
                .maybeSingle();

            if (storeErr || !storeRow || storeRow.is_active === false) {
                return {
                    status: 'PENDING_APPROVAL',
                    message:
                        'This store workspace is currently awaiting System Owner activation.',
                    user: { ...user, store_id: numericStoreId, is_approved: false },
                };
            }
        }

        let role = user.role || 'Staff';
        if (
            role !== 'Admin' &&
            role !== 'admin' &&
            ((typeof dbIsAdmin === 'string' &&
                    dbIsAdmin.trim().toLowerCase() === 'true') ||
                dbIsAdmin === true)
        ) {
            role = 'Admin';
        }

        if (typeof window !== 'undefined') {
            try {
                localStorage.removeItem('pos_custom_user');
                localStorage.removeItem('lastCustomer');
            } catch {
                // Ignore storage errors
            }
        }

        const finalUser = {
            ...user,
            store_id: numericStoreId,
            status: 'SUCCESS',
            role,
            isAdmin: role === 'Admin',
            isadmin: role === 'Admin',
            isDemo: false,
        };

        await logActivity({
            user: finalUser,
            action: 'LOGIN',
            entity_type: 'AUTH',
            description: `${finalUser.name || finalUser.email} signed in (${role}) for Store #${numericStoreId}`,
        });

        return finalUser;
    } catch (err) {
        return {
            status: 'ERROR',
            message: handleError(err),
        };
    }
}

export async function register({
                                   name,
                                   password,
                                   email = null,
                                   phone = null,
                                   categoryId = 2,
                                   color = '#3B82F6',
                                   isAdmin = false,
                                   isApproved = false,
                                   storeId = 1,
                               }) {
    if (useStore.getState()?.user?.isDemo || Number(storeId) === DEMO_STORE_ID) {
        throw new Error('Account registration is disabled in Demo Mode.');
    }

    if (!name || !password) {
        throw new Error('Name and password are required.');
    }
    if (String(password).length < 6) {
        throw new Error('Password must be at least 6 characters.');
    }

    const targetStoreId = Number(storeId);
    if (
        !Number.isFinite(targetStoreId) ||
        targetStoreId <= 0 ||
        targetStoreId === DEMO_STORE_ID
    ) {
        throw new Error('A valid store workspace is required for registration.');
    }

    const cleanEmail = email ? email.trim().toLowerCase() : null;
    if (cleanEmail && RESERVED_DEMO_EMAILS.has(cleanEmail)) {
        throw new Error('This email address is reserved.');
    }
    const cleanPhone = phone ? phone.trim() : null;
    const cleanName = name.trim();

    try {
        const { data, error } = await supabase.rpc('create_new_user', {
            p_name: cleanName,
            p_password: password,
            p_email: cleanEmail,
            p_phone: cleanPhone,
            p_category_id: categoryId,
            p_color: color,
            p_isadmin: Boolean(isAdmin),
            p_is_approved: Boolean(isApproved),
            p_store_id: targetStoreId,
        });

        if (error) throw error;
        if (!data || !data.success) {
            throw new Error(data?.message || 'Could not register user.');
        }

        const createdId = data.user_id || data.id || null;
        if (createdId) {
            try {
                await supabase
                    .from('users')
                    .update({
                        store_id: targetStoreId,
                        is_approved: Boolean(isApproved),
                        isadmin: Boolean(isAdmin),
                    })
                    .eq('id', createdId);
            } catch {
                // Non-blocking if already set by RPC
            }
        }

        await logActivity({
            user: {
                id: createdId,
                name: cleanName,
                email: cleanEmail,
                role: isAdmin ? 'Admin' : 'Staff',
                store_id: targetStoreId,
                isDemo: false,
            },
            action: 'CREATE',
            entity_type: 'USER',
            description: `New staff registration submitted: ${cleanName} (${cleanEmail || cleanPhone || 'No contact'}) for Store #${targetStoreId} — awaiting approval`,
        });

        return {
            success: true,
            id: createdId,
            user_id: createdId,
            message: data.message || 'Registration submitted.',
        };
    } catch (err) {
        throw new Error(handleError(err));
    }
}

export function logout() {
    return useStore.getState()?.logout?.();
}

export function handleError(error) {
    if (!error) return 'An unknown error occurred.';

    if (error.code) {
        switch (error.code) {
            case 'PGRST116':
                return 'No matching record found.';
            case 'PGRST204':
                return 'A required database field is unavailable. Please contact support.';
            case '406':
                return 'Invalid request. Please check your input and try again.';
            case '42501':
                return 'You do not have permission to perform this action.';
            default:
                return error.message || 'An unexpected database error occurred.';
        }
    }

    if (
        error.message === 'Invalid email or password.' ||
        error.message === 'Invalid credentials'
    ) {
        return 'The email or password you entered is incorrect. Please try again.';
    }

    return error.message || 'An unexpected error occurred.';
}

export const loginUser = login;
export const registerUser = register;

export default {
    login,
    logout,
    register,
    handleError,
};