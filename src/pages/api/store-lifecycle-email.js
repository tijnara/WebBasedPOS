// src/pages/api/store-lifecycle-email.js
import nodemailer from 'nodemailer';
import { supabase } from '../../lib/supabaseClient';

const DEMO_STORE_ID = 900001;
const RESERVED_DEMO_EMAILS = new Set(['demo@gmail.com', 'demo@goodledger.app']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getConsoleNotificationEmails() {
    try {
        const { data, error } = await supabase
            .from('owner_notification_emails')
            .select('id, label, email, is_active')
            .eq('store_id', 1)
            .eq('is_active', true)
            .order('id', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
            const list = data
                .map((r) => String(r.email || '').trim().toLowerCase())
                .filter((e) => EMAIL_REGEX.test(e));
            if (list.length > 0) return list;
        }
    } catch {
        // Fallback if table is not created yet
    }

    const envFallback = (
        process.env.CONSOLE_ALERT_EMAIL ||
        process.env.SMTP_USER ||
        ''
    )
        .trim()
        .toLowerCase();
    return envFallback ? [envFallback] : [];
}

function buildTrustedStoreLoginUrl(req, dbSlug) {
    const cleanSlug = String(dbSlug || '').trim();
    const protoHeader = String(req.headers['x-forwarded-proto'] || '')
        .split(',')[0]
        .trim();
    const hostHeader = String(
        req.headers['x-forwarded-host'] || req.headers.host || ''
    )
        .split(',')[0]
        .trim();

    const protocol =
        protoHeader === 'http' || protoHeader === 'https'
            ? protoHeader
            : hostHeader.startsWith('localhost') || hostHeader.startsWith('127.')
                ? 'http'
                : 'https';

    const baseOrigin = hostHeader
        ? `${protocol}://${hostHeader}`
        : process.env.NEXT_PUBLIC_SITE_URL || 'https://goodledger.vercel.app';

    return cleanSlug
        ? `${baseOrigin}/?store=${encodeURIComponent(cleanSlug)}`
        : `${baseOrigin}/`;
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
        isDemo = false,
    } = req.body || {};

    const numericStoreId = Number(storeId);
    const cleanOwnerEmail = String(ownerEmail || '').trim().toLowerCase();

    if (
        isDemo === true ||
        numericStoreId === DEMO_STORE_ID ||
        String(slug || '').trim().toLowerCase() === 'demo-station' ||
        RESERVED_DEMO_EMAILS.has(cleanOwnerEmail)
    ) {
        return res.status(403).json({
            ok: false,
            message: 'Demo Mode is read-only. Lifecycle emails are disabled.',
        });
    }

    if (!cleanOwnerEmail || !EMAIL_REGEX.test(cleanOwnerEmail)) {
        return res.status(400).json({ message: 'A valid owner email is required.' });
    }

    if (!Number.isFinite(numericStoreId) || numericStoreId <= 1) {
        return res.status(400).json({ message: 'A valid tenant storeId is required.' });
    }

    // Verify store & recipient email against the database to prevent open-SMTP-relay spoofing
    const [storeRes, adminUserRes, settingsRes] = await Promise.all([
        supabase
            .from('stores')
            .select('id, name, slug, is_active')
            .eq('id', numericStoreId)
            .maybeSingle(),
        supabase
            .from('users')
            .select('id, name, email')
            .eq('store_id', numericStoreId)
            .eq('isadmin', true)
            .order('id', { ascending: true })
            .limit(1)
            .maybeSingle(),
        supabase
            .from('business_settings')
            .select('email')
            .eq('store_id', numericStoreId)
            .order('id', { ascending: true })
            .limit(1)
            .maybeSingle(),
    ]);

    const verifiedStore = storeRes.data;
    if (!verifiedStore) {
        return res.status(404).json({ message: 'Store record not found.' });
    }

    const knownOwnerEmails = new Set(
        [adminUserRes.data?.email, settingsRes.data?.email]
            .map((e) => String(e || '').trim().toLowerCase())
            .filter(Boolean)
    );

    if (!knownOwnerEmails.has(cleanOwnerEmail)) {
        return res.status(403).json({
            message: 'Recipient email does not match the registered store owner.',
        });
    }

    if (type === 'STORE_APPROVED' && verifiedStore.is_active !== true) {
        return res.status(400).json({
            message: 'Store is not yet marked active.',
        });
    }

    const consoleEmails = await getConsoleNotificationEmails();
    const primaryConsoleEmail = consoleEmails[0] || '';
    const cleanStoreName = String(
        verifiedStore.name || storeName || 'Your Store'
    ).trim();
    const verifiedOwnerName = String(
        adminUserRes.data?.name || ownerName || 'Store Owner'
    ).trim();
    const resolvedLoginUrl = buildTrustedStoreLoginUrl(req, verifiedStore.slug || slug);

    let subject = '';
    let bodyMessage = '';

    if (type === 'STORE_APPROVED') {
        subject = `GoodLedger Store Approved: ${cleanStoreName} (#${numericStoreId})`;
        bodyMessage = [
            `Hello ${verifiedOwnerName},`,
            '',
            `Good news — your request for "${cleanStoreName}" (Store #${numericStoreId}) has been APPROVED and activated on GoodLedger.`,
            'You can now sign in with your registered owner account and begin using your workspace.',
            `Store Login Link: ${resolvedLoginUrl}`,
            primaryConsoleEmail
                ? `\nSupport / Console Contact: ${primaryConsoleEmail}`
                : '',
        ]
            .filter(Boolean)
            .join('\n');
    } else {
        subject = `GoodLedger Registration Received: ${cleanStoreName} — Approval in Less Than 24 Hours`;
        bodyMessage = [
            `Hello ${verifiedOwnerName},`,
            '',
            `Thank you for registering "${cleanStoreName}" (Reference ID #${numericStoreId}) on GoodLedger.`,
            'Your registration is currently pending review. Approval takes less than 24 hours.',
            `Once approved and activated, you can sign in using your reserved store link: ${resolvedLoginUrl}`,
            primaryConsoleEmail
                ? `\nSupport / Console Contact: ${primaryConsoleEmail}`
                : '',
        ]
            .filter(Boolean)
            .join('\n');
    }

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const user = (process.env.SMTP_USER || '').trim();
    const pass = process.env.SMTP_PASS;
    const port = Number(process.env.SMTP_PORT || 465);
    const secure =
        process.env.SMTP_SECURE !== undefined
            ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
            : port === 465;
    const fromAddress = process.env.SMTP_FROM || (user ? `GoodLedger <${user}>` : '');

    if (!user || !pass) {
        console.warn('SMTP_USER / SMTP_PASS not set; skipping email dispatch.');
        return res.status(200).json({
            ok: true,
            emailed: false,
            message:
                'Lifecycle event recorded; configure SMTP_USER and SMTP_PASS in .env.local to dispatch emails.',
        });
    }

    try {
        const transporter = nodemailer.createTransport({
            host,
            port,
            secure,
            auth: { user, pass },
        });

        const mailOptions = {
            from: fromAddress,
            to: cleanOwnerEmail,
            subject,
            text: bodyMessage,
            ...(primaryConsoleEmail ? { replyTo: primaryConsoleEmail } : {}),
        };

        const info = await transporter.sendMail(mailOptions);

        return res.status(200).json({
            ok: true,
            emailed: true,
            messageId: info?.messageId || null,
            message: 'Lifecycle email dispatched via SMTP.',
        });
    } catch (err) {
        console.warn('SMTP lifecycle email warning:', err?.message || err);
        return res.status(200).json({
            ok: true,
            emailed: false,
            message: 'Lifecycle event recorded; SMTP dispatch failed.',
        });
    }
}