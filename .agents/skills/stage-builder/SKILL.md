---
name: stage-builder
description: >-
  Use this skill when creating, upgrading, or registering a new modular Drive
  Mode stage/environment in CAR STUDIO (src/stages/). Supports any open-world
  biome (desert dunes, coastal plain, alpine snow, rainforest, canyon, salt
  flats, neon metropolis, lunar/Mars terrain) or explicitly requested tracks
  (straightway circuit, drag strip, skidpad). Enforces a mandatory Reference
  Image -> Biome Blueprint & ASCII Layout gate, CC0 PBR material sourcing via
  Firecrawl MCP (Poly Haven & ambientCG), the default infinite 360° open-world
  rule, full 7-library AAA integration (React Postprocessing, React Three
  Rapier, Drei, Three Custom Shader Material, Three.quarks, N8AO,
  Three-BVH-CSG), 1:1 solid obstacle collisions, and lazy code-splitting.
---

# CAR STUDIO — Stage Builder Skill

Build and register world-class, AAA modular Drive Mode stages in **CAR STUDIO** (`src/stages/`) without breaking existing stages or core studio controllers.

> **MANDATORY DEFAULT INFINITE OPEN-WORLD RULE**
> All new Drive Stages **MUST default to `boundary: { type: 'infinite', tileSize }`** (unrestricted 360° free-roam simulator using `wrapPeriodic()` and `wrapAroundCenter()`).
> **ONLY** use a constrained track (`type: 'box'` with `loopZ` or `type: 'circle'`) when the user explicitly requests a bounded track or straight-line circuit!

---

## Phase 0 — Mandatory Pre-Flight Context

Before designing or editing code:
1. Read [`docs/CHANGELOG.md`](../../../docs/CHANGELOG.md) to align with recent stage conventions and visual standards.
2. Inspect [`src/stages/contract.js`](../../../src/stages/contract.js), [`src/stages/registry.js`](../../../src/stages/registry.js), [`src/materials/stageShaders.js`](../../../src/materials/stageShaders.js), and [`src/stages/geometryBuilders.js`](../../../src/stages/geometryBuilders.js).
3. Load deeper references on demand:
   - Schema, biome physics/particle benchmarks & starter templates: [stage-contract-and-templates.md](./references/stage-contract-and-templates.md)
   - World-class environment craft, instancing guardrails & 1:1 solid collisions: [aaa-environment-craft.md](./references/aaa-environment-craft.md)
   - Realistic CC0 PBR texture sourcing via Firecrawl MCP (Poly Haven & ambientCG) with world-space anti-tiling: [pbr-sourcing-firecrawl.md](./references/pbr-sourcing-firecrawl.md)

---

## Phase 1 — Asset & Reference Intake + Biome Blueprint Gate (MANDATORY FIRST STEP)

**DO NOT write any 3D stage or loader code before completing this phase.**

### 1A. Ask What the User Already Has (3D Assets AND/OR Reference Photos)
At the start of every stage task, explicitly ask the user what inputs they want to provide:
1. **Full Stage / Track 3D Model (`.glb` / `.gltf`)** → **Full-Stage GLB Adapter Path** (load the user's artist-made terrain/track directly without rebuilding geometry from scratch; pair with CAR STUDIO's sky dome, Drei reflections, `three.quarks` weather, `TireParticles`, `N8AO`, and collision/height sync).
2. **Individual 3D Prop `.glb` / `.gltf` Assets** (e.g., realistic trees, boulders, buildings, streetlamps, arches) → **Hybrid Infinite 360° + Instanced GLB Prop Path** (combine CAR STUDIO's infinite 360° world-space CSM ground with toroidally wrapped `InstancedMesh`es extracted from the user's `.glb` props + 1:1 `solidObstacles`!).
3. **Reference Photos / Moodboard** (landscape view, ground close-up, sky/lighting mood, landmarks) → **Procedural Sculpted Geometry + World-Space CSM + Firecrawl CC0 PBR Path**.
4. **Text Brief Only / Web Reference Search** → Research biome references via Firecrawl MCP or build from biome benchmarks.

