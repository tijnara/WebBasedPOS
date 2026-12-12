// src/pages/api/contact.js
import { supabase } from '../../lib/supabaseClient';

const DEMO_STORE_ID = 900001;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getManilaIsoNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    return new Date(
        `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
    ).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

async function resolveStoreRecipient(targetStoreId) {
  let storeName = 'GoodLedger';
  let recipientEmail =
      process.env.CONSOLE_ALERT_EMAIL || process.env.SMTP_USER || '';

  try {
    if (targetStoreId === 1) {
      const { data: consoleEmails } = await supabase
          .from('owner_notification_emails')
          .select('email')
          .eq('store_id', 1)
          .eq('is_active', true)
          .order('id', { ascending: true })
          .limit(1);

      if (consoleEmails?.[0]?.email) {
        recipientEmail = consoleEmails[0].email.trim().toLowerCase();
      }
    }

    const [storeRes, settingsRes] = await Promise.all([
      supabase
          .from('stores')
          .select('id, name, is_active, branding')
          .eq('id', targetStoreId)
          .maybeSingle(),
      supabase
          .from('business_settings')
          .select('business_name, email')
          .eq('store_id', targetStoreId)
          .order('id', { ascending: true })
          .limit(1)
          .maybeSingle(),
    ]);

    if (targetStoreId !== 1 && (!storeRes.data || storeRes.data.is_active === false)) {
      return { storeExists: false, storeName, recipientEmail: '' };
    }

    storeName =
        storeRes.data?.name ||
        settingsRes.data?.business_name ||
        'GoodLedger';

    const tenantEmail =
        settingsRes.data?.email ||
        storeRes.data?.branding?.email ||
        '';

    if (targetStoreId !== 1 && tenantEmail) {
      recipientEmail = tenantEmail.trim().toLowerCase();
    } else if (!recipientEmail && tenantEmail) {
      recipientEmail = tenantEmail.trim().toLowerCase();
    }

    if (!recipientEmail) {
      const { data: ownerRow } = await supabase
          .from('users')
          .select('email')
          .eq('store_id', targetStoreId)
          .eq('isadmin', true)
          .order('id', { ascending: true })
          .limit(1)
          .maybeSingle();

      if (ownerRow?.email) {
        recipientEmail = ownerRow.email.trim().toLowerCase();
      }
    }
  } catch {
    // Non-blocking fallback
  }

  return { storeExists: true, storeName, recipientEmail };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { email, message, honeypot, store_id, storeId, isDemo } = req.body || {};
  const rawStoreId = store_id ?? storeId;
  const parsedStoreId = Number(rawStoreId);

  // Block Demo Mode submissions server-side
  if (
      isDemo === true ||
      parsedStoreId === DEMO_STORE_ID ||
      String(email || '').trim().toLowerCase() === 'demo@goodledger.app'
  ) {
    return res.status(403).json({
      message: 'Demo Mode is read-only. Contact messages are not recorded.',
    });
  }

  if (honeypot) {
    return res.status(200).json({ message: 'Success' });
  }

  const targetStoreId =
      Number.isFinite(parsedStoreId) && parsedStoreId > 0 ? parsedStoreId : 1;

  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanMessage = String(message || '').trim().slice(0, 2000);

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail) || !cleanMessage) {
    return res.status(400).json({
      message: 'A valid email address and message are required.',
    });
  }

  try {
    const { storeExists, storeName, recipientEmail } =
        await resolveStoreRecipient(targetStoreId);

    if (!storeExists) {
      return res.status(404).json({
        message: 'Target store workspace is not active.',
      });
    }

    const { error: dbError } = await supabase.from('contact_messages').insert([
      {
        email: cleanEmail,
        message: cleanMessage,
        store_id: targetStoreId,
        created_at: getManilaIsoNow(),
      },
    ]);

    if (dbError) {
      console.error('Supabase Contact Insert Error:', {
        message: dbError.message,
        code: dbError.code,
      });
      return res.status(500).json({ message: 'Could not save message right now.' });
    }

    if (recipientEmail && EMAIL_REGEX.test(recipientEmail)) {
      const formSubmitResponse = await fetch(
          `https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              email: cleanEmail,
              message: cleanMessage,
              store_id: targetStoreId,
              _subject: `New Message From ${storeName} Contact Form`,
              _captcha: 'false',
              _template: 'table',
            }),
          }
      );

      if (!formSubmitResponse.ok) {
        console.warn('FormSubmit relay status:', formSubmitResponse.status);
      }
    }

    return res.status(200).json({ message: 'Message sent and saved successfully' });
  } catch (error) {
    console.error('Contact API Generic Error:', error?.message || error);
    return res.status(500).json({ message: 'An unexpected error occurred' });
  }
}