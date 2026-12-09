// src/pages/api/store-lifecycle-email.js
import { supabase } from '../../lib/supabaseClient';

async function getConsoleNotificationEmails() {
    try {
        const { data, error } = await supabase
            .from('owner_notification_emails')
            .select('id, label, email, is_active')
            .eq('store_id', 1)
            .eq('is_active', true)
            .order('id', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
            return data.map((r) => String(r.email || '').trim().toLowerCase()).filter(Boolean);
        }
    } catch {
        // Fallback if table is not created yet
    }
    return ['aranjitarchita@gmail.com'];
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method Not Allowed' });
    }

    const {
        type,
        ownerEmail,
        ownerName = '',
        storeName = '',
        storeId = '',
        slug = '',
        loginUrl = '',
    } = req.body || {};

    const cleanOwnerEmail = String(ownerEmail || '').trim().toLowerCase();
    if (!cleanOwnerEmail) {
        return res.status(400).json({ message: 'Owner email is required.' });
    }

    const consoleEmails = await getConsoleNotificationEmails();
    const primaryConsoleEmail = consoleEmails[0] || 'aranjitarchita@gmail.com';
    const cleanStoreName = String(storeName || 'Your Store').trim();
    const cleanSlug = String(slug || '').trim();
    const resolvedLoginUrl =
        String(loginUrl || '').trim() ||
        (cleanSlug ? `/?store=${encodeURIComponent(cleanSlug)}` : '/');

    let subject = '';
    let bodyMessage = '';

    if (type === 'STORE_APPROVED') {
        subject = `GoodLedger Store Approved: ${cleanStoreName} (#${storeId || ''})`;
        bodyMessage = [
            `Hello ${ownerName || 'Store Owner'},`,
            '',
            `Good news — your request for "${cleanStoreName}"${storeId ? ` (Store #${storeId})` : ''} has been APPROVED and activated on GoodLedger.`,
            `You can now sign in with your registered owner account and begin using your workspace.`,
            `Store Login Link: ${resolvedLoginUrl}`,
            '',
            `Support / Console Contact: ${primaryConsoleEmail}`,
        ].join('\n');
    } else {
        subject = `GoodLedger Registration Received: ${cleanStoreName} — Approval in Less Than 24 Hours`;
        bodyMessage = [
            `Hello ${ownerName || 'Store Owner'},`,
            '',
            `Thank you for registering "${cleanStoreName}"${storeId ? ` (Reference ID #${storeId})` : ''} on GoodLedger.`,
            `Your registration is currently pending review. Approval takes less than 24 hours.`,
            `Once approved and activated, you can sign in using your reserved store link: ${resolvedLoginUrl}`,
            '',
            `Support / Console Contact: ${primaryConsoleEmail}`,
        ].join('\n');
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'GoodLedger <onboarding@resend.dev>';

    if (!resendApiKey) {
        console.warn('RESEND_API_KEY is not set; skipping email dispatch.');
        return res.status(200).json({
            ok: true,
            emailed: false,
            message: 'Lifecycle event recorded; set RESEND_API_KEY to send emails.',
        });
    }

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
                from: fromEmail,
                to: [cleanOwnerEmail],
                reply_to: primaryConsoleEmail,
                subject,
                text: bodyMessage,
            }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
            console.warn('Resend API error:', response.status, payload);
            return res.status(200).json({
                ok: true,
                emailed: false,
                upstreamStatus: response.status,
                message: payload?.message || 'Lifecycle event recorded; email provider rejected send.',
            });
        }

        return res.status(200).json({
            ok: true,
            emailed: true,
            id: payload?.id || null,
            message: 'Lifecycle email dispatched via Resend.',
        });
    } catch (err) {
        console.warn('Store lifecycle email warning:', err?.message || err);
        return res.status(200).json({
            ok: true,
            emailed: false,
            message: 'Lifecycle event recorded; email dispatch skipped due to network error.',
        });
    }
}