### 1B. Produce the Stage Engineering Blueprint & ASCII Layout
Inspect the uploaded `.glb`/`.gltf` asset(s) and/or reference photo(s), then present a concise **Stage Engineering Blueprint**:
1. **Identity, Pipeline & Boundary Mode:** `id`, `name`, `shortName`, `category`, `accent` HEX, chosen build pipeline (Full-Stage GLB / Hybrid Instanced GLB Props / Procedural), and `boundary` (`{ type: 'infinite', tileSize }` by default with `fogFar < tileSize / 2`, or bounded `box`/`circle` only if explicitly requested or dictated by a finite track `.glb`).
2. **Atmosphere & Color Palette (with HEX codes):** Sky zenith, mid-sky, horizon haze, horizon glow accent, fog color/range, ambient/hemisphere/key light tints, and `<Stars>` / Aurora / `<Sparkles>`.
3. **Terrain & Elevation Profile:** Ground material type, rolling mounds/dunes/hills/bumps (or `.glb` height evaluation strategy via analytical math or `three-mesh-bvh` raycast), ensuring `getGroundHeight(x, z)` matches the 3D surface 1:1 and `(0, 0)` spawns cleanly at `Y = 0`.
4. **Landmarks, Props & Solid Obstacles (`solidObstacles[]`):** Sculpted or `.glb`-imported trees, rocks, pillars, buildings, or lanterns — with exact solid collision radii and clear **`[ASSUMPTION]`** tags for inferred details.
5. **Surface Handling & Particles:** `gripMultiplier`, `brakeMultiplier`, `rollingResistMultiplier`, `lateralRollMultiplier`, `tireParticles` RGBA spray, and `StageWeatherQuarks` weather preset.
6. **ASCII Top-Down Tile & Elevation Sketch:** Show the clear `(0, 0)` spawn area (`r >= 16–22 m`, flat `Y = 0`), surrounding elevation features, landmark/prop clusters, and `tileSize` wrap footprint (or track layout).

**Pause for user confirmation** before implementing (unless the user already asked to build immediately).

---

## Phase 2 — Realistic CC0 PBR Material Sourcing via Firecrawl MCP (Poly Haven & ambientCG)

Instead of inventing flat untextured surfaces from scratch, source authentic **CC0 photorealistic PBR textures** (`1K`–`2K` max) via **Firecrawl MCP** (`firecrawl_search` / `firecrawl_scrape`) from **Poly Haven** (`polyhaven.com`) and **ambientCG** (`ambientcg.com`) — see [pbr-sourcing-firecrawl.md](./references/pbr-sourcing-firecrawl.md):

- **High-value stage PBR textures:** wet asphalt, desert sand ripples, snow crust, mossy forest ground, volcanic basalt, cracked salt flat, tree bark, weathered concrete, timber wood.
- **Save Locally:** Store downloaded maps in `public/textures/stages/<stage-id>/` and load from `/textures/stages/<stage-id>/...` (never hotlink remote URLs).
- **World-Space Sampling Rule:** For infinite ground planes that move with the car, **sample fetched PBR maps in world-space `vStageWorldPos.xz`** inside `CustomShaderMaterial` (with macro fbm anti-tiling breakup) so the ground texture stays **100% locked to the world** and never slides with the car!
- **Graceful Fallback:** If Firecrawl MCP is unavailable or offline, fall back cleanly to CAR STUDIO's procedural world-space GLSL shaders in [`src/materials/stageShaders.js`](../../../src/materials/stageShaders.js).

---

## Phase 3 — Full 7-Library AAA Stack Integration

Every Drive Stage must harmonize with CAR STUDIO's 7-library stack while staying smooth on standard laptops (`< 30` extra draw calls via `InstancedMesh` + `1K` textures):

