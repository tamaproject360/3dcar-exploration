import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';

/**
 * Shared GLSL noise & procedural surface library (world-space coordinates).
 * Because every stage ground shader evaluates noise in world-space (vWorldPos.xz),
 * infinite ground planes following the car never slide or repeat visibly.
 */
const GLSL_NOISE_CHUNK = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.05 + vec2(13.7, 29.3);
      a *= 0.5;
    }
    return v;
  }
`;

/**
 * 1. PROVING GROUND — Wet-Slate Architectural Studio Asphalt (CSM PBR)
 * Features world-space aggregate grain, wet reflective sheen patches, and crisp
 * fwidth-antialiased metric telemetry grid with glowing intersection crosshairs.
 */
export function createStudioAsphaltCsmMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#10131a'),
    metalness: 0.24,
    roughness: 0.52,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.45,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      varying vec3 vStageWorldPos;

      float gridLine(vec2 coord, float cellSize, float thickness) {
        vec2 g = abs(fract(coord / cellSize - 0.5) - 0.5) / (fwidth(coord / cellSize) + 0.0001);
        float line = min(g.x, g.y);
        return 1.0 - min(line / thickness, 1.0);
      }

      void main() {
        vec2 p = vStageWorldPos.xz;
        float dist = length(cameraPosition.xz - p);
        float distFade = 1.0 - smoothstep(22.0, 92.0, dist);

        // Multi-scale micro-aggregate dark slate grain + wet sheen puddles
        float grain = fbm4(p * 1.45);
        float fine = vnoise(p * 14.0);
        float puddle = smoothstep(0.50, 0.72, fbm3(p * 0.085 + vec2(4.2, -2.7)));

        vec3 baseCol = mix(vec3(0.042, 0.049, 0.064), vec3(0.072, 0.082, 0.104), grain);
        baseCol += (fine - 0.5) * 0.016;
        // Wet sheen slightly darkens diffuse while making clearcoat mirror-sharp
        baseCol *= mix(1.0, 0.78, puddle);

        // Crisp anti-aliased metric architectural studio grid (10m major + 2m minor)
        float minorG = gridLine(p, 2.0, 1.0) * 0.09 * (1.0 - smoothstep(10.0, 42.0, dist));
        float majorG = gridLine(p, 10.0, 1.35) * 0.28 * distFade;

        // Subtle glowing cyan-white tick crosshairs at 10m intersections
        vec2 cellFrac = abs(fract(p / 10.0 + 0.5) - 0.5) * 10.0;
        float crossH = (1.0 - smoothstep(0.03, 0.09, cellFrac.y)) * (1.0 - smoothstep(0.35, 0.65, cellFrac.x));
        float crossV = (1.0 - smoothstep(0.03, 0.09, cellFrac.x)) * (1.0 - smoothstep(0.35, 0.65, cellFrac.y));
        float crossMark = max(crossH, crossV) * distFade;

        vec3 gridTint = vec3(0.28, 0.42, 0.62);
        vec3 col = baseCol + gridTint * (minorG + majorG) + vec3(0.55, 0.76, 1.0) * crossMark * 0.42;

        csm_DiffuseColor = vec4(col, 1.0);
        csm_Roughness = clamp(mix(0.56, 0.16, puddle) + (fine - 0.5) * 0.08, 0.12, 0.72);
      }
    `,
  });
}

/**
 * 2. GP CIRCUIT STRAIGHT — High-Grip Night Racing Asphalt (CSM PBR)
 * World-space granular tarmac with darker rubbered-in dual racing grooves,
 * subtle floodlit damp streaks, and crisp track-surface aggregate.
 */
export function createCircuitTarmacCsmMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#161a23'),
    metalness: 0.22,
    roughness: 0.48,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.55,
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      varying vec3 vStageWorldPos;

      void main() {
        vec2 p = vStageWorldPos.xz;
        float aggregate = fbm4(p * 2.4);
        float micro = vnoise(p * 22.0);
        float damp = smoothstep(0.54, 0.76, fbm3(vec2(p.x * 0.18, p.y * 0.055)));

        // Realistic dual rubbered-in tire racing grooves along X = +/- 2.6m
        float grooveL = exp(-pow((p.x + 2.6) / 1.35, 2.0));
        float grooveR = exp(-pow((p.x - 2.6) / 1.35, 2.0));
        float groove = clamp(grooveL + grooveR, 0.0, 1.0);

        vec3 dryAsphalt = mix(vec3(0.068, 0.078, 0.098), vec3(0.112, 0.124, 0.148), aggregate);
        vec3 rubbered = vec3(0.036, 0.041, 0.052);
        vec3 col = mix(dryAsphalt, rubbered, groove * 0.62);
        col += (micro - 0.5) * 0.024;
        col *= mix(1.0, 0.82, damp);

        // Crisp painted GP white track edges & subtle amber shoulder warning ticks
        float absX = abs(p.x);
        float edgeStripe = smoothstep(8.12, 8.18, absX) * (1.0 - smoothstep(8.38, 8.44, absX));
        col = mix(col, vec3(0.88, 0.91, 0.96), edgeStripe * 0.92);

        // Subtle center dashed telemetry line
        float dashMask = step(0.45, fract(p.y * 0.125));
        float centerLine = (1.0 - smoothstep(0.05, 0.09, absX)) * dashMask;
        col = mix(col, vec3(0.52, 0.60, 0.74), centerLine * 0.68);

        csm_DiffuseColor = vec4(col, 1.0);
        float baseRough = mix(0.52, 0.28, groove * 0.55 + damp * 0.55);
        csm_Roughness = clamp(baseRough + (micro - 0.5) * 0.08, 0.14, 0.68);
      }
    `,
  });
}

/**
 * 3. ALPINE SNOW PARK — Sparkling Sastrugi Snow Shader (CSM PBR)
 * Features wind-carved sastrugi ridges, cold arctic subsurface shadow tint,
 * and view-dependent crystalline diamond micro-glints!
 */
export function createAlpineSnowCsmMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#dce9f7'),
    metalness: 0.04,
    roughness: 0.66,
    clearcoat: 0.32,
    clearcoatRoughness: 0.36,
    envMapIntensity: 1.35,
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      varying vec3 vStageWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
        vStageWorldNormal = normalize(mat3(modelMatrix) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      varying vec3 vStageWorldPos;
      varying vec3 vStageWorldNormal;

      void main() {
        vec2 p = vStageWorldPos.xz;
        // Wind-sculpted sastrugi snow ripples (stretched along prevailing wind direction)
        float drift = fbm4(vec2(p.x * 0.14, p.y * 0.055));
        float ripple = fbm3(vec2(p.x * 0.65, p.y * 0.25) + drift * 1.4);
        float powder = vnoise(p * 6.0);

        // Cold glacier-blue subsurface shadow tint in wind troughs vs luminous arctic white crests
        vec3 troughBlue = vec3(0.50, 0.66, 0.84);
        vec3 crestWhite = vec3(0.90, 0.95, 1.00);
        vec3 col = mix(troughBlue, crestWhite, smoothstep(0.24, 0.78, drift * 0.6 + ripple * 0.4));
        col += (powder - 0.5) * 0.03;

        // View-dependent diamond crystalline snow micro-glint sparkles
        vec3 viewDir = normalize(cameraPosition - vStageWorldPos);
        vec2 glintCell = floor(p * 11.5);
        float glintRand = hash21(glintCell);
        float viewPhase = hash21(glintCell + floor(viewDir.xz * 18.0));
        float distFade = 1.0 - smoothstep(6.0, 42.0, length(cameraPosition - vStageWorldPos));
        float sparkle = step(0.986, glintRand * 0.5 + viewPhase * 0.5) * distFade;
        col += vec3(0.85, 0.95, 1.0) * sparkle * 1.4;

        // Subtle cool Fresnel horizon sheen
        float fresnel = pow(1.0 - clamp(dot(normalize(vStageWorldNormal), viewDir), 0.0, 1.0), 3.0);
        col = mix(col, vec3(0.72, 0.86, 1.0), fresnel * 0.25);

        csm_DiffuseColor = vec4(col, 1.0);
        csm_Roughness = clamp(0.72 - ripple * 0.22 - sparkle * 0.5, 0.15, 0.82);
      }
    `,
  });
}

