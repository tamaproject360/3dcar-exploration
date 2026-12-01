<div align="center">

# 🏎️ Electric Wedge Hypercar — Cinematic 3D Studio

**Interactive procedural 3D showcase built with React 19, Three.js, React Three Fiber, CSG sculpting, custom GLSL automotive shaders, real-time suspension physics, and an interactive sports-car sound engine.**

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
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
- [🎮 Controls & Interactions](#-controls--interactions)
- [🏗️ Architecture Overview](#️-architecture-overview)
- [🎵 Audio & Attribution](#-audio--attribution)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✨ Features

- **🔷 Procedural CSG Hypercar Geometry (`4.57 m × 2.04 m × 1.22 m`)**
  Watertight angular wedge hypercar hull sculpted procedurally using `three-bvh-csg` with recessed wheel wells, intakes, obsidian glass canopy, aero rear wing, quad titanium thruster nozzles, and high-detail internal subsystems.
- **🎨 Interactive Metallic Body Paint (HSV Color Wheel)**
  Built-in HiDPI circular **Color Wheel** picker with brightness slider, live hex readout, instant reset, and 7 motorsport presets. Dynamically updates the custom GLSL clearcoat shader (`base`, `uHighlightColor`, and `uShadowTint`) **exclusively on the metallic body paint**, leaving the glass canopy, matte-black aero skirts, wheels, titanium nozzles, and LEDs untouched.
- **🏁 Playable Drive Mode & Proving Ground**
  Drive with `WASD` or Arrow keys featuring progressive acceleration, front-wheel steering, independent 4-wheel spring-damper suspension over 3D bumps, real-time `three.quarks` tire particles, chase camera, and a live **MPH speedometer HUD**.
- **💥 Animated Exploded View**
  Smooth 2-second kinematic separation into 8 core subsystems (**Body**, **Cab**, **Frame**, **Axles**, **Wheels**, **Suspension**, **Engine**, and **Battery**) with 3D leader-line callout labels and instant reassembly.
- **👁️ Multi-Mode Visualization (`Showcase` · `Wireframe` · `X-Ray`)**
  Quick-fade transitions between photorealistic **Showcase**, blueprint-blue **Wireframe**, and translucent **X-Ray** mode highlighting internal drivetrain, high-voltage cabling, and suspension in orange—paired with a live corner **Color Legend**.
- **📸 Clean Studio Screenshot Capture**
  One-click high-resolution PNG snapshot directly from the WebGL canvas with shutter audio feedback.
- **🔊 Interactive Automotive Audio Engine (`BGM` & `SFX`)**
  - **BGM**: 136 BPM upbeat hip-hop studio soundtrack toggle.
  - **Drive Engine**: 3-layer seamless-loop recorded sports car engine crossfade (*Idle* + *Maserati V8 Mid* + *High-RPM Scream*) synchronized to a 6-speed sequential gearbox with shift pops.
  - **UI & Action SFX**: Broadcast-grade 48 kHz WAV cues for ignition, camera shutter, mode switches, thrusters, suspension bumps, and exploded-view transitions.
- **🎬 Cinematic Studio Rendering**
  Always-on `N8AO` ambient occlusion, `@react-three/postprocessing` bloom & tone mapping, reflective studio floor (`MeshReflectorMaterial`), and volumetric `three.quarks` rear thruster plumes.

---

## 🛠️ Tech Stack

| Category | Library / Tool | Version | Purpose |
| :--- | :--- | :---: | :--- |
| **UI & Framework** | `react`, `react-dom` | `^19.3.1` | Reactive HUD, controls, and application state |
| **Build Tool** | `vite`, `@vitejs/plugin-react` | `^8.4.0` | Fast HMR dev server & ESNext production bundler |
| **3D Engine** | `three`, `@react-three/fiber` | `^0.187.0` / `^9.8.2` | Core WebGL2 rendering & declarative scene graph |
| **Scene Helpers** | `@react-three/drei` | `^10.7.9` | Studio lighting, `Environment`, `OrbitControls`, `MeshReflectorMaterial` |
| **CSG & BVH** | `three-bvh-csg`, `three-mesh-bvh` | `^0.0.19` / `^0.10.0` | Boolean sculpting for body shell, wheel wells, and pedestal |
| **Custom Shaders** | `three-custom-shader-material` | `^6.4.0` | Physically-based automotive metallic clearcoat & carbon shaders |
| **Post-Processing** | `@react-three/postprocessing`, `n8ao`, `postprocessing` | `^3.2.2` / `^2.1.0` | Real-time N8AO ambient occlusion, bloom, and vignette |
| **Physics** | `@react-three/rapier` | `^2.2.0` | WASM rigid-body physics world integration |
| **Particles** | `three.quarks` | `^0.18.0` | GPU-friendly rear thruster embers & tire smoke/sparks |
| **Path Tracing** | `three-gpu-pathtracer` | `^0.0.28` | Hardware-accelerated progressive path-tracing module |

---

## 📁 Project Structure

```text
3D-COMPONENT/
├── public/
│   └── audio/
│       ├── bgm-hiphop-trap.mp3        # 136 BPM studio BGM
│       ├── engine-idle-raw.mp3        # Sports car idle sample
│       ├── engine-maserati-raw.mp3    # Mid-RPM V8 sample
│       ├── engine-rev-raw.mp3         # High-RPM scream sample
│       └── sfx-*.wav                  # 48 kHz UI, ignition, thruster & bump SFX
├── src/
│   ├── audio/
│   │   └── soundEngine.js             # Web Audio API mixer, 6-speed gearbox & crossfade loops
│   ├── components/
│   │   ├── CsgPedestal.jsx            # CSG-sculpted studio display pedestal
│   │   ├── DriveController.jsx        # 4-wheel suspension, steering & chase camera
│   │   ├── ExplodedViewController.jsx # 2s exploded view kinematics & 3D leader-line labels
│   │   ├── PaintWheelPopover.jsx      # HiDPI circular HSV color wheel & presets UI
│   │   ├── PathTracerEngine.jsx       # GPU path-tracing integration
│   │   ├── PhysicsProps.jsx           # Rapier physics floor & collision world
│   │   ├── PostEffects.jsx            # N8AO, Bloom & studio post-processing stack
│   │   ├── ProvingGround.jsx          # 3D test track with speed bumps & lane markings
│   │   ├── QuarksThrusters.jsx        # Rear thruster particle emitter
│   │   ├── TireParticles.jsx          # Drive-mode tire trail particle emitter
│   │   └── ViewModeController.jsx     # Showcase / Wireframe / X-Ray material switcher
│   ├── driving/
│   │   └── trackHeight.js             # Analytical heightmap & surface normal evaluator
│   ├── materials/
│   │   └── carShaders.js              # CSM automotive paint, carbon & glass shaders
│   ├── App.jsx                        # Main R3F Canvas, camera presets & HUD layout
│   ├── buildHypercar.js               # Procedural CSG exterior body, wing & wheels
│   ├── buildInternals.js              # Internal chassis, battery, motor, axles & suspension
│   ├── index.css                      # Glassmorphic HUD & Color Wheel styles
│   └── main.jsx                       # React 19 entry point
├── hypercar-standalone.html           # Legacy single-file CDN prototype
├── index.html                         # Vite HTML entry
├── package.json                       # Dependencies & npm scripts
├── vite.config.js                     # Vite & Rapier WASM configuration
├── LICENSE                            # MIT License
└── README.md                          # Project documentation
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

---

## 🎮 Controls & Interactions

### 🖱️ Studio Camera

| Input | Action |
| :--- | :--- |
| **Left-Click + Drag** | Orbit camera around the hypercar |
| **Scroll Wheel** | Smooth zoom in / out |
| **Right-Click + Drag** | Pan camera |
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
| `D` | Enter **Drive Mode** |
| `X` | Exit **Drive Mode** |
| `E` | Toggle **Exploded View** |
| `1` / `2` / `3` | Switch to **Showcase** / **Wireframe** / **X-Ray** |
| `V` | Cycle view modes (`Showcase → Wireframe → X-Ray`) |
| `C` or `4`–`9` | Cycle or jump to camera presets |
| `O` | Toggle **Auto Turn** |
| `T` | Toggle **Thrusters** |
| `P` | Open / close **Paint Color Wheel** |
| `L` | Toggle **Showcase Legend** |
| `S` / `K` | Capture **PNG Screenshot** (`K` also works while driving) |
| `M` / `N` | Toggle **BGM** / **SFX** |
| `H` / `?` | Show / hide **Keyboard Shortcuts** overlay |

### 🎛️ HUD Toolbar

| Control | Function |
| :--- | :--- |
| **SHOWCASE / WIREFRAME / X-RAY** | Switch visual inspection mode with smooth fade |
| **DRIVE** | Enter / exit playable proving-ground Drive Mode |
| **EXPLODED VIEW** | Toggle 2-second 8-part kinematic breakdown with callout labels |
| **THRUSTERS** | Toggle rear thruster flame & ember particle system |
| **PAINT** | Open circular HSV Color Wheel to recolor the metallic body shell |
| **SCREENSHOT** | Download a clean PNG capture (includes Exploded View labels) |
| **BGM / SFX** | Toggle studio background music and interactive sound effects |
| **LEGEND** | Show / hide the corner color legend |
| **FULL SCREEN** | Enter clean HUD-free Full Screen mode |

---

## 🏗️ Architecture Overview

```mermaid
flowchart LR
    A[buildHypercar.js<br/>CSG Hull & Aero] --> C[Car Assembly]
    B[buildInternals.js<br/>Drivetrain & Suspension] --> C
    D[carShaders.js<br/>CSM Metallic & Carbon] --> C
    C --> E[ViewModeController<br/>Showcase / Wireframe / X-Ray]
    C --> F[ExplodedViewController<br/>8-Part Kinematics + Labels]
    C --> G[DriveController<br/>4-Wheel Physics & Camera]
    H[PaintWheelPopover<br/>HSV Color Wheel] -->|Live Uniform Update| D
    G -->|RPM, Gear, Bumps| I[soundEngine.js<br/>Web Audio Mixer]
    E --> J[PostEffects.jsx<br/>N8AO + Bloom + ToneMap]
```

---

## 🎵 Audio & Attribution

- **BGM**: *"Hip Hop Trap Beat 2"* by Auditone Music Library (sourced via Openverse, `CC BY-NC-SA`).
- **Engine Loops**: Real recorded sports-car audio samples processed into seamless equal-power crossfaded Web Audio buffers.
- **UI & Action SFX**: Custom 48 kHz WAV cues stored in [`public/audio/`](./public/audio/).

> **Note:** Source code in this repository is licensed under the MIT License; third-party audio assets retain their respective original licenses as noted above.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m "feat: add amazing feature"`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.
