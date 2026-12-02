import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/**
 * Deterministic PRNG so each floating island silhouette is consistent across renders.
 */
function createSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds a stylized floating island base geometry:
 * - Organic slightly undulating top plateau
 * - Faceted rocky / earthy / icy tapered underside like a floating diorama slab
 */
function buildFloatingIslandBaseGeometry({
  radiusX = 2.45,
  radiusZ = 1.95,
  topThickness = 0.24,
  bottomDepth = 0.88,
  radialSegs = 28,
  seed = 101,
  flatTop = false,
} = {}) {
  const rand = createSeededRand(seed);
  // 3 rings: top surface center -> outer top rim -> lower rim -> tapered bottom apex
  const topGeom = new THREE.CylinderGeometry(1, 0.94, topThickness, radialSegs, 1);
  const bottomGeom = new THREE.ConeGeometry(0.94, bottomDepth, radialSegs, 3);
  bottomGeom.rotateX(Math.PI);

  // Deform radial outline organically (shared angle perturbation so top & bottom rims match 1:1!)
  const angleJitter = [];
  for (let i = 0; i < radialSegs; i++) {
    const a = (i / radialSegs) * Math.PI * 2;
    const wave =
      1.0 +
      0.065 * Math.sin(a * 3.0 + seed) +
      0.045 * Math.cos(a * 5.0 - seed * 0.7) +
      (rand() - 0.5) * 0.04;
    angleJitter.push(wave);
  }

  const sampleJitter = (x, z) => {
    let a = Math.atan2(z, x);
    if (a < 0) a += Math.PI * 2;
    const idx = Math.round((a / (Math.PI * 2)) * radialSegs) % radialSegs;
    return angleJitter[idx];
  };

  // Shape top slab
  const tPos = topGeom.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const r = Math.hypot(x, z);
    const j = r > 0.05 ? sampleJitter(x, z) : 1.0;
    const nx = x * radiusX * j;
    const nz = z * radiusZ * j;
    const hill = flatTop ? 0 : (y > 0 ? Math.sin(nx * 1.1) * Math.cos(nz * 1.1) * 0.055 : 0);
    tPos.setXYZ(i, nx, y - topThickness * 0.5 + hill, nz);
  }
  topGeom.computeVertexNormals();

  // Shape tapered faceted rocky underside
  const bPos = bottomGeom.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const r = Math.hypot(x, z);
    const j = r > 0.05 ? sampleJitter(x, z) : 1.0;
    const depthNorm = Math.max(0, Math.min(1, (bottomDepth * 0.5 - y) / bottomDepth));
    const rockyBump = depthNorm > 0.12 && depthNorm < 0.92 ? 1.0 + (rand() - 0.5) * 0.16 : 1.0;
    const nx = x * radiusX * j * rockyBump;
    const nz = z * radiusZ * j * rockyBump;
    const ny = y - topThickness - bottomDepth * 0.5;
    bPos.setXYZ(i, nx, ny, nz);
  }
  const nonIndexedBottom = bottomGeom.toNonIndexed();
  bottomGeom.dispose();
  nonIndexedBottom.computeVertexNormals();

  return { topGeom, bottomGeom: nonIndexedBottom };
}

/**
 * Helper to create a clean miniature stylized pine / conifer tree group.
 */
function buildMiniPine(x, z, scale, foliageMat, trunkMat, snowMat = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.34, 6), trunkMat);
  trunk.position.y = 0.17;
  g.add(trunk);

  const tiers = [
    { y: 0.42, r: 0.34, h: 0.42 },
    { y: 0.68, r: 0.27, h: 0.38 },
    { y: 0.92, r: 0.19, h: 0.34 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), foliageMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    g.add(cone);

    if (snowMat) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.78, t.h * 0.46, 7), snowMat);
      cap.position.y = t.y + t.h * 0.28;
      g.add(cap);
    }
  }
  return g;
}

/**
 * 1. PROVING GROUND — Sleek dark studio asphalt floating platform with red-orange suspension bumps,
 *    metric grid lines, architectural glowing softbox arches & safety cones.
 */
