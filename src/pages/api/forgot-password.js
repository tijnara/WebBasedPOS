// src/pages/api/forgot-password.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Prefer server-side service role key; never silently fall back to anon for admin mutations
const adminSupabase =
    supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false }
        })
        : null;

const publicSupabase =
    supabaseUrl && anonKey
        ? createClient(supabaseUrl, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false }
        })
        : null;

const PH_MOBILE_REGEX = /^\+639\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isDemoRequest(req) {
    const body = req?.body || {};
    const headerDemo = String(req?.headers?.['x-demo-mode'] || '').toLowerCase() === 'true';
    return Boolean(body.isDemo || body.demoMode || headerDemo);
}

function getManilaTimestamp() {
    const now = new Date();
    const manilaDate = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
    const manilaTime = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Manila',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
    const manilaParts = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    })
        .format(now)
        .replace(' ', 'T');

    const isoManila = new Date(`${manilaParts}+08:00`).toISOString();
    return { display: `${manilaDate}, ${manilaTime} (PHT)`, isoManila };
}

async function authorizeAdminPut(req, dbClient) {
    const adminSecret = process.env.ADMIN_API_SECRET;
    const providedSecret = req?.headers?.['x-admin-secret'];
    const authHeader = req?.headers?.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (adminSecret && providedSecret === adminSecret) {
        return { authorized: true, actorId: null, actorName: 'Admin API' };
    }

    if (!bearerToken || !dbClient) {
        return { authorized: false, status: 401, message: 'Authentication required.' };
    }

    const { data: authData, error: authErr } = await dbClient.auth.getUser(bearerToken);
    if (authErr || !authData?.user) {
        return { authorized: false, status: 401, message: 'Invalid or expired session token.' };
    }

    const email = (authData.user.email || '').toLowerCase();
    const { data: profile } = await dbClient
        .from('users')
        .select('id, name, email, isadmin, is_approved')
        .ilike('email', email)
        .maybeSingle();

    const isAdmin =
        profile &&
        profile.is_approved !== false &&
        (profile.isadmin === true || String(profile.isadmin).toLowerCase() === 'true');

    if (!isAdmin) {
        return {
            authorized: false,
            status: 403,
            message: 'Only Administrators can modify the Forgot Password receiver.'
        };
    }

    return {
        authorized: true,
        actorId: profile.id,
        actorName: profile.name || email
    };
}

async function getConfiguredReceiver(dbClient) {
    if (!dbClient) {
        return {
            userId: null,
            name: 'Administrator',
            email: process.env.FORGOT_PASSWORD_FALLBACK_EMAIL || ''
        };
    }

    const { data: cfg } = await dbClient
        .from('forgot_password_config')
        .select('receiver_user_id, receiver_name, receiver_email')
        .eq('id', 1)
        .maybeSingle();

    if (cfg?.receiver_email) {
        return {
            userId: cfg.receiver_user_id || null,
            name: cfg.receiver_name || 'Administrator',
            email: cfg.receiver_email
        };
    }

    const fallbackEmail = process.env.FORGOT_PASSWORD_FALLBACK_EMAIL || '';
    return {
        userId: null,
        name: 'Administrator',
        email: fallbackEmail
    };
}

async function saveToContactMessages(dbClient, { senderEmail, messageText, isoManila }) {
    if (!dbClient) {
        return { saved: false, error: new Error('Database client not configured.') };
    }

    const attempts = [
        {
            table: 'contact_messages',
            payload: { email: senderEmail, message: messageText, created_at: isoManila }
        },
        {
            table: 'messages',
            payload: { email: senderEmail, message: messageText, created_at: isoManila }
        }
    ];

    let lastError = null;
    for (const attempt of attempts) {
        const { error } = await dbClient.from(attempt.table).insert([attempt.payload]);
        if (!error) return { saved: true, table: attempt.table };
        lastError = error;
    }
    return { saved: false, error: lastError };
}

