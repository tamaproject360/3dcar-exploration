# Changelog

All notable changes to **CAR STUDIO** are documented in this file.
AI agents and contributors should read this file at the start of every session to understand the latest architecture and context.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased]

### Added
- **Optional Blender Python (`bpy 5.3.0`) Workflow Documentation & `.venv` Gitignore (`AGENTS.md`, `README.md`, `.gitignore`):**
  - Added `.venv/` to [`.gitignore`](../.gitignore) for contributors who generate `.glb` assets locally with Python `3.13` + `bpy`.
  - Documented portable, cross-platform `bpy` (Python `3.13`) interpreter resolution (`.venv\Scripts\python.exe` / `.venv/bin/python` and `py -3.13` / `python3.13`) in [`AGENTS.md`](../AGENTS.md).
  - Added optional Blender Python (`bpy`) `.glb` modeling guidance and setup commands to [`README.md`](../README.md).

### Removed
- **Legacy Prototype (`hypercar-standalone.html`):**
  - Deleted unused `hypercar-standalone.html` and removed its legacy references from [`README.md`](../README.md) and [`AGENTS.md`](../AGENTS.md).
- **Mini Car (`scripts/build_mini_car_bpy.py`, `src/vehicles/mini-car/`, `public/models/vehicles/mini-car/mini_car.glb`):**
  - Modeled the complete exterior and internal EV architecture in **Blender Python (`bpy 5.3.0`)** using pure-quad topology, **Catmull-Clark Subdivision Surfaces (`SUBSURF` level 2)** with supporting control loops (zero N-gon star pinching), **Shrinkwrap** flush glazing & door panel shut-line seams, exact boolean recessed wheel arches (`R = 0.316 m`), angled-top trapezoidal headlight & rear corner lamp pockets, rounded-end stadium lower door recess, pear-shaped lower-hip-to-beltline tumblehome, dropped B-pillar & rear-quarter U-cutout, painted silver outer front/rear bumper cheeks framing the black lower bumpers, hollow stacked LED headlight rings, smooth curved windshield-to-roof header, crisp rear C-pillars with integrated flush roof spoiler, beveled blade mirrors, clean badge-free front fascia, and deep-dish polished-lip 12-spoke 8-lug wheels (`public/models/vehicles/mini-car/mini_car.glb`).
  - [`src/vehicles/mini-car/index.js`](../src/vehicles/mini-car/index.js): `2.974 m × 1.505 m × 1.580 m` (`2.010 m` wheelbase, `R = 0.300 m` wheels) Micro-EV specification, **Pristine Silver (`#c8ccd0`)** default metallic body paint with two-tone gloss black greenhouse (`0x080a0d`), 7 paint presets, nimble urban EV Drive Mode physics & dual-box Rapier colliders, 6 vehicle-framed camera presets, 8-part Exploded View offsets & callouts, and lazy Vite code-splitting (`loadBuilder()`).
  - [`src/vehicles/mini-car/buildExterior.js`](../src/vehicles/mini-car/buildExterior.js): `GLTFLoader` adapter upgrading GLB meshes to `three-custom-shader-material` metallic clearcoat silver body paint (`paintMaterials[]`) and gloss obsidian canopy glass, selective-Bloom full-width U-wrapped DRL, dual stacked front projector headlights, amber corner markers, 7 lower grille silver blocks, B-pillar vertical chrome door handles, flush crimson rear LED lightbar & dual corner taillights (`tailLedMat`), 4 deep-dish 12-spoke alloy wheels rigged into `steerPivot -> spinGroup` with non-rotating brake calipers, plus internal unibody frame, underfloor LFP battery pack & orange HV cables (`xrayRole = 'cable'`), RWD e-motor, coilover struts, and RHD cabin interior for `Wireframe`, `X-Ray`, and `Exploded View`.
  - Registered `miniCarVehicle` in [`src/vehicles/registry.js`](../src/vehicles/registry.js) (`3` registered vehicles total).
  - **CC0 PBR Textures (Firecrawl MCP → Poly Haven):** Downloaded 1K maps locally into `public/textures/vehicles/mini-car/` for brushed metal rims/rotors (`metal_plate`: `diff`, `nor_gl`, `rough`, `metal`) and tire/trim micro-grain (`rubberized_track`: `nor_gl`, `rough`).
