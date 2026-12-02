# Vehicle Contract, Archetype Benchmarks & Starter Templates

Reference companion for the `vehicle-builder` skill in **CAR STUDIO**.

---

## 1. Archetype Proportions & Physics Benchmarks

Use these realistic real-world reference ranges (1 unit = 1 meter) when tuning a new vehicle archetype:

| Archetype | L × W × H (m) | Wheelbase (m) | Wheel R (F/R m) | `maxFwdSpeed` (m/s) | `accelForce` | `suspensionStiffness` | `maxCompress` / `maxDroop` | `chaseCam` (`baseDist`, `height`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Electric Hypercar** | `4.57 × 2.04 × 1.22` | `2.72` | `0.355 / 0.368` | `65.0` (~145 mph) | `5.6` | `62` | `0.16 / 0.08` | `6.45, 2.02` |
| **GT Coupe / Supercar** | `4.68 × 1.98 × 1.28` | `2.76` | `0.345 / 0.360` | `62.0` (~139 mph) | `5.2` | `58` | `0.17 / 0.09` | `6.60, 2.08` |
| **Rally Hatchback** | `4.18 × 1.88 × 1.44` | `2.56` | `0.335 / 0.335` | `52.0` (~116 mph) | `5.4` | `46` | `0.24 / 0.14` | `6.10, 2.20` |
| **Off-Road 4x4 SUV** | `4.85 × 2.08 × 1.92` | `2.92` | `0.435 / 0.435` | `46.0` (~103 mph) | `4.1` | `38` | `0.30 / 0.18` | `7.40, 2.65` |
| **Formula / Open-Wheel** | `5.30 × 2.00 × 0.98` | `3.40` | `0.360 / 0.360` | `74.0` (~165 mph) | `7.2` | `84` | `0.10 / 0.05` | `7.00, 1.85` |
| **Cyber Pickup / Truck** | `5.60 × 2.15 × 1.80` | `3.55` | `0.440 / 0.440` | `50.0` (~112 mph) | `4.6` | `42` | `0.28 / 0.16` | `8.10, 2.60` |

---

## 2. `VehicleDefinition` Starter Template (`src/vehicles/<id>/index.js`)

```js
export const MY_VEHICLE_SPEC = {
  length: 4.65,
  width: 1.98,
  height: 1.32,
  wheelbase: 2.74,
  frontAxleZ: 1.37,
  rearAxleZ: -1.37,
  frontWheelR: 0.35,
  rearWheelR: 0.36,
  frontTireW: 0.28,
  rearTireW: 0.34,
  frontTrackX: 0.84,
  rearTrackX: 0.84,
  frontArchR: 0.385,
  rearArchR: 0.395,
  colors: {
    bodyPrimary: 0xc81d25,
    matteTrim: 0x14161a,
    obsidianGlass: 0x050608,
    accentMetal: 0x9aa3b2,
    headlightLed: 0xf4f7ff,
    taillightLed: 0xff1e16,
  },
};

export const myVehicle = {
  id: 'my-vehicle-id',
  name: 'Display Vehicle Name',
  shortName: 'Short Name',
  category: 'GT Coupe',
  subtitle: '4.65 m × 1.98 m × 1.32 m · Procedural 3D',
  defaultPaint: '#c81d25',
  paintPresets: [
    { name: 'Factory Red',      hex: '#c81d25' },
    { name: 'Titanium Silver',  hex: '#c8ccd0' },
    { name: 'Midnight Blue',    hex: '#1e40af' },
    { name: 'British Green',    hex: '#14532d' },
    { name: 'Solar Orange',     hex: '#ea5b14' },
    { name: 'Obsidian Matte',   hex: '#2b303a' },
  ],
  capabilities: {
    explodedView: true,
    thrusters: false,
    paintable: true,
    fanRotors: false,
    viewModes: true,
  },
  spec: MY_VEHICLE_SPEC,
  physics: {
    maxFwdSpeed: 62.0,
    maxRevSpeed: -12.0,
    accelForce: 5.2,
    brakeForce: 16.5,
    handbrakeForce: 21.0,
    reverseForce: 3.5,
    aeroDragCoeff: 0.00062,
    rollingResist: 0.72,
    maxSteerLowSpeed: 0.48,
    maxSteerHighSpeed: 0.14,
    suspensionStiffness: 58.0,
    suspensionDamping: 10.0,
    maxDroop: 0.09,
    maxCompress: 0.17,
    chaseCam: {
      baseDist: 6.6,
      speedDistBoost: 1.05,
      height: 2.08,
      lookAhead: 2.6,
      lookHeight: 0.62,
    },
    colliders: [
      { args: [0.94, 0.32, 2.22], position: [0, 0.46, 0.0] },
      { args: [0.72, 0.25, 1.25], position: [0, 1.02, -0.18] },
    ],
  },
  camera: {
    initialPreset: 'Hero 3/4',
    orbitTarget: [0, 0.54, 0],
    minDistance: 2.6,
    maxDistance: 16.0,
    presets: {
      'Hero 3/4':  { pos: [-4.25, 2.30, 4.05], target: [0, 0.52, 0] },
      'Front 3/4': { pos: [3.55, 1.05, 3.95],  target: [0, 0.52, 0.12] },
      'Side':      { pos: [-6.00, 0.96, 0.0],  target: [0, 0.54, 0] },
      'Rear':      { pos: [0.0, 0.85, -5.60],  target: [0, 0.52, -0.12] },
      'Rear 3/4':  { pos: [3.55, 1.58, -3.85], target: [0, 0.54, -0.12] },
      'Top':       { pos: [0.01, 7.10, 0.25],  target: [0, 0.48, 0] },
    },
    explodedPreset: {
      pos: [-6.8, 3.5, 6.4],
      target: [-0.2, 1.3, -0.1],
    },
  },
  lights: {
    rearBounce:  { offsetZ: -2.48, targetOffsetZ: -3.0, y: 0.36, color: '#ff1a12', intensity: 14, distance: 5.5 },
    frontBounce: { offsetZ: 2.48,  targetOffsetZ: 2.9,  y: 0.34, color: '#f2f6ff', intensity: 8.0, distance: 4.8 },
  },
  thrusters: {
    offsets: [], // Populate [[x, y, z], ...] only when capabilities.thrusters === true
  },
  exploded: {
    duration: 2.0,
    offsets: {
      cab:        { start: 0.00, end: 0.90, pos: [0, 1.85, -0.05] },
      body:       { start: 0.05, end: 0.95, pos: [0, 1.08, 0] },
      frame:      { start: 0.08, end: 0.96, pos: [0, 0.44, 0] },
      engine:     { start: 0.06, end: 0.98, pos: [0, 0.42, 1.15] },
      wheels:     { start: 0.04, end: 0.98, lateral: 1.15, y: 0.18, longitudinal: 0.17 },
    },
    callouts: [
      { id: 'cab',    name: 'Cab',    anchor: [0.22, 3.00, -0.15], elbow: [0.60, 3.35, -0.15], tip: [1.15, 3.35, -0.15] },
      { id: 'body',   name: 'Body',   anchor: [-0.90, 1.90, 0.05], elbow: [-1.58, 2.45, -0.10], tip: [-2.18, 2.45, -0.20] },
      { id: 'wheels', name: 'Wheels', anchor: [-1.98, 0.54, 1.50], elbow: [-2.68, 0.72, 1.50], tip: [-3.22, 0.72, 1.50] },
    ],
  },
  legends: {
    showcase: {
      title: 'Showcase Legend',
      items: [
        { color: '#c81d25', label: 'Metallic Body Paint', dynamicPaint: true },
        { color: '#14161a', label: 'Obsidian Glass & Trim' },
        { color: '#ff221a', label: 'LED Tail Bar' },
      ],
    },
  },
  audio: {
    engineProfile: 'v8-sport',
    tailLightIdleEmissive: 4.8,
    tailLightBrakeEmissive: 8.5,
  },
  async loadBuilder() {
    const mod = await import('./buildExterior.js');
    return mod.buildMyVehicle;
  },
};
```

---

## 3. GLTF / GLB Adapter Pattern (`buildFromGlb.js`)

Use this pattern when the user provides an external `.glb` / `.gltf` placed in `public/models/vehicles/<vehicle-id>/model.glb` (skips sculpting the exterior from scratch!).
- If the `.glb` uses Draco compression, attach `DRACOLoader` (`three/examples/jsm/loaders/DRACOLoader.js`) with decoders hosted locally in `public/draco/`.
- If the user provides `.obj` or `.fbx`, prefer converting to `.glb` (smaller, PBR-native, faster parse) or load via `OBJLoader`/`FBXLoader` using the exact same normalization & wheel-reparenting contract below.

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeVehicleAssembly } from '../contract.js';
import { MY_VEHICLE_SPEC as SPEC } from './index.js';

