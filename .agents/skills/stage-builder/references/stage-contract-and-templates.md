# Stage Contract, Biome Benchmarks & Starter Templates

Reference companion for the `stage-builder` skill in **CAR STUDIO**.

---

## 1. Biome Surface Physics & Tire Particle Benchmarks

| Biome Archetype | `gripMultiplier` | `brakeMultiplier` | `rollingResistMultiplier` | `lateralRollMultiplier` | `tireParticles.colorStart` (RGBA) | `intensity` |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: |
| **Studio / Dry Asphalt** | `1.00` | `1.00` | `1.00` | `1.00` | `[0.76, 0.80, 0.87, 0.44]` | `1.00` |
| **GP Race Tarmac** | `1.08` | `1.12` | `0.92` | `0.94` | `[0.70, 0.74, 0.82, 0.38]` | `0.90` |
| **Wet Neon City** | `0.86` | `0.88` | `1.02` | `1.06` | `[0.68, 0.84, 0.98, 0.50]` | `1.30` |
| **Woodland / Dirt Trail** | `0.90` | `0.92` | `1.08` | `1.05` | `[0.64, 0.58, 0.48, 0.46]` | `1.15` |
| **Desert Sand Dunes** | `0.80` | `0.84` | `1.28` | `1.12` | `[0.88, 0.72, 0.48, 0.56]` | `1.50` |
| **Packed Snow & Ice** | `0.74` | `0.72` | `1.18` | `1.15` | `[0.92, 0.97, 1.00, 0.62]` | `1.45` |
| **Salt Flats (High Speed)** | `0.95` | `0.92` | `0.96` | `0.98` | `[0.94, 0.94, 0.96, 0.48]` | `1.20` |

---

## 2. Default Infinite 360° Stage Template (`src/stages/<id>/index.js`)

```js
import { evalRadialMounds, wrapPeriodic } from '../contract.js';

export const MY_STAGE_TILE = 220; // Always keep atmosphere.fogFar < MY_STAGE_TILE / 2!

export const MY_STAGE_MOUNDS = [
  { id: 'm-1', x:   0.0, z:  32.0, radius: 7.0, height: 0.28 },
  { id: 'm-2', x: -34.0, z:  46.0, radius: 9.0, height: 0.42 },
  { id: 'm-3', x:  38.0, z: -40.0, radius: 8.5, height: 0.38 },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Deterministic solid props shared 1:1 between <Name>Stage.jsx and DriveController collisions
export const MY_STAGE_PROPS = (() => {
  const rand = seededRand(2026);
  const arr = [];
  const half = MY_STAGE_TILE * 0.5;
  let attempts = 0;
  while (arr.length < 60 && attempts < 800) {
    attempts++;
    const x = (rand() - 0.5) * MY_STAGE_TILE;
    const z = (rand() - 0.5) * MY_STAGE_TILE;
    if (Math.hypot(x, z) < 22) continue; // Keep spawn clearing completely open!
    if (Math.abs(x) > half - 4 || Math.abs(z) > half - 4) continue;
    arr.push({ x, z, scale: 0.85 + rand() * 1.1, rotY: rand() * Math.PI * 2 });
  }
  return arr;
})();

const MY_SOLID_OBSTACLES = MY_STAGE_PROPS.map((p) => ({
  x: p.x,
  z: p.z,
  radius: 0.72 * p.scale,
}));

export const myStage = {
  id: 'my-stage-id',
  name: 'Display Stage Name',
  shortName: 'Short Name',
  category: 'Desert',
  accent: '#f59e0b',
  description: 'Infinite 360° open-world biome with rolling terrain, sculpted landmarks & custom shaders.',
  hideStudioFloorInDrive: true,
  solidObstacles: MY_SOLID_OBSTACLES,
  boundary: {
    type: 'infinite',
    tileSize: MY_STAGE_TILE,
  },
  atmosphere: {
    background: '#1e1510',
    fogColor: '#291c14',
    fogNear: 24,
    fogFar: 98, // Strictly < MY_STAGE_TILE / 2 (110)
    ambientIntensity: 0.46,
    ambientColor: '#ffdfc0',
    hemiSkyColor: '#ffe7cc',
    hemiGroundColor: '#4a3322',
    hemiIntensity: 0.85,
    keyLightIntensity: 66,
    keyLightColor: '#fff2de',
  },
  surface: {
    label: 'Desert Sand',
    gripMultiplier: 0.80,
    brakeMultiplier: 0.84,
    rollingResistMultiplier: 1.28,
    lateralRollMultiplier: 1.12,
    tireParticles: {
      colorStart: [0.88, 0.72, 0.48, 0.56],
      colorEnd: [0.64, 0.48, 0.30, 0.0],
      intensity: 1.5,
    },
  },
  getGroundHeight(x, z) {
    const px = wrapPeriodic(x, MY_STAGE_TILE);
    const pz = wrapPeriodic(z, MY_STAGE_TILE);
    return evalRadialMounds(px, pz, MY_STAGE_MOUNDS);
  },
  loadComponent: () => import('./MyStage.jsx'),
};
```

