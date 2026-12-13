// src/components/register-store/GoodLedgerSetup3DScene.jsx
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { isWebGLAvailable } from '../SafeWebGL';

export default function GoodLedgerSetup3DScene({ brandColor = '#6abf45', darkMode = false }) {
    const mountRef = useRef(null);
    const dynamicRefs = useRef({
        accentLight: null,
        accentMaterials: [],
        glassMaterials: [],
        ambientLight: null,
    });

    useEffect(() => {
        const mount = mountRef.current;
        if (!mount || typeof window === 'undefined' || !isWebGLAvailable()) return undefined;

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