- **3D Floating Island Stage Carousel Popup (`src/components/StageFloatingIslands.jsx`, `src/components/StageCarouselModal.jsx`):**
  - Built 4 lightweight procedural 3D Floating Island dioramas matching each registered Drive Stage (plus a modular fallback for future stages):
    1. **Proving Ground:** Dark anodized asphalt disc with metric grid, glowing red-orange suspension bumps/humps, architectural softbox arches, and orange safety cones.
    2. **GP Circuit Straight:** Floodlit GP tarmac straightway with red/white FIA rumble kerbs, overhead 5-light race starting gantry, stadium floodlight towers, and covered grandstand.
    3. **Alpine Snow Park:** Snow-covered floating island with glacial cyan underside & translucent ice lake, snowdrifts, snow-capped pines, craggy peaks, waypoint beacons, and aurora ribbon.
    4. **Evergreen Forest:** Lush mossy green floating island with warm earthy rock underside, central moss-covered stone arch, standing slate monoliths, evergreen pines, miniature pond, wildflowers, and warm trail lanterns.
  - Clicking **Drive** (or pressing `D` / `G` / Stage button) from Studio Mode now opens the **3D Floating Island Stage Carousel** popup with the stage title floating directly above the hovering, slowly rotating 3D island, smooth horizontal 3D carousel slide arrows (`←` / `→`), pagination dots, and direct **click-on-floating-island** confirmation to launch Drive Mode on the chosen arena.
