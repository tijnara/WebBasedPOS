// src/components/landing/LandingBackground.jsx
import React, { useEffect, useRef, useId } from 'react';
import * as THREE from 'three';
import { useStore } from '../../store/useStore';
import { isWebGLAvailable } from '../SafeWebGL';
import AnimatedLandingIcon from './AnimatedLandingIcon';

const RISING_BUBBLES = [
    { left: '8%', size: 8, duration: '11s', delay: '0s' },
    { left: '16%', size: 12, duration: '14s', delay: '2.5s' },
    { left: '27%', size: 6, duration: '9.5s', delay: '1.2s' },
    { left: '38%', size: 10, duration: '13s', delay: '4s' },
    { left: '49%', size: 14, duration: '15s', delay: '0.8s' },
    { left: '58%', size: 7, duration: '10.5s', delay: '3.2s' },
    { left: '69%', size: 11, duration: '12.5s', delay: '1.8s' },
    { left: '78%', size: 8, duration: '11.5s', delay: '5s' },
    { left: '87%', size: 13, duration: '14.5s', delay: '2.1s' },
    { left: '94%', size: 7, duration: '10s', delay: '3.8s' }
];

function RealisticDropSvg({ variant = 'water', darkMode = false, className = '', style = {} }) {
    const uid = useId().replace(/:/g, '');
    const isLime = variant === 'lime';

    const bodyGradId = `gloss-drop-body-${uid}`;
    const coreGlowId = `gloss-drop-glow-${uid}`;
    const rimGradId = `gloss-drop-rim-${uid}`;
    const softShadowId = `gloss-drop-shadow-${uid}`;

    const tipColor = darkMode ? '#e0f2fe' : '#f0f9ff';
    const upperMidColor = isLime
        ? (darkMode ? '#bef264' : '#d9f99d')
        : (darkMode ? '#7dd3fc' : '#bae6fd');
    const lowerBodyColor = isLime
        ? (darkMode ? '#65a30d' : '#84cc16')
        : (darkMode ? '#0284c7' : '#38bdf8');
    const rimAccentColor = isLime
        ? (darkMode ? '#a3e635' : '#65a30d')
        : (darkMode ? '#38bdf8' : '#0ea5e9');

    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none select-none ${className}`}
            style={style}
        >
            <svg viewBox="0 0 100 116" className="w-full h-full overflow-visible" fill="none">
                <defs>
                    <linearGradient id={bodyGradId} x1="48%" y1="6%" x2="54%" y2="96%">
                        <stop offset="0%" stopColor={tipColor} stopOpacity={darkMode ? '0.82' : '0.94'} />
                        <stop offset="28%" stopColor={upperMidColor} stopOpacity={darkMode ? '0.72' : '0.86'} />
                        <stop offset="76%" stopColor={lowerBodyColor} stopOpacity={darkMode ? '0.68' : '0.78'} />
                        <stop offset="100%" stopColor={rimAccentColor} stopOpacity={darkMode ? '0.78' : '0.84'} />
                    </linearGradient>

                    <radialGradient id={coreGlowId} cx="52%" cy="68%" r="44%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity={darkMode ? '0.32' : '0.46'} />
                        <stop offset="100%" stopColor={lowerBodyColor} stopOpacity="0" />
                    </radialGradient>

                    <linearGradient id={rimGradId} x1="25%" y1="10%" x2="75%" y2="95%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity={darkMode ? '0.65' : '0.85'} />
                        <stop offset="55%" stopColor={upperMidColor} stopOpacity="0.25" />
                        <stop offset="100%" stopColor={rimAccentColor} stopOpacity="0.55" />
                    </linearGradient>

                    <filter id={softShadowId} x="-35%" y="-25%" width="170%" height="170%">
                        <feDropShadow
                            dx="0"
                            dy="6"
                            stdDeviation="4.5"
                            floodColor={rimAccentColor}
                            floodOpacity={darkMode ? '0.28' : '0.16'}
                        />
                    </filter>
                </defs>

                <g filter={`url(#${softShadowId})`}>
                    <path
                        d="M50 8 C47.5 14 20 52 20 73 C20 90.5 33.5 103 50 103 C66.5 103 80 90.5 80 73 C80 52 52.5 14 50 8 Z"
                        fill={`url(#${bodyGradId})`}
                        stroke={`url(#${rimGradId})`}
                        strokeWidth="1.5"
                    />
                    <path
                        d="M50 8 C47.5 14 20 52 20 73 C20 90.5 33.5 103 50 103 C66.5 103 80 90.5 80 73 C80 52 52.5 14 50 8 Z"
                        fill={`url(#${coreGlowId})`}
                    />

                    {/* Curved white highlight streak on upper-left shoulder */}
                    <path
                        d="M39.5 28.5 C33.5 38 30.5 47.5 30.5 56.5"
                        stroke="#ffffff"
                        strokeWidth="4.4"
                        strokeLinecap="round"
                        opacity={darkMode ? '0.82' : '0.92'}
                    />

                    {/* Small white droplet dot below upper-left streak */}
                    <ellipse
                        cx="28.5"
                        cy="66.5"
                        rx="3.3"
                        ry="4.2"
                        transform="rotate(-12 28.5 66.5)"
                        fill="#ffffff"
                        opacity={darkMode ? '0.84' : '0.94'}
                    />

                    {/* Soft curved bottom reflection arc */}
                    <path
                        d="M36.5 91.5 C44.5 96.5 56.5 96.5 64.5 91.2"
                        stroke="#ffffff"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        opacity={darkMode ? '0.68' : '0.82'}
                    />
                </g>
            </svg>
        </div>
    );
}

