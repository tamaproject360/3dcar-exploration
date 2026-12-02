import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { buildRadialMoundGeometry, wrapAroundCenter } from '../contract.js';
import {
  createAtmosphericSkyMaterial,
  createFoliageCsmMaterial,
  createForestFloorCsmMaterial,
  createLightBeamMaterial,
  createMossyRockCsmMaterial,
} from '../../materials/stageShaders.js';
import {
  buildCraggyBoulderGeometry,
  buildMountainRangeRingGeometry,
  buildSculptedConiferGeometries,
  buildUndergrowthGeometry,
} from '../geometryBuilders.js';
import StageWeatherQuarks from '../../components/StageWeatherQuarks.jsx';
import {
  FOREST_BOULDERS,
  FOREST_LANTERNS,
  FOREST_MOUNDS,
  FOREST_TILE_SIZE,
  FOREST_TREES,
} from './index.js';

const _dummy = new THREE.Object3D();

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export default function ForestPassStage({ driveStateRef }) {
  const skyGroupRef = useRef(null);
  const groundRef = useRef(null);
  const moundRefs = useRef([]);
  const trunkRef = useRef(null);
  const canopyRef = useRef(null);
  const bushRef = useRef(null);
  const rockRef = useRef(null);
  const lanternPostRef = useRef(null);
  const lanternGlowRef = useRef(null);
  const lanternHaloRef = useRef(null);

  // World-space CSM PBR Materials
  const floorMat = useMemo(() => createForestFloorCsmMaterial(), []);
  const foliageMat = useMemo(
    () =>
      createFoliageCsmMaterial({
        baseColor: '#0e2418',
        tipColor: '#2d633d',
        rimColor: '#a8e07c',
        snowAmount: 0.0,
      }),
    []
  );
  const bushMat = useMemo(
    () =>
      createFoliageCsmMaterial({
        baseColor: '#132b18',
        tipColor: '#366b32',
        rimColor: '#c9e07c',
        snowAmount: 0.0,
      }),
    []
  );
  const rockMat = useMemo(
    () =>
      createMossyRockCsmMaterial({
        rockColor: '#3a413f',
        topColor: '#29542b',
        topThreshold: 0.48,
      }),
    []
  );
  const skyMat = useMemo(
    () =>
      createAtmosphericSkyMaterial({
        zenithColor: '#07120f',
        midColor: '#12261e',
        horizonColor: '#243b2c',
        horizonGlowColor: '#f59e0b',
        horizonGlowStrength: 0.34,
      }),
    []
  );
  const haloMat = useMemo(() => createLightBeamMaterial('#ffd280', 0.13), []);

  // Sculpted organic geometries
  const { trunkGeom, canopyGeom } = useMemo(
    () => buildSculptedConiferGeometries({ tiers: 6, totalHeight: 8.6, baseRadius: 2.45, seed: 707 }),
    []
  );
  const bushGeom = useMemo(() => buildUndergrowthGeometry(919), []);
  const boulderGeom = useMemo(() => buildCraggyBoulderGeometry(0.95, 314), []);
  const mountainGeom = useMemo(
    () => buildMountainRangeRingGeometry({ radius: 146, baseY: -3, maxPeakHeight: 36, seed: 222 }),
    []
  );

  const moundMeshes = useMemo(
    () =>
      FOREST_MOUNDS.map((m) => ({
        ...m,
        geometry: buildRadialMoundGeometry(m.radius, m.height, 26),
      })),
    []
  );

  // Clone shared deterministic solid props with local wrap-cache fields (1:1 with solidObstacles!)
  const trees = useMemo(
    () => FOREST_TREES.map((t) => ({ ...t, lastX: NaN, lastZ: NaN })),
    []
  );

  const bushes = useMemo(() => {
    const rand = seededRand(6633);
    const arr = [];
    let attempts = 0;
    while (arr.length < 95 && attempts < 900) {
      attempts++;
      const x = (rand() - 0.5) * FOREST_TILE_SIZE;
      const z = (rand() - 0.5) * FOREST_TILE_SIZE;
      if (Math.hypot(x, z) < 15) continue;
      arr.push({
        x,
        z,
        scale: 0.8 + rand() * 1.0,
        rotY: rand() * Math.PI * 2,
        lastX: NaN,
        lastZ: NaN,
      });
    }
    return arr;
  }, []);

  const rocks = useMemo(
    () => FOREST_BOULDERS.map((r) => ({ ...r, lastX: NaN, lastZ: NaN })),
    []
  );

  const lanterns = useMemo(
    () => FOREST_LANTERNS.map((l) => ({ ...l, lastX: NaN, lastZ: NaN })),
    []
  );

  useEffect(() => {
    return () => {
      floorMat.dispose();
      foliageMat.dispose();
      bushMat.dispose();
      rockMat.dispose();
      skyMat.dispose();
      haloMat.dispose();
      trunkGeom.dispose();
      canopyGeom.dispose();
      bushGeom.dispose();
      boulderGeom.dispose();
      mountainGeom.dispose();
      moundMeshes.forEach((m) => m.geometry.dispose());
    };
  }, [
    floorMat,
    foliageMat,
    bushMat,
    rockMat,
    skyMat,
    haloMat,
    trunkGeom,
    canopyGeom,
    bushGeom,
    boulderGeom,
    mountainGeom,
    moundMeshes,
  ]);

  useFrame((state) => {
    const s = driveStateRef?.current;
    const cx = s?.x ?? 0;
    const cz = s?.z ?? 0;
    const t = state.clock.elapsedTime;

    floorMat.uniforms.uTime.value = t;
    foliageMat.uniforms.uTime.value = t;
    bushMat.uniforms.uTime.value = t;
    skyMat.uniforms.uTime.value = t;

    if (skyGroupRef.current) skyGroupRef.current.position.set(cx, 0, cz);
    if (groundRef.current) groundRef.current.position.set(cx, -0.006, cz);

    for (let i = 0; i < moundMeshes.length; i++) {
      const mesh = moundRefs.current[i];
      if (!mesh) continue;
      const m = moundMeshes[i];
      mesh.position.set(
        wrapAroundCenter(m.x, cx, FOREST_TILE_SIZE),
        0,
        wrapAroundCenter(m.z, cz, FOREST_TILE_SIZE)
      );
    }

    let treesDirty = false;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const wx = wrapAroundCenter(tr.x, cx, FOREST_TILE_SIZE);
      const wz = wrapAroundCenter(tr.z, cz, FOREST_TILE_SIZE);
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

    let bushesDirty = false;
    for (let i = 0; i < bushes.length; i++) {
      const b = bushes[i];
      const wx = wrapAroundCenter(b.x, cx, FOREST_TILE_SIZE);
      const wz = wrapAroundCenter(b.z, cz, FOREST_TILE_SIZE);
      if (wx === b.lastX && wz === b.lastZ) continue;
      b.lastX = wx;
      b.lastZ = wz;
      bushesDirty = true;

      _dummy.position.set(wx, 0, wz);
      _dummy.rotation.set(0, b.rotY, 0);
      _dummy.scale.set(b.scale, b.scale, b.scale);
      _dummy.updateMatrix();
      bushRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (bushesDirty && bushRef.current) {
      bushRef.current.instanceMatrix.needsUpdate = true;
    }

    let rocksDirty = false;
    for (let i = 0; i < rocks.length; i++) {
      const r = rocks[i];
      const wx = wrapAroundCenter(r.x, cx, FOREST_TILE_SIZE);
      const wz = wrapAroundCenter(r.z, cz, FOREST_TILE_SIZE);
      if (wx === r.lastX && wz === r.lastZ) continue;
      r.lastX = wx;
      r.lastZ = wz;
      rocksDirty = true;

      _dummy.position.set(wx, r.sy * 0.24, wz);
      _dummy.rotation.set(0, r.rotY, 0);
      _dummy.scale.set(r.sx, r.sy, r.sz);
      _dummy.updateMatrix();
      rockRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (rocksDirty && rockRef.current) {
      rockRef.current.instanceMatrix.needsUpdate = true;
    }

    let lanternsDirty = false;
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      const wx = wrapAroundCenter(l.x, cx, FOREST_TILE_SIZE);
      const wz = wrapAroundCenter(l.z, cz, FOREST_TILE_SIZE);
      if (wx === l.lastX && wz === l.lastZ) continue;
      l.lastX = wx;
      l.lastZ = wz;
      lanternsDirty = true;

      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);

      _dummy.position.set(wx, 1.3, wz);
      _dummy.updateMatrix();
      lanternPostRef.current?.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(wx, 2.55, wz);
      _dummy.updateMatrix();
      lanternGlowRef.current?.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(wx, 1.35, wz);
      _dummy.updateMatrix();
      lanternHaloRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (lanternsDirty) {
      if (lanternPostRef.current) lanternPostRef.current.instanceMatrix.needsUpdate = true;
      if (lanternGlowRef.current) lanternGlowRef.current.instanceMatrix.needsUpdate = true;
      if (lanternHaloRef.current) lanternHaloRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Golden-Emerald Misty Woodland Dusk Sky Dome, 360° Forested Peaks & Magical Fireflies */}
      <group ref={skyGroupRef}>
        <mesh material={skyMat} frustumCulled={false}>
          <sphereGeometry args={[190, 36, 24]} />
        </mesh>
        <mesh geometry={mountainGeom} frustumCulled={false}>
          <meshStandardMaterial color="#101f18" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <Sparkles
          count={120}
          scale={[44, 6.5, 44]}
          position={[0, 2.8, 0]}
          size={2.8}
          speed={0.35}
          opacity={0.78}
          color="#ffd873"
        />
      </group>

      {/* Infinite World-Space Mossy Woodland Earth & Dappled Canopy Floor (CSM PBR) */}
      <mesh
        ref={groundRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.006, 0]}
        material={floorMat}
        receiveShadow
      >
        <planeGeometry args={[300, 300]} />
      </mesh>

      {/* Infinite Rolling Mossy Forest Hills Matching getGroundHeight() 1:1 */}
      {moundMeshes.map((m, idx) => (
        <mesh
          key={m.id}
          ref={(el) => {
            moundRefs.current[idx] = el;
          }}
          geometry={m.geometry}
          position={[m.x, 0, m.z]}
          material={floorMat}
          receiveShadow
          castShadow
        />
      ))}

      {/* Sculpted Multi-Tier Old-Growth Evergreen Pines (Wind-Swaying CSM Shader) */}
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeom, null, trees.length]}
        frustumCulled={false}
        castShadow
      >
        <meshStandardMaterial color="#3b2a1d" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[canopyGeom, foliageMat, trees.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />

      {/* Forest Undergrowth Bushes & Ferns */}
      <instancedMesh
        ref={bushRef}
        args={[bushGeom, bushMat, bushes.length]}
        frustumCulled={false}
        receiveShadow
      />

      {/* Sculpted Craggy Moss-Topped Granite Boulders */}
      <instancedMesh
        ref={rockRef}
        args={[boulderGeom, rockMat, rocks.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />

      {/* Timber Trail Lanterns with Warm Volumetric Golden Light Cones */}
      <instancedMesh ref={lanternPostRef} args={[null, null, lanterns.length]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.16, 2.6, 0.16]} />
        <meshStandardMaterial color="#3c2c1e" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={lanternGlowRef} args={[null, null, lanterns.length]} frustumCulled={false}>
        <boxGeometry args={[0.26, 0.28, 0.26]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#f59e0b"
          emissiveIntensity={3.1}
          toneMapped={false}
        />
      </instancedMesh>
      <instancedMesh ref={lanternHaloRef} args={[null, null, lanterns.length]} material={haloMat} frustumCulled={false}>
        <coneGeometry args={[2.1, 2.6, 14, 1, true]} />
      </instancedMesh>

      {/* GPU-Batched three.quarks Golden Woodland Atmosphere */}
      <StageWeatherQuarks enabled preset="forest" driveStateRef={driveStateRef} />
    </group>
  );
}
