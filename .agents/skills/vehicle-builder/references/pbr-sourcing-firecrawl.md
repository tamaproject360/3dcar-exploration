# Sourcing Realistic CC0 PBR Materials via Firecrawl MCP (Poly Haven & ambientCG)

Companion reference for `vehicle-builder` in **CAR STUDIO**.
Both **Poly Haven** (`https://polyhaven.com`) and **ambientCG** (`https://ambientcg.com`) publish photorealistic PBR texture sets under the **CC0 Public Domain** license (free for personal and commercial projects with zero licensing risk).

---

## 1. Recommended Material Targets by Vehicle Part

| Vehicle Surface | Poly Haven / ambientCG Search Keywords | Target Resolution | Maps to Fetch |
| :--- | :--- | :---: | :--- |
| **Carbon Fiber / Aero Trim** | `"carbon fiber"` / `"fabric_pattern"` / `"woven"` | `1K` | `diff/color`, `nor_gl/normal`, `rough` |
| **Tire Rubber & Tread** | `"rubber"` / `"tire"` / `"asphalt"` (micro-grain) | `1K` | `diff/color`, `nor_gl/normal`, `rough` |
| **Brushed Titanium / Aluminum** | `"brushed metal"` / `"metal_plate"` / `"scratched metal"` | `1K` | `diff/color`, `nor_gl/normal`, `rough`, `metal` |
| **Brake Rotor Disc** | `"circular brushed metal"` / `"cast iron"` | `1K` | `nor_gl/normal`, `rough` |
| **Cockpit Leather / Alcantara** | `"leather"` / `"perforated leather"` / `"suede"` | `1K` | `diff/color`, `nor_gl/normal`, `rough` |
| **Body Paint Metallic Flake** | Keep `createCsmBodyPaintMaterial()` primary; optionally add subtle `1K` micro-normal | `1K` | `nor_gl/normal` (low `normalScale: 0.08`) |

> **Laptop Performance Rule:** Always choose **`1K` (1024×1024)** JPEG/PNG maps (at most `2K` for hero materials). Never commit `4K` or `8K` EXR/PNG textures — they bloat VRAM and tank FPS on standard laptops.

---

## 2. Step-by-Step Firecrawl MCP Sourcing Workflow

1. **Discover CC0 Assets with `firecrawl_search`:**
   - Search Poly Haven textures:
     `query: "site:polyhaven.com/a/ brushed metal OR carbon OR leather OR rubber"`
   - Search ambientCG PBR materials:
     `query: "site:ambientcg.com/view metal OR leather OR fabric OR rubber"`
2. **Inspect Asset Page & Download Links with `firecrawl_scrape`:**
   - Scrape the chosen asset page (e.g., `https://polyhaven.com/a/<asset_id>` or `https://ambientcg.com/view?id=<AssetID>`) — or query Poly Haven's public JSON metadata endpoint `https://api.polyhaven.com/files/<asset_id>` via `firecrawl_scrape` to get direct `1k` `jpg`/`png` URLs for `Diffuse`, `nor_gl` (OpenGL normal map — Three.js uses **OpenGL** Y+ normals, NOT DirectX `nor_dx`!), `Rough`, `ao`, and `metal`.
3. **Download Locally into `public/textures/`:**
   - Save downloaded maps inside:
     `public/textures/vehicles/<vehicle-id>/<material-name>/`
     (e.g., `color.jpg`, `normal.jpg`, `roughness.jpg`, `metalness.jpg`, `ao.jpg`).
   - **Never** hotlink external URLs at runtime in `TextureLoader.load()` so offline builds, CORS, and reliability never break.
4. **Record Attribution / Asset IDs:**
   - Log the Poly Haven / ambientCG asset IDs (CC0) in the vehicle's `index.js` comment and `docs/CHANGELOG.md`.
5. **Graceful Offline Fallback:**
   - If Firecrawl MCP is unavailable, blocked, or offline, skip texture downloads and rely cleanly on `src/materials/carShaders.js` procedural CSM shaders.

---

## 3. Wiring Fetched PBR Maps into Three.js & `CustomShaderMaterial`

Always configure color space, repeat wrapping, anisotropy, and disposal cleanly:

```js
import * as THREE from 'three';

function loadPbrMap(loader, url, { isColor = false, repeat = [2, 2] } = {}) {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

export function createCarbonFiberPbrMaterial() {
  const loader = new THREE.TextureLoader();
  const base = '/textures/vehicles/my-car/carbon';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#20242c'),
    map: loadPbrMap(loader, `${base}/color.jpg`, { isColor: true, repeat: [4, 4] }),
    normalMap: loadPbrMap(loader, `${base}/normal.jpg`, { repeat: [4, 4] }),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: loadPbrMap(loader, `${base}/roughness.jpg`, { repeat: [4, 4] }),
    metalness: 0.25,
    roughness: 0.42,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.35,
  });
}
```

### Critical Technical Rules
- **OpenGL Normals Only (`nor_gl` / `NormalGL`):** Three.js expects OpenGL-convention normals. If only a DirectX normal map (`NormalDX`) is available, negate the Y component of `normalScale` (`new THREE.Vector2(0.5, -0.5)`).
- **Color Space:** Set `THREE.SRGBColorSpace` **only** on `map` (albedo/diffuse). Keep `normalMap`, `roughnessMap`, `metalnessMap`, and `aoMap` in linear `THREE.NoColorSpace`.
- **UV Coordinates Required:** Any procedural geometry using PBR image maps must have valid `uv` attributes (and `uv1` if using `aoMap`).
- **Automatic GPU Cleanup:** `disposeVehicleAssembly()` in `src/vehicles/contract.js` automatically detects and disposes every `isTexture` property on vehicle-owned materials when switching vehicles!