function buildProvingGroundIsland() {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.45,
    radiusZ: 1.90,
    topThickness: 0.22,
    bottomDepth: 0.78,
    seed: 11,
    flatTop: true,
  });

  const matTop = new THREE.MeshStandardMaterial({ color: 0x1b212c, roughness: 0.52, metalness: 0.28 });
  const matUnder = new THREE.MeshStandardMaterial({
    color: 0x10141c,
    roughness: 0.68,
    metalness: 0.42,
    flatShading: true,
  });
  const matGlowRed = new THREE.MeshStandardMaterial({
    color: 0xff3828,
    emissive: 0xff3828,
    emissiveIntensity: 1.8,
    roughness: 0.25,
  });
  const matGlowOrange = new THREE.MeshStandardMaterial({
    color: 0xe87a1e,
    emissive: 0xe87a1e,
    emissiveIntensity: 1.1,
    roughness: 0.35,
  });
  const matSoftbox = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0xdbeafe,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const matArchMetal = new THREE.MeshStandardMaterial({ color: 0x2c3444, metalness: 0.75, roughness: 0.3 });
  const matGridLine = new THREE.MeshStandardMaterial({
    color: 0x526480,
    emissive: 0x3b4d68,
    emissiveIntensity: 0.45,
  });

  const topMesh = new THREE.Mesh(topGeom, matTop);
  topMesh.receiveShadow = true;
  root.add(topMesh);
  root.add(new THREE.Mesh(bottomGeom, matUnder));

  // Crisp studio grid lines across the dark asphalt pad
  for (const gx of [-1.2, -0.6, 0, 0.6, 1.2]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 2.7), matGridLine);
    line.position.set(gx, 0.008, 0);
    root.add(line);
  }
  for (const gz of [-0.9, -0.3, 0.3, 0.9]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.01, 0.02), matGridLine);
    line.position.set(0, 0.008, gz);
    root.add(line);
  }

  // Glowing perimeter studio accent ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.025, 8, 42), matGlowRed);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1.36, 1.05, 1);
  ring.position.y = -0.14;
  root.add(ring);

  // Two iconic architectural studio softbox arches spanning the test lane
  for (const ax of [-0.85, 0.85]) {
    const arch = new THREE.Group();
    arch.position.set(ax, 0, 0);
    for (const sz of [-0.82, 0.82]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.11), matArchMetal);
      col.position.set(0, 0.51, sz);
      arch.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.10, 1.78), matArchMetal);
    beam.position.set(0, 1.04, 0);
    arch.add(beam);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.54), matSoftbox);
    lightBar.position.set(0, 0.98, 0);
    arch.add(lightBar);
    root.add(arch);
  }

  // Orange speed bumps & staggered red suspension test humps
  for (const bx of [-0.35, 0.0, 0.35]) {
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.15, 10), matGlowOrange);
    bump.rotation.x = Math.PI / 2;
    bump.position.set(bx, 0.02, 0);
    root.add(bump);
  }
  for (const [hx, hz] of [[-1.35, -0.35], [-1.05, 0.35], [1.25, -0.32], [1.48, 0.28]]) {
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), matGlowRed);
    hump.scale.set(1.2, 0.42, 0.9);
    hump.position.set(hx, 0.01, hz);
    root.add(hump);
  }

  // Miniature orange safety cones
  const coneGeom = new THREE.ConeGeometry(0.075, 0.22, 8);
  for (const [cx, cz] of [[-1.55, 0.78], [-0.45, 0.92], [0.55, -0.92], [1.55, -0.76]]) {
    const cone = new THREE.Mesh(coneGeom, matGlowOrange);
    cone.position.set(cx, 0.11, cz);
    root.add(cone);
  }

  return root;
}

/**
 * 2. GP CIRCUIT STRAIGHT — Floodlit race track diorama with FIA red/white kerbs,
 *    overhead GP starting gantry with red start lights, stadium floodlights & grandstand.
 */
