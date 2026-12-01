import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import {
  createCsmBodyPaintMaterial,
  createCsmTitaniumNozzleMaterial,
  createCsmCanopyGlassMaterial,
  createCsmMatteCompositeMaterial,
} from './materials/carShaders.js';
import { buildInternalAssemblies } from './buildInternals.js';

export const SPEC = {
  length: 4.57,
  width: 2.04,
  height: 1.22,
  wheelbase: 2.72,
  frontAxleZ: 1.35,
  rearAxleZ: -1.37,
  frontWheelR: 0.355,
  rearWheelR: 0.368,
  frontTireW: 0.30,
  rearTireW: 0.39,
  frontTrackX: 0.84,
  rearTrackX: 0.82,
  frontArchR: 0.382,
  rearArchR: 0.396,
  colors: {
    bodySilver: 0xc8ccd0,
    bodyHighlight: 0xe6e9ec,
    matteTrim: 0x14161a,
    obsidianGlass: 0x050608,
    titaniumBronze: 0x8f7b62,
    coolWhiteLed: 0xf4f7ff,
    laserRedLed: 0xff1e16,
    signalAmberLed: 0xe87a1e,
  },
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// ============================================================================
// FRITSCH-CARLSON MONOTONE CUBIC SPLINE (Class-A smooth, ZERO waves/overshoot!)
// ============================================================================
function createMonotoneSpline(ptsDesc) {
  // Input ptsDesc sorted descending by z; reverse to ascending for spline math
  const pts = [...ptsDesc].reverse();
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);

  const dxs = [];
  const dys = [];
  const ms = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    const dy = ys[i + 1] - ys[i];
    dxs.push(dx);
    dys.push(dy);
    ms.push(dy / dx);
  }

  // Tangents c1s
  const c1s = [ms[0]];
  for (let i = 0; i < dxs.length - 1; i++) {
    const m = ms[i];
    const mNext = ms[i + 1];
    if (m * mNext <= 0) {
      c1s.push(0);
    } else {
      const dx = dxs[i];
      const dxNext = dxs[i + 1];
      const common = dx + dxNext;
      c1s.push((3 * common) / ((common + dxNext) / m + (common + dx) / mNext));
    }
  }
  c1s.push(ms[ms.length - 1]);

  const c2s = [];
  const c3s = [];
  for (let i = 0; i < c1s.length - 1; i++) {
    const c1 = c1s[i];
    const m = ms[i];
    const invDx = 1 / dxs[i];
    const common = c1 + c1s[i + 1] - m - m;
    c2s.push((m - c1 - common) * invDx);
    c3s.push(common * invDx * invDx);
  }

  return function evalSpline(x) {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0;
    let hi = n - 2;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (x < xs[mid]) hi = mid - 1;
      else if (x > xs[mid + 1]) lo = mid + 1;
      else {
        const diff = x - xs[mid];
        return ys[mid] + diff * (c1s[mid] + diff * (c2s[mid] + diff * c3s[mid]));
      }
    }
    return ys[0];
  };
}

// ============================================================================
// CLASS-A REFERENCE SILHOUETTE SPLINES (+Z = Front, -Z = Rear)
// ============================================================================
const getShoulderY = createMonotoneSpline([
  [2.16, 0.435],
  [1.88, 0.595],
  [1.56, 0.745],
  [1.35, 0.790],
  [0.92, 0.752],
  [0.25, 0.772],
  [-0.55, 0.822],
  [-1.25, 0.865],
  [-1.68, 0.858],
  [-2.13, 0.825],
]);

const getShoulderX = createMonotoneSpline([
  [2.16, 0.855],
  [1.90, 0.942],
  [1.55, 0.992],
  [1.35, 0.998],
  [0.85, 0.976],
  [0.05, 0.970],
  [-0.75, 0.998],
  [-1.37, 1.022],
  [-1.82, 0.996],
  [-2.13, 0.950],
]);

const getCrownY = createMonotoneSpline([
  [2.16, 0.438],
  [1.82, 0.635],
  [1.48, 0.795],
  [1.26, 0.822],
  [0.90, 0.768],
  [0.20, 0.788],
  [-0.55, 0.848],
  [-1.28, 0.902],
  [-1.72, 0.888],
  [-2.13, 0.835],
]);

const getCenterTopY = createMonotoneSpline([
  [2.16, 0.438],
  [1.76, 0.550],
  [1.36, 0.642],
  [1.06, 0.692],
  [0.40, 0.695],
  [-0.60, 0.745],
  [-1.60, 0.825],
  [-2.13, 0.835],
]);

const getInnerEdgeX = createMonotoneSpline([
  [2.16, 0.675],
  [1.76, 0.665],
  [1.35, 0.658],
  [1.06, 0.652],
  [0.25, 0.750],
  [-0.45, 0.730],
  [-1.15, 0.620],
  [-1.78, 0.490],
  [-2.13, 0.520],
]);

const getLowerBodyY = createMonotoneSpline([
  [2.16, 0.135],
  [1.75, 0.125],
  [1.35, 0.120],
  [0.00, 0.118],
  [-1.37, 0.122],
  [-1.85, 0.155],
  [-2.13, 0.195],
]);

const getRockerTopY = createMonotoneSpline([
  [2.16, 0.195],
  [1.80, 0.198],
  [0.90, 0.212],
  [0.25, 0.235],
  [-0.45, 0.285],
  [-0.95, 0.352],
  [-1.76, 0.475],
  [-2.13, 0.545],
]);

