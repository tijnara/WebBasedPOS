import { supabase } from '../../lib/supabaseClient';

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

  // Honeypot check
  if (honeypot) {
    return res.status(200).json({ message: 'Success' });
  }

  if (!email || !message) {
    return res.status(400).json({ message: 'Email and message are required' });
  }

  if (isDemoRequest(req)) {
    return res.status(200).json({
      demo: true,
      message: 'Demo message previewed without saving or sending email'
    });
  }

  try {
    // 1. Save to Supabase
    const { error: dbError } = await supabase
        .from('contact_messages')
        .insert([{ email, message }]);

    if (dbError) {
      console.error('Supabase Error:', {
        message: dbError.message,
        code: dbError.code,
        details: dbError.details,
      });
      return res.status(500).json({ message: 'Database error' });
    }

    // 2. Forward to FormSubmit
    const formSubmitResponse = await fetch("https://formsubmit.co/ajax/aranjitarchita@gmail.com", {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email,
        message,
        _subject: "New Message From Seaside Contact Form",
        _captcha: "false",
        _template: "table"
      })
    });

    if (!formSubmitResponse.ok) {
      let formSubmitData;
      try {
        formSubmitData = await formSubmitResponse.json();
      } catch (parseError) {
        formSubmitData = await formSubmitResponse.text();
      }

      console.error('FormSubmit Error:', {
        status: formSubmitResponse.status,
        statusText: formSubmitResponse.statusText,
        data: formSubmitData,
      });
    }

    res.status(200).json({ demo: false, message: 'Message sent and saved successfully' });
  } catch (error) {
    console.error('Contact API Generic Error:', error);
    res.status(500).json({ message: 'An unexpected error occurred' });
  }
}