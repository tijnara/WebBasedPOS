// src/pages/register-store.js
import React, { useId } from 'react';
import Head from 'next/head';
import { useStore } from '../store/useStore';
import { useRegisterStoreFlow } from '../hooks/useRegisterStoreFlow';
import { RegisterStoreStyles, RegisterStoreBackdrop } from '../components/register-store/registerStoreStyles';
import RegisterStoreHeader from '../components/register-store/RegisterStoreHeader';
import RegisterStoreForm from '../components/register-store/RegisterStoreForm';
import GoodLedgerSetup3DScene from '../components/register-store/GoodLedgerSetup3DScene';
import FloatingGoodLedgerWidgets from '../components/register-store/FloatingGoodLedgerWidgets';
import {
    VoltSpeechBubble,
    VoltHeadAndHands,
    VoltThrusterBoots,
} from '../components/register-store/VoltArchitectAvatar';
import StoreCreatedConfirmation from '../components/register-store/StoreCreatedConfirmation';

export default function RegisterStorePage() {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const darkMode = useStore((s) => s.darkMode);
    const toggleDarkMode = useStore((s) => s.toggleDarkMode);

    const {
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
    } = useRegisterStoreFlow();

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

            <RegisterStoreStyles />
            <RegisterStoreBackdrop brandColor={form.brandColor} />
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

                        <RegisterStoreHeader
                            brandColor={form.brandColor}
                            darkMode={darkMode}
                            toggleDarkMode={toggleDarkMode}
                        />

                        {createdStore ? (
                            <StoreCreatedConfirmation
                                createdStore={createdStore}
                                tenantLoginUrl={tenantLoginUrl}
                                brandColor={form.brandColor}
                            />
                        ) : (
                            <RegisterStoreForm
                                form={form}
                                previewSlug={previewSlug}
                                errorMsg={errorMsg}
                                autofillInputClass={autofillInputClass}
                                submitting={submitting}
                                launchingDemo={launchingDemo}
                                onSubmit={handleSubmit}
                                onLaunchDemo={handleLaunchDemo}
                                onNameChange={handleNameChange}
                                onSlugChange={handleSlugChange}
                                onFieldChange={updateFormField}
                                onFieldFocus={handleFieldFocus}
                                onFieldBlur={handleFieldBlur}
                                onColorSelect={handleColorSelect}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}