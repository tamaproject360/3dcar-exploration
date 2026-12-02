---
name: vehicle-builder
description: >-
  Use this skill when creating, designing, porting, or registering a new modular
  3D vehicle in CAR STUDIO (src/vehicles/). Supports any automotive archetype
  (hypercar, GT coupe, off-road SUV, rally car, F1 open-wheel, muscle car,
  truck, bus, sci-fi concept) via procedural Three-BVH-CSG + CSM geometry or a
  GLTF/GLB adapter. Enforces a mandatory Reference Photo -> Engineering Spec &
  ASCII Blueprint approval gate, realistic CC0 PBR material sourcing via
  Firecrawl MCP (Poly Haven & ambientCG), full 7-library AAA integration (React
  Postprocessing, React Three Rapier, Drei, Three Custom Shader Material,
  Three.quarks, N8AO, Three-BVH-CSG), GPU disposal safety, and lazy
  code-splitting.
---

# CAR STUDIO — Vehicle Builder Skill

Build and register world-class, modular 3D vehicles in **CAR STUDIO** (`src/vehicles/`) without modifying core studio controllers (`App.jsx`, `DriveController.jsx`, `ViewModeController.jsx`, `ExplodedViewController.jsx`, `QuarksThrusters.jsx`, `PhysicsProps.jsx`).

> **Architecture Adaptation Rule:** Never generate a standalone single-file HTML/CDN viewer. CAR STUDIO already provides the studio lighting rig, OrbitControls, Auto Turn, Drive Mode (4-wheel suspension, MPH speedometer, 6-speed gearbox audio), Exploded View (2s staggered kinematics + 3D leader-line labels), Showcase/Wireframe/X-Ray transitions, Color Legends, and HSV Paint Wheel. Your job is to plug a high-craft vehicle module cleanly into `src/vehicles/registry.js`.

---

## Phase 0 — Mandatory Pre-Flight Context

Before planning or editing any file:
1. Read [`docs/CHANGELOG.md`](../../../docs/CHANGELOG.md) to align with the latest conventions and registered vehicles.
2. Inspect [`src/vehicles/contract.js`](../../../src/vehicles/contract.js) and [`src/vehicles/registry.js`](../../../src/vehicles/registry.js).
3. Load deeper references on demand:
   - Schema, archetype specs & procedural/GLB starter templates: [vehicle-contract-and-templates.md](./references/vehicle-contract-and-templates.md)
   - Class-A sculpting, 7-library integration, wheel rigging & GPU disposal: [automotive-craftsmanship.md](./references/automotive-craftsmanship.md)
   - Realistic CC0 PBR material sourcing via Firecrawl MCP (Poly Haven & ambientCG): [pbr-sourcing-firecrawl.md](./references/pbr-sourcing-firecrawl.md)

---

## Phase 1 — Asset & Reference Intake + Blueprint Gate (MANDATORY FIRST STEP)

**DO NOT write any 3D geometry or loader code before completing this phase.**

### 1A. Ask What the User Already Has (3D File AND/OR Reference Photos)
At the start of every vehicle task, explicitly ask the user what inputs they want to provide:
1. **Existing 3D Model (`.glb` / `.gltf` — or `.obj`/`.fbx` to convert to `.glb`)** → **Fast-Track 3D Asset Adapter Path** (no need to sculpt the exterior from scratch!).
2. **Reference Photos** (ideal: **Side Profile**, **Front**, **Rear**, **Hero 3/4**, **Top**, or 1–2 primary photos) → **Procedural `Three-BVH-CSG` + `CSM` Path** (build from scratch matched to photo proportions).
3. **Both 3D Model + Reference Photos** → **Hybrid Path** (use the `.glb`/`.gltf` mesh for exterior/wheels while using photos to tune CSM paint/trim, LEDs, camera framing, or add procedural internals for Exploded/X-Ray).
4. **Text Brief Only / Web Reference Search** → Research reference photos/dimensions via Firecrawl MCP or design from archetype benchmarks.

### 1B. Produce the Approval Blueprint (Tailored to Chosen Path)
- **If a `.glb`/`.gltf` file is provided (Path 1 or Hybrid):**
  1. Place the asset under `public/models/vehicles/<vehicle-id>/` and inspect its scene graph (mesh names, material names, bounding box, Draco compression, wheel node naming, and whether internal parts exist).
  2. Present a concise **3D Asset Rigging Blueprint** showing: normalized dimensions (`m` & `ft`), front-axis alignment (`+Z`), detected wheel nodes (`FL`, `FR`, `RL`, `RR`) & radii, detected paintable materials (`paintMaterials[]`), LED/glass materials, Rapier `colliders[]`, and `capabilities` (e.g., whether `explodedView` uses real model sub-groups, hybrid procedural internals, or is set `false`).
