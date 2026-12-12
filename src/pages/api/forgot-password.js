// src/pages/api/forgot-password.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
});

const DEMO_STORE_ID = 900001;
const RESERVED_DEMO_EMAILS = new Set(['demo@gmail.com', 'demo@goodledger.app']);
const PH_MOBILE_REGEX = /^\+639\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeSqlLikeExact(raw) {
    return String(raw || '').replace(/[%_\\]/g, '\\$&');
}

function maskEmailAddress(rawEmail) {
    const clean = String(rawEmail || '').trim();
    const atIdx = clean.indexOf('@');
    if (atIdx <= 1) return 'Administrator';
    const local = clean.slice(0, atIdx);
    const domain = clean.slice(atIdx + 1);
    const maskedLocal = `${local[0]}${'*'.repeat(Math.min(4, Math.max(2, local.length - 2)))}${local.slice(-1)}`;
    return `${maskedLocal}@${domain}`;
}

function resolveStoreId(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 && parsed !== DEMO_STORE_ID
        ? parsed
        : null;
}

function getManilaTimestamp() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).formatToParts(now);

    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    const ymd = `${get('year')}-${get('month')}-${get('day')}`;
    const isoManila = new Date(
        `${ymd}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
    ).toISOString();

    const manilaTime12 = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Manila',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });

    return { display: `${ymd}, ${manilaTime12} (PHT)`, isoManila };
}

async function getConfiguredReceiver(targetStoreId = 1) {
    // For tenant stores (> 1), route password reset requests to that store's own approved Admin if available
    if (targetStoreId && targetStoreId > 1) {
        const { data: storeAdmin } = await supabase
            .from('users')
            .select('id, name, email')
            .eq('store_id', targetStoreId)
            .eq('isadmin', true)
            .eq('is_approved', true)
            .order('id', { ascending: true })
            .limit(1)
            .maybeSingle();

        if (storeAdmin?.email) {
            return {
                userId: storeAdmin.id,
                name: storeAdmin.name || 'Store Administrator',
                email: storeAdmin.email.trim().toLowerCase(),
            };
        }
    }

    const { data: cfg } = await supabase
        .from('forgot_password_config')
        .select('receiver_user_id, receiver_name, receiver_email')
        .eq('id', 1)
        .maybeSingle();

    if (cfg?.receiver_email) {
        return {
            userId: cfg.receiver_user_id || 1,
            name: cfg.receiver_name || 'System Administrator',
            email: cfg.receiver_email.trim().toLowerCase(),
        };
    }

    const { data: adminUser } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('store_id', 1)
        .eq('isadmin', true)
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle();

    return {
        userId: adminUser?.id || 1,
        name: adminUser?.name || 'System Administrator',
        email: (
            adminUser?.email ||
            process.env.CONSOLE_ALERT_EMAIL ||
            process.env.SMTP_USER ||
            ''
        )
            .trim()
            .toLowerCase(),
    };
}

async function saveToContactMessages({
                                         senderEmail,
                                         messageText,
                                         isoManila,
                                         storeId,
                                     }) {
    const targetStoreId = resolveStoreId(storeId) ?? 1;
    const attempts = [
        {
            table: 'contact_messages',
            payload: {
                store_id: targetStoreId,
                email: senderEmail,
                message: messageText,
                created_at: isoManila,
            },
        },
        {
            table: 'contact_messages',
            payload: {
                store_id: targetStoreId,
                sender_email: senderEmail,
                message: messageText,
                created_at: isoManila,
            },
        },
        {
            table: 'messages',
            payload: {
                store_id: targetStoreId,
                email: senderEmail,
                message: messageText,
                created_at: isoManila,
            },
        },
        {
            table: 'messages',
            payload: {
                store_id: targetStoreId,
                sender_email: senderEmail,
                message: messageText,
                created_at: isoManila,
            },
        },
    ];

    let lastError = null;
    for (const attempt of attempts) {
        const { error } = await supabase
            .from(attempt.table)
            .insert([attempt.payload]);
        if (!error) return { saved: true, table: attempt.table };
        lastError = error;
    }
    return { saved: false, error: lastError };
}

export default async function handler(req, res) {
    if (req.method === 'GET') {
        try {
            const receiver = await getConfiguredReceiver(1);
            // Return masked receiver info publicly so raw admin emails/user IDs are never leaked
            return res.status(200).json({
                ok: true,
                receiver: {
                    userId: receiver.userId,
                    name: receiver.name || 'System Administrator',
                    email: maskEmailAddress(receiver.email),
                },
            });
        } catch {
            return res.status(500).json({
                ok: false,
                message: 'Failed to load receiver configuration.',
            });
        }
    }

    if (req.method === 'PUT') {
        try {
            const {
                actorUserId,
                actorEmail,
                receiverUserId,
                receiverName,
                receiverEmail,
                isDemo,
                storeId,
            } = req.body || {};

            if (isDemo === true || Number(storeId) === DEMO_STORE_ID) {
                return res.status(403).json({
                    ok: false,
                    message: 'Demo Mode is read-only.',
                });
            }

            const numericActorId = Number(actorUserId);
            if (!Number.isFinite(numericActorId) || numericActorId <= 0) {
                return res
                    .status(401)
                    .json({ ok: false, message: 'Authentication required.' });
            }

            const { data: actor, error: actorErr } = await supabase
                .from('users')
                .select('id, store_id, name, email, isadmin, is_approved')
                .eq('id', numericActorId)
                .maybeSingle();

            const isActorSystemOwnerAdmin =
                actor &&
                Number(actor.store_id) === 1 &&
                actor.is_approved !== false &&
                (actor.isadmin === true ||
                    String(actor.isadmin).toLowerCase() === 'true') &&
                (!actorEmail ||
                    String(actor.email || '').trim().toLowerCase() ===
                    String(actorEmail).trim().toLowerCase());

            if (actorErr || !isActorSystemOwnerAdmin) {
                return res.status(403).json({
                    ok: false,
                    message:
                        'Only System Owner Administrators can modify the Forgot Password receiver.',
                });
            }

            const cleanEmail = String(receiverEmail || '').trim().toLowerCase();
            const cleanName = String(receiverName || 'Administrator').trim();

            if (
                !cleanEmail ||
                !EMAIL_REGEX.test(cleanEmail) ||
                RESERVED_DEMO_EMAILS.has(cleanEmail)
            ) {
                return res.status(400).json({
                    ok: false,
                    message: 'Please provide a valid administrator email address.',
                });
            }

            // Prevent unauthenticated hijacking: target receiverEmail must belong to an approved Store #1 admin or verified console alert list
            const [verifiedAdminRes, verifiedConsoleEmailRes] = await Promise.all([
                supabase
                    .from('users')
                    .select('id, name, email')
                    .eq('store_id', 1)
                    .eq('isadmin', true)
                    .eq('is_approved', true)
                    .ilike('email', escapeSqlLikeExact(cleanEmail))
                    .maybeSingle(),
                supabase
                    .from('owner_notification_emails')
                    .select('id, email')
                    .eq('store_id', 1)
                    .eq('is_active', true)
                    .ilike('email', escapeSqlLikeExact(cleanEmail))
                    .maybeSingle(),
            ]);

            if (!verifiedAdminRes.data && !verifiedConsoleEmailRes.data) {
                return res.status(403).json({
                    ok: false,
                    message:
                        'Receiver email must belong to an approved Store #1 Administrator or active Owner Console notification email.',
                });
            }

            const ts = getManilaTimestamp();
            const resolvedReceiverId =
                verifiedAdminRes.data?.id ||
                (receiverUserId ? Number(receiverUserId) : null);

            const { error: upsertErr } = await supabase
                .from('forgot_password_config')
                .upsert(
                    [
                        {
                            id: 1,
                            receiver_user_id: resolvedReceiverId,
                            receiver_name: cleanName,
                            receiver_email: cleanEmail,
                            updated_by: actor.id,
                            updated_at: ts.isoManila,
                        },
                    ],
                    { onConflict: 'id' }
                );

            if (upsertErr) {
                return res.status(500).json({
                    ok: false,
                    message: 'Failed to save receiver configuration.',
                });
            }

            await supabase.from('activity_logs').insert([
                {
                    store_id: 1,
                    user_id: actor.id,
                    user_name: actor.name || 'System Owner',
                    user_role: 'Admin',
                    action: 'UPDATE_FORGOT_RECEIVER',
                    entity_type: 'SETTINGS',
                    description: `${actor.name} changed Forgot Password receiver to ${cleanName} (${cleanEmail})`,
                    created_at: ts.isoManila,
                },
            ]);

            return res.status(200).json({
                ok: true,
                receiver: {
                    userId: resolvedReceiverId,
                    name: cleanName,
                    email: cleanEmail,
                },
                message: `Forgot Password receiver updated to ${cleanName}.`,
            });
        } catch {
            return res.status(500).json({
                ok: false,
                message: 'Unexpected error updating receiver.',
            });
        }
    }

    if (req.method === 'POST') {
        try {
            const {
                requesterEmail,
                requesterPhone,
                notes,
                storeId,
                isDemo,
            } = req.body || {};

            const cleanRequester = String(requesterEmail || '')
                .trim()
                .toLowerCase();
            const cleanPhone = String(requesterPhone || '').trim();

            if (
                isDemo === true ||
                Number(storeId) === DEMO_STORE_ID ||
                RESERVED_DEMO_EMAILS.has(cleanRequester)
            ) {
                return res.status(403).json({
                    ok: false,
                    message:
                        'Demo Mode is read-only. Password reset requests are disabled for demo accounts.',
                });
            }

            if (!cleanRequester || !EMAIL_REGEX.test(cleanRequester)) {
                return res.status(400).json({
                    ok: false,
                    message: 'Please enter a valid account email address.',
                });
            }

            if (!cleanPhone) {
                return res.status(400).json({
                    ok: false,
                    message: 'Phone number is required and cannot be empty.',
                });
            }

            if (!PH_MOBILE_REGEX.test(cleanPhone)) {
                return res.status(400).json({
                    ok: false,
                    message:
                        'Invalid phone number. Use Philippine format +639XXXXXXXXX (numbers only).',
                });
            }

            const { data: matchedUser } = await supabase
                .from('users')
                .select('id, store_id, name, email, phone, isadmin')
                .ilike('email', escapeSqlLikeExact(cleanRequester))
                .maybeSingle();

            const targetStoreId =
                resolveStoreId(matchedUser?.store_id) ??
                resolveStoreId(storeId) ??
                1;

            const receiver = await getConfiguredReceiver(targetStoreId);
            const targetRecipient = receiver.email;
            const ts = getManilaTimestamp();
            const cleanNotes = String(notes || '').trim().slice(0, 500);

            const matchedLabel = matchedUser
                ? `${matchedUser.name} (User ID #${matchedUser.id}, Store #${matchedUser.store_id ?? targetStoreId})`
                : 'Unverified / Staff Account';

            const inboxMessage = [
                '[FORGOT PASSWORD REQUEST]',
                `Account: ${cleanRequester} (${matchedLabel})`,
                `Phone: ${cleanPhone}`,
                `Assigned Receiver: ${receiver.name}`,
                cleanNotes ? `Note: ${cleanNotes}` : null,
            ]
                .filter(Boolean)
                .join(' | ');

            const inboxResult = await saveToContactMessages({
                senderEmail: cleanRequester,
                messageText: inboxMessage,
                isoManila: ts.isoManila,
                storeId: targetStoreId,
            });

            await supabase.from('activity_logs').insert([
                {
                    store_id: targetStoreId,
                    user_id: matchedUser?.id || receiver.userId || null,
                    user_name: matchedUser?.name || cleanRequester,
                    action: 'FORGOT_PASSWORD_REQUEST',
                    entity_type: 'AUTH',
                    description: `Password reset requested by ${cleanRequester} (${cleanPhone}) for Store #${targetStoreId}`,
                    created_at: ts.isoManila,
                },
            ]);

            let emailSent = false;
            if (
                process.env.RESEND_API_KEY &&
                targetRecipient &&
                EMAIL_REGEX.test(targetRecipient)
            ) {
                const fromAddress =
                    process.env.RESEND_FROM_EMAIL ||
                    'GoodLedger <onboarding@resend.dev>';
                const subject = `GoodLedger Password Reset Request — ${cleanRequester}`;
                const emailBody = [
                    `Hello ${receiver.name},`,
                    '',
                    'A password reset request was submitted on GoodLedger and logged to Contact Messages.',
                    `Requester Email: ${cleanRequester}`,
                    `Phone Number: ${cleanPhone}`,
                    `Matched User: ${matchedLabel}`,
                    `Store ID: ${targetStoreId}`,
                    `Requested At: ${ts.display}`,
                    cleanNotes ? `Notes: ${cleanNotes}` : '',
                ]
                    .filter(Boolean)
                    .join('\n');

                const emailRes = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        from: fromAddress,
                        to: [targetRecipient],
                        reply_to: cleanRequester,
                        subject,
                        text: emailBody,
                    }),
                });
                emailSent = emailRes.ok;
            }

            if (!inboxResult.saved && !emailSent) {
                return res.status(500).json({
                    ok: false,
                    message:
                        'Could not record password reset request right now. Please contact your administrator.',
                });
            }

            // Do not leak raw administrator email addresses to unauthenticated callers
            return res.status(200).json({
                ok: true,
                savedToMessages: inboxResult.saved,
                emailSent,
                recipient: maskEmailAddress(targetRecipient),
                message: `Password reset request sent to ${receiver.name} and recorded in Contact Messages.`,
            });
        } catch {
            return res.status(500).json({
                ok: false,
                message: 'Unexpected error processing forgot password request.',
            });
        }
    }

    return res.status(405).json({ ok: false, message: 'Method not allowed.' });
}