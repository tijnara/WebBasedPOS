import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import UserManagementPage from '../components/pages/UserManagementPage';

jest.mock('@tanstack/react-query', () => ({
    useQuery: () => ({ data: {}, isLoading: false }),
    useQueryClient: () => ({ invalidateQueries: jest.fn() })
}));

jest.mock('../store/useStore', () => ({
    useStore: (selector) =>
        selector({
            user: { id: 1, isadmin: true, isDemo: false },
            addToast: jest.fn()
        })
}));

jest.mock('../hooks/useUserMutations', () => ({
    useUsers: () => ({ data: { users: [], totalPages: 1 }, isLoading: false }),
    useUserCategories: () => ({ data: [{ id: 2, name: 'Staff', is_admin: false }] }),
    useCreateUser: () => ({ mutateAsync: jest.fn(), isPending: false }),
    useUpdateUser: () => ({ mutateAsync: jest.fn(), isPending: false }),
    useDeleteUser: () => ({ mutateAsync: jest.fn(), isPending: false }),
    useCreateUserCategory: () => ({ mutateAsync: jest.fn(), isPending: false })
}));

jest.mock('../components/admin/UserListView', () => {
    const React = require('react');

    return function MockUserListView({ onEditUser }) {
        return React.createElement(
            'button',
            {
                type: 'button',
                onClick: () =>
                    onEditUser({
                        id: 42,
                        name: 'Staff User',
                        email: 'staff@example.com',
                        categoryId: 2,
                        color: '#3B82F6',
                        isAdmin: false,
                        allowedModules: ['dashboard']
                    })
            },
            'Edit staff user'
        );
    };
});

jest.mock('../components/admin/ForgotReceiverSettingsCard', () => () => null);
jest.mock('../components/admin/UserManagementTour', () => () => null);
jest.mock('../components/admin/UserKpiStrip', () => () => null);
jest.mock('../components/admin/UserFiltersBar', () => () => null);
jest.mock('../components/admin/UserDetailsModal', () => () => null);

describe('User Management allowed process selection', () => {
    it('toggles a user permission and its selected card highlight', () => {
        render(<UserManagementPage />);

        fireEvent.click(screen.getByRole('button', { name: 'Edit staff user' }));

        const dashboardPermission = screen.getByRole('checkbox', { name: /Dashboard/ });
        const permissionCard = dashboardPermission.closest('label');

        expect(dashboardPermission).toBeChecked();
        expect(permissionCard.className).toContain('bg-lime-50/70');

        fireEvent.click(dashboardPermission);

        expect(dashboardPermission).not.toBeChecked();
        expect(permissionCard.className).not.toContain('bg-lime-50/70');
    });
});