- **If building procedurally from Reference Photos (Path 2 or 4):**
  1. Inspect the photo(s) closely and present the complete **Vehicle Engineering Blueprint**:
     - Overall **length, width, height** in **both meters (`m`) and feet (`ft`)**, wheelbase, overhangs, and front/rear track widths.
     - **Wheels & axles:** count, staggered/square diameters & widths (`frontWheelR`, `rearWheelR`), spoke pattern, brake calipers.
     - **Cabin/greenhouse shape** & silhouette profile.
     - **Every visible exterior component** (headlights, DRLs, taillights, bumpers, splitters, skirts, mirrors, racks, antennas, spoilers, vents, exhausts/thrusters).
     - **Color & material palette with exact HEX codes**.
     - **Estimated unseen components explicitly tagged `[ASSUMPTION]`** (hidden angles & internal drivetrain/frame/battery/suspension).
     - **ASCII Side-View & Top-View Orthographic Sketches** so the user can visually verify proportions before 3D construction.

**Pause for user confirmation** on the blueprint before implementing (unless the user explicitly asked to proceed immediately).

---

## Phase 2 — Realistic PBR Material Sourcing via Firecrawl MCP (Poly Haven & ambientCG)

Rather than faking every surface with flat colors or hand-coding complex weave/rubber/metal micro-textures from scratch, source authentic **CC0 photorealistic PBR texture sets** using the **Firecrawl MCP** (`firecrawl_search` / `firecrawl_scrape`) from **Poly Haven** (`polyhaven.com`) and **ambientCG** (`ambientcg.com`) — see [pbr-sourcing-firecrawl.md](./references/pbr-sourcing-firecrawl.md) for the exact queries and texture-wiring pattern:

- **High-value automotive PBR textures to fetch (1K–2K max for laptop performance):**
  - Carbon fiber weave / forged carbon (splitters, skirts, monocoque, aero wing)
  - Rubber / tire tread pattern (tires)
  - Brushed metal / titanium / machined aluminum (exhausts, brake discs, rims, subframes)
  - Perforated leather / Alcantara / dark fabric (cockpit seats & dash)
- **Local Storage & Offline Safety:** Download verified CC0 maps into `public/textures/vehicles/<vehicle-id>/` and load from `/textures/vehicles/<vehicle-id>/...` (never hotlink remote CDN URLs at runtime!).
- **Graceful Fallback:** If Firecrawl MCP is unavailable, blocked, or offline, fall back cleanly to CAR STUDIO's procedural GLSL shaders in [`src/materials/carShaders.js`](../../../src/materials/carShaders.js) and note the fallback clearly.
- **Keep Paintable Body Panels Dynamic:** Always keep the primary painted exterior panels on `createCsmBodyPaintMaterial(defaultHex)` (optionally enhanced with subtle micro-flake normal/roughness) and register them in `assembly.paintMaterials[]` so the HSV `PaintWheelPopover` recolors **only** the body paint!

---

## Phase 3 — Full 7-Library AAA Stack Integration

Every vehicle module must harmonize cleanly with CAR STUDIO's entire 7-library rendering & physics stack (keep total geometry budget laptop-friendly: `~25k–80k` triangles):

| Library | Mandatory Role in Vehicle Modules |
| :--- | :--- |
| **`three-bvh-csg`** | Carve watertight recessed wheel wells, side intakes, hood vents, and diffuser tunnels into lofted body hulls (`Brush`, `Evaluator`, `SUBTRACTION`). Never fake wheel arches with floating black stickers. |
| **`three-custom-shader-material`** | Drive metallic clearcoat body paint (`createCsmBodyPaintMaterial`), obsidian canopy glass, titanium heat-tinted nozzles, and matte composite trim (combinable with Poly Haven / ambientCG normal & roughness maps). |
| **`@react-three/drei`** | Ensure `camera.presets`, `orbitTarget`, `minDistance/maxDistance` frame the vehicle cleanly for `<OrbitControls>` & `<MeshReflectorMaterial>`; use stage-adaptive `<Environment>` reflections and `<Html>` 3D callouts in Exploded View. |
| **`three.quarks`** | If the vehicle has thrusters, afterburners, or exhaust plumes (`capabilities.thrusters: true`), provide exact chassis-local `thrusters.offsets: [[x, y, z], ...]`. `TireParticles` automatically attaches to all 4 `assembly.wheels`. |
| **`@react-three/rapier`** | Supply accurate multi-box `physics.colliders: [{ args, position }, ...]` matching the chassis lower tub, cabin greenhouse, and aero wing/bed so dynamic stage props (cones, barrels, crates) bounce off the vehicle realistically. |
| **`@react-three/postprocessing`** | Make headlights, DRLs, side markers, and rear brake LED bars pop via `emissiveIntensity: 3.5–5.5` + `toneMapped: false` (triggers selective `Bloom`). Expose `assembly.tailLedMat` so braking flares tail lights smoothly. |
| **`n8ao`** | Enable `castShadow = true` and `receiveShadow = true` on exterior panels, wheels, and recessed bays, with clean outward normals (`toCreasedNormals`) so half-res `N8AO` grounds the vehicle into the floor and deepens panel gaps. |

