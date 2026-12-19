// src/pages/api/admin/messages.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const adminSupabase =
    supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false },
        })
        : null;

const DEMO_MESSAGES = [
    {
        id: 'demo-msg-1',
        email: 'customer.demo@seaside.local',
        message: 'Hi Seaside WRS, do you deliver 5-gallon purified water refills to Laois on Saturdays?',
        created_at: '2026-12-14T09:15:00+08:00',
    },
    {
        id: 'demo-msg-2',
        email: 'inquiry.demo@seaside.local',
        message: 'Requesting pricing for bulk container refills and dispenser rental.',
        created_at: '2026-12-13T16:40:00+08:00',
    },
];

function isDemoRequest(req) {
    return (
        String(req?.headers?.['x-demo-mode'] || '').toLowerCase() === 'true' ||
        String(req?.query?.isDemo || '').toLowerCase() === 'true' ||
        Boolean(req?.body?.isDemo)
    );
}

async function authorizeAdmin(req) {
    const isDemo = isDemoRequest(req);
    const adminSecret = process.env.ADMIN_API_SECRET;
    const providedSecret = req?.headers?.['x-admin-secret'];

    if (adminSecret && providedSecret === adminSecret) {
        return { authorized: true, isDemo };
    }

    const rawId = String(
        req?.headers?.['x-admin-user-id'] || req?.body?.user_id || req?.body?.user?.id || ''
    ).trim();
    const numericId = /^\d+$/.test(rawId) ? Number(rawId) : null;
    const userEmail = String(
        req?.headers?.['x-admin-email'] || req?.body?.email || req?.body?.user?.email || ''
    )
        .trim()
        .toLowerCase();

    if (isDemo && numericId === null && !userEmail) {
        return { authorized: true, isDemo: true };
    }

    if (!adminSupabase) {
        return {
            authorized: false,
            status: 503,
            error: 'SUPABASE_SERVICE_ROLE_KEY is missing.',
        };
    }

    if (numericId === null && !userEmail) {
        return {
            authorized: false,
            status: 403,
            error: 'Administrator credentials required.',
        };
    }

    let query = adminSupabase.from('users').select('id, isadmin, is_approved').limit(1);
    query = numericId !== null ? query.eq('id', numericId) : query.ilike('email', userEmail);

    const { data, error } = await query.maybeSingle();
    if (error || !data) {
        return { authorized: false, status: 403, error: 'Administrator account not found.' };
    }

    const isAdmin = data.isadmin === true && data.is_approved !== false;
    if (!isAdmin) {
        return { authorized: false, status: 403, error: 'Administrator privileges required.' };
    }

    return { authorized: true, isDemo };
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store, max-age=0');

    const auth = await authorizeAdmin(req);
    if (!auth.authorized) {
        return res.status(auth.status || 403).json({ ok: false, error: auth.error });
    }

    if (auth.isDemo) {
        if (req.method === 'DELETE') {
            const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
            return res.status(200).json({ ok: true, deletedIds: ids, count: ids.length, demo: true });
        }
        const mode = String(req.query.mode || 'list').toLowerCase();
        const data = mode === 'recent' ? DEMO_MESSAGES.slice(0, 5) : DEMO_MESSAGES;
        return res.status(200).json({ ok: true, count: data.length, data });
    }

    if (!adminSupabase) {
        return res.status(503).json({ ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY is missing.' });
    }

    if (req.method === 'GET') {
        const mode = String(req.query.mode || 'list').toLowerCase();
        try {
            if (mode === 'recent') {
                const { data, error } = await adminSupabase
                    .from('contact_messages')
                    .select('id, email, message, created_at')
                    .order('created_at', { ascending: false })
                    .limit(5);
                if (error) throw error;
                return res.status(200).json({ ok: true, data: data || [] });
            }

            if (mode === 'unread_count') {
                const hours = Math.max(1, Math.min(720, Number(req.query.hours) || 48));
                const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
                const { data, error } = await adminSupabase
                    .from('contact_messages')
                    .select('id, email, message, created_at')
                    .gte('created_at', cutoff)
                    .order('created_at', { ascending: false });
                if (error) throw error;
                const list = data || [];
                return res.status(200).json({ ok: true, count: list.length, data: list });
            }

            const { data, error } = await adminSupabase
                .from('contact_messages')
                .select('id, email, message, created_at')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return res.status(200).json({ ok: true, data: data || [] });
        } catch (err) {
            return res.status(500).json({ ok: false, error: err.message || 'Failed to fetch messages.' });
        }
    }

    if (req.method === 'DELETE') {
        const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
        const ids = rawIds.filter((id) => id !== null && id !== undefined && id !== '');
        if (!ids.length) {
            return res.status(400).json({ ok: false, error: 'Message IDs are required.' });
        }

        try {
            const { data, error } = await adminSupabase
                .from('contact_messages')
                .delete()
                .in('id', ids)
                .select('id');
            if (error) throw error;
            const deletedIds = (data || []).map((r) => r.id);
            return res.status(200).json({ ok: true, deletedIds, count: deletedIds.length });
        } catch (err) {
            return res.status(500).json({ ok: false, error: err.message || 'Failed to delete messages.' });
        }
    }

    res.setHeader('Allow', ['GET', 'DELETE']);
    return res.status(405).json({ ok: false, error: `Method ${req.method} Not Allowed.` });
}