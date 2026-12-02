<div align="center">

# 🏎️ CAR STUDIO

**Interactive modular 3D automotive showcase & infinite open-world driving studio built with React 19, Three.js, React Three Fiber, CSG sculpting, custom GLSL automotive shaders, real-time suspension physics, and plugin-based multi-vehicle & multi-stage registries.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](./LICENSE)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![WebGL2](https://img.shields.io/badge/WebGL2-Accelerated-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Rapier Physics](https://img.shields.io/badge/Rapier-Physics-F97316?style=for-the-badge)](https://rapier.rs/)

</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🧩 Modular Vehicle & Stage System](#-modular-vehicle--stage-system)
- [🤖 AI Contributor Skills](#-ai-contributor-skills)
- [🛠️ Tech Stack](#️-tech-stack)
- [🖥️ System Requirements & Browser Specs](#️-system-requirements--browser-specs)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
- [🎮 Controls & Interactions](#-controls--interactions)
- [🏗️ Architecture Overview](#️-architecture-overview)
- [🎵 Audio & Attribution](#-audio--attribution)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✨ Features

- **🧩 Modular Multi-Vehicle Registry (`src/vehicles/`)**
  Extensible plugin-style vehicle registry supporting both procedural Three.js/CSG cars and future `.glb`/`.gltf` models. Each vehicle declares its own specs, physics, colliders, camera presets, thrusters, exploded-view layout, paint targets, and capabilities—with lazy Vite code-splitting and automatic GPU disposal on switch.
- **🔷 Procedural CSG Hypercar Geometry (`4.57 m × 2.04 m × 1.22 m`)**
  Watertight angular wedge hypercar hull sculpted procedurally using `three-bvh-csg` with recessed wheel wells, intakes, obsidian glass canopy, aero rear wing, quad titanium thruster nozzles, and high-detail internal subsystems.
- **🎨 Interactive Metallic Body Paint (HSV Color Wheel)**
  Built-in HiDPI circular **Color Wheel** picker with brightness slider, live hex readout, instant reset to each vehicle's default paint, and customizable presets. Supports both custom GLSL CSM clearcoat shaders and standard Three.js/GLB PBR materials.
- **🏁 Modular Drive Mode Stages (`src/stages/`) — Infinite 360° by Default**
  Choose from 4 built-in lazy-loaded arenas — **Proving Ground** (infinite 360° dark studio test floor with repeating suspension bumps), **Alpine Snow Park** (infinite 360° arctic snowfield with rolling drifts, frosted ice patches, alpine pines & snowfall), **Evergreen Forest** (infinite 360° misty woodland with open glades, hills, boulders & trail lanterns), and **GP Circuit Straight** (dedicated endless floodlit straightway with FIA kerbs & gantries) — or register new stages effortlessly in `src/stages/registry.js`. All open-world stages default to unrestricted 360° infinite terrain unless a constrained track is specifically desired.
- **💥 Animated Exploded View**
  Smooth 2-second kinematic separation into 8 core subsystems (**Body**, **Cab**, **Frame**, **Axles**, **Wheels**, **Suspension**, **Engine**, and **Battery**) with 3D leader-line callout labels and instant reassembly—driven by each vehicle's exploded config.
- **👁️ Multi-Mode Visualization (`Showcase` · `Wireframe` · `X-Ray`)**
  Quick-fade transitions between photorealistic **Showcase**, blueprint-blue **Wireframe**, and translucent **X-Ray** mode highlighting internal drivetrain, high-voltage cabling, and suspension in orange—paired with a live corner **Color Legend**.
- **📸 Clean Studio Screenshot Capture**
  One-click high-resolution PNG snapshot directly from the WebGL canvas (including projected Exploded View callout labels) with shutter audio feedback.
- **🔊 Interactive Automotive Audio Engine (`BGM` & `SFX`)**
  - **BGM**: 136 BPM upbeat hip-hop studio soundtrack toggle.
  - **Drive Engine**: 3-layer seamless-loop recorded sports car engine crossfade (*Idle* + *Maserati V8 Mid* + *High-RPM Scream*) synchronized to a 6-speed sequential gearbox with shift pops.
  - **UI & Action SFX**: Broadcast-grade 48 kHz WAV cues for ignition, camera shutter, mode switches, thrusters, suspension bumps, and exploded-view transitions.
- **🎬 Cinematic Studio Rendering**
  Always-on `N8AO` ambient occlusion, `@react-three/postprocessing` bloom & tone mapping, reflective studio floor (`MeshReflectorMaterial`), and volumetric `three.quarks` rear thruster plumes.

---

## 🧩 Modular Vehicle & Stage System

Adding a new vehicle requires **zero edits** to `App.jsx`, `DriveController`, `ExplodedViewController`, `ViewModeController`, `PhysicsProps`, or `QuarksThrusters`:

1. Create a folder `src/vehicles/<vehicle-id>/` with:
   - `index.js` exporting a `VehicleDefinition` (metadata, `capabilities`, `spec`, `physics`, `camera`, `lights`, `thrusters`, `exploded`, `legends`, and lazy `loadBuilder()`).
   - A builder module returning a standard `VehicleAssembly` (`group`, `chassisGroup`, `wheels`, `paintMaterials`, optional `parts`, `fanRotors`, `tailLedMat`, and `dispose()`).
2. Follow the shared coordinate convention (`1 unit = 1 m`, `+Z = Front`, `-Z = Rear`, `+Y = Up`, tire bottoms resting on `Y = 0`).
3. Register the module in [`src/vehicles/registry.js`](./src/vehicles/registry.js). Once 2+ vehicles are registered, the **Vehicle Selector** pills automatically appear in the top-left HUD and `[` / `]` shortcuts become active.

> **Optional — 3D Modeling with Blender Python (`bpy`):** Besides pure Three.js/CSG code or external `.glb` downloads, you can optionally generate clean subdivision/boolean `.glb` models in Python using [`bpy`](https://pypi.org/project/bpy/) (`5.3.0` on Python `3.13`) to make complex automotive body sculpting easier—see [`scripts/build_mini_car_bpy.py`](./scripts/build_mini_car_bpy.py) as an example.

### Adding a New Drive Stage (`src/stages/`)

1. Create `src/stages/<stage-id>/index.js` exporting a `StageDefinition` (metadata, `boundary: { type: 'infinite', tileSize }` by default — or `box` / `circle` when a dedicated track layout is requested, `atmosphere`, `surface` grip & tire particle tint, `solidObstacles`, `getGroundHeight(x, z)`, and lazy `loadComponent()`).
2. Implement the 3D scene in `src/stages/<stage-id>/<Name>Stage.jsx` using `wrapAroundCenter()` for seamless 360° infinite wrapping and world-space CSM shaders.
3. Register the stage in [`src/stages/registry.js`](./src/stages/registry.js) — it automatically appears in the **Stage Picker** (`G`), live Drive Mode pills, and `,` / `.` cycling shortcuts.

For full schema details and AI agent guidelines, see [`AGENTS.md`](./AGENTS.md) and [`docs/CHANGELOG.md`](./docs/CHANGELOG.md).

---

## 🤖 AI Contributor Skills

To make adding new vehicles and Drive Mode stages fast, consistent, and production-ready for all contributors, this repository ships with **two built-in workspace skills** under `.agents/skills/` (auto-discovered by Google Antigravity and compatible with standard `.agents/skills/` AI coding agents):

| Skill | Path | Purpose |
| :--- | :--- | :--- |
| **`vehicle-builder`** | [`.agents/skills/vehicle-builder/SKILL.md`](./.agents/skills/vehicle-builder/SKILL.md) | End-to-end universal workflow for creating any vehicle archetype (Hypercar, GT Coupe, SUV, Rally, F1, Truck): asks upfront for **`.glb`/`.gltf` 3D models AND/OR Reference Photos** (fast-track GLB adapter so you don't rebuild from scratch, Hybrid, or Procedural `Three-BVH-CSG` + `CSM` via Engineering Spec & ASCII Orthographic Blueprint), sources CC0 PBR textures via **Firecrawl MCP (Poly Haven & ambientCG)**, integrates all 7 AAA libraries, and enforces wheel rigging & GPU disposal safety. |
| **`stage-builder`** | [`.agents/skills/stage-builder/SKILL.md`](./.agents/skills/stage-builder/SKILL.md) | End-to-end universal workflow for creating AAA infinite 360° open-world biomes (or dedicated tracks): asks upfront for **full-stage/prop `.glb`/`.gltf` assets AND/OR Reference Photos** (Full-Stage GLB Adapter, Hybrid Instanced GLB Props in infinite 360°, or Procedural + ASCII Top-Down Tile Layout), sources CC0 PBR textures via **Firecrawl MCP (Poly Haven & ambientCG)** with world-space anti-tiling CSM shaders, integrates all 7 AAA libraries, and enforces `#ifdef USE_INSTANCING` safety & 1:1 `solidObstacles` collisions. |

> **Tip for Contributors:** Simply prompt your AI agent with *"Use the `vehicle-builder` skill to add an off-road 4x4 SUV"* or *"Use the `stage-builder` skill to create an infinite Desert Dunes stage"* — the skill will automatically load all contracts, starter templates, and quality gates.

---

## 🛠️ Tech Stack

| Category | Library / Tool | Version | Purpose |
| :--- | :--- | :---: | :--- |
| **UI & Framework** | `react`, `react-dom` | `^19.3.1` | Reactive HUD, controls, and application state |
| **Build Tool** | `vite`, `@vitejs/plugin-react` | `^8.4.0` | Fast HMR dev server & ESNext code-split production bundler |
| **3D Engine** | `three`, `@react-three/fiber` | `^0.187.0` / `^9.8.2` | Core WebGL2 rendering & declarative scene graph |
| **Scene Helpers** | `@react-three/drei` | `^10.7.9` | Studio lighting, `Environment`, `OrbitControls`, `MeshReflectorMaterial` |
| **CSG & BVH** | `three-bvh-csg`, `three-mesh-bvh` | `^0.0.19` / `^0.10.0` | Boolean sculpting for body shell, wheel wells, and pedestal |
| **Custom Shaders** | `three-custom-shader-material` | `^6.4.0` | Physically-based automotive metallic clearcoat & carbon shaders |
| **Post-Processing** | `@react-three/postprocessing`, `n8ao`, `postprocessing` | `^3.2.2` / `^2.1.0` | Real-time N8AO ambient occlusion, bloom, and vignette |
| **Physics** | `@react-three/rapier` | `^2.2.0` | WASM rigid-body physics world integration |
| **Particles** | `three.quarks` | `^0.18.0` | GPU-friendly rear thruster embers & tire smoke/sparks |
| **Path Tracing** | `three-gpu-pathtracer` | `^0.0.28` | Hardware-accelerated progressive path-tracing module |

---

## 🖥️ System Requirements & Browser Specs

Because **CAR STUDIO** renders real-time **WebGL2** PBR scenes with custom GLSL shaders (`three-custom-shader-material`), planar studio floor reflections (`MeshReflectorMaterial`), half-res `N8AO` ambient occlusion, `Bloom`, WASM rigid-body physics (`@react-three/rapier`), and GPU particle batches (`three.quarks`), smooth 60 FPS performance depends primarily on the **client PC's GPU and browser hardware acceleration**.

### 1. Client PC / Workstation Hardware

| Component | Minimum (Playable 30–45 FPS @ 1080p) | Recommended (Smooth 60 FPS @ 1080p–1440p) |
| :--- | :--- | :--- |
| **CPU** | 4-core modern CPU (Intel Core i5-8th Gen / AMD Ryzen 5 3500U / Apple M1) | 6+ core CPU (Intel Core i5/i7-12th Gen+ / AMD Ryzen 5/7 5600+ / Apple M2 Pro+) |
| **GPU** | Modern Integrated GPU with **WebGL2** (Intel Iris Xe / AMD Radeon Vega 8 / Apple M1) — **2 GB+ VRAM** | Dedicated GPU (NVIDIA GTX 1660 / RTX 3050+ / AMD RX 6600+ / Apple M2/M3 Pro/Max) — **4–8 GB+ VRAM** |
| **RAM** | 8 GB System RAM | 16 GB+ System RAM (especially for Vite dev HMR + CSG initialization) |
| **Display** | 1280×720 or 1920×1080 (DPR clamped to `1.5` in `Canvas`) | 1920×1080 or 2560×1440 @ 60 Hz+ |
| **OS** | Windows 10/11, macOS 13+, or Linux with up-to-date Vulkan/OpenGL/Metal GPU drivers | Windows 11 / macOS 14+ / Linux with latest vendor GPU drivers |

### 2. Supported Browsers & Mandatory Settings

| Browser | Minimum Version | Notes |
| :--- | :---: | :--- |
| **Google Chrome** *(Recommended)* | `115+` | Best WebGL2 + WASM + AudioContext performance (ANGLE D3D11/Metal backend) |
| **Microsoft Edge** | `115+` | Chromium-based; identical WebGL2 performance to Chrome |
| **Mozilla Firefox** | `115+` | Full WebGL2 & WASM support |
| **Safari (macOS)** | `17+` | Full WebGL2 & Metal acceleration on Apple Silicon |

> **⚠️ Important Performance Check (If the app feels heavy / laggy):**
> 1. **Enable Browser Hardware Acceleration:** In Chrome/Edge go to `chrome://settings/system` → enable **"Use graphics acceleration when available"** and restart the browser. Without it, the browser falls back to CPU software rendering (*SwiftShader*), which drops FPS to `< 5 FPS`.
> 2. **Force Dedicated GPU on Dual-GPU Laptops:** In Windows *Settings → System → Display → Graphics*, assign your browser (`chrome.exe` / `msedge.exe`) to **High Performance (dGPU)** rather than Power Saving iGPU, and keep laptops plugged into AC power.
> 3. **Browser Window Resolution:** On 4K displays (`3840×2160`), shrinking the window to ~1080p significantly cuts `N8AO` & `Bloom` pixel fill-rate cost.

### 3. Dev Server & Production Hosting Specs

- **Local Development (`npm run dev`):** Node.js `>= 18.x` (recommended `20+ LTS`), npm `>= 9.x`, ~512 MB–1 GB free RAM for Vite HMR & bundling.
- **Production Hosting (`npm run build` → `dist/`):** All 3D rendering, shaders, physics, and audio execute **100% client-side in the user's browser**. The server **does NOT need a GPU** — any standard static CDN/web server (Vercel, Netlify, Cloudflare Pages, GitHub Pages, or Nginx on a `1 vCPU / 512 MB RAM` VPS) can serve `dist/` effortlessly with gzip/brotli compression enabled.

---

## 📁 Project Structure

```text
3dcar-exploration-main/
├── .agents/
│   └── skills/
│       ├── vehicle-builder/             # Universal AI skill + templates for adding new vehicles
│       └── stage-builder/               # Universal AI skill + templates for adding new Drive Stages
├── AGENTS.md                            # AI agent instructions & modular vehicle/stage contracts
├── docs/
│   └── CHANGELOG.md                     # Running log of architectural & feature changes
├── public/
│   └── audio/
│       ├── bgm-hiphop-trap.mp3          # 136 BPM studio BGM
│       ├── engine-idle-raw.mp3          # Sports car idle sample
│       ├── engine-maserati-raw.mp3      # Mid-RPM V8 sample
│       ├── engine-rev-raw.mp3           # High-RPM scream sample
│       └── sfx-*.wav                    # 48 kHz UI, ignition, thruster & bump SFX
├── src/
│   ├── vehicles/
│   │   ├── contract.js                  # Shared coordinate spec, paint/dispose/physics helpers
│   │   ├── registry.js                  # Central VEHICLE_REGISTRY for multi-car selection
│   │   └── electric-hypercar/
│   │       ├── index.js                 # VehicleDefinition (metadata, specs, camera, exploded, lazy loader)
│   │       ├── buildExterior.js         # Procedural CSG exterior body, wing & wheels
│   │       └── buildInternals.js        # Internal chassis, battery, motor, axles & suspension
│   ├── stages/
│   │   ├── contract.js                  # Infinite wrapPeriodic/wrapAroundCenter math, atmosphere/surface resolvers & containment
│   │   ├── registry.js                  # Central STAGE_REGISTRY for multi-stage Drive Mode selection
│   │   ├── proving-ground/              # Infinite 360° dark studio suspension test floor
│   │   ├── circuit-straight/            # Dedicated floodlit GP straightway with FIA kerbs & endless loopZ
│   │   ├── snow-tundra/                 # Infinite 360° Alpine Snow Park with drifts, pines & snowfall
│   │   └── forest-pass/                 # Infinite 360° Evergreen Forest misty woodland arena
│   ├── audio/
│   │   └── soundEngine.js               # Web Audio API mixer, 6-speed gearbox & crossfade loops
│   ├── components/
│   │   ├── VehicleSelector.jsx          # Auto-rendered HUD vehicle switcher (2+ vehicles)
│   │   ├── StageSelector.jsx            # StageSelectorPills (Drive HUD) & StagePickerPopover (G)
│   │   ├── StageWeatherQuarks.jsx       # GPU-batched three.quarks weather (snow, forest fireflies, dust)
│   │   ├── DriveStageRenderer.jsx       # React.lazy code-split renderer for the active Drive Stage
│   │   ├── CsgPedestal.jsx              # CSG-sculpted studio display pedestal
│   │   ├── DriveController.jsx          # Vehicle- & stage-agnostic suspension, steering & chase camera
│   │   ├── ExplodedViewController.jsx   # Config-driven exploded kinematics & 3D leader-line labels
│   │   ├── PaintWheelPopover.jsx        # HiDPI circular HSV color wheel & presets UI
│   │   ├── PathTracerEngine.jsx         # GPU path-tracing integration
│   │   ├── PhysicsProps.jsx             # Rapier physics floor & dynamic vehicle colliders
│   │   ├── PostEffects.jsx              # N8AO, Bloom & studio post-processing stack
│   │   ├── QuarksThrusters.jsx          # Config-driven rear thruster particle emitter
│   │   ├── TireParticles.jsx            # Stage-aware tire mist / snow spray / dust emitter
│   │   └── ViewModeController.jsx       # Showcase / Wireframe / X-Ray material switcher
│   ├── materials/
│   │   ├── stageShaders.js              # World-space CSM GLSL terrain, snow, ice, forest, foliage & Aurora sky shaders
│   │   └── carShaders.js                # CSM automotive paint, carbon & glass shaders
│   ├── App.jsx                          # Main R3F Canvas, VehicleStage, camera rig & HUD layout
│   ├── index.css                        # Glassmorphic HUD, VehicleSelector & Color Wheel styles
│   └── main.jsx                         # React 19 entry point
├── index.html                           # Vite HTML entry
├── package.json                         # Dependencies & npm scripts
├── vite.config.js                       # Vite & Rapier WASM configuration
├── LICENSE                              # MIT License
└── README.md                            # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `>= 18.x` (recommended `20+`)
- **npm** `>= 9.x`
- Modern browser with **WebGL2** hardware acceleration enabled (Chrome, Edge, Firefox, or Safari)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/tamaproject360/3dcar-exploration.git
cd 3dcar-exploration

# 2. Install dependencies
npm install
```

### Development Server

```bash
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in your browser.

### Production Build & Preview

```bash
# Build optimized production bundle to dist/
npm run build

# Preview the production build locally
npm run preview
```

### Optional: 3D Asset Generation with Blender Python (`bpy`)

If you want to sculpt or regenerate `.glb` vehicle models procedurally with Blender's subdivision, shrinkwrap, and boolean tools (optional—not required to run the React web app):

- **Requirement:** Python `3.13` (`bpy==5.3.0` on PyPI requires `==3.13.*`)
- **Install:** `pip install bpy` (or `uv pip install bpy`) in a Python `3.13` environment
- **Run example:**

```bash
# Using the project .venv or global Python 3.13
.venv\Scripts\python.exe scripts/build_mini_car_bpy.py
# or
py -3.13 scripts/build_mini_car_bpy.py
```

---

## 🎮 Controls & Interactions

### 🖱️ Studio Camera

| Input | Action |
| :--- | :--- |
| **Left-Click + Drag** | Orbit camera around the active vehicle |
| **Scroll Wheel** | Smooth zoom in / out |
| **Camera Presets** | `HERO 3/4`, `FRONT 3/4`, `SIDE`, `REAR`, `REAR 3/4`, `TOP`, `AUTO TURN` |

### ⌨️ Drive Mode

| Key | Action |
| :--- | :--- |
| `W` / `↑` | Accelerate (6-speed sequential shifting) |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer left |
| `D` / `→` | Steer right |
| `Space` | Handbrake |
| `R` | Reset car position |
| `X` / `ESC` | Exit Drive Mode |

### ⌨️ Global & Full Screen Keyboard Shortcuts

All studio controls remain accessible via keyboard shortcuts even in distraction-free **Full Screen** mode (`F`).

| Shortcut | Action |
| :--- | :--- |
| `F` | Toggle **Full Screen** (hides all HUD & toolbars) |
| `ESC` | Exit Drive Mode / close modal / exit Full Screen |
| `[` / `]` | Switch between registered vehicles *(when 2+ vehicles are registered)* |
| `G` | Open / close **Drive Stage Picker** |
| `,` / `.` | Cycle **Drive Stages** live (`Proving Ground` · `Circuit` · `Snow Park` · `Forest`) |
| `D` | Enter **Drive Mode** |
| `X` | Exit **Drive Mode** |
| `E` | Toggle **Exploded View** *(when supported by active vehicle)* |
| `1` / `2` / `3` | Switch to **Showcase** / **Wireframe** / **X-Ray** |
| `V` | Cycle view modes (`Showcase → Wireframe → X-Ray`) |
| `C` or `4`–`9` | Cycle or jump to camera presets |
| `O` | Toggle **Auto Turn** |
| `T` | Toggle **Thrusters** *(when supported by active vehicle)* |
| `P` | Open / close **Paint Color Wheel** *(when supported by active vehicle)* |
| `L` | Toggle **Showcase Legend** |
| `S` / `K` | Capture **PNG Screenshot** (`K` also works while driving) |
| `M` / `N` | Toggle **BGM** / **SFX** |
| `H` / `?` | Show / hide **Keyboard Shortcuts** overlay |

### 🎛️ HUD Toolbar

| Control | Function |
| :--- | :--- |
| **VEHICLE SELECTOR** | Switch registered vehicles *(auto-appears when 2+ vehicles are registered)* |
| **SHOWCASE / WIREFRAME / X-RAY** | Switch visual inspection mode with smooth fade |
| **DRIVE** | Enter / exit playable proving-ground Drive Mode |
| **STAGE** | Open Drive Stage Picker popover (or use live top-left stage pills while driving) |
| **EXPLODED VIEW** | Toggle animated subsystem breakdown with 3D callout labels |
| **THRUSTERS** | Toggle rear thruster flame & ember particle system |
| **PAINT** | Open circular HSV Color Wheel to recolor body paint materials |
| **SCREENSHOT** | Download a clean PNG capture (includes Exploded View labels) |
| **BGM / SFX** | Toggle studio background music and interactive sound effects |
| **LEGEND** | Show / hide the corner color legend |
| **FULL SCREEN** | Enter clean HUD-free Full Screen mode |

---

## 🏗️ Architecture Overview

```mermaid
flowchart LR
    R["vehicles/registry.js<br/>VEHICLE_REGISTRY"] --> V["Active VehicleDefinition<br/>(specs, physics, camera, exploded)"]
    S["stages/registry.js<br/>STAGE_REGISTRY"] --> ST["Active StageDefinition<br/>(terrain, atmosphere, grip, boundary)"]
    ST -->|React.lazy Chunk| DR["DriveStageRenderer<br/>Proving Ground / Circuit / Snow / Forest"]
    V -->|Lazy Dynamic Import| B["Vehicle Module Builder<br/>(CSG / Procedural / GLB)"]
    D["carShaders.js<br/>CSM Metallic & Carbon"] --> B
    B --> C["VehicleAssembly<br/>(contract.js + GPU dispose)"]
    C --> E["ViewModeController<br/>Showcase / Wireframe / X-Ray"]
    C --> F["ExplodedViewController<br/>Config-Driven Kinematics + Labels"]
    C --> G["DriveController<br/>4-Wheel Physics & Chase Camera"]
    ST -->|getGroundHeight & Surface Grip| G
    ST -->|Tire Spray Color & Intensity| TP["TireParticles"]
    C --> TP
    C --> P["PhysicsProps & QuarksThrusters<br/>Dynamic Colliders & Nozzles"]
    H["PaintWheelPopover<br/>HSV Color Wheel"] -->|applyVehiclePaintColor| C
    G -->|RPM, Gear, Bumps| I["soundEngine.js<br/>Web Audio Mixer"]
    E --> J["PostEffects.jsx<br/>N8AO + Bloom + ToneMap"]
```

---

## 🎵 Audio & Attribution

- **BGM**: *"Hip Hop Trap Beat 2"* by Auditone Music Library (sourced via Openverse, `CC BY-NC-SA`).
- **Engine Loops**: Real recorded sports-car audio samples processed into seamless equal-power crossfaded Web Audio buffers.
- **UI & Action SFX**: Custom 48 kHz WAV cues stored in [`public/audio/`](./public/audio/).

> **Note:** Source code in this repository is licensed under the MIT License; third-party audio assets retain their respective original licenses as noted above.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Before making changes, check [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) and [`AGENTS.md`](./AGENTS.md).

1. Fork the repository
2. Create your feature branch (`git checkout -b feat/new-vehicle`)
3. Commit your changes (`git commit -m "feat: add new modular vehicle"`)
4. Push to the branch (`git push origin feat/new-vehicle`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.
