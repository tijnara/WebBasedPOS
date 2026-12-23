// src/components/landing/WaterStation3DModel.jsx
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { isWebGLAvailable } from '../SafeWebGL';
import { buildRoundCarboy3D } from './water-station-3d/buildRoundCarboy3D';
import { buildSlimContainer3D } from './water-station-3d/buildSlimContainer3D';
import Containers2DFallback from './water-station-3d/Containers2DFallback';

export { buildRoundCarboy3D, buildSlimContainer3D };

export default function WaterStation3DModel({
                                                darkMode = false,
                                                interactive = true,
                                                stationName = 'SEASIDE',
                                                tdsLabel = 'TDS: 002 PPM • 21-STAGE',
                                            }) {
    const containerRef = useRef(null);
    const [selectedContainer, setSelectedContainer] = useState('both');
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const selectedContainerRef = useRef(selectedContainer);
    selectedContainerRef.current = selectedContainer;

    useEffect(() => {
        const container = containerRef.current;
        if (!container || typeof window === 'undefined') return;

        if (!isWebGLAvailable()) {
            setWebglUnavailable(true);
            return;
        }

        let width = container.clientWidth || 360;
        let height = container.clientHeight || 340;
        let renderer = null;
        let roundCarboy = null;
        let slimContainer = null;
        let timer = null;
        let animationFrameId = null;

        let targetRotY = -0.16;
        let targetRotX = 0.07;
        let isDragging = false;
        let prevPointerX = 0;
        let prevPointerY = 0;

        const onPointerDown = (e) => {
            if (!interactive) return;
            isDragging = true;
            prevPointerX = e.clientX;
            prevPointerY = e.clientY;
        };

        const onPointerMove = (e) => {
            if (!interactive) return;
            const rect = container.getBoundingClientRect();
            if (isDragging) {
                targetRotY += (e.clientX - prevPointerX) * 0.012;
                targetRotX = Math.max(-0.45, Math.min(0.45, targetRotX + (e.clientY - prevPointerY) * 0.008));
                prevPointerX = e.clientX;
                prevPointerY = e.clientY;
            } else {
                const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
                targetRotY = -0.16 + nx * 0.45;
                targetRotX = 0.07 + ny * 0.2;
            }
        };

        const onPointerUp = () => {
            isDragging = false;
        };

        const onPointerLeave = () => {
            isDragging = false;
            targetRotY = -0.16;
            targetRotX = 0.07;
        };

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
        camera.position.set(0, 0.35, 7.6);

        const handleResize = () => {
            if (!container || !renderer) return;
            width = container.clientWidth || 360;
            height = container.clientHeight || 340;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        };

        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(width, height);
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = darkMode ? 1.24 : 1.1;
            container.appendChild(renderer.domElement);

            scene.add(new THREE.AmbientLight(darkMode ? 0xe0f2fe : 0xffffff, darkMode ? 1.25 : 1.65));

            const keyLight = new THREE.DirectionalLight(0xffffff, darkMode ? 2.5 : 2.2);
            keyLight.position.set(4.5, 6.5, 5.5);
            scene.add(keyLight);

            const aquaRimLight = new THREE.PointLight(0x38bdf8, darkMode ? 5.2 : 3.4, 20);
            aquaRimLight.position.set(-4.5, 2.5, 3.8);
            scene.add(aquaRimLight);

            const limeAccentLight = new THREE.PointLight(0x8db600, darkMode ? 4.4 : 2.8, 20);
            limeAccentLight.position.set(4.5, -1.5, 3.5);
            scene.add(limeAccentLight);

            const backLight = new THREE.DirectionalLight(0xbae6fd, 1.5);
            backLight.position.set(0, 3, -5);
            scene.add(backLight);

            const rootGroup = new THREE.Group();
            rootGroup.position.y = -0.1;
            scene.add(rootGroup);

            roundCarboy = buildRoundCarboy3D({ darkMode, stationName, initialFill: 0.86, withCap: true });
            rootGroup.add(roundCarboy.group);

            slimContainer = buildSlimContainer3D({
                darkMode,
                stationName,
                tdsLabel,
                initialFill: 0.86,
                withCap: true,
                showSightGauge: false,
            });
            rootGroup.add(slimContainer.group);

            container.addEventListener('pointerdown', onPointerDown);
            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            window.addEventListener('pointercancel', onPointerUp);
            container.addEventListener('pointerleave', onPointerLeave);
            window.addEventListener('resize', handleResize);

            timer = new THREE.Timer();
            timer.connect?.(document);

            const animate = (timestamp) => {
                if (!renderer || !timer) return;
                timer.update(timestamp);
                const t = timer.getElapsed();
                const mode = selectedContainerRef.current;

                const targetRoundX = mode === 'both' ? -1.04 : 0;
                const targetRoundScale = mode === 'slim' ? 0.001 : mode === 'both' ? 0.88 : 1.05;
                const targetSlimX = mode === 'both' ? 1.06 : 0;
                const targetSlimScale = mode === 'round' ? 0.001 : mode === 'both' ? 0.9 : 1.06;
                const targetCamZ = mode === 'both' ? 7.8 : 6.4;

                roundCarboy.group.visible = roundCarboy.group.scale.x > 0.02;
                slimContainer.group.visible = slimContainer.group.scale.x > 0.02;

                roundCarboy.group.position.x += (targetRoundX - roundCarboy.group.position.x) * 0.1;
                roundCarboy.group.position.y = Math.sin(t * 1.7) * 0.045;
                roundCarboy.group.rotation.y = mode === 'both' ? 0.16 : 0;
                roundCarboy.group.scale.setScalar(
                    roundCarboy.group.scale.x + (targetRoundScale - roundCarboy.group.scale.x) * 0.12
                );

                slimContainer.group.position.x += (targetSlimX - slimContainer.group.position.x) * 0.1;
                slimContainer.group.position.y = Math.sin(t * 1.7 + 1.1) * 0.045;
                slimContainer.group.rotation.y = mode === 'both' ? -0.34 : -0.26;
                slimContainer.group.scale.setScalar(
                    slimContainer.group.scale.x + (targetSlimScale - slimContainer.group.scale.x) * 0.12
                );

                camera.position.z += (targetCamZ - camera.position.z) * 0.1;

                const autoSpin = isDragging ? 0 : Math.sin(t * 0.55) * 0.18;
                rootGroup.rotation.y += (targetRotY + autoSpin - rootGroup.rotation.y) * 0.07;
                rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.07;

                roundCarboy.update(t, { fillFraction: 0.86, isPouring: false, capState: 'sealed' });
                slimContainer.update(t, { fillFraction: 0.86, capState: 'sealed' });

                renderer.render(scene, camera);
                animationFrameId = requestAnimationFrame(animate);
            };

            animationFrameId = requestAnimationFrame(animate);
        } catch (err) {
            console.warn('WaterStation3DModel switched to 2D fallback (WebGL unavailable):', err?.message || err);
            window.__SEASIDE_DISABLE_3D__ = true;
            setWebglUnavailable(true);
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            container.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerUp);
            container.removeEventListener('pointerleave', onPointerLeave);

            timer?.dispose?.();
            roundCarboy?.dispose?.();
            slimContainer?.dispose?.();
            if (renderer) {
                renderer.dispose();
                if (renderer.domElement && container.contains(renderer.domElement)) {
                    container.removeChild(renderer.domElement);
                }
            }
        };
    }, [darkMode, interactive, stationName, tdsLabel]);

    return (
        <div className="relative w-full h-full min-h-[275px] sm:min-h-[305px]">
            {webglUnavailable ? (
                <Containers2DFallback
                    selectedContainer={selectedContainer}
                    darkMode={darkMode}
                    stationName={stationName}
                />
            ) : (
                <div
                    ref={containerRef}
                    className="w-full h-full min-h-[275px] sm:min-h-[305px] cursor-grab active:cursor-grabbing select-none touch-none"
                    title="Drag to rotate 20L containers"
                />
            )}

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1 rounded-full bg-white/90 dark:bg-slate-950/80 backdrop-blur-md border border-slate-200/80 dark:border-white/15 shadow-sm">
                {[
                    { id: 'both', label: 'Both Jugs' },
                    { id: 'round', label: 'Round 20L' },
                    { id: 'slim', label: 'Slim w/ Faucet' },
                ].map((opt) => (
                    <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedContainer(opt.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                            selectedContainer === opt.id
                                ? 'bg-[#8DB600] text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>
        </div>
    );
}