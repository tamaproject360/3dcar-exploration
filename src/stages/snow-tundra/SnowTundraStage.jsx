import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import { buildRadialMoundGeometry, wrapAroundCenter } from '../contract.js';
import {
  createAlpineSnowCsmMaterial,
  createAtmosphericSkyMaterial,
  createFoliageCsmMaterial,
  createGlacialIceCsmMaterial,
  createMossyRockCsmMaterial,
} from '../../materials/stageShaders.js';
import {
  buildCraggyBoulderGeometry,
  buildMountainRangeRingGeometry,
  buildSculptedConiferGeometries,
} from '../geometryBuilders.js';
import StageWeatherQuarks from '../../components/StageWeatherQuarks.jsx';
import {
  SNOW_BEACONS,
  SNOW_BOULDERS,
  SNOW_MOUNDS,
  SNOW_TILE_SIZE,
  SNOW_TREES,
} from './index.js';

const _dummy = new THREE.Object3D();

export default function SnowTundraStage({ driveStateRef }) {
  const skyGroupRef = useRef(null);
  const groundRef = useRef(null);
  const moundRefs = useRef([]);
  const iceRefs = useRef([]);
  const trunkRef = useRef(null);
  const canopyRef = useRef(null);
  const rockRef = useRef(null);
  const beaconPostRef = useRef(null);
  const beaconHeadRef = useRef(null);

  // World-space CSM PBR Materials
  const snowMat = useMemo(() => createAlpineSnowCsmMaterial(), []);
  const iceMat = useMemo(() => createGlacialIceCsmMaterial(), []);
  const foliageMat = useMemo(
    () =>
      createFoliageCsmMaterial({
        baseColor: '#102624',
        tipColor: '#254f4b',
        rimColor: '#7dd3fc',
        snowAmount: 0.92,
      }),
    []
  );
  const rockMat = useMemo(
    () =>
      createMossyRockCsmMaterial({
        rockColor: '#374555',
        topColor: '#e4f0fc',
        topThreshold: 0.42,
      }),
    []
  );
  const skyMat = useMemo(
    () =>
      createAtmosphericSkyMaterial({
        zenithColor: '#050b18',
        midColor: '#0f2036',
        horizonColor: '#233f5e',
        horizonGlowColor: '#5eead4',
        horizonGlowStrength: 0.34,
        auroraStrength: 0.92,
      }),
    []
  );

  // Sculpted organic 3D assets (merged multi-tier spruce, craggy boulder, 360° mountain range)
  const { trunkGeom, canopyGeom } = useMemo(
    () => buildSculptedConiferGeometries({ tiers: 6, totalHeight: 7.2, baseRadius: 2.05, seed: 404 }),
    []
  );
  const boulderGeom = useMemo(() => buildCraggyBoulderGeometry(1.0, 616), []);
  const mountainGeom = useMemo(
    () => buildMountainRangeRingGeometry({ radius: 146, baseY: -3, maxPeakHeight: 42, seed: 808 }),
    []
  );
  const mountainMat = useMemo(
    () =>
      createMossyRockCsmMaterial({
        rockColor: '#1b2c42',
        topColor: '#c8e0f5',
        topThreshold: 0.35,
        side: THREE.DoubleSide,
      }),
    []
  );

  const moundMeshes = useMemo(
    () =>
      SNOW_MOUNDS.map((m) => ({
        ...m,
        geometry: buildRadialMoundGeometry(m.radius, m.height, 26),
      })),
    []
  );

  const icePatches = useMemo(
    () => [
      { id: 'ice-0', x: 0, z: 0, radius: 19 },
      { id: 'ice-1', x: 56, z: -42, radius: 16 },
      { id: 'ice-2', x: -58, z: 48, radius: 17 },
      { id: 'ice-3', x: -46, z: -62, radius: 15 },
      { id: 'ice-4', x: 64, z: 68, radius: 18 },
    ],
    []
  );

  // Clone shared deterministic obstacle lists with local wrap-cache fields (1:1 with solidObstacles!)
  const trees = useMemo(
    () => SNOW_TREES.map((t) => ({ ...t, lastX: NaN, lastZ: NaN })),
    []
  );
  const boulders = useMemo(
    () => SNOW_BOULDERS.map((b) => ({ ...b, lastX: NaN, lastZ: NaN })),
    []
  );
  const beacons = useMemo(
    () => SNOW_BEACONS.map((bc) => ({ ...bc, lastX: NaN, lastZ: NaN })),
    []
  );

  useEffect(() => {
    return () => {
      snowMat.dispose();
      iceMat.dispose();
      foliageMat.dispose();
      rockMat.dispose();
      skyMat.dispose();
      mountainMat.dispose();
      trunkGeom.dispose();
      canopyGeom.dispose();
      boulderGeom.dispose();
      mountainGeom.dispose();
      moundMeshes.forEach((m) => m.geometry.dispose());
    };
  }, [
    snowMat,
    iceMat,
    foliageMat,
    rockMat,
    skyMat,
    mountainMat,
    trunkGeom,
    canopyGeom,
    boulderGeom,
    mountainGeom,
    moundMeshes,
  ]);

  useFrame((state) => {
    const s = driveStateRef?.current;
    const cx = s?.x ?? 0;
    const cz = s?.z ?? 0;
    const t = state.clock.elapsedTime;

    skyMat.uniforms.uTime.value = t;
    foliageMat.uniforms.uTime.value = t;

    if (skyGroupRef.current) skyGroupRef.current.position.set(cx, 0, cz);
    if (groundRef.current) groundRef.current.position.set(cx, -0.005, cz);

    for (let i = 0; i < moundMeshes.length; i++) {
      const mesh = moundRefs.current[i];
      if (!mesh) continue;
      const m = moundMeshes[i];
      mesh.position.set(
        wrapAroundCenter(m.x, cx, SNOW_TILE_SIZE),
        0,
        wrapAroundCenter(m.z, cz, SNOW_TILE_SIZE)
      );
    }

    for (let i = 0; i < icePatches.length; i++) {
      const mesh = iceRefs.current[i];
      if (!mesh) continue;
      const p = icePatches[i];
      mesh.position.set(
        wrapAroundCenter(p.x, cx, SNOW_TILE_SIZE),
        0.004,
        wrapAroundCenter(p.z, cz, SNOW_TILE_SIZE)
      );
    }

    let treesDirty = false;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const wx = wrapAroundCenter(tr.x, cx, SNOW_TILE_SIZE);
      const wz = wrapAroundCenter(tr.z, cz, SNOW_TILE_SIZE);
      if (wx === tr.lastX && wz === tr.lastZ) continue;
      tr.lastX = wx;
      tr.lastZ = wz;
      treesDirty = true;

      _dummy.position.set(wx, 0, wz);
      _dummy.rotation.set(0, tr.rotY, 0);
      _dummy.scale.set(tr.scale, tr.scale, tr.scale);
      _dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, _dummy.matrix);
      canopyRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (treesDirty) {
      if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current) canopyRef.current.instanceMatrix.needsUpdate = true;
    }

    let rocksDirty = false;
    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      const wx = wrapAroundCenter(b.x, cx, SNOW_TILE_SIZE);
      const wz = wrapAroundCenter(b.z, cz, SNOW_TILE_SIZE);
      if (wx === b.lastX && wz === b.lastZ) continue;
      b.lastX = wx;
      b.lastZ = wz;
      rocksDirty = true;

      _dummy.position.set(wx, b.sy * 0.25, wz);
      _dummy.rotation.set(0, b.rotY, 0);
      _dummy.scale.set(b.sx, b.sy, b.sz);
      _dummy.updateMatrix();
      rockRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (rocksDirty && rockRef.current) {
      rockRef.current.instanceMatrix.needsUpdate = true;
    }

    let beaconsDirty = false;
    for (let i = 0; i < beacons.length; i++) {
      const bc = beacons[i];
      const wx = wrapAroundCenter(bc.x, cx, SNOW_TILE_SIZE);
      const wz = wrapAroundCenter(bc.z, cz, SNOW_TILE_SIZE);
      if (wx === bc.lastX && wz === bc.lastZ) continue;
      bc.lastX = wx;
      bc.lastZ = wz;
      beaconsDirty = true;

      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.position.set(wx, 1.05, wz);
      _dummy.updateMatrix();
      beaconPostRef.current?.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(wx, 2.08, wz);
      _dummy.updateMatrix();
      beaconHeadRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (beaconsDirty) {
      if (beaconPostRef.current) beaconPostRef.current.instanceMatrix.needsUpdate = true;
      if (beaconHeadRef.current) beaconHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Animated Aurora Borealis Sky Dome, Polar Starfield, 360° Alpine Peaks & Diamond Dust */}
      <group ref={skyGroupRef}>
        <mesh material={skyMat} frustumCulled={false}>
          <sphereGeometry args={[190, 36, 24]} />
        </mesh>
        <Stars radius={155} depth={32} count={1800} factor={3.5} saturation={0.35} fade speed={0.5} />
        <mesh geometry={mountainGeom} material={mountainMat} frustumCulled={false} />
        <Sparkles
          count={140}
          scale={[46, 10, 46]}
          position={[0, 4.5, 0]}
          size={2.1}
          speed={0.45}
          opacity={0.62}
          color="#d8f3ff"
        />
      </group>

      {/* Infinite Sparkling Sastrugi Snowfield (World-Space CSM PBR) */}
      <mesh
        ref={groundRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.005, 0]}
        material={snowMat}
        receiveShadow
      >
        <planeGeometry args={[300, 300]} />
      </mesh>

      {/* Periodic Cracked Glacial Black-Ice Lakes (World-Space CSM Clearcoat) */}
      {icePatches.map((p, idx) => (
        <mesh
          key={p.id}
          ref={(el) => {
            iceRefs.current[idx] = el;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[p.x, 0.004, p.z]}
          material={iceMat}
          receiveShadow
        >
          <planeGeometry args={[p.radius * 2, p.radius * 2]} />
        </mesh>
      ))}

      {/* Infinite Repeating 3D Snowdrifts Matching getGroundHeight() 1:1 */}
      {moundMeshes.map((m, idx) => (
        <mesh
          key={m.id}
          ref={(el) => {
            moundRefs.current[idx] = el;
          }}
          geometry={m.geometry}
          position={[m.x, 0, m.z]}
          material={snowMat}
          receiveShadow
          castShadow
        />
      ))}

      {/* Sculpted Multi-Tier Snow-Laden Alpine Spruce Trees (Wind-Swaying CSM Shader) */}
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeom, null, trees.length]}
        frustumCulled={false}
        castShadow
      >
        <meshStandardMaterial color="#382c24" roughness={0.94} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[canopyGeom, foliageMat, trees.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />

      {/* Sculpted Snow-Capped Craggy Alpine Boulders */}
      <instancedMesh
        ref={rockRef}
        args={[boulderGeom, rockMat, boulders.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />

      {/* Glowing Arctic Resort Waypoint Beacons */}
      <instancedMesh ref={beaconPostRef} args={[null, null, beacons.length]} frustumCulled={false} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 2.1, 8]} />
        <meshStandardMaterial color="#1f2c3d" metalness={0.62} roughness={0.38} />
      </instancedMesh>
      <instancedMesh ref={beaconHeadRef} args={[null, null, beacons.length]} frustumCulled={false}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial
          color="#7dd3fc"
          emissive="#38bdf8"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </instancedMesh>

      {/* GPU-Batched Swirling three.quarks Snowfall */}
      <StageWeatherQuarks enabled preset="snow" driveStateRef={driveStateRef} />
    </group>
  );
}