/**
 * 4. ALPINE SNOW PARK — Cracked Glacial Black-Ice Patch Shader (CSM PBR)
 * Mirror-glossy clearcoat ice with deep arctic cyan parallax & procedural ice fissures.
 */
export function createGlacialIceCsmMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#7cb3d8'),
    metalness: 0.28,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.1,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      varying vec2 vIceUv;
      void main() {
        vIceUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      varying vec3 vStageWorldPos;
      varying vec2 vIceUv;

      void main() {
        vec2 p = vStageWorldPos.xz;
        float r = length((vIceUv - 0.5) * 2.0);
        float edgeNoise = fbm3(p * 0.28) * 0.26;
        float alpha = 1.0 - smoothstep(0.68, 0.98, r + edgeNoise - 0.12);
        if (alpha < 0.02) discard;

        // Ridged hairline fracture cracks inside translucent glacial ice
        float n1 = abs(fbm4(p * 0.48) - 0.5);
        float n2 = abs(fbm3(p * 1.15 + vec2(8.3, -4.1)) - 0.5);
        float cracks = (1.0 - smoothstep(0.008, 0.032, n1)) * 0.85 +
                       (1.0 - smoothstep(0.006, 0.024, n2)) * 0.55;

        float frostEdge = smoothstep(0.55, 0.92, r + edgeNoise);
        vec3 deepIce = vec3(0.24, 0.48, 0.68);
        vec3 shallowIce = vec3(0.56, 0.78, 0.93);
        vec3 col = mix(deepIce, shallowIce, fbm3(p * 0.22));
        col = mix(col, vec3(0.92, 0.97, 1.0), clamp(cracks * 0.75 + frostEdge * 0.65, 0.0, 1.0));

        csm_DiffuseColor = vec4(col, alpha);
        csm_Roughness = clamp(0.09 + frostEdge * 0.45 + cracks * 0.22, 0.06, 0.65);
      }
    `,
  });
}

/**
 * 5. EVERGREEN FOREST — Mossy Woodland Earth & Dappled Canopy Shader (CSM PBR)
 * Blends rich loam, lush velvet moss, pine-needle beds, damp rainwater sheen,
 * and organic moving canopy dappled light shafts.
 */
export function createForestFloorCsmMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color('#1d2c1e'),
    metalness: 0.04,
    roughness: 0.84,
    clearcoat: 0.25,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.1,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vStageWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vStageWorldPos = wp.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      uniform float uTime;
      varying vec3 vStageWorldPos;

      void main() {
        vec2 p = vStageWorldPos.xz;
        float biome = fbm4(p * 0.085);
        float needles = fbm4(p * 0.75);
        float micro = vnoise(p * 5.5);

        vec3 darkLoam = vec3(0.11, 0.095, 0.072);
        vec3 pineNeedles = vec3(0.19, 0.145, 0.092);
        vec3 lushMoss = vec3(0.085, 0.185, 0.095);
        vec3 brightMoss = vec3(0.145, 0.265, 0.125);

        vec3 col = mix(darkLoam, pineNeedles, smoothstep(0.32, 0.72, needles));
        float mossMask = smoothstep(0.42, 0.68, biome);
        col = mix(col, mix(lushMoss, brightMoss, needles), mossMask);
        col += (micro - 0.5) * 0.025;

        // Subtle damp mud puddles in low-lying soil spots
        float damp = smoothstep(0.62, 0.80, fbm3(p * 0.16 + vec2(-5.4, 9.1))) * (1.0 - mossMask * 0.7);
        col *= mix(1.0, 0.68, damp);

        // Soft drifting dappled golden woodland canopy light
        float dapple = smoothstep(0.46, 0.78, fbm3(p * 0.13 + vec2(uTime * 0.04, uTime * 0.025)));
        col *= 0.86 + dapple * 0.36;

        csm_DiffuseColor = vec4(col, 1.0);
        csm_Roughness = clamp(mix(0.86, 0.22, damp) + (micro - 0.5) * 0.08, 0.18, 0.94);
      }
    `,
  });
}

/**
 * 6. WIND-SWAYING LAYERED FOLIAGE SHADER (CSM PBR)
 * Works seamlessly with InstancedMesh! Adds organic vertex breeze sway,
 * rich height-based inner-shadow to sunlit/snow-dusted tip shading, and rim backlight.
 */
