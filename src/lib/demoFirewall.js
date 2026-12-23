// src/lib/demoFirewall.js
import { useStore } from '../store/useStore';
import { DEMO_STORE_ID } from '../constants/demoSandboxConfig';
import { createSandboxRestResponse } from './demoRestRouter';

let lastToastTimestamp = 0;

export function isDemoSessionActive() {
    const currentUser = useStore.getState()?.user;
    return Boolean(
        currentUser?.isDemo || Number(currentUser?.store_id) === DEMO_STORE_ID
    );
}

export function notifyDemoBlocked(
    description = 'No transactions, edits, or processes are recorded in Demo Mode.'
) {
    const now = Date.now();
    if (now - lastToastTimestamp < 1200) return;
    lastToastTimestamp = now;

    const addToast = useStore.getState()?.addToast;
    if (typeof addToast === 'function') {
        setTimeout(() => {
            addToast({
                title: 'Demo Mode — Read-Only',
                description,
                variant: 'warning',
            });
        }, 0);
    }
}

function createNoopRealtimeChannel(topic) {
    const channelStub = {
        topic,
        state: 'closed',
        on() {
            return channelStub;
        },
        subscribe(callback) {
            if (typeof callback === 'function') {
                setTimeout(() => callback('CLOSED'), 0);
            }
            return channelStub;
        },
        unsubscribe() {
            return Promise.resolve('ok');
        },
        send() {
            return Promise.resolve('ok');
        },
        track() {
            return Promise.resolve('ok');
        },
        untrack() {
            return Promise.resolve('ok');
        },
    };
    return channelStub;
}

export function installDemoFirewall(supabaseClient) {
    if (typeof window === 'undefined') return;

    if (supabaseClient && !supabaseClient.__goodledgerDemoChannelGuarded__) {
        supabaseClient.__goodledgerDemoChannelGuarded__ = true;
        if (typeof supabaseClient.channel === 'function') {
            const originalChannel = supabaseClient.channel.bind(supabaseClient);
            supabaseClient.channel = (name, opts) => {
                if (isDemoSessionActive()) {
                    return createNoopRealtimeChannel(name);
                }
                return originalChannel(name, opts);
            };
        }
    }

    if (window.__GOODLEDGER_DEMO_FIREWALL_INSTALLED__) return;
    window.__GOODLEDGER_DEMO_FIREWALL_INSTALLED__ = true;

    const baseFetch = window.fetch.bind(window);
    const supabaseOrigin = (() => {
        try {
            return process.env.NEXT_PUBLIC_SUPABASE_URL
                ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
                : '';
        } catch {
            return '';
        }
    })();

    window.fetch = async (input, init = {}) => {
        const rawUrl =
            typeof input === 'string'
                ? input
                : input instanceof URL
                    ? input.toString()
                    : input?.url || '';

        const method = String(
            init?.method || (typeof input === 'object' && input?.method) || 'GET'
        ).toUpperCase();

        if (!isDemoSessionActive()) {
            return baseFetch(input, init);
        }

        let urlObj = null;
        try {
            urlObj = new URL(rawUrl, window.location.origin);
        } catch {
            return baseFetch(input, init);
        }

        const isSupabaseRequest =
            (supabaseOrigin && urlObj.origin === supabaseOrigin) ||
            urlObj.hostname.endsWith('.supabase.co') ||
            urlObj.pathname.startsWith('/rest/v1/') ||
            urlObj.pathname.startsWith('/storage/v1/') ||
            urlObj.pathname.startsWith('/functions/v1/');

        if (isSupabaseRequest) {
            if (method === 'OPTIONS') {
                return new Response(null, { status: 200 });
            }

            if (urlObj.pathname.startsWith('/rest/v1')) {
                const mergedHeaders = new Headers(
                    (typeof input === 'object' && input?.headers) || undefined
                );
                if (init?.headers) {
                    new Headers(init.headers).forEach((v, k) => mergedHeaders.set(k, v));
                }
                return createSandboxRestResponse(urlObj, method, mergedHeaders, notifyDemoBlocked);
            }

            if (method !== 'GET' && method !== 'HEAD') {
                notifyDemoBlocked('Uploads and cloud functions are disabled in Demo Mode.');
            }
            return new Response(
                JSON.stringify({
                    code: 'DEMO_READ_ONLY',
                    error: 'Demo Mode sandbox blocked external storage/function request.',
                    message: 'Demo Mode is read-only. No files or transactions are recorded.',
                }),
                {
                    status: 403,
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                }
            );
        }

        const isSameOriginApi =
            urlObj.origin === window.location.origin &&
            urlObj.pathname.startsWith('/api/');

        if (isSameOriginApi) {
            if (urlObj.pathname === '/api/version' && method === 'GET') {
                return baseFetch(input, init);
            }

            notifyDemoBlocked('Server processes, AI scans, and transactions are disabled in Demo Mode.');
            return new Response(
                JSON.stringify({
                    status: 'DEMO_BLOCKED',
                    error: 'Demo Mode is read-only. No processes or transactions are recorded.',
                    message: 'Demo Mode is read-only. No processes or transactions are recorded.',
                }),
                {
                    status: 403,
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                }
            );
        }

        return baseFetch(input, init);
    };
}

export function resetDemoEnvironment(queryClient, supabaseClient) {
    try {
        queryClient?.cancelQueries?.();
        queryClient?.clear?.();
    } catch {
        // Ignore query cache errors
    }

    try {
        supabaseClient?.removeAllChannels?.();
    } catch {
        // Ignore realtime cleanup errors
    }
}