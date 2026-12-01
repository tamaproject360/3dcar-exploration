/**
 * Shared exact terrain & bump height math for the proving ground.
 * Every visual 3D bump mesh in ProvingGround.jsx is generated directly from
 * TRACK_BUMPS so each wheel's independent suspension matches the 3D geometry 1:1.
 */
export const TRACK_RADIUS = 88;

export const TRACK_BUMPS = [
  // 1. Full-lane smooth studio speed bumps right ahead of start (hit both front, then both rear)
  { id: 'sb-1', x: 0,    z: 9.5,  width: 7.4, length: 1.55, height: 0.145, accent: '#e87a1e' },
  { id: 'sb-2', x: 0,    z: 15.5, width: 7.4, length: 1.85, height: 0.175, accent: '#e87a1e' },
  { id: 'sb-3', x: 0,    z: 22.0, width: 7.4, length: 1.40, height: 0.135, accent: '#e87a1e' },

  // 2. Staggered alternating LEFT / RIGHT suspension test humps (tests independent per-wheel bounce!)
  { id: 'alt-L1', x: -1.15, z: 30.0, width: 2.0, length: 2.2, height: 0.18, accent: '#ff3828' },
  { id: 'alt-R1', x:  1.15, z: 34.5, width: 2.0, length: 2.2, height: 0.18, accent: '#ff3828' },
  { id: 'alt-L2', x: -1.15, z: 39.0, width: 2.0, length: 2.2, height: 0.19, accent: '#ff3828' },
  { id: 'alt-R2', x:  1.15, z: 43.5, width: 2.0, length: 2.2, height: 0.19, accent: '#ff3828' },
  { id: 'alt-L3', x: -1.15, z: 48.0, width: 2.0, length: 2.2, height: 0.17, accent: '#ff3828' },

  // 3. Corrugated rapid washboard rumble bars on the right lane (+X = 8.5)
  { id: 'wb-1', x: 8.5, z: 12.0, width: 4.8, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-2', x: 8.5, z: 14.0, width: 4.8, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-3', x: 8.5, z: 16.0, width: 4.8, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-4', x: 8.5, z: 18.0, width: 4.8, length: 0.85, height: 0.095, accent: '#cbd4e1' },
  { id: 'wb-5', x: 8.5, z: 20.0, width: 4.8, length: 0.85, height: 0.095, accent: '#cbd4e1' },

  // 4. Sweeping rolling undulations on the left lane (-X = -9.5)
  { id: 'hill-1', x: -9.5, z: 18.0, width: 6.5, length: 6.5, height: 0.28, accent: '#4da6ff' },
  { id: 'hill-2', x: -9.5, z: 32.0, width: 6.5, length: 6.5, height: 0.30, accent: '#4da6ff' },

  // 5. Rear reverse/slalom bumps behind start (-Z)
  { id: 'rev-1', x: 0,    z: -13.0, width: 6.8, length: 1.7, height: 0.15, accent: '#e87a1e' },
  { id: 'rev-2', x: -1.2, z: -21.0, width: 2.2, length: 2.1, height: 0.17, accent: '#ff3828' },
  { id: 'rev-3', x:  1.2, z: -25.5, width: 2.2, length: 2.1, height: 0.17, accent: '#ff3828' },
];

/**
 * Evaluates exact vertical ground height (in meters) at world (x, z).
 * Uses raised-cosine (Hann) profiles for smooth, realistic tire climb & rebound.
 */
export function getGroundHeight(x, z) {
  let h = 0;

  for (let i = 0; i < TRACK_BUMPS.length; i++) {
    const b = TRACK_BUMPS[i];
    const dx = Math.abs(x - b.x);
    const dz = Math.abs(z - b.z);
    const halfW = b.width * 0.5;
    const halfL = b.length * 0.5;

    if (dx < halfW && dz < halfL) {
      // Smooth raised-cosine along Z (length) with gently beveled lateral edges along X (width)
      const zProfile = 0.5 * (1 + Math.cos((dz / halfL) * Math.PI));
      const edgeFade = dx > halfW - 0.25 ? 0.5 * (1 + Math.cos(((dx - (halfW - 0.25)) / 0.25) * Math.PI)) : 1.0;
      const bumpH = b.height * zProfile * edgeFade;
      if (bumpH > h) h = bumpH;
    }
  }

  return h;
}