- **TransJakarta BRT 12m City Bus (`src/vehicles/transjakarta-bus/`):**
  - Created and registered the second modular vehicle in [`src/vehicles/registry.js`](../src/vehicles/registry.js) (automatically activating the top-left `VehicleSelector` HUD and `[` / `]` keyboard cycling).
  - [`src/vehicles/transjakarta-bus/index.js`](../src/vehicles/transjakarta-bus/index.js): `11.80 m × 2.50 m × 3.42 m` BRT single-deck city bus specification (`6.00 m` wheelbase, `R = 0.52 m` 22.5" commercial wheels), custom TransJakarta Royal Blue (`#274990`) paint presets, heavy-bus Drive Mode physics & chase cam, multi-box Rapier colliders, 6 bus-framed camera presets, 8-part Exploded View offsets & callouts, and lazy Vite code-splitting (`loadBuilder()`).
  - [`src/vehicles/transjakarta-bus/buildExterior.js`](../src/vehicles/transjakarta-bus/buildExterior.js): Procedural `Three-BVH-CSG` recessed wheel wells, `CSM` metallic clearcoat TransJakarta Royal Blue body (clean rear flank & fascia with zero third-party ad wrap), crisp white front-mid livery with procedural `transjakarta` canvas decal, asymmetric matte-black front mask, glowing amber `1 BLOK M - KOTA` LED route display, yellow RI public-transport license plates, dual rabbit-ear mirrors, bilateral high-floor BRT double sliding doors, dark-tinted rear side & rear windows, white roof HVAC/AC pod, visible safety-yellow passenger handrails/straps/partitions, blue passenger seats, RHD driver cockpit with red safety cabinet, and 4 commercial 10-lug wheels with non-rotating brake calipers.
  - [`src/vehicles/transjakarta-bus/buildInternals.js`](../src/vehicles/transjakarta-bus/buildInternals.js): Internal steel ladder chassis, underfloor energy pack with HV orange cables (`xrayRole = 'cable'`), rear traction drive unit & radiator, heavy front steer & rear portal drive axles, and 4-corner air-spring suspension for X-Ray & Exploded View.
  - **CC0 PBR Textures (Firecrawl MCP → Poly Haven):** Downloaded 1K maps locally into `public/textures/vehicles/transjakarta-bus/` for commercial rims (`metal_plate`: `diff`, `nor_gl`, `rough`, `metal`) and tires (`rubberized_track`: `nor_gl`, `rough`).
- **Contributor Workspace Skills (`.agents/skills/`):**
  - Created [`vehicle-builder`](../.agents/skills/vehicle-builder/SKILL.md) (`SKILL.md` + `references/vehicle-contract-and-templates.md` + `references/automotive-craftsmanship.md` + `references/pbr-sourcing-firecrawl.md`) — universal workflow supporting **`.glb`/`.gltf` 3D Asset Adapter**, **Hybrid (GLB + Photos)**, and **Procedural CSG/CSM** paths; features a mandatory **Asset & Reference Photo Intake → Rigging/Engineering Spec (m & ft, HEX palette, `[ASSUMPTION]` tags) & ASCII Orthographic Blueprint** gate, **Firecrawl MCP → Poly Haven & ambientCG** CC0 PBR texture sourcing (`public/textures/vehicles/`), full 7-library AAA integration (`Three-BVH-CSG`, `CSM`, `Drei`, `Three.quarks`, `Rapier`, `React Postprocessing`, `N8AO`), wheel/caliper rigging, and GPU disposal safety.
  - Created [`stage-builder`](../.agents/skills/stage-builder/SKILL.md) (`SKILL.md` + `references/stage-contract-and-templates.md` + `references/aaa-environment-craft.md` + `references/pbr-sourcing-firecrawl.md`) — universal workflow supporting **Full-Stage `.glb`/`.gltf` Adapter**, **Hybrid Instanced `.glb` Props in Infinite 360°**, and **Procedural Biome** paths (default infinite 360° open-world or explicitly requested tracks); features a mandatory **Asset & Reference Image Intake → Biome Blueprint & ASCII Top-Down Tile Layout** gate, **Firecrawl MCP → Poly Haven & ambientCG** CC0 PBR texture sourcing with world-space anti-tiling CSM shaders (`public/textures/stages/`), full 7-library AAA integration, `#ifdef USE_INSTANCING` safety, and 1:1 `solidObstacles` collisions.
- **System Requirements & Browser Performance Guide (`README.md`):**
  - Added Minimum & Recommended client PC/GPU/RAM specifications, supported browser matrix, Hardware Acceleration / dGPU performance troubleshooting tips, and dev/production hosting server specs (client-side WebGL2 — no server GPU required).
  - Documented both workspace contributor skills in [`README.md`](../README.md) and [`AGENTS.md`](../AGENTS.md).
- **World-Class AAA Stage Visual Upgrade (`three-custom-shader-material`, `@react-three/drei`, `three.quarks`, `@react-three/rapier`, `@react-three/postprocessing` + `n8ao`):**
  - Created [`src/materials/stageShaders.js`](../src/materials/stageShaders.js) with world-space GLSL `three-custom-shader-material` PBR shaders:
    - `createStudioAsphaltCsmMaterial()` (wet-slate aggregate asphalt + glossy puddle roughness + `fwidth` anti-aliased metric grid & glowing crosshairs)
    - `createCircuitTarmacCsmMaterial()` (high-grip GP tarmac with dual rubbered-in racing grooves, damp sheen, and painted track markings)
    - `createAlpineSnowCsmMaterial()` (wind-carved sastrugi snow ripples, cold glacier-blue subsurface shadow tint, and view-dependent crystalline diamond micro-glints)
    - `createGlacialIceCsmMaterial()` (translucent mirror-clearcoat glacial black-ice with procedural hairline fracture cracks)
    - `createForestFloorCsmMaterial()` (mossy woodland earth, pine-needle beds, damp rainwater sheen, and animated dappled canopy sunlight)
    - `createFoliageCsmMaterial()` (instanced vertex wind-sway animation, inner-to-tip gradient shading, automatic snow accumulation on upward boughs, and Fresnel rim backlighting)
    - `createMossyRockCsmMaterial()` (granite noise with automatic top-face moss or snow cap)
    - `createAtmosphericSkyMaterial()` (procedural horizon-to-zenith sky domes with animated **Aurora Borealis** ribbons) & `createLightBeamMaterial()` (soft additive volumetric light cones)
  - Created [`src/stages/geometryBuilders.js`](../src/stages/geometryBuilders.js) providing sculpted procedural 3D nature assets (`buildSculptedConiferGeometries` 6-tier scalloped drooping boughs + flared bark trunks, `buildCraggyBoulderGeometry`, `buildMountainRangeRingGeometry` 360° horizon mountain peaks, and `buildUndergrowthGeometry`).
  - Created [`src/components/StageWeatherQuarks.jsx`](../src/components/StageWeatherQuarks.jsx) for GPU-batched `three.quarks` atmospheric weather following the car (`snow`, `forest`, `circuit`, `studio`).
  - Upgraded [`src/components/PhysicsProps.jsx`](../src/components/PhysicsProps.jsx) with knockable per-stage `@react-three/rapier` dynamic rigid bodies (studio safety cones & crash barrels, FIA track bollards, alpine slalom cones, and woodland timber crates).
  - Upgraded [`src/App.jsx`](../src/App.jsx) with stage-adaptive `@react-three/drei` `<Environment>` Lightformer reflection rigs (reflecting Aurora, forest dusk, or stadium floodlights on vehicle clearcoat paint) and expanded camera `far` plane to `420` for sky domes & distant mountain rings.
  - Upgraded [`src/components/PostEffects.jsx`](../src/components/PostEffects.jsx) with stage-adaptive `N8AO` (`aoRadius`, `intensity`) and `Bloom` / `Vignette` cinematic grading.
  - Upgraded all 4 stages (`ProvingGroundStage`, `CircuitStraightStage`, `SnowTundraStage`, `ForestPassStage`) to use sculpted geometry, CSM shaders, sky domes, `@react-three/drei` `Stars` & `Sparkles`, volumetric light beams, and `StageWeatherQuarks`.

### Changed
- **Edge-Arrow Vehicle Carousel & Smooth 3D Slide Transition (`src/components/VehicleSelector.jsx`, `src/App.jsx`, `src/index.css`):**
  - Replaced the top-left multi-pill `VehicleSelector` bar with a minimal active-vehicle subtitle (`<Vehicle Name> · i / N`) and sleek clickable **Left / Right Edge Carousel Arrows** (with hover target-vehicle tooltips, hidden cleanly in Drive Mode and Full Screen).
  - Upgraded `VehicleStage` in [`src/App.jsx`](../src/App.jsx) with a concurrent camera-aligned horizontal 3D carousel slide (`getCameraHorizontalRight`), smoothly gliding the outgoing vehicle off-screen while sliding the incoming vehicle onto the studio turntable center before GPU-safe disposal (`disposeVehicleAssembly`), synced with `StudioCameraRig` framing and `[` / `]` keyboard shortcuts.
- **Rebranded Project & HUD to `CAR STUDIO`:**
  - Updated top-left HUD title in [`src/App.jsx`](../src/App.jsx), HTML `<title>` in [`index.html`](../index.html), [`README.md`](../README.md), and [`AGENTS.md`](../AGENTS.md) to **CAR STUDIO** to reflect its modular multi-vehicle & multi-stage design.
- **Infinite 360° Open-World Default for Drive Stages (`src/stages/`):**
  - Extended [`src/stages/contract.js`](../src/stages/contract.js) with `boundary: { type: 'infinite', tileSize }` as the default boundary mode, plus `wrapPeriodic()`, `wrapAroundCenter()`, and `buildRadialMoundGeometry()`.
  - Updated [`src/components/DriveStageRenderer.jsx`](../src/components/DriveStageRenderer.jsx) to forward `driveStateRef` to active stages and expanded Rapier static ground collider in [`src/components/PhysicsProps.jsx`](../src/components/PhysicsProps.jsx) to `50,000 × 50,000`.
  - Converted **Proving Ground** (`src/stages/proving-ground/`), **Alpine Snow Park** (`src/stages/snow-tundra/`), and **Evergreen Forest** (`src/stages/forest-pass/`) from bounded tracks/corridors into true **infinite 360° open-world simulator stages** (seamless toroidal prop/terrain wrapping beyond the fog horizon, exact 1:1 periodic `getGroundHeight(x, z)`, and zero boundary walls).
  - Preserved **GP Circuit Straight** (`src/stages/circuit-straight/`) as the dedicated straight-track circuit exception (`box` + `loopZ: true`).
  - Codified the **Default Infinite Open-World Rule** in [`AGENTS.md`](../AGENTS.md) for all future Drive Stages unless a constrained track layout is explicitly requested.

### Added
- **Modular Drive Stage System (`src/stages/`):**
  - Created [`src/stages/contract.js`](../src/stages/contract.js) defining `DEFAULT_STAGE_ATMOSPHERE`, `DEFAULT_STAGE_SURFACE`, `resolveStageAtmosphere()`, `resolveStageSurface()`, `evalRaisedCosineBumps()`, `buildRaisedCosineBumpGeometry()`, `evalRadialMounds()`, and `containVehicleInStage()` (supports both circular arenas and corridor/endless `loopZ` straightways with seamless chase-camera wrap offset).
  - Created [`src/stages/registry.js`](../src/stages/registry.js) as the central `STAGE_REGISTRY` with `DEFAULT_STAGE_ID`, `getStageById()`, and `listStages()`.
  - Built 4 lazy-loaded Drive Mode stages (each emitted as its own Vite chunk):
    1. [`src/stages/proving-ground/`](../src/stages/proving-ground/) — Migrated dark studio suspension arena (circular `R = 88 m`, speed bumps, staggered humps, washboards, rolling hills).
    2. [`src/stages/circuit-straight/`](../src/stages/circuit-straight/) — Floodlit **GP Circuit Straight** (`loopZ: true` endless straightway, instanced FIA red/white rumble kerbs with elevation vibration, overhead race light gantries, floodlight poles, grandstands, high-grip asphalt).
    3. [`src/stages/snow-tundra/`](../src/stages/snow-tundra/) — **Alpine Snow Park** (Arctic twilight atmosphere, frosted ice skidpad, 3D snowdrifts matching `getGroundHeight` 1:1, instanced snow-capped pine trees, alpine slalom poles, animated falling snow particles, low-grip snow physics, and white snow-spray tire particles).
    4. [`src/stages/forest-pass/`](../src/stages/forest-pass/) — **Evergreen Forest Pass** (`loopZ: true` misty mountain woodland road, smooth road crests/undulations, instanced multi-tier pine forest & mossy boulders, timber guardrails, warm trail lanterns, and earthy woodland tire dust).
  - Created [`src/components/DriveStageRenderer.jsx`](../src/components/DriveStageRenderer.jsx) (`React.lazy` cached renderer) and [`src/components/StageSelector.jsx`](../src/components/StageSelector.jsx) (`StageSelectorPills` for live Drive Mode switching + `StagePickerPopover` opened from the bottom HUD toolbar or `G` shortcut).
  - Added `G` (Stage Picker) and `,` / `.` (cycle Drive Stages) keyboard shortcuts.
- **Modular Vehicle Architecture (`src/vehicles/`):**
  - Created [`src/vehicles/contract.js`](../src/vehicles/contract.js) defining `VEHICLE_COORDINATE_SYSTEM`, `DEFAULT_VEHICLE_PHYSICS`, `DEFAULT_VIEW_LEGENDS`, `mergeVehiclePhysics()`, `resolveVehicleLegends()`, `createRadialGlowTexture()`, `applyVehiclePaintColor()` (supports both CSM custom shaders and standard PBR/GLB materials), and GPU-safe `disposeVehicleAssembly()`.
  - Created [`src/vehicles/registry.js`](../src/vehicles/registry.js) as the central `VEHICLE_REGISTRY` with `DEFAULT_VEHICLE_ID`, `getVehicleById()`, and `listVehicles()`.
  - Migrated the existing Electric Wedge Hypercar into the first vehicle module at [`src/vehicles/electric-hypercar/`](../src/vehicles/electric-hypercar/) (`index.js`, `buildExterior.js`, `buildInternals.js`) with Vite dynamic `import()` code-splitting via `loadBuilder()`.
- **Multi-Vehicle HUD Switcher:**
  - Added [`src/components/VehicleSelector.jsx`](../src/components/VehicleSelector.jsx) and glassmorphic pill styles in [`src/index.css`](../src/index.css). Automatically renders in the top-left HUD once 2 or more vehicles are registered in `VEHICLE_REGISTRY`.
  - Added `[` and `]` keyboard shortcuts to cycle between registered vehicles when multiple vehicles exist.
- **Agent & Project Documentation:**
  - Created [`AGENTS.md`](../AGENTS.md) documenting the modular vehicle contract, engineering guardrails, and mandatory rule to check `docs/CHANGELOG.md` at the beginning of every session.
  - Created `docs/CHANGELOG.md` (this file) for ongoing change tracking.

### Changed
- **Stage-Driven Drive Mode, Atmosphere & Particles:**
  - [`src/App.jsx`](../src/App.jsx): Wired `selectedStageId`, `stagePickerOpen`, `DriveStageRenderer`, `StageSelectorPills`, `StagePickerPopover`, stage-adaptive Drive Mode sky/fog/lighting (`resolveStageAtmosphere`), conditional studio floor hiding (`hideStudioFloorInDrive`), and stage-tagged Drive Mode screenshot filenames.
  - [`src/components/DriveController.jsx`](../src/components/DriveController.jsx): Replaced static `trackHeight.js` imports with dynamic `stage.getGroundHeight(x, z)`, `containVehicleInStage()` (including seamless chase-camera `wrappedDeltaZ` teleport for `loopZ` straightways), per-stage surface grip/brake/rolling-resistance modifiers, and automatic reset on live stage switch.
  - [`src/components/TireParticles.jsx`](../src/components/TireParticles.jsx): Tints and scales tire mist/snow spray/woodland dust dynamically from `stage.surface.tireParticles`.
  - [`src/components/PhysicsProps.jsx`](../src/components/PhysicsProps.jsx): Expanded static Rapier ground collider to `420 × 420` to cover extended straightway stages.
- **Refactored Core Studio & Controllers to be Vehicle-Agnostic:**
  - [`src/App.jsx`](../src/App.jsx): Replaced static `HypercarAssembly` with `VehicleStage` (lazy loading, automatic GPU disposal on vehicle switch/unmount, StrictMode-safe cancellation), capability-aware HUD & shortcuts (`explodedView`, `thrusters`, `paintable`, `fanRotors`), dynamic camera presets, floor bounce lights, legends, and vehicle-prefixed screenshot filenames.
  - [`src/components/DriveController.jsx`](../src/components/DriveController.jsx): Reads dimensions, suspension tuning, chase camera framing, handling curves, and brake-light emissive intensity from `vehicle` config instead of hardcoded `SPEC`.
  - [`src/components/ExplodedViewController.jsx`](../src/components/ExplodedViewController.jsx): Reads duration, staggered part offsets, and 3D callouts from `vehicle.exploded`, guards optional parts safely, and disposes leader-line geometries/materials on unmount.
  - [`src/components/ViewModeController.jsx`](../src/components/ViewModeController.jsx): Tracks assembly identity via `assemblyVersion`, safely skips optional missing internal groups, and falls back to `chassisGroup`/`group` for vehicles without full internal sub-groups (e.g., future `.glb` models).
  - [`src/components/QuarksThrusters.jsx`](../src/components/QuarksThrusters.jsx): Accepts dynamic `nozzleOffsets` from `vehicle.thrusters.offsets`, imports `createRadialGlowTexture` from `src/vehicles/contract.js`, and disposes materials cleanly.
  - [`src/components/PhysicsProps.jsx`](../src/components/PhysicsProps.jsx): Generates Rapier `CuboidCollider`s dynamically from `vehicle.physics.colliders`.
  - [`src/components/PaintWheelPopover.jsx`](../src/components/PaintWheelPopover.jsx): Accepts per-vehicle `defaultColor` and `presets`.
- **Documentation:**
  - Updated [`README.md`](../README.md) with the modular vehicle architecture, updated folder structure, Mermaid architecture diagram, vehicle-switching shortcuts, and guide for adding new vehicles.

### Fixed
- **Exit Drive Blank Black Screen (`Uncaught Error: null pointer passed to rust` — `src/App.jsx`, `src/components/PhysicsProps.jsx`, `src/components/DriveController.jsx`):**
  - Fixed a Rapier WASM crash where remounting `<PhysicsProps>` on `driveMode` toggle freed the WASM RigidBody pointer right as `DriveController` reset its kinematic pose on Exit Drive.
  - Keyed `<PhysicsProps>` strictly by `activeVehicle.id` (avoiding unnecessary WASM `<Physics>` teardown on Drive Mode enter/exit), cleared `carBodyRef.current` in `PhysicsProps` unmount cleanup, added `safeSetKinematicPose()` guard in `DriveController.jsx`, and preserved `studioScale` spotlight coordinates on Exit Drive.
- **Toolbar & Contributor Skill Consistency (`src/App.jsx`, `.agents/skills/stage-builder/`, `AGENTS.md`):**
  - Removed the redundant stage picker button from the bottom Studio toolbar (since clicking **Drive** now opens the 3D Floating Island Stage Carousel directly).
  - Updated [`.agents/skills/stage-builder/SKILL.md`](../.agents/skills/stage-builder/SKILL.md), [`stage-contract-and-templates.md`](../.agents/skills/stage-builder/references/stage-contract-and-templates.md), and [`AGENTS.md`](../AGENTS.md) so adding a matching **3D Floating Island diorama** in `src/components/StageFloatingIslands.jsx` is a mandatory workflow step for every future stage.
- **TransJakarta Bus Solid Coachwork, Real BRT Livery & Vehicle-Scale Studio Lighting (`src/vehicles/transjakarta-bus/`, `src/App.jsx`):**
  - Replaced thin-wall CSG subtraction on the lower side panels (which caused missing/degenerate faces around wheel arches) with mathematically exact 2D-extruded `THREE.Shape` side walls (`absarc` wheel arches + BRT door sill), solid opaque underbody belly, enclosed wheelhouse tubs (`buildWheelArchRingGeometry` + inner backing walls), full-arc rubber fender flares reaching `skirtY`, wheel-arch-split rub-rails, `LatheGeometry` contoured 22.5" tires (`R = 0.52 m`), wheelhouse-notched interior cabin floor & raised wheelwell covers, and thick-block `Three-BVH-CSG` recessed front bumper pocket.
  - Built a curved panoramic front windshield (`buildCurvedWindshieldGeometry`) and custom GLSL `three-custom-shader-material` automotive glass shader (`createBusGlassCsmMaterial`) with Fresnel sky/softbox reflections, ceramic frit perimeter border, rubber gasket seals, articulated dual wipers, illuminated RHD cockpit gauges, and cabin ceiling LED strips so the windshield and side glazing read clearly as glossy reflective glass while still showing the interior.
  - Added automatic `studioScale` fog & studio lighting envelope scaling in [`src/App.jsx`](../src/App.jsx) based on `activeVehicle.spec.length` so 12m vehicles are brightly lit from front to rear without being swallowed by the 4.6m car's `fogFar = 22` studio fog (while keeping standard cars at `studioScale = 1.0`).
  - Upgraded TransJakarta livery to match real-world BRT buses: gloss enamel Royal Blue (`#1e54c7`, low metalness `0.22`), pure white front-mid lower panel with `transjakarta — SMART Mobility for Smart City` decal, diagonal blue front swoop, crisp white & sky-cyan V-chevron stripes, rounded coachwork corners/cantrails, darker smoked glossy side glazing, bright 10-lug/8-vent machined commercial rims, and widened camera presets.
- **Instanced Volumetric Light Beam Shader Bug (`src/materials/stageShaders.js`):** Added `#ifdef USE_INSTANCING` (`instanceMatrix`) to `createLightBeamMaterial()` so instanced stadium floodlight cones in **GP Circuit Straight** and lantern glow halos in **Evergreen Forest** render at their actual pole/lantern coordinates instead of stacking at world origin `(0, 0, 0)` on top of the car.
- **Unobstructed Forest Spawn (`src/components/PhysicsProps.jsx`):** Removed distracting wooden crates & cones from the **Evergreen Forest** spawn clearing.
- **Solid Obstacle Collisions Across All Drive Stages (`src/stages/contract.js`, `src/components/DriveController.jsx`, all 4 stages):**
  - Implemented `resolveStageObstacleCollisions()` modeling the rotated car chassis as 3 longitudinal bounding circles (front bumper, center, rear tail) against each stage's shared 1:1 `solidObstacles` array (supporting both bounded tracks and infinite 360° toroidal wrapping).
  - Cars can no longer drive through pine/spruce tree trunks, craggy boulders, timber lantern posts, arctic waypoint beacons, or studio arch pylons — impacts produce hard positional push-out, glancing side deflection, head-on rebound, suspension pitch/roll jolt, and bump SFX.
- Prevented `disposeVehicleAssembly()` from disposing `ViewModeController`-owned shared materials when switching vehicles while in `Wireframe` or `X-Ray` mode.

### Removed
- Moved legacy root files `src/buildHypercar.js` and `src/buildInternals.js` into `src/vehicles/electric-hypercar/buildExterior.js` and `src/vehicles/electric-hypercar/buildInternals.js`.
- Removed legacy single-track `src/components/ProvingGround.jsx` and `src/driving/trackHeight.js` after migrating into `src/stages/proving-ground/` and `src/stages/contract.js`.

---

## [1.0.0] — Initial Baseline

### Added
- Procedural CSG Electric Wedge Hypercar (`4.57 m × 2.04 m × 1.22 m`) with internal monocoque, battery pack, tri-motor drive unit, AWD axles, double-wishbone coilover suspension, and cockpit tub.
- Custom GLSL automotive paint, titanium nozzle, obsidian glass canopy, and matte composite shaders via `three-custom-shader-material`.
- Interactive HiDPI circular HSV `PaintWheelPopover` with live clearcoat uniform updates and 7 motorsport presets.
- Playable Drive Mode with 4-wheel independent spring-damper suspension over 3D Proving Ground speed bumps, Ackermann steering, `three.quarks` tire particles, Rapier physics colliders, and live MPH/gear speedometer HUD.
- Animated 2-second 8-part Exploded View with 3D callout leader lines and PNG screenshot compositing.
- `Showcase`, `Wireframe`, and `X-Ray` visual modes with corner Color Legend and clean Full Screen mode.
- Web Audio API automotive sound engine (BGM, 3-layer seamless sports-car engine crossfade with 6-speed sequential gearbox, and 48 kHz WAV SFX).
