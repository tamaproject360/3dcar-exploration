import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds a realistic sculpted multi-tier pine/spruce tree geometry:
 * - Organic tapered trunk with flared root base
 * - 5-6 irregular scalloped drooping bough tiers merged into ONE single draw call!
 *   (Replaces basic stacked plastic cones with real sculpted silhouette depth.)
 */
export function buildSculptedConiferGeometries({
  tiers = 6,
  totalHeight = 7.4,
  baseRadius = 2.25,
  seed = 101,
} = {}) {
  const rand = seededRand(seed);

  // 1. Organic flared bark trunk
  const trunkH = totalHeight * 0.42;
  const trunk = new THREE.CylinderGeometry(0.14, 0.34, trunkH, 9, 4);
  trunk.translate(0, trunkH * 0.5, 0);
  const tPos = trunk.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const flare = y < 0.45 ? 1.0 + (0.45 - y) * 0.65 : 1.0;
    const bend = Math.sin(y * 1.1) * 0.04;
    tPos.setXYZ(i, tPos.getX(i) * flare + bend, y, tPos.getZ(i) * flare);
  }
  trunk.computeVertexNormals();

  // 2. Sculpted scalloped drooping branch tiers merged into one BufferGeometry
  const tierGeoms = [];
  const startY = totalHeight * 0.22;
  const usableH = totalHeight - startY;

  for (let t = 0; t < tiers; t++) {
    const frac = t / Math.max(1, tiers - 1);
    const tierR = baseRadius * (1.0 - frac * 0.74) * (0.94 + rand() * 0.12);
    const tierH = (usableH / tiers) * (1.85 - frac * 0.35);
    const radialSegs = 12;
    const heightSegs = 3;

    const cone = new THREE.ConeGeometry(tierR, tierH, radialSegs, heightSegs, false);
    const pos = cone.attributes.position;
    const phase = rand() * Math.PI * 2;
    const lobes = 5 + (t % 3);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      const normY = (vy + tierH * 0.5) / tierH; // 0 at bottom skirt, 1 at tip

      if (r > 0.01) {
        const ang = Math.atan2(vz, vx);
        // Scalloped bough clusters protruding outward and drooping gracefully at tips
        const boughWave = Math.sin(ang * lobes + phase) * 0.22 + Math.cos(ang * (lobes + 2) - phase) * 0.10;
        const skirtWeight = 1.0 - normY;
        const rScale = 1.0 + boughWave * skirtWeight;
        const droop = -Math.max(0, boughWave) * 0.34 * skirtWeight;
        pos.setXYZ(i, vx * rScale, vy + droop, vz * rScale);
      }
    }

    const tierY = startY + frac * (usableH * 0.84) + tierH * 0.28;
    cone.rotateY(rand() * Math.PI * 2);
    cone.translate(0, tierY, 0);
    cone.computeVertexNormals();
    tierGeoms.push(cone.toNonIndexed());
    cone.dispose();
  }

  const mergedCanopy = mergeGeometries(tierGeoms, false);
  tierGeoms.forEach((g) => g.dispose());
  mergedCanopy.computeVertexNormals();

  return {
    trunkGeom: trunk,
    canopyGeom: mergedCanopy,
  };
}

/**
 * Builds an organic craggy granite boulder geometry with multi-frequency vertex displacement.
 */
export function buildCraggyBoulderGeometry(radius = 1.0, seed = 314) {
  const rand = seededRand(seed);
  const geom = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geom.attributes.position;
  const p1 = rand() * 10;
  const p2 = rand() * 10;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 2.1 + p1) * Math.cos(z * 2.3 - p2) * Math.sin(y * 2.5 + p1);
    const n2 = Math.sin(x * 4.7 - z * 3.9 + p2) * 0.5;
    const disp = 1.0 + n1 * 0.24 + n2 * 0.11;
    // Slightly flatten bottom so boulders nest naturally into terrain
    const flatY = y < 0 ? y * 0.62 : y * 0.88;
    pos.setXYZ(i, x * disp, flatY * disp, z * disp);
  }

  const creased = toCreasedNormals(geom, 0.55);
  geom.dispose();
  return creased;
}

/**
 * Builds a seamless 360° distant alpine/woodland mountain skyline ring.
 * Follows the vehicle smoothly beyond the fog horizon so the world feels vast & grounded.
 */
export function buildMountainRangeRingGeometry({
  radius = 148,
  baseY = -2,
  maxPeakHeight = 38,
  radialSegments = 128,
  seed = 909,
} = {}) {
  const rand = seededRand(seed);
  const geom = new THREE.CylinderGeometry(radius, radius + 16, 1, radialSegments, 4, true);
  const pos = geom.attributes.position;

  const freqA = 4 + Math.floor(rand() * 3);
  const freqB = 9 + Math.floor(rand() * 4);
  const freqC = 17 + Math.floor(rand() * 6);
  const pA = rand() * Math.PI * 2;
  const pB = rand() * Math.PI * 2;
  const pC = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i); // [-0.5, +0.5]
    const vz = pos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const t = vy + 0.5; // 0 at base, 1 at summit ridge

    // Ridged multi-octave mountain silhouette
    const r1 = 1.0 - Math.abs(Math.sin(angle * freqA + pA));
    const r2 = 1.0 - Math.abs(Math.sin(angle * freqB + pB));
    const r3 = 1.0 - Math.abs(Math.sin(angle * freqC + pC));
    const ridgeH = maxPeakHeight * (0.24 + 0.44 * r1 * r1 + 0.22 * r2 + 0.10 * r3);

    pos.setY(i, baseY + t * ridgeH);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a soft low-lying forest bush / fern cluster geometry (merged irregular clusters).
 */
export function buildUndergrowthGeometry(seed = 808) {
  const rand = seededRand(seed);
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const r = 0.42 + rand() * 0.34;
    const g = new THREE.DodecahedronGeometry(r, 1);
    g.scale(1.2, 0.72, 1.15);
    g.translate((rand() - 0.5) * 0.55, r * 0.42, (rand() - 0.5) * 0.55);
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  merged.computeVertexNormals();
  return merged;
}
