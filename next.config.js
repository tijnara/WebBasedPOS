/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

const cspHeader = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${isProd ? '' : "'unsafe-eval'"} https://va.vercel-scripts.com https://vercel.live https://fundingchoicesmessages.google.com https://ep2.adtrafficquality.google https://cdn.moloco.com https://pl28955515.profitablecpmratenetwork.com https://www.google.com https://www.googleadservices.com https://pagead2.googlesyndication.com`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https://pdcnryjqrtfotvfpcqgj.supabase.co https://*.googleusercontent.com https://*.gstatic.com https://*.ggpht.com",
    "connect-src 'self' https://pdcnryjqrtfotvfpcqgj.supabase.co wss://pdcnryjqrtfotvfpcqgj.supabase.co https://va.vercel-scripts.com https://vitals.vercel-insights.com https://fundingchoicesmessages.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://pagead2.googlesyndication.com",
    "frame-src 'self' https://fundingchoicesmessages.google.com https://vercel.live https://maps.google.com https://www.google.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
].join('; ');

const nextConfig = {
    reactStrictMode: true,
    allowedDevOrigins: ['192.168.86.207', '192.168.86.209', 'localhost'],
    transpilePackages: ['recharts'],
    env: {
        NEXT_PUBLIC_BUILD_ID:
            process.env.VERCEL_GIT_COMMIT_SHA ||
            process.env.VERCEL_DEPLOYMENT_ID ||
            'local-dev',
    },
    images: {
        unoptimized: true,
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'pdcnryjqrtfotvfpcqgj.supabase.co',
                pathname: '/storage/v1/object/public/**',
            },
        ],
    },
    async headers() {
        return [
            {
                source: '/api/version',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'no-store, no-cache, must-revalidate, max-age=0',
                    },
                ],
            },
            {
                source: '/(.*)',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: cspHeader,
                    },
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff',
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'strict-origin-when-cross-origin',
                    },
                ],
            },
        ];
    },
};

module.exports = nextConfig;