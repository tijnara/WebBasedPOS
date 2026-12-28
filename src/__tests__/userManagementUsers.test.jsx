import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUsers } from '../hooks/useUserMutations';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

jest.mock('../lib/supabaseClient', () => ({
    supabase: {
        from: jest.fn()
    }
}));

jest.mock('../store/useStore', () => ({
    useStore: jest.fn()
}));

jest.mock('../hooks/useActivityLogs', () => ({
    logActivity: jest.fn()
}));

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false
            }
        }
    });
    return ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

const createUsersQuery = () => {
    let columns = '';
    const filters = [];

    const query = {
        select: jest.fn((value) => {
            columns = value;
            return query;
        }),
        order: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        eq: jest.fn((column, value) => {
            filters.push(`${column}.${value}`);
            return query;
        }),
        or: jest.fn((value) => {
            filters.push(value);
            return query;
        }),
        then: (resolve, reject) =>
            Promise.resolve(
                columns.includes('store_id') || filters.some((filter) => filter.includes('store_id'))
                    ? { data: null, count: null, error: { message: 'column users.store_id does not exist' } }
                    : {
                          data: [
                              {
                                  id: 2,
                                  name: 'Shared Staff',
                                  email: 'shared@example.com',
                                  category_id: null,
                                  isadmin: false,
                                  is_approved: true,
                                  allowed_modules: null
                              }
                          ],
                          count: 1,
                          error: null
                      }
            ).then(resolve, reject)
    };
    return query;
};

describe('useUsers schema compatibility', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useStore.mockImplementation((selector) =>
            selector({ user: { id: 1, isadmin: true, isDemo: false, store_id: 7 } })
        );
    });

    it('returns users when the table has no store_id column', async () => {
        const query = createUsersQuery();
        supabase.from.mockReturnValue(query);

        const { result } = renderHook(() => useUsers(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));

        expect(query.select.mock.calls[0][0]).not.toContain('store_id');
        expect(query.or).not.toHaveBeenCalledWith(expect.stringContaining('store_id'));
        expect(result.current.data.users).toHaveLength(1);
    });

    it('searches users by name, email, and phone without a store filter', async () => {
        const query = createUsersQuery();
        supabase.from.mockReturnValue(query);

        const { result } = renderHook(() => useUsers({ searchTerm: 'anna' }), {
            wrapper: createWrapper()
        });

        await waitFor(() => expect(result.current.isSuccess).toBe(true));

        expect(query.or).toHaveBeenCalledWith(
            'name.ilike.%anna%,email.ilike.%anna%,phone.ilike.%anna%'
        );
        expect(query.select.mock.calls[0][0]).not.toContain('store_id');
    });
});