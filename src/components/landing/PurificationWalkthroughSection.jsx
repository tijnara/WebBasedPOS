// src/components/landing/PurificationWalkthroughSection.jsx
import React from 'react';
import { Waves, Droplets, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/useStore';
import RefillSimulatorGame from './RefillSimulatorGame';

const PROCESS_HIGHLIGHTS = [
    {
        code: '01–03',
        title: 'Deepwell Source, Buffer Tanks & Media Conditioning',
        desc: 'Groundwater from the deepwell is held in outdoor pressure and raw buffer tanks, then conditioned indoors through Multimedia Sand, Activated Carbon, and Softener FRP vessels with backwash flushing to trap silt, hardness, and organics.'
    },
    {
        code: '04–06',
        title: 'Pre-RO Guard Filters, RO Membrane & Product Tank',
        desc: 'Pre-filters protect the 0.0001µm reverse osmosis membrane as it removes dissolved minerals into low-TDS permeate (target ≤10 mg/L under PNSDW) stored in the product tank, while reject water goes to drain.'
    },
    {
        code: '07–08',
        title: 'Post-RO Polishing, 254nm UV & Sealed 5-Gal Refill',
        desc: 'Purified water passes through post-RO polishing and UV disinfection before filling sanitized reusable apple-green 5-gallon containers with a non-spill cap and tamper-evident seal to protect hygiene up to delivery.'
    }
];

export default function PurificationWalkthroughSection({ settings }) {
    const darkMode = useStore((s) => Boolean(s.darkMode));
    const stationName = (settings?.business_name || 'SEASIDE').toUpperCase();
    const tdsLabel = settings?.tds_label || settings?.tds_reading || 'TDS: 002 PPM';

    return (
        <section
            id="purification-walkthrough"
            aria-labelledby="purification-walkthrough-heading"
            className="pt-10 pb-24 md:pb-14 sm:pt-14 relative"
        >
            <div className="max-w-7xl mx-auto rounded-3xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 shadow-xl p-4 sm:p-6 lg:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="space-y-2 max-w-2xl">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-100/90 dark:bg-lime-950/70 border border-lime-300/70 dark:border-lime-700/50 text-[#5f7d00] dark:text-[#a3d100] text-[11px] font-black uppercase tracking-wider">
                            <Waves className="w-3.5 h-3.5" />
                            <span>Deepwell-to-Jug Purification Guide</span>
                        </div>
                        <h2
                            id="purification-walkthrough-heading"
                            className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight"
                        >
                            From Deepwell to Your Jug:{' '}
                            <span className="bg-gradient-to-r from-[#659000] via-emerald-500 to-cyan-500 dark:from-[#a3d100] dark:to-cyan-400 bg-clip-text text-transparent">
                Purified Step by Step
              </span>
                        </h2>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium">
                            See how {stationName} turns local deepwell water into crisp, low-TDS drinking water—from outdoor storage and FRP media conditioning to reverse osmosis, UV disinfection, and sealed 5-gallon refills.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/50 font-mono">
              <Droplets className="w-4 h-4" />
                {tdsLabel}
            </span>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50">
              <ShieldCheck className="w-4 h-4" />
              Laois, Labrador, Pangasinan
            </span>
                    </div>
                </div>

                <div className="w-full min-h-[560px] sm:h-[600px] lg:h-[680px]">
                    <RefillSimulatorGame
                        darkMode={darkMode}
                        stationName={stationName}
                        tdsLabel={tdsLabel}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    {PROCESS_HIGHLIGHTS.map((item) => (
                        <div
                            key={item.code}
                            className="rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 p-4 space-y-1"
                        >
              <span className="text-[11px] font-mono font-black text-[#659000] dark:text-[#a3d100] uppercase tracking-wider">
                Stages {item.code}
              </span>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                {item.title}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                {item.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}