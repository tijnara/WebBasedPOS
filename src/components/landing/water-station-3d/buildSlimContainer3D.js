// src/components/landing/water-station-3d/buildSlimContainer3D.js
import * as THREE from 'three';
import {
    createRoundedBoxShape,
    createSlimBaseWithAlcoveShape,
    createSlimJugPropertyStickerTexture,
} from './waterStationTextures';

/**
 * Shared 3D Builder: Apple Green 20L Slim Water Container with Recessed Corner
 * Push-Paddle Faucet (White Spout + Red Upright Thumb Paddle), Top Handle,
 * Blue Screw Cap w/ White Seal, Rear Breather Cap & Property Sticker.
 */
export function buildSlimContainer3D({
                                         darkMode = false,
                                         stationName = 'SEASIDE',
                                         tdsLabel = 'TDS: 002 PPM • 21-STAGE',
                                         initialFill = 0.86,
                                         withCap = true,
                                         showSightGauge = false,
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

    const slimAppleGreenMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0x8db600,
            emissive: 0x365314,
            emissiveIntensity: darkMode ? 0.28 : 0.14,
            roughness: 0.26,
            metalness: 0.03,
            clearcoat: 0.62,
            clearcoatRoughness: 0.2,
        })
    );

    const slimW = 1.08;
    const slimD = 1.62;

    const lowerBaseShape = createSlimBaseWithAlcoveShape(slimW, slimD, 0.22, 0.38, 0.34);
    const lowerBaseGeo = trackGeo(
        new THREE.ExtrudeGeometry(lowerBaseShape, {
            depth: 0.54,
            bevelEnabled: true,
            bevelSegments: 4,
            steps: 1,
            bevelSize: 0.045,
            bevelThickness: 0.055,
        })
    );
    lowerBaseGeo.rotateX(-Math.PI / 2);
    lowerBaseGeo.translate(0, -1.36, 0);
    group.add(new THREE.Mesh(lowerBaseGeo, slimAppleGreenMat));

    const upperTorsoShape = createRoundedBoxShape(slimW, slimD, 0.22);
    const upperTorsoGeo = trackGeo(
        new THREE.ExtrudeGeometry(upperTorsoShape, {
            depth: 1.72,
            bevelEnabled: true,
            bevelSegments: 5,
            steps: 1,
            bevelSize: 0.05,
            bevelThickness: 0.07,
        })
    );
    upperTorsoGeo.rotateX(-Math.PI / 2);
    upperTorsoGeo.translate(0, -0.82, 0);
    group.add(new THREE.Mesh(upperTorsoGeo, slimAppleGreenMat));

    const shoulderShape = createRoundedBoxShape(slimW - 0.14, slimD - 0.18, 0.2);
    const shoulderGeo = trackGeo(
        new THREE.ExtrudeGeometry(shoulderShape, {
            depth: 0.18,
            bevelEnabled: true,
            bevelSegments: 4,
            steps: 1,
            bevelSize: 0.05,
            bevelThickness: 0.05,
        })
    );
    shoulderGeo.rotateX(-Math.PI / 2);
    shoulderGeo.translate(0, 0.92, 0);
    group.add(new THREE.Mesh(shoulderGeo, slimAppleGreenMat));

    const topHandleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.08, 0.06),
        new THREE.Vector3(0, 1.32, 0.02),
        new THREE.Vector3(0, 1.34, -0.34),
        new THREE.Vector3(0, 1.08, -0.4),
    ]);
    group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(topHandleCurve, 24, 0.075, 14, false)), slimAppleGreenMat));

    const wideCapMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0265d2, roughness: 0.28, metalness: 0.08 })
    );

    const neckMouth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.26, 0.12, 32)), slimAppleGreenMat);
    neckMouth.position.set(0, 1.14, 0.44);
    group.add(neckMouth);

    const capGroup = new THREE.Group();
    capGroup.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29, 0.3, 0.19, 36)), wideCapMat));

    const sealBand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.306, 0.308, 0.075, 36, 1, true)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, side: THREE.DoubleSide }))
    );
    sealBand.position.y = -0.06;
    capGroup.add(sealBand);

    capGroup.position.set(0, 1.22, 0.44);
    capGroup.visible = withCap;
    group.add(capGroup);

    const breatherGroup = new THREE.Group();
    breatherGroup.position.set(0, 1.12, -0.66);
    breatherGroup.rotation.x = -Math.PI / 4;
    breatherGroup.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 24)), slimAppleGreenMat));
    const breatherCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.135, 0.09, 24)), wideCapMat);
    breatherCap.position.y = 0.09;
    breatherGroup.add(breatherCap);
    group.add(breatherGroup);

    const faucetGroup = new THREE.Group();
    faucetGroup.position.set(slimW / 2 - 0.19, -1.14, slimD / 2 - 0.29);

    const faucetWhiteMat = trackMat(
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.02, clearcoat: 0.65 })
    );
    const faucetRedMat = trackMat(
        new THREE.MeshPhysicalMaterial({
            color: 0xdc2626,
            emissive: 0x7f1d1d,
            emissiveIntensity: 0.15,
            roughness: 0.24,
            metalness: 0.04,
            clearcoat: 0.75,
        })
    );

    const flangeNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.092, 0.055, 8)), faucetWhiteMat);
    flangeNut.rotation.x = Math.PI / 2;
    flangeNut.position.set(0, 0.02, 0.02);
    faucetGroup.add(flangeNut);

    const valveBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.054, 0.058, 0.22, 24)), faucetWhiteMat);
    valveBarrel.rotation.x = Math.PI / 2;
    valveBarrel.position.set(0, 0.02, 0.13);
    faucetGroup.add(valveBarrel);

    const verticalNozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.2, 24)), faucetWhiteMat);
    verticalNozzle.position.set(0, -0.04, 0.22);
    faucetGroup.add(verticalNozzle);

    const spoutLip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.008, 10, 24)), faucetWhiteMat);
    spoutLip.rotation.x = Math.PI / 2;
    spoutLip.position.set(0, -0.138, 0.22);
    faucetGroup.add(spoutLip);

    const redBonnetCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.064, 0.055, 24)), faucetRedMat);
    redBonnetCollar.position.set(0, 0.075, 0.22);
    faucetGroup.add(redBonnetCollar);

    const paddlePivot = new THREE.Group();
    paddlePivot.position.set(0, 0.095, 0.22);

    const paddleShape = createRoundedBoxShape(0.078, 0.026, 0.012);
    const paddleGeo = trackGeo(
        new THREE.ExtrudeGeometry(paddleShape, {
            depth: 0.18,
            bevelEnabled: true,
            bevelSegments: 3,
            steps: 1,
            bevelSize: 0.006,
            bevelThickness: 0.008,
        })
    );
    paddleGeo.rotateX(-Math.PI / 2);
    const redThumbPaddle = new THREE.Mesh(paddleGeo, faucetRedMat);
    redThumbPaddle.rotation.x = -0.14;
    paddlePivot.add(redThumbPaddle);

    faucetGroup.add(paddlePivot);
    group.add(faucetGroup);

    const slimStickerTex = createSlimJugPropertyStickerTexture({ stationTitle: stationName, tdsLabel });
    disposables.push(slimStickerTex);
    const slimStickerGeo = trackGeo(new THREE.PlaneGeometry(showSightGauge ? 0.7 : 0.74, showSightGauge ? 0.88 : 0.92));
    const slimStickerMat = trackMat(
        new THREE.MeshPhysicalMaterial({ map: slimStickerTex, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.1 })
    );
    const slimStickerMesh = new THREE.Mesh(slimStickerGeo, slimStickerMat);
    slimStickerMesh.position.set(showSightGauge ? 0.06 : 0, 0.24, slimD / 2 + 0.056);
    group.add(slimStickerMesh);

    const sightHeight = 2.04;
    const sightBottomY = -1.24;
    let sightWaterMesh = null;
    if (showSightGauge) {
        const sightFrame = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, sightHeight, 0.03)),
            trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0f172a, transparent: true, opacity: 0.55, roughness: 0.2 }))
        );
        sightFrame.position.set(-slimW / 2 + 0.11, sightBottomY + sightHeight / 2, slimD / 2 + 0.052);
        group.add(sightFrame);

        const sightWaterGeo = trackGeo(new THREE.BoxGeometry(0.08, 1, 0.034));
        sightWaterGeo.translate(0, 0.5, 0);
        sightWaterMesh = new THREE.Mesh(
            sightWaterGeo,
            trackMat(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, roughness: 0.1 }))
        );
        sightWaterMesh.position.set(-slimW / 2 + 0.11, sightBottomY, slimD / 2 + 0.054);
        group.add(sightWaterMesh);
    }

    const shadowGeo = trackGeo(new THREE.CircleGeometry(1.05, 36));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
            color: darkMode ? 0x659000 : 0x4d7c0f,
            transparent: true,
            opacity: darkMode ? 0.24 : 0.15,
        })
    );
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = -1.46;
    group.add(shadow);

    const update = (t, { fillFraction = initialFill, capState = 'sealed', capProgress = 1 } = {}) => {
        paddlePivot.rotation.x = Math.sin(t * 2.4) * 0.035;

        const clampedFill = Math.max(0, Math.min(1, fillFraction));
        if (sightWaterMesh) {
            sightWaterMesh.visible = clampedFill > 0.008;
            sightWaterMesh.scale.y = Math.max(0.01, clampedFill * sightHeight);
        }

        if (capState === 'hidden') capGroup.visible = false;
        else if (capState === 'hover') {
            capGroup.visible = true;
            capGroup.position.y = 1.62 + Math.sin(t * 5) * 0.04;
        } else if (capState === 'snapping') {
            capGroup.visible = true;
            const eased = 1 - Math.pow(1 - Math.min(1, capProgress), 3);
            capGroup.position.y = 1.62 - eased * (1.62 - 1.22);
        } else {
            capGroup.visible = true;
            capGroup.position.y = 1.22;
        }
    };

    const dispose = () => {
        disposables.forEach((item) => item?.dispose?.());
    };

    return { group, update, dispose };
}