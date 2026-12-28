import React from 'react';
import { render, screen } from '@testing-library/react';
import CustomerListSection from '../components/customers/CustomerListSection';
import EmployeeManagementModal from '../components/salary/EmployeeManagementModal';
import { canUserEditOrDeleteRecords } from '../utils/rolePermissions';

describe('role-based record actions', () => {
    it.each(['Staff', 'Cashier'])(
        'blocks edit and delete for the %s role regardless of assigned modules',
        (role) => {
            expect(
                canUserEditOrDeleteRecords({
                    id: 42,
                    categoryName: role,
                    allowedModules: ['customer-management', 'expenses', 'history']
                })
            ).toBe(false);
        }
    );

    it('keeps record actions available to administrators', () => {
        expect(canUserEditOrDeleteRecords({ id: 42, categoryName: 'Staff', isadmin: true })).toBe(true);
    });

    it('does not render customer edit or delete actions for Staff and Cashier roles', () => {
        render(
            <CustomerListSection
                customers={[{ id: 1, name: 'Customer One', credit_balance: 0 }]}
                isLoading={false}
                sortConfig={{ key: 'name', direction: 'asc' }}
                requestSort={jest.fn()}
                currentPage={1}
                totalPages={1}
                setCurrentPage={jest.fn()}
                isDemo={false}
                canEditDeleteRecords={false}
                onEditCustomer={jest.fn()}
                onDeleteCustomer={jest.fn()}
            />
        );

        expect(screen.queryByTitle('Edit Details')).not.toBeInTheDocument();
        expect(screen.queryByTitle('Delete Customer')).not.toBeInTheDocument();
    });

    it('does not render employee edit or delete actions when record management is restricted', () => {
        render(
            <EmployeeManagementModal
                isManageModalOpen
                setIsManageModalOpen={jest.fn()}
                handleSaveEmployee={jest.fn()}
                empFormName="Employee One"
                setEmpFormName={jest.fn()}
                empFormSalaryType="per_day"
                setEmpFormSalaryType={jest.fn()}
                empFormSalary="500"
                setEmpFormSalary={jest.fn()}
                empFormMultiplier=""
                setEmpFormMultiplier={jest.fn()}
                editingEmpId={null}
                setEditingEmpId={jest.fn()}
                isPending={false}
                isEmpLoading={false}
                employees={[{ id: 8, name: 'Employee One', default_salary: 500, salary_type: 'per_day' }]}
                canEditDeleteRecords={false}
            />
        );

        expect(screen.queryByTitle('Edit Profile')).not.toBeInTheDocument();
        expect(screen.queryByTitle('Delete Profile')).not.toBeInTheDocument();
    });
});