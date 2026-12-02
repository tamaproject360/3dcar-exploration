# Class-A Automotive Craftsmanship Guide

Best-practice sculpting, shading, and engineering techniques distilled from CAR STUDIO's `electric-hypercar` reference implementation ([src/vehicles/electric-hypercar/buildExterior.js](../../../../src/vehicles/electric-hypercar/buildExterior.js)).

---

## 1. Class-A Hull Sculpting Without Wavy Artifacts

- **Use Fritsch-Carlson Monotone Cubic Splines** (never Catmull-Rom or high-degree polynomials) for longitudinal side profiles (`shoulderY(z)`, `roofY(z)`, `sillY(z)`, `halfWidth(z)`). Monotone splines guarantee zero overshoot or ripples between control points.
- **Loft clean multi-station cross-sections** along `Z` (`+Z` nose -> `-Z` tail), ensuring every station has consistent loop winding so normals point cleanly outward.
- **Apply `toCreasedNormals(geometry, creaseAngle)`** (`three/examples/jsm/utils/BufferGeometryUtils.js`) to get razor-sharp automotive character lines alongside silky smooth curved fenders.
- **Use `three-bvh-csg` (`Brush`, `Evaluator`, `SUBTRACTION`)** to carve crisp recessed wheel wells, side air intakes, and diffuser bays into watertight hull geometry — never float flat black rectangles on top of solid sides to fake wheel arches.

---

## 2. Automotive Material Hierarchy (`src/materials/carShaders.js` + CC0 PBR Maps)

Separate materials clearly so the car reads as a photorealistic physical object under studio Lightformers and outdoor Drive Stages. Whenever Firecrawl MCP is available, enhance trim/interior/tire/metal materials with `1K` CC0 PBR maps from Poly Haven or ambientCG (see [pbr-sourcing-firecrawl.md](./pbr-sourcing-firecrawl.md)):

1. **Body Paint (`createCsmBodyPaintMaterial(baseHex)`):**
   - Put ONLY the painted exterior panels in `assembly.paintMaterials`.
   - Never assign this material to glass, rubber, brake rotors, or matte aero trim, so `PaintWheelPopover` changes only the car's paint.
2. **Obsidian Canopy Glass (`createCsmCanopyGlassMaterial()`):**
   - Low roughness (`0.03`), high clearcoat (`1.0`), Fresnel reflection lift.
3. **Carbon Fiber & Matte Aero Trim (`createCsmMatteCompositeMaterial()` or CC0 Carbon PBR):**
   - Used for splitters, rocker skirts, diffuser vanes, fender liners, and mirrors.
4. **Metals, Tires & Lighting:**
   - Titanium/brushed metal (`createCsmTitaniumNozzleMaterial()` or CC0 brushed-metal PBR) for exhausts, brake rotors, and caliper accents.
   - Tire rubber with subtle tread/rubber roughness variation (CC0 rubber PBR or sculpted tread grooves).
   - LED headlights & tail bars: `MeshStandardMaterial` with `emissiveIntensity: 3.5–5.5` and `toneMapped: false` so `@react-three/postprocessing` `Bloom` produces crisp optical light bars.
   - Store the brake light material in `assembly.tailLedMat` so `DriveController` smoothly flares it during braking.
5. **7-Library Harmony (`CSG` · `CSM` · `Drei` · `Quarks` · `Rapier` · `Postprocessing` · `N8AO`):**
   - Keep meshes watertight with `castShadow = true` and `receiveShadow = true` so `N8AO` grounds tires and panel seams cleanly.
   - Match `physics.colliders` tightly to the lower chassis, cabin, and rear wing so `@react-three/rapier` stage props collide accurately without invisible offsets.
   - Align `thrusters.offsets` directly with rear nozzle/exhaust tips when `capabilities.thrusters` is `true` so `three.quarks` plumes originate cleanly from the metal openings.

---

## 3. Wheel & Brake Assembly Rigging

Never put the brake caliper inside `spinGroup`! Follow this exact hierarchy for all 4 wheels (`FL`, `FR`, `RL`, `RR`):

```text
assembly.group (world X, Z, heading)
└── steerPivot (positioned at [baseX, baseY, baseZ], receives wheelY bounce & front steer rotation.y)
    ├── brakeCaliper + caliperAccent  (stays fixed during rolling, turns with steering!)
    └── spinGroup (receives rolling rotation.x += speed * dt / radius)
        ├── sculpted tire sidewall + tread grooves
        ├── deep rim barrel + outer lip ring
        ├── multi-spoke alloy wheel + center lock hub
        └── drilled brake rotor disc
```

- **Check wheel signs:** In `DriveController`, `FL` (`isFront: true, isLeft: true`) is placed at `-frontTrackX` (`x < 0` on right-handed view facing camera), `FR` at `+frontTrackX`, `RL` at `-rearTrackX`, `RR` at `+rearTrackX`, and wheel radius MUST equal `baseY` so tires kiss `Y = 0` cleanly.

---

## 4. Exploded View & X-Ray Design

When `capabilities.explodedView === true`:
- Group meshes semantically into `assembly.parts`:
  - **Exterior (ghosted in X-Ray):** `bodyGroup`, `cabGroup` (+ `wheels`)
  - **Drivetrain & Suspension (vivid orange in X-Ray):** `engineGroup`, `engineInternalGroup`, `suspensionGroups: [{ group, side, isFront }]`
  - **Structural Frame & Axles (blueprint blue in X-Ray):** `frameGroup`, `batteryGroup`, `frontAxleGroup`, `rearAxleGroup`, `cabInteriorGroup`
- Tag high-voltage orange cables or glowing hoses with `mesh.userData.xrayRole = 'cable'` for extra emissive pop in X-Ray mode.
- Keep `exploded.callouts` spatially separated around the exploded silhouette (`anchor` on the actual separated part, angled `elbow`, horizontal `tip`) so labels never collide on screen or in exported PNG screenshots.

---

## 5. GPU Disposal & Memory Guardrails

- Always bind `assembly.dispose = () => disposeVehicleAssembly(assembly)`.
- **CRITICAL:** Never manually call `obj.material.dispose()` on all meshes during cleanup without checking `obj.userData.__origMaterial`. When the user switches vehicles while in `Wireframe` or `X-Ray` mode, `obj.material` points to a shared material owned by `ViewModeController`! `disposeVehicleAssembly()` handles this safely automatically.
- Keep triangle counts reasonable (`~25k–80k` tris total) so `N8AO`, `MeshReflectorMaterial`, and `EdgesGeometry` wireframe generation remain snappy (60 FPS on mid-range laptops).
