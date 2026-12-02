# AAA Environment Craft & Pitfall Prevention Guide

Hard-won visual craftsmanship patterns and bug-prevention rules from building CAR STUDIO's 4 AAA Drive Stages.

---

## 1. World-Space CSM GLSL Ground Shaders (`src/materials/stageShaders.js`)

Because infinite ground planes move every frame to stay centered under the vehicle (`groundRef.current.position.set(cx, y, cz)`), **NEVER** use UV-space procedural noise or standard UV-tiled textures — they will look glued to the car!

Instead, evaluate all surface detail from **world-space `vWorldPos.xz`** inside `three-custom-shader-material`:
- Combine 3 scales of procedural detail:
  1. **Macro biome variation** (`fbm4(p * 0.06–0.14)`): dunes, moss beds, wet puddles, or rubbered racing grooves.
  2. **Mid-scale texture** (`fbm3(p * 0.6–2.4)`): aggregate asphalt, sastrugi snow ripples, pine needles, or sand waves.
  3. **Micro sparkle/grain** (`vnoise(p * 8–22)`): crystalline snow diamond glints, tarmac grit, or fine dust.
- Modulate **`csm_Roughness`** alongside **`csm_DiffuseColor`** — roughness contrast (e.g., `0.14` glossy damp puddles vs `0.78` matte dry earth) is the #1 secret to photorealistic automotive lighting!
- For architectural grids (e.g., Proving Ground), use `fwidth()` screen-space derivatives in GLSL with distance fade so lines stay razor-sharp with zero moiré aliasing.

---

## 2. CRITICAL InstancedMesh Shader Pitfall

Whenever a custom `THREE.ShaderMaterial` or `CustomShaderMaterial` is assigned to an `<instancedMesh>`, its vertex shader **MUST** explicitly apply `instanceMatrix`:

```glsl
mat4 worldMat = modelMatrix;
#ifdef USE_INSTANCING
  worldMat = modelMatrix * instanceMatrix;
#endif
vec4 wp = worldMat * vec4(position, 1.0);
vWorldPos = wp.xyz;
vWorldNormal = normalize(mat3(worldMat) * normal);
gl_Position = projectionMatrix * viewMatrix * wp;
```

**Why:** Without `#ifdef USE_INSTANCING`, Three.js ignores every `setMatrixAt()` call and renders ALL instances stacked on top of each other at `(0, 0, 0)` — creating blinding white/yellow cones directly on top of the car at spawn!

---

## 3. Sculpted Nature & Horizon Framing (`src/stages/geometryBuilders.js`)

- **No basic stacked cones:** Merge 5–6 scalloped drooping bough tiers (`buildSculptedConiferGeometries`) or custom organic silhouettes so trees look lush from both chase-cam and distant horizons while rendering in just 2 instanced draw calls (trunk + canopy).
- **360° Horizon Rings:** Surround outdoor stages with a `buildMountainRangeRingGeometry` (or city skyline ring) centered on the car at `R = 145–165 m` with `side: THREE.DoubleSide` and `frustumCulled={false}` so the horizon never drops into a flat void.
- **Sky Dome:** Always place a full `sphereGeometry` sky dome (`radius = 185–195 m`, `fog: false`, `depthWrite: false`, `side: THREE.BackSide`) following the car. Keep `Canvas` `camera.far >= 420` so sky domes and `<Stars>` never clip.
- **Volumetric Light Cones:** Keep additive `createLightBeamMaterial` opacity subtle (`0.06–0.14`) so beams add cinematic atmosphere without washing out the car or road.

---

## 4. Solid Collisions & Spawn Hygiene

- **1:1 Solid Obstacles:** `DriveController` calls `resolveStageObstacleCollisions()` using a 3-circle rotated car chassis (front bumper, center, rear tail). Populate `stage.solidObstacles` from the **exact same array** used by your visual `InstancedMesh`es:
  - Trees: use the trunk radius (`~0.38–0.44 * scale`), not the wide foliage canopy, so cars can pass realistically close under high branches while hitting the solid trunk!
  - Boulders: `Math.max(sx, sz) * 0.72`.
  - Posts/Lanterns/Beacons: `0.20–0.25 m`.
  - Arch Pylons: transform each pylon's local offset by `cos(rotY) / sin(rotY)` so the center opening remains drivable while the left/right pillars are solid.
- **Clean Spawn Sightline:** Never place trees, boulders, lanterns, or Rapier crates within `r < 16–22 m` of `(0, 0)` (and keep Rapier interactive cones/bollards off the center lane `|x| >= 4.5 m`).

---

## 5. Performance Budget (60 FPS on Mid-Range Laptops)

- **Target `< 30` extra draw calls per stage** by using `THREE.InstancedMesh` for every repeated prop (trees, rocks, bushes, kerbs, floodlights, lanterns).
- **Zero per-frame allocations in `useFrame`:** Reuse module-level `const _dummy = new THREE.Object3D();` and only flag `instanceMatrix.needsUpdate = true` when at least one instance actually wraps across a tile edge.
- **Full GPU Disposal:** Dispose every `BufferGeometry` and custom `Material` in `useEffect(() => () => { ... }, [...])`.
- **Stage-Adaptive Reflections & Post-Processing:**
  - Add stage-specific `<Environment>` `Lightformer` accents in `src/App.jsx` so the car's clearcoat paint reflects the biome sky (e.g., Aurora cyan/green in Snow Park, warm dusk amber in Forest, floodlight white/blue in Circuit).
  - Tune `PostEffects.jsx` bloom threshold slightly higher (`1.15+`) for bright snow/sand biomes so bright terrain never blooms into white glare.
