// src/pages/register-store.js
import React, { useState, useMemo, useEffect, useRef, useId } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import {
    Building2,
    Clock,
    ShieldCheck,
    Copy,
    Check,
    Palette,
    Sun,
    Moon,
    Mail,
    Home,
    Receipt,
    ScanLine,
    Droplets,
    Sparkles,
    Activity,
    Wallet
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isWebGLAvailable } from '../components/SafeWebGL';
import { logActivity } from '../hooks/useActivityLogs';
import {
    FREE_TIER_ALLOWED_PATHS,
    FREE_TIER_DAILY_SCAN_LIMIT,
} from '../hooks/useStores';

const BRAND_PRESETS = [
    { name: 'GoodLedger Green', hex: '#6abf45' },
    { name: 'Aqua Cyan', hex: '#06b6d4' },
    { name: 'Ocean Blue', hex: '#3b82f6' },
    { name: 'Emerald', hex: '#10b981' },
    { name: 'Amber Gold', hex: '#f59e0b' },
    { name: 'Royal Indigo', hex: '#6366f1' },
];

const DEMO_SCAN_ROWS = [
    { customer: 'Danny Store', qty: '12 × ₱20', tag: 'Paid' },
    { customer: 'Ramos Eatery', qty: '15 × ₱20', tag: 'Utang' },
    { customer: 'Myra Home', qty: '8 × ₱25', tag: 'Paid' },
];

const POS_HOTKEYS = [
    { key: '1', label: 'Round 20L' },
    { key: '2', label: 'Slim 20L' },
    { key: '3', label: 'Delivery' },
    { key: 'F2', label: 'Utang' },
];

function sanitizeSlug(raw) {
    return String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function getManilaIsoNow() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).formatToParts(new Date());
        const get = (t) => parts.find((p) => p.type === t)?.value || '00';
        return new Date(
            `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}+08:00`
        ).toISOString();
    } catch {
        return new Date().toISOString();
    }
}

async function seedStoreBusinessSettings({ storeId, businessName, email, phone, brandColor }) {
    const candidates = [
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
            brand_color: brandColor,
        },
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
            logo_url: '/logo-square.png',
        },
        {
            store_id: storeId,
            business_name: businessName,
            email,
            contact_number: phone,
        },
        {
            store_id: storeId,
            business_name: businessName,
        },
    ];

    for (const candidate of candidates) {
        const { error } = await supabase
            .from('business_settings')
            .insert([candidate]);

        if (!error) return;

        const msg = String(error.message || '');
        const isSchemaMismatch =
            error.code === 'PGRST204' ||
            msg.includes('schema cache') ||
            msg.includes('does not exist');

        if (!isSchemaMismatch) {
            console.warn('business_settings setup warning:', error.message);
            return;
        }
    }
}

/**
 * Live Three.js WebGL 3D Spatial Backdrop featuring:
 * - Floating 3D 20L Water Carboys
 * - Extruded 3D Glass Ledger Slabs
 * - Gyroscopic Brand-Synced Orbital Data Rings & Purified Water Droplets
 */
