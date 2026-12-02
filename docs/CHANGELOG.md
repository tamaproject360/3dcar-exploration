# Changelog

All notable changes to **CAR STUDIO** are documented in this file.
AI agents and contributors should read this file at the start of every session to understand the latest architecture and context.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased]

### Added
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
