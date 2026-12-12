// src/hooks/useEmployees.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const DEMO_STORE_ID = 900001;

const DEMO_EMPLOYEES = [
    {
        id: 9401,
        store_id: DEMO_STORE_ID,
        name: 'Demo Station Cashier (Demo)',
        default_salary: 550,
        salary_type: 'per_day',
        container_multiplier: null,
        is_active: true,
    },
    {
        id: 9402,
        store_id: DEMO_STORE_ID,
        name: 'Sample Delivery Rider (Demo)',
        default_salary: 450,
        salary_type: 'per_container',
        container_multiplier: 3,
        is_active: true,
    },
];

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

export function useEmployees(storeId = undefined) {
    const isDemo = Boolean(useStore((s) => s.user?.isDemo));
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId, isDemo);

    return useQuery({
        queryKey: [
            'employees',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) return DEMO_EMPLOYEES;
            if (!targetStoreId) return [];

            const { data, error } = await supabase
                .from('employees')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('is_active', true)
                .order('name', { ascending: true });

            if (error) throw error;
            return data || [];
        },
    });
}

export function useManageEmployee() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ action, employee }) => {
            const currentUser = useStore.getState().user;
            if (
                !currentUser ||
                currentUser.isDemo ||
                Number(currentUser.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(currentUser)
            ) {
                throw new Error(
                    'Only store administrators can manage employees (disabled in Demo Mode).'
                );
            }

            const storeId = resolveStoreId(undefined, currentUser?.store_id, false);
            if (!storeId) throw new Error('A valid store_id is required.');

            if (action === 'ADD') {
                const cleanName = String(employee?.name || '').trim();
                if (!cleanName) throw new Error('Employee name is required.');

                const { error } = await supabase.from('employees').insert([
                    {
                        store_id: storeId,
                        name: cleanName,
                        default_salary: Math.max(0, parseFloat(employee.default_salary || 0) || 0),
                        salary_type: employee.salary_type || 'per_day',
                        container_multiplier: employee.container_multiplier
                            ? parseInt(employee.container_multiplier, 10)
                            : null,
                        is_active: true,
                    },
                ]);
                if (error) throw error;

                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'CREATE',
                    entity_type: 'EMPLOYEE',
                    description: `Added new employee: ${cleanName}`,
                });
            } else if (action === 'EDIT') {
                const cleanName = String(employee?.name || '').trim();
                if (!employee?.id || !cleanName) {
                    throw new Error('Employee ID and name are required.');
                }

                const { error } = await supabase
                    .from('employees')
                    .update({
                        name: cleanName,
                        default_salary: Math.max(0, parseFloat(employee.default_salary || 0) || 0),
                        salary_type: employee.salary_type,
                        container_multiplier: employee.container_multiplier
                            ? parseInt(employee.container_multiplier, 10)
                            : null,
                    })
                    .eq('id', employee.id)
                    .eq('store_id', storeId);
                if (error) throw error;

                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'EMPLOYEE',
                    description: `Updated employee profile: ${cleanName}`,
                });
            } else if (action === 'DELETE') {
                if (!employee?.id) throw new Error('Employee ID is required.');

                const { data: empToDelete } = await supabase
                    .from('employees')
                    .select('name')
                    .eq('id', employee.id)
                    .eq('store_id', storeId)
                    .maybeSingle();

                const { error } = await supabase
                    .from('employees')
                    .delete()
                    .eq('id', employee.id)
                    .eq('store_id', storeId);
                if (error) throw error;

                if (empToDelete) {
                    await logActivity({
                        user: { ...currentUser, store_id: storeId },
                        action: 'DELETE',
                        entity_type: 'EMPLOYEE',
                        description: `Deleted employee profile: ${empToDelete.name}`,
                    });
                }
            }
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['employees'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}