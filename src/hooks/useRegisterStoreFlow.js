// src/hooks/useRegisterStoreFlow.js
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';
import { FREE_TIER_ALLOWED_PATHS, FREE_TIER_DAILY_SCAN_LIMIT } from './useStores';
import { sanitizeSlug, getManilaIsoNow, seedStoreBusinessSettings } from '../components/register-store/registerStoreHelpers';

export function useRegisterStoreFlow() {
    const router = useRouter();
    const addToast = useStore((s) => s.addToast);

    const [form, setForm] = useState({
        storeName: '',
        slug: '',
        adminName: '',
        email: '',
        password: '',
        phone: '',
        brandColor: '#6abf45',
    });
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [launchingDemo, setLaunchingDemo] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [createdStore, setCreatedStore] = useState(null);

    const [eyesClosed, setEyesClosed] = useState(false);
    const [celebrateEyes, setCelebrateEyes] = useState(false);
    const [focusedField, setFocusedField] = useState(null);
    const [colorNotice, setColorNotice] = useState('');
    const [eyeTrack, setEyeTrack] = useState({ x: 0, y: 0 });

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onMove = (e) => {
            const nx = (e.clientX / window.innerWidth) * 2 - 1;
            const ny = (e.clientY / window.innerHeight) * 2 - 1;
            setEyeTrack({
                x: Math.max(-2.6, Math.min(2.6, nx * 2.6)),
                y: Math.max(-1.8, Math.min(1.8, ny * 1.8)),
            });
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, []);

    useEffect(() => {
        if (createdStore) {
            setEyesClosed(false);
            setCelebrateEyes(true);
        }
    }, [createdStore]);

    const handleLaunchDemo = async () => {
        if (submitting || launchingDemo) return;
        setLaunchingDemo(true);
        setErrorMsg('');

        try {
            await router.push('/?demoPrompt=1');
        } catch (err) {
            setLaunchingDemo(false);
            setErrorMsg(err?.message || 'Could not open the landing page demo prompt.');
        }
    };

    const handleFieldFocus = (field) => {
        setColorNotice('');
        setFocusedField(field);
        setEyesClosed(field === 'password');
    };

    const handleFieldBlur = () => {
        setFocusedField(null);
        setEyesClosed(false);
    };

    const handleColorSelect = (hex, label) => {
        setForm((prev) => ({ ...prev, brandColor: hex }));
        setColorNotice(
            label
                ? `${label} (${hex.toUpperCase()}) synced to your station! 🎨✨`
                : `Custom ${hex.toUpperCase()} theme calibrated! 🎨✨`
        );
    };

    const voltSpeechMessage = useMemo(() => {
        if (launchingDemo) return 'Heading to Home to highlight the Demo buttons... ✨💧';
        if (submitting) return 'Calibrating & building your GoodLedger workspace... 🔧💧';
        if (createdStore) return `${createdStore.store.name} reserved! Ready for approval! 🎉💧`;
        if (errorMsg) return 'Oops! Let’s adjust that field below so we can launch! 🔧';
        if (focusedField === 'password') return 'Eyes closed tight! Your admin password is safe with me! 🤫';
        if (colorNotice) return colorNotice;
        if (focusedField === 'slug') return `Bookmarking /?store=${sanitizeSlug(form.slug) || 'your-slug'}! 🔗✨`;
        if (focusedField === 'adminName' && form.adminName.trim()) {
            return `Nice to meet you, ${form.adminName.trim().split(' ')[0]}! 👋💧`;
        }
        if (form.storeName.trim()) {
            const shortName = form.storeName.trim().slice(0, 22);
            return `Drafting blueprints for "${shortName}${form.storeName.trim().length > 22 ? '…' : ''}"! 🏗️💧`;
        }
        return 'Station Architect Volt ready—let’s build your store! 🛠️💧';
    }, [launchingDemo, submitting, createdStore, errorMsg, focusedField, colorNotice, form.slug, form.adminName, form.storeName]);

    const handleNameChange = (e) => {
        const storeName = e.target.value;
        setForm((prev) => ({
            ...prev,
            storeName,
            slug: slugManuallyEdited ? prev.slug : sanitizeSlug(storeName),
        }));
    };

    const handleSlugChange = (e) => {
        setSlugManuallyEdited(true);
        setForm((prev) => ({ ...prev, slug: e.target.value }));
    };

    const updateFormField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const previewSlug = useMemo(
        () => sanitizeSlug(form.slug) || 'your-station-slug',
        [form.slug]
    );

    const tenantLoginUrl = useMemo(() => {
        const slug = createdStore?.store?.slug || previewSlug;
        if (typeof window === 'undefined') return `/?store=${encodeURIComponent(slug)}`;
        return `${window.location.origin}/?store=${encodeURIComponent(slug)}`;
    }, [createdStore?.store?.slug, previewSlug]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        const cleanName = form.storeName.trim();
        const cleanSlug = sanitizeSlug(form.slug);
        const cleanEmail = form.email.trim().toLowerCase();
        const cleanAdminName = form.adminName.trim();
        const cleanPhone = form.phone.trim() || null;
        const cleanColor = /^#[0-9A-Fa-f]{6}$/.test(form.brandColor)
            ? form.brandColor.toUpperCase()
            : '#6ABF45';

        if (!cleanName || !cleanSlug || !cleanAdminName || !cleanEmail || !form.password) {
            setErrorMsg('Please fill out all required fields.');
            return;
        }
        if (cleanSlug === 'demo-station') {
            setErrorMsg('The slug "demo-station" is reserved.');
            return;
        }
        if (form.password.length < 6) {
            setErrorMsg('Password must be at least 6 characters long.');
            return;
        }

        setSubmitting(true);
        setEyesClosed(false);
        setCelebrateEyes(true);
        let insertedStoreId = null;

        try {
            const safeEmailLike = cleanEmail.replace(/[%_\\]/g, '\\$&');
            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').ilike('email', safeEmailLike).maybeSingle(),
            ]);

            if (slugCheck.data) {
                throw new Error(`The store URL slug "${cleanSlug}" is already taken. Please choose another.`);
            }
            if (emailCheck.data) {
                throw new Error(`The email "${cleanEmail}" is already registered. Sign in instead or use another email.`);
            }

            let newStore = null;
            const { data: fullStore, error: storeErr } = await supabase
                .from('stores')
                .insert([{
                    name: cleanName,
                    slug: cleanSlug,
                    is_active: false,
                    subscription_tier: 'free',
                    daily_scan_limit: FREE_TIER_DAILY_SCAN_LIMIT,
                    allowed_pages: FREE_TIER_ALLOWED_PATHS,
                }])
                .select()
                .single();

            if (storeErr) {
                const { data: pagesStore, error: pagesErr } = await supabase
                    .from('stores')
                    .insert([{
                        name: cleanName,
                        slug: cleanSlug,
                        is_active: false,
                        allowed_pages: FREE_TIER_ALLOWED_PATHS,
                    }])
                    .select()
                    .single();

                if (pagesErr) {
                    const { data: fallbackStore, error: fallbackErr } = await supabase
                        .from('stores')
                        .insert([{ name: cleanName, slug: cleanSlug, is_active: false }])
                        .select()
                        .single();
                    if (fallbackErr) throw fallbackErr;
                    newStore = fallbackStore;
                } else {
                    newStore = pagesStore;
                }
            } else {
                newStore = fullStore;
            }

            insertedStoreId = newStore.id;

            await seedStoreBusinessSettings({
                storeId: newStore.id,
                businessName: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                brandColor: cleanColor,
            });

            const { data: newAdmin, error: userErr } = await supabase
                .from('users')
                .insert([{
                    store_id: newStore.id,
                    name: cleanAdminName,
                    email: cleanEmail,
                    password: form.password,
                    phone: cleanPhone,
                    isadmin: true,
                    is_approved: false,
                    category_id: 1,
                    color: cleanColor,
                    dateadded: getManilaIsoNow(),
                }])
                .select('id, store_id, name, email, phone, isadmin, is_approved, color')
                .single();

            if (userErr) throw userErr;

            const safeAdmin = {
                id: newAdmin.id,
                store_id: newAdmin.store_id,
                name: newAdmin.name,
                email: newAdmin.email,
                phone: newAdmin.phone,
                isadmin: newAdmin.isadmin,
                is_approved: newAdmin.is_approved,
                color: newAdmin.color,
                isAdmin: true,
                isDemo: false,
            };

            await logActivity({
                user: { ...safeAdmin, store_id: newStore.id },
                action: 'CREATE',
                entity_type: 'STORE_REGISTRATION',
                description: `New FREE tier store "${cleanName}" (#${newStore.id}, slug: ${cleanSlug}, owner: ${cleanEmail}) registered and pending System Owner activation (< 24h approval)`,
            });

            try {
                await supabase.from('admin_notifications').insert([{
                    target_store_id: 1,
                    type: 'STORE_REGISTRATION',
                    title: `New Store Pending Activation: ${cleanName}`,
                    message: `${cleanAdminName} (${cleanEmail}) registered "${cleanName}" (/${cleanSlug}) on Free Tier and is pending activation (< 24h approval).`,
                    metadata: {
                        store_id: newStore.id,
                        slug: cleanSlug,
                        owner_name: cleanAdminName,
                        owner_email: cleanEmail,
                        subscription_tier: 'free',
                    },
                    is_read: false,
                }]);
            } catch {
                // Optional table; ignore if not yet created
            }

            const loginLink =
                typeof window !== 'undefined'
                    ? `${window.location.origin}/?store=${encodeURIComponent(cleanSlug)}`
                    : `/?store=${encodeURIComponent(cleanSlug)}`;

            fetch('/api/store-lifecycle-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'REGISTRATION_RECEIVED',
                    ownerEmail: cleanEmail,
                    ownerName: cleanAdminName,
                    storeName: cleanName,
                    storeId: newStore.id,
                    slug: cleanSlug,
                    loginUrl: loginLink,
                }),
            })
                .then(async (res) => {
                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        console.warn('Registration email notice:', data?.message || res.statusText);
                    }
                })
                .catch((err) => {
                    console.warn('Registration email request failed:', err?.message || err);
                });

            setCreatedStore({ store: newStore, admin: safeAdmin });
            addToast?.({
                title: 'Registration Submitted',
                description: `${cleanName} is pending activation — approval takes less than 24 hours.`,
                variant: 'info',
            });
        } catch (err) {
            setCelebrateEyes(false);
            if (insertedStoreId) {
                await supabase.from('business_settings').delete().eq('store_id', insertedStoreId);
                await supabase.from('stores').delete().eq('id', insertedStoreId);
            }
            setErrorMsg(err.message || 'Could not complete store registration.');
        } finally {
            setSubmitting(false);
        }
    };

    return {
        form,
        updateFormField,
        handleNameChange,
        handleSlugChange,
        handleFieldFocus,
        handleFieldBlur,
        handleColorSelect,
        handleSubmit,
        handleLaunchDemo,
        previewSlug,
        tenantLoginUrl,
        voltSpeechMessage,
        eyesClosed,
        celebrateEyes,
        eyeTrack,
        submitting,
        launchingDemo,
        errorMsg,
        createdStore,
    };
}