function GoodLedgerSetup3DScene({ brandColor = '#6abf45', darkMode = false }) {
    const mountRef = useRef(null);
    const dynamicRefs = useRef({
        accentLight: null,
        accentMaterials: [],
        glassMaterials: [],
        ambientLight: null,
    });

    useEffect(() => {
        const mount = mountRef.current;
        if (!mount || typeof window === 'undefined' || !isWebGLAvailable()) return;

        let renderer = null;
        let timer = null;
        let frameId = null;
        const disposables = [];
        const track = (item) => {
            if (item) disposables.push(item);
            return item;
        };

        let pointerX = 0;
        let pointerY = 0;

        const onPointerMove = (e) => {
            pointerX = (e.clientX / window.innerWidth) * 2 - 1;
            pointerY = (e.clientY / window.innerHeight) * 2 - 1;
        };

        let onResize = null;

        try {
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(
                42,
                window.innerWidth / window.innerHeight,
                0.1,
                100
            );
            camera.position.set(0, 0, 13.5);

            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'low-power',
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.15;
            mount.appendChild(renderer.domElement);

            const accentThreeColor = new THREE.Color(brandColor || '#6abf45');

            const ambientLight = new THREE.AmbientLight(0xffffff, darkMode ? 1.15 : 1.65);
            scene.add(ambientLight);

            const keyLight = new THREE.DirectionalLight(0xffffff, darkMode ? 2.2 : 1.9);
            keyLight.position.set(5, 7, 8);
            scene.add(keyLight);

            const cyanRim = new THREE.PointLight(0x38bdf8, darkMode ? 5.5 : 3.8, 35);
            cyanRim.position.set(-8, 4, 6);
            scene.add(cyanRim);

            const accentLight = new THREE.PointLight(accentThreeColor, darkMode ? 6.0 : 4.2, 38);
            accentLight.position.set(8, -3, 7);
            scene.add(accentLight);

            const worldGroup = new THREE.Group();
            scene.add(worldGroup);

            const accentMat = track(
                new THREE.MeshPhysicalMaterial({
                    color: accentThreeColor,
                    emissive: accentThreeColor,
                    emissiveIntensity: darkMode ? 0.42 : 0.22,
                    roughness: 0.18,
                    metalness: 0.15,
                    clearcoat: 0.9,
                    transparent: true,
                    opacity: 0.88,
                })
            );

            const waterShellMat = track(
                new THREE.MeshPhysicalMaterial({
                    color: darkMode ? 0x38bdf8 : 0x7dd3fc,
                    emissive: 0x0284c7,
                    emissiveIntensity: darkMode ? 0.24 : 0.1,
                    roughness: 0.08,
                    metalness: 0.05,
                    clearcoat: 1.0,
                    transparent: true,
                    opacity: darkMode ? 0.48 : 0.54,
                })
            );

            const glassSlabMat = track(
                new THREE.MeshPhysicalMaterial({
                    color: darkMode ? 0x1e293b : 0xffffff,
                    emissive: accentThreeColor,
                    emissiveIntensity: darkMode ? 0.12 : 0.05,
                    roughness: 0.12,
                    metalness: 0.08,
                    clearcoat: 1.0,
                    transparent: true,
                    opacity: darkMode ? 0.44 : 0.56,
                })
            );

            dynamicRefs.current = {
                accentLight,
                accentMaterials: [accentMat],
                glassMaterials: [glassSlabMat],
                ambientLight,
            };

            // 1. 3D Mini 20L Water Carboy Geometry
            const jugPoints = [
                new THREE.Vector2(0.0, -0.75),
                new THREE.Vector2(0.46, -0.75),
                new THREE.Vector2(0.54, -0.66),
                new THREE.Vector2(0.55, 0.36),
                new THREE.Vector2(0.46, 0.52),
                new THREE.Vector2(0.18, 0.66),
                new THREE.Vector2(0.15, 0.84),
            ];
            const jugGeo = track(new THREE.LatheGeometry(jugPoints, 32));
            const capGeo = track(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24));
            const ringBandGeo = track(new THREE.TorusGeometry(0.55, 0.025, 12, 36));
            ringBandGeo.rotateX(Math.PI / 2);

            const createMiniCarboy = () => {
                const g = new THREE.Group();
                g.add(new THREE.Mesh(jugGeo, waterShellMat));
                const cap = new THREE.Mesh(capGeo, accentMat);
                cap.position.y = 0.88;
                g.add(cap);
                const band1 = new THREE.Mesh(ringBandGeo, accentMat);
                band1.position.y = 0.22;
                g.add(band1);
                const band2 = new THREE.Mesh(ringBandGeo, accentMat);
                band2.position.y = -0.28;
                g.add(band2);
                return g;
            };

            // 2. 3D Spatial Ledger / POS Slab Geometry
            const slabShape = new THREE.Shape();
            const sw = 1.15;
            const sh = 1.48;
            const sr = 0.18;
            slabShape.moveTo(-sw / 2 + sr, -sh / 2);
            slabShape.lineTo(sw / 2 - sr, -sh / 2);
            slabShape.quadraticCurveTo(sw / 2, -sh / 2, sw / 2, -sh / 2 + sr);
            slabShape.lineTo(sw / 2, sh / 2 - sr);
            slabShape.quadraticCurveTo(sw / 2, sh / 2, sw / 2 - sr, sh / 2);
            slabShape.lineTo(-sw / 2 + sr, sh / 2);
            slabShape.quadraticCurveTo(-sw / 2, sh / 2, -sw / 2, sh / 2 - sr);
            slabShape.lineTo(-sw / 2, -sh / 2 + sr);
            slabShape.quadraticCurveTo(-sw / 2, -sh / 2, -sw / 2 + sr, -sh / 2);

            const slabGeo = track(
                new THREE.ExtrudeGeometry(slabShape, {
                    depth: 0.08,
                    bevelEnabled: true,
                    bevelSegments: 3,
                    steps: 1,
                    bevelSize: 0.03,
                    bevelThickness: 0.03,
                })
            );
            const barGeo = track(new THREE.BoxGeometry(0.72, 0.07, 0.04));

            const createLedgerSlab = () => {
                const g = new THREE.Group();
                g.add(new THREE.Mesh(slabGeo, glassSlabMat));
                [-0.32, 0.0, 0.32].forEach((py, idx) => {
                    const bar = new THREE.Mesh(barGeo, idx === 1 ? accentMat : waterShellMat);
                    bar.position.set(idx === 2 ? -0.1 : 0, py, 0.1);
                    if (idx === 2) bar.scale.x = 0.72;
                    g.add(bar);
                });
                return g;
            };

            // 3. 3D Gyroscopic Data Ring
            const outerRingGeo = track(new THREE.TorusGeometry(0.82, 0.026, 16, 56));
            const innerRingGeo = track(new THREE.TorusGeometry(0.58, 0.022, 16, 48));
            const coreOctaGeo = track(new THREE.OctahedronGeometry(0.24, 0));

            const createGyroNode = () => {
                const g = new THREE.Group();
                const r1 = new THREE.Mesh(outerRingGeo, accentMat);
                const r2 = new THREE.Mesh(innerRingGeo, waterShellMat);
                r2.rotation.x = Math.PI / 2.6;
                const core = new THREE.Mesh(coreOctaGeo, accentMat);
                g.add(r1, r2, core);
                return { group: g, r1, r2, core };
            };

            const animatedItems = [];
            const placements = [
                { type: 'carboy', x: -6.4, y: 2.3, z: -1.2, scale: 1.05, speed: 0.8, phase: 0.2 },
                { type: 'carboy', x: 6.6, y: -2.1, z: -1.6, scale: 0.96, speed: 0.72, phase: 2.1 },
                { type: 'slab', x: -6.9, y: -2.2, z: -2.0, scale: 0.88, speed: 0.65, phase: 1.4 },
                { type: 'slab', x: 6.8, y: 2.4, z: -1.8, scale: 0.92, speed: 0.7, phase: 3.3 },
            ];

            placements.forEach((p) => {
                const obj = p.type === 'carboy' ? createMiniCarboy() : createLedgerSlab();
                obj.position.set(p.x, p.y, p.z);
                obj.scale.setScalar(p.scale);
                worldGroup.add(obj);
                animatedItems.push({ ...p, obj });
            });

            const gyroLeft = createGyroNode();
            gyroLeft.group.position.set(-4.6, 0.1, -3.2);
            gyroLeft.group.scale.setScalar(0.85);
            worldGroup.add(gyroLeft.group);

            const gyroRight = createGyroNode();
            gyroRight.group.position.set(4.8, 0.3, -3.4);
            gyroRight.group.scale.setScalar(0.85);
            worldGroup.add(gyroRight.group);

            // 4. Floating 3D Water Micro-Droplets
            const dropGeo = track(new THREE.SphereGeometry(0.11, 14, 14));
            const droplets = Array.from({ length: 16 }, (_, idx) => {
                const mesh = new THREE.Mesh(dropGeo, idx % 3 === 0 ? accentMat : waterShellMat);
                const side = idx % 2 === 0 ? -1 : 1;
                const x = side * (3.6 + ((idx * 19) % 45) / 10);
                const y = (((idx * 31) % 100) / 100) * 9 - 4.5;
                const z = -1.5 - (idx % 4) * 0.9;
                mesh.position.set(x, y, z);
                mesh.scale.setScalar(0.55 + (idx % 4) * 0.25);
                worldGroup.add(mesh);
                return { mesh, baseX: x, baseY: y, speed: 0.5 + (idx % 5) * 0.15, phase: idx * 0.7 };
            });

            onResize = () => {
                if (!renderer) return;
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            };

            window.addEventListener('pointermove', onPointerMove, { passive: true });
            window.addEventListener('resize', onResize);

            timer = new THREE.Timer();
            timer.connect?.(document);

            const animate = (timestamp) => {
                if (!renderer || !timer) return;
                timer.update(timestamp);
                const t = timer.getElapsed();

                worldGroup.rotation.y += (pointerX * 0.14 - worldGroup.rotation.y) * 0.05;
                worldGroup.rotation.x += (pointerY * 0.08 - worldGroup.rotation.x) * 0.05;

                animatedItems.forEach((item) => {
                    item.obj.position.y = item.y + Math.sin(t * item.speed + item.phase) * 0.36;
                    item.obj.rotation.y = Math.sin(t * 0.45 + item.phase) * 0.42;
                    item.obj.rotation.z = Math.cos(t * 0.5 + item.phase) * 0.12;
                });

                [gyroLeft, gyroRight].forEach((gyro, idx) => {
                    const dir = idx === 0 ? 1 : -1;
                    gyro.r1.rotation.x = t * 0.65 * dir;
                    gyro.r1.rotation.y = t * 0.45;
                    gyro.r2.rotation.y = -t * 0.8 * dir;
                    gyro.r2.rotation.z = t * 0.55;
                    gyro.core.rotation.x = t * 0.9;
                    gyro.core.rotation.y = t * 1.1;
                    gyro.group.position.y = (idx === 0 ? 0.1 : 0.3) + Math.sin(t * 0.9 + idx * 2) * 0.28;
                });

                droplets.forEach((d) => {
                    d.mesh.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.55;
                    d.mesh.position.x = d.baseX + Math.cos(t * d.speed * 0.7 + d.phase) * 0.22;
                });

                renderer.render(scene, camera);
                frameId = requestAnimationFrame(animate);
            };

            frameId = requestAnimationFrame(animate);
        } catch (err) {
            console.warn('RegisterStore 3D scene skipped:', err?.message || err);
        }

        return () => {
            if (frameId) cancelAnimationFrame(frameId);
            window.removeEventListener('pointermove', onPointerMove);
            if (onResize) window.removeEventListener('resize', onResize);
            timer?.dispose?.();
            disposables.forEach((d) => d?.dispose?.());
            if (renderer) {
                renderer.dispose();
                if (renderer.domElement && mount.contains(renderer.domElement)) {
                    mount.removeChild(renderer.domElement);
                }
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const { accentLight, accentMaterials, glassMaterials, ambientLight } = dynamicRefs.current;
        const nextColor = new THREE.Color(brandColor || '#6abf45');

        if (accentLight) {
            accentLight.color.copy(nextColor);
            accentLight.intensity = darkMode ? 6.0 : 4.2;
        }
        if (ambientLight) {
            ambientLight.intensity = darkMode ? 1.15 : 1.65;
        }
        accentMaterials.forEach((mat) => {
            mat.color.copy(nextColor);
            mat.emissive.copy(nextColor);
            mat.emissiveIntensity = darkMode ? 0.42 : 0.22;
        });
        glassMaterials.forEach((mat) => {
            mat.color.setHex(darkMode ? 0x1e293b : 0xffffff);
            mat.emissive.copy(nextColor);
            mat.emissiveIntensity = darkMode ? 0.14 : 0.05;
            mat.opacity = darkMode ? 0.44 : 0.56;
        });
    }, [brandColor, darkMode]);

    return (
        <div
            ref={mountRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[1] overflow-hidden opacity-90"
        />
    );
}

/**
 * 3D-Perspective Animated Floating GoodLedger System Pods (Desktop Flanks)
 */
function FloatingGoodLedgerWidgets({ brandColor, storeName, previewSlug }) {
    const [activeHotkey, setActiveHotkey] = useState(0);

    useEffect(() => {
        const id = setInterval(() => {
            setActiveHotkey((prev) => (prev + 1) % POS_HOTKEYS.length);
        }, 1400);
        return () => clearInterval(id);
    }, []);

    const liveTitle = String(storeName || '').trim() || 'ClearSpring Station';

    return (
        <div
            aria-hidden="true"
            className="hidden xl:block pointer-events-none fixed inset-0 z-[2] overflow-hidden select-none"
        >
            {/* LEFT UPPER: Live AI Handwritten Sheet Scanner Pod */}
            <motion.div
                animate={{ y: [0, -10, 0], rotateY: [8, 12, 8], rotateX: [3, -2, 3] }}
                transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute top-16 left-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)]"
            >
                <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                        <div
                            className="w-7 h-7 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: `${brandColor}22`, color: brandColor }}
                        >
                            <ScanLine className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                                AI Sheet Scanner
                            </div>
                            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-300">
                                Rider Notebook OCR
                            </div>
                        </div>
                    </div>
                    <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-mono font-extrabold border"
                        style={{
                            backgroundColor: `${brandColor}18`,
                            color: brandColor,
                            borderColor: `${brandColor}45`,
                        }}
                    >
                        LIVE
                    </span>
                </div>

                <div className="relative rounded-xl p-2 bg-slate-100/90 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 overflow-hidden space-y-1.5">
                    <div
                        className="gl-scan-laser absolute inset-x-0 h-[2px] z-10"
                        style={{
                            background: `linear-gradient(90deg, transparent, ${brandColor}, #38bdf8, transparent)`,
                            boxShadow: `0 0 10px ${brandColor}`,
                        }}
                    />
                    {DEMO_SCAN_ROWS.map((row) => (
                        <div
                            key={row.customer}
                            className="flex items-center justify-between px-2 py-1 rounded-lg bg-white/90 dark:bg-slate-900/90 text-[10px]"
                        >
                            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                {row.customer}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                <span className="text-slate-500 dark:text-slate-300">{row.qty}</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded font-sans font-extrabold text-[9px] ${
                                        row.tag === 'Utang'
                                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                            : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                >
                                    {row.tag}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* LEFT LOWER: Live Reactive Storefront & Brand Workspace Preview */}
            <motion.div
                animate={{ y: [0, 10, 0], rotateY: [10, 6, 10], rotateX: [-2, 3, -2] }}
                transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute bottom-16 left-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        Live Tenant Preview
                    </span>
                    <Sparkles className="w-3.5 h-3.5" style={{ color: brandColor }} />
                </div>

                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-100/85 dark:bg-slate-950/85 border border-slate-200/75 dark:border-white/10">
                    <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs transition-colors duration-300"
                        style={{ backgroundColor: brandColor }}
                    >
                        {liveTitle.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                            {liveTitle}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-300 truncate">
                            /?store={previewSlug}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: brandColor }}
                        />
                        Isolated Store Data
                    </span>
                    <span className="font-mono">{brandColor.toUpperCase()}</span>
                </div>
            </motion.div>

            {/* RIGHT UPPER: Spatial Glass POS & Sequentially Pulsing 3D Hotkeys */}
            <motion.div
                animate={{ y: [0, -11, 0], rotateY: [-8, -12, -8], rotateX: [2, -3, 2] }}
                transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute top-16 right-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div
                            className="w-7 h-7 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: `${brandColor}22`, color: brandColor }}
                        >
                            <Receipt className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                                Spatial Counter POS
                            </div>
                            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-300">
                                1-Key Checkout &amp; Z-Read
                            </div>
                        </div>
                    </div>
                    <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                    {POS_HOTKEYS.map((hk, idx) => {
                        const isLit = idx === activeHotkey;
                        return (
                            <div
                                key={hk.key}
                                style={
                                    isLit
                                        ? {
                                            borderColor: brandColor,
                                            backgroundColor: `${brandColor}20`,
                                            boxShadow: `0 4px 12px -2px ${brandColor}45`,
                                        }
                                        : undefined
                                }
                                className={`px-2 py-1.5 rounded-xl border text-[10px] flex items-center gap-1.5 transition-all duration-300 ${
                                    isLit
                                        ? 'scale-[1.03]'
                                        : 'bg-slate-100/80 dark:bg-slate-950/80 border-slate-200/75 dark:border-white/10'
                                }`}
                            >
                                <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-300/80 dark:border-white/15 font-mono font-black text-[9px] text-slate-900 dark:text-white shadow-2xs">
                                    {hk.key}
                                </kbd>
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                    {hk.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </motion.div>

            {/* RIGHT LOWER: 21-Stage RO Filtration & Per-Jug Payroll Telemetry */}
            <motion.div
                animate={{ y: [0, 9, 0], rotateY: [-10, -6, -10], rotateX: [-3, 2, -3] }}
                transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ perspective: 1000 }}
                className="absolute bottom-16 right-8 w-64 rounded-2xl p-3.5 bg-white/88 dark:bg-[#0e1422]/92 backdrop-blur-xl border border-slate-200/85 dark:border-white/15 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.8)] space-y-2.5"
            >
                <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 44 44" className="w-10 h-10 gl-ro-ring">
                            <circle
                                cx="22"
                                cy="22"
                                r="18"
                                stroke="currentColor"
                                className="text-slate-200 dark:text-slate-800"
                                strokeWidth="3.5"
                                fill="none"
                            />
                            <circle
                                cx="22"
                                cy="22"
                                r="18"
                                stroke={brandColor}
                                strokeWidth="3.5"
                                strokeDasharray="76 38"
                                strokeLinecap="round"
                                fill="none"
                            />
                        </svg>
                        <Droplets className="w-4 h-4 text-sky-500 absolute" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-[11px] font-black text-slate-900 dark:text-white">
                            RO Filter &amp; Lab Sync
                        </div>
                        <div className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-300">
                            TDS: 002 PPM • 21-Stage
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-100/85 dark:bg-slate-950/85 border border-slate-200/75 dark:border-white/10 text-[10px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                        <Wallet className="w-3.5 h-3.5" style={{ color: brandColor }} />
                        Rider Per-Jug Payroll
                    </span>
                    <span className="font-mono font-black" style={{ color: brandColor }}>
                        Auto
                    </span>
                </div>
            </motion.div>
        </div>
    );
}

export default function RegisterStorePage() {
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
    const [errorMsg, setErrorMsg] = useState('');
    const [createdStore, setCreatedStore] = useState(null);
    const [copiedLink, setCopiedLink] = useState(false);

    // Volt Station-Architect Mascot Interactive State
    const [eyesClosed, setEyesClosed] = useState(false);
    const [celebrateEyes, setCelebrateEyes] = useState(false);
    const [focusedField, setFocusedField] = useState(null);
    const [colorNotice, setColorNotice] = useState('');
    const [eyeTrack, setEyeTrack] = useState({ x: 0, y: 0 });

    useEffect(() => {
        if (typeof window === 'undefined') return;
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

    const handleCopyTenantUrl = async () => {
        try {
            await navigator.clipboard.writeText(tenantLoginUrl);
            setCopiedLink(true);
            addToast?.({
                title: 'Store Link Copied',
                description: 'Bookmark this link—it will unlock once approved (less than 24 hours).',
                variant: 'success',
            });
            setTimeout(() => setCopiedLink(false), 2200);
        } catch {
            // Ignore clipboard permission errors
        }
    };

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

        if (form.password.length < 6) {
            setErrorMsg('Password must be at least 6 characters long.');
            return;
        }

        setSubmitting(true);
        setEyesClosed(false);
        setCelebrateEyes(true);
        let insertedStoreId = null;

        try {
            const [slugCheck, emailCheck] = await Promise.all([
                supabase.from('stores').select('id').eq('slug', cleanSlug).maybeSingle(),
                supabase.from('users').select('id').ilike('email', cleanEmail).maybeSingle(),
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

            const safeAdmin = { ...newAdmin, isAdmin: true, isDemo: false };
            delete safeAdmin.password;

            await logActivity({
                user: { ...safeAdmin, store_id: 1 },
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

    // Scoped SVG IDs matching VoltAuthCard's metallic Apple-Green shaders
    const ids = {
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
                /* Clean Browser Autofill in Light & Dark Mode */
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

                /* Floating Widgets Laser & RO Gauge */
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

                /* ==================== VOLT METALLIC APPLE-GREEN ARCHITECT STYLES ==================== */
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

                /* Volt OLED Eyes & Tongue Smile */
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

                /* Left Hand Hologram Projector & Spinning 3D Store Cube */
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

                /* Right Hand Ratcheting Smart Wrench & Blueprint Chip */
                @keyframes glWrenchRatchet {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    30% { transform: translateY(-4px) rotate(-14deg); }
                    60% { transform: translateY(-1px) rotate(7deg); }
                }
                .gl-register-root .wrench-ratchet-hand {
                    animation: glWrenchRatchet 2.6s ease-in-out infinite;
                    transform-origin: 24px 58px;
                }

                /* Hydro-Thruster Hover Boots (Matching VoltAuthCard 1-to-1) */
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

            {/* Ambient Spatial Grid & Brand Bokeh Orbs */}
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

            {/* Live Three.js 3D Floating Carboys, Glass Ledger Slabs & Gyroscopic Data Rings */}
            <GoodLedgerSetup3DScene brandColor={form.brandColor} darkMode={darkMode} />

            {/* 3D-Perspective Animated GoodLedger Feature Pods */}
            <FloatingGoodLedgerWidgets
                brandColor={form.brandColor}
                storeName={form.storeName}
                previewSlug={previewSlug}
            />

            {/* ==================== CENTER STAGE: VOLT STATION-ARCHITECT ROBOT + SETUP CARD ==================== */}
            <div className="relative z-10 w-full max-w-xl my-auto pb-14 flex flex-col items-center">
                {/* Volt Dialogue Speech Bubble */}
                <section
                    aria-label="Robot dialogue"
                    className="bubble-float flex flex-col items-center mb-3 z-30"
                >
                    <div
                        style={{ borderColor: `${form.brandColor}55` }}
                        className="bg-[#0f172a] border shadow-lg shadow-black/45 px-3.5 py-1 rounded-full text-center flex items-center gap-2 max-w-[360px] sm:max-w-[430px]"
                    >
                        <span
                            className="w-2 h-2 rounded-full animate-pulse shrink-0"
                            style={{
                                backgroundColor: form.brandColor,
                                boxShadow: `0 0 8px ${form.brandColor}`,
                            }}
                        />
                        <p className="text-[11.5px] font-semibold text-slate-100 tracking-tight leading-tight select-none">
                            {voltSpeechMessage}
                        </p>
                    </div>
                    <div className="relative flex justify-center -mt-[1px]">
                        <div className="speech-tail-dark" />
                        <div className="speech-tail-dark-inner absolute -top-[1px]" />
                    </div>
                </section>

                {/* Volt Metallic Apple-Green Head with Architect Laser Helmet Crest */}
                <div className="robot-architect-bob relative flex items-center justify-center z-10 -mb-[20px] select-none pointer-events-none">
                    <div className="relative w-[104px] h-[80px] flex items-center justify-center">
                        {/* Architect Hard-Hat / Dual-Lens Laser Level Crest */}
                        <div className="apple-metal-crest absolute -top-3 inset-x-4 h-4 rounded-t-xl z-20 flex items-center justify-center px-2">
                            <div className="px-2 py-[1.5px] rounded-full bg-[#070b14] border border-lime-200/70 flex items-center gap-1 shadow-xs">
                                <span
                                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                                    style={{
                                        backgroundColor: form.brandColor,
                                        boxShadow: `0 0 6px ${form.brandColor}`,
                                    }}
                                />
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_5px_#38bdf8]" />
                            </div>
                        </div>

                        {/* Metallic Side Ear Bolts */}
                        <div className="apple-metal-bolt apple-shimmer-surface absolute -left-2 top-[29px] w-2.5 h-3.5 rounded-l-md z-0" />
                        <div className="apple-metal-bolt apple-shimmer-surface shimmer-delay-right absolute -right-2 top-[29px] w-2.5 h-3.5 rounded-r-md z-0" />

                        {/* Metallic Apple-Green Rounded Head Chassis */}
                        <div className="apple-metal-head apple-shimmer-surface shimmer-delay-head w-full h-full rounded-[20px] p-[5px] flex items-center justify-center relative z-10">
                            <div className="absolute top-[2px] inset-x-3 h-[5px] rounded-full bg-gradient-to-b from-white/75 to-transparent pointer-events-none z-20" />

                            {/* Glossy Dark OLED Visor */}
                            <div className="w-full h-full bg-[#070b14] rounded-[15px] p-1.5 flex flex-col items-center justify-center relative z-20 overflow-hidden border border-[#1a2e05]/80 shadow-inner">
                                <div className="absolute -top-3 -left-3 w-12 h-8 bg-white/5 rotate-[-18deg] rounded-full pointer-events-none" />

                                {/* Cursor-Tracking / Password-Closing Glowing Eyes */}
                                <div
                                    style={
                                        !eyesClosed
                                            ? {
                                                transform: `translate3d(${eyeTrack.x}px, ${eyeTrack.y}px, 0)`,
                                            }
                                            : undefined
                                    }
                                    className={`flex items-center justify-between w-[52px] mb-1 px-1 relative transition-transform duration-150 ${
                                        eyesClosed ? 'eyes-closed' : ''
                                    }`}
                                >
                                    <div
                                        className={`robot-eye ${!eyesClosed ? 'eye-blink' : ''} ${
                                            celebrateEyes ? 'celebrate' : ''
                                        }`}
                                    />
                                    <div
                                        className={`robot-eye ${!eyesClosed ? 'eye-blink' : ''} ${
                                            celebrateEyes ? 'celebrate' : ''
                                        }`}
                                    />
                                </div>

                                {/* Signature Curved Lime Smile + Peeking Tongue */}
                                <div className="relative flex items-center justify-center w-6 h-2.5">
                                    <svg
                                        className="w-6 h-2.5 overflow-visible drop-shadow-[0_0_6px_rgba(163,230,53,0.9)]"
                                        fill="none"
                                        viewBox="0 0 24 12"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M3 3.5C6.5 10 17.5 10 21 3.5"
                                            stroke="#a3e635"
                                            strokeLinecap="round"
                                            strokeWidth="2.5"
                                        />
                                        <ellipse
                                            cx="16"
                                            cy="6.2"
                                            fill="#84cc16"
                                            rx="2.5"
                                            ry="2.2"
                                            stroke="#bef264"
                                            strokeWidth="0.8"
                                        />
                                    </svg>
                                    <div className="gulp-swallow absolute -bottom-1 right-1 w-3 h-2 rounded-full bg-lime-400/30 blur-[1px] pointer-events-none" />
                                </div>

                                {/* Cheek Blush LEDs */}
                                <div className="gulp-swallow absolute bottom-1.5 left-2.5 w-2 h-1.5 bg-lime-400/80 rounded-full blur-[0.6px]" />
                                <div className="gulp-swallow absolute bottom-1.5 right-2.5 w-2 h-1.5 bg-lime-400/80 rounded-full blur-[0.6px]" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Setup Card Wrapper with Architect Hands on Top & Hydro-Thruster Boots Underneath */}
                <div className="relative w-full z-20">
                    {/* LEFT ARCHITECT HAND: Metallic Apple-Green Holo-Projector Palm + Spinning 3D Store Cube */}
                    <div
                        aria-hidden="true"
                        className="projector-hand-float absolute -top-[64px] left-4 sm:left-11 z-30 pointer-events-none select-none flex flex-col items-center"
                    >
                        {/* Spinning 3D Holographic Storefront Cube */}
                        <div
                            style={{ perspective: '380px' }}
                            className="w-9 h-9 flex items-center justify-center -mb-1.5 z-20"
                        >
                            <div
                                style={{
                                    borderColor: form.brandColor,
                                    backgroundColor: `${form.brandColor}28`,
                                    boxShadow: `0 0 14px ${form.brandColor}88, inset 0 0 8px rgba(56, 189, 248, 0.55)`,
                                }}
                                className="holo-store-cube w-6 h-6 rounded-lg border-2 flex items-center justify-center backdrop-blur-xs"
                            >
                                <Building2 className="w-3.5 h-3.5 text-sky-200 drop-shadow-[0_0_4px_#38bdf8]" />
                            </div>
                        </div>

                        <svg
                            width="54"
                            height="48"
                            viewBox="0 0 54 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="overflow-visible"
                        >
                            <defs>
                                <linearGradient id={ids.projBeam} x1="27" y1="22" x2="27" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor={form.brandColor} stopOpacity="0.65" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={ids.projPalm} x1="10" y1="18" x2="44" y2="38" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.projCuff} x1="16" y1="34" x2="38" y2="46" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#29410b" />
                                </linearGradient>
                                <linearGradient id={ids.projShimmer} x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.projClip}>
                                    <rect x="11" y="19" width="32" height="16" rx="8" />
                                    <rect x="16.5" y="34" width="21" height="10" rx="4" />
                                </clipPath>
                            </defs>

                            {/* Hologram Laser Cone */}
                            <polygon points="19,21 6,1 48,1 35,21" fill={`url(#${ids.projBeam})`} />

                            {/* Open Upward Metallic Apple-Green Projector Palm */}
                            <rect
                                x="11"
                                y="19"
                                width="32"
                                height="16"
                                rx="8"
                                fill={`url(#${ids.projPalm})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />
                            <rect
                                x="16.5"
                                y="34"
                                width="21"
                                height="10"
                                rx="4"
                                fill={`url(#${ids.projCuff})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />

                            <g clipPath={`url(#${ids.projClip})`}>
                                <rect
                                    x="0"
                                    y="14"
                                    width="16"
                                    height="36"
                                    fill={`url(#${ids.projShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-left-hand"
                                />
                            </g>

                            {/* Hologram Emitter Lens & Cyan Cuff LED */}
                            <ellipse cx="27" cy="21" rx="8.5" ry="2.8" fill="#0f172a" stroke="#bef264" strokeWidth="1" />
                            <ellipse cx="27" cy="21" rx="5.5" ry="1.6" fill="#38bdf8" />
                            <rect x="20" y="37.5" width="14" height="3" rx="1.5" fill="#0f172a" />
                            <rect x="21" y="38.2" width="12" height="1.6" rx="0.8" fill="#38bdf8" />
                        </svg>
                    </div>

                    {/* RIGHT ARCHITECT HAND: Metallic Apple-Green Grip + Ratcheting Smart Wrench & Blueprint Chip */}
                    <div
                        aria-hidden="true"
                        className="absolute -top-[68px] right-4 sm:right-10 z-30 pointer-events-none select-none flex items-end gap-1.5"
                    >
                        {/* Floating Mini Blueprint Spec Tag */}
                        <div className="mb-4 px-2 py-1 rounded-xl bg-[#0b1220]/95 border border-sky-400/50 shadow-[0_6px_16px_rgba(2,132,199,0.35)] flex flex-col items-center">
                            <span
                                className="text-[7px] font-black uppercase tracking-wider leading-none"
                                style={{ color: form.brandColor }}
                            >
                                BLUEPRINT
                            </span>
                            <span className="text-[7.5px] font-mono font-bold text-sky-200 leading-tight mt-0.5">
                                {form.brandColor.toUpperCase()}
                            </span>
                        </div>

                        {/* Ratcheting Smart Wrench + Metallic Apple-Green Grip */}
                        <svg
                            width="52"
                            height="68"
                            viewBox="0 0 52 68"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="wrench-ratchet-hand overflow-visible"
                        >
                            <defs>
                                <linearGradient id={ids.wrenchChrome} x1="16" y1="4" x2="36" y2="48" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f8fafc" />
                                    <stop offset="48%" stopColor="#cbd5e1" />
                                    <stop offset="100%" stopColor="#475569" />
                                </linearGradient>
                                <linearGradient id={ids.wrenchPaw} x1="10" y1="36" x2="40" y2="62" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="25%" stopColor="#bef264" />
                                    <stop offset="60%" stopColor="#84cc16" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.wrenchGrip} x1="14" y1="52" x2="36" y2="64" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#29410b" />
                                </linearGradient>
                                <linearGradient id={ids.wrenchShimmer} x1="0" y1="0" x2="16" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.wrenchClip}>
                                    <rect x="12" y="38" width="24" height="16" rx="7.5" />
                                    <rect x="15" y="53" width="18" height="10" rx="4" />
                                </clipPath>
                            </defs>

                            {/* Smart Wrench Shaft & Open Calibrator Head */}
                            <g transform="rotate(10 24 34)">
                                <rect
                                    x="20.5"
                                    y="18"
                                    width="7"
                                    height="26"
                                    rx="3.5"
                                    fill={`url(#${ids.wrenchChrome})`}
                                    stroke="#1e293b"
                                    strokeWidth="1.5"
                                />
                                {/* Wrench C-Jaw */}
                                <path
                                    d="M14 14 C14 6.5, 34 6.5, 34 14 C34 18.5, 30 21.5, 24 21.5 C18 21.5, 14 18.5, 14 14 Z"
                                    fill={`url(#${ids.wrenchChrome})`}
                                    stroke="#1e293b"
                                    strokeWidth="1.6"
                                />
                                {/* Inner Hex Bite Cutout */}
                                <path
                                    d="M19.5 6.5 L28.5 6.5 L27 14.5 L21 14.5 Z"
                                    fill="#070b14"
                                />
                                {/* Glowing Accent Calibration Arc */}
                                <circle
                                    cx="24"
                                    cy="18"
                                    r="2.4"
                                    fill={form.brandColor}
                                />
                            </g>

                            {/* Metallic Apple-Green Armored Fist Gripping Wrench */}
                            <rect
                                x="12"
                                y="38"
                                width="24"
                                height="16"
                                rx="7.5"
                                fill={`url(#${ids.wrenchPaw})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />
                            <path
                                d="M16 40.6H32"
                                stroke="#ffffff"
                                strokeOpacity="0.75"
                                strokeWidth="1.3"
                                strokeLinecap="round"
                            />
                            <rect
                                x="15"
                                y="53"
                                width="18"
                                height="10"
                                rx="4"
                                fill={`url(#${ids.wrenchGrip})`}
                                stroke="#365314"
                                strokeWidth="1.8"
                            />

                            <g clipPath={`url(#${ids.wrenchClip})`}>
                                <rect
                                    x="0"
                                    y="34"
                                    width="16"
                                    height="32"
                                    fill={`url(#${ids.wrenchShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-right-hand"
                                />
                            </g>

                            {/* Knuckle & Cuff Cyan Status Strips */}
                            <rect x="16" y="43.5" width="16" height="3.2" rx="1.6" fill="#0f172a" />
                            <rect x="17.2" y="44.3" width="13.6" height="1.6" rx="0.8" fill="#38bdf8" />
                            <rect x="18" y="56.5" width="12" height="2.8" rx="1.4" fill="#0f172a" />
                            <rect x="19" y="57.2" width="10" height="1.4" rx="0.7" fill={form.brandColor} />
                        </svg>
                    </div>

                    {/* LEFT HYDRO-THRUSTER BOOT (Matching VoltAuthCard 1-to-1) */}
                    <div
                        aria-hidden="true"
                        className="robot-foot-left absolute -bottom-11 left-8 sm:left-14 z-10 pointer-events-none flex flex-col items-center"
                    >
                        <svg
                            width="82"
                            height="54"
                            viewBox="0 0 82 54"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                        >
                            <defs>
                                <linearGradient id={ids.leftBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.leftBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#d9f99d" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.leftBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.leftBootClip}>
                                    <rect x="34" y="0" width="14" height="10" rx="2.5" />
                                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                                    <rect x="17.5" y="9" width="47" height="10" rx="5" />
                                </clipPath>
                                <linearGradient id={ids.leftBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                                    <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={ids.leftBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${ids.leftBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${ids.leftBootBody})`} stroke="#365314" strokeWidth="1.6" />
                            <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                            <g clipPath={`url(#${ids.leftBootClip})`}>
                                <rect
                                    x="0"
                                    y="-4"
                                    width="18"
                                    height="28"
                                    fill={`url(#${ids.leftBootShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-boot-left"
                                />
                            </g>

                            <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                            <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                            <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                            <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                            <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                            <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill={form.brandColor} />
                            <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                            <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                            <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${ids.leftBoosterOuter})`} className="thruster-cone" />
                            <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${ids.leftBoosterCore})`} className="thruster-cone" />

                            <ellipse cx="41" cy="25" rx="11" ry="2.2" stroke="#bef264" strokeOpacity="0.85" strokeWidth="1.2" className="booster-ring-1" />
                            <ellipse cx="41" cy="27" rx="13" ry="2.5" stroke="#38bdf8" strokeOpacity="0.8" strokeWidth="1.2" className="booster-ring-2" />

                            <circle cx="20" cy="24" r="3" stroke="#7dd3fc" strokeOpacity="0.95" strokeWidth="1.25" className="thruster-bubble-a" />
                            <circle cx="62" cy="24.5" r="3.2" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.25" className="thruster-bubble-b" />
                            <circle cx="25" cy="34" r="2.4" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-c" />
                            <circle cx="57" cy="34.5" r="2.5" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-a" />
                            <circle cx="16.5" cy="39" r="1.8" fill="#38bdf8" fillOpacity="0.8" className="thruster-bubble-b" />
                            <circle cx="65.5" cy="39" r="1.8" fill="#a3e635" fillOpacity="0.8" className="thruster-bubble-c" />
                        </svg>
                    </div>

                    {/* RIGHT HYDRO-THRUSTER BOOT (Matching VoltAuthCard 1-to-1) */}
                    <div
                        aria-hidden="true"
                        className="robot-foot-right absolute -bottom-11 right-8 sm:right-14 z-10 pointer-events-none flex flex-col items-center"
                    >
                        <svg
                            width="82"
                            height="54"
                            viewBox="0 0 82 54"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="overflow-visible drop-shadow-[0_8px_20px_rgba(56,189,248,0.65)]"
                        >
                            <defs>
                                <linearGradient id={ids.rightBootBody} x1="17" y1="8" x2="65" y2="20" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#f7fee7" />
                                    <stop offset="22%" stopColor="#bef264" />
                                    <stop offset="55%" stopColor="#84cc16" />
                                    <stop offset="85%" stopColor="#4d7c0f" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.rightBootStrut} x1="34" y1="0" x2="48" y2="10" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#d9f99d" />
                                    <stop offset="50%" stopColor="#65a30d" />
                                    <stop offset="100%" stopColor="#365314" />
                                </linearGradient>
                                <linearGradient id={ids.rightBootShimmer} x1="0" y1="0" x2="18" y2="0" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                </linearGradient>
                                <clipPath id={ids.rightBootClip}>
                                    <rect x="34" y="0" width="14" height="10" rx="2.5" />
                                    <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" />
                                    <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" />
                                    <rect x="17.5" y="9" width="47" height="10" rx="5" />
                                </clipPath>
                                <linearGradient id={ids.rightBoosterOuter} x1="41" y1="18" x2="41" y2="50" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                                    <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.48" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={ids.rightBoosterCore} x1="41" y1="18" x2="41" y2="38" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#bef264" stopOpacity="1" />
                                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            <rect x="34" y="0" width="14" height="10" rx="2.5" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.5" />
                            <path d="M12 12.5L18.5 10.5V17.5L12 16V12.5Z" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <path d="M70 12.5L63.5 10.5V17.5L70 16V12.5Z" fill={`url(#${ids.rightBootStrut})`} stroke="#365314" strokeWidth="1.3" />
                            <rect x="17.5" y="9" width="47" height="10" rx="5" fill={`url(#${ids.rightBootBody})`} stroke="#365314" strokeWidth="1.6" />
                            <path d="M22 10.7H60" stroke="white" strokeOpacity="0.78" strokeWidth="1.3" strokeLinecap="round" />

                            <g clipPath={`url(#${ids.rightBootClip})`}>
                                <rect
                                    x="0"
                                    y="-4"
                                    width="18"
                                    height="28"
                                    fill={`url(#${ids.rightBootShimmer})`}
                                    className="svg-shimmer-band svg-shimmer-boot-right"
                                />
                            </g>

                            <circle cx="41" cy="5" r="3.4" fill="#0f172a" />
                            <circle cx="41" cy="5" r="2.4" fill="#38bdf8" />
                            <circle cx="41" cy="5" r="1" fill="#e0f2fe" />

                            <rect x="20" y="11.6" width="42" height="5" rx="2.5" fill="#0f172a" fillOpacity="0.88" />
                            <rect x="21.5" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />
                            <rect x="31" y="12.2" width="20" height="3.8" rx="1.9" fill={form.brandColor} />
                            <rect x="53" y="12.4" width="7.5" height="3.4" rx="1.7" fill="#38bdf8" />

                            <rect x="29.5" y="18.5" width="23" height="3.2" rx="1.6" fill="#1a2e05" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.1" />

                            <polygon points="27,21.7 55,21.7 51,48 31,48" fill={`url(#${ids.rightBoosterOuter})`} className="thruster-cone" />
                            <polygon points="33.5,21.7 48.5,21.7 45.5,37 36.5,37" fill={`url(#${ids.rightBoosterCore})`} className="thruster-cone" />

                            <ellipse cx="41" cy="25" rx="11" ry="2.2" stroke="#bef264" strokeOpacity="0.85" strokeWidth="1.2" className="booster-ring-1" />
                            <ellipse cx="41" cy="27" rx="13" ry="2.5" stroke="#38bdf8" strokeOpacity="0.8" strokeWidth="1.2" className="booster-ring-2" />

                            <circle cx="20" cy="24.5" r="3.1" stroke="#bef264" strokeOpacity="0.9" strokeWidth="1.25" className="thruster-bubble-b" />
                            <circle cx="62" cy="24" r="2.9" stroke="#7dd3fc" strokeOpacity="0.95" strokeWidth="1.25" className="thruster-bubble-a" />
                            <circle cx="25" cy="34.5" r="2.5" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-c" />
                            <circle cx="57" cy="34" r="2.4" stroke="#a5f3fc" strokeOpacity="0.85" strokeWidth="1.15" className="thruster-bubble-b" />
                            <circle cx="16.5" cy="39" r="1.8" fill="#a3e635" fillOpacity="0.8" className="thruster-bubble-a" />
                            <circle cx="65.5" cy="39" r="1.8" fill="#38bdf8" fillOpacity="0.8" className="thruster-bubble-c" />
                        </svg>
                    </div>

                    {/* ==================== STORE SETUP GLASS FORM CARD ==================== */}
                    <div className="relative z-20 w-full rounded-[28px] bg-white/92 dark:bg-[#0e1320]/96 backdrop-blur-2xl border border-emerald-500/25 dark:border-white/15 p-6 sm:p-8 shadow-[0_24px_56px_-14px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_64px_-14px_rgba(0,0,0,0.85)] space-y-6 overflow-hidden">
                        {/* Top Brand Specular Highlight Line */}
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
                            <div className="rounded-2xl bg-amber-500/[0.07] dark:bg-amber-500/[0.1] border border-amber-500/35 p-5 sm:p-6 space-y-5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2.5 font-extrabold text-base text-slate-900 dark:text-white">
                                        <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                                        <span>Pending Owner Approval</span>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                                        Approval &lt; 24 Hours
                                    </span>
                                </div>

                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    <strong className="text-slate-900 dark:text-white">
                                        {createdStore.store.name}
                                    </strong>{' '}
                                    has been reserved on the <strong className="text-slate-900 dark:text-white">Free Tier</strong> (1 scan/day, {FREE_TIER_ALLOWED_PATHS.length} core pages) under Reference ID{' '}
                                    <span className="font-mono font-black text-slate-900 dark:text-white">
                                        #{createdStore.store.id}
                                    </span>
                                    . We&apos;ve sent a confirmation email to <strong className="text-slate-900 dark:text-white">{createdStore.admin.email}</strong>—approval takes <strong className="text-slate-900 dark:text-white">less than 24 hours</strong>.
                                </p>

                                <div className="text-xs text-slate-500 dark:text-slate-300 bg-white/75 dark:bg-slate-900/90 rounded-xl p-3.5 space-y-1.5 border border-slate-200/75 dark:border-white/10">
                                    <div className="flex items-center justify-between gap-2">
                                        <span>Store Reference ID:</span>
                                        <span className="font-mono font-black text-slate-900 dark:text-white">
                                            #{createdStore.store.id}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span>Owner Login Email:</span>
                                        <span className="text-slate-800 dark:text-slate-100 font-bold truncate">
                                            {createdStore.admin.email}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span>Estimated Approval Time:</span>
                                        <span className="text-amber-600 dark:text-amber-400 font-extrabold">
                                            Less than 24 hours
                                        </span>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-white/80 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 p-3.5 space-y-2">
                                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 block">
                                        Reserved Store Login Link (Save for Once Approved)
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-100 truncate">
                                            {tenantLoginUrl}
                                        </code>
                                        <button
                                            type="button"
                                            onClick={handleCopyTenantUrl}
                                            className="h-9 px-3 rounded-lg bg-slate-900/5 dark:bg-slate-800 hover:bg-slate-900/10 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                                        >
                                            {copiedLink ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                    <span>Copied</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5" />
                                                    <span>Copy</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                                    <Link
                                        href="/contact"
                                        style={{
                                            backgroundColor: form.brandColor,
                                            boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                                        }}
                                        className="flex-1 py-2.5 px-4 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                                    >
                                        <Mail className="w-4 h-4" />
                                        <span>Request Activation</span>
                                    </Link>

                                    <Link
                                        href="/"
                                        className="py-2.5 px-4 rounded-xl bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-100 inline-flex items-center justify-center gap-1.5"
                                    >
                                        <Home className="w-3.5 h-3.5" />
                                        <span>Return Home</span>
                                    </Link>
                                </div>
                            </div>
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
                                    <span>Free Tier ({FREE_TIER_DAILY_SCAN_LIMIT} scan/day • {FREE_TIER_ALLOWED_PATHS.length} pages). Approval takes less than 24 hours.</span>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{
                                        backgroundColor: form.brandColor,
                                        boxShadow: `0 10px 24px -6px ${form.brandColor}66`,
                                    }}
                                    className="w-full py-3 px-4 rounded-xl disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                                >
                                    <Building2 className="w-4 h-4" />
                                    <span>{submitting ? 'Submitting Store Application...' : 'Submit Free Tier Store'}</span>
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}