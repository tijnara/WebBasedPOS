// src/pages/api/version.js
export default function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.setHeader('Allow', 'GET, HEAD');
        return res.status(405).json({ ok: false, message: 'Method Not Allowed' });
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const rawSha = process.env.VERCEL_GIT_COMMIT_SHA || '';
    const buildId =
        (rawSha ? rawSha.slice(0, 12) : '') ||
        process.env.VERCEL_DEPLOYMENT_ID ||
        process.env.NEXT_PUBLIC_BUILD_ID ||
        'local-dev';

    const env = process.env.VERCEL_ENV || process.env.NODE_ENV || 'development';
    const includeGitRef = env !== 'production';

    if (req.method === 'HEAD') {
        return res.status(200).end();
    }

    return res.status(200).json({
        ok: true,
        buildId,
        gitRef: includeGitRef ? process.env.VERCEL_GIT_COMMIT_REF || null : null,
        env
    });
}