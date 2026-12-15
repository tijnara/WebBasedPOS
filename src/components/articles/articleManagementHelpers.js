// src/components/articles/articleManagementHelpers.js
export const ICON_OPTIONS = [
    'Droplets',
    'Shield',
    'Sun',
    'Snowflake',
    'Truck',
    'Microscope',
    'HeartPulse',
    'AlertTriangle',
    'BookOpen'
];

export const DEMO_ARTICLES = [
    {
        id: 'demo-art-1',
        title: 'How 21-Stage Purification Keeps Drinking Water Safe',
        slug: '21-stage-water-purification-guide',
        description:
            'A quick overview of filtration, UV sterilization, and mineral balance at Seaside WRS.',
        content:
            '<p>Every container refilled at Seaside undergoes multi-stage filtration and sanitization.</p>',
        icon_name: 'Droplets',
        image_url: '/seaside.png',
        is_published: true
    },
    {
        id: 'demo-art-2',
        title: 'Container Care & Refill Schedule Tips',
        slug: 'container-care-refill-tips',
        description:
            'Best practices for keeping reusable jugs clean between scheduled deliveries.',
        content:
            '<p>Rinse jugs promptly after use and keep caps sealed before delivery pickup.</p>',
        icon_name: 'BookOpen',
        image_url: null,
        is_published: false
    }
];

export const sanitizeSlug = (raw) =>
    String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/^\/+|\/+$/g, '')
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/(^-|-$)+/g, '');