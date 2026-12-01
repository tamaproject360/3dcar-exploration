import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';

/**
 * Silky anodized satin metallic silver paint using THREE-CustomShaderMaterial.
 * Smooth analytical Fresnel sheen + subtle studio clearcoat gradient (zero gritty noise).
 */
export function createCsmBodyPaintMaterial(baseHex = 0xc8ccd0) {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color(baseHex),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.45,
    uniforms: {
      uHighlightColor: { value: new THREE.Color(0xedf1f6) },
      uShadowTint: { value: new THREE.Color(0x8c949e) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vCarWorldPos;
      varying vec3 vCarWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vCarWorldPos = wp.xyz;
        vCarWorldNormal = normalize(mat3(modelMatrix) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHighlightColor;
      uniform vec3 uShadowTint;
      varying vec3 vCarWorldPos;
      varying vec3 vCarWorldNormal;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vCarWorldPos);
        vec3 n = normalize(vCarWorldNormal);
        float ndotv = clamp(dot(n, viewDir), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.8);

        // Smooth automotive satin tonal falloff from sky-facing facets to lower rocker
        float upFactor = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 baseCol = csm_DiffuseColor.rgb;
        vec3 graded = mix(uShadowTint, baseCol, 0.48 + 0.52 * upFactor);
        graded = mix(graded, uHighlightColor, fresnel * 0.45);

        // Subtle longitudinal anisotropic satin sheen along car body length
        float aniso = sin(vCarWorldPos.z * 2.4 + n.y * 2.0) * 0.015;
        graded += vec3(aniso);

        csm_DiffuseColor = vec4(graded, 1.0);
        csm_Roughness = clamp(0.24 - fresnel * 0.08, 0.14, 0.28);
      }
    `,
  });
}

/**
 * Dynamically updates ONLY the metallic silver CSM body paint material to any chosen color,
 * automatically deriving realistic metallic highlight sheen & deep shadow base tint.
 */
export function updateCsmBodyPaintColor(mat, hexColor) {
  if (!mat) return;
  const base = new THREE.Color(hexColor);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);

  const highlight = new THREE.Color().setHSL(
    hsl.h,
    Math.min(1, hsl.s * 0.72),
    Math.min(0.96, hsl.l + 0.24)
  );
  const shadow = new THREE.Color().setHSL(
    hsl.h,
    Math.min(1, hsl.s * 1.12),
    Math.max(0.05, hsl.l * 0.44)
  );

  mat.color.copy(base);
  if (mat.uniforms?.uHighlightColor) {
    mat.uniforms.uHighlightColor.value.copy(highlight);
  }
  if (mat.uniforms?.uShadowTint) {
    mat.uniforms.uShadowTint.value.copy(shadow);
  }
}

/**
 * Brushed heat-tinted titanium-bronze shader for rear & vertical thruster nozzles.
 */
export function createCsmTitaniumNozzleMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshStandardMaterial,
    color: new THREE.Color(0x8f7b62),
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.45,
    uniforms: {
      uHeatGold: { value: new THREE.Color(0xc5a170) },
      uHeatBlue: { value: new THREE.Color(0x4a5e7c) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHeatGold;
      uniform vec3 uHeatBlue;
      varying vec3 vLocalPos;
      void main() {
        float t = clamp(length(vLocalPos.xz) * 6.5 + abs(vLocalPos.y) * 2.8, 0.0, 1.0);
        vec3 col = mix(csm_DiffuseColor.rgb, uHeatGold, smoothstep(0.2, 0.72, t) * 0.55);
        col = mix(col, uHeatBlue, smoothstep(0.72, 1.0, t) * 0.26);
        csm_DiffuseColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Deep piano-black obsidian panoramic canopy glass with crisp grazing reflection.
 */
export function createCsmCanopyGlassMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color(0x040507),
    metalness: 0.12,
    roughness: 0.03,
    ior: 1.54,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.9,
    vertexShader: /* glsl */ `
      varying vec3 vGlassWorldPos;
      varying vec3 vGlassNormal;
      void main() {
        vGlassWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vGlassNormal = normalize(mat3(modelMatrix) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vGlassWorldPos;
      varying vec3 vGlassNormal;
      void main() {
        vec3 v = normalize(cameraPosition - vGlassWorldPos);
        float fresnel = pow(1.0 - clamp(dot(normalize(vGlassNormal), v), 0.0, 1.0), 3.4);
        // Deep jet-black glass matching the reference studio renders
        vec3 col = mix(vec3(0.012, 0.014, 0.018), vec3(0.065, 0.072, 0.085), fresnel);
        csm_DiffuseColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Refined matte dark charcoal composite shader for lower skirts, splitter & diffuser bay.
 */
export function createCsmMatteCompositeMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshStandardMaterial,
    color: new THREE.Color(0x14161a),
    metalness: 0.24,
    roughness: 0.54,
    envMapIntensity: 0.9,
    vertexShader: /* glsl */ `
      varying vec3 vCompNormal;
      void main() {
        vCompNormal = normalize(mat3(modelMatrix) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vCompNormal;
      void main() {
        float lift = clamp(vCompNormal.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = csm_DiffuseColor.rgb * (0.85 + lift * 0.28);
        csm_DiffuseColor = vec4(col, 1.0);
      }
    `,
  });
}