export async function buildMyGlbVehicle() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('/models/vehicles/my-vehicle-id/model.glb');
  const raw = gltf.scene;

  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  // 1. Normalize orientation (+Z front) & scale to target SPEC.length
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = SPEC.length / Math.max(size.z, 0.001);
  raw.scale.setScalar(scale);

  // 2. Center X/Z and ground lowest vertex to Y = 0
  box.setFromObject(raw);
  const center = new THREE.Vector3();
  box.getCenter(center);
  raw.position.set(-center.x, -box.min.y, -center.z);
  raw.updateMatrixWorld(true);

  const paintMaterials = [];
  const wheelMap = new Map();
  let tailLedMat = null;

  raw.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const n = obj.name.toLowerCase();
    if (n.includes('body') || n.includes('paint')) {
      paintMaterials.push(obj.material);
    }
    if (n.includes('taillight') || n.includes('brake_led')) {
      tailLedMat = obj.material;
    }
  });

  chassisGroup.add(raw);

  // 3. Re-parent named wheel nodes (Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR) into steerPivot -> spinGroup
  const wheelDefs = [
    { id: 'FL', nodeName: 'Wheel_FL', isFront: true,  isLeft: true,  r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'FR', nodeName: 'Wheel_FR', isFront: true,  isLeft: false, r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'RL', nodeName: 'Wheel_RL', isFront: false, isLeft: true,  r: SPEC.rearWheelR,  w: SPEC.rearTireW },
    { id: 'RR', nodeName: 'Wheel_RR', isFront: false, isLeft: false, r: SPEC.rearWheelR,  w: SPEC.rearTireW },
  ];

  const wheels = [];
  for (const wd of wheelDefs) {
    const wheelObj = raw.getObjectByName(wd.nodeName);
    const steerPivot = new THREE.Group();
    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    if (wheelObj) {
      const wBox = new THREE.Box3().setFromObject(wheelObj);
      const wCenter = new THREE.Vector3();
      wBox.getCenter(wCenter);
      steerPivot.position.copy(wCenter);
      wheelObj.parent.remove(wheelObj);
      wheelObj.position.sub(wCenter);
      spinGroup.add(wheelObj);
      wheelMap.set(wd.id, wCenter);
    } else {
      const x = (wd.isLeft ? -1 : 1) * (wd.isFront ? SPEC.frontTrackX : SPEC.rearTrackX);
      const z = wd.isFront ? SPEC.frontAxleZ : SPEC.rearAxleZ;
      steerPivot.position.set(x, wd.r, z);
    }

    group.add(steerPivot);
    wheels.push({
      id: wd.id,
      isFront: wd.isFront,
      isLeft: wd.isLeft,
      baseX: steerPivot.position.x,
      baseY: steerPivot.position.y,
      baseZ: steerPivot.position.z,
      radius: wd.r,
      width: wd.w,
      steerPivot,
      spinGroup,
    });
  }

  const assembly = {
    id: 'my-vehicle-id',
    group,
    chassisGroup,
    parts: { bodyGroup: chassisGroup },
    wheels,
    fanRotors: [],
    tailLedMat,
    paintMaterials: [...new Set(paintMaterials)],
  };
  assembly.dispose = () => disposeVehicleAssembly(assembly);
  return assembly;
}
```
