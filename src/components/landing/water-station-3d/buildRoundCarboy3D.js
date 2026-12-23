// src/components/landing/water-station-3d/buildRoundCarboy3D.js
import * as THREE from 'three';
import {
    createFrostedPolycarbonateTexture,
    createRoundJugPrintTexture,
} from './waterStationTextures';

/**
 * Shared 3D Builder: 20L Round Polycarbonate Carboy
 * Supports dynamic fill level (0..1), rippling water meniscus, rising bubbles, and cap-snap states.
 */
export function buildRoundCarboy3D({
                                       darkMode = false,
                                       stationName = 'SEASIDE',
                                       initialFill = 0.86,
                                       withCap = true,
                                   }) {
    const group = new THREE.Group();
    const disposables = [];
    const trackGeo = (g) => {
        disposables.push(g);
        return g;
    };
    const trackMat = (m) => {
        disposables.push(m);
        return m;
    };

    const frostedBumpTex = createFrostedPolycarbonateTexture();
    disposables.push(frostedBumpTex);

    const roundShellPts = [
        new THREE.Vector2(0.0, -1.42),
        new THREE.Vector2(0.76, -1.42),
        new THREE.Vector2(0.92, -1.32),
        new THREE.Vector2(0.95, 0.68),
        new THREE.Vector2(0.86, 0.88),
        new THREE.Vector2(0.64, 1.04),
        new THREE.Vector2(0.28, 1.18),
        new THREE.Vector2(0.23, 1.26),
        new THREE.Vector2(0.23, 1.48),
    ];
    const roundShellGeo = trackGeo(new THREE.LatheGeometry(roundShellPts, 64));
    const roundShellMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: darkMode ? 0x7dd3fc : 0xbae6fd,
            transparent: true,
            opacity: darkMode ? 0.34 : 0.36,
            roughness: 0.06,
            metalness: 0.02,
            ior: 1.49,
            reflectivity: 0.95,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            side: THREE.DoubleSide,
            depthWrite: false,
        })
    );
    group.add(new THREE.Mesh(roundShellGeo, roundShellMat));

    const frostedBandMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: darkMode ? 0x60a5fa : 0x93c5fd,
            transparent: true,
            opacity: darkMode ? 0.56 : 0.62,
            roughness: 0.65,
            bumpMap: frostedBumpTex,
            bumpScale: 0.015,
            ior: 1.49,
            clearcoat: 0.25,
            side: THREE.DoubleSide,
        })
    );

    const buildBumperBand = (yBottom, yTop, rInner, rOuter) => {
        const pts = [
            new THREE.Vector2(rInner, yBottom),
            new THREE.Vector2(rOuter, yBottom + 0.03),
            new THREE.Vector2(rOuter, yTop - 0.03),
            new THREE.Vector2(rInner, yTop),
        ];
        group.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 64)), frostedBandMat));
    };

    buildBumperBand(0.46, 0.72, 0.945, 0.978);
    buildBumperBand(-0.18, 0.08, 0.948, 0.98);
    const baseSkirtPts = [
        new THREE.Vector2(0.75, -1.43),
        new THREE.Vector2(0.94, -1.34),
        new THREE.Vector2(0.982, -1.2),
        new THREE.Vector2(0.982, -1.04),
        new THREE.Vector2(0.948, -1.0),
    ];
    group.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(baseSkirtPts, 64)), frostedBandMat));

    const waterBottomY = -1.38;
    const waterMaxSpan = 2.2;
    const roundWaterPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.75, 0.0),
        new THREE.Vector2(0.895, 0.1),
        new THREE.Vector2(0.905, 2.04),
        new THREE.Vector2(0.84, waterMaxSpan),
    ];
    const roundWaterGeo = trackGeo(new THREE.LatheGeometry(roundWaterPts, 64));
    const roundWaterMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: darkMode ? 0.25 : 0.1,
            transparent: true,
            opacity: 0.74,
            roughness: 0.08,
            ior: 1.333,
            clearcoat: 0.9,
        })
    );
    const waterBodyMesh = new THREE.Mesh(roundWaterGeo, roundWaterMat);
    waterBodyMesh.position.y = waterBottomY;
    group.add(waterBodyMesh);

    const meniscusGeo = trackGeo(new THREE.CircleGeometry(0.9, 48));
    meniscusGeo.rotateX(-Math.PI / 2);
    const meniscusBasePos = meniscusGeo.attributes.position.array.slice();
    const meniscusMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0xbae6fd,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.28,
            transparent: true,
            opacity: 0.88,
            roughness: 0.05,
        })
    );
    const meniscusMesh = new THREE.Mesh(meniscusGeo, meniscusMat);
    meniscusMesh.position.y = waterBottomY + waterMaxSpan * initialFill;
    group.add(meniscusMesh);

    const roundPrintTex = createRoundJugPrintTexture(stationName);
    disposables.push(roundPrintTex);
    const roundPrintArc = Math.PI * 0.56;
    const roundPrintGeo = trackGeo(
        new THREE.CylinderGeometry(0.955, 0.955, 0.62, 48, 1, true, -roundPrintArc / 2, roundPrintArc)
    );
    const roundPrintMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            map: roundPrintTex,
            transparent: true,
            roughness: 0.18,
            clearcoat: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -1,
        })
    );
    const roundPrintMesh = new THREE.Mesh(roundPrintGeo, roundPrintMat);
    roundPrintMesh.position.y = -0.58;
    group.add(roundPrintMesh);

    const blueNeckMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0x0284c7,
            transparent: true,
            opacity: 0.86,
            roughness: 0.15,
            clearcoat: 0.9,
        })
    );
    const neckCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 36)), blueNeckMat);
    neckCollar.position.y = 1.24;
    group.add(neckCollar);

    const neckTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.225, 0.235, 0.24, 36)), blueNeckMat);
    neckTube.position.y = 1.38;
    group.add(neckTube);

    const capGroup = new THREE.Group();
    const whiteCapMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.04 })
    );
    const whiteCapBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.245, 0.252, 0.21, 40)),
        whiteCapMat
    );
    capGroup.add(whiteCapBody);

    const capCenterHole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 }))
    );
    capCenterHole.position.y = 0.102;
    capGroup.add(capCenterHole);

    capGroup.position.y = 1.56;
    capGroup.visible = withCap;
    group.add(capGroup);

    const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 10));
    const bubbleMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            emissive: 0xe0f2fe,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.78,
            roughness: 0.05,
        })
    );
    const bubbles = Array.from({ length: 28 }, () => {
        const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.68;
        mesh.position.set(
            Math.cos(angle) * radius,
            waterBottomY + Math.random() * (waterMaxSpan * Math.max(0.1, initialFill)),
            Math.sin(angle) * radius
        );
        mesh.scale.setScalar(0.45 + Math.random() * 0.9);
        group.add(mesh);
        return { mesh, speed: 0.35 + Math.random() * 0.5, angle, radius, phase: Math.random() * Math.PI * 2 };
    });

    const shadowGeo = trackGeo(new THREE.CircleGeometry(1.05, 36));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
            color: darkMode ? 0x0284c7 : 0x0369a1,
            transparent: true,
            opacity: darkMode ? 0.22 : 0.14,
        })
    );
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = -1.46;
    group.add(shadow);

    const update = (t, { fillFraction = initialFill, isPouring = false, capState = 'sealed', capProgress = 1 } = {}) => {
        const clampedFill = Math.max(0, Math.min(1, fillFraction));
        const hasWater = clampedFill > 0.008;

        waterBodyMesh.visible = hasWater;
        meniscusMesh.visible = hasWater;

        const currentWaterTopY = waterBottomY + waterMaxSpan * clampedFill;
        if (hasWater) {
            waterBodyMesh.scale.y = Math.max(0.01, clampedFill);
            meniscusMesh.position.y = currentWaterTopY;

            const shoulderT = clampedFill > 0.927 ? (clampedFill - 0.927) / 0.073 : 0;
            meniscusMesh.scale.setScalar(1 - shoulderT * 0.068);

            const waveStrength = isPouring ? 1.55 : 1.0;
            const posAttr = meniscusGeo.attributes.position;
            for (let i = 0; i < posAttr.count; i++) {
                const vx = meniscusBasePos[i * 3];
                const vz = meniscusBasePos[i * 3 + 2];
                const dist = Math.sqrt(vx * vx + vz * vz);
                posAttr.setY(
                    i,
                    (Math.sin(dist * 7.5 - t * 4.0) * 0.016 + Math.cos(vx * 5.0 + t * 2.5) * 0.009) * waveStrength
                );
            }
            posAttr.needsUpdate = true;
            meniscusGeo.computeVertexNormals();
        }

        bubbles.forEach((b) => {
            if (!hasWater || currentWaterTopY <= waterBottomY + 0.08) {
                b.mesh.visible = false;
                return;
            }
            b.mesh.visible = true;
            const speedMult = isPouring ? 1.6 : 1.0;
            b.mesh.position.y += b.speed * 0.011 * speedMult;
            b.mesh.position.x = Math.cos(b.angle) * b.radius + Math.sin(t * 2.4 + b.phase) * 0.022;
            if (b.mesh.position.y > currentWaterTopY - 0.04) {
                b.mesh.position.y = waterBottomY + 0.05;
            }
        });

        if (capState === 'hidden') capGroup.visible = false;
        else if (capState === 'hover') {
            capGroup.visible = true;
            capGroup.position.y = 1.92 + Math.sin(t * 5) * 0.04;
        } else if (capState === 'snapping') {
            capGroup.visible = true;
            const eased = 1 - Math.pow(1 - Math.min(1, capProgress), 3);
            capGroup.position.y = 1.92 - eased * (1.92 - 1.56);
        } else {
            capGroup.visible = true;
            capGroup.position.y = 1.56;
        }
    };

    const dispose = () => {
        disposables.forEach((item) => item?.dispose?.());
    };

    return { group, update, dispose };
}