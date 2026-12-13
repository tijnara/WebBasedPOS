// src/pages/register-store.js
import React, { useState, useMemo, useEffect, useId } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Building2, ShieldCheck, Palette, Sun, Moon, PlayCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from '../hooks/useActivityLogs';
import {
    FREE_TIER_ALLOWED_PATHS,
    FREE_TIER_DAILY_SCAN_LIMIT,
} from '../hooks/useStores';
import {
    BRAND_PRESETS,
    sanitizeSlug,
    getManilaIsoNow,
    seedStoreBusinessSettings,
} from '../components/register-store/registerStoreHelpers';
import GoodLedgerSetup3DScene from '../components/register-store/GoodLedgerSetup3DScene';
import FloatingGoodLedgerWidgets from '../components/register-store/FloatingGoodLedgerWidgets';
import {
    VoltSpeechBubble,
    VoltHeadAndHands,
    VoltThrusterBoots,
} from '../components/register-store/VoltArchitectAvatar';
import StoreCreatedConfirmation from '../components/register-store/StoreCreatedConfirmation';

export default function RegisterStorePage() {
    const router = useRouter();
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const addToast = useStore((s) => s.addToast);
    const darkMode = useStore((s) => s.darkMode);
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);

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
    }, [
        launchingDemo,
        submitting,
        createdStore,
        errorMsg,
        focusedField,
        colorNotice,
        form.slug,
        form.adminName,
        form.storeName,
    ]);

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
                        .insert([{
                            name: cleanName,
                            slug: cleanSlug,
                            is_active: false,
                        }])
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

    const autofillInputClass = darkMode ? 'gl-reg-autofill-dark' : 'gl-reg-autofill-light';

    const svgIds = {
        projPalm: `archProjPalm-${uid}`,
        projCuff: `archProjCuff-${uid}`,
        projBeam: `archProjBeam-${uid}`,
        projShimmer: `archProjShimmer-${uid}`,
        projClip: `archProjClip-${uid}`,
        wrenchChrome: `archWrenchChrome-${uid}`,
        wrenchGrip: `archWrenchGrip-${uid}`,
        wrenchPaw: `archWrenchPaw-${uid}`,
        wrenchShimmer: `archWrenchShimmer-${uid}`,
        wrenchClip: `archWrenchClip-${uid}`,
        leftBootBody: `archLeftBootBody-${uid}`,
        leftBootStrut: `archLeftBootStrut-${uid}`,
        leftBootShimmer: `archLeftBootShimmer-${uid}`,
        leftBootClip: `archLeftBootClip-${uid}`,
        leftBoosterOuter: `archLeftBoosterOuter-${uid}`,
        leftBoosterCore: `archLeftBoosterCore-${uid}`,
        rightBootBody: `archRightBootBody-${uid}`,
        rightBootStrut: `archRightBootStrut-${uid}`,
        rightBootShimmer: `archRightBootShimmer-${uid}`,
        rightBootClip: `archRightBootClip-${uid}`,
        rightBoosterOuter: `archRightBoosterOuter-${uid}`,
        rightBoosterCore: `archRightBoosterCore-${uid}`,
    };

    return (
        <div className="gl-register-root fixed inset-0 z-40 overflow-y-auto overflow-x-hidden bg-[#f2f7ef] dark:bg-[#060911] text-slate-900 dark:text-slate-100 flex flex-col items-center px-4 py-6 sm:px-6 pb-20 transition-colors duration-300">
            <Head>
                <title>Register Store | GoodLedger</title>
            </Head>

            <style>{`
                .gl-register-root .gl-reg-autofill-dark:-webkit-autofill,
                .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:hover,
                .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:focus,
                .gl-register-root .gl-reg-autofill-dark:-webkit-autofill:active {
                    -webkit-box-shadow: 0 0 0 1000px #0f172a inset !important;
                    -webkit-text-fill-color: #f8fafc !important;
                    caret-color: #a3e635 !important;
                    border-color: rgba(163, 230, 53, 0.45) !important;
                    transition: background-color 5000s ease-in-out 0s;
                }
                .gl-register-root .gl-reg-autofill-light:-webkit-autofill,
                .gl-register-root .gl-reg-autofill-light:-webkit-autofill:hover,
                .gl-register-root .gl-reg-autofill-light:-webkit-autofill:focus,
                .gl-register-root .gl-reg-autofill-light:-webkit-autofill:active {
                    -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
                    -webkit-text-fill-color: #0f172a !important;
                    caret-color: #4d7c0f !important;
                    border-color: rgba(106, 191, 69, 0.45) !important;
                    transition: background-color 5000s ease-in-out 0s;
                }

                @keyframes gl-laser-sweep {
                    0%, 100% { top: 10%; opacity: 0.95; }
                    50% { top: 86%; opacity: 0.85; }
                }
                @keyframes gl-ring-spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                .gl-register-root .gl-scan-laser {
                    animation: gl-laser-sweep 2.8s ease-in-out infinite;
                }
                .gl-register-root .gl-ro-ring {
                    animation: gl-ring-spin 9s linear infinite;
                }

                @keyframes glArchitectHeadBob {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    28% { transform: translateY(-4.5px) rotate(-0.8deg); }
                    55% { transform: translateY(-1.5px) rotate(0.4deg); }
                    78% { transform: translateY(-6px) scale(1.01) rotate(0.8deg); }
                }
                .gl-register-root .robot-architect-bob {
                    animation: glArchitectHeadBob 2.8s ease-in-out infinite;
                }

                @keyframes glBubbleFloat {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-3px); }
                }
                .gl-register-root .bubble-float {
                    animation: glBubbleFloat 3.8s ease-in-out infinite 0.2s;
                }

                .gl-register-root .speech-tail-dark {
                    width: 0;
                    height: 0;
                    border-left: 5px solid transparent;
                    border-right: 5px solid transparent;
                    border-top: 6px solid rgba(163, 230, 53, 0.35);
                }
                .gl-register-root .speech-tail-dark-inner {
                    width: 0;
                    height: 0;
                    border-left: 4px solid transparent;
                    border-right: 4px solid transparent;
                    border-top: 5px solid #0f172a;
                }

                .gl-register-root .apple-metal-head {
                    background: linear-gradient(
                        155deg,
                        #f7fee7 0%,
                        #bef264 16%,
                        #84cc16 46%,
                        #4d7c0f 80%,
                        #365314 100%
                    );
                    border: 1.8px solid #d9f99d;
                    box-shadow:
                        0 10px 24px rgba(54, 83, 20, 0.45),
                        0 0 18px rgba(132, 204, 22, 0.35),
                        inset 0 2px 3px rgba(255, 255, 255, 0.88),
                        inset 0 -3px 6px rgba(26, 46, 5, 0.65);
                }

                .gl-register-root .apple-metal-bolt {
                    background: linear-gradient(180deg, #ecfccb 0%, #84cc16 48%, #3f6212 100%);
                    border: 1px solid #bef264;
                    box-shadow:
                        inset 0 1px 1.5px rgba(255, 255, 255, 0.85),
                        0 2px 6px rgba(0, 0, 0, 0.35);
                }

                .gl-register-root .apple-metal-crest {
                    background: linear-gradient(180deg, #f7fee7 0%, #a3e635 45%, #4d7c0f 100%);
                    border: 1.4px solid #ecfccb;
                    box-shadow:
                        0 4px 10px rgba(26, 46, 5, 0.45),
                        inset 0 1.5px 2px rgba(255, 255, 255, 0.9);
                }

                @keyframes glArmorShimmerSweep {
                    0%, 66% {
                        transform: translateX(-175%) skewX(-24deg);
                        opacity: 0;
                    }
                    72% { opacity: 0.9; }
                    88% {
                        transform: translateX(250%) skewX(-24deg);
                        opacity: 0.85;
                    }
                    92%, 100% {
                        transform: translateX(275%) skewX(-24deg);
                        opacity: 0;
                    }
                }
                .gl-register-root .apple-shimmer-surface {
                    position: relative;
                    overflow: hidden;
                }
                .gl-register-root .apple-shimmer-surface::after {
                    content: '';
                    position: absolute;
                    top: -25%;
                    bottom: -25%;
                    left: 0;
                    width: 44%;
                    background: linear-gradient(
                        90deg,
                        rgba(255, 255, 255, 0) 0%,
                        rgba(236, 252, 203, 0.28) 28%,
                        rgba(255, 255, 255, 0.72) 50%,
                        rgba(236, 252, 203, 0.28) 72%,
                        rgba(255, 255, 255, 0) 100%
                    );
                    pointer-events: none;
                    z-index: 15;
                    animation: glArmorShimmerSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
                .gl-register-root .shimmer-delay-head::after { animation-delay: 0.15s; }
                .gl-register-root .shimmer-delay-right::after { animation-delay: 0.4s; }

                @keyframes glSvgArmorShimmer {
                    0%, 66% {
                        transform: translateX(-55px) skewX(-24deg);
                        opacity: 0;
                    }
                    72% { opacity: 0.85; }
                    88% {
                        transform: translateX(95px) skewX(-24deg);
                        opacity: 0.8;
                    }
                    92%, 100% {
                        transform: translateX(105px) skewX(-24deg);
                        opacity: 0;
                    }
                }
                .gl-register-root .svg-shimmer-band {
                    animation: glSvgArmorShimmer 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                    pointer-events: none;
                }
                .gl-register-root .svg-shimmer-left-hand { animation-delay: 0.1s; }
                .gl-register-root .svg-shimmer-right-hand { animation-delay: 0.35s; }
                .gl-register-root .svg-shimmer-boot-left { animation-delay: 0.55s; }
                .gl-register-root .svg-shimmer-boot-right { animation-delay: 0.8s; }

                @keyframes glNaturalBlink {
                    0%, 92%, 100% { transform: scaleY(1); }
                    96% { transform: scaleY(0.12); }
                }
                .gl-register-root .eye-blink {
                    animation: glNaturalBlink 4.2s infinite ease-in-out;
                    transform-origin: center;
                }
                .gl-register-root .robot-eye {
                    width: 14px;
                    height: 13px;
                    border-radius: 9999px;
                    background: linear-gradient(145deg, #bef264 0%, #a3e635 45%, #4ade80 100%);
                    box-shadow: 0 0 14px rgba(163, 230, 53, 0.95), 0 0 24px rgba(74, 222, 128, 0.6), inset 0 1.5px 2.5px rgba(255, 255, 255, 0.95);
                    position: relative;
                    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .gl-register-root .robot-eye::after {
                    content: '';
                    position: absolute;
                    top: 2px;
                    left: 3px;
                    width: 4px;
                    height: 3px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.95);
                    box-shadow: 0 0 2px white;
                }
                .gl-register-root .robot-eye.celebrate {
                    box-shadow: 0 0 25px #bef264, 0 0 35px #4ade80;
                }
                .gl-register-root .eyes-closed .robot-eye {
                    height: 3px;
                    border-radius: 9999px;
                    transform: scaleY(0.25) scaleX(1.15) rotate(3deg);
                    box-shadow: 0 0 10px rgba(163, 230, 53, 0.8);
                    background: linear-gradient(90deg, #bef264 0%, #a3e635 50%, #4ade80 100%);
                }
                .gl-register-root .eyes-closed .robot-eye::after {
                    opacity: 0;
                }

                @keyframes glGulpExpansion {
                    0%, 100% { transform: scale(1); opacity: 0.22; }
                    50% { transform: scale(1.3); opacity: 0.78; }
                }
                .gl-register-root .gulp-swallow {
                    animation: glGulpExpansion 2.8s ease-in-out infinite;
                }

                @keyframes glProjectorFloat {
                    0%, 100% { transform: translateY(0px) rotate(-4deg); }
                    50% { transform: translateY(-4px) rotate(2deg); }
                }
                .gl-register-root .projector-hand-float {
                    animation: glProjectorFloat 2.8s ease-in-out infinite;
                    transform-origin: bottom center;
                }
                @keyframes glHoloCubeSpin {
                    0% { transform: translateY(0px) rotateX(20deg) rotateY(0deg); }
                    50% { transform: translateY(-4px) rotateX(20deg) rotateY(180deg); }
                    100% { transform: translateY(0px) rotateX(20deg) rotateY(360deg); }
                }
                .gl-register-root .holo-store-cube {
                    transform-style: preserve-3d;
                    animation: glHoloCubeSpin 5.2s linear infinite;
                }

                @keyframes glWrenchRatchet {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    30% { transform: translateY(-4px) rotate(-14deg); }
                    60% { transform: translateY(-1px) rotate(7deg); }
                }
                .gl-register-root .wrench-ratchet-hand {
                    animation: glWrenchRatchet 2.6s ease-in-out infinite;
                    transform-origin: 24px 58px;
                }

                @keyframes glHydroFootLeft {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    25% { transform: translateY(-5px) rotate(-5deg); }
                    50% { transform: translateY(2px) rotate(2.5deg); }
                    75% { transform: translateY(-2.5px) rotate(-2.5deg); }
                }
                .gl-register-root .robot-foot-left {
                    animation: glHydroFootLeft 2.6s ease-in-out infinite;
                    transform-origin: top center;
                }
                @keyframes glHydroFootRight {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    25% { transform: translateY(2px) rotate(2.5deg); }
                    50% { transform: translateY(-5.5px) rotate(5deg); }
                    75% { transform: translateY(1px) rotate(-2.5deg); }
                }
                .gl-register-root .robot-foot-right {
                    animation: glHydroFootRight 2.6s ease-in-out infinite;
                    transform-origin: top center;
                }
                @keyframes glThrusterConePulse {
                    0%, 100% { transform: scaleX(0.9) scaleY(0.88); opacity: 0.78; }
                    45% { transform: scaleX(1.24) scaleY(1.24); opacity: 1; }
                    75% { transform: scaleX(1.08) scaleY(1.05); opacity: 0.9; }
                }
                .gl-register-root .thruster-cone {
                    animation: glThrusterConePulse 1.15s ease-in-out infinite;
                    transform-origin: 41px 21px;
                }
                @keyframes glBoosterWaveRing {
                    0% { transform: translateY(0px) scaleX(0.75); opacity: 0.95; }
                    100% { transform: translateY(22px) scaleX(1.45); opacity: 0; }
                }
                .gl-register-root .booster-ring-1 {
                    animation: glBoosterWaveRing 1.2s ease-out infinite;
                    transform-origin: 41px 24px;
                }
                .gl-register-root .booster-ring-2 {
                    animation: glBoosterWaveRing 1.2s ease-out infinite 0.6s;
                    transform-origin: 41px 24px;
                }
                @keyframes glThrusterBubbleDrift {
                    0% { transform: translateY(0px) scale(0.75); opacity: 0.95; }
                    65% { transform: translateY(15px) scale(1.15); opacity: 0.75; }
                    100% { transform: translateY(26px) scale(0.45); opacity: 0; }
                }
                .gl-register-root .thruster-bubble-a {
                    animation: glThrusterBubbleDrift 1.45s ease-out infinite;
                }
                .gl-register-root .thruster-bubble-b {
                    animation: glThrusterBubbleDrift 1.75s ease-out infinite 0.4s;
                }
                .gl-register-root .thruster-bubble-c {
                    animation: glThrusterBubbleDrift 1.35s ease-out infinite 0.8s;
                }
            `}</style>

            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
                <div
                    style={{
                        background: `radial-gradient(circle, ${form.brandColor}38 0%, transparent 68%)`,
                    }}
                    className="absolute -top-28 -left-20 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-80 dark:opacity-30 transition-colors duration-500"
                />
                <div
                    style={{
                        background: `radial-gradient(circle, ${form.brandColor}2e 0%, transparent 70%)`,
                    }}
                    className="absolute -bottom-28 -right-20 w-[32rem] h-[32rem] rounded-full blur-3xl opacity-75 dark:opacity-25 transition-colors duration-500"
                />
                <div
                    className="absolute inset-0 opacity-[0.18] dark:opacity-[0.12]"
                    style={{
                        backgroundImage: `radial-gradient(${form.brandColor} 1px, transparent 1px)`,
                        backgroundSize: '28px 28px',
                    }}
                />
                <div
                    className="absolute inset-x-0 bottom-0 h-44 opacity-25 dark:opacity-20"
                    style={{
                        backgroundImage: `linear-gradient(to right, ${form.brandColor}33 1px, transparent 1px), linear-gradient(to top, ${form.brandColor}33 1px, transparent 1px)`,
                        backgroundSize: '44px 26px',
                        maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                        transform: 'perspective(500px) rotateX(58deg)',
                        transformOrigin: 'bottom center',
                    }}
                />
            </div>

            <GoodLedgerSetup3DScene brandColor={form.brandColor} darkMode={darkMode} />

            <FloatingGoodLedgerWidgets
                brandColor={form.brandColor}
                storeName={form.storeName}
                previewSlug={previewSlug}
            />

            <div className="relative z-10 w-full max-w-xl my-auto pb-14 flex flex-col items-center">
                <VoltSpeechBubble brandColor={form.brandColor} message={voltSpeechMessage} />

                <div className="relative w-full z-20">
                    <VoltHeadAndHands
                        brandColor={form.brandColor}
                        eyesClosed={eyesClosed}
                        celebrateEyes={celebrateEyes}
                        eyeTrack={eyeTrack}
                        svgIds={svgIds}
                    />

                    <VoltThrusterBoots brandColor={form.brandColor} svgIds={svgIds} />

                    <div className="relative z-20 w-full rounded-[28px] bg-white/92 dark:bg-[#0e1320]/96 backdrop-blur-2xl border border-emerald-500/25 dark:border-white/15 p-6 sm:p-8 shadow-[0_24px_56px_-14px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_64px_-14px_rgba(0,0,0,0.85)] space-y-6 overflow-hidden">
                        <div
                            aria-hidden="true"
                            className="absolute top-0 inset-x-12 h-[2.5px] rounded-full opacity-90 transition-colors duration-300"
                            style={{
                                background: `linear-gradient(90deg, transparent, ${form.brandColor}, #38bdf8, transparent)`,
                            }}
                        />

                        <div className="flex items-center justify-between gap-3 border-b border-slate-200/75 dark:border-white/10 pb-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/15 p-1.5 shrink-0 flex items-center justify-center shadow-2xs">
                                    <img
                                        src="/logo-square.png"
                                        alt="GoodLedger Logo"
                                        className="w-full h-full object-contain rounded-md"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                                        Good
                                        <span style={{ color: form.brandColor }}>Ledger</span> Store Setup
                                    </h1>
                                    <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                                        Reserve your Free Tier workspace — approval takes less than 24 hours.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={toggleDarkMode}
                                    aria-label="Toggle theme"
                                    className="w-8 h-8 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-200 cursor-pointer"
                                >
                                    {darkMode ? (
                                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                                    ) : (
                                        <Moon className="w-3.5 h-3.5" />
                                    )}
                                </button>

                                <Link
                                    href="/"
                                    className="px-3 py-1.5 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-100 transition-colors"
                                >
                                    Back to Home
                                </Link>
                            </div>
                        </div>

                        {createdStore ? (
                            <StoreCreatedConfirmation
                                createdStore={createdStore}
                                tenantLoginUrl={tenantLoginUrl}
                                brandColor={form.brandColor}
                            />
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {errorMsg && (
                                    <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-semibold">
                                        {errorMsg}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Store / Business Name <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. ClearSpring Water Hub"
                                            value={form.storeName}
                                            onChange={handleNameChange}
                                            onFocus={() => handleFieldFocus('storeName')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Store URL Slug <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. clearspring-water-hub"
                                            value={form.slug}
                                            onChange={handleSlugChange}
                                            onFocus={() => handleFieldFocus('slug')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                        <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-300 font-mono truncate">
                                            Login URL: /?store={previewSlug}
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Owner / Admin Full Name <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Maria Santos"
                                            value={form.adminName}
                                            onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                                            onFocus={() => handleFieldFocus('adminName')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Phone Number
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 0917 123 4567"
                                            value={form.phone}
                                            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                            onFocus={() => handleFieldFocus('phone')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Admin Email (Login) <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            autoComplete="email"
                                            required
                                            placeholder="owner@business.com"
                                            value={form.email}
                                            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                                            onFocus={() => handleFieldFocus('email')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                                            Password <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="password"
                                            autoComplete="new-password"
                                            required
                                            minLength={6}
                                            placeholder="At least 6 characters"
                                            value={form.password}
                                            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                                            onFocus={() => handleFieldFocus('password')}
                                            onBlur={handleFieldBlur}
                                            className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45] ${autofillInputClass}`}
                                        />
                                    </div>
                                </div>

                                <div className="pt-1">
                                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                                        <Palette className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300" />
                                        <span>Workstation Brand Accent Color</span>
                                    </label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {BRAND_PRESETS.map((preset) => {
                                            const active =
                                                form.brandColor.toLowerCase() === preset.hex.toLowerCase();
                                            return (
                                                <button
                                                    key={preset.hex}
                                                    type="button"
                                                    title={preset.name}
                                                    onClick={() => handleColorSelect(preset.hex, preset.name)}
                                                    style={{ backgroundColor: preset.hex }}
                                                    className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                                                        active
                                                            ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#0e1320]'
                                                            : 'opacity-80 hover:opacity-100'
                                                    }`}
                                                />
                                            );
                                        })}

                                        <label
                                            title="Custom Hex Color"
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/[0.04] dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 cursor-pointer ml-1"
                                        >
                                            <input
                                                type="color"
                                                value={form.brandColor}
                                                onChange={(e) => handleColorSelect(e.target.value)}
                                                className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                                            />
                                            <span>{form.brandColor.toUpperCase()}</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-300 pt-1">
                                    <ShieldCheck
                                        className="w-4 h-4 shrink-0"
                                        style={{ color: form.brandColor }}
                                    />
                                    <span>
                                        Free Tier ({FREE_TIER_DAILY_SCAN_LIMIT} scan/day •{' '}
                                        {FREE_TIER_ALLOWED_PATHS.length} pages). Approval takes less than 24 hours.
                                    </span>
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-0.5">
                                    <button
                                        type="submit"
                                        disabled={submitting || launchingDemo}
                                        style={{
                                            backgroundColor: form.brandColor,
                                            boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                                        }}
                                        className="flex-1 py-3 px-4 rounded-xl disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                                    >
                                        <Building2 className="w-4 h-4" />
                                        <span>
                                            {submitting ? 'Submitting Store Application...' : 'Submit Free Tier Store'}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        disabled={submitting || launchingDemo}
                                        onClick={handleLaunchDemo}
                                        className="py-3 px-4 rounded-xl disabled:opacity-50 bg-slate-900/[0.04] dark:bg-slate-800 hover:bg-slate-900/[0.08] dark:hover:bg-slate-700 border border-slate-200/80 dark:border-white/15 text-slate-800 dark:text-slate-100 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
                                    >
                                        <PlayCircle className="w-4 h-4 shrink-0" style={{ color: form.brandColor }} />
                                        <span>{launchingDemo ? 'Opening Home...' : 'Try Demo'}</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}