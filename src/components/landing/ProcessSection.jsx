// src/components/landing/ProcessSection.jsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';
import AnimatedLandingIcon from './AnimatedLandingIcon';
import InlineWaterLoader from '../ui/InlineWaterLoader';

const STEPS = [
    {
        num: '01',
        iconName: 'droplet',
        title: 'Deepwell, Buffer Tank & Feed Pump',
        description:
            'Groundwater from the deepwell is stabilized in the pressurized and raw water buffer tanks before feeding into the indoor purification line.'
    },
    {
        num: '02',
        iconName: 'settings',
        title: '3 FRP Media Tanks & Pre-RO Bank',
        description:
            'Multimedia Sand, Activated Carbon, and Water Softener FRP tanks—with backwash flushing—feed the 10µm → 5µm → Carbon Block #1 → 1µm pre-RO housings to condition water and shield the membrane.'
    },
    {
        num: '03',
        iconName: 'heart',
        title: 'High-Pressure RO, Storage & Booster Pump',
        description:
            'Pressurized water passes through the 0.0001µm RO membrane—routing reject concentrate to drain and low-TDS permeate into the Product Water Storage Tank—before booster pumping.'
    },
    {
        num: '04',
        iconName: 'checkmark',
        title: 'Post-RO Polish, UV & Dispensing',
        description:
            'Water moves through Carbon Block #2 and 1µm post-RO polishing plus UV disinfection to the dispensing faucets for clean container refilling.'
    }
];

function ProcessStepCard({ step, index }) {
    const darkMode = useStore((s) => s.darkMode);
    const [hoverTick, setHoverTick] = useState(0);

    return (
        <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, delay: index * 0.1 }}
            whileHover={{ y: -6 }}
            onMouseEnter={() => setHoverTick((t) => t + 1)}
            className="group relative bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm hover:shadow-xl hover:border-[#8DB600]/70 dark:hover:border-[#a3d100]/50 transition-colors duration-300 flex flex-col justify-between"
        >
            <div>
                <div className="flex items-center justify-between mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-lime-50 to-cyan-50 dark:from-lime-950/70 dark:to-cyan-950/50 border border-lime-200/80 dark:border-white/15 flex items-center justify-center group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300 shadow-sm">
                        <AnimatedLandingIcon
                            name={step.iconName}
                            size={30}
                            strokeColor={darkMode ? '#a3d100' : '#659000'}
                            triggerKey={hoverTick}
                        />
                    </div>
                    <span className="text-2xl font-black text-slate-200 dark:text-slate-700 group-hover:text-[#8DB600]/60 transition-colors font-mono">
            {step.num}
          </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 group-hover:text-[#659000] dark:group-hover:text-[#a3d100] transition-colors leading-snug">
                    {step.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {step.description}
                </p>
            </div>
        </motion.div>
    );
}

export function Process({ isLoading = false, isDemo: propIsDemo }) {
    const darkMode = useStore((s) => s.darkMode);
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const isDemo = Boolean(propIsDemo ?? storeIsDemo);
    const showLoader = Boolean(isLoading && !isDemo);

    return (
        <section id="process" className="py-12 lg:py-16 relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-lime-300/80 dark:border-white/15 text-[#5f7d00] dark:text-[#a3d100] text-xs font-bold uppercase tracking-wider mb-4 backdrop-blur-md">
                        <AnimatedLandingIcon
                            name="activity"
                            size={16}
                            strokeColor={darkMode ? '#a3d100' : '#8DB600'}
                            loop
                        />
                        Purification Flow Protocol
                    </div>
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Our Purification{' '}
                        <span className="bg-gradient-to-r from-[#659000] via-emerald-500 to-cyan-500 dark:from-[#a3d100] dark:to-cyan-400 bg-clip-text text-transparent">
              Standard
            </span>
                    </h2>
                    <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base font-medium mt-3">
                        From deepwell extraction and outdoor buffer storage to reverse osmosis, UV disinfection, and sealed container refilling, every stage is ordered to protect water quality and equipment life.
                    </p>
                </div>

                {showLoader ? (
                    <div className="flex justify-center py-8 mb-12">
                        <InlineWaterLoader
                            text=""
                            variant="neon-ring"
                            className="py-4 min-h-0"
                        />
                    </div>
                ) : (
                    /* 4 Process Cards with Animated Water-Flow Conduit Line on Desktop */
                    <div className="relative mb-12">
                        <div
                            aria-hidden="true"
                            className="hidden lg:block absolute top-14 inset-x-16 h-1 rounded-full bg-gradient-to-r from-[#8DB600]/30 via-cyan-400/50 to-[#8DB600]/30 overflow-hidden z-0"
                        >
                            <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-[#8DB600] to-cyan-400 animate-shimmer" />
                        </div>

                        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {STEPS.map((step) => (
                                <ProcessStepCard key={step.num} step={step} index={Number(step.num) - 1} />
                            ))}
                        </div>
                    </div>
                )}

                {/* Stat Counters Banner */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-6 sm:p-8 rounded-3xl bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 shadow-sm text-center"
                >
                    <div>
                        <div className="text-3xl sm:text-4xl font-black text-[#659000] dark:text-[#a3d100] font-mono">
                            3
                        </div>
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                            FRP Media Tanks
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-black text-cyan-600 dark:text-cyan-400 font-mono">
                            6
                        </div>
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                            Pre &amp; Post Housings
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-black text-[#659000] dark:text-[#a3d100] font-mono">
                            Daily
                        </div>
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                            TDS / pH Logged
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                            UV + RO
                        </div>
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                            Membrane &amp; Lamp Guard
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

export default Process;