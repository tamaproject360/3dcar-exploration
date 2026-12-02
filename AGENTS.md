# AGENTS.md — CAR STUDIO AI Coding Agent Guide

> **MANDATORY SESSION STARTUP RULE**
> At the start of **every new session**, you **MUST read [`docs/CHANGELOG.md`](./docs/CHANGELOG.md)** first before planning or editing any files. This gives you up-to-date context on recent architectural changes, newly registered vehicles, fixes, and conventions.
> Whenever you complete a meaningful feature, refactor, or bug fix, **append an entry to [`docs/CHANGELOG.md`](./docs/CHANGELOG.md)** before finishing the task.

---

## 1. Project Overview

**CAR STUDIO** is a React 19 + Vite 8 + Three.js (`@react-three/fiber`) modular automotive 3D showcase and infinite open-world driving simulator featuring:

- Procedural CSG & custom GLSL (`three-custom-shader-material`) automotive rendering
- Multi-mode visualization (`Showcase`, `Wireframe`, `X-Ray`)
- Animated Exploded View with 3D callout leader lines
- Playable Drive Mode with 4-wheel spring-damper suspension (`DriveController`), Rapier colliders (`@react-three/rapier`), `three.quarks` particle emitters, and Web Audio 6-speed gearbox sound engine
- **Modular Vehicle Registry (`src/vehicles/`)** allowing new vehicles (procedural code or `.glb`/`.gltf` models) to be added without editing core studio controllers
- **Modular Drive Stage Registry (`src/stages/`)** allowing new Drive Mode environments (circuits, snowfields, forests, deserts, cities, etc.) to be added without editing core studio controllers

### Commands

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server
npm run build      # Production build (required verification step after edits)
npm run preview    # Preview production build