function buildCircuitStraightIsland() {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.55,
    radiusZ: 1.92,
    topThickness: 0.22,
    bottomDepth: 0.80,
    seed: 22,
    flatTop: true,
  });

  const matGrass = new THREE.MeshStandardMaterial({ color: 0x265c37, roughness: 0.85 });
  const matUnder = new THREE.MeshStandardMaterial({
    color: 0x2b313e,
    roughness: 0.78,
    flatShading: true,
  });
  const matTarmac = new THREE.MeshStandardMaterial({ color: 0x222731, roughness: 0.56, metalness: 0.15 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 });
  const matRed = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x8d99ae, metalness: 0.72, roughness: 0.3 });
  const matRedLight = new THREE.MeshStandardMaterial({
    color: 0xff2828,
    emissive: 0xff2222,
    emissiveIntensity: 2.8,
  });
  const matFloodLight = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x60a5fa,
    emissiveIntensity: 2.4,
  });
  const matStand = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.25 });
  const matRoofBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.3 });

  root.add(new THREE.Mesh(topGeom, matGrass));
  root.add(new THREE.Mesh(bottomGeom, matUnder));

  // Main straight GP tarmac strip across the island
  const road = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.04, 1.48), matTarmac);
  road.position.set(0, 0.015, 0.12);
  road.receiveShadow = true;
  root.add(road);

  // FIA alternating red & white rumble kerbs on both track edges
  const kerbGeom = new THREE.BoxGeometry(0.32, 0.045, 0.14);
  for (let i = 0; i < 12; i++) {
    const kx = -1.78 + i * 0.32;
    const matK = i % 2 === 0 ? matRed : matWhite;
    for (const kz of [-0.66, 0.90]) {
      const k = new THREE.Mesh(kerbGeom, matK);
      k.position.set(kx, 0.02, kz);
      root.add(k);
    }
  }

  // Center dashed white racing line & starting grid boxes
  for (let i = 0; i < 6; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.05), matWhite);
    dash.position.set(-1.55 + i * 0.62, 0.038, 0.12);
    root.add(dash);
  }
  const finishBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 1.42), matWhite);
  finishBar.position.set(0.35, 0.038, 0.12);
  root.add(finishBar);

  // Iconic overhead GP Starting Light Gantry
  const gantry = new THREE.Group();
  gantry.position.set(0.35, 0, 0.12);
  for (const gz of [-0.82, 0.82]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.11), matSteel);
    post.position.set(0, 0.54, gz);
    gantry.add(post);
  }
  const span = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 1.82), matStand);
  span.position.set(0, 1.06, 0);
  gantry.add(span);

  // 5 Glowing FIA Red Start Lights
  for (let i = 0; i < 5; i++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), matRedLight);
    lamp.position.set(0.11, 1.06, -0.42 + i * 0.21);
    gantry.add(lamp);
  }
  root.add(gantry);

  // Miniature Covered Grandstand behind the far kerb (-Z side)
  const standGroup = new THREE.Group();
  standGroup.position.set(-0.62, 0, -1.24);
  for (let tier = 0; tier < 3; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.24), matStand);
    step.position.set(0, 0.08 + tier * 0.13, -tier * 0.16);
    standGroup.add(step);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.06, 0.62), matRoofBlue);
  canopy.position.set(0, 0.78, -0.18);
  canopy.rotation.x = 0.16;
  standGroup.add(canopy);
  for (const sx of [-0.76, 0.76]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 8), matSteel);
    pillar.position.set(sx, 0.38, -0.36);
    standGroup.add(pillar);
  }
  root.add(standGroup);

  // 3 Stadium Floodlight Towers with glowing blue-white heads
  for (const [fx, fz, yaw] of [[-1.65, -0.95, 0.5], [1.55, -0.95, -0.5], [-0.95, 1.25, Math.PI]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 1.28, 8), matSteel);
    pole.position.set(fx, 0.64, fz);
    root.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.08), matFloodLight);
    head.position.set(fx, 1.28, fz);
    head.rotation.y = yaw;
    root.add(head);
  }

  return root;
}

/**
 * 3. ALPINE SNOW PARK — Arctic floating island with snowdrifts, glacial cyan ice pond,
 *    snow-capped pine trees, frosted craggy rocks & glowing aurora arc.
 */
