# Sourcing Realistic CC0 Stage PBR Textures via Firecrawl MCP (Poly Haven & ambientCG)

Companion reference for `stage-builder` in **CAR STUDIO**.
Use **Firecrawl MCP** (`firecrawl_search`, `firecrawl_scrape`) to fetch verified **CC0 Public Domain** PBR maps from **Poly Haven** (`https://polyhaven.com`) and **ambientCG** (`https://ambientcg.com`), then sample them in **world space** inside `three-custom-shader-material` so infinite 360° ground planes never slide!

---

## 1. Recommended Biome Texture Targets (`1K` Max for Laptop 60 FPS)

| Biome / Surface | Poly Haven / ambientCG Search Keywords | Maps to Fetch |
| :--- | :--- | :--- |
| **Desert Sand Dunes** | `"sand"` / `"desert_sand"` / `"sand_ripples"` | `diff/color`, `nor_gl/normal`, `rough` |
| **Asphalt / Wet Tarmac** | `"asphalt"` / `"road_asphalt"` / `"wet_asphalt"` | `diff/color`, `nor_gl/normal`, `rough` |
| **Alpine Snow / Ice** | `"snow"` / `"ice"` / `"snow_02"` | `diff/color`, `nor_gl/normal`, `rough` |
| **Forest Ground / Moss** | `"forest_ground"` / `"forest_leaves"` / `"moss"` | `diff/color`, `nor_gl/normal`, `rough` |
| **Rock / Canyon / Basalt** | `"rock"` / `"cliff_rock"` / `"basalt"` / `"gravel"` | `diff/color`, `nor_gl/normal`, `rough` |
| **Tree Bark & Timber** | `"bark"` / `"pine_bark"` / `"wood_planks"` | `diff/color`, `nor_gl/normal`, `rough` |

---

## 2. Step-by-Step Firecrawl MCP Workflow

1. **Search CC0 Assets (`firecrawl_search`):**
   - Poly Haven: `query: "site:polyhaven.com/a/ desert sand OR rock OR forest ground OR asphalt"`
   - ambientCG: `query: "site:ambientcg.com/view sand OR snow OR rock OR bark OR asphalt"`
2. **Fetch Direct `1K` Map URLs (`firecrawl_scrape`):**
   - Scrape the chosen asset page (or `https://api.polyhaven.com/files/<asset_id>`) to obtain `1k` `jpg` URLs for `Diffuse`, `nor_gl` (OpenGL normal map!), and `Rough`.
3. **Save Locally in `public/textures/stages/<stage-id>/`:**
   - Download maps locally (e.g., `public/textures/stages/desert-dunes/sand-color.jpg`, `sand-normal.jpg`, `sand-rough.jpg`).
   - Load via relative URL `/textures/stages/<stage-id>/...` — never hotlink remote URLs at runtime.
4. **Offline Fallback:** If Firecrawl MCP is unavailable or blocked, fall back cleanly to pure world-space procedural GLSL in `src/materials/stageShaders.js`.

---

## 3. World-Space Anti-Tiling CSM Ground Shader Pattern (Zero Sliding!)

Standard Three.js UV sampling (`vUv`) slides with the vehicle when an infinite ground plane follows `(cx, cz)`. Instead, sample your downloaded CC0 `RepeatWrapping` textures using **world-space `vStageWorldPos.xz`** inside `CustomShaderMaterial`, blending two rotated scales to eliminate visible tiling patterns:

```js
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';

function loadTileTexture(loader, url, isColor = false) {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

export function createWorldSpaceTexturedGroundCsm(basePath, tileMeters = 8.0) {
  const loader = new THREE.TextureLoader();
  const colorTex = loadTileTexture(loader, `${basePath}/color.jpg`, true);
  const roughTex = loadTileTexture(loader, `${basePath}/roughness.jpg`, false);

  const mat = new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#ffffff'),
    metalness: 0.04,
    roughness: 0.82,
    uniforms: {
      uColorMap: { value: colorTex },
      uRoughMap: { value: roughTex },
      uTileScale: { value: 1.0 / tileMeters },
    },
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uColorMap;
      uniform sampler2D uRoughMap;
      uniform float uTileScale;
      varying vec3 vStageWorldPos;

      void main() {
        vec2 uvA = vStageWorldPos.xz * uTileScale;
        // Second rotated octave breaks up macro tiling across vast infinite terrain
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        vec2 uvB = (rot * vStageWorldPos.xz) * (uTileScale * 0.37);

        vec3 colA = texture2D(uColorMap, uvA).rgb;
        vec3 colB = texture2D(uColorMap, uvB).rgb;
        float rA = texture2D(uRoughMap, uvA).r;
        float rB = texture2D(uRoughMap, uvB).r;

        vec3 col = mix(colA, colB, 0.35);
        csm_DiffuseColor = vec4(col, 1.0);
        csm_Roughness = clamp(mix(rA, rB, 0.35), 0.14, 0.94);
      }
    `,
  });

  // Expose helper so stage useEffect cleanup disposes textures + material together
  const origDispose = mat.dispose.bind(mat);
  mat.dispose = () => {
    colorTex.dispose();
    roughTex.dispose();
    origDispose();
  };
  return mat;
}
```

> **Disposal Reminder:** Always dispose both the `CustomShaderMaterial` AND every `THREE.Texture` created for the stage inside the stage component's `useEffect` cleanup!
