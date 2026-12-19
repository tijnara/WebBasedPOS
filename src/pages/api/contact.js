// src/pages/api/contact.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serverKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
    supabaseUrl && serverKey
        ? createClient(supabaseUrl, serverKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        })
        : null;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isDemoRequest(req) {
  const body = req?.body || {};
  const headerDemo = String(req?.headers?.['x-demo-mode'] || '').toLowerCase() === 'true';
  return Boolean(body.isDemo || body.demoMode || headerDemo);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { email, message, honeypot } = req.body || {};

  if (honeypot) {
    return res.status(200).json({ message: 'Success' });
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanMessage = String(message || '').trim().slice(0, 2000);

  if (!EMAIL_REGEX.test(cleanEmail) || !cleanMessage) {
    return res.status(400).json({ message: 'Valid email and message are required' });
  }

  if (isDemoRequest(req)) {
    return res.status(200).json({
      demo: true,
      message: 'Demo message previewed without saving or sending email'
    });
  }

  if (!supabase) {
    return res.status(503).json({ message: 'Database service unavailable' });
  }

  try {
    const { error: dbError } = await supabase
        .from('contact_messages')
        .insert([{ email: cleanEmail, message: cleanMessage }]);

    if (dbError) {
      console.error('Supabase Error:', {
        message: dbError.message,
        code: dbError.code
      });
      return res.status(500).json({ message: 'Database error' });
    }

    const forwardUrl = process.env.CONTACT_FORWARD_WEBHOOK_URL;
    if (forwardUrl) {
      const forwardRes = await fetch(forwardUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          email: cleanEmail,
          message: cleanMessage,
          _subject: 'New Message From Seaside Contact Form',
          _captcha: 'false',
          _template: 'table'
        })
      });

      if (!forwardRes.ok) {
        console.error('Contact Forward Error:', {
          status: forwardRes.status,
          statusText: forwardRes.statusText
        });
      }
    }

    return res.status(200).json({ demo: false, message: 'Message sent and saved successfully' });
  } catch (error) {
    console.error('Contact API Generic Error:', error);
    return res.status(500).json({ message: 'An unexpected error occurred' });
  }
}