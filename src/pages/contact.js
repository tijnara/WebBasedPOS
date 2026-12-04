// src/pages/api/contact.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method Not Allowed' });
    }

    const { email, message, honeypot, store_id } = req.body || {};
    const parsedStoreId = Number(store_id);
    const targetStoreId = Number.isFinite(parsedStoreId) && parsedStoreId > 0 ? parsedStoreId : 1;

    if (honeypot) {
        return res.status(200).json({ message: 'Success' });
    }

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanMessage = String(message || '').trim();

    if (!cleanEmail || !cleanMessage) {
        return res.status(400).json({ message: 'Email and message are required' });
    }

    try {
        const { error: dbError } = await supabase
            .from('contact_messages')
            .insert([{ email: cleanEmail, message: cleanMessage, store_id: targetStoreId }]);

        if (dbError) {
            console.error('Supabase Error:', {
                message: dbError.message,
                code: dbError.code,
                details: dbError.details
            });
            return res.status(500).json({ message: 'Database error' });
        }

        let storeName = 'GoodLedger';
        let recipientEmail = 'aranjitarchita@gmail.com';

        try {
            const { data: storeData } = await supabase
                .from('stores')
                .select('name, branding')
                .eq('id', targetStoreId)
                .maybeSingle();

            if (storeData?.name) storeName = storeData.name;
            if (storeData?.branding?.email) recipientEmail = storeData.branding.email;
        } catch {
            // Fall back to default storeName and recipientEmail
        }

        const formSubmitResponse = await fetch(
            `https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail)}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify({
                    email: cleanEmail,
                    message: cleanMessage,
                    store_id: targetStoreId,
                    _subject: `New Message From ${storeName} Contact Form`,
                    _captcha: 'false',
                    _template: 'table'
                })
            }
        );

        if (!formSubmitResponse.ok) {
            let formSubmitData;
            try {
                formSubmitData = await formSubmitResponse.json();
            } catch {
                formSubmitData = await formSubmitResponse.text();
            }

            console.error('FormSubmit Error:', {
                status: formSubmitResponse.status,
                statusText: formSubmitResponse.statusText,
                data: formSubmitData
            });
        }

        return res.status(200).json({ message: 'Message sent and saved successfully' });
    } catch (error) {
        console.error('Contact API Generic Error:', error);
        return res.status(500).json({ message: 'An unexpected error occurred' });
    }
}