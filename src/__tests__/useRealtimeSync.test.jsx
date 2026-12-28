import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

jest.mock('../lib/supabaseClient', () => ({
    supabase: {
        channel: jest.fn(),
        removeChannel: jest.fn()
    }
}));

jest.mock('../store/useStore', () => ({
    useStore: jest.fn()
}));

describe('useRealtimeSync', () => {
    let channel;
    let changeHandler;
    let statusHandler;

    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        changeHandler = null;
        statusHandler = null;
        channel = {
            on: jest.fn((event, filter, handler) => {
                changeHandler = handler;
                return channel;
            }),
            subscribe: jest.fn((handler) => {
                statusHandler = handler;
                return channel;
            })
        };
        supabase.channel.mockReturnValue(channel);
        useStore.mockImplementation((selector) =>
            selector({ user: { id: 12, isDemo: false } })
        );
    });

    afterEach(() => {
        jest.runOnlyPendingTimers();
        jest.useRealTimers();
    });

    const renderSyncHook = (queryClient) => {
        const wrapper = ({ children }) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        );
        return renderHook(() => useRealtimeSync(), { wrapper });
    };

    it('invalidates active queries for new tables and coalesces event bursts', () => {
        const queryClient = new QueryClient();
        const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
        renderSyncHook(queryClient);

        act(() => {
            changeHandler({ table: 'new_process_records' });
            changeHandler({ table: 'new_process_records' });
            jest.advanceTimersByTime(350);
        });

        expect(invalidateQueries).toHaveBeenCalledTimes(1);
        expect(invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
    });

    it('refreshes active queries after the realtime channel reconnects', () => {
        const queryClient = new QueryClient();
        const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
        renderSyncHook(queryClient);

        act(() => {
            statusHandler('SUBSCRIBED');
            jest.advanceTimersByTime(350);
        });

        expect(invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
    });
});