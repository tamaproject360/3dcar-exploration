import { evalRadialMounds, wrapPeriodic } from '../contract.js';

export const FOREST_TILE_SIZE = 220;

// Gentle rolling woodland hills & mossy berms repeating seamlessly every 220m in X & Z
export const FOREST_MOUNDS = [
  { id: 'fm-1',  x:  0.0,  z:  30.0, radius: 6.5, height: 0.24 },
  { id: 'fm-2',  x: -28.0, z:  42.0, radius: 8.2, height: 0.34 },
  { id: 'fm-3',  x:  34.0, z:  48.0, radius: 7.5, height: 0.32 },
  { id: 'fm-4',  x: -16.0, z:  76.0, radius: 8.0, height: 0.30 },
  { id: 'fm-5',  x:  52.0, z:  12.0, radius: 8.6, height: 0.38 },
  { id: 'fm-6',  x: -50.0, z:  16.0, radius: 8.4, height: 0.36 },
  { id: 'fm-7',  x:  28.0, z: -38.0, radius: 7.4, height: 0.30 },
  { id: 'fm-8',  x: -36.0, z: -44.0, radius: 7.2, height: 0.28 },
  { id: 'fm-9',  x:  74.0, z:  68.0, radius: 9.0, height: 0.42 },
  { id: 'fm-10', x: -70.0, z:  66.0, radius: 8.8, height: 0.40 },
  { id: 'fm-11', x:  72.0, z: -72.0, radius: 8.2, height: 0.36 },
  { id: 'fm-12', x: -76.0, z: -66.0, radius: 8.0, height: 0.35 },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Deterministic solid woodland props shared 1:1 between ForestPassStage.jsx & DriveController collisions
export const FOREST_TREES = (() => {
  const rand = seededRand(7721);
  const arr = [];
  const half = FOREST_TILE_SIZE * 0.5;
  let attempts = 0;
  while (arr.length < 120 && attempts < 1400) {
    attempts++;
    const x = (rand() - 0.5) * FOREST_TILE_SIZE;
    const z = (rand() - 0.5) * FOREST_TILE_SIZE;
    if (Math.hypot(x, z) < 20) continue;
    if (Math.abs(x) > half - 3 || Math.abs(z) > half - 3) continue;
    let tooClose = false;
    for (let m = 0; m < FOREST_MOUNDS.length; m++) {
      if (Math.hypot(x - FOREST_MOUNDS[m].x, z - FOREST_MOUNDS[m].z) < FOREST_MOUNDS[m].radius + 3.0) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    arr.push({
      x,
      z,
      scale: 0.85 + rand() * 1.15,
      rotY: rand() * Math.PI * 2,
    });
  }
  return arr;
})();

export const FOREST_BOULDERS = (() => {
  const rand = seededRand(3141);
  const arr = [];
  let attempts = 0;
  while (arr.length < 44 && attempts < 600) {
    attempts++;
    const x = (rand() - 0.5) * FOREST_TILE_SIZE;
    const z = (rand() - 0.5) * FOREST_TILE_SIZE;
    if (Math.hypot(x, z) < 18) continue;
    arr.push({
      x,
      z,
      sx: 0.8 + rand() * 1.4,
      sy: 0.55 + rand() * 0.85,
      sz: 0.8 + rand() * 1.4,
      rotY: rand() * Math.PI * 2,
    });
  }
  return arr;
})();

export const FOREST_LANTERNS = (() => {
  const rand = seededRand(5150);
  const arr = [];
  let attempts = 0;
  while (arr.length < 22 && attempts < 400) {
    attempts++;
    const x = (rand() - 0.5) * FOREST_TILE_SIZE;
    const z = (rand() - 0.5) * FOREST_TILE_SIZE;
    if (Math.hypot(x, z) < 15) continue;
    arr.push({ x, z });
  }
  return arr;
})();

const FOREST_SOLID_OBSTACLES = [
  ...FOREST_TREES.map((t) => ({ x: t.x, z: t.z, radius: 0.44 * t.scale })),
  ...FOREST_BOULDERS.map((r) => ({ x: r.x, z: r.z, radius: Math.max(r.sx, r.sz) * 0.72 })),
  ...FOREST_LANTERNS.map((l) => ({ x: l.x, z: l.z, radius: 0.22 })),
];

export const forestPassStage = {
  id: 'forest-pass',
  name: 'Evergreen Forest',
  shortName: 'Forest',
  category: 'Woodland',
  accent: '#22c55e',
  description: 'Infinite 360° misty evergreen woodland with open glades, rolling hills, boulders & trail lanterns.',
  hideStudioFloorInDrive: true,
  solidObstacles: FOREST_SOLID_OBSTACLES,
  boundary: {
    type: 'infinite',
    tileSize: FOREST_TILE_SIZE,
  },
  atmosphere: {
    background: '#0d1914',
    fogColor: '#11211a',
    fogNear: 22,
    fogFar: 96,
    ambientIntensity: 0.40,
    ambientColor: '#cde5d2',
    hemiSkyColor: '#d9f0dc',
    hemiGroundColor: '#1c291f',
    hemiIntensity: 0.80,
    keyLightIntensity: 62,
    keyLightColor: '#fff5e0',
  },
  surface: {
    label: 'Woodland Trail',
    gripMultiplier: 0.90,
    brakeMultiplier: 0.92,
    rollingResistMultiplier: 1.08,
    lateralRollMultiplier: 1.05,
    tireParticles: {
      colorStart: [0.64, 0.58, 0.48, 0.46],
      colorEnd: [0.38, 0.34, 0.28, 0.0],
      intensity: 1.15,
    },
  },
  getGroundHeight(x, z) {
    const px = wrapPeriodic(x, FOREST_TILE_SIZE);
    const pz = wrapPeriodic(z, FOREST_TILE_SIZE);
    return evalRadialMounds(px, pz, FOREST_MOUNDS);
  },
  loadComponent: () => import('./ForestPassStage.jsx'),
};