const getCanopyBaseX = createMonotoneSpline([
  [1.10, 0.645],
  [0.72, 0.752],
  [0.20, 0.782],
  [-0.40, 0.750],
  [-1.02, 0.652],
  [-1.52, 0.540],
  [-1.92, 0.455],
]);

const getCanopyBaseY = createMonotoneSpline([
  [1.10, 0.682],
  [0.72, 0.738],
  [0.10, 0.768],
  [-0.55, 0.818],
  [-1.25, 0.858],
  [-1.92, 0.832],
]);

const getCanopyRoofY = createMonotoneSpline([
  [1.10, 0.686],
  [0.76, 0.878],
  [0.34, 1.078],
  [-0.08, 1.196],
  [-0.28, 1.212],
  [-0.70, 1.168],
  [-1.20, 1.045],
  [-1.62, 0.915],
  [-1.92, 0.838],
]);

function getSideX(z, y) {
  const sy = getShoulderY(z);
  const sx = getShoulderX(z);
  const by = getLowerBodyY(z);
  const t = clamp((y - by) / Math.max(0.05, sy - by), 0, 1);
  const tuck = (1 - Math.pow(t, 0.84)) * 0.092;
  const bulge = Math.sin(t * Math.PI) * 0.016;
  const waist = Math.exp(-Math.pow((z - 0.12) / 0.78, 2)) * (1 - t) * 0.024;
  return sx - tuck + bulge - waist;
}

function evalCanopyPoint(z, theta) {
  const baseW = getCanopyBaseX(z);
  const baseY = getCanopyBaseY(z);
  const roofY = getCanopyRoofY(z);
  const h = Math.max(0.004, roofY - baseY);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const x = -Math.sign(c) * Math.pow(Math.abs(c), 0.78) * baseW;
  const y = baseY + Math.pow(s, 0.70) * h;
  return [x, y, z];
}