function buildSnowTundraIsland() {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.48,
    radiusZ: 1.94,
    topThickness: 0.25,
    bottomDepth: 0.92,
    seed: 33,
    flatTop: false,
  });

  const matSnow = new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.62, metalness: 0.04 });
  const matIceUnder = new THREE.MeshStandardMaterial({
    color: 0x4b7ea8,
    roughness: 0.45,
    metalness: 0.18,
    flatShading: true,
  });
  const matGlacierPond = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.25,
  });
  const matPineDark = new THREE.MeshStandardMaterial({ color: 0x1e4d40, roughness: 0.78 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.9 });
  const matRock = new THREE.MeshStandardMaterial({ color: 0x7d8ea3, roughness: 0.72, flatShading: true });
  const matBeacon = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
  });

  root.add(new THREE.Mesh(topGeom, matSnow));
  root.add(new THREE.Mesh(bottomGeom, matIceUnder));

  // Translucent glossy glacial ice lake in center-right
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.04, 24), matGlacierPond);
  pond.scale.set(1.22, 1, 0.85);
  pond.position.set(0.32, 0.015, 0.22);
  root.add(pond);

  // Rolling sculpted snowdrift mounds
  for (const [mx, mz, sx, sy, sz] of [
    [-0.95, -0.55, 0.88, 0.34, 0.72],
    [1.15, -0.68, 0.78, 0.32, 0.64],
    [-1.15, 0.65, 0.68, 0.24, 0.54],
  ]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), matSnow);
    mound.scale.set(sx, sy, sz);
    mound.position.set(mx, -0.02, mz);
    root.add(mound);
  }

  // Jagged snow-capped alpine peaks / boulders in back
  const peakGeom = new THREE.DodecahedronGeometry(0.45, 0);
  for (const [rx, rz, sx, sy, sz] of [
    [-0.35, -0.95, 1.15, 1.75, 0.95],
    [0.48, -1.05, 0.95, 1.45, 0.85],
    [-1.42, -0.25, 0.72, 0.92, 0.68],
  ]) {
    const peak = new THREE.Mesh(peakGeom, matRock);
    peak.scale.set(sx, sy, sz);
    peak.position.set(rx, sy * 0.24, rz);
    root.add(peak);

    const peakCap = new THREE.Mesh(new THREE.ConeGeometry(sx * 0.28, sy * 0.34, 6), matSnow);
    peakCap.position.set(rx, sy * 0.56, rz);
    root.add(peakCap);
  }

  // Snow-capped alpine pines
  const trees = [
    [-1.45, 0.32, 0.92],
    [-0.92, 0.88, 0.78],
    [-0.12, -0.58, 1.05],
    [1.38, -0.15, 0.95],
    [1.56, 0.45, 0.72],
    [0.85, -0.82, 0.84],
  ];
  for (const [tx, tz, sc] of trees) {
    root.add(buildMiniPine(tx, tz, sc, matPineDark, matBark, matSnow));
  }

  // Arctic glowing cyan waypoint beacons
  for (const [bx, bz] of [[-0.55, 0.72], [0.95, 0.84]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.36, 8), matRock);
    post.position.set(bx, 0.18, bz);
    root.add(post);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), matBeacon);
    orb.position.set(bx, 0.40, bz);
    root.add(orb);
  }

  // Subtle floating Aurora Borealis ribbon arcing above the arctic peaks
  const auroraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, 1.25, -0.75),
    new THREE.Vector3(-0.45, 1.52, -0.95),
    new THREE.Vector3(0.55, 1.40, -0.88),
    new THREE.Vector3(1.42, 1.22, -0.62),
  ]);
  const auroraMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const aurora = new THREE.Mesh(new THREE.TubeGeometry(auroraCurve, 24, 0.055, 6, false), auroraMat);
  aurora.scale.set(1, 2.2, 0.45);
  root.add(aurora);

  return root;
}

/**
 * 4. EVERGREEN FOREST — Vibrant mossy green floating island with warm earthy underside,
 *    iconic mossy stone arch (inspired directly by user's floating island reference!),
 *    standing boulders, evergreen pines, tiny pond & glowing amber trail lanterns.
 */