---

## Phase 4 — Non-Negotiable Coordinate & Assembly Contract

Every vehicle **MUST** obey [`src/vehicles/contract.js`](../../../src/vehicles/contract.js):

| Invariant | Required Value |
| :--- | :--- |
| Scale | `1 unit = 1 meter` |
| Orientation | `+Z = Front`, `-Z = Rear`, `+Y = Up`, `+X = Driver Left`, `-X = Driver Right` |
| Ground Contact | At rest (`heaveY = 0`), tire bottoms rest cleanly on `Y = 0` (`wheel.baseY === wheel.radius`) |
| Single Source of Truth | Export `<VEHICLE>_SPEC` from `index.js`; import it inside the builder |
| Wheel Hierarchy | `group` → `steerPivot` (at `[baseX, baseY, baseZ]`, holds **non-rotating** brake caliper) → `spinGroup` (holds tire, rim, spokes, rotor) |
| Sprung Mass | `group` → `chassisGroup` (receives `heaveY`, `pitch`, `roll`) |
| Exploded & X-Ray Parts | Return semantic `assembly.parts` (`bodyGroup`, `cabGroup`, `engineGroup`, `frameGroup`, `batteryGroup`, `engineInternalGroup`, `frontAxleGroup`, `rearAxleGroup`, `suspensionGroups`, `cabInteriorGroup`); tag glowing X-Ray cables with `mesh.userData.xrayRole = 'cable'` |
| GPU Disposal | Attach `dispose: () => disposeVehicleAssembly(assembly)`. **NEVER** dispose `ViewModeController`-owned shared materials |
| Lazy Code-Splitting | Load the builder dynamically via `async loadBuilder() { const mod = await import('./buildExterior.js'); return mod.buildMyVehicle; }` |

---

## Phase 5 — Scaffolding & Registration

Create `src/vehicles/<vehicle-id>/`:
```text
src/vehicles/<vehicle-id>/
├── index.js            # VehicleDefinition (SPEC, capabilities, physics, colliders, camera, lights, thrusters, exploded, legends, loadBuilder)
├── buildExterior.js    # Procedural CSG/CSM hull, glass, lights, aero, wheels (or GLB adapter)
└── buildInternals.js   # Optional internal frame, drivetrain, battery/engine, axles, suspension & cockpit
```
Register the vehicle by importing and appending it to `VEHICLE_REGISTRY` in [`src/vehicles/registry.js`](../../../src/vehicles/registry.js). Do **not** edit core studio controllers.

---

## Phase 6 — Verification & Quality Gate

1. **Production Build & Lazy Chunk Check:** Run `npm run build` and verify exit code `0` plus a dedicated lazy chunk for the new vehicle builder.
2. **Visual & Engineering Audit:**
   - [ ] Proportions, silhouette, lighting signatures, and colors match the approved Phase 1 blueprint & reference photos across `Hero 3/4`, `Front 3/4`, `Side`, `Rear`, `Rear 3/4`, and `Top`.
   - [ ] Tires rest cleanly on `Y = 0`; front wheels steer via `steerPivot` without rotating brake calipers; `spinGroup` rolls smoothly.
   - [ ] `PaintWheelPopover` recolors only `paintMaterials` cleanly; `Showcase` / `Wireframe` / `X-Ray` transitions and Exploded View (`~2s` smooth separation + readable callouts + legend) work cleanly with zero console errors.
   - [ ] Switching vehicles in any view mode disposes all geometries, materials, and downloaded textures cleanly without corrupting shared `ViewModeController` materials.
   - [ ] Smooth frame rate on standard laptops (`25k–80k` tris, 1K–2K textures max).
3. **Mandatory Changelog Entry:** Append a clear entry to [`docs/CHANGELOG.md`](../../../docs/CHANGELOG.md) noting the new vehicle, specs, capabilities, any CC0 textures sourced (with Poly Haven / ambientCG asset IDs), and files added.