---

## 3. Infinite 360° Stage Component Skeleton (`src/stages/<id>/MyStage.jsx`)

```jsx
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { buildRadialMoundGeometry, wrapAroundCenter } from '../contract.js';
import {
  createAtmosphericSkyMaterial,
  createMossyRockCsmMaterial,
} from '../../materials/stageShaders.js';
import {
  buildCraggyBoulderGeometry,
  buildMountainRangeRingGeometry,
} from '../geometryBuilders.js';
import StageWeatherQuarks from '../../components/StageWeatherQuarks.jsx';
import { MY_STAGE_MOUNDS, MY_STAGE_PROPS, MY_STAGE_TILE } from './index.js';

const _dummy = new THREE.Object3D();

export default function MyStage({ driveStateRef }) {
  const skyGroupRef = useRef(null);
  const groundRef = useRef(null);
  const moundRefs = useRef([]);
  const propInstRef = useRef(null);

  // 1. Allocate custom CSM / GLSL materials & sculpted geometries ONCE
  const skyMat = useMemo(() => createAtmosphericSkyMaterial({ /* biome palette */ }), []);
  const propMat = useMemo(() => createMossyRockCsmMaterial({ /* rock palette */ }), []);
  const propGeom = useMemo(() => buildCraggyBoulderGeometry(1.0, 2026), []);
  const mountainGeom = useMemo(
    () => buildMountainRangeRingGeometry({ radius: 148, baseY: -3, maxPeakHeight: 38, seed: 77 }),
    []
  );
  const moundMeshes = useMemo(
    () => MY_STAGE_MOUNDS.map((m) => ({ ...m, geometry: buildRadialMoundGeometry(m.radius, m.height, 26) })),
    []
  );
  const props = useMemo(
    () => MY_STAGE_PROPS.map((p) => ({ ...p, lastX: NaN, lastZ: NaN })),
    []
  );

  // 2. Mandatory GPU disposal on unmount / stage switch
  useEffect(() => {
    return () => {
      skyMat.dispose();
      propMat.dispose();
      propGeom.dispose();
      mountainGeom.dispose();
      moundMeshes.forEach((m) => m.geometry.dispose());
    };
  }, [skyMat, propMat, propGeom, mountainGeom, moundMeshes]);

  // 3. Per-frame O(1) toroidal wrapping around driveStateRef
  useFrame((state) => {
    const s = driveStateRef?.current;
    const cx = s?.x ?? 0;
    const cz = s?.z ?? 0;

    skyMat.uniforms.uTime.value = state.clock.elapsedTime;
    if (skyGroupRef.current) skyGroupRef.current.position.set(cx, 0, cz);
    if (groundRef.current) groundRef.current.position.set(cx, -0.005, cz);

    for (let i = 0; i < moundMeshes.length; i++) {
      const mesh = moundRefs.current[i];
      if (!mesh) continue;
      const m = moundMeshes[i];
      mesh.position.set(
        wrapAroundCenter(m.x, cx, MY_STAGE_TILE),
        0,
        wrapAroundCenter(m.z, cz, MY_STAGE_TILE)
      );
    }

    let dirty = false;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const wx = wrapAroundCenter(p.x, cx, MY_STAGE_TILE);
      const wz = wrapAroundCenter(p.z, cz, MY_STAGE_TILE);
      if (wx === p.lastX && wz === p.lastZ) continue;
      p.lastX = wx;
      p.lastZ = wz;
      dirty = true;

      _dummy.position.set(wx, 0.3 * p.scale, wz);
      _dummy.rotation.set(0, p.rotY, 0);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      propInstRef.current?.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty && propInstRef.current) {
      propInstRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={skyGroupRef}>
        <mesh material={skyMat} frustumCulled={false}>
          <sphereGeometry args={[190, 36, 24]} />
        </mesh>
        <mesh geometry={mountainGeom} frustumCulled={false}>
          <meshStandardMaterial color="#2a1d15" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      </group>

      <mesh ref={groundRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        {/* Replace with a dedicated world-space CSM ground shader from src/materials/stageShaders.js! */}
        <meshStandardMaterial color="#8f6b47" roughness={0.85} />
      </mesh>

      {moundMeshes.map((m, idx) => (
        <mesh
          key={m.id}
          ref={(el) => { moundRefs.current[idx] = el; }}
          geometry={m.geometry}
          position={[m.x, 0, m.z]}
          receiveShadow
          castShadow
        >
          <meshStandardMaterial color="#8f6b47" roughness={0.85} />
        </mesh>
      ))}

      <instancedMesh
        ref={propInstRef}
        args={[propGeom, propMat, props.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />

      <StageWeatherQuarks enabled preset="studio" driveStateRef={driveStateRef} />
    </group>
  );
}
```