| Library | Mandatory Role in Drive Stages |
| :--- | :--- |
| **`three-custom-shader-material`** | World-space PBR ground shaders (`vStageWorldPos.xz`) combining procedural macro variation + optional CC0 Poly Haven/ambientCG maps; wind-swaying instanced foliage & top-face moss/snow rock shaders. |
| **`three-bvh-csg`** | Use boolean sculpting (`Brush`, `Evaluator`) when crafting architectural stage landmarks (tunnels, sculpted racing arches, recessed light bays, monolithic gateways, or carved rock arches). |
| **`@react-three/drei`** | Stage-matched `<Environment>` Lightformer rig in `src/App.jsx` (so the car's clearcoat reflects the biome sky/lights!), plus `<Stars>` and `<Sparkles>` for night skies, diamond dust, embers, or fireflies. |
| **`three.quarks`** | GPU-batched `StageWeatherQuarks` following the vehicle (snowfall, sand dust, fireflies, rain, ash) paired with stage-tinted `TireParticles`. |
| **`@react-three/rapier`** | Optional knockable dynamic stage props in `src/components/PhysicsProps.jsx` (cones, barrels, bollards, crates) placed cleanly **off the center spawn sightline** (`|x| >= 4.5 m`, `z >= 12 m`). |
| **`@react-three/postprocessing`** | Tune stage-specific `Bloom` intensity/threshold & `Vignette` in `src/components/PostEffects.jsx` so emissive beacons/lanterns/neon pop without blowing out bright snow or desert sand. |
| **`n8ao`** | Set `castShadow` & `receiveShadow` on terrain mounds, sculpted trees, boulders, and architecture so half-res `N8AO` adds crisp grounding contact shadows everywhere. |

---

## Phase 4 — Non-Negotiable Stage, Collision & Shader Guardrails

| Invariant | Requirement |
| :--- | :--- |
| Spawn Hygiene | Car spawns at `[0, 0, 0]` facing `+Z` on flat `Y = 0` ground. Keep `r >= 16–22 m` around `(0, 0)` **100% free** of trees, rocks, crates, or blinding lights! |
| Studio Floor | Set `hideStudioFloorInDrive: true` when the stage supplies its own ground at `Y = 0` |
| 1:1 Elevation Math | `getGroundHeight(x, z)` is synchronous, allocation-free, periodic via `wrapPeriodic(x, tileSize)`, and matches 3D bump/mound geometry 1:1 |
| 1:1 Solid Obstacles | Generate every solid tree trunk, boulder, pillar, post, and beacon deterministically ONCE in `index.js`, export them for rendering, AND map them into `solidObstacles: [{ x, z, radius }]` so cars **collide solidly** and never drive through solid props |
| Instanced Shader Safety | **CRITICAL:** Any custom `ShaderMaterial` or `CustomShaderMaterial` applied to an `<instancedMesh>` **MUST** include `#ifdef USE_INSTANCING` multiplying `instanceMatrix` in its vertex shader — otherwise all instances stack at `(0, 0, 0)` on top of the car! |
| Open Horizon Rings | Horizon mountain/city cylinder rings viewed from inside **MUST** set `side: THREE.DoubleSide` and `frustumCulled={false}` |
| Toroidal Instancing | Set `frustumCulled={false}` on wrapped `InstancedMesh`es and only update matrices when an instance wraps (`if (wx === lastX && wz === lastZ) continue;`) |
| GPU Disposal | Dispose every custom `BufferGeometry`, `Material`, and `Texture` in `useEffect` cleanup |

---

## Phase 5 — Scaffolding, Floating Island Diorama, Registration & Verification

1. **Create Stage Module:** Build `src/stages/<stage-id>/` (`index.js` + `<Name>Stage.jsx`) and register it in [`src/stages/registry.js`](../../../src/stages/registry.js).
2. **MANDATORY — Add 3D Floating Island Preview Diorama (`src/components/StageFloatingIslands.jsx`):**
   - Because clicking **Drive** opens the **3D Floating Island Stage Carousel** (`StageCarouselModal`), **every new stage MUST also receive a custom lightweight 3D Floating Island diorama** inside [`src/components/StageFloatingIslands.jsx`](../../../src/components/StageFloatingIslands.jsx) and be wired into the `switch (stageId)` block of `StageFloatingIslandModel`!
   - Keep it clean, recognizable, and lightweight (`~1,000–3,000` tris): use `buildFloatingIslandBaseGeometry()` with a biome-matched top plateau + faceted rocky/earthy/icy/metallic underside, plus 3–5 signature miniature landmarks representing the stage (e.g., sand dunes + canyon arch + cacti for desert; neon towers + wet street + overpass for city; palm trees + lighthouse + shoreline for coastal).
   - Ensure the stage's `name` displays crisply above the floating island in the carousel and clicking the island launches directly into Drive Mode on the new stage.
3. **Production Build & Lazy Chunk Check:** Run `npm run build` and verify exit code `0` plus a dedicated lazy chunk `dist/assets/<Name>Stage-*.js`.
4. **Visual & Physics Audit:**
   - [ ] Visual atmosphere, lighting, and terrain match the approved Phase 1 blueprint & reference photos.
   - [ ] New stage's **3D Floating Island diorama** renders cleanly in the **Drive → Stage Carousel** popup with its title floating above it, and clicking the island launches Drive Mode cleanly (and clicking **Exit Drive** returns cleanly to Studio Showcase with zero console errors).
   - [ ] Spawn `(0, 0, 0)` is flat and completely unobstructed (zero stray instanced lights/cones at origin).
   - [ ] Driving 300+ meters in any direction wraps ground, props, sky dome, mountains, and `three.quarks` weather invisibly behind `fogFar`.
   - [ ] Driving into every solid prop triggers a realistic solid collision (push-out, rebound/scrape, suspension jolt, bump SFX) matching visual coordinates 1:1.
   - [ ] All custom geometries, materials, and textures dispose cleanly on stage switch.
5. **Mandatory Changelog Entry:** Append a clear entry to [`docs/CHANGELOG.md`](../../../docs/CHANGELOG.md) noting the new stage, its 3D Floating Island carousel preview, shaders/geometry added, CC0 texture asset IDs sourced, surface physics, and solid obstacles.
