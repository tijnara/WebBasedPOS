// src/components/dashboard/PageSettings.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Card, CardHeader, CardContent, Button } from '../ui';
import { useSettings, useUpdateSettings } from '../../hooks/useSettings';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { resetScheduledFloaterStorage } from '../ScheduledFloaterToast';
import PageSettingsTour from './PageSettingsTour';
import StaffReminderSection from './StaffReminderSection';
import StationIdentitySection from './StationIdentitySection';
import LandingAndLocationSections from './LandingAndLocationSections';
import {
    DEFAULT_SERVICES,
    FREQUENCY_OPTIONS,
    buildInitialSettingsForm
} from './pageSettingsDefaults';
import { Sliders, ShieldAlert } from 'lucide-react';

export default function PageSettings({ isDemo: propIsDemo }) {
    const { data: settings, isLoading } = useSettings();
    const updateSettings = useUpdateSettings();
    const { addToast, user } = useStore();
    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin) return true;
        const role = String(
            user.role?.name || user.role || user.position || user.user_type || user.type || ''
        )
            .toLowerCase()
            .trim();
        if (
            ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
                role.includes(k)
            )
        ) {
            return true;
        }
        return user.role_id === 1 || user.roleId === 1;
    }, [user]);

    const guardLiveMutation = useCallback(
        (actionLabel = 'Changing settings') => {
            if (isDemo) {
                addToast({
                    title: 'Demo Mode',
                    description: `${actionLabel} is disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            if (!isAdmin) {
                addToast({
                    title: 'Access Denied',
                    description: 'Administrator privileges are required.',
                    variant: 'destructive'
                });
                return false;
            }
            return true;
        },
        [isDemo, isAdmin, addToast]
    );

    const [formData, setFormData] = useState(() => buildInitialSettingsForm(null));
    const [servicesData, setServicesData] = useState(DEFAULT_SERVICES);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [isSaving, setIsSaving] = useState(false);

    const [openSections, setOpenSections] = useState({
        bannerAndServices: false,
        locationAndLinks: false
    });

    const fileInputRef = useRef(null);

    const toggleSection = (key) => {
        setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    useEffect(() => {
        if (settings) {
            setFormData(buildInitialSettingsForm(settings));

            if (
                settings.services_data &&
                Array.isArray(settings.services_data) &&
                settings.services_data.length > 0
            ) {
                setServicesData(settings.services_data);
            } else {
                setServicesData(DEFAULT_SERVICES);
            }

            setImagePreview(settings.logo_url || null);
        }
    }, [settings]);

    const handleInputChange = (e) => {
        if (isDemo) return;
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleFrequencyChange = (e) => {
        if (!guardLiveMutation('Changing reminder frequency')) return;
        const newFreq = e.target.value;
        const resetTimestamp = new Date().toISOString();

        resetScheduledFloaterStorage();
        setFormData((prev) => ({
            ...prev,
            promo_floater_frequency: newFreq,
            promo_floater_reset_at: resetTimestamp
        }));

        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('reset-scheduled-floater', {
                    detail: {
                        showNow: newFreq === 'testing',
                        draft: {
                            promo_floater_title: formData.promo_floater_title,
                            promo_floater_content: formData.promo_floater_content,
                            promo_floater_month: Number(formData.promo_floater_month ?? 0),
                            promo_floater_start_day: Number(formData.promo_floater_start_day ?? 10),
                            promo_floater_end_day: Number(formData.promo_floater_end_day ?? 15),
                            promo_floater_frequency: newFreq
                        }
                    }
                })
            );
        }

        const label = FREQUENCY_OPTIONS.find((o) => o.value === newFreq)?.label || newFreq;
        addToast({
            title: 'Schedule Updated',
            description: `Pop-up set to "${label}". Click Save Settings to apply for all staff.`,
            variant: 'success'
        });
    };

    const handleManualReset = () => {
        if (!guardLiveMutation('Resetting reminder status')) return;
        const resetTimestamp = new Date().toISOString();
        resetScheduledFloaterStorage();
        setFormData((prev) => ({
            ...prev,
            promo_floater_reset_at: resetTimestamp
        }));

        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('reset-scheduled-floater', { detail: { showNow: false } })
            );
        }

        addToast({
            title: 'Pop-Up Reset',
            description: 'Seen status cleared. Click Save Settings to apply for everyone.',
            variant: 'success'
        });
    };

    const handleServiceChange = (index, field, value) => {
        if (isDemo) return;
        setServicesData((prev) => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    };

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (e.target) e.target.value = '';
        if (!file) return;
        if (!guardLiveMutation('Uploading station logo')) return;
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handlePreviewFloater = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('preview-scheduled-floater', {
                    detail: {
                        promo_floater_title: formData.promo_floater_title,
                        promo_floater_content: formData.promo_floater_content,
                        promo_floater_month: Number(formData.promo_floater_month ?? 0),
                        promo_floater_start_day: Number(formData.promo_floater_start_day ?? 10),
                        promo_floater_end_day: Number(formData.promo_floater_end_day ?? 15),
                        promo_floater_frequency: formData.promo_floater_frequency
                    }
                })
            );
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!guardLiveMutation('Saving settings')) return;
        setIsSaving(true);
        try {
            let logo_url = settings?.logo_url || null;

            if (imageFile) {
                const fileExt = imageFile.name.split('.').pop();
                const fileName = `logo-${Date.now()}.${fileExt}`;
                const filePath = `settings/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('gallery')
                    .upload(filePath, imageFile, { upsert: true });
                if (uploadError) throw uploadError;

                const { data } = supabase.storage.from('gallery').getPublicUrl(filePath);
                logo_url = data.publicUrl;
            }

            const startDay = Math.min(
                31,
                Math.max(1, parseInt(formData.promo_floater_start_day, 10) || 10)
            );
            const endDay = Math.min(
                31,
                Math.max(1, parseInt(formData.promo_floater_end_day, 10) || 15)
            );
            const targetMonth = Math.min(
                12,
                Math.max(0, parseInt(formData.promo_floater_month, 10) || 0)
            );
            const audience = formData.promo_floater_audience === 'admin' ? 'admin' : 'pos';
            const resetTimestamp = new Date().toISOString();

            resetScheduledFloaterStorage();

            await updateSettings.mutateAsync({
                id: settings?.id || 1,
                ...formData,
                tds_reading: formData.tds_reading?.trim() || '002 PPM',
                jug_price_range: formData.jug_price_range?.trim() || '₱20-₱30 / Jug',
                hero_tagline: formData.hero_tagline?.trim() || 'Always Fresh, Cold & Pure',
                promo_floater_enabled: Boolean(formData.promo_floater_enabled),
                promo_floater_month: targetMonth,
                promo_floater_start_day: startDay,
                promo_floater_end_day: endDay,
                promo_floater_audience: audience,
                promo_floater_frequency: formData.promo_floater_frequency || 'once_a_day',
                promo_floater_reset_at: resetTimestamp,
                services_data: servicesData,
                logo_url,
                updated_at: resetTimestamp
            });

            addToast({
                title: 'Settings Saved',
                description: 'Your page and reminder updates are now live.',
                variant: 'success'
            });
            setImageFile(null);
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        } finally {
            setIsSaving(false);
        }
    };

    if (!isDemo && !isAdmin) {
        return (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2 mt-6">
                <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Administrator Access Only
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    You do not have permission to change Page Settings.
                </p>
            </div>
        );
    }

    if (!isDemo && isLoading) {
        return (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-sm">
                Loading page settings...
            </div>
        );
    }

    const isDateWindowBypassed =
        formData.promo_floater_frequency === 'testing' ||
        formData.promo_floater_frequency === 'every_day_all_month';

    const previewTdsText = /^tds:/i.test((formData.tds_reading || '').trim())
        ? formData.tds_reading.trim()
        : `TDS: ${(formData.tds_reading || '002 PPM').trim()} • 21-STAGE`;

    return (
        <Card className="shadow-sm mt-6 responsive-page bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden transition-colors">
            <CardHeader className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 py-4 px-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                        <Sliders className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div>
                        <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                            <span>Page Settings</span>
                            {isDemo && (
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Demo Mode
                                </span>
                            )}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {isDemo
                                ? 'Previewing station settings in read-only demo mode.'
                                : 'Update your station details, website text, service prices, and staff reminders in one place.'}
                        </p>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
                <form onSubmit={handleSave} className="space-y-5">
                    <StaffReminderSection
                        formData={formData}
                        setFormData={setFormData}
                        isDemo={isDemo}
                        isDateWindowBypassed={isDateWindowBypassed}
                        onInputChange={handleInputChange}
                        onFrequencyChange={handleFrequencyChange}
                        onManualReset={handleManualReset}
                        onPreviewFloater={handlePreviewFloater}
                    />

                    <StationIdentitySection
                        formData={formData}
                        imagePreview={imagePreview}
                        fileInputRef={fileInputRef}
                        isDemo={isDemo}
                        guardLiveMutation={guardLiveMutation}
                        onInputChange={handleInputChange}
                        onFileSelect={handleFileSelect}
                    />

                    <LandingAndLocationSections
                        formData={formData}
                        servicesData={servicesData}
                        openSections={openSections}
                        toggleSection={toggleSection}
                        previewTdsText={previewTdsText}
                        isDemo={isDemo}
                        onInputChange={handleInputChange}
                        onServiceChange={handleServiceChange}
                    />

                    <div
                        id="tour-ps-save"
                        className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800"
                    >
                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full sm:w-auto bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold h-11 px-8 rounded-xl shadow-md cursor-pointer active:scale-95 transition-all"
                            disabled={isSaving || isDemo}
                        >
                            {isSaving ? 'Saving...' : 'Save Settings'}
                        </Button>
                    </div>
                </form>
            </CardContent>

            <PageSettingsTour isSettingsLoading={isLoading} />
        </Card>
    );
}