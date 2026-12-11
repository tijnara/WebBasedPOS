// src/pages/api/store-lifecycle-email.js
import nodemailer from 'nodemailer';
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

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const user = process.env.SMTP_USER || 'aranjitarchita@gmail.com';
    const pass = process.env.SMTP_PASS;
    const port = Number(process.env.SMTP_PORT || 465);
    const secure =
        process.env.SMTP_SECURE !== undefined
            ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
            : port === 465;
    const fromAddress = process.env.SMTP_FROM || `GoodLedger <${user}>`;

    if (!user || !pass) {
        console.warn('SMTP_PASS is not set; skipping email dispatch.');
        return res.status(200).json({
            ok: true,
            emailed: false,
            message: 'Lifecycle event recorded; set SMTP_PASS in .env.local to send via Gmail SMTP.',
        });
    }

    try {
        const transporter = nodemailer.createTransport({
            host,
            port,
            secure,
            auth: { user, pass },
        });

        const info = await transporter.sendMail({
            from: fromAddress,
            to: cleanOwnerEmail,
            replyTo: primaryConsoleEmail,
            subject,
            text: bodyMessage,
        });

        return res.status(200).json({
            ok: true,
            emailed: true,
            messageId: info?.messageId || null,
            message: 'Lifecycle email dispatched via Gmail SMTP.',
        });
    } catch (err) {
        console.warn('Gmail SMTP lifecycle email warning:', err?.message || err);
        return res.status(200).json({
            ok: true,
            emailed: false,
            message: 'Lifecycle event recorded; SMTP dispatch failed.',
        });
    }
}