export default async function handler(req, res) {
    const demo = isDemoRequest(req);
    const dbClient = adminSupabase || publicSupabase;

    if (req.method === 'GET') {
        try {
            if (demo) {
                return res.status(200).json({
                    ok: true,
                    demo: true,
                    receiver: {
                        userId: null,
                        name: 'Demo Administrator',
                        email: 'admin.demo@seaside.local'
                    }
                });
            }
            const receiver = await getConfiguredReceiver(dbClient);
            return res.status(200).json({ ok: true, demo: false, receiver });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                message: err?.message || 'Failed to load receiver configuration.'
            });
        }
    }

    if (req.method === 'PUT') {
        try {
            const { receiverUserId, receiverName, receiverEmail } = req.body || {};
            const cleanEmail = String(receiverEmail || '').trim().toLowerCase();
            const cleanName = String(receiverName || 'Administrator').trim();

            if (!EMAIL_REGEX.test(cleanEmail)) {
                return res.status(400).json({
                    ok: false,
                    message: 'Please provide a valid receiver email address.'
                });
            }

            if (demo) {
                return res.status(200).json({
                    ok: true,
                    demo: true,
                    receiver: {
                        userId: receiverUserId ? Number(receiverUserId) : null,
                        name: cleanName,
                        email: cleanEmail
                    },
                    message: `[Demo Mode] Previewed receiver update to ${cleanName} (${cleanEmail}) without saving.`
                });
            }

            if (!adminSupabase) {
                return res.status(503).json({
                    ok: false,
                    message: 'Server admin configuration is missing.'
                });
            }

            const auth = await authorizeAdminPut(req, adminSupabase);
            if (!auth.authorized) {
                return res.status(auth.status).json({ ok: false, message: auth.message });
            }

            const ts = getManilaTimestamp();

            const { error: upsertErr } = await adminSupabase
                .from('forgot_password_config')
                .upsert(
                    [
                        {
                            id: 1,
                            receiver_user_id: receiverUserId ? Number(receiverUserId) : null,
                            receiver_name: cleanName,
                            receiver_email: cleanEmail,
                            updated_by: auth.actorId,
                            updated_at: ts.isoManila
                        }
                    ],
                    { onConflict: 'id' }
                );

            if (upsertErr) {
                return res.status(500).json({
                    ok: false,
                    message: upsertErr.message || 'Failed to save receiver configuration.'
                });
            }

            await adminSupabase.from('activity_logs').insert([
                {
                    user_id: auth.actorId,
                    action: 'UPDATE_FORGOT_RECEIVER',
                    entity_type: 'SETTINGS',
                    description: `${auth.actorName} changed Forgot Password receiver to ${cleanName} (${cleanEmail})`
                }
            ]);

            return res.status(200).json({
                ok: true,
                demo: false,
                receiver: {
                    userId: receiverUserId ? Number(receiverUserId) : null,
                    name: cleanName,
                    email: cleanEmail
                },
                message: `Forgot Password receiver updated to ${cleanName} (${cleanEmail}).`
            });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                message: err?.message || 'Unexpected error updating receiver.'
            });
        }
    }

    if (req.method === 'POST') {
        try {
            const { requesterEmail, requesterPhone, notes } = req.body || {};
            const cleanRequester = String(requesterEmail || '').trim().toLowerCase();
            const cleanPhone = String(requesterPhone || '').trim();
            const cleanNotes = String(notes || '').trim().slice(0, 500);

            if (!EMAIL_REGEX.test(cleanRequester)) {
                return res.status(400).json({
                    ok: false,
                    message: 'Please enter a valid account email address.'
                });
            }

            if (!PH_MOBILE_REGEX.test(cleanPhone)) {
                return res.status(400).json({
                    ok: false,
                    message: 'Invalid phone number. Use Philippine format +639XXXXXXXXX (numbers only).'
                });
            }

            if (demo) {
                return res.status(200).json({
                    ok: true,
                    demo: true,
                    savedToMessages: false,
                    emailSent: false,
                    recipient: 'admin.demo@seaside.local',
                    message: `[Demo Mode] Simulated password reset request for ${cleanRequester} without sending emails or writing database records.`
                });
            }

            const receiver = await getConfiguredReceiver(adminSupabase || publicSupabase);
            const targetRecipient = receiver.email;

            const ts = getManilaTimestamp();
            const inboxMessage = [
                '[FORGOT PASSWORD REQUEST]',
                `Account: ${cleanRequester}`,
                `Phone: ${cleanPhone}`,
                cleanNotes ? `Note: ${cleanNotes}` : null
            ]
                .filter(Boolean)
                .join(' | ');

            const inboxResult = await saveToContactMessages(adminSupabase || publicSupabase, {
                senderEmail: cleanRequester,
                messageText: inboxMessage,
                isoManila: ts.isoManila
            });

            if (adminSupabase) {
                await adminSupabase.from('activity_logs').insert([
                    {
                        user_id: receiver.userId || null,
                        action: 'FORGOT_PASSWORD_REQUEST',
                        entity_type: 'AUTH',
                        description: `Password reset requested by ${cleanRequester} (${cleanPhone})`
                    }
                ]);
            }

            let emailSent = false;
            if (process.env.RESEND_API_KEY && EMAIL_REGEX.test(targetRecipient)) {
                const fromAddress =
                    process.env.RESEND_FROM_EMAIL || 'Seaside POS <onboarding@resend.dev>';
                const subject = `Seaside POS Password Reset Request — ${cleanRequester}`;
                const emailBody = [
                    `Hello ${receiver.name},`,
                    '',
                    'A password reset request was submitted on Seaside POS and logged to Contact Messages.',
                    `Requester Email: ${cleanRequester}`,
                    `Phone Number: ${cleanPhone}`,
                    `Requested At: ${ts.display}`,
                    cleanNotes ? `Notes: ${cleanNotes}` : ''
                ]
                    .filter(Boolean)
                    .join('\n');

                const emailRes = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        from: fromAddress,
                        to: [targetRecipient],
                        reply_to: cleanRequester,
                        subject,
                        text: emailBody
                    })
                });
                emailSent = emailRes.ok;
            }

            if (!inboxResult.saved && !emailSent) {
                return res.status(500).json({
                    ok: false,
                    message:
                        inboxResult.error?.message ||
                        'Could not save request to Contact Messages. Check table permissions.'
                });
            }

            return res.status(200).json({
                ok: true,
                demo: false,
                savedToMessages: inboxResult.saved,
                emailSent,
                message: 'Password reset request recorded and forwarded to the administrator.'
            });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                message: err?.message || 'Unexpected error processing forgot password request.'
            });
        }
    }

    return res.status(405).json({ ok: false, message: 'Method not allowed.' });
}