# Blender Python (bpy 5.3.0 — requires Python 3.13) for optional .glb modeling
.venv\Scripts\python.exe scripts/build_mini_car_bpy.py   # Windows project .venv
.venv/bin/python scripts/build_mini_car_bpy.py           # macOS/Linux project .venv
py -3.13 scripts/build_mini_car_bpy.py                   # Windows global Python 3.13
python3.13 scripts/build_mini_car_bpy.py                 # macOS/Linux global Python 3.13
```

### Blender Python (`bpy`) Interpreter Resolution

Whenever a task requires creating, sculpting, modifying, or exporting 3D `.glb`/`.gltf` models with **Blender Python (`bpy`)**, target a **Python 3.13** interpreter directly (`bpy==5.3.0` on PyPI requires `Python 3.13.*`) rather than defaulting to `python` (which may point to another version without `bpy`):

1. **Project virtual environment (preferred if present):** `.venv\Scripts\python.exe` (Windows) or `.venv/bin/python` (macOS/Linux)
2. **System / global Python 3.13:** `py -3.13` (Windows) or `python3.13` (macOS/Linux)
3. **If `bpy` is not yet installed on the machine:** create a Python 3.13 `.venv` and install from PyPI (`uv venv --python 3.13 .venv && uv pip install --python .venv bpy`, or `python3.13 -m venv .venv` + `pip install bpy`).
4. **Reference Script:** [`scripts/build_mini_car_bpy.py`](./scripts/build_mini_car_bpy.py) (exports `public/models/vehicles/mini-car/mini_car.glb` with Draco & MeshOptimizer bridges).

---

## 2. Repository Structure

```text
3dcar-exploration-main/
├── .agents/
│   └── skills/
│       ├── vehicle-builder/             # Workspace skill: universal workflow for creating new vehicles
│       └── stage-builder/               # Workspace skill: universal workflow for creating AAA Drive Stages
├── AGENTS.md                            # AI agent instructions (this file)
├── README.md                            # Project overview & user guide
├── docs/
│   └── CHANGELOG.md                     # Running log of all changes (READ EVERY SESSION!)
├── public/
│   └── audio/                           # BGM, recorded engine loops, 48 kHz WAV SFX
├── src/
│   ├── vehicles/                        # MODULAR VEHICLE SYSTEM
│   │   ├── contract.js                  # Shared coordinate constants, paint/dispose/physics helpers
│   │   ├── registry.js                  # Central VEHICLE_REGISTRY (register new vehicles here)
│   │   └── electric-hypercar/           # Vehicle #1 (Electric Wedge Hypercar)
│   │       ├── index.js                 # VehicleDefinition (metadata, specs, physics, camera, exploded, loadBuilder)
│   │       ├── buildExterior.js         # Procedural CSG exterior hull, aero, lights & wheels
│   │       └── buildInternals.js        # Internal monocoque frame, battery, motors, axles & suspension
│   ├── stages/                          # MODULAR DRIVE STAGE SYSTEM (Infinite 360° by default)
│   │   ├── contract.js                  # Infinite wrapPeriodic/wrapAroundCenter helpers, atmosphere/surface resolvers & containment
│   │   ├── registry.js                  # Central STAGE_REGISTRY (register new Drive Mode stages here)
│   │   ├── proving-ground/              # Stage #1 (Infinite 360° dark studio suspension floor)
│   │   ├── circuit-straight/            # Stage #2 (Dedicated floodlit GP straightway with FIA kerbs & endless loopZ)
│   │   ├── snow-tundra/                 # Stage #3 (Infinite 360° Alpine Snow Park with drifts, pines, low grip & snowfall)
│   │   └── forest-pass/                 # Stage #4 (Infinite 360° Evergreen Forest with glades, hills, boulders & lanterns)
│   ├── components/
│   │   ├── VehicleSelector.jsx          # Auto-rendered HUD vehicle switcher (shown when 2+ vehicles registered)
│   │   ├── StageSelector.jsx            # StageSelectorPills (Drive HUD) & StagePickerPopover (G shortcut)
│   │   ├── DriveStageRenderer.jsx       # React.lazy code-split renderer for the active Drive Stage
│   │   ├── DriveController.jsx          # Vehicle- & stage-agnostic driving physics, suspension & chase cam
│   │   ├── ExplodedViewController.jsx   # Vehicle-driven exploded kinematics & 3D leader-line callouts
│   │   ├── ViewModeController.jsx       # Showcase / Wireframe / X-Ray material & EdgesGeometry manager
│   │   ├── QuarksThrusters.jsx          # Rear thruster particles driven by vehicle.thrusters.offsets
│   │   ├── TireParticles.jsx            # Per-wheel spray/mist/dust emitter driven by active stage surface
│   │   ├── PhysicsProps.jsx             # Rapier ground + dynamic vehicle colliders
│   │   ├── PaintWheelPopover.jsx        # HiDPI circular HSV paint picker (uses vehicle.defaultPaint & paintPresets)
│   │   ├── PostEffects.jsx              # N8AO, Bloom & Vignette post-processing
│   │   ├── PathTracerEngine.jsx         # Progressive GPU path tracer
│   │   └── CsgPedestal.jsx              # Optional CSG display pedestal
│   ├── materials/
│   │   └── carShaders.js                # CSM metallic clearcoat, titanium, obsidian glass & matte composite shaders
│   ├── audio/
│   │   └── soundEngine.js               # Web Audio API mixer, BGM, 6-speed gearbox & SFX
│   ├── App.jsx                          # Main R3F Canvas, VehicleStage, StudioCameraRig & HUD
│   ├── index.css                        # Glassmorphic HUD, vehicle selector & color wheel styles
│   └── main.jsx                         # React 19 entry point
├── index.html                           # Vite/React entry HTML (DO NOT DELETE)
└── vite.config.js                       # Vite + React + Rapier config
```

---

## 3. Modular Vehicle Contract

All vehicles **MUST** obey the coordinate system and interfaces defined in `src/vehicles/contract.js`.

### Coordinate System Invariants
- **Scale:** `1 unit = 1 meter`
- **Orientation:** `+Z = Front`, `-Z = Rear`, `+Y = Up`, `+X = Driver Left` / `-X = Driver Right`
- **Ground Contact:** At rest (`heaveY = 0`), tire bottoms rest cleanly on `Y = 0` (each wheel hub rests at `baseY = wheel.radius`)

### `VehicleDefinition` (exported from `src/vehicles/<vehicle-id>/index.js`)
| Field | Required | Description |
| :--- | :---: | :--- |
| `id` | Yes | Unique kebab-case slug (used as React key and screenshot filename prefix) |
| `name`, `shortName`, `category`, `subtitle` | Yes | Display labels for HUD title and `VehicleSelector` |
| `defaultPaint`, `paintPresets` | Optional | Initial hex paint color and preset swatches |
| `capabilities` | Yes | `{ explodedView, thrusters, paintable, fanRotors, viewModes }` — HUD & shortcuts adapt automatically |
| `spec` | Yes | Physical dimensions (`length`, `width`, `height`, `wheelbase`, `frontWheelR`, `rearWheelR`, `frontTrackX`, etc.) |
| `physics` | Optional | Handling overrides merged via `mergeVehiclePhysics()` (`maxFwdSpeed`, `accelForce`, `chaseCam`, `colliders[]`) |
| `camera` | Yes | `{ initialPreset, orbitTarget, minDistance, maxDistance, presets, explodedPreset }` |
| `lights` | Optional | `{ rearBounce, frontBounce }` floor reflection bounce light offsets & colors |
| `thrusters` | Optional | `{ offsets: [[x, y, z], ...] }` in chassis local coordinates |
| `exploded` | Optional | `{ duration, offsets, callouts }` for `ExplodedViewController` & PNG label compositing |
| `legends` | Optional | Custom Showcase / Wireframe / X-Ray legends (falls back to `DEFAULT_VIEW_LEGENDS`) |
| `audio` | Optional | `{ engineProfile, tailLightIdleEmissive, tailLightBrakeEmissive }` |
| `loadBuilder()` | Yes | Async function returning `() => VehicleAssembly` (use dynamic `import()` for Vite code-splitting) |

### `VehicleAssembly` (returned by the vehicle builder)
- `id`: string matching `VehicleDefinition.id`
- `group`: root `THREE.Group` (moved in world `x`, `z`, `heading` by `DriveController`)
- `chassisGroup`: sprung `THREE.Group` child of `group` (receives `heaveY`, `pitch`, `roll`)
- `wheels`: array of 4 wheel objects `{ id: 'FL'|'FR'|'RL'|'RR', isFront, isLeft, baseX, baseY, baseZ, radius, width, steerPivot, spinGroup }`
- `paintMaterials`: array of materials updated by `applyVehiclePaintColor()` (supports both CSM shaders and standard Three.js/GLB PBR materials)
- `parts` *(optional)*: `{ bodyGroup, cabGroup, engineGroup, frameGroup, batteryGroup, engineInternalGroup, frontAxleGroup, rearAxleGroup, suspensionGroups, cabInteriorGroup }`
- `fanRotors` *(optional)*: array of `THREE.Object3D` rotated around local Z
- `tailLedMat` *(optional)*: emissive material brightened during braking
- `dispose()`: calls `disposeVehicleAssembly(assembly)`

---

## 4. How to Add a New Vehicle

> **Use Workspace Skill:** Activate [`.agents/skills/vehicle-builder/SKILL.md`](./.agents/skills/vehicle-builder/SKILL.md) whenever creating, porting, or registering a new vehicle. It enforces the **Reference Photo → Engineering Spec & ASCII Orthographic Blueprint** approval gate, CC0 PBR sourcing via **Firecrawl MCP (Poly Haven & ambientCG)**, full 7-library AAA integration (`Three-BVH-CSG`, `CSM`, `Drei`, `Three.quarks`, `Rapier`, `React Postprocessing`, `N8AO`), procedural & `.glb` templates, and verification gates.

1. Create a folder `src/vehicles/<new-vehicle-id>/` containing:
   - `index.js` exporting the `VehicleDefinition` object with `loadBuilder: async () => (await import('./buildVehicle.js')).buildVehicle`.
   - `buildVehicle.js` (either procedural Three.js/CSG geometry **or** a GLTF/GLB loader adapter that maps meshes/wheels into the `VehicleAssembly` contract).
   - *(Optional `bpy` `.glb` authoring)*: If sculpting a `.glb` in Blender Python, write a script under `scripts/` and execute it with the project `.venv` (`.venv\Scripts\python.exe` on Windows, `.venv/bin/python` on macOS/Linux) or system Python 3.13 (`py -3.13` / `python3.13`), outputting to `public/models/vehicles/<new-vehicle-id>/`.
2. Register the vehicle in `src/vehicles/registry.js` by importing and adding it to `VEHICLE_REGISTRY`.
3. Once `VEHICLE_REGISTRY.length > 1`, `VehicleSelector` automatically renders in the top-left HUD and `[` / `]` keyboard shortcuts activate.
4. Run `npm run build` to verify bundling and lazy chunk splitting.
5. Log the addition in `docs/CHANGELOG.md`.

---

## 5. Modular Drive Stage Contract (`src/stages/`)

Every Drive Mode stage **MUST** obey the shared contract in `src/stages/contract.js` and register in `src/stages/registry.js`.

> **DEFAULT INFINITE OPEN-WORLD RULE (MANDATORY FOR NEW STAGES)**
> Because **CAR STUDIO** acts as a free-roam driving simulator, **all new Drive Stages MUST default to `boundary: { type: 'infinite', tileSize }`** (unrestricted 360° open world with toroidal wrapping via `wrapPeriodic()` / `wrapAroundCenter()`, floor & weather following `driveStateRef`, and `frustumCulled={false}` on wrapped `InstancedMesh`es).
> **ONLY** create a constrained track/corridor (`type: 'box'` or `type: 'circle'`, such as `circuit-straight`) when the user/developer explicitly asks for a bounded or straight-line track layout.

### Stage Coordinate Invariants
- Spawn point is `[0, 0, 0]` facing `+Z`; road/ground elevation at `[0, 0]` should be `Y = 0` with a clear spawn area (no trees/obstacles near `(0, 0)`).
- `getGroundHeight(x, z)` is synchronous pure math matching the stage's 3D terrain/bump meshes 1:1 (for infinite stages, wrap `(x, z)` using `wrapPeriodic(x, tileSize)` and `wrapPeriodic(z, tileSize)`).

### `StageDefinition` (exported from `src/stages/<stage-id>/index.js`)
| Field | Required | Description |
| :--- | :---: | :--- |
| `id`, `name`, `shortName`, `category`, `accent`, `description` | Yes | HUD labels, stage picker card metadata, accent dot color, screenshot suffix |
| `hideStudioFloorInDrive` | Optional | Set `true` when the stage renders its own ground at `Y = 0` so the dark reflective studio disc hides during Drive Mode |
| `boundary` | Yes | **Default:** `{ type: 'infinite', tileSize }` (unrestricted 360° open world). Only use `{ type: 'box', minX, maxX, minZ, maxZ, margin, loopZ }` or `{ type: 'circle', radius, margin }` when a constrained track/circuit is explicitly requested. |
| `atmosphere` | Optional | Drive-mode sky `background`, `fogColor`, `fogNear`, `fogFar` (`fogFar` should stay below `tileSize / 2` for invisible infinite wrapping), ambient/hemi/key light overrides (merged via `resolveStageAtmosphere()`) |
| `surface` | Optional | `{ label, gripMultiplier, brakeMultiplier, rollingResistMultiplier, lateralRollMultiplier, tireParticles: { colorStart, colorEnd, intensity } }` |
| `solidObstacles` | Optional | Array of `{ x, z, radius }` shared 1:1 with the stage's visual props (trees, boulders, arch pylons, lanterns, beacons) so `DriveController` enforces solid collisions even in infinite 360° stages |
| `getGroundHeight(x, z)` | Yes | Synchronous height evaluator (meters) used by `DriveController` 4-wheel suspension |
| `loadComponent()` | Yes | Dynamic `() => import('./MyStage.jsx')` for Vite code-splitting via `DriveStageRenderer` |

### How to Add a New Drive Stage

> **Use Workspace Skill:** Activate [`.agents/skills/stage-builder/SKILL.md`](./.agents/skills/stage-builder/SKILL.md) whenever creating or upgrading a Drive Stage. It enforces the **Reference Image → Biome Blueprint & ASCII Tile Layout** gate, CC0 PBR sourcing via **Firecrawl MCP (Poly Haven & ambientCG)** with world-space anti-tiling CSM shaders, full 7-library AAA integration, `#ifdef USE_INSTANCING` safety, and 1:1 `solidObstacles` setup.