export default function LandingBackground({ tilt = { x: 0, y: 0 } }) {
    const webglMountRef = useRef(null);
    const darkMode = useStore((s) => s.darkMode);

    // Subtle WebGL 3D Floating Water Droplet & Caustic Particle Field
    useEffect(() => {
        const mount = webglMountRef.current;
        if (!mount || typeof window === 'undefined' || !isWebGLAvailable()) return;

        let renderer = null;
        let dropGeo = null;
        let dropMat = null;
        let timer = null;
        let frameId = null;
        let handleResize = null;

        try {
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(
                45,
                window.innerWidth / window.innerHeight,
                0.1,
                100
            );
            camera.position.z = 12;

            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'low-power'
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
            renderer.setSize(window.innerWidth, window.innerHeight);
            mount.appendChild(renderer.domElement);

            const ambient = new THREE.AmbientLight(0xffffff, darkMode ? 1.1 : 1.5);
            scene.add(ambient);

            const keyLight = new THREE.PointLight(0x38bdf8, darkMode ? 5 : 3.5, 40);
            keyLight.position.set(-6, 5, 8);
            scene.add(keyLight);

            const limeLight = new THREE.PointLight(0x8db600, darkMode ? 4.5 : 3.2, 40);
            limeLight.position.set(6, -4, 8);
            scene.add(limeLight);

            dropGeo = new THREE.SphereGeometry(0.32, 20, 20);
            const pos = dropGeo.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                const y = pos.getY(i);
                if (y > 0) {
                    const taper = Math.max(0.12, 1 - (y / 0.32) * 0.65);
                    pos.setX(i, pos.getX(i) * taper);
                    pos.setZ(i, pos.getZ(i) * taper);
                    pos.setY(i, y * 1.42);
                }
            }
            dropGeo.computeVertexNormals();

            dropMat = new THREE.MeshPhysicalMaterial({
                color: darkMode ? 0x38bdf8 : 0x7dd3fc,
                emissive: 0x8db600,
                emissiveIntensity: darkMode ? 0.18 : 0.1,
                transparent: true,
                opacity: darkMode ? 0.45 : 0.55,
                roughness: 0.06,
                clearcoat: 1.0
            });

            const drops = Array.from({ length: 14 }, (_, idx) => {
                const mesh = new THREE.Mesh(dropGeo, dropMat);
                const x = (((idx * 37) % 100) / 100) * 18 - 9;
                const y = (((idx * 53) % 100) / 100) * 11 - 5.5;
                const z = (((idx * 29) % 100) / 100) * 5 - 3.5;
                const scale = 0.4 + (idx % 4) * 0.28;
                mesh.position.set(x, y, z);
                mesh.scale.setScalar(scale);
                scene.add(mesh);
                return {
                    mesh,
                    baseY: y,
                    baseX: x,
                    speed: 0.45 + (idx % 5) * 0.14,
                    phase: idx * 0.9
                };
            });

            handleResize = () => {
                if (!renderer) return;
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            };
            window.addEventListener('resize', handleResize);

            timer = new THREE.Timer();
            timer.connect(document);

            const animate = (timestamp) => {
                if (!renderer || !timer) return;
                timer.update(timestamp);
                const t = timer.getElapsed();

                drops.forEach((d) => {
                    d.mesh.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.45;
                    d.mesh.position.x = d.baseX + Math.cos(t * d.speed * 0.7 + d.phase) * 0.25;
                    d.mesh.rotation.z = Math.sin(t * 0.9 + d.phase) * 0.15;
                    d.mesh.rotation.y = t * 0.35 + d.phase;
                });
                renderer.render(scene, camera);
                frameId = requestAnimationFrame(animate);
            };
            frameId = requestAnimationFrame(animate);
        } catch (err) {
            console.warn('LandingBackground 3D layer skipped (WebGL unavailable):', err?.message || err);
            window.__SEASIDE_DISABLE_3D__ = true;
        }

        return () => {
            if (frameId) cancelAnimationFrame(frameId);
            if (handleResize) window.removeEventListener('resize', handleResize);
            if (timer) timer.dispose();
            if (dropGeo) dropGeo.dispose();
            if (dropMat) dropMat.dispose();
            if (renderer) {
                renderer.dispose();
                if (renderer.domElement && mount.contains(renderer.domElement)) {
                    mount.removeChild(renderer.domElement);
                }
            }
        };
    }, [darkMode]);

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {/* Ambient Purified Water & Lime Caustic Glows */}
            <div className="absolute top-[6%] left-[3%] w-[42vw] h-[42vw] max-w-[540px] max-h-[540px] bg-[#8DB600]/22 dark:bg-[#8DB600]/18 rounded-full blur-[130px] animate-blob" />
            <div className="absolute bottom-[6%] right-[6%] w-[38vw] h-[38vw] max-w-[480px] max-h-[480px] bg-cyan-400/25 dark:bg-cyan-500/20 rounded-full blur-[115px] animate-blob animation-delay-2000" />
            <div className="absolute top-[42%] right-[32%] w-[24vw] h-[24vw] max-w-[320px] max-h-[320px] bg-emerald-300/25 dark:bg-emerald-500/15 rounded-full blur-[95px] animate-blob animation-delay-4000" />

            {/* Live Three.js WebGL 3D Floating Droplets Layer */}
            <div ref={webglMountRef} className="absolute inset-0 opacity-85" />

            {/* Glossy Water Droplets Matching Reference Style */}
            <RealisticDropSvg
                variant="water"
                darkMode={darkMode}
                className="absolute top-[15%] right-[9%] w-20 h-24 sm:w-24 sm:h-28 animate-float-slow opacity-90"
                style={{ transform: `translate3d(${tilt.y * -1.5}px, ${tilt.x * 1.5}px, 0)` }}
            />
            <RealisticDropSvg
                variant="water"
                darkMode={darkMode}
                className="absolute bottom-[16%] left-[11%] w-24 h-28 sm:w-28 sm:h-32 animate-float-medium opacity-85"
                style={{ transform: `translate3d(${tilt.y * 1.3}px, ${tilt.x * -1.3}px, 0)` }}
            />
            <RealisticDropSvg
                variant="water"
                darkMode={darkMode}
                className="absolute top-[44%] left-[44%] w-12 h-14 sm:w-14 sm:h-16 animate-float-fast opacity-85"
                style={{ transform: `translate3d(${tilt.y * -2}px, ${tilt.x * 2}px, 0)` }}
            />
            <RealisticDropSvg
                variant="water"
                darkMode={darkMode}
                className="hidden md:block absolute bottom-[12%] right-[38%] w-11 h-13 animate-float-slow opacity-75"
                style={{ transform: `translate3d(${tilt.y * 1.6}px, ${tilt.x * 1.2}px, 0)` }}
            />

            {/* Peripheral Floating 3D Glass Station Telemetry Pills */}
            <div
                className="hidden xl:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/60 dark:bg-slate-900/45 backdrop-blur-md border border-white/80 dark:border-cyan-400/20 shadow-[0_12px_30px_rgba(6,182,212,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] absolute top-[21%] left-[41%] animate-float-medium opacity-75"
                style={{ transform: `translate3d(${tilt.y * -1.1}px, ${tilt.x * 1.1}px, 0)` }}
            >
                <div className="w-6 h-6 rounded-lg bg-cyan-500/15 dark:bg-cyan-400/15 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
                    <AnimatedLandingIcon
                        name="droplet"
                        size={16}
                        strokeColor={darkMode ? '#67e8f9' : '#0891b2'}
                        loop
                    />
                </div>
                <div className="leading-tight">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        21-Stage RO Filtration
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                        99.9% Purified Water
                    </span>
                </div>
            </div>

            <div
                className="hidden xl:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/60 dark:bg-slate-900/45 backdrop-blur-md border border-white/80 dark:border-[#8DB600]/25 shadow-[0_12px_30px_rgba(141,182,0,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] absolute bottom-[22%] right-[6%] animate-float-slow opacity-75"
                style={{ transform: `translate3d(${tilt.y * 1.2}px, ${tilt.x * -1.2}px, 0)` }}
            >
                <div className="w-6 h-6 rounded-lg bg-[#8DB600]/15 flex items-center justify-center text-[#5f7d00] dark:text-[#a3d100]">
                    <AnimatedLandingIcon
                        name="activity"
                        size={16}
                        strokeColor={darkMode ? '#a3d100' : '#5f7d00'}
                        loop
                    />
                </div>
                <div className="leading-tight">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-[#5f7d00] dark:text-[#a3d100]">
                        Station Live Sync
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                        POS • Refills • Delivery
                    </span>
                </div>
            </div>

            {/* Effervescent Rising Purified Water Micro-Bubbles */}
            {RISING_BUBBLES.map((b, idx) => (
                <span
                    key={idx}
                    className="water-micro-bubble"
                    style={{
                        left: b.left,
                        width: `${b.size}px`,
                        height: `${b.size}px`,
                        animationDuration: b.duration,
                        animationDelay: b.delay
                    }}
                />
            ))}

            {/* Subtle Undulating Coastal Water Waves along Bottom Horizon */}
            <div className="absolute bottom-0 inset-x-0 h-28 sm:h-36 overflow-hidden opacity-45 dark:opacity-25">
                <svg
                    className="w-[200%] h-full seaside-wave-slow"
                    viewBox="0 0 1440 160"
                    preserveAspectRatio="none"
                >
                    <path
                        fill="url(#seaside-wave-grad-1)"
                        d="M0,96 C240,144 480,48 720,96 C960,144 1200,48 1440,96 L1440,160 L0,160 Z"
                    />
                    <defs>
                        <linearGradient id="seaside-wave-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#8DB600" stopOpacity="0.28" />
                            <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#8DB600" stopOpacity="0.28" />
                        </linearGradient>
                    </defs>
                </svg>
            </div>
        </div>
    );
}