// src/hooks/useEmployees.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function useEmployees(storeId = undefined) {
    const isDemo = useStore(s => s.user?.isDemo);
    const userStoreId = useStore(s => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['employees', targetStoreId ?? 'unresolved', isDemo],
        enabled: !isDemo && targetStoreId !== null,
        queryFn: async () => {
            if (isDemo || !targetStoreId) return [];
            const { data, error } = await supabase
                .from('employees')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('is_active', true)
                .order('name', { ascending: true });

            if (error) throw error;
            return data || [];
        }
    });
}

export function useManageEmployee() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ action, employee }) => {
            const currentUser = useStore.getState().user;
            if (!currentUser || currentUser.isDemo || !isSameStoreAdmin(currentUser)) {
                throw new Error('Only store administrators can manage employees.');
            }
            const storeId = resolveStoreId(undefined, currentUser?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            if (action === 'ADD') {
                const { error } = await supabase.from('employees').insert([{
                    store_id: storeId,
                    name: employee.name,
                    default_salary: parseFloat(employee.default_salary || 0),
                    salary_type: employee.salary_type || 'per_day',
                    container_multiplier: employee.container_multiplier ? parseInt(employee.container_multiplier) : null,
                    is_active: true
                }]);
                if (error) throw error;

                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'CREATE',
                    entity_type: 'EMPLOYEE',
                    description: `Added new employee: ${employee.name}`
                });
            }
            else if (action === 'EDIT') {
                const { error } = await supabase.from('employees')
                    .update({
                        name: employee.name,
                        default_salary: parseFloat(employee.default_salary || 0),
                        salary_type: employee.salary_type,
                        container_multiplier: employee.container_multiplier ? parseInt(employee.container_multiplier) : null
                    })
                    .eq('id', employee.id)
                    .eq('store_id', storeId);
                if (error) throw error;

                await logActivity({
                    user: { ...currentUser, store_id: storeId },
                    action: 'UPDATE',
                    entity_type: 'EMPLOYEE',
                    description: `Updated employee profile: ${employee.name}`
                });
            }
            else if (action === 'DELETE') {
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
                        description: `Deleted employee profile: ${empToDelete.name}`
                    });
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
    });
}