export function createFoliageCsmMaterial({
  baseColor = '#12291c',
  tipColor = '#2b5e3b',
  rimColor = '#66b87a',
  snowAmount = 0.0,
} = {}) {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshStandardMaterial,
    color: new THREE.Color(baseColor),
    metalness: 0.02,
    roughness: 0.82,
    envMapIntensity: 0.9,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uTipColor: { value: new THREE.Color(tipColor) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uSnowAmount: { value: snowAmount },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vLocalY;
      varying vec3 vFolWorldPos;
      varying vec3 vFolWorldNormal;
      void main() {
        vLocalY = position.y;
        mat4 worldMat = modelMatrix;
        #ifdef USE_INSTANCING
          worldMat = modelMatrix * instanceMatrix;
        #endif
        vec4 wp = worldMat * vec4(position, 1.0);
        // Organic breeze sway increasing toward upper tree crown
        float swayWeight = clamp((position.y - 1.2) * 0.18, 0.0, 1.0);
        float phase = wp.x * 0.22 + wp.z * 0.19;
        float swayX = sin(uTime * 1.45 + phase) * 0.14 * swayWeight;
        float swayZ = cos(uTime * 1.15 + phase * 1.3) * 0.11 * swayWeight;
        csm_Position += vec3(swayX, 0.0, swayZ);
        vFolWorldPos = wp.xyz;
        vFolWorldNormal = normalize(mat3(worldMat) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uRimColor;
      uniform float uSnowAmount;
      varying float vLocalY;
      varying vec3 vFolWorldPos;
      varying vec3 vFolWorldNormal;

      void main() {
        vec3 n = normalize(vFolWorldNormal);
        vec3 v = normalize(cameraPosition - vFolWorldPos);
        float heightT = clamp((vLocalY - 1.2) / 5.5, 0.0, 1.0);
        float upFace = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 col = mix(uBaseColor, uTipColor, clamp(heightT * 0.65 + upFace * 0.45, 0.0, 1.0));

        // Optional realistic snow accumulation on upward-facing spruce boughs
        if (uSnowAmount > 0.01) {
          float snowMask = smoothstep(0.46, 0.78, n.y + heightT * 0.22) * uSnowAmount;
          col = mix(col, vec3(0.88, 0.94, 1.0), snowMask);
        }

        // Translucent Fresnel rim backlight
        float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
        col += uRimColor * rim * 0.28;

        csm_DiffuseColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * 7. CRAGGY GRANITE ROCK SHADER WITH AUTOMATIC TOP MOSS / SNOW (CSM PBR)
 */
export function createMossyRockCsmMaterial({
  rockColor = '#3a4044',
  topColor = '#27492a',
  topThreshold = 0.52,
  side = THREE.FrontSide,
} = {}) {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshStandardMaterial,
    color: new THREE.Color(rockColor),
    metalness: 0.06,
    roughness: 0.88,
    side,
    uniforms: {
      uRockColor: { value: new THREE.Color(rockColor) },
      uTopColor: { value: new THREE.Color(topColor) },
      uTopThreshold: { value: topThreshold },
    },
    vertexShader: /* glsl */ `
      varying vec3 vRockWorldPos;
      varying vec3 vRockWorldNormal;
      void main() {
        mat4 worldMat = modelMatrix;
        #ifdef USE_INSTANCING
          worldMat = modelMatrix * instanceMatrix;
        #endif
        vRockWorldPos = (worldMat * vec4(position, 1.0)).xyz;
        vRockWorldNormal = normalize(mat3(worldMat) * normal);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      uniform vec3 uRockColor;
      uniform vec3 uTopColor;
      uniform float uTopThreshold;
      varying vec3 vRockWorldPos;
      varying vec3 vRockWorldNormal;

      void main() {
        vec3 n = normalize(vRockWorldNormal);
        float grain = fbm3(vRockWorldPos.xz * 2.2 + vRockWorldPos.y * 1.7);
        vec3 col = uRockColor * (0.72 + grain * 0.56);
        float topMask = smoothstep(uTopThreshold - 0.12, uTopThreshold + 0.18, n.y + (grain - 0.5) * 0.28);
        col = mix(col, uTopColor * (0.85 + grain * 0.3), topMask);
        csm_DiffuseColor = vec4(col, 1.0);
        csm_Roughness = mix(0.88, 0.72, topMask);
      }
    `,
  });
}

/**
 * 8. PROCEDURAL ATMOSPHERIC SKY DOME SHADER (with optional animated Aurora Borealis)
 */
export function createAtmosphericSkyMaterial({
  zenithColor = '#05070c',
  midColor = '#0d1524',
  horizonColor = '#1e2c42',
  horizonGlowColor = '#38bdf8',
  horizonGlowStrength = 0.25,
  auroraStrength = 0.0,
} = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(zenithColor) },
      uMid: { value: new THREE.Color(midColor) },
      uHorizon: { value: new THREE.Color(horizonColor) },
      uHorizonGlow: { value: new THREE.Color(horizonGlowColor) },
      uHorizonGlowStrength: { value: horizonGlowStrength },
      uAuroraStrength: { value: auroraStrength },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE_CHUNK}
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uHorizonGlow;
      uniform float uHorizonGlowStrength;
      uniform float uAuroraStrength;
      varying vec3 vDir;

      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        sky = mix(sky, uZenith, smoothstep(0.20, 0.78, h));

        // Soft glowing atmospheric horizon band
        float band = exp(-abs(vDir.y) * 9.5);
        float azimGlow = 0.55 + 0.45 * sin(atan(vDir.x, vDir.z) * 2.0 + 0.8);
        sky += uHorizonGlow * band * azimGlow * uHorizonGlowStrength;

        // Animated flowing Aurora Borealis ribbons across arctic night sky
        if (uAuroraStrength > 0.01 && vDir.y > 0.04) {
          vec2 p = vDir.xz / (vDir.y + 0.32);
          float wave1 = sin(p.x * 1.4 + uTime * 0.22 + fbm3(p * 0.9 + uTime * 0.06) * 3.4);
          float ribbon1 = exp(-abs(wave1) * 4.2);
          float wave2 = sin(p.y * 1.7 - p.x * 0.6 - uTime * 0.16 + fbm3(p * 1.2 - uTime * 0.05) * 3.0);
          float ribbon2 = exp(-abs(wave2) * 5.0);
          float altFade = smoothstep(0.06, 0.24, vDir.y) * (1.0 - smoothstep(0.55, 0.88, vDir.y));

          vec3 auroraEmerald = vec3(0.12, 0.92, 0.58);
          vec3 auroraCyan = vec3(0.22, 0.72, 1.00);
          vec3 auroraViolet = vec3(0.56, 0.28, 0.95);
          vec3 auroraCol = mix(auroraEmerald, auroraCyan, smoothstep(0.14, 0.45, vDir.y));
          auroraCol = mix(auroraCol, auroraViolet, ribbon2 * 0.45);

          sky += auroraCol * (ribbon1 * 0.75 + ribbon2 * 0.45) * altFade * uAuroraStrength;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * 9. SOFT VOLUMETRIC LIGHT BEAM SHADER (Additive Fresnel-faded cone)
 */
export function createLightBeamMaterial(colorHex = '#d8ebff', opacity = 0.14) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vBeamUv;
      varying vec3 vBeamNormal;
      varying vec3 vBeamWorldPos;
      void main() {
        vBeamUv = uv;
        mat4 worldMat = modelMatrix;
        #ifdef USE_INSTANCING
          worldMat = modelMatrix * instanceMatrix;
        #endif
        vec4 wp = worldMat * vec4(position, 1.0);
        vBeamWorldPos = wp.xyz;
        vBeamNormal = normalize(mat3(worldMat) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vBeamUv;
      varying vec3 vBeamNormal;
      varying vec3 vBeamWorldPos;
      void main() {
        vec3 v = normalize(cameraPosition - vBeamWorldPos);
        float edgeFade = pow(abs(dot(normalize(vBeamNormal), v)), 1.6);
        float verticalFade = smoothstep(0.0, 0.82, vBeamUv.y) * (1.0 - smoothstep(0.88, 1.0, vBeamUv.y));
        float alpha = edgeFade * verticalFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
