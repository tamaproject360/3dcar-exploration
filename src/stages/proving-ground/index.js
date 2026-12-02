import { evalRaisedCosineBumps, wrapPeriodic } from '../contract.js';

export const PROVING_GROUND_TILE = 180;

export const PROVING_GROUND_BUMPS = [
  // 1. Full-lane smooth studio speed bumps ahead of spawn
  { id: 'sb-1', x: 0,    z: 10.5, width: 7.4, length: 1.55, height: 0.145, accent: '#e87a1e' },
  { id: 'sb-2', x: 0,    z: 16.5, width: 7.4, length: 1.85, height: 0.175, accent: '#e87a1e' },
  { id: 'sb-3', x: 0,    z: 23.0, width: 7.4, length: 1.40, height: 0.135, accent: '#e87a1e' },

  // 2. Staggered alternating LEFT / RIGHT suspension test humps
  { id: 'alt-L1', x: -1.15, z: 32.0, width: 2.0, length: 2.2, height: 0.18, accent: '#ff3828' },
  { id: 'alt-R1', x:  1.15, z: 36.5, width: 2.0, length: 2.2, height: 0.18, accent: '#ff3828' },
  { id: 'alt-L2', x: -1.15, z: 41.0, width: 2.0, length: 2.2, height: 0.19, accent: '#ff3828' },
  { id: 'alt-R2', x:  1.15, z: 45.5, width: 2.0, length: 2.2, height: 0.19, accent: '#ff3828' },
  { id: 'alt-L3', x: -1.15, z: 50.0, width: 2.0, length: 2.2, height: 0.17, accent: '#ff3828' },

  // 3. Corrugated rapid washboard rumble bars (+X zone)
  { id: 'wb-1', x: 14.0, z: 12.0, width: 5.2, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-2', x: 14.0, z: 14.0, width: 5.2, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-3', x: 14.0, z: 16.0, width: 5.2, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-4', x: 14.0, z: 18.0, width: 5.2, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-5', x: 14.0, z: 20.0, width: 5.2, length: 0.85, height: 0.095, accent: '#cbd4e1' },

  // 4. Sweeping rolling undulations (-X zone)
  { id: 'hill-1', x: -15.5, z: 18.0, width: 7.0, length: 6.8, height: 0.28, accent: '#4da6ff' },
  { id: 'hill-2', x: -15.5, z: 34.0, width: 7.0, length: 6.8, height: 0.30, accent: '#4da6ff' },

  // 5. Rear slalom bumps (-Z zone)
  { id: 'rev-1', x: 0,    z: -16.0, width: 6.8, length: 1.7, height: 0.15, accent: '#e87a1e' },
  { id: 'rev-2', x: -1.2, z: -24.0, width: 2.2, length: 2.1, height: 0.17, accent: '#ff3828' },
  { id: 'rev-3', x:  1.2, z: -28.5, width: 2.2, length: 2.1, height: 0.17, accent: '#ff3828' },
];

export const PROVING_GROUND_ARCHES = [
  { id: 'arch-1', x: 0,   z: 28,  rotY: 0 },
  { id: 'arch-2', x: 0,   z: -48, rotY: 0 },
  { id: 'arch-3', x: 64,  z: 14,  rotY: Math.PI * 0.5 },
  { id: 'arch-4', x: -64, z: -18, rotY: Math.PI * 0.5 },
];

// Solid collision cylinders for every architectural softbox arch pylon (1:1 with visual geometry)
const PROVING_GROUND_OBSTACLES = PROVING_GROUND_ARCHES.flatMap((a) => {
  const cosR = Math.cos(a.rotY);
  const sinR = Math.sin(a.rotY);
  return [-7.2, 7.2].map((localX) => ({
    x: a.x + localX * cosR,
    z: a.z - localX * sinR,
    radius: 0.48,
  }));
});

export const provingGroundStage = {
  id: 'proving-ground',
  name: 'Proving Ground',
  shortName: 'Proving Ground',
  category: 'Open Arena',
  accent: '#ff3828',
  description: 'Infinite 360° dark studio test floor with repeating suspension bumps, washboards & rolling humps.',
  hideStudioFloorInDrive: true,
  solidObstacles: PROVING_GROUND_OBSTACLES,
  boundary: {
    type: 'infinite',
    tileSize: PROVING_GROUND_TILE,
  },
  atmosphere: {
    background: '#06070a',
    fogColor: '#06070a',
    fogNear: 26,
    fogFar: 86,
    ambientIntensity: 0.24,
    ambientColor: '#c8d6eb',
    hemiSkyColor: '#dce6f7',
    hemiGroundColor: '#090b0f',
    hemiIntensity: 0.58,
    keyLightIntensity: 58,
    keyLightColor: '#f7f9ff',
  },
  surface: {
    label: 'Studio Asphalt',
    gripMultiplier: 1.0,
    brakeMultiplier: 1.0,
    rollingResistMultiplier: 1.0,
    lateralRollMultiplier: 1.0,
    tireParticles: {
      colorStart: [0.76, 0.80, 0.87, 0.44],
      colorEnd: [0.45, 0.49, 0.56, 0.0],
      intensity: 1.0,
    },
  },
  getGroundHeight(x, z) {
    const px = wrapPeriodic(x, PROVING_GROUND_TILE);
    const pz = wrapPeriodic(z, PROVING_GROUND_TILE);
    return evalRaisedCosineBumps(px, pz, PROVING_GROUND_BUMPS);
  },
  loadComponent: () => import('./ProvingGroundStage.jsx'),
};