function buildForestPassIsland() {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.50,
    radiusZ: 1.94,
    topThickness: 0.25,
    bottomDepth: 0.88,
    seed: 44,
    flatTop: false,
  });

  const matMeadow = new THREE.MeshStandardMaterial({ color: 0x4ca843, roughness: 0.78 });
  const matEarthUnder = new THREE.MeshStandardMaterial({
    color: 0x8f5d38,
    roughness: 0.86,
    flatShading: true,
  });
  const matStone = new THREE.MeshStandardMaterial({
    color: 0x7a8599,
    roughness: 0.72,
    flatShading: true,
  });
  const matMossCap = new THREE.MeshStandardMaterial({ color: 0x65b845, roughness: 0.82 });
  const matPine = new THREE.MeshStandardMaterial({ color: 0x1e6b3a, roughness: 0.75 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 });
  const matPond = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    clearcoat: 1.0,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
  });
  const matTrail = new THREE.MeshStandardMaterial({ color: 0x8c6d4c, roughness: 0.9 });
  const matLanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffaa2b,
    emissiveIntensity: 2.4,
  });
  const matWildflower = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });

  root.add(new THREE.Mesh(topGeom, matMeadow));
  root.add(new THREE.Mesh(bottomGeom, matEarthUnder));

  // Winding dirt forest trail passing under the central stone arch
  const trail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 3.15), matTrail);
  trail.position.set(-0.08, 0.01, 0.05);
  trail.rotation.y = 0.22;
  root.add(trail);

  // Iconic Moss-Covered Stone Arch (central focal landmark inspired by reference image!)
  const archGroup = new THREE.Group();
  archGroup.position.set(-0.08, 0.0, -0.15);
  archGroup.rotation.y = 0.22;

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.17, 7, 16, Math.PI), matStone);
  archRing.scale.set(1.0, 1.25, 0.92);
  archRing.position.y = 0.18;
  archGroup.add(archRing);

  const archMoss = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.11, 6, 14, Math.PI * 0.72), matMossCap);
  archMoss.scale.set(1.0, 1.24, 0.85);
  archMoss.rotation.z = Math.PI * 0.14;
  archMoss.position.y = 0.24;
  archGroup.add(archMoss);
  root.add(archGroup);

  // Standing sculpted slate-grey monolith stones with mossy caps (matching reference image!)
  const pillars = [
    [-1.12, -0.58, 0.34, 0.82, 0.28],
    [-0.78, -0.82, 0.28, 0.64, 0.24],
    [0.86,  -0.78, 0.36, 1.05, 0.30],
    [1.22,  -0.55, 0.30, 0.86, 0.26],
    [-1.58,  0.18, 0.26, 0.48, 0.22],
  ];
  for (const [px, pz, w, h, d] of pillars) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matStone);
    stone.position.set(px, h * 0.45, pz);
    stone.rotation.y = (px + pz) * 0.4;
    root.add(stone);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.07, d * 1.04), matMossCap);
    cap.position.set(px, h * 0.92, pz);
    cap.rotation.y = (px + pz) * 0.4;
    root.add(cap);
  }

  // Sparkling miniature forest pond with lilypad
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 18), matPond);
  pond.scale.set(1.25, 1, 0.82);
  pond.position.set(0.95, 0.015, 0.45);
  root.add(pond);

  // Evergreen pine trees & miniature wooden stump
  const trees = [
    [-1.42, -0.25, 0.85],
    [-1.18, 0.72, 0.74],
    [1.48, -0.15, 0.92],
    [0.38, -1.08, 0.78],
  ];
  for (const [tx, tz, sc] of trees) {
    root.add(buildMiniPine(tx, tz, sc, matPine, matBark));
  }

  // Miniature cut tree stump + warm amber woodland trail lanterns
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 8), matBark);
  stump.position.set(-0.82, 0.09, 0.42);
  root.add(stump);

  for (const [lx, lz] of [[-0.58, 0.82], [0.45, 0.78]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.38, 6), matBark);
    post.position.set(lx, 0.19, lz);
    root.add(post);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.085), matLanternGlow);
    lamp.position.set(lx, 0.40, lz);
    root.add(lamp);
  }

  // Grass / wildflower tufts scattered around the glade
  const tuftGeom = new THREE.ConeGeometry(0.08, 0.20, 5);
  for (const [gx, gz] of [[0.52, 0.15], [1.32, 0.72], [-0.42, 0.45], [-1.05, 0.18], [0.22, 0.62]]) {
    const tuft = new THREE.Mesh(tuftGeom, gx > 0 ? matWildflower : matMossCap);
    tuft.position.set(gx, 0.10, gz);
    root.add(tuft);
  }

  return root;
}

/**
 * Fallback floating island for any future custom stage registered in STAGE_REGISTRY.
 */
function buildGenericStageIsland(accentHex = '#60a5fa') {
  const root = new THREE.Group();
  const { topGeom, bottomGeom } = buildFloatingIslandBaseGeometry({
    radiusX: 2.4,
    radiusZ: 1.9,
    seed: 99,
  });
  const matTop = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.65 });
  const matUnder = new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.8, flatShading: true });
  const matAccent = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.2,
  });

  root.add(new THREE.Mesh(topGeom, matTop));
  root.add(new THREE.Mesh(bottomGeom, matUnder));

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), matAccent);
  beacon.position.set(0, 0.62, 0);
  root.add(beacon);

  return root;
}

function disposeGroupResources(group) {
  if (!group) return;
  const geoms = new Set();
  const mats = new Set();
  group.traverse((obj) => {
    if (obj.geometry) geoms.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
      else mats.add(obj.material);
    }
  });
  geoms.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

/**
 * React Three Fiber component rendering the 3D Floating Island diorama for a given stageId.
 * Properly disposes all procedural geometries and materials on unmount.
 */
export default function StageFloatingIslandModel({ stageId, accent }) {
  const islandGroup = useMemo(() => {
    switch (stageId) {
      case 'proving-ground':
        return buildProvingGroundIsland();
      case 'circuit-straight':
        return buildCircuitStraightIsland();
      case 'snow-tundra':
        return buildSnowTundraIsland();
      case 'forest-pass':
        return buildForestPassIsland();
      default:
        return buildGenericStageIsland(accent);
    }
  }, [stageId, accent]);

  useEffect(() => {
    return () => {
      disposeGroupResources(islandGroup);
    };
  }, [islandGroup]);

  return <primitive object={islandGroup} />;
}