---

## 4. Dedicated Straight-Track Exception (`boundary.type === 'box'`)

Only when the user explicitly requests a straightway/drag/circuit track:
- Set `boundary: { type: 'box', minX, maxX, minZ, maxZ, margin: 1.25, loopZ: true }`.
- Extend the visual road, barriers, and scenery at least `90–120 m` past both `minZ` and `maxZ` so when `containVehicleInStage()` wraps `driveState.z` (and shifts `camera.position.z` + `_currentLookAt.z` by `wrappedDeltaZ`), the loop transition is 100% seamless.

---

## 5. Using Existing `.glb` / `.gltf` Stage Assets (No Building from Scratch!)

### A. Hybrid Pattern — Instanced `.glb` Props in an Infinite 360° World
Place user-provided prop models in `public/models/stages/<stage-id>/` (e.g., `pine-tree.glb`, `boulder.glb`), extract each mesh's `geometry` & `material` via `@react-three/drei`'s `useGLTF`, and wrap them toroidally with `InstancedMesh` (`frustumCulled={false}`) + 1:1 `solidObstacles`:

```jsx
import { useGLTF } from '@react-three/drei';

// Inside <Name>Stage.jsx:
const { nodes, materials } = useGLTF('/models/stages/my-stage/pine-tree.glb');
// Then bind nodes.TreeTrunk.geometry + materials.BarkMat (and canopy) to toroidally wrapped <instancedMesh frustumCulled={false} />!
```

### B. Full-Stage `.glb` / `.gltf` Adapter Pattern
When the user supplies an entire 3D environment/track `.glb` in `public/models/stages/<stage-id>/environment.glb`:
1. Load with `useGLTF('/models/stages/<stage-id>/environment.glb')` inside `<Name>Stage.jsx`, normalize scale to meters, and align the spawn road surface cleanly to `(0, 0, 0)` facing `+Z`.
2. Enable `castShadow` and `receiveShadow` on terrain/structure meshes so `N8AO` and studio/stage lights integrate naturally.
3. For uneven `.glb` terrain elevation, either match an analytical `getGroundHeight(x, z)` formula or attach `three-mesh-bvh` (`computeBoundsTree()`) to the terrain mesh and perform a fast downward raycast in `getGroundHeight(x, z)`.
4. Pair with CAR STUDIO's sky dome (`createAtmosphericSkyMaterial`), stage-matched `<Environment>`, `StageWeatherQuarks`, `TireParticles`, and `solidObstacles` / Rapier colliders!

---

## 6. Mandatory 3D Floating Island Diorama (`src/components/StageFloatingIslands.jsx`)

Every registered stage is previewed in the **Drive → 3D Floating Island Stage Carousel** (`StageCarouselModal.jsx`). Whenever you add a new stage `<stage-id>`, always add a lightweight miniature floating island builder to `src/components/StageFloatingIslands.jsx` and wire it in `StageFloatingIslandModel`:

```js
function buildMyStageIsland() {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.48,
    radiusZ: 1.94,
    topThickness: 0.24,
    bottomDepth: 0.86,
    seed: 55,
    flatTop: false,
  });

  const matTop = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.82 });
  const matUnder = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.88, flatShading: true });
  root.add(new THREE.Mesh(topGeom, matTop));
  root.add(new THREE.Mesh(bottomGeom, matUnder));

  // Add 3–5 iconic miniature landmarks (dunes, canyon arch, buildings, trees, water, lights)
  return root;
}
```

Then register the new case inside `StageFloatingIslandModel`:
```js
case 'my-stage':
  return buildMyStageIsland();
```
All procedural geometries and materials attached to `root` are automatically disposed on modal close by `disposeGroupResources(islandGroup)`.
