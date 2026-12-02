import { evalRadialMounds, wrapPeriodic } from '../contract.js';

export const SNOW_TILE_SIZE = 220;

// Smooth open-world snowdrifts repeating seamlessly every 220m in X & Z
export const SNOW_MOUNDS = [
  { id: 'sm-1',  x:  0.0,  z:  26.0, radius: 5.5, height: 0.24 },
  { id: 'sm-2',  x: -24.0, z:  38.0, radius: 7.2, height: 0.36 },
  { id: 'sm-3',  x:  28.0, z:  46.0, radius: 6.8, height: 0.34 },
  { id: 'sm-4',  x: -14.0, z:  72.0, radius: 7.5, height: 0.32 },
  { id: 'sm-5',  x:  44.0, z:  14.0, radius: 8.0, height: 0.40 },
  { id: 'sm-6',  x: -46.0, z:  12.0, radius: 7.8, height: 0.38 },
  { id: 'sm-7',  x:  26.0, z: -34.0, radius: 7.0, height: 0.32 },
  { id: 'sm-8',  x: -32.0, z: -42.0, radius: 6.8, height: 0.30 },
  { id: 'sm-9',  x:  68.0, z:  64.0, radius: 8.5, height: 0.44 },
  { id: 'sm-10', x: -66.0, z:  62.0, radius: 8.2, height: 0.42 },
  { id: 'sm-11', x:  74.0, z: -68.0, radius: 8.0, height: 0.38 },
  { id: 'sm-12', x: -72.0, z: -64.0, radius: 7.6, height: 0.36 },
  { id: 'sm-13', x:   4.0, z: -78.0, radius: 7.4, height: 0.34 },
  { id: 'sm-14', x: -84.0, z:  -4.0, radius: 8.4, height: 0.40 },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Deterministic solid props shared 1:1 between SnowTundraStage.jsx and DriveController collision solver
export const SNOW_TREES = (() => {
  const rand = seededRand(4207);
  const arr = [];
  const half = SNOW_TILE_SIZE * 0.5;
  let attempts = 0;
  while (arr.length < 92 && attempts < 1000) {
    attempts++;
    const x = (rand() - 0.5) * SNOW_TILE_SIZE;
    const z = (rand() - 0.5) * SNOW_TILE_SIZE;
    if (Math.hypot(x, z) < 22) continue;
    if (Math.abs(x) > half - 3 || Math.abs(z) > half - 3) continue;
    let tooClose = false;
    for (let m = 0; m < SNOW_MOUNDS.length; m++) {
      if (Math.hypot(x - SNOW_MOUNDS[m].x, z - SNOW_MOUNDS[m].z) < SNOW_MOUNDS[m].radius + 3.5) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    arr.push({
      x,
      z,
      scale: 0.85 + rand() * 0.95,
      rotY: rand() * Math.PI * 2,
    });
  }
  return arr;
})();

export const SNOW_BOULDERS = (() => {
  const rand = seededRand(8123);
  const arr = [];
  let attempts = 0;
  while (arr.length < 36 && attempts < 500) {
    attempts++;
    const x = (rand() - 0.5) * SNOW_TILE_SIZE;
    const z = (rand() - 0.5) * SNOW_TILE_SIZE;
    if (Math.hypot(x, z) < 20) continue;
    arr.push({
      x,
      z,
      sx: 0.9 + rand() * 1.6,
      sy: 0.65 + rand() * 1.0,
      sz: 0.9 + rand() * 1.6,
      rotY: rand() * Math.PI * 2,
    });
  }
  return arr;
})();

export const SNOW_BEACONS = (() => {
  const rand = seededRand(9012);
  const arr = [];
  let attempts = 0;
  while (arr.length < 18 && attempts < 400) {
    attempts++;
    const x = (rand() - 0.5) * SNOW_TILE_SIZE;
    const z = (rand() - 0.5) * SNOW_TILE_SIZE;
    if (Math.hypot(x, z) < 16) continue;
    arr.push({ x, z });
  }
  return arr;
})();

const SNOW_SOLID_OBSTACLES = [
  ...SNOW_TREES.map((t) => ({ x: t.x, z: t.z, radius: 0.42 * t.scale })),
  ...SNOW_BOULDERS.map((b) => ({ x: b.x, z: b.z, radius: Math.max(b.sx, b.sz) * 0.72 })),
  ...SNOW_BEACONS.map((bc) => ({ x: bc.x, z: bc.z, radius: 0.22 })),
];

export const snowTundraStage = {
  id: 'snow-tundra',
  name: 'Alpine Snow Park',
  shortName: 'Snow Park',
  category: 'Winter',
  accent: '#7dd3fc',
  description: 'Infinite 360° arctic snowfield with rolling snowdrifts, frosted ice patches, alpine pines & snowfall.',
  hideStudioFloorInDrive: true,
  solidObstacles: SNOW_SOLID_OBSTACLES,
  boundary: {
    type: 'infinite',
    tileSize: SNOW_TILE_SIZE,
  },
  atmosphere: {
    background: '#162436',
    fogColor: '#1b2d42',
    fogNear: 24,
    fogFar: 98,
    ambientIntensity: 0.54,
    ambientColor: '#d9ecff',
    hemiSkyColor: '#e4f2ff',
    hemiGroundColor: '#566f8a',
    hemiIntensity: 0.94,
    keyLightIntensity: 68,
    keyLightColor: '#eef6ff',
  },
  surface: {
    label: 'Packed Snow & Ice',
    gripMultiplier: 0.74,
    brakeMultiplier: 0.72,
    rollingResistMultiplier: 1.18,
    lateralRollMultiplier: 1.15,
    tireParticles: {
      colorStart: [0.92, 0.97, 1.0, 0.62],
      colorEnd: [0.78, 0.88, 0.98, 0.0],
      intensity: 1.45,
    },
  },
  getGroundHeight(x, z) {
    const px = wrapPeriodic(x, SNOW_TILE_SIZE);
    const pz = wrapPeriodic(z, SNOW_TILE_SIZE);
    return evalRadialMounds(px, pz, SNOW_MOUNDS);
  },
  loadComponent: () => import('./SnowTundraStage.jsx'),
};