// ============================================================================
// WATERTIGHT CLOSED SOLID LOFT BUILDER (Ideal for three-bvh-csg)
// ============================================================================
function buildClosedLoftGeometry(zList, getLoopPoints) {
  const numSlices = zList.length;
  const ringLen = getLoopPoints(zList[0]).length;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < numSlices; r++) {
    const z = zList[r];
    const loop = getLoopPoints(z);
    const vCoord = r / (numSlices - 1);
    for (let c = 0; c < ringLen; c++) {
      const [x, y] = loop[c];
      positions.push(x, y, z);
      uvs.push(c / ringLen, vCoord);
    }
  }

  for (let r = 0; r < numSlices - 1; r++) {
    for (let c = 0; c < ringLen; c++) {
      const cNext = (c + 1) % ringLen;
      const a = r * ringLen + c;
      const b = r * ringLen + cNext;
      const d = (r + 1) * ringLen + c;
      const e = (r + 1) * ringLen + cNext;
      indices.push(a, d, b, b, d, e);
    }
  }

  // Front cap (+Z)
  const frontLoop = getLoopPoints(zList[0]);
  let fcx = 0, fcy = 0;
  for (const [x, y] of frontLoop) { fcx += x; fcy += y; }
  fcx /= ringLen; fcy /= ringLen;
  const frontCenterIdx = positions.length / 3;
  positions.push(fcx, fcy, zList[0]);
  uvs.push(0.5, 0);
  for (let c = 0; c < ringLen; c++) {
    const cNext = (c + 1) % ringLen;
    indices.push(frontCenterIdx, c, cNext);
  }

  // Rear cap (-Z)
  const rearLoop = getLoopPoints(zList[numSlices - 1]);
  let rcx = 0, rcy = 0;
  for (const [x, y] of rearLoop) { rcx += x; rcy += y; }
  rcx /= ringLen; rcy /= ringLen;
  const rearCenterIdx = positions.length / 3;
  const rearOffset = (numSlices - 1) * ringLen;
  positions.push(rcx, rcy, zList[numSlices - 1]);
  uvs.push(0.5, 1);
  for (let c = 0; c < ringLen; c++) {
    const cNext = (c + 1) % ringLen;
    indices.push(rearCenterIdx, rearOffset + cNext, rearOffset + c);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function buildGridMesh(grid, material, flipWinding = false) {
  const rows = grid.length;
  const cols = grid[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      positions.push(p[0], p[1], p[2]);
      uvs.push(c / Math.max(1, cols - 1), r / Math.max(1, rows - 1));
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      if (!flipWinding) {
        indices.push(a, d, b, b, d, e);
      } else {
        indices.push(a, b, d, b, e, d);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createRadialGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 180, 120, 0.85)');
  grad.addColorStop(0.62, 'rgba(255, 65, 25, 0.25)');
  grad.addColorStop(1.0, 'rgba(255, 20, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// MAIN CINEMATIC HYPERCAR BUILDER (CSG + CSM + PHOTO-MATCHED DETAILS)
// ============================================================================
export function buildHypercar() {
  const matBodySilver = createCsmBodyPaintMaterial(SPEC.colors.bodySilver);
  const matTitaniumBronze = createCsmTitaniumNozzleMaterial();
  const matGlassCanopy = createCsmCanopyGlassMaterial();
  const matMatteTrim = createCsmMatteCompositeMaterial();

  const matDarkInner = new THREE.MeshStandardMaterial({
    color: 0x07080a,
    metalness: 0.12,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  const matStealthFan = new THREE.MeshStandardMaterial({
    color: 0x101216,
    metalness: 0.28,
    roughness: 0.62,
  });

  const matTireRubber = new THREE.MeshStandardMaterial({
    color: 0x111215,
    metalness: 0.04,
    roughness: 0.84,
  });

  const matWheelSpoke = new THREE.MeshPhysicalMaterial({
    color: 0x0f1115,
    metalness: 0.58,
    roughness: 0.18,
    clearcoat: 0.7,
  });

  const matWheelAeroSilver = new THREE.MeshPhysicalMaterial({
    color: 0xd4d9df,
    metalness: 0.88,
    roughness: 0.20,
    clearcoat: 0.45,
  });

  const matBrakeDisc = new THREE.MeshStandardMaterial({
    color: 0x5c6068,
    metalness: 0.9,
    roughness: 0.34,
  });

  const matLedWhite = new THREE.MeshStandardMaterial({
    color: SPEC.colors.coolWhiteLed,
    emissive: SPEC.colors.coolWhiteLed,
    emissiveIntensity: 3.4,
    roughness: 0.12,
    toneMapped: false,
  });

  const matLedWhiteSoft = new THREE.MeshStandardMaterial({
    color: 0xeaf0ff,
    emissive: 0xdde7ff,
    emissiveIntensity: 2.1,
    roughness: 0.2,
    toneMapped: false,
  });

  const matLedRed = new THREE.MeshStandardMaterial({
    color: SPEC.colors.laserRedLed,
    emissive: SPEC.colors.laserRedLed,
    emissiveIntensity: 4.8,
    roughness: 0.1,
    toneMapped: false,
  });

  const matWingRedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x6b0b08,
    emissive: 0xff1e16,
    emissiveIntensity: 1.5,
    roughness: 0.12,
    transparent: true,
    opacity: 0.65,
    toneMapped: false,
  });

  const matLedAmber = new THREE.MeshStandardMaterial({
    color: SPEC.colors.signalAmberLed,
    emissive: SPEC.colors.signalAmberLed,
    emissiveIntensity: 3.4,
    roughness: 0.15,
    toneMapped: false,
  });

  const car = new THREE.Group();
  const chassisGroup = new THREE.Group();
  car.add(chassisGroup);

  // Logical sub-assemblies for Exploded View
  const bodyGroup = new THREE.Group();
  const cabGroup = new THREE.Group();
  const engineGroup = new THREE.Group();
  chassisGroup.add(bodyGroup, cabGroup, engineGroup);

  const fanRotors = [];
  const wheels = [];

  // --------------------------------------------------------------------------
  // 1. WATERTIGHT SOLID BODY HULL + PRECISION THREE-BVH-CSG CARVING
  // --------------------------------------------------------------------------
  const zHullSlices = [];
  const totalSlices = 54;
  for (let i = 0; i <= totalSlices; i++) {
    zHullSlices.push(lerp(2.16, -2.13, i / totalSlices));
  }

  const hullBaseGeom = buildClosedLoftGeometry(zHullSlices, (z) => {
    const yBot = getLowerBodyY(z);
    const ySh = getShoulderY(z);
    const yCr = getCrownY(z);
    const yIn = getCenterTopY(z);
    const xSh = getShoulderX(z);
    const xIn = getInnerEdgeX(z);
    const xSill = getSideX(z, yBot);
    const yMid = lerp(yBot, ySh, 0.52);
    const xMid = getSideX(z, yMid);
    // Steep crisp inner fender wall over front wheel so solid fender completely arches over front tire
    const frontFactor = clamp((z - 0.85) / 0.55, 0, 1);
    const xCrown = lerp(xIn, xSh, lerp(0.62, 0.28, frontFactor));
    const xBotIn = xSill * 0.72;

    return [
      [0, yBot],
      [xBotIn, yBot],
      [xSill, yBot + 0.015],
      [xMid, yMid],
      [xSh, ySh],
      [xCrown, yCr],
      [xIn, yIn + 0.004],
      [0, yIn + 0.009],
      [-xIn, yIn + 0.004],
      [-xCrown, yCr],
      [-xSh, ySh],
      [-xMid, yMid],
      [-xSill, yBot + 0.015],
      [-xBotIn, yBot],
    ];
  });

  const evaluator = new Evaluator();
  evaluator.useGroups = true;

  let bodyBrush = new Brush(hullBaseGeom, matBodySilver);
  bodyBrush.updateMatrixWorld();

  const subtractCutter = (geom, mat, pos, rot = [0, 0, 0]) => {
    geom.clearGroups();
    const cutter = new Brush(geom, mat);
    cutter.position.set(...pos);
    cutter.rotation.set(...rot);
    cutter.updateMatrixWorld();
    bodyBrush = evaluator.evaluate(bodyBrush, cutter, SUBTRACTION);
  };

  // CSG Cut 1: 4 Precision Circular Wheel-Arch Wells (tight depth, zero fender breakthrough!)
  const frontWellGeom = new THREE.CylinderGeometry(SPEC.frontArchR, SPEC.frontArchR, 0.31, 40);
  frontWellGeom.rotateZ(Math.PI / 2);
  subtractCutter(frontWellGeom, matDarkInner, [0.885, SPEC.frontWheelR, SPEC.frontAxleZ]);
  subtractCutter(frontWellGeom, matDarkInner, [-0.885, SPEC.frontWheelR, SPEC.frontAxleZ]);

  const rearWellGeom = new THREE.CylinderGeometry(SPEC.rearArchR, SPEC.rearArchR, 0.43, 40);
  rearWellGeom.rotateZ(Math.PI / 2);
  subtractCutter(rearWellGeom, matDarkInner, [0.845, SPEC.rearWheelR, SPEC.rearAxleZ]);
  subtractCutter(rearWellGeom, matDarkInner, [-0.845, SPEC.rearWheelR, SPEC.rearAxleZ]);

  // CSG Cut 2: Trapezoidal Front Lower Air-Dam Intake Mouth (angled silver cheeks!)
  const mouthShape = new THREE.Shape();
  mouthShape.moveTo(-0.78, 0.08);
  mouthShape.lineTo(0.78, 0.08);
  mouthShape.lineTo(0.67, 0.405);
  mouthShape.lineTo(-0.67, 0.405);
  mouthShape.closePath();
  const mouthGeom = new THREE.ExtrudeGeometry(mouthShape, { depth: 0.38, bevelEnabled: false });
  subtractCutter(mouthGeom, matMatteTrim, [0, 0, 1.90]);

  // CSG Cut 3: Recessed Triangular Wedge Headlight Pockets right along upper-front fender bevel
  for (const side of [-1, 1]) {
    const hlCutGeom = new THREE.BoxGeometry(0.145, 0.085, 0.38);
    subtractCutter(
      hlCutGeom,
      matDarkInner,
      [side * 0.775, 0.545, 1.965],
      [0.46, side * -0.17, side * 0.14]
    );
  }

  // CSG Cut 4: Full-Width Recessed Rear Taillight Slot
  const tailSlotGeom = new THREE.BoxGeometry(1.88, 0.085, 0.22);
  subtractCutter(tailSlotGeom, matDarkInner, [0, 0.755, -2.07]);

  // CSG Cut 5: Deep Rear Propulsion & Diffuser Bay (exposes 4 nozzles & 4 fans)
  const rearBayShape = new THREE.Shape();
  rearBayShape.moveTo(-0.68, 0.04);
  rearBayShape.lineTo(0.68, 0.04);
  rearBayShape.lineTo(0.66, 0.515);
  rearBayShape.lineTo(-0.66, 0.515);
  rearBayShape.closePath();
  const rearBayGeom = new THREE.ExtrudeGeometry(rearBayShape, { depth: 0.48, bevelEnabled: false });
  subtractCutter(rearBayGeom, matMatteTrim, [0, 0, -2.28]);

  // CSG Cut 6: Rear Corner Lower Tire-Exposure Cutouts (exposes wide rear tires + vertical nozzles like Image 2 & 4!)
  const rearTireCutGeom = new THREE.BoxGeometry(0.46, 0.44, 0.68);
  subtractCutter(rearTireCutGeom, matDarkInner, [0.89, 0.22, -1.94]);
  subtractCutter(rearTireCutGeom, matDarkInner, [-0.89, 0.22, -1.94]);

  // CSG Cut 7: Subtle Rear License Plate Recess
  const plateCutGeom = new THREE.BoxGeometry(0.34, 0.125, 0.06);
  subtractCutter(plateCutGeom, matBodySilver, [0, 0.625, -2.13]);

  // CSG Cut 8: Front Fender Side-Vent Slots (for flush amber LED side markers)
  const sideVentCutGeom = new THREE.BoxGeometry(0.11, 0.036, 0.28);
  subtractCutter(sideVentCutGeom, matDarkInner, [0.96, 0.578, 0.80], [-0.08, 0, 0]);
  subtractCutter(sideVentCutGeom, matDarkInner, [-0.96, 0.578, 0.80], [-0.08, 0, 0]);

  const finalHullGeom = toCreasedNormals(bodyBrush.geometry, Math.PI * 0.20);
  const hullMesh = new THREE.Mesh(finalHullGeom, bodyBrush.material);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  bodyGroup.add(hullMesh);

  // --------------------------------------------------------------------------
  // 2. SWEEPING MATTE-BLACK LOWER ROCKER SKIRT & REAR BUMPER FLARE (CSG-CLIPPED)
  // --------------------------------------------------------------------------
  // Recessed 12 mm inward from front/rear caps (+2.16 / -2.13) to eliminate coplanar Z-fighting!
  const zSkirtSlices = [];
  for (let i = 0; i <= 48; i++) {
    zSkirtSlices.push(lerp(2.148, -2.116, i / 48));
  }

  const skirtBaseGeom = buildClosedLoftGeometry(zSkirtSlices, (z) => {
    const yBot = getLowerBodyY(z) - 0.004;
    const yTop = Math.min(getRockerTopY(z), 0.500);
    const xBot = getSideX(z, yBot) + 0.006;
    const xTop = getSideX(z, yTop) + 0.006;
    const xIn = xBot - 0.12;
    return [
      [0, yBot],
      [xIn, yBot],
      [xBot, yBot + 0.008],
      [xTop, yTop],
      [xTop - 0.11, yTop],
      [0, yBot + 0.035],
      [-(xTop - 0.11), yTop],
      [-xTop, yTop],
      [-xBot, yBot + 0.008],
      [-xIn, yBot],
    ];
  });

  let skirtBrush = new Brush(skirtBaseGeom, matMatteTrim);
  skirtBrush.updateMatrixWorld();

  const cutSkirt = (geom, pos) => {
    geom.clearGroups();
    const c = new Brush(geom, matDarkInner);
    c.position.set(...pos);
    c.updateMatrixWorld();
    skirtBrush = evaluator.evaluate(skirtBrush, c, SUBTRACTION);
  };
  cutSkirt(frontWellGeom, [0.885, SPEC.frontWheelR, SPEC.frontAxleZ]);
  cutSkirt(frontWellGeom, [-0.885, SPEC.frontWheelR, SPEC.frontAxleZ]);
  cutSkirt(rearWellGeom, [0.845, SPEC.rearWheelR, SPEC.rearAxleZ]);
  cutSkirt(rearWellGeom, [-0.845, SPEC.rearWheelR, SPEC.rearAxleZ]);
  cutSkirt(mouthGeom, [0, 0, 1.90]);
  cutSkirt(rearBayGeom, [0, 0, -2.28]);
  cutSkirt(rearTireCutGeom, [0.89, 0.22, -1.94]);
  cutSkirt(rearTireCutGeom, [-0.89, 0.22, -1.94]);

  const finalSkirtGeom = toCreasedNormals(skirtBrush.geometry, Math.PI * 0.24);
  const skirtMesh = new THREE.Mesh(finalSkirtGeom, matMatteTrim);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  bodyGroup.add(skirtMesh);

  // --------------------------------------------------------------------------
  // 3. CLASS-A SMOOTH TEARDROP PIANO-BLACK GLASS CANOPY + FLUSH ROOF ARCH TRIM
  // --------------------------------------------------------------------------
  const canopyGrid = [];
  for (let i = 0; i <= 42; i++) {
    const z = lerp(1.10, -1.92, i / 42);
    const row = [];
    for (let j = 0; j <= 28; j++) {
      const theta = (j / 28) * Math.PI;
      row.push(evalCanopyPoint(z, theta));
    }
    canopyGrid.push(row);
  }
  const canopyMesh = buildGridMesh(canopyGrid, matGlassCanopy, true);
  cabGroup.add(canopyMesh);

  // Seamless satin-silver arched side-window surround tucking cleanly into A-pillar & rear haunch
  for (const side of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const z = lerp(0.92, -1.22, u);
      const arch = Math.pow(Math.sin(u * Math.PI), 0.65);
      const localTheta = lerp(0.05, 0.80, arch);
      const theta = side < 0 ? localTheta : Math.PI - localTheta;
      const [px, py, pz] = evalCanopyPoint(z, theta);
      railPts.push(new THREE.Vector3(px * 1.003, py + 0.002, pz));
    }
    const railMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 40, 0.011, 8, false),
      matBodySilver
    );
    cabGroup.add(railMesh);

    const divPts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const z = lerp(0.56, 0.24, t);
      const theta = side < 0 ? lerp(0.06, 0.72, t) : Math.PI - lerp(0.06, 0.72, t);
      const [px, py, pz] = evalCanopyPoint(z, theta);
      divPts.push(new THREE.Vector3(px * 1.002, py + 0.001, pz));
    }
    cabGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(divPts), 12, 0.006, 6, false),
      matDarkInner
    ));
  }

  // --------------------------------------------------------------------------
  // 4. SLEEK FRONT SPLITTER, FULL-WIDTH WHITE DRL & RECESSED TRIANGULAR HEADLIGHTS
  // --------------------------------------------------------------------------
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-0.88, 1.94);
  splitterShape.lineTo(-0.85, 2.165);
  splitterShape.lineTo(-0.68, 2.205);
  splitterShape.lineTo(0.68, 2.205);
  splitterShape.lineTo(0.85, 2.165);
  splitterShape.lineTo(0.88, 1.94);
  splitterShape.closePath();

  const splitterGeom = new THREE.ExtrudeGeometry(splitterShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  splitterGeom.rotateX(Math.PI / 2);
  const splitter = new THREE.Mesh(splitterGeom, matMatteTrim);
  splitter.position.y = 0.122;
  splitter.castShadow = true;
  splitter.receiveShadow = true;
  bodyGroup.add(splitter);

  const mouthBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.020, 0.05), matMatteTrim);
  mouthBar.position.set(0, 0.235, 2.12);
  bodyGroup.add(mouthBar);

  const drlBar = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.71, 0.435, 2.158),
      new THREE.Vector3(-0.36, 0.438, 2.166),
      new THREE.Vector3(0.00, 0.439, 2.169),
      new THREE.Vector3(0.36, 0.438, 2.166),
      new THREE.Vector3(0.71, 0.435, 2.158),
    ]), 32, 0.0068, 8, false),
    matLedWhite
  );
  bodyGroup.add(drlBar);

  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.772, 0.548, 1.970);
    hlGroup.rotation.set(0.46, side * -0.17, side * 0.14);

    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.012, 0.365), matDarkInner);
    backPlate.position.y = -0.028;
    hlGroup.add(backPlate);

    const upperCore = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.014, 0.14), matLedWhite);
    upperCore.position.set(0, -0.016, -0.095);
    hlGroup.add(upperCore);

    const lowerCore = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.14), matLedWhiteSoft);
    lowerCore.position.set(side * -0.015, -0.020, 0.045);
    hlGroup.add(lowerCore);

    for (let r = -2; r <= 2; r++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.018, 0.31), matDarkInner);
      fin.position.set(r * 0.024, -0.012, -0.015);
      hlGroup.add(fin);
    }

    bodyGroup.add(hlGroup);
  }

  // --------------------------------------------------------------------------
  // 5. REAR TAILLIGHT BAR, 4 TITANIUM NOZZLES, 4 STEALTH DUCTED FANS & 2 VERTICAL NOZZLES
  // --------------------------------------------------------------------------
  const tailLedMain = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.020, 0.024), matLedRed);
  tailLedMain.position.set(0, 0.760, -2.132);
  bodyGroup.add(tailLedMain);

  const tailLedSub = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.006, 0.018), matLedRed);
  tailLedSub.position.set(0, 0.735, -2.124);
  bodyGroup.add(tailLedSub);

  // Rear diffuser propulsion cage, 4 nozzles, 4 ducted fans & 2 vertical nozzles belong to engineGroup
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.032, 0.14), matMatteTrim);
  frameTop.position.set(0, 0.518, -2.06);
  const frameMid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.026, 0.14), matMatteTrim);
  frameMid.position.set(0, 0.392, -2.055);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.034, 0.20), matMatteTrim);
  frameBot.position.set(0, 0.115, -2.02);
  engineGroup.add(frameTop, frameMid, frameBot);

  for (const sx of [-0.63, 0.63]) {
    const vPillar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.41, 0.15), matMatteTrim);
    vPillar.position.set(sx, 0.315, -2.05);
    engineGroup.add(vPillar);
  }
  for (const fx of [-0.305, 0, 0.305]) {
    const divFin = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.26, 0.12), matMatteTrim);
    divFin.position.set(fx, 0.252, -2.055);
    engineGroup.add(divFin);
  }

  const nozzleGeom = new THREE.LatheGeometry([
    new THREE.Vector2(0.052, 0.00),
    new THREE.Vector2(0.060, 0.045),
    new THREE.Vector2(0.053, 0.112),
    new THREE.Vector2(0.044, 0.118),
    new THREE.Vector2(0.036, 0.015),
  ], 32);
  nozzleGeom.rotateX(-Math.PI / 2);

  for (const nx of [-0.395, -0.132, 0.132, 0.395]) {
    const noz = new THREE.Mesh(nozzleGeom, matTitaniumBronze);
    noz.position.set(nx, 0.456, -1.995);
    noz.castShadow = true;
    engineGroup.add(noz);

    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.030, 0.09, 20), matDarkInner);
    throat.rotation.x = Math.PI / 2;
    throat.position.set(nx, 0.456, -2.03);
    engineGroup.add(throat);
  }

  const matShroud = matStealthFan.clone();
  matShroud.side = THREE.DoubleSide;
  for (const fx of [-0.455, -0.152, 0.152, 0.455]) {
    const fanUnit = new THREE.Group();
    fanUnit.position.set(fx, 0.258, -2.025);

    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.112, 0.14, 28, 1, true), matShroud);
    shroud.rotation.x = Math.PI / 2;
    fanUnit.add(shroud);

    const rotor = new THREE.Group();
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.105, 20), matStealthFan);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.025;
    rotor.add(spinner);

    for (let b = 0; b < 10; b++) {
      const bp = new THREE.Group();
      bp.rotation.z = (b / 10) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.086, 0.008), matStealthFan);
      blade.position.y = 0.068;
      blade.rotation.y = 0.58;
      bp.add(blade);
      rotor.add(bp);
    }
    fanUnit.add(rotor);
    fanRotors.push(rotor);
    engineGroup.add(fanUnit);
  }

  const vNozGeom = new THREE.LatheGeometry([
    new THREE.Vector2(0.032, 0.08),
    new THREE.Vector2(0.040, 0.00),
    new THREE.Vector2(0.050, 0.00),
    new THREE.Vector2(0.042, 0.025),
    new THREE.Vector2(0.034, 0.095),
    new THREE.Vector2(0.042, 0.145),
    new THREE.Vector2(0.030, 0.185),
  ], 28);
  for (const side of [-1, 1]) {
    const vNoz = new THREE.Mesh(vNozGeom, matTitaniumBronze);
    vNoz.position.set(side * 0.745, 0.145, -1.94);
    vNoz.castShadow = true;
    engineGroup.add(vNoz);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.030, 20), matMatteTrim);
    collar.position.set(side * 0.745, 0.295, -1.94);
    engineGroup.add(collar);
  }

  // --------------------------------------------------------------------------
  // 6. FULL-WIDTH SCULPTED ARCHED REAR WING + REFINED TRANSLUCENT RED ENDPLATE EDGE
  // --------------------------------------------------------------------------
  const wingGridTop = [];
  const wingGridBot = [];
  for (let i = 0; i <= 28; i++) {
    const u = lerp(-1, 1, i / 28);
    const x = u * 0.965;
    const archY = 0.965 - u * u * 0.042;
    const sweepZ = -Math.abs(u) * 0.042;
    const rowT = [];
    const rowB = [];
    for (let j = 0; j <= 10; j++) {
      const c = j / 10;
      const z = lerp(-1.94, -2.25, c) + sweepZ;
      const aoaY = c * 0.054;
      const thick = Math.sin(c * Math.PI) * 0.028;
      rowT.push([x, archY + aoaY + thick * 0.65, z]);
      rowB.push([x, archY + aoaY - thick * 0.35, z]);
    }
    wingGridTop.push(rowT);
    wingGridBot.push(rowB);
  }
  bodyGroup.add(buildGridMesh(wingGridTop, matBodySilver, false));
  const matWingUnder = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    metalness: 0.48,
    roughness: 0.42,
  });
  bodyGroup.add(buildGridMesh(wingGridBot, matWingUnder, true));

  const strutShape = new THREE.Shape();
  strutShape.moveTo(0.00, 0.00);
  strutShape.lineTo(0.16, 0.00);
  strutShape.lineTo(0.24, 0.16);
  strutShape.lineTo(0.16, 0.185);
  strutShape.lineTo(0.05, 0.15);
  strutShape.closePath();
  const strutGeom = new THREE.ExtrudeGeometry(strutShape, {
    depth: 0.026, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2,
  });
  strutGeom.translate(0, 0, -0.013);
  strutGeom.rotateY(Math.PI / 2);

  const epShape = new THREE.Shape();
  epShape.moveTo(0.00, 0.015);
  epShape.lineTo(0.27, -0.050);
  epShape.lineTo(0.34, 0.135);
  epShape.lineTo(0.05, 0.148);
  epShape.closePath();
  const epGeom = new THREE.ExtrudeGeometry(epShape, {
    depth: 0.018, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2,
  });
  epGeom.translate(0, 0, -0.009);
  epGeom.rotateY(Math.PI / 2);

  const redFinShape = new THREE.Shape();
  redFinShape.moveTo(0.265, -0.050);
  redFinShape.lineTo(0.375, 0.032);
  redFinShape.lineTo(0.335, 0.135);
  redFinShape.closePath();
  const redFinGeom = new THREE.ExtrudeGeometry(redFinShape, {
    depth: 0.009, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1,
  });
  redFinGeom.translate(0, 0, -0.0045);
  redFinGeom.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(strutGeom, matMatteTrim);
    strut.position.set(side * 0.45, 0.805, -1.91);
    strut.castShadow = true;
    bodyGroup.add(strut);

    const epGroup = new THREE.Group();
    epGroup.position.set(side * 0.97, 0.892, -1.95);
    epGroup.rotation.z = side * -0.14;
    const epMesh = new THREE.Mesh(epGeom, matBodySilver);
    epMesh.castShadow = true;
    epGroup.add(epMesh);

    const redFin = new THREE.Mesh(redFinGeom, matWingRedGlass);
    epGroup.add(redFin);

    const rimEdge = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.125, 0.009), matLedRed);
    rimEdge.position.set(0, 0.075, -0.358);
    rimEdge.rotation.x = 0.36;
    epGroup.add(rimEdge);

    bodyGroup.add(epGroup);
  }

  // --------------------------------------------------------------------------
  // 7. SIDE MARKER LIGHTS & COUPÉ DOOR SEAMS
  // --------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const amberLed = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.011, 0.14), matLedAmber);
    amberLed.position.set(side * (getSideX(0.76, 0.588) + 0.004), 0.588, 0.76);
    amberLed.rotation.x = -0.08;
    bodyGroup.add(amberLed);

    const rearRedMarker = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.013, 0.13), matLedRed);
    rearRedMarker.position.set(side * (getSideX(-1.85, 0.495) + 0.008), 0.495, -1.85);
    rearRedMarker.rotation.set(0.32, side * -0.09, 0);
    bodyGroup.add(rearRedMarker);

    const buildSeam = (zBot, zTop) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const z = lerp(zBot, zTop, t);
        const y = lerp(getRockerTopY(z), getShoulderY(z), t);
        pts.push(new THREE.Vector3(side * (getSideX(z, y) + 0.0028), y, z));
      }
      return new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.0024, 6, false),
        matDarkInner
      );
    };
    bodyGroup.add(buildSeam(0.74, 0.66));
    bodyGroup.add(buildSeam(-0.56, -0.78));
  }

  // --------------------------------------------------------------------------
  // 7b. INTERNAL MECHANICAL ASSEMBLIES (Frame, Battery, Engine Core, Axles, Suspension, Cockpit)
  // --------------------------------------------------------------------------
  const internals = buildInternalAssemblies(SPEC, {
    matMatteTrim,
    matTitaniumBronze,
    matDarkInner,
  });

  // Hidden when car is fully assembled so Studio/Drive exterior stays 100% pristine
  internals.frameGroup.visible = false;
  internals.batteryGroup.visible = false;
  internals.engineInternalGroup.visible = false;
  internals.frontAxleGroup.visible = false;
  internals.rearAxleGroup.visible = false;
  internals.cabInteriorGroup.visible = false;
  internals.suspensionGroups.forEach((s) => { s.group.visible = false; });

  chassisGroup.add(
    internals.frameGroup,
    internals.batteryGroup,
    internals.frontAxleGroup,
    internals.rearAxleGroup
  );
  internals.suspensionGroups.forEach((s) => chassisGroup.add(s.group));
  engineGroup.add(internals.engineInternalGroup);
  cabGroup.add(internals.cabInteriorGroup);

  // --------------------------------------------------------------------------
  // 8. TIGHT-FITMENT 5-SPOKE BI-TONE CONCAVE AERO WHEELS & BRAKES
  // --------------------------------------------------------------------------
  const matBarrel = matWheelSpoke.clone();
  matBarrel.side = THREE.DoubleSide;

  function buildWheel(outerR, tireW, isLeft) {
    const steerPivot = new THREE.Group();
    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const rimR = outerR * 0.775;
    const halfW = tireW * 0.5;
    const dir = isLeft ? -1 : 1;

    const tireGeom = new THREE.LatheGeometry([
      new THREE.Vector2(rimR - 0.006, -halfW * 0.90),
      new THREE.Vector2(outerR - 0.024, -halfW),
      new THREE.Vector2(outerR - 0.005, -halfW * 0.92),
      new THREE.Vector2(outerR, -halfW * 0.78),
      new THREE.Vector2(outerR, halfW * 0.78),
      new THREE.Vector2(outerR - 0.005, halfW * 0.92),
      new THREE.Vector2(outerR - 0.024, halfW),
      new THREE.Vector2(rimR - 0.006, halfW * 0.90),
      new THREE.Vector2(rimR - 0.015, halfW * 0.65),
      new THREE.Vector2(rimR - 0.015, -halfW * 0.65),
      new THREE.Vector2(rimR - 0.006, -halfW * 0.90),
    ], 48);
    tireGeom.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeom, matTireRubber);
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;
    spinGroup.add(tireMesh);

    for (const gx of [-halfW * 0.48, -halfW * 0.16, halfW * 0.16, halfW * 0.48]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.001, 0.0032, 6, 44), matDarkInner);
      groove.rotation.y = Math.PI / 2;
      groove.position.x = gx;
      spinGroup.add(groove);
    }

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR - 0.010, rimR - 0.010, tireW * 0.84, 36, 1, true),
      matBarrel
    );
    barrel.rotation.z = Math.PI / 2;
    spinGroup.add(barrel);

    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.005, 0.010, 10, 48), matWheelSpoke);
    lipRing.rotation.y = Math.PI / 2;
    lipRing.position.x = dir * (halfW * 0.87);
    spinGroup.add(lipRing);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.060, 0.056, 24), matWheelSpoke);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = dir * (halfW * 0.50);
    spinGroup.add(hub);

    const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.004, 8, 24), matWheelAeroSilver);
    hubRing.rotation.y = Math.PI / 2;
    hubRing.position.x = dir * (halfW * 0.63);
    spinGroup.add(hubRing);

    const spokeLen = rimR - 0.040;
    const aeroShape = new THREE.Shape();
    const rIn = 0.072;
    const rOut = rimR - 0.013;
    aeroShape.moveTo(Math.cos(0.15) * rIn, Math.sin(0.15) * rIn);
    aeroShape.lineTo(Math.cos(0.15) * rOut, Math.sin(0.15) * rOut);
    aeroShape.absarc(0, 0, rOut, 0.15, 0.86, false);
    aeroShape.lineTo(Math.cos(0.86) * (rIn + 0.060), Math.sin(0.86) * (rIn + 0.060));
    aeroShape.closePath();

    const aeroGeom = new THREE.ExtrudeGeometry(aeroShape, {
      depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1,
    });
    aeroGeom.translate(0, 0, -0.006);
    aeroGeom.rotateY(Math.PI / 2);

    for (let s = 0; s < 5; s++) {
      const sg = new THREE.Group();
      sg.rotation.x = (s / 5) * Math.PI * 2;

      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.026, spokeLen, 0.040), matWheelSpoke);
      spoke.position.set(dir * (halfW * 0.72), spokeLen * 0.5 + 0.030, 0);
      spoke.rotation.z = dir * -0.18;
      sg.add(spoke);

      const aero = new THREE.Mesh(aeroGeom, matWheelAeroSilver);
      aero.position.x = dir * (halfW * 0.62);
      sg.add(aero);

      spinGroup.add(sg);
    }

    const rotorR = rimR * 0.78;
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(rotorR, rotorR, 0.024, 32), matBrakeDisc);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = dir * (halfW * 0.18);
    spinGroup.add(rotor);

    // Non-rotating brake caliper stays fixed to the steering knuckle (steerPivot)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.148, 0.088), matMatteTrim);
    caliper.position.set(dir * (halfW * 0.23), 0.045, -rotorR * 0.76);
    caliper.rotation.x = 0.28;
    steerPivot.add(caliper);

    const calAccent = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.088, 0.018), matTitaniumBronze);
    calAccent.position.set(dir * (halfW * 0.34), 0.045, -rotorR * 0.76);
    calAccent.rotation.x = 0.28;
    steerPivot.add(calAccent);

    return { steerPivot, spinGroup };
  }

  for (const ws of [
    { id: 'FL', isFront: true,  isLeft: true,  x: -SPEC.frontTrackX, y: SPEC.frontWheelR, z: SPEC.frontAxleZ, r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'FR', isFront: true,  isLeft: false, x:  SPEC.frontTrackX, y: SPEC.frontWheelR, z: SPEC.frontAxleZ, r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'RL', isFront: false, isLeft: true,  x: -SPEC.rearTrackX,  y: SPEC.rearWheelR,  z: SPEC.rearAxleZ,  r: SPEC.rearWheelR,  w: SPEC.rearTireW },
    { id: 'RR', isFront: false, isLeft: false, x:  SPEC.rearTrackX,  y: SPEC.rearWheelR,  z: SPEC.rearAxleZ,  r: SPEC.rearWheelR,  w: SPEC.rearTireW },
  ]) {
    const { steerPivot, spinGroup } = buildWheel(ws.r, ws.w, ws.isLeft);
    steerPivot.position.set(ws.x, ws.y, ws.z);
    car.add(steerPivot);
    wheels.push({
      id: ws.id,
      isFront: ws.isFront,
      isLeft: ws.isLeft,
      baseX: ws.x,
      baseY: ws.y,
      baseZ: ws.z,
      radius: ws.r,
      width: ws.w,
      steerPivot,
      spinGroup,
    });
  }

  return {
    group: car,
    chassisGroup,
    parts: {
      bodyGroup,
      cabGroup,
      engineGroup,
      frameGroup: internals.frameGroup,
      batteryGroup: internals.batteryGroup,
      engineInternalGroup: internals.engineInternalGroup,
      frontAxleGroup: internals.frontAxleGroup,
      rearAxleGroup: internals.rearAxleGroup,
      suspensionGroups: internals.suspensionGroups,
      cabInteriorGroup: internals.cabInteriorGroup,
    },
    wheels,
    fanRotors,
    tailLedMat: matLedRed,
    matBodySilver,
    csgStats: {
      hullVertices: finalHullGeom.attributes.position.count,
      skirtVertices: finalSkirtGeom.attributes.position.count,
    },
  };
}
