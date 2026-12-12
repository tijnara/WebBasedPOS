// src/pages/api/version.js
export default function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    // Prioritize NEXT_PUBLIC_BUILD_ID first so client CURRENT_BUILD_ID in usePwaAutoUpdate matches 1:1
    const buildId =
        process.env.NEXT_PUBLIC_BUILD_ID ||
        process.env.VERCEL_GIT_COMMIT_SHA ||
        process.env.VERCEL_DEPLOYMENT_ID ||
        'local-dev';

    return res.status(200).json({ buildId });
}