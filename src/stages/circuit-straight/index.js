import { evalRaisedCosineBumps } from '../contract.js';

export const CIRCUIT_ROAD_HALF_W = 8.5;
export const CIRCUIT_MIN_Z = -55;
export const CIRCUIT_MAX_Z = 285;

// Subtle racing kerb ripple strips + optional chicane rumble pads along the straight
export const CIRCUIT_KERB_BUMPS = [
  { id: 'ck-1', x: -8.1, z: 60,  width: 1.4, length: 24, height: 0.045 },
  { id: 'ck-2', x:  8.1, z: 120, width: 1.4, length: 24, height: 0.045 },
  { id: 'ck-3', x: -8.1, z: 185, width: 1.4, length: 24, height: 0.045 },
  { id: 'ck-4', x:  8.1, z: 240, width: 1.4, length: 24, height: 0.045 },
];

export const circuitStraightStage = {
  id: 'circuit-straight',
  name: 'GP Circuit Straight',
  shortName: 'Circuit',
  category: 'Track',
  accent: '#3b82f6',
  description: 'High-speed floodlit GP straightway with FIA kerbs, gantries & seamless loop.',
  hideStudioFloorInDrive: true,
  boundary: {
    type: 'box',
    minX: -10.9,
    maxX: 10.9,
    minZ: CIRCUIT_MIN_Z,
    maxZ: CIRCUIT_MAX_Z,
    margin: 1.25,
    loopZ: true,
  },
  atmosphere: {
    background: '#090e1a',
    fogColor: '#090e1a',
    fogNear: 42,
    fogFar: 175,
    ambientIntensity: 0.34,
    ambientColor: '#cfdcf5',
    hemiSkyColor: '#c9ddff',
    hemiGroundColor: '#12151f',
    hemiIntensity: 0.72,
    keyLightIntensity: 64,
    keyLightColor: '#f6f9ff',
  },
  surface: {
    label: 'GP Race Asphalt',
    gripMultiplier: 1.08,
    brakeMultiplier: 1.12,
    rollingResistMultiplier: 0.92,
    lateralRollMultiplier: 0.94,
    tireParticles: {
      colorStart: [0.70, 0.74, 0.82, 0.38],
      colorEnd: [0.40, 0.44, 0.52, 0.0],
      intensity: 0.9,
    },
  },
  getGroundHeight(x, z) {
    // Subtle FIA serrated kerb vibration when riding along the painted track edge
    const absX = Math.abs(x);
    if (absX > CIRCUIT_ROAD_HALF_W - 0.65 && absX < CIRCUIT_ROAD_HALF_W + 0.85) {
      const ripple = 0.022 + 0.014 * Math.sin(z * 5.2);
      return Math.max(ripple, evalRaisedCosineBumps(x, z, CIRCUIT_KERB_BUMPS));
    }
    return evalRaisedCosineBumps(x, z, CIRCUIT_KERB_BUMPS);
  },
  loadComponent: () => import('./CircuitStraightStage.jsx'),
};
