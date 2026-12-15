// src/components/landing/RefillBay3DCanvas.jsx
import React, { useEffect } from 'react';
import * as THREE from 'three';
import { isWebGLAvailable } from '../SafeWebGL';
import { buildRoundCarboy3D, buildSlimContainer3D } from './WaterStation3DModel';
import { waterSoundEngine } from '../../utils/waterSoundEngine';

export default function RefillBay3DCanvas({
                                              mountRef,
                                              simRef,
                                              finalizeRef,
                                              darkMode,
                                              isExpanded,
                                              stationName,
                                              tdsLabel,
                                              setSanitizePct,
                                              setLiters,
                                              setPhase,
                                              onWebGLUnavailable
                                          }) {
    useEffect(() => {
        const mount = mountRef.current;
        if (!mount || typeof window === 'undefined') return;

        if (!isWebGLAvailable()) {
            onWebGLUnavailable?.();
            return;
        }

        let width = mount.clientWidth || 340;
        let height = mount.clientHeight || 225;

        let renderer = null;
        let roundCarboy = null;
        let slimContainer = null;
        let timer = null;
        let animationFrameId = null;

        const disposables = [];
        const trackGeo = (g) => {
            disposables.push(g);
            return g;
        };
        const trackMat = (m) => {
            disposables.push(m);
            return m;
        };

        let isDragging = false;
        let prevX = 0;
        const onPointerDown = (e) => {
            isDragging = true;
            prevX = e.clientX;
        };
        const onPointerMove = (e) => {
            if (!isDragging) return;
            simRef.current.rotY += (e.clientX - prevX) * 0.014;
            prevX = e.clientX;
        };
        const onPointerUp = () => {
            isDragging = false;
        };

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
        camera.position.set(0, 0.35, 7.6);

        const handleResize = () => {
            if (!mount || !renderer) return;
            width = mount.clientWidth || 340;
            height = mount.clientHeight || 225;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        };

        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance'
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(width, height);
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = darkMode ? 1.24 : 1.12;
            mount.appendChild(renderer.domElement);

            scene.add(
                new THREE.AmbientLight(darkMode ? 0xe0f2fe : 0xffffff, darkMode ? 1.25 : 1.65)
            );

            const keyLight = new THREE.DirectionalLight(0xffffff, darkMode ? 2.5 : 2.2);
            keyLight.position.set(4.5, 6.5, 5.5);
            scene.add(keyLight);

            const aquaLight = new THREE.PointLight(0x38bdf8, darkMode ? 5.2 : 3.4, 20);
            aquaLight.position.set(-4.2, 2.5, 3.8);
            scene.add(aquaLight);

            const limeLight = new THREE.PointLight(0x8db600, darkMode ? 4.4 : 2.8, 20);
            limeLight.position.set(4.2, -1.5, 3.5);
            scene.add(limeLight);

            const bayGroup = new THREE.Group();
            bayGroup.position.y = -0.25;
            scene.add(bayGroup);

            const trayMat = trackMat(
                new THREE.MeshStandardMaterial({
                    color: darkMode ? 0x64748b : 0x94a3b8,
                    metalness: 0.72,
                    roughness: 0.28
                })
            );
            const trayBase = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(3.2, 0.16, 2.3)),
                trayMat
            );
            trayBase.position.y = -1.56;
            bayGroup.add(trayBase);

            const slotMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
            const slotGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.02, 1.75));
            for (let sx = -1.25; sx <= 1.25; sx += 0.28) {
                const slot = new THREE.Mesh(slotGeo, slotMat);
                slot.position.set(sx, -1.475, 0);
                bayGroup.add(slot);
            }

            const puddleMesh = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(1.38, 1.44, 0.03, 36)),
                trackMat(
                    new THREE.MeshPhysicalMaterial({
                        color: 0x38bdf8,
                        transparent: true,
                        opacity: 0.65,
                        roughness: 0.08
                    })
                )
            );
            puddleMesh.position.y = -1.46;
            puddleMesh.visible = false;
            bayGroup.add(puddleMesh);

            const nozzleGroup = new THREE.Group();
            nozzleGroup.position.set(0, 2.02, 0);

            const pipeMesh = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 28)),
                trayMat
            );
            pipeMesh.position.y = 0.28;
            nozzleGroup.add(pipeMesh);

            const collarMesh = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 28)),
                trayMat
            );
            nozzleGroup.add(collarMesh);

            const statusLedMat = trackMat(
                new THREE.MeshStandardMaterial({
                    color: 0x38bdf8,
                    emissive: 0x38bdf8,
                    emissiveIntensity: 1.4
                })
            );
            const statusLedRing = new THREE.Mesh(
                trackGeo(new THREE.TorusGeometry(0.245, 0.02, 10, 32)),
                statusLedMat
            );
            statusLedRing.rotation.x = Math.PI / 2;
            nozzleGroup.add(statusLedRing);

            const tipMesh = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.08, 0.075, 0.22, 24)),
                trackMat(
                    new THREE.MeshStandardMaterial({
                        color: 0xe2e8f0,
                        metalness: 0.85,
                        roughness: 0.18
                    })
                )
            );
            tipMesh.position.y = -0.15;
            nozzleGroup.add(tipMesh);

            bayGroup.add(nozzleGroup);

            roundCarboy = buildRoundCarboy3D({
                darkMode,
                stationName,
                initialFill: simRef.current.liters / 20,
                withCap: false
            });
            bayGroup.add(roundCarboy.group);

            slimContainer = buildSlimContainer3D({
                darkMode,
                stationName,
                tdsLabel,
                initialFill: simRef.current.liters / 20,
                withCap: false,
                showSightGauge: true
            });
            bayGroup.add(slimContainer.group);

            const targetRingMat = trackMat(
                new THREE.MeshStandardMaterial({
                    color: 0x8db600,
                    emissive: 0x8db600,
                    emissiveIntensity: 0.8,
                    transparent: true,
                    opacity: 0.72
                })
            );
            const targetRingMesh = new THREE.Mesh(
                trackGeo(new THREE.TorusGeometry(1.02, 0.018, 12, 48)),
                targetRingMat
            );
            targetRingMesh.rotation.x = Math.PI / 2;
            targetRingMesh.position.y = 0.8;
            bayGroup.add(targetRingMesh);

            const moteGeo = trackGeo(new THREE.SphereGeometry(0.038, 10, 10));
            const moteMat = trackMat(
                new THREE.MeshStandardMaterial({
                    color: 0xfacc15,
                    emissive: 0xca8a04,
                    emissiveIntensity: 0.5,
                    transparent: true,
                    opacity: 0.8
                })
            );
            const dustMotes = Array.from({ length: 16 }, (_, idx) => {
                const m = new THREE.Mesh(moteGeo, moteMat);
                const angle = (idx / 16) * Math.PI * 2;
                const r = 0.35 + (idx % 4) * 0.14;
                const y = -1.1 + (((idx * 37) % 100) / 100) * 1.85;
                m.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
                bayGroup.add(m);
                return { mesh: m, angle, r, baseY: y };
            });

            const ozoneConeGeo = trackGeo(new THREE.ConeGeometry(0.88, 2.75, 32, 1, true));
            const ozoneConeMat = trackMat(
                new THREE.MeshBasicMaterial({
                    color: 0x38bdf8,
                    transparent: true,
                    opacity: 0.26,
                    side: THREE.DoubleSide,
                    depthWrite: false
                })
            );
            const ozoneConeMesh = new THREE.Mesh(ozoneConeGeo, ozoneConeMat);
            ozoneConeMesh.position.y = 0.35;
            ozoneConeMesh.visible = false;
            bayGroup.add(ozoneConeMesh);

            const jetGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 1, 20));
            jetGeo.translate(0, -0.5, 0);
            const jetMat = trackMat(
                new THREE.MeshPhysicalMaterial({
                    color: 0x7dd3fc,
                    emissive: 0x38bdf8,
                    emissiveIntensity: 0.55,
                    transparent: true,
                    opacity: 0.88,
                    roughness: 0.05
                })
            );
            const waterJetMesh = new THREE.Mesh(jetGeo, jetMat);
            waterJetMesh.position.set(0, 1.76, 0);
            waterJetMesh.visible = false;
            bayGroup.add(waterJetMesh);

            const splashGeo = trackGeo(new THREE.SphereGeometry(0.025, 8, 8));
            const splashMat = trackMat(
                new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 })
            );
            const splashes = Array.from({ length: 18 }, () => {
                const mesh = new THREE.Mesh(splashGeo, splashMat);
                mesh.visible = false;
                bayGroup.add(mesh);
                return { mesh, vx: 0, vy: 0, vz: 0, life: 0 };
            });

            const sealRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.02, 10, 36));
            sealRingGeo.rotateX(Math.PI / 2);
            const sealRingMat = trackMat(
                new THREE.MeshBasicMaterial({
                    color: 0x8db600,
                    transparent: true,
                    opacity: 0
                })
            );
            const sealRingMesh = new THREE.Mesh(sealRingGeo, sealRingMat);
            sealRingMesh.position.y = 1.56;
            bayGroup.add(sealRingMesh);

            mount.addEventListener('pointerdown', onPointerDown);
            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            window.addEventListener('resize', handleResize);

            timer = new THREE.Timer();
            timer.connect?.(document);
            let lastTime = performance.now();

            const animate = (now) => {
                if (!renderer || !timer) return;
                timer.update(now);
                const t = timer.getElapsed();
                const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
                lastTime = now;
                const st = simRef.current;

                if (st.isHolding) {
                    if (st.phase === 'sanitize') {
                        st.sanitizePct = Math.min(100, st.sanitizePct + dt * 88);
                        if (st.sanitizePct >= 100) {
                            st.sanitizePct = 100;
                            st.isHolding = false;
                            st.phase = 'fill';
                            waterSoundEngine.stopSanitizeSpray();
                            waterSoundEngine.playSanitizeComplete();
                            setSanitizePct(100);
                            setPhase('fill');
                        }
                    } else if (st.phase === 'fill') {
                        st.liters += dt * 6.2;
                        waterSoundEngine.updateWaterFlow(st.liters);
                        if (st.liters >= 20.3) {
                            st.liters = 20.3;
                            finalizeRef.current(20.3, true);
                        }
                    }
                }

                if (st.phase === 'result' && st.capAnim > 0 && st.capAnim < 1) {
                    st.capAnim = Math.min(1, st.capAnim + dt * 4.2);
                }

                if (now - st.lastHudSync > 50) {
                    st.lastHudSync = now;
                    if (st.phase === 'sanitize') setSanitizePct(Math.round(st.sanitizePct));
                    if (st.phase === 'fill') setLiters(Number(st.liters.toFixed(2)));
                }

                const isRound = st.jugType === 'round';
                roundCarboy.group.visible = isRound;
                slimContainer.group.visible = !isRound;

                const targetNozzleZ = isRound ? 0 : 0.44;
                nozzleGroup.position.z += (targetNozzleZ - nozzleGroup.position.z) * 0.16;
                waterJetMesh.position.z = nozzleGroup.position.z;

                if (st.liters > 20.08) {
                    statusLedMat.color.setHex(0xef4444);
                    statusLedMat.emissive.setHex(0xef4444);
                } else if (st.phase === 'sanitize') {
                    statusLedMat.color.setHex(0x38bdf8);
                    statusLedMat.emissive.setHex(0x38bdf8);
                } else {
                    statusLedMat.color.setHex(0x8db600);
                    statusLedMat.emissive.setHex(0x8db600);
                }

                const activeGroup = isRound ? roundCarboy.group : slimContainer.group;
                const idleSpin = isDragging
                    ? 0
                    : st.isHolding && st.phase === 'sanitize'
                        ? Math.sin(t * 9) * 0.18
                        : Math.sin(t * 0.6) * 0.14;
                activeGroup.rotation.y = st.rotY + idleSpin;

                const fillFraction = Math.min(1.02, st.liters / 20.0);
                const capState =
                    st.phase === 'cap'
                        ? 'hover'
                        : st.phase === 'result' && st.capAnim > 0
                            ? 'snapping'
                            : 'hidden';

                if (isRound) {
                    roundCarboy.update(t, {
                        fillFraction,
                        isPouring: st.phase === 'fill' && st.isHolding,
                        capState,
                        capProgress: st.capAnim
                    });
                } else {
                    slimContainer.update(t, {
                        fillFraction,
                        capState,
                        capProgress: st.capAnim
                    });
                }

                const inSweetSpot = st.liters >= 19.5 && st.liters <= 20.08;
                const isOverflow = st.liters > 20.08;
                targetRingMesh.visible = st.phase === 'fill' || st.phase === 'cap';
                targetRingMesh.scale.set(isRound ? 1 : 0.92, isRound ? 1 : 1.15, 1);
                targetRingMat.color.setHex(isOverflow ? 0xef4444 : 0x8db600);
                targetRingMat.emissive.setHex(isOverflow ? 0xef4444 : 0x8db600);
                targetRingMat.emissiveIntensity = inSweetSpot ? 1.8 + Math.sin(t * 14) * 0.6 : 0.75;

                puddleMesh.visible = isOverflow;

                const showMotes = st.phase === 'sanitize';
                const visibleCount = showMotes
                    ? Math.ceil(dustMotes.length * (1 - st.sanitizePct / 100))
                    : 0;
                dustMotes.forEach((m, idx) => {
                    m.mesh.visible = idx < visibleCount;
                    if (m.mesh.visible) {
                        const spin = t * 1.4 + m.angle;
                        m.mesh.position.x = Math.cos(spin) * m.r;
                        m.mesh.position.z = Math.sin(spin) * m.r;
                        m.mesh.position.y = m.baseY + Math.sin(t * 2.5 + idx) * 0.05;
                    }
                });

                ozoneConeMesh.visible = st.phase === 'sanitize' && st.isHolding;
                if (ozoneConeMesh.visible) {
                    ozoneConeMesh.position.z = nozzleGroup.position.z;
                    ozoneConeMat.opacity = 0.2 + Math.sin(t * 22) * 0.08;
                }

                const pouringNow = st.phase === 'fill' && st.isHolding;
                waterJetMesh.visible = pouringNow;
                const waterSurfaceWorldY = -1.38 + Math.min(1, fillFraction) * 2.2;
                if (pouringNow) {
                    const streamLen = Math.max(0.2, 1.76 - waterSurfaceWorldY);
                    waterJetMesh.scale.set(
                        0.9 + Math.sin(t * 32) * 0.12,
                        streamLen,
                        0.9 + Math.cos(t * 32) * 0.12
                    );
                }

                splashes.forEach((sp) => {
                    if (pouringNow && sp.life <= 0) {
                        sp.life = 1;
                        sp.mesh.position.set(
                            (Math.random() - 0.5) * 0.12,
                            waterSurfaceWorldY + 0.03,
                            nozzleGroup.position.z + (Math.random() - 0.5) * 0.12
                        );
                        sp.vx = (Math.random() - 0.5) * 1.4;
                        sp.vy = 1.1 + Math.random() * 1.2;
                        sp.vz = (Math.random() - 0.5) * 1.4;
                    }
                    if (sp.life > 0) {
                        sp.mesh.visible = true;
                        sp.mesh.position.x += sp.vx * dt;
                        sp.mesh.position.y += sp.vy * dt;
                        sp.mesh.position.z += sp.vz * dt;
                        sp.vy -= 4.8 * dt;
                        sp.life -= dt * 2.4;
                        sp.mesh.scale.setScalar(Math.max(0.1, sp.life));
                    } else {
                        sp.mesh.visible = false;
                    }
                });

                if (st.phase === 'result' && st.capAnim > 0.35 && st.capAnim < 1) {
                    const ringT = (st.capAnim - 0.35) / 0.65;
                    sealRingMesh.visible = true;
                    sealRingMesh.position.set(0, isRound ? 1.56 : 1.22, nozzleGroup.position.z);
                    sealRingMesh.scale.setScalar(1 + ringT * 2.4);
                    sealRingMat.opacity = (1 - ringT) * 0.85;
                } else {
                    sealRingMesh.visible = false;
                }

                renderer.render(scene, camera);
                animationFrameId = requestAnimationFrame(animate);
            };

            animationFrameId = requestAnimationFrame(animate);
        } catch (err) {
            console.warn('RefillBay3DCanvas switched to 2D fallback (WebGL unavailable):', err?.message || err);
            window.__SEASIDE_DISABLE_3D__ = true;
            onWebGLUnavailable?.();
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            mount.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);

            timer?.dispose?.();
            roundCarboy?.dispose?.();
            slimContainer?.dispose?.();
            disposables.forEach((d) => d?.dispose?.());
            if (renderer) {
                renderer.dispose();
                if (renderer.domElement && mount.contains(renderer.domElement)) {
                    mount.removeChild(renderer.domElement);
                }
            }
        };
    }, [
        mountRef,
        simRef,
        finalizeRef,
        darkMode,
        isExpanded,
        stationName,
        tdsLabel,
        setSanitizePct,
        setLiters,
        setPhase,
        onWebGLUnavailable
    ]);

    return (
        <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
            title="Drag horizontally to inspect 3D container"
        />
    );
}