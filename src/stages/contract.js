import * as THREE from 'three';

/**
 * Shared contract & helpers for Modular Drive Stages (src/stages/).
 *
 * Coordinate Invariants (matching src/vehicles/contract.js):
 * - Scale: 1 unit = 1 meter
 * - Forward spawn heading: +Z (car starts at [0, 0, 0] facing +Z)
 * - Up: +Y, Nominal road height at spawn [0, 0]: Y = 0
 *
 * Default Open-World Rule:
 * - Stages default to `boundary: { type: 'infinite', tileSize }` for seamless 360° driving.
 * - Constrained tracks (`type: 'box'` or `type: 'circle'`) are only used when explicitly requested
 *   (e.g. a dedicated straightway circuit).
 */

export const DEFAULT_STAGE_ATMOSPHERE = {
  background: '#06070a',
  fogColor: '#06070a',
  fogNear: 28,
  fogFar: 98,
  ambientIntensity: 0.24,
  ambientColor: '#c8d6eb',
  hemiSkyColor: '#dce6f7',
  hemiGroundColor: '#090b0f',
  hemiIntensity: 0.58,
  keyLightIntensity: 58,
  keyLightColor: '#f7f9ff',
};

export const DEFAULT_STAGE_SURFACE = {
  label: 'Tarmac',
  gripMultiplier: 1.0,
  brakeMultiplier: 1.0,
  rollingResistMultiplier: 1.0,
  lateralRollMultiplier: 1.0,
  tireParticles: {
    colorStart: [0.76, 0.80, 0.87, 0.44],
    colorEnd: [0.45, 0.49, 0.56, 0.0],
    intensity: 1.0,
  },
};

export function resolveStageAtmosphere(stage) {
  return {
    ...DEFAULT_STAGE_ATMOSPHERE,
    ...(stage?.atmosphere || {}),
  };
}

export function resolveStageSurface(stage) {
  const s = stage?.surface || {};
  return {
    ...DEFAULT_STAGE_SURFACE,
    ...s,
    tireParticles: {
      ...DEFAULT_STAGE_SURFACE.tireParticles,
      ...(s.tireParticles || {}),
    },
  };
}

/**
 * Wraps a scalar coordinate symmetrically into [-period/2, +period/2).
 * Enables seamless 360° infinite worlds where both visual props and getGroundHeight(x, z)
 * match 1:1 at any distance from the origin.
 */
export function wrapPeriodic(v, period) {
  const half = period * 0.5;
  return ((((v + half) % period) + period) % period) - half;
}

/**
 * Computes the nearest toroidal world coordinate for a repeating prop at baseCoord
 * relative to the vehicle's current center coordinate.
 * Invariant: wrapPeriodic(result, period) === wrapPeriodic(baseCoord, period).
 */
export function wrapAroundCenter(baseCoord, centerCoord, period) {
  return centerCoord + wrapPeriodic(baseCoord - centerCoord, period);
}

/**
 * Evaluates exact vertical height (meters) for an array of raised-cosine (Hann) bumps.
 * Shared by both visual 3D mesh builders and DriveController's 4-wheel suspension math.
 */
export function evalRaisedCosineBumps(x, z, bumps = []) {
  let h = 0;

  for (let i = 0; i < bumps.length; i++) {
    const b = bumps[i];
    const dx = Math.abs(x - b.x);
    const dz = Math.abs(z - b.z);
    const halfW = b.width * 0.5;
    const halfL = b.length * 0.5;

    if (dx < halfW && dz < halfL) {
      const zProfile = 0.5 * (1 + Math.cos((dz / halfL) * Math.PI));
      const bevel = Math.min(0.25, halfW * 0.4);
      const edgeFade =
        dx > halfW - bevel
          ? 0.5 * (1 + Math.cos(((dx - (halfW - bevel)) / Math.max(0.001, bevel)) * Math.PI))
          : 1.0;
      const bumpH = b.height * zProfile * edgeFade;
      if (bumpH > h) h = bumpH;
    }
  }

  return h;
}

/**
 * Generates an exact raised-cosine 3D bump BufferGeometry matching evalRaisedCosineBumps().
 */
export function buildRaisedCosineBumpGeometry(width, length, height, segX = 24, segZ = 20) {
  const geom = new THREE.PlaneGeometry(width, length, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const halfW = width * 0.5;
  const halfL = length * 0.5;
  const bevel = Math.min(0.25, halfW * 0.4);

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const dx = Math.abs(vx);
    const dz = Math.abs(vz);
    const zProfile = 0.5 * (1 + Math.cos((dz / halfL) * Math.PI));
    const edgeFade =
      dx > halfW - bevel
        ? 0.5 * (1 + Math.cos(((dx - (halfW - bevel)) / Math.max(0.001, bevel)) * Math.PI))
        : 1.0;
    pos.setY(i, height * zProfile * edgeFade + 0.002);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Evaluates smooth radial mound bumps (circular raised-cosine domes).
 */
export function evalRadialMounds(x, z, mounds = []) {
  let h = 0;
  for (let i = 0; i < mounds.length; i++) {
    const m = mounds[i];
    const dist = Math.hypot(x - m.x, z - m.z);
    if (dist < m.radius) {
      const profile = 0.5 * (1 + Math.cos((dist / m.radius) * Math.PI));
      const mh = m.height * profile;
      if (mh > h) h = mh;
    }
  }
  return h;
}

/**
 * Generates a smooth radial dome BufferGeometry matching evalRadialMounds() 1:1.
 */
export function buildRadialMoundGeometry(radius, height, segments = 22) {
  const geom = new THREE.PlaneGeometry(radius * 2, radius * 2, segments, segments);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const dist = Math.hypot(vx, vz);
    const y = dist < radius ? height * 0.5 * (1 + Math.cos((dist / radius) * Math.PI)) : -0.02;
    pos.setY(i, y + 0.002);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Keeps the vehicle inside the active stage boundary (if constrained).
 * Supported boundary types:
 * - { type: 'infinite', tileSize?: number } (DEFAULT: unrestricted 360° open world)
 * - { type: 'box', minX, maxX, minZ, maxZ, margin?: number, loopZ?: boolean }
 * - { type: 'circle', radius: number, margin?: number }
 */
export function containVehicleInStage(driveState, stage, sinH, cosH) {
  const boundary = stage?.boundary || { type: 'infinite' };

  if (boundary.type === 'infinite') {
    return { wrappedDeltaZ: 0 };
  }

  const margin = boundary.margin ?? 2.4;

  if (boundary.type === 'box') {
    const minX = boundary.minX + margin;
    const maxX = boundary.maxX - margin;
    const minZ = boundary.minZ + margin;
    const maxZ = boundary.maxZ - margin;

    if (driveState.x < minX) {
      driveState.x = minX;
      if (driveState.speed * sinH < 0) {
        driveState.speed *= 0.86;
      }
    } else if (driveState.x > maxX) {
      driveState.x = maxX;
      if (driveState.speed * sinH > 0) {
        driveState.speed *= 0.86;
      }
    }

    let wrappedDeltaZ = 0;
    if (driveState.z > maxZ) {
      if (boundary.loopZ) {
        const nextZ = minZ + 2;
        wrappedDeltaZ = nextZ - driveState.z;
        driveState.z = nextZ;
      } else {
        driveState.z = maxZ;
        if (driveState.speed * cosH > 0) driveState.speed *= -0.28;
      }
    } else if (driveState.z < minZ) {
      if (boundary.loopZ) {
        const nextZ = maxZ - 2;
        wrappedDeltaZ = nextZ - driveState.z;
        driveState.z = nextZ;
      } else {
        driveState.z = minZ;
        if (driveState.speed * cosH < 0) driveState.speed *= -0.28;
      }
    }
    return { wrappedDeltaZ };
  }

  // Optional circular arena containment
  const maxRadius = Math.max(10, (boundary.radius ?? 88) - margin);
  const distFromCenter = Math.hypot(driveState.x, driveState.z);
  if (distFromCenter > maxRadius) {
    const nx = driveState.x / distFromCenter;
    const nz = driveState.z / distFromCenter;
    driveState.x = nx * maxRadius;
    driveState.z = nz * maxRadius;
    const radialSpeed = driveState.speed * (sinH * nx + cosH * nz);
    if (radialSpeed > 0) {
      driveState.speed *= -0.32;
    }
  }
  return { wrappedDeltaZ: 0 };
}

/**
 * Resolves solid collisions between the rotated vehicle chassis (modeled as 3 longitudinal
 * bounding circles: front bumper, center cabin, rear tail) and the active stage's
 * `solidObstacles` array ({ x, z, radius }).
 *
 * Works seamlessly for both bounded stages and infinite 360° stages (toroidal wrapAroundCenter).
 * Prevents the vehicle from driving through trees, boulders, arch pylons, lantern posts, or beacons,
 * applying realistic positional push-out, glancing deflection, head-on rebound, and suspension jolt.
 */
export function resolveStageObstacleCollisions(driveState, stage, vehicleSpec, sinH, cosH) {
  const obstacles = stage?.solidObstacles;
  if (!Array.isArray(obstacles) || obstacles.length === 0) {
    return { hit: false, impactSpeed: 0 };
  }

  const isInfinite = stage?.boundary?.type === 'infinite' && stage?.boundary?.tileSize > 0;
  const tileSize = isInfinite ? stage.boundary.tileSize : 0;

  const carR = (vehicleSpec?.width ?? 2.04) * 0.45;
  const carHalfL = (vehicleSpec?.length ?? 4.57) * 0.5;
  const axial = Math.max(0.45, carHalfL - carR);
  const circleOffsets = [axial, 0, -axial];
  const broadMargin = carHalfL + 3.5;

  let hitAny = false;
  let strongestPen = 0;
  let hitNx = 0;
  let hitNz = 0;

  // 2 solver iterations prevent tunneling when wedging between adjacent obstacles
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const ox = isInfinite ? wrapAroundCenter(obs.x, driveState.x, tileSize) : obs.x;
      const oz = isInfinite ? wrapAroundCenter(obs.z, driveState.z, tileSize) : obs.z;

      // Fast broadphase AABB reject
      if (Math.abs(ox - driveState.x) > broadMargin || Math.abs(oz - driveState.z) > broadMargin) {
        continue;
      }

      const minDist = carR + obs.radius;
      const minDistSq = minDist * minDist;

      for (let c = 0; c < 3; c++) {
        const off = circleOffsets[c];
        const cx = driveState.x + sinH * off;
        const cz = driveState.z + cosH * off;

        const dx = cx - ox;
        const dz = cz - oz;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDistSq) {
          const dist = Math.sqrt(distSq);
          const nx = dist > 0.0001 ? dx / dist : -sinH;
          const nz = dist > 0.0001 ? dz / dist : -cosH;
          const pen = minDist - dist;

          driveState.x += nx * pen;
          driveState.z += nz * pen;
          hitAny = true;

          if (pen > strongestPen) {
            strongestPen = pen;
            hitNx = nx;
            hitNz = nz;
          }
        }
      }
    }
  }

  if (!hitAny) {
    return { hit: false, impactSpeed: 0 };
  }

  const vx = sinH * driveState.speed;
  const vz = cosH * driveState.speed;
  // Positive when car velocity was pushing inward into the solid obstacle
  const vInto = -(vx * hitNx + vz * hitNz);
  const fwdDot = sinH * hitNx + cosH * hitNz;
  const sideDot = cosH * hitNx - sinH * hitNz;

  if (vInto > 0.12) {
    if (Math.abs(fwdDot) > 0.55) {
      // Solid head-on / rear-end impact: stop momentum & apply controlled rebound + chassis pitch jolt
      const rebound = Math.min(vInto * 0.26, 3.8);
      driveState.speed = fwdDot >= 0 ? rebound : -rebound;
      driveState.pitchVel += (fwdDot < 0 ? 1 : -1) * Math.min(vInto * 0.09, 1.35);
      driveState.heaveVel += Math.min(vInto * 0.05, 0.55);
    } else {
      // Glancing side scrape: scrub speed, deflect slightly away, and impart lateral roll jolt
      driveState.speed *= 0.84;
      driveState.rollVel += (sideDot > 0 ? 1 : -1) * Math.min(vInto * 0.11, 1.4);
      const deflect = Math.sign(sideDot) * Math.min(0.06, vInto * 0.004) * Math.sign(driveState.speed || 1);
      driveState.heading += deflect;
    }
  }

  return { hit: true, impactSpeed: Math.max(0, vInto) };
}