1. Create `src/stages/<new-stage-id>/index.js` (exporting `StageDefinition` with `boundary: { type: 'infinite', tileSize }` by default) and `src/stages/<new-stage-id>/<Name>Stage.jsx` (receive `driveStateRef`, follow vehicle with the ground plane, wrap props/mounds with `wrapAroundCenter()`, use `InstancedMesh` with `frustumCulled={false}` for repeated props, and dispose custom geometries in `useEffect` cleanup).
2. Import and append the stage to `STAGE_REGISTRY` in `src/stages/registry.js`.
3. **MANDATORY — Add its 3D Floating Island Diorama** in `src/components/StageFloatingIslands.jsx` (and wire its `case '<stage-id>':` inside `StageFloatingIslandModel`) so the **Drive → 3D Floating Island Stage Carousel** (`StageCarouselModal`) previews the new stage consistently with its floating title and clickable diorama.
4. `StageCarouselModal` (Drive button / `D` / `G`), live `StageSelectorPills` in Drive Mode, `,` / `.` cycling, `DriveController`, `TireParticles`, and Drive Mode atmosphere automatically pick it up.
5. Run `npm run build` to confirm a dedicated lazy chunk is emitted, verify Drive → Floating Island → Drive Mode → Exit Drive works cleanly, and record the addition in `docs/CHANGELOG.md`.

---

## 6. Critical Engineering Guardrails

- **GPU Disposal Safety (`src/vehicles/contract.js`):** When `ViewModeController` switches to Wireframe or X-Ray, it swaps `obj.material` with shared controller-owned materials and stores the vehicle's real material in `obj.userData.__origMaterial`. `disposeVehicleAssembly()` **must never** dispose `ViewModeController`-owned shared materials — only vehicle-owned materials (`__origMaterial` if present, otherwise `obj.material` for non-wire-overlay meshes).
- **ViewMode Synchronization:** `VehicleStage` loads builders asynchronously; `App.jsx` increments `assemblyVersion` when `onReady` fires, and `ViewModeController` depends on `assemblyVersion` so newly mounted vehicles immediately receive the active view mode and hide internal groups in Showcase mode.
- **No Hardcoded Vehicle Assumptions in Core Controllers:** Keep `App.jsx`, `DriveController.jsx`, `ExplodedViewController.jsx`, `ViewModeController.jsx`, `QuarksThrusters.jsx`, and `PhysicsProps.jsx` strictly driven by `activeVehicle` config and `carAssemblyRef.current`.
- **Keep `index.html` intact:** `index.html` is the Vite/React entry point.
