// src/hooks/useEmployees.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

export function useEmployees() {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['employees', isDemo],
        queryFn: async () => {
            if (isDemo) {
                return [
                    {
                        id: 'demo-emp-1',
                        name: 'Demo Staff (Read-Only)',
                        default_salary: 500,
                        salary_type: 'per_day',
                        container_multiplier: null,
                        is_active: true,
                    },
                ];
            }

            const { data, error } = await supabase
                .from('employees')
                .select('*')
                .eq('is_active', true)
                .order('name', { ascending: true });

            if (error) throw error;
            return data || [];
        },
    });
}

export function useManageEmployee() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async ({ action, employee }) => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Employee management is disabled.');
            }

            const currentUser = useStore.getState().user;

            if (action === 'ADD') {
                const { error } = await supabase.from('employees').insert([
                    {
                        name: employee.name,
                        default_salary: parseFloat(employee.default_salary || 0),
                        salary_type: employee.salary_type || 'per_day',
                        container_multiplier: employee.container_multiplier
                            ? parseInt(employee.container_multiplier, 10)
                            : null,
                        is_active: true,
                    },
                ]);
                if (error) throw error;

                await logActivity({
                    user: currentUser,
                    action: 'CREATE',
                    entity_type: 'EMPLOYEE',
                    description: `Added new employee: ${employee.name}`,
                });
            } else if (action === 'EDIT') {
                const { error } = await supabase
                    .from('employees')
                    .update({
                        name: employee.name,
                        default_salary: parseFloat(employee.default_salary || 0),
                        salary_type: employee.salary_type,
                        container_multiplier: employee.container_multiplier
                            ? parseInt(employee.container_multiplier, 10)
                            : null,
                    })
                    .eq('id', employee.id);
                if (error) throw error;

                await logActivity({
                    user: currentUser,
                    action: 'UPDATE',
                    entity_type: 'EMPLOYEE',
                    description: `Updated employee profile: ${employee.name}`,
                });
            } else if (action === 'DELETE') {
                const { data: empToDelete } = await supabase
                    .from('employees')
                    .select('name')
                    .eq('id', employee.id)
                    .maybeSingle();

                const { error } = await supabase.from('employees').delete().eq('id', employee.id);
                if (error) throw error;

                if (empToDelete) {
                    await logActivity({
                        user: currentUser,
                        action: 'DELETE',
                        entity_type: 'EMPLOYEE',
                        description: `Deleted employee profile: ${empToDelete.name}`,
                    });
                }
            }
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['employees'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        },
    });
}