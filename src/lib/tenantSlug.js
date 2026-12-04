// src/lib/tenantSlug.js
export function slugifyStoreName(input = '') {
    return String(input || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
}

export function buildStoreLoginUrl(slug) {
    if (!slug) return '/';
    return `/?store=${encodeURIComponent(String(slug).trim().toLowerCase())}`;
}

export function buildStoreAboutUrl(slug) {
    if (!slug) return '/about';
    return `/about?store=${encodeURIComponent(String(slug).trim().toLowerCase())}`;
}