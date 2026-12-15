// src/components/dashboard/pageSettingsDefaults.js
export const DEFAULT_SERVICES = [
    {
        id: 'walk_in',
        badge: 'In-Store',
        title: 'Walk-In Refills',
        price: '₱20 - ₱25',
        description:
            'Fast, sanitary refilling right in front of you. Bring your 5-gallon slim or round containers for full high-pressure interior wash and seal.'
    },
    {
        id: 'delivery',
        badge: 'Delivery',
        title: 'Door-to-Door Delivery',
        price: '₱25 - ₱30',
        description:
            'Stay relaxed while we deliver freshly filtered jugs directly to your doorstep anywhere in Labrador and nearby barangays.'
    },
    {
        id: 'bottles',
        badge: 'Grab & Go',
        title: 'Bottled Water Pack',
        price: 'From ₱6.00',
        description:
            'Convenient 350ml and 500ml sealed PET bottles. Ideal for family gatherings, school snacks, road trips, and store resale.'
    },
    {
        id: 'ice',
        badge: 'Food Safe',
        title: 'Purified Tube Ice',
        price: 'From ₱20.00',
        description:
            'Crystal-clear, food-grade ice cubes manufactured solely from our 21-stage RO filtered water. Melts slow and stays pure.'
    }
];

export const MONTH_OPTIONS = [
    { value: 0, label: 'Every Month' },
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
];

export const FREQUENCY_OPTIONS = [
    { value: 'once_a_day', label: 'Once a day (on selected dates)' },
    { value: 'every_day_all_month', label: 'Once a day (all month)' },
    { value: 'every_session', label: 'Every time a user logs in' },
    { value: 'every_page', label: 'Every time a page opens' },
    { value: 'testing', label: 'Test mode (show right away)' }
];

export function buildInitialSettingsForm(settings = null) {
    return {
        business_name: settings?.business_name || '',
        hero_title: settings?.hero_title || '',
        hero_subtitle: settings?.hero_subtitle || '',
        tds_reading: settings?.tds_reading || '002 PPM',
        jug_price_range: settings?.jug_price_range || '₱20-₱30 / Jug',
        hero_tagline: settings?.hero_tagline || 'Always Fresh, Cold & Pure',
        contact_number: settings?.contact_number || '',
        email: settings?.email || '',
        facebook_link: settings?.facebook_link || '',
        messenger_link: settings?.messenger_link || '',
        about_content: settings?.about_content || '',
        location_embed: settings?.location_embed || '',
        business_hours: settings?.business_hours || '',
        physical_address: settings?.physical_address || '',
        services_title: settings?.services_title || '',
        services_subtitle: settings?.services_subtitle || '',
        promo_floater_enabled: settings ? settings.promo_floater_enabled !== false : true,
        promo_floater_title: settings?.promo_floater_title ?? 'Monthly Schedule & Reminder',
        promo_floater_content:
            settings?.promo_floater_content ??
            'Reminder: Our monthly promo & billing schedule is active from the 10th to the 15th of the month!',
        promo_floater_month: Number(settings?.promo_floater_month ?? 0),
        promo_floater_start_day: Number(settings?.promo_floater_start_day ?? 10),
        promo_floater_end_day: Number(settings?.promo_floater_end_day ?? 15),
        promo_floater_audience: settings?.promo_floater_audience === 'admin' ? 'admin' : 'pos',
        promo_floater_frequency: settings?.promo_floater_frequency || 'once_a_day',
        promo_floater_reset_at: settings?.promo_floater_reset_at || new Date().toISOString()
    };
}