// src/components/landing/PurificationWalkthroughSection.jsx
import React, { useState, useCallback } from 'react';
import {
    Waves,
    Droplets,
    ShieldCheck,
    Filter,
    Cpu,
    Sparkles,
    ArrowUpRight,
    MapPin
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import RefillSimulatorGame from './RefillSimulatorGame';

const PROCESS_HIGHLIGHTS = [
    {
        code: '01–03',
        startStep: 1,
        endStep: 3,
        zone: 'Raw Intake & Conditioning',
        icon: Filter,
        theme: 'amber',
        title: 'Deepwell Source, Buffer Tanks & Media Conditioning',
        specs: ['42 PSI Bladder', 'SS304 Buffer', 'Sand • GAC • Softener'],
        desc: 'Groundwater from the deepwell is cushioned in outdoor pressure and stainless buffer tanks, then conditioned indoors through Multimedia Sand, Granular Activated Carbon, and Softener FRP vessels with backwash flushing to trap silt, hardness, and organics.'
    },
    {
        code: '04–06',
        startStep: 4,
        endStep: 6,
        zone: 'RO Hyper-Filtration',
        icon: Cpu,
        theme: 'emerald',
        title: 'Pre-RO Guard Filters, RO Membrane & Product Tank',
        specs: ['10µm → 1µm Guard', '0.0001µm RO', '≤10 mg/L PNSDW'],
        desc: 'Stepped micron pre-filters shield the high-pressure 0.0001µm reverse osmosis membrane as it strips dissolved salts and heavy metals into low-TDS permeate stored inside a sealed sanitary stainless tank, while reject brine routes to drain.'
    },
    {
        code: '07–08',
        startStep: 7,
        endStep: 8,
        zone: 'UV Disinfection & Sealing',
        icon: Sparkles,
        theme: 'cyan',
        title: 'Post-RO Polishing, 254nm UV & Sealed 5-Gal Refill',
        specs: ['Coconut Carbon #2', '254nm UV-C', 'Cap & Heat-Seal'],
        desc: 'Purified water passes through final carbon-taste polishing, 1µm micro-filtration, and a 254nm germicidal UV-C chamber before filling sanitized apple-green 5-gallon containers finished with a sanitary snap cap and tamper-evident heat seal.'
    }
];

const CARD_THEME_STYLES = {
    amber: {
        activeRing: 'border-amber-400/80 dark:border-amber-400/60 ring-2 ring-amber-400/20',
        topBar: 'from-amber-400 via-orange-400 to-yellow-500',
        iconWrap:
            'bg-amber-100/90 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-300/70 dark:border-amber-700/60',
        badge:
            'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-400/40',
        chip:
            'bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200/80 dark:border-amber-800/50'
    },
    emerald: {
        activeRing: 'border-emerald-400/80 dark:border-emerald-400/60 ring-2 ring-emerald-400/20',
        topBar: 'from-emerald-400 via-lime-400 to-teal-500',
        iconWrap:
            'bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300/70 dark:border-emerald-700/60',
        badge:
            'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-400/40',
        chip:
            'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/50'
    },
    cyan: {
        activeRing: 'border-sky-400/80 dark:border-sky-400/60 ring-2 ring-sky-400/20',
        topBar: 'from-sky-400 via-cyan-400 to-blue-500',
        iconWrap:
            'bg-sky-100/90 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-300/70 dark:border-sky-700/60',
        badge:
            'bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-400/40',
        chip:
            'bg-sky-50/90 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border-sky-200/80 dark:border-sky-800/50'
    }
};

export default function PurificationWalkthroughSection({ settings }) {
    const darkMode = useStore((s) => Boolean(s.darkMode));
    const stationName = (settings?.business_name || 'SEASIDE').toUpperCase();
    const tdsLabel = settings?.tds_label || settings?.tds_reading || 'TDS: 002 PPM';
    const stationLocation = settings?.address || 'Laois, Labrador, Pangasinan';

    const [currentSimStep, setCurrentSimStep] = useState(1);
    const [jumpRequest, setJumpRequest] = useState(null);

    const handlePhaseJump = useCallback((targetStep) => {
        setCurrentSimStep(targetStep);
        setJumpRequest({ step: targetStep, ts: Date.now() });
    }, []);

    return (
        <section
            id="purification-walkthrough"
            aria-labelledby="purification-walkthrough-heading"
            className="pt-8 pb-16 md:pb-12 sm:pt-12 relative"
        >
            <div className="max-w-7xl mx-auto rounded-[2rem] bg-white/90 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 shadow-2xl p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-7">
                {/* Section Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
                    <div className="space-y-2.5 max-w-3xl">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-100/90 dark:bg-lime-950/70 border border-lime-300/70 dark:border-lime-700/50 text-[#5f7d00] dark:text-[#a3d100] text-[11px] font-black uppercase tracking-wider shadow-2xs">
                            <Waves className="w-3.5 h-3.5 shrink-0" />
                            <span>Deepwell-to-Jug Purification Guide</span>
                        </div>

                        <h2
                            id="purification-walkthrough-heading"
                            className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight"
                        >
                            From Deepwell to Your Jug:{' '}
                            <span className="bg-gradient-to-r from-[#659000] via-emerald-500 to-cyan-500 dark:from-[#a3d100] dark:via-emerald-400 dark:to-cyan-400 bg-clip-text text-transparent">
                                Purified Step by Step
                            </span>
                        </h2>

                        <p className="text-xs sm:text-sm lg:text-base text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                            Explore how {stationName} transforms local deepwell groundwater into crisp, low-TDS drinking water—from outdoor pressurized storage and FRP media conditioning to 0.0001µm reverse osmosis, 254nm UV disinfection, and tamper-evident sealed 5-gallon refills.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/50 font-mono shadow-2xs">
                            <Droplets className="w-4 h-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
                            <span>{tdsLabel}</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 shadow-2xs">
                            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>DOH / PNSDW Aligned</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#659000] dark:text-[#a3d100]" />
                            <span className="truncate max-w-[210px]">{stationLocation}</span>
                        </span>
                    </div>
                </div>

                {/* Auto-Height Simulator Container (Prevents Clipping / Overlap Across Breakpoints) */}
                <div className="w-full h-auto">
                    <RefillSimulatorGame
                        darkMode={darkMode}
                        stationName={stationName}
                        tdsLabel={tdsLabel}
                        externalStepRequest={jumpRequest}
                        onStepChange={setCurrentSimStep}
                    />
                </div>

                {/* Interactive 3-Phase Overview Cards */}
                <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Purification Phase Breakdown (Click any phase to jump in the 3D plant)
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Currently viewing: <strong className="text-slate-800 dark:text-white">Step {currentSimStep} of 8</strong>
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                        {PROCESS_HIGHLIGHTS.map((item) => {
                            const Icon = item.icon;
                            const palette = CARD_THEME_STYLES[item.theme] || CARD_THEME_STYLES.cyan;
                            const isPhaseActive =
                                currentSimStep >= item.startStep && currentSimStep <= item.endStep;

                            return (
                                <button
                                    key={item.code}
                                    type="button"
                                    onClick={() => handlePhaseJump(item.startStep)}
                                    className={`group relative text-left rounded-2xl overflow-hidden border p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all duration-200 cursor-pointer ${
                                        darkMode
                                            ? 'bg-slate-950/75 hover:bg-slate-950/95'
                                            : 'bg-slate-50/95 hover:bg-white shadow-sm hover:shadow-md'
                                    } ${
                                        isPhaseActive
                                            ? palette.activeRing
                                            : 'border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                                    }`}
                                >
                                    {/* Top Accent Gradient Bar */}
                                    <div
                                        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${palette.topBar} ${
                                            isPhaseActive ? 'opacity-100' : 'opacity-45 group-hover:opacity-85'
                                        } transition-opacity`}
                                    />

                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2.5">
                                                <div
                                                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${palette.iconWrap}`}
                                                >
                                                    <Icon className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <span
                                                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase tracking-wider border ${palette.badge}`}
                                                    >
                                                        Stages {item.code}
                                                    </span>
                                                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {item.zone}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                className={`inline-flex items-center gap-0.5 text-[11px] font-extrabold transition-transform group-hover:translate-x-0.5 ${
                                                    isPhaseActive
                                                        ? 'text-[#659000] dark:text-[#a3d100]'
                                                        : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                                                }`}
                                            >
                                                <span>{isPhaseActive ? 'Active' : `Step ${item.startStep}`}</span>
                                                <ArrowUpRight className="w-3.5 h-3.5" />
                                            </span>
                                        </div>

                                        <h3 className="text-sm sm:text-[15px] font-black text-slate-900 dark:text-white leading-snug">
                                            {item.title}
                                        </h3>

                                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                            {item.desc}
                                        </p>
                                    </div>

                                    {/* Key Equipment / Spec Chips */}
                                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                                        {item.specs.map((spec) => (
                                            <span
                                                key={spec}
                                                className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${palette.chip}`}
                                            >
                                                {spec}
                                            </span>
                                        ))}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}