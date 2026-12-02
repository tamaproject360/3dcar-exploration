import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import {
  createCsmBodyPaintMaterial,
  updateCsmBodyPaintColor,
  createCsmMatteCompositeMaterial,
} from '../../materials/carShaders.js';
import { disposeVehicleAssembly } from '../contract.js';
import { TRANSJAKARTA_BUS_SPEC as SPEC } from './index.js';
import { buildTransjakartaInternals } from './buildInternals.js';

export { SPEC };

// ============================================================================
// CUSTOM GLSL AUTOMOTIVE TINTED GLASS SHADER (Visible Glossy Reflections + Interior View)
// ============================================================================
function createBusGlassCsmMaterial({
  tintHex = 0x1a3048,
  baseAlpha = 0.42,
  fresnelAlpha = 0.46,
  withFritBorder = false,
} = {}) {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    color: new THREE.Color(tintHex),
    metalness: 0.14,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.52,
    reflectivity: 1.0,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: baseAlpha,
    depthWrite: false,
    uniforms: {
      uBaseAlpha: { value: baseAlpha },
      uFresnelAlpha: { value: fresnelAlpha },
      uWithFrit: { value: withFritBorder ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vGlassWorldPos;
      varying vec3 vGlassWorldNormal;
      varying vec2 vGlassUv;
      void main() {
        vGlassWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vGlassWorldNormal = normalize(mat3(modelMatrix) * normal);
        vGlassUv = uv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBaseAlpha;
      uniform float uFresnelAlpha;
      uniform float uWithFrit;
      varying vec3 vGlassWorldPos;
      varying vec3 vGlassWorldNormal;
      varying vec2 vGlassUv;

      void main() {
        vec3 n = normalize(vGlassWorldNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 v = normalize(cameraPosition - vGlassWorldPos);
        float ndotv = clamp(dot(n, v), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 1.85);

        vec3 refl = reflect(-v, n);
        // Studio sky & softbox highlight reflection across curved glass surface
        float skyGrad = smoothstep(-0.15, 0.65, refl.y);
        float softboxStreak = pow(max(dot(refl, normalize(vec3(-0.38, 0.58, 0.72))), 0.0), 6.0);
        float rimStreak = pow(max(dot(refl, normalize(vec3(0.45, 0.52, 0.72))), 0.0), 10.0);
        float diagSheen = smoothstep(0.10, 0.90, 0.5 + 0.5 * sin((vGlassUv.x * 3.1 + vGlassUv.y * 1.4)));

        vec3 skyReflCol = mix(vec3(0.10, 0.17, 0.28), vec3(0.72, 0.85, 1.0), skyGrad);
        vec3 glassCol = mix(csm_DiffuseColor.rgb, skyReflCol, 0.42 + fresnel * 0.50);
        glassCol += vec3(0.80, 0.90, 1.0) * (softboxStreak * 0.48 + rimStreak * 0.30 + diagSheen * 0.08);

        float alpha = clamp(uBaseAlpha + fresnel * uFresnelAlpha + softboxStreak * 0.24, 0.32, 0.94);

        // Optional ceramic black frit border & top sun-visor tint strip on windshield
        if (uWithFrit > 0.5) {
          float edgeX = min(vGlassUv.x, 1.0 - vGlassUv.x);
          float edgeTop = 1.0 - vGlassUv.y;
          float frit = 1.0 - smoothstep(0.018, 0.042, min(edgeX, edgeTop * 0.75));
          float topShade = smoothstep(0.80, 0.98, vGlassUv.y);
          glassCol = mix(glassCol, vec3(0.025, 0.032, 0.045), max(frit, topShade * 0.45));
          alpha = mix(alpha, 0.94, frit);
          alpha = max(alpha, topShade * 0.62);
        }

        csm_DiffuseColor = vec4(glassCol, alpha);
      }
    `,
  });
}

// ============================================================================
// PBR TEXTURE LOADER (Poly Haven CC0 Maps stored locally in public/textures/)
// ============================================================================
function loadLocalPbrTexture(loader, url, { isColor = false, repeat = [2, 2] } = {}) {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

// ============================================================================
// HIGH-DPI PROCEDURAL CANVAS DECALS (TransJakarta Logo, LED Route, RI Plate)
// ============================================================================
function createTransjakartaDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Circular blue emblem with stylized twin wave ribbon
  const cx = 132;
  const cy = 128;
  const r = 64;
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, '#1642a8');
  grad.addColorStop(1, '#29b6f6');

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 16);
  ctx.bezierCurveTo(cx - 16, cy - 34, cx + 12, cy - 34, cx + 42, cy - 16);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - 32, cy + 34);
  ctx.bezierCurveTo(cx - 8, cy + 8, cx + 16, cy + 8, cx + 42, cy + 16);
  ctx.lineWidth = 9;
  ctx.stroke();

  // "trans" in sky cyan-blue + "jakarta" in deep TransJakarta navy
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 700 100px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#259be0';
  const transText = 'trans';
  ctx.fillText(transText, 224, 124);
  const transW = ctx.measureText(transText).width;

  ctx.font = '700 100px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#1c449c';
  ctx.fillText('jakarta', 224 + transW + 2, 124);

  // Underline bar under "trans"
  ctx.fillStyle = '#259be0';
  ctx.fillRect(228, 178, transW - 6, 7);

  // Authentic TransJakarta tagline
  ctx.font = '600 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('SMART Mobility for Smart City', 228, 226);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRouteLedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#07090c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 190, 40, 0.06)';
  for (let y = 10; y < canvas.height; y += 10) {
    for (let x = 10; x < canvas.width; x += 10) {
      ctx.fillRect(x, y, 4, 4);
    }
  }

  // Corridor "1" badge box on left
  ctx.fillStyle = '#d93829';
  ctx.fillRect(36, 26, 108, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', 90, 82);

  // Glowing amber LED destination text
  ctx.shadowColor = '#ffb300';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffcc33';
  ctx.font = '700 68px "Consolas", "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BLOK M - KOTA', 184, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createLicensePlateTexture(plateCode = 'B 7284 TGA') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5c71a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = '#141418';
  ctx.font = '800 72px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateCode, canvas.width / 2, 74);

  ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('08 · 29', canvas.width / 2, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// SOLID 2D-EXTRUDED SIDE WALL BUILDER (100% Watertight Wheel Arches, ZERO Glitches)
// Maps 2D Shape (x = worldZ, y = worldY) -> 3D extruded wall along worldX.
// ============================================================================
function buildExtrudedSideWall({
  zStart,
  zEnd,
  skirtY,
  beltY,
  arches = [],
  doorCutout = null,
  wallT = 0.11,
}) {
  const shape = new THREE.Shape();
  shape.moveTo(zStart, skirtY);

  // Sort wheel arches ascending along Z
  const sortedArches = [...arches].sort((a, b) => a.z - b.z);
  for (const arch of sortedArches) {
    const dy = skirtY - arch.y; // negative when wheel center is above skirt bottom
    const dz = Math.sqrt(Math.max(0.001, arch.r * arch.r - dy * dy));
    const alpha = Math.atan2(Math.abs(dy), dz); // angle below horizontal

    shape.lineTo(arch.z - dz, skirtY);
    // Curve clockwise from rear intersection up over the top of the wheel to front intersection
    shape.absarc(arch.z, arch.y, arch.r, Math.PI + alpha, -alpha, true);
  }

  shape.lineTo(zEnd, skirtY);
  shape.lineTo(zEnd, beltY);

  if (doorCutout) {
    shape.lineTo(doorCutout.zMax, beltY);
    shape.lineTo(doorCutout.zMax, doorCutout.sillY);
    shape.lineTo(doorCutout.zMin, doorCutout.sillY);
    shape.lineTo(doorCutout.zMin, beltY);
  }

  shape.lineTo(zStart, beltY);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: wallT,
    bevelEnabled: false,
    curveSegments: 28,
  });
  geom.translate(0, 0, -wallT / 2);
  geom.rotateY(-Math.PI / 2); // Maps local +X -> +Z, local +Y -> +Y, thickness along X
  geom.computeVertexNormals();
  return geom;
}

// Extrude a 2D livery shape in (worldZ, worldY) into a thin solid accent panel along worldX
function buildSideAccentGeometry(pointsZY, thickness = 0.018) {
  const shape = new THREE.Shape();
  shape.moveTo(pointsZY[0][0], pointsZY[0][1]);
  for (let i = 1; i < pointsZY.length; i++) {
    shape.lineTo(pointsZY[i][0], pointsZY[i][1]);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -thickness / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

// Extrude a U-shaped wheel-arch ring (innerR..outerR) cleanly from skirtY up over the tire top (+Y)
// Uses the exact same (X_2d = worldZ, Y_2d = worldY) convention as buildExtrudedSideWall so it NEVER flips upside down.
function buildWheelArchRingGeometry(archZ, archY, innerR, outerR, skirtY, depthX) {
  const dy = skirtY - archY;
  const dzIn = Math.sqrt(Math.max(0.001, innerR * innerR - dy * dy));
  const alphaIn = Math.atan2(Math.abs(dy), dzIn);

  const dzOut = Math.sqrt(Math.max(0.001, outerR * outerR - dy * dy));
  const alphaOut = Math.atan2(Math.abs(dy), dzOut);

  const shape = new THREE.Shape();
  shape.moveTo(archZ - dzIn, skirtY);
  shape.absarc(archZ, archY, innerR, Math.PI + alphaIn, -alphaIn, true);
  shape.lineTo(archZ + dzOut, skirtY);
  shape.absarc(archZ, archY, outerR, -alphaOut, Math.PI + alphaOut, false);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depthX,
    bevelEnabled: false,
    curveSegments: 32,
  });
  geom.translate(0, 0, -depthX / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

// ============================================================================
// CURVED PANORAMIC WINDSHIELD GEOMETRY (Smooth horizontal + vertical bow)
// ============================================================================
function buildCurvedWindshieldGeometry({
  halfWidth = 1.11,
  yBottom = 1.04,
  yTop = 2.70,
  zEdgeTop = 5.815,
  bowZ = 0.068,
  rakeZ = 0.055,
  segX = 24,
  segY = 12,
}) {
  const geom = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = yBottom + v * (yTop - yBottom);
    for (let ix = 0; ix <= segX; ix++) {
      const uNorm = ix / segX; // 0..1
      const u = uNorm * 2 - 1; // -1..+1
      const x = u * halfWidth;
      const z = zEdgeTop + (1 - u * u) * bowZ + (1 - v) * rakeZ;
      positions.push(x, y, z);
      uvs.push(uNorm, v);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geom.setIndex(indices);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

// ============================================================================
// CONTOURED 22.5" COMMERCIAL BUS TIRE GEOMETRY (Zero flat-cap clipping)
// ============================================================================
function buildContouredBusTireGeometry(radius, width) {
  const halfW = width * 0.5;
  const rimR = radius * 0.562;
  const midR = rimR + (radius - rimR) * 0.52;

  const profile = [
    new THREE.Vector2(rimR - 0.008, -halfW * 0.85),
    new THREE.Vector2(rimR + 0.025, -halfW * 0.94),
    new THREE.Vector2(midR,         -halfW * 1.01),
    new THREE.Vector2(radius - 0.032, -halfW * 0.95),
    new THREE.Vector2(radius,       -halfW * 0.82),
    new THREE.Vector2(radius,        halfW * 0.82),
    new THREE.Vector2(radius - 0.032, halfW * 0.95),
    new THREE.Vector2(midR,          halfW * 1.01),
    new THREE.Vector2(rimR + 0.025,  halfW * 0.94),
    new THREE.Vector2(rimR - 0.008,  halfW * 0.85),
  ];

  const geom = new THREE.LatheGeometry(profile, 40);
  geom.rotateZ(Math.PI / 2); // Align tire axle along local X axis
  geom.computeVertexNormals();
  return geom;
}

// ============================================================================
// CSG FRONT BUMPER BUILDER (Three-BVH-CSG on thick solid 0.42m bumper block)
// ============================================================================
function buildCsgFrontBumperGeometry(width, height, depth) {
  const csg = new Evaluator();
  const baseBrush = new Brush(new THREE.BoxGeometry(width, height, depth));
  baseBrush.updateMatrixWorld(true);

  // Carve recessed lower intake / license plate & fog-light pocket cleanly into the front face
  const pocketBrush = new Brush(new THREE.BoxGeometry(1.74, 0.24, 0.14));
  pocketBrush.position.set(0, -0.10, depth / 2 - 0.04);
  pocketBrush.updateMatrixWorld(true);

  const res = csg.evaluate(baseBrush, pocketBrush, SUBTRACTION);
  const geom = res.geometry;
  geom.computeVertexNormals();
  return geom;
}

// ============================================================================
// COMMERCIAL 22.5" BUS WHEEL BUILDER (Bright 10-Lug Alloy + Poly Haven CC0 PBR)
// ============================================================================
function createCommercialBusWheel(specCfg, materials, tireGeom) {
  const { id, isFront, isLeft, baseX, baseY, baseZ, radius, width } = specCfg;
  const signX = isLeft ? 1 : -1;

  const steerPivot = new THREE.Group();
  steerPivot.name = `WheelPivot_${id}`;
  steerPivot.position.set(baseX, baseY, baseZ);

  // Non-rotating heavy-duty commercial air-disc brake caliper
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.24, 0.20),
    materials.matCaliper
  );
  caliper.position.set(-signX * 0.05, 0.04, isFront ? -0.22 : 0.22);
  steerPivot.add(caliper);

  const spinGroup = new THREE.Group();
  spinGroup.name = `WheelSpin_${id}`;
  steerPivot.add(spinGroup);

  // Contoured heavy-duty 22.5" bus tire (hollowed bead fits cleanly around alloy rim!)
  const tireOuter = new THREE.Mesh(tireGeom, materials.matTireRubber);
  tireOuter.castShadow = true;
  tireOuter.receiveShadow = true;
  spinGroup.add(tireOuter);

  // Rim outer barrel & bright commercial alloy wheel face
  const rimR = radius * 0.568;
  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR, rimR, width * 0.90, 28),
    materials.matRimMetal
  );
  rimBarrel.rotation.z = Math.PI / 2;
  spinGroup.add(rimBarrel);

  const dishX = signX * (width * 0.45);
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(rimR - 0.018, 0.025, 10, 28),
    materials.matRimMetal
  );
  rimRing.rotation.y = Math.PI / 2;
  rimRing.position.x = dishX;
  spinGroup.add(rimRing);

  const hubDish = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.90, 0.055, 24),
    materials.matRimMetal
  );
  hubDish.rotation.z = Math.PI / 2;
  hubDish.position.x = signX * (width * 0.45 - (isFront ? 0.008 : 0.045));
  spinGroup.add(hubDish);

  // 8 dark ventilation hand-holes arranged cleanly on commercial bus wheel dish
  const ventGeom = new THREE.CylinderGeometry(0.028, 0.028, 0.028, 10);
  const ventR = rimR * 0.70;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vent = new THREE.Mesh(ventGeom, materials.matDarkVent);
    vent.rotation.z = Math.PI / 2;
    vent.position.set(
      signX * (width * 0.45 + (isFront ? 0.014 : -0.014)),
      Math.sin(a) * ventR,
      Math.cos(a) * ventR
    );
    spinGroup.add(vent);
  }

  // Center axle hubcap
  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.102, 0.114, 0.085, 20),
    materials.matRimMetal
  );
  hubCap.rotation.z = Math.PI / 2;
  hubCap.position.x = signX * (width * 0.45 + (isFront ? 0.018 : -0.006));
  spinGroup.add(hubCap);

  // 10 commercial lug nuts
  const lugGeom = new THREE.CylinderGeometry(0.014, 0.014, 0.030, 6);
  const boltCircleR = 0.145;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeom, materials.matDarkMetal);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(
      signX * (width * 0.45 + (isFront ? 0.022 : -0.002)),
      Math.sin(a) * boltCircleR,
      Math.cos(a) * boltCircleR
    );
    spinGroup.add(lug);
  }

  // Inboard brake rotor disc
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.035, 24),
    materials.matDarkMetal
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = -signX * (width * 0.30);
  spinGroup.add(rotor);

  return {
    id,
    isFront,
    isLeft,
    baseX,
    baseY,
    baseZ,
    radius,
    width,
    steerPivot,
    spinGroup,
  };
}

// ============================================================================
// MAIN TRANSJAKARTA BUS ASSEMBLY BUILDER
// ============================================================================
export function buildTransjakartaBus() {
  const group = new THREE.Group();
  group.name = 'TransjakartaBusRoot';

  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'ChassisGroup';
  group.add(chassisGroup);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BodyGroup';
  chassisGroup.add(bodyGroup);

  const cabGroup = new THREE.Group();
  cabGroup.name = 'CabGroup';
  chassisGroup.add(cabGroup);

  const engineGroup = new THREE.Group();
  engineGroup.name = 'EngineGroup';
  chassisGroup.add(engineGroup);

  // ---- MATERIALS ----
  const texLoader = new THREE.TextureLoader();

  // Primary paintable TransJakarta Royal Blue (Gloss Automotive Enamel CSM — vibrant in Studio!)
  const matBodyBlue = createCsmBodyPaintMaterial(SPEC.colors.bodyBlue);
  updateCsmBodyPaintColor(matBodyBlue, '#1e54c7');
  matBodyBlue.metalness = 0.22;
  matBodyBlue.roughness = 0.24;
  matBodyBlue.clearcoat = 0.85;
  matBodyBlue.clearcoatRoughness = 0.10;
  matBodyBlue.envMapIntensity = 1.35;
  if (matBodyBlue.uniforms?.uShadowTint) {
    matBodyBlue.uniforms.uShadowTint.value.set('#14398f');
  }

  // Sky-cyan accent stripe for authentic TransJakarta BRT V-chevron
  const matAccentCyan = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(SPEC.colors.accentCyan),
    metalness: 0.15,
    roughness: 0.24,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.2,
  });

  // Crisp pure gloss automotive white for lower side body & roof HVAC pod
  const matLiveryWhite = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(SPEC.colors.liveryWhite),
    metalness: 0.06,
    roughness: 0.20,
    clearcoat: 0.75,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });

  // Matte charcoal composite for door frames, front mask, mirrors, mullions & vents
  const matMatteBlack = createCsmMatteCompositeMaterial();
  matMatteBlack.color.set(SPEC.colors.matteBlack);

  // Realistic reflective glossy automotive glass via CSM (windshield shows cockpit + crisp reflection!)
  const matWindshieldGlass = createBusGlassCsmMaterial({
    tintHex: 0x1b334e,
    baseAlpha: 0.42,
    fresnelAlpha: 0.44,
    withFritBorder: true,
  });
  matWindshieldGlass.side = THREE.DoubleSide;

  const matSideWindowGlass = createBusGlassCsmMaterial({
    tintHex: 0x122233,
    baseAlpha: 0.56,
    fresnelAlpha: 0.36,
    withFritBorder: false,
  });
  matSideWindowGlass.side = THREE.DoubleSide;

  const matRearTintedGlass = createBusGlassCsmMaterial({
    tintHex: 0x0c1622,
    baseAlpha: 0.78,
    fresnelAlpha: 0.18,
    withFritBorder: false,
  });
  matRearTintedGlass.side = THREE.DoubleSide;

  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    metalness: 0.92,
    roughness: 0.14,
  });

  // Interior materials
  const matYellowRail = new THREE.MeshStandardMaterial({
    color: SPEC.colors.safetyYellow,
    metalness: 0.15,
    roughness: 0.30,
  });
  const matPinkStrap = new THREE.MeshStandardMaterial({
    color: 0xd946ef,
    metalness: 0.05,
    roughness: 0.48,
  });
  const matSeatBlue = new THREE.MeshStandardMaterial({
    color: SPEC.colors.seatBlue,
    metalness: 0.06,
    roughness: 0.65,
  });
  const matCabinFloor = new THREE.MeshStandardMaterial({
    color: 0x263142,
    metalness: 0.08,
    roughness: 0.80,
  });
  const matCabinInnerWall = new THREE.MeshStandardMaterial({
    color: 0xdbe2ec,
    metalness: 0.04,
    roughness: 0.68,
  });
  const matSeatFrame = new THREE.MeshStandardMaterial({
    color: 0xc2cad6,
    metalness: 0.72,
    roughness: 0.28,
  });
  const matRedSafety = new THREE.MeshStandardMaterial({
    color: 0xd42229,
    metalness: 0.22,
    roughness: 0.36,
  });
  const matUnderbody = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    metalness: 0.25,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  // Emissive LED materials (Selective Bloom)
  const matHeadlightLed = new THREE.MeshStandardMaterial({
    color: SPEC.colors.headlightLed,
    emissive: new THREE.Color(SPEC.colors.headlightLed),
    emissiveIntensity: 4.5,
    toneMapped: false,
    roughness: 0.1,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: SPEC.colors.taillightLed,
    emissive: new THREE.Color(SPEC.colors.taillightLed),
    emissiveIntensity: 3.6,
    toneMapped: false,
    roughness: 0.15,
  });
  const matAmberMarker = new THREE.MeshStandardMaterial({
    color: SPEC.colors.amberLed,
    emissive: new THREE.Color(SPEC.colors.amberLed),
    emissiveIntensity: 3.2,
    toneMapped: false,
    roughness: 0.2,
  });

  // Poly Haven CC0 PBR Wheel Materials (bright machined alloy + textured rubber tread)
  const rimBase = '/textures/vehicles/transjakarta-bus/metal_plate';
  const matRimMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SPEC.colors.rimSilver),
    normalMap: loadLocalPbrTexture(texLoader, `${rimBase}/normal.jpg`, { repeat: [1, 1] }),
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: loadLocalPbrTexture(texLoader, `${rimBase}/roughness.jpg`, { repeat: [1, 1] }),
    metalness: 0.58,
    roughness: 0.28,
    envMapIntensity: 1.45,
  });

  const rubberBase = '/textures/vehicles/transjakarta-bus/rubber';
  const matTireRubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1f2329),
    normalMap: loadLocalPbrTexture(texLoader, `${rubberBase}/normal.jpg`, { repeat: [6, 2] }),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: loadLocalPbrTexture(texLoader, `${rubberBase}/roughness.jpg`, { repeat: [6, 2] }),
    metalness: 0.04,
    roughness: 0.84,
  });

  const matDarkMetal = new THREE.MeshStandardMaterial({
    color: 0x48505c,
    metalness: 0.72,
    roughness: 0.34,
  });
  const matDarkVent = new THREE.MeshStandardMaterial({
    color: 0x101317,
    metalness: 0.2,
    roughness: 0.85,
  });
  const matCaliper = new THREE.MeshStandardMaterial({
    color: 0x525c6b,
    metalness: 0.62,
    roughness: 0.40,
  });

  // High-DPI Decal & Display Materials
  const decalTex = createTransjakartaDecalTexture();
  const matTransjakartaDecal = new THREE.MeshStandardMaterial({
    map: decalTex,
    transparent: true,
    roughness: 0.22,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const routeLedTex = createRouteLedTexture();
  const matRouteLed = new THREE.MeshStandardMaterial({
    map: routeLedTex,
    emissiveMap: routeLedTex,
    emissive: new THREE.Color(0xffb830),
    emissiveIntensity: 1.6,
    roughness: 0.18,
    toneMapped: false,
  });

  const plateTex = createLicensePlateTexture('B 7284 TGA');
  const matLicensePlate = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.32,
    metalness: 0.10,
  });

  const halfW = SPEC.width / 2; // 1.25 m
  const halfL = SPEC.length / 2; // 5.90 m
  const wallT = 0.11;
  const skirtY = SPEC.skirtY; // 0.36 m
  const beltY = 1.56;

  // ==========================================================================
  // 1. SOLID WATERTIGHT LOWER SIDE WALLS WITH EXACT EXTRUDED WHEEL ARCHES
  // ==========================================================================
  // Section A: Pure White Front-Mid Lower Body (Z: -1.65 to +4.48, front wheel arch + BRT door sill)
  const whiteWallGeom = buildExtrudedSideWall({
    zStart: -1.65,
    zEnd: 4.48,
    skirtY,
    beltY,
    arches: [{ z: SPEC.frontAxleZ, y: SPEC.frontWheelR, r: SPEC.frontArchR }],
    doorCutout: { zMin: -0.65, zMax: 1.15, sillY: 0.94 },
    wallT,
  });

  // Section B: TransJakarta Royal Blue Rear Lower Body (Z: -5.80 to -1.65, rear wheel arch)
  // Completely eliminates purple/SSPACE wrap with vibrant TransJakarta Royal Blue!
  const blueRearWallGeom = buildExtrudedSideWall({
    zStart: -5.80,
    zEnd: -1.65,
    skirtY,
    beltY,
    arches: [{ z: SPEC.rearAxleZ, y: SPEC.rearWheelR, r: SPEC.rearArchR }],
    doorCutout: null,
    wallT,
  });

  // Diagonal TransJakarta Royal Blue Front Swoop (matching real Photos #2 & #3!)
  const frontSwoopGeom = buildSideAccentGeometry([
    [3.92, skirtY],
    [4.52, skirtY],
    [4.52, 1.56],
    [4.36, 1.56],
  ], 0.022);

  // Iconic TransJakarta White + Sky-Cyan V-Chevron Stripes sweeping over the rear flank
  const cyanChevronLower = buildSideAccentGeometry([
    [-1.78, skirtY],
    [-1.56, skirtY],
    [-1.08, 1.56],
    [-1.30, 1.56],
  ], 0.020);

  const whiteChevronLower = buildSideAccentGeometry([
    [-2.04, skirtY],
    [-1.84, skirtY],
    [-1.36, 1.56],
    [-1.56, 1.56],
  ], 0.020);

  // Upper V-Chevron accent stripes rising across the rear window band (as in real Photo #2 & #3)
  const cyanChevronUpper = buildSideAccentGeometry([
    [-1.30, 1.56],
    [-1.08, 1.56],
    [-0.45, 2.94],
    [-0.65, 2.94],
  ], 0.020);

  const cyanChevronBack = buildSideAccentGeometry([
    [-1.30, 1.56],
    [-1.52, 1.56],
    [-2.25, 2.94],
    [-2.03, 2.94],
  ], 0.020);

  for (const s of [-1, 1]) {
    const wallX = s * (halfW - wallT / 2);
    const decalX = s * (halfW + 0.005);

    const whiteWall = new THREE.Mesh(whiteWallGeom, matLiveryWhite);
    whiteWall.position.x = wallX;
    whiteWall.castShadow = true;
    whiteWall.receiveShadow = true;
    bodyGroup.add(whiteWall);

    const blueRearWall = new THREE.Mesh(blueRearWallGeom, matBodyBlue);
    blueRearWall.position.x = wallX;
    blueRearWall.castShadow = true;
    blueRearWall.receiveShadow = true;
    bodyGroup.add(blueRearWall);

    // Front blue diagonal swoop connecting front mask smoothly to white side panel
    const swoop = new THREE.Mesh(frontSwoopGeom, matBodyBlue);
    swoop.position.x = decalX;
    bodyGroup.add(swoop);

    // TransJakarta V-chevron stripes (cyan + white on royal blue flank)
    const cLow = new THREE.Mesh(cyanChevronLower, matAccentCyan);
    cLow.position.x = decalX;
    bodyGroup.add(cLow);

    const wLow = new THREE.Mesh(whiteChevronLower, matLiveryWhite);
    wLow.position.x = decalX;
    bodyGroup.add(wLow);

    const cUp1 = new THREE.Mesh(cyanChevronUpper, matAccentCyan);
    cUp1.position.x = decalX;
    bodyGroup.add(cUp1);

    const cUp2 = new THREE.Mesh(cyanChevronBack, matAccentCyan);
    cUp2.position.x = decalX;
    bodyGroup.add(cUp2);

    // Crisp horizontal lower body rub-rail molding (stops cleanly outside wheel arch flares!)
    const rubSegments = [
      { zMin: -5.78, zMax: -3.34 },
      { zMin: -2.06, zMax: 2.66 },
      { zMin: 3.94,  zMax: 4.46 },
    ];
    for (const seg of rubSegments) {
      const len = seg.zMax - seg.zMin;
      const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, len), matMatteBlack);
      rubRail.position.set(s * (halfW + 0.004), 0.40, (seg.zMin + seg.zMax) / 2);
      bodyGroup.add(rubRail);
    }

    // Panel service seam accent lines on lower white & blue panels
    for (const sz of [2.10, 1.20, -0.72, -1.65, -3.75, -4.85]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.12, 0.012), matMatteBlack);
      seam.position.set(s * (halfW + 0.003), 0.96, sz);
      bodyGroup.add(seam);
    }
  }

  // Solid Opaque Underbody Chassis Pan + Enclosed Wheelhouse Tubs (zero see-through bottom!)
  // Center chassis belly between wheel wells (narrow width inside wheelhouse backing walls)
  const centerUnderbody = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.42, 11.42),
    matUnderbody
  );
  centerUnderbody.position.set(0, 0.57, 0.0);
  centerUnderbody.castShadow = true;
  bodyGroup.add(centerUnderbody);

  // Full-width underbody belly sections between axles & overhangs (avoiding wheel wells completely)
  const bellyMid = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.40, 4.68), matUnderbody);
  bellyMid.position.set(0, 0.57, 0.30);
  bodyGroup.add(bellyMid);

  const bellyFront = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.40, 1.76), matUnderbody);
  bellyFront.position.set(0, 0.57, 4.88);
  bodyGroup.add(bellyFront);

  const bellyRear = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.40, 2.36), matUnderbody);
  bellyRear.position.set(0, 0.57, -4.58);
  bodyGroup.add(bellyRear);

  // Enclosed dark inner wheelhouse liners & flush full-arc rubber fender flares (oriented UP via Shape!)
  const frontLinerGeom = buildWheelArchRingGeometry(
    SPEC.frontAxleZ,
    SPEC.frontWheelR,
    SPEC.frontArchR - 0.002,
    SPEC.frontArchR + 0.22,
    skirtY,
    0.58
  );
  const rearLinerGeom = buildWheelArchRingGeometry(
    SPEC.rearAxleZ,
    SPEC.rearWheelR,
    SPEC.rearArchR - 0.002,
    SPEC.rearArchR + 0.22,
    skirtY,
    0.58
  );
  const frontLipGeom = buildWheelArchRingGeometry(
    SPEC.frontAxleZ,
    SPEC.frontWheelR,
    SPEC.frontArchR - 0.003,
    SPEC.frontArchR + 0.036,
    skirtY,
    0.030
  );
  const rearLipGeom = buildWheelArchRingGeometry(
    SPEC.rearAxleZ,
    SPEC.rearWheelR,
    SPEC.rearArchR - 0.003,
    SPEC.rearArchR + 0.036,
    skirtY,
    0.030
  );
  const wellBackWallGeom = new THREE.BoxGeometry(0.04, 0.78, 1.48);

  const archConfigs = [
    { axleZ: SPEC.frontAxleZ, linerGeom: frontLinerGeom, lipGeom: frontLipGeom },
    { axleZ: SPEC.rearAxleZ,  linerGeom: rearLinerGeom,  lipGeom: rearLipGeom },
  ];
  for (const cfg of archConfigs) {
    for (const s of [-1, 1]) {
      const liner = new THREE.Mesh(cfg.linerGeom, matUnderbody);
      liner.position.x = s * (halfW - 0.35);
      bodyGroup.add(liner);

      // Solid inner vertical wall inside the wheel well so opposite wheel / ground never shows through
      const backWall = new THREE.Mesh(wellBackWallGeom, matUnderbody);
      backWall.position.set(s * (halfW - 0.63), 0.75, cfg.axleZ);
      bodyGroup.add(backWall);

      const lip = new THREE.Mesh(cfg.lipGeom, matMatteBlack);
      lip.position.x = s * (halfW - 0.002);
      bodyGroup.add(lip);
    }
  }

  // TransJakarta Logo + "SMART Mobility for Smart City" Decal on both White Side Panels
  const decalPlaneGeom = new THREE.PlaneGeometry(1.90, 0.58);
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(decalPlaneGeom, matTransjakartaDecal);
    decal.position.set(s * (halfW + 0.008), 1.28, 2.98);
    decal.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(decal);
  }

  // Amber rectangular side marker lights fore & aft of both wheel arches
  const markerGeom = new THREE.BoxGeometry(0.018, 0.048, 0.16);
  for (const s of [-1, 1]) {
    for (const z of [4.16, 2.38, -0.88, -2.02, -3.56]) {
      const marker = new THREE.Mesh(markerGeom, matAmberMarker);
      marker.position.set(s * (halfW + 0.008), 0.68, z);
      bodyGroup.add(marker);
    }
  }

  // ==========================================================================
  // 2. SIDE WINDOWS, ROUNDED CANTRAILS & BILATERAL BRT DOUBLE SLIDING DOORS
  // ==========================================================================
  const winBottomY = 1.56;
  const winTopY = 2.94;
  const winH = winTopY - winBottomY;

  for (const s of [-1, 1]) {
    const sideX = s * (halfW - 0.04);

    // Matte-black window header band + vibrant blue upper cantrail
    const upperBlackBand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 11.44), matMatteBlack);
    upperBlackBand.position.set(s * (halfW - 0.045), 2.96, 0.0);
    bodyGroup.add(upperBlackBand);

    // Front & rear blue cantrail cap + white mid-roof edge transition (matching Photo #2 & #3!)
    const upperBlueFront = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 4.10), matBodyBlue);
    upperBlueFront.position.set(s * (halfW - 0.05), 3.07, 3.80);
    upperBlueFront.castShadow = true;
    bodyGroup.add(upperBlueFront);

    const upperWhiteMid = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 3.60), matLiveryWhite);
    upperWhiteMid.position.set(s * (halfW - 0.05), 3.07, -0.05);
    upperWhiteMid.castShadow = true;
    bodyGroup.add(upperWhiteMid);

    const upperBlueRear = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 3.98), matBodyBlue);
    upperBlueRear.position.set(s * (halfW - 0.05), 3.07, -3.84);
    upperBlueRear.castShadow = true;
    bodyGroup.add(upperBlueRear);

    // Rounded longitudinal roof cantrail molding for sleek coachwork silhouette
    const cantrailCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 11.58, 12),
      matBodyBlue
    );
    cantrailCyl.rotation.x = Math.PI / 2;
    cantrailCyl.position.set(s * (halfW - 0.085), SPEC.bodyHeight - 0.085, 0.0);
    bodyGroup.add(cantrailCyl);

    // Front Boarding / Driver Tall Black-Framed Glass Door (Z: +4.48 to +5.52)
    const frontDoorFrameF = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.62, 0.16), matMatteBlack);
    frontDoorFrameF.position.set(sideX, 1.67, 5.50);
    bodyGroup.add(frontDoorFrameF);

    const frontDoorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.62, 0.14), matMatteBlack);
    frontDoorFrameR.position.set(sideX, 1.67, 4.48);
    bodyGroup.add(frontDoorFrameR);

    const frontDoorMidBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.96), matMatteBlack);
    frontDoorMidBar.position.set(sideX, 2.48, 4.99);
    bodyGroup.add(frontDoorMidBar);

    const frontDoorBottom = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.20, 1.01), matBodyBlue);
    frontDoorBottom.position.set(sideX, 0.46, 4.995);
    bodyGroup.add(frontDoorBottom);

    const frontDoorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 2.34), matSideWindowGlass);
    frontDoorGlass.position.set(s * (halfW - 0.032), 1.73, 4.99);
    frontDoorGlass.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    frontDoorGlass.renderOrder = 2;
    bodyGroup.add(frontDoorGlass);

    // Front-Mid Panoramic Smoked Side Window (Z: +1.15 to +4.48)
    const frontMidGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.28, winH), matSideWindowGlass);
    frontMidGlass.position.set(s * (halfW - 0.032), winBottomY + winH / 2, 2.81);
    frontMidGlass.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    frontMidGlass.renderOrder = 2;
    bodyGroup.add(frontMidGlass);

    for (const mz of [3.35, 2.25]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.055), matMatteBlack);
      mullion.position.set(sideX, winBottomY + winH / 2, mz);
      bodyGroup.add(mullion);
    }

    // Center BRT High-Floor Double Sliding Doors (Z: -0.65 to +1.15)
    const brtFrameFront = new THREE.Mesh(new THREE.BoxGeometry(0.105, 2.15, 0.15), matMatteBlack);
    brtFrameFront.position.set(sideX, 1.94, 1.15);
    bodyGroup.add(brtFrameFront);

    const brtFrameRear = new THREE.Mesh(new THREE.BoxGeometry(0.105, 2.15, 0.15), matMatteBlack);
    brtFrameRear.position.set(sideX, 1.94, -0.65);
    bodyGroup.add(brtFrameRear);

    const brtFrameBottom = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.14, 1.88), matMatteBlack);
    brtFrameBottom.position.set(sideX, 0.94, 0.25);
    bodyGroup.add(brtFrameBottom);

    const brtCenterSeal = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.98, 0.075), matMatteBlack);
    brtCenterSeal.position.set(sideX, 1.95, 0.25);
    bodyGroup.add(brtCenterSeal);

    const brtDoorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.92), matSideWindowGlass);
    brtDoorGlass.position.set(s * (halfW - 0.032), 1.96, 0.25);
    brtDoorGlass.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    brtDoorGlass.renderOrder = 2;
    bodyGroup.add(brtDoorGlass);

    // Rear Half Privacy-Tinted Side Windows (Z: -5.56 to -0.65)
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.92, winH), matRearTintedGlass);
    rearGlass.position.set(s * (halfW - 0.032), winBottomY + winH / 2, -3.11);
    rearGlass.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    rearGlass.renderOrder = 2;
    bodyGroup.add(rearGlass);

    for (const mz of [-1.92, -3.20, -4.48]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.068, winH, 0.08), matMatteBlack);
      mullion.position.set(sideX, winBottomY + winH / 2, mz);
      bodyGroup.add(mullion);
    }

    // Solid Rounded Rear Corner D-Pillar in TransJakarta Royal Blue
    const dPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.74, 0.32), matBodyBlue);
    dPillar.position.set(s * (halfW - 0.07), 1.74, -5.68);
    dPillar.castShadow = true;
    bodyGroup.add(dPillar);

    // Rounded vertical corner columns (front & rear corners for smooth coachwork radius!)
    const rearCornerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 2.68, 14),
      matBodyBlue
    );
    rearCornerCyl.position.set(s * (halfW - 0.12), 1.72, -halfL + 0.12);
    rearCornerCyl.castShadow = true;
    bodyGroup.add(rearCornerCyl);

    const frontCornerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 2.68, 14),
      matBodyBlue
    );
    frontCornerCyl.position.set(s * (halfW - 0.12), 1.72, halfL - 0.12);
    frontCornerCyl.castShadow = true;
    bodyGroup.add(frontCornerCyl);

    // Crisp black rubber beltline seal along full window sill
    const beltSealFront = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 3.36), matMatteBlack);
    beltSealFront.position.set(s * (halfW + 0.002), 1.56, 2.81);
    bodyGroup.add(beltSealFront);

    const beltSealRear = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 4.98), matMatteBlack);
    beltSealRear.position.set(s * (halfW + 0.002), 1.56, -3.14);
    bodyGroup.add(beltSealRear);
  }

  // ==========================================================================
  // 3. FRONT FASCIA, CSG BUMPER, ASYMMETRIC BLACK MASK, WIPERS & MIRRORS
  // ==========================================================================
  for (const s of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.70, 0.28), matBodyBlue);
    aPillar.position.set(s * (halfW - 0.12), 1.74, halfL - 0.16);
    aPillar.castShadow = true;
    bodyGroup.add(aPillar);
  }

  // Blue front roof brow cap with rounded top edge
  const frontBrow = new THREE.Mesh(new THREE.BoxGeometry(SPEC.width - 0.18, 0.22, 0.40), matBodyBlue);
  frontBrow.position.set(0, 3.03, halfL - 0.20);
  frontBrow.castShadow = true;
  bodyGroup.add(frontBrow);

  const frontBrowCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, SPEC.width - 0.22, 14),
    matBodyBlue
  );
  frontBrowCyl.rotation.z = Math.PI / 2;
  frontBrowCyl.position.set(0, 3.05, halfL - 0.095);
  bodyGroup.add(frontBrowCyl);

  // Matte-black upper destination display header housing + LED route matrix sign
  const ledHeaderBox = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.28, 0.18), matMatteBlack);
  ledHeaderBox.position.set(0, 2.80, halfL - 0.09);
  bodyGroup.add(ledHeaderBox);

  const ledSignPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.21), matRouteLed);
  ledSignPlane.position.set(0, 2.80, halfL + 0.005);
  bodyGroup.add(ledSignPlane);

  // Curved Panoramic Front Windshield (tucked flush into A-pillars, header & stepped mask!)
  const windshieldGeom = buildCurvedWindshieldGeometry({
    halfWidth: 1.11,
    yBottom: 1.04,
    yTop: 2.70,
    zEdgeTop: halfL - 0.085,
    bowZ: 0.068,
    rakeZ: 0.055,
  });
  const windshield = new THREE.Mesh(windshieldGeom, matWindshieldGlass);
  windshield.renderOrder = 2;
  bodyGroup.add(windshield);

  // Matte-black windshield rubber gasket frame along A-pillars & bottom sill
  for (const s of [-1, 1]) {
    const sideSeal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.66, 0.055), matMatteBlack);
    sideSeal.position.set(s * 1.045, 1.88, halfL - 0.06);
    bodyGroup.add(sideSeal);
  }

  // Twin articulated black windshield wipers hugging the curved windshield base
  for (const [wx, dir] of [[-0.44, 1], [0.44, -1]]) {
    const wiperPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), matMatteBlack);
    wiperPivot.rotation.x = Math.PI / 2;
    wiperPivot.position.set(wx - dir * 0.32, 1.19, halfL + 0.022);
    bodyGroup.add(wiperPivot);

    const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.022, 0.022), matMatteBlack);
    wiperArm.position.set(wx, 1.24, halfL + 0.028);
    wiperArm.rotation.z = dir * 0.10;
    bodyGroup.add(wiperArm);
  }

  // CSG-Sculpted Solid Lower Blue Front Bumper (Three-BVH-CSG recessed lower pocket!)
  const csgFrontBumperGeom = buildCsgFrontBumperGeometry(SPEC.width - 0.16, 0.62, 0.42);
  const frontBumper = new THREE.Mesh(csgFrontBumperGeom, matBodyBlue);
  frontBumper.position.set(0, 0.67, halfL - 0.21);
  frontBumper.castShadow = true;
  frontBumper.receiveShadow = true;
  bodyGroup.add(frontBumper);

  // Signature Asymmetric Stepped Matte-Black Lower Windshield Mask (Image 6 & Real Photo #3!)
  const maskShape = new THREE.Shape();
  maskShape.moveTo(-1.08, 0.0);
  maskShape.lineTo(-1.12, 0.56);
  maskShape.lineTo(-0.16, 0.56);
  maskShape.lineTo(0.04, 0.42);
  maskShape.lineTo(1.12, 0.42);
  maskShape.lineTo(0.84, 0.0);
  maskShape.lineTo(-0.84, 0.0);
  maskShape.closePath();

  const maskGeom = new THREE.ExtrudeGeometry(maskShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const frontMask = new THREE.Mesh(maskGeom, matMatteBlack);
  frontMask.position.set(0, 0.68, halfL - 0.06);
  bodyGroup.add(frontMask);

  // Horizontal chrome grille accent bar & intake louvers inside the front mask
  const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.026, 0.04), matChrome);
  chromeBar.position.set(0, 0.94, halfL + 0.02);
  bodyGroup.add(chromeBar);

  for (const ly of [0.85, 0.76]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.038, 0.04), matDarkMetal);
    slat.position.set(0, ly, halfL + 0.018);
    bodyGroup.add(slat);
  }

  // Swept Almond Projector Headlights & Lower Bumper Fog Lamps
  const headlightHousingGeom = new THREE.BoxGeometry(0.32, 0.11, 0.08);
  const headlightLensGeom = new THREE.BoxGeometry(0.28, 0.076, 0.05);
  for (const s of [-1, 1]) {
    const hlHousing = new THREE.Mesh(headlightHousingGeom, matMatteBlack);
    hlHousing.position.set(s * 0.98, 0.78, halfL - 0.01);
    hlHousing.rotation.z = s * 0.18;
    bodyGroup.add(hlHousing);

    const hlLens = new THREE.Mesh(headlightLensGeom, matHeadlightLed);
    hlLens.position.set(s * 0.98, 0.78, halfL + 0.012);
    hlLens.rotation.z = s * 0.18;
    bodyGroup.add(hlLens);

    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 16), matHeadlightLed);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(s * 0.66, 0.54, halfL - 0.01);
    bodyGroup.add(fog);
  }

  // Front Yellow Indonesian Commercial License Plate
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.025), matLicensePlate);
  frontPlate.position.set(0, 0.54, halfL - 0.005);
  bodyGroup.add(frontPlate);

  // Dual Rabbit-Ear Commercial Side Mirrors
  const mirrorHeadGeom = new THREE.BoxGeometry(0.16, 0.42, 0.12);
  for (const s of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * (halfW - 0.04), 2.52, halfL - 0.24),
      new THREE.Vector3(s * (halfW + 0.22), 2.54, halfL + 0.12),
      new THREE.Vector3(s * (halfW + 0.26), 2.46, halfL + 0.22),
      new THREE.Vector3(s * (halfW + 0.26), 2.28, halfL + 0.22),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.022, 8, false), matMatteBlack);
    arm.castShadow = true;
    bodyGroup.add(arm);

    const head = new THREE.Mesh(mirrorHeadGeom, matMatteBlack);
    head.position.set(s * (halfW + 0.26), 2.12, halfL + 0.22);
    head.rotation.y = s * -0.14;
    head.castShadow = true;
    bodyGroup.add(head);
  }

  // ==========================================================================
  // 4. REAR FASCIA (Solid Clean TransJakarta Royal Blue — NO SSPACE / NO Purple!)
  // ==========================================================================
  const rearLower = new THREE.Mesh(new THREE.BoxGeometry(SPEC.width - 0.16, 1.54, 0.24), matBodyBlue);
  rearLower.position.set(0, 1.13, -halfL + 0.12);
  rearLower.castShadow = true;
  rearLower.receiveShadow = true;
  bodyGroup.add(rearLower);

  const rearHeader = new THREE.Mesh(new THREE.BoxGeometry(SPEC.width - 0.16, 0.36, 0.24), matBodyBlue);
  rearHeader.position.set(0, 2.97, -halfL + 0.12);
  rearHeader.castShadow = true;
  bodyGroup.add(rearHeader);

  const rearTopCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, SPEC.width - 0.22, 14),
    matBodyBlue
  );
  rearTopCyl.rotation.z = Math.PI / 2;
  rearTopCyl.position.set(0, 3.05, -halfL + 0.095);
  bodyGroup.add(rearTopCyl);

  // Clean Dark-Tinted Rear Window (NO purple A logo)
  const rearWindowFrame = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.96, 0.10), matMatteBlack);
  rearWindowFrame.position.set(0, 2.34, -halfL + 0.06);
  bodyGroup.add(rearWindowFrame);

  const rearWindowGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.86), matRearTintedGlass);
  rearWindowGlass.position.set(0, 2.34, -halfL - 0.002);
  rearWindowGlass.rotation.y = Math.PI;
  rearWindowGlass.renderOrder = 2;
  bodyGroup.add(rearWindowGlass);

  // Two horizontal matte-black engine cooling louver vents
  for (const vy of [1.24, 1.04]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.085, 0.05), matMatteBlack);
    vent.position.set(0, vy, -halfL - 0.006);
    bodyGroup.add(vent);
  }

  // Vertical LED Taillight & Brake Light Clusters (tailLedMat flares on braking)
  for (const s of [-1, 1]) {
    const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.06), matMatteBlack);
    tailHousing.position.set(s * 1.02, 1.08, -halfL - 0.005);
    bodyGroup.add(tailHousing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.28, 0.05), tailLedMat);
    tailBar.position.set(s * 1.02, 1.14, -halfL - 0.022);
    engineGroup.add(tailBar);

    const turnAmber = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.05), matAmberMarker);
    turnAmber.position.set(s * 1.02, 0.93, -halfL - 0.022);
    bodyGroup.add(turnAmber);
  }

  // Rear Yellow Indonesian License Plate
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.025), matLicensePlate);
  rearPlate.position.set(0, 0.56, -halfL - 0.015);
  bodyGroup.add(rearPlate);

  // ==========================================================================
  // 5. ROOF PANEL & WHITE AERODYNAMIC HVAC / AC POD (CabGroup for Exploded View)
  // ==========================================================================
  const roofMain = new THREE.Mesh(
    new THREE.BoxGeometry(SPEC.width - 0.16, 0.10, SPEC.length - 0.24),
    matBodyBlue
  );
  roofMain.position.set(0, SPEC.bodyHeight - 0.05, 0.0);
  roofMain.castShadow = true;
  roofMain.receiveShadow = true;
  cabGroup.add(roofMain);

  // White Roof-Mounted HVAC / AC Pod
  const hvacShape = new THREE.Shape();
  hvacShape.moveTo(-3.45, 0.0);
  hvacShape.lineTo(3.45, 0.0);
  hvacShape.lineTo(3.05, 0.27);
  hvacShape.lineTo(-3.05, 0.27);
  hvacShape.closePath();

  const hvacGeom = new THREE.ExtrudeGeometry(hvacShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  hvacGeom.center();
  const hvacPod = new THREE.Mesh(hvacGeom, matLiveryWhite);
  hvacPod.rotation.y = Math.PI / 2;
  hvacPod.position.set(0, SPEC.bodyHeight + 0.135, -0.55);
  hvacPod.castShadow = true;
  hvacPod.receiveShadow = true;
  cabGroup.add(hvacPod);

  const hvacVentGeom = new THREE.BoxGeometry(0.46, 0.04, 0.52);
  for (const vx of [-0.42, 0.42]) {
    for (const vz of [1.45, -2.15]) {
      const vent = new THREE.Mesh(hvacVentGeom, matMatteBlack);
      vent.position.set(vx, SPEC.bodyHeight + 0.295, vz);
      cabGroup.add(vent);
    }
  }

  // ==========================================================================
  // 6. ENCLOSED PASSENGER CABIN & DRIVER COCKPIT INTERIOR
  // ==========================================================================
  const cabInteriorGroup = new THREE.Group();
  cabInteriorGroup.name = 'CabInteriorGroup';
  bodyGroup.add(cabInteriorGroup);

  // Center passenger aisle floor (fits cleanly inside wheelhouse backing walls, ZERO tire intersection!)
  const floorAisle = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 11.34), matCabinFloor);
  floorAisle.position.set(0, SPEC.floorY, 0.0);
  floorAisle.receiveShadow = true;
  cabInteriorGroup.add(floorAisle);

  // Side floor deck bays between wheel wells (front overhang, mid passenger zone, rear overhang)
  const floorBayMid = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 4.62), matCabinFloor);
  floorBayMid.position.set(0, SPEC.floorY, 0.30);
  cabInteriorGroup.add(floorBayMid);

  const floorBayFront = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 1.72), matCabinFloor);
  floorBayFront.position.set(0, SPEC.floorY, 4.86);
  cabInteriorGroup.add(floorBayFront);

  const floorBayRear = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 2.26), matCabinFloor);
  floorBayRear.position.set(0, SPEC.floorY, -4.56);
  cabInteriorGroup.add(floorBayRear);

  // Raised interior wheelhouse covers inside passenger cabin over all 4 wheel arches
  const wheelBoxCoverGeom = new THREE.BoxGeometry(0.56, 0.34, 1.46);
  for (const axleZ of [SPEC.frontAxleZ, SPEC.rearAxleZ]) {
    for (const s of [-1, 1]) {
      const box = new THREE.Mesh(wheelBoxCoverGeom, matCabinInnerWall);
      box.position.set(s * 0.88, 0.96, axleZ);
      cabInteriorGroup.add(box);
    }
  }

  const ceilingLiner = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.04, 11.24), matCabinInnerWall);
  ceilingLiner.position.set(0, 3.01, 0.0);
  cabInteriorGroup.add(ceilingLiner);

  // Subtle interior overhead LED ceiling light strips + soft cockpit fill light
  const matCeilingLed = new THREE.MeshStandardMaterial({
    color: 0xeaf2ff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  for (const lx of [-0.46, 0.46]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 9.6), matCeilingLed);
    strip.position.set(lx, 2.985, 0.15);
    cabInteriorGroup.add(strip);
  }
  const cabDomeLight = new THREE.PointLight(0xdbeafe, 2.6, 8.5, 1.4);
  cabDomeLight.position.set(0, 2.75, 4.65);
  cabInteriorGroup.add(cabDomeLight);

  // Solid interior lower side trim panels (kept strictly above wheelhouse height Y >= 1.15m!)
  for (const s of [-1, 1]) {
    const innerFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 3.24), matCabinInnerWall);
    innerFrontTrim.position.set(s * 1.13, 1.35, 2.81);
    cabInteriorGroup.add(innerFrontTrim);

    const innerRearTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 4.92), matCabinInnerWall);
    innerRearTrim.position.set(s * 1.13, 1.35, -3.14);
    cabInteriorGroup.add(innerRearTrim);
  }

  // Rear cabin bulkhead separating passenger salon from rear engine bay
  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.12, 0.08), matCabinInnerWall);
  rearBulkhead.position.set(0, 1.35, -5.58);
  cabInteriorGroup.add(rearBulkhead);

  // Driver Cockpit (Right-Hand Drive -X side) with illuminated digital instrument cluster
  const matDashSlate = new THREE.MeshStandardMaterial({
    color: 0x2b3444,
    metalness: 0.22,
    roughness: 0.52,
  });
  const dashBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.60, 0.56), matDashSlate);
  dashBox.position.set(-0.56, 1.12, 5.20);
  cabInteriorGroup.add(dashBox);

  const matDashGauge = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.5,
  });
  const dashGauge = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.04), matDashGauge);
  dashGauge.position.set(-0.68, 1.44, 5.10);
  dashGauge.rotation.x = -0.35;
  cabInteriorGroup.add(dashGauge);

  // Interior driver overhead sun-visor & interior rearview mirror (visible through windshield!)
  const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.11, 0.16), matDashSlate);
  sunVisor.position.set(0, 2.60, 5.62);
  sunVisor.rotation.x = 0.28;
  cabInteriorGroup.add(sunVisor);

  const innerMirror = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.04), matMatteBlack);
  innerMirror.position.set(0.05, 2.46, 5.56);
  cabInteriorGroup.add(innerMirror);

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), matDarkMetal);
  steerCol.position.set(-0.68, 1.48, 4.96);
  steerCol.rotation.x = 0.55;
  cabInteriorGroup.add(steerCol);

  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 22), matMatteBlack);
  steerWheel.position.set(-0.68, 1.62, 4.80);
  steerWheel.rotation.x = -0.95;
  cabInteriorGroup.add(steerWheel);

  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.48), matMatteBlack);
  driverSeat.position.set(-0.68, 1.38, 4.36);
  cabInteriorGroup.add(driverSeat);

  // Red Safety Box / Fire Extinguisher Cabinet on Front-Left (+X)
  const redSafetyBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.64, 0.34), matRedSafety);
  redSafetyBox.position.set(0.68, 1.18, 5.16);
  cabInteriorGroup.add(redSafetyBox);

  // Signature TransJakarta Safety-Yellow Overhead Grab Rails & Stanchion Poles
  const overheadRailGeom = new THREE.CylinderGeometry(0.024, 0.024, 9.2, 10);
  for (const rx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(overheadRailGeom, matYellowRail);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 2.52, -0.35);
    cabInteriorGroup.add(rail);
  }

  const poleGeom = new THREE.CylinderGeometry(0.022, 0.022, 2.22, 10);
  for (const px of [-0.62, 0.62]) {
    for (const pz of [3.85, 1.95, 1.10, -0.62, -2.25, -3.95]) {
      const pole = new THREE.Mesh(poleGeom, matYellowRail);
      pole.position.set(px, 1.92, pz);
      cabInteriorGroup.add(pole);
    }
  }

  // Yellow BRT Door Modesty Partitions
  const partitionGeom = new THREE.BoxGeometry(0.06, 1.52, 0.52);
  for (const s of [-1, 1]) {
    const p1 = new THREE.Mesh(partitionGeom, matYellowRail);
    p1.position.set(s * 0.90, 1.56, 1.14);
    cabInteriorGroup.add(p1);

    const p2 = new THREE.Mesh(partitionGeom, matYellowRail);
    p2.position.set(s * 0.90, 1.56, -0.64);
    cabInteriorGroup.add(p2);
  }

  // Hanging Hand Straps (alternating yellow & magenta-pink priority straps)
  const strapTetherGeom = new THREE.BoxGeometry(0.018, 0.22, 0.028);
  const strapRingGeom = new THREE.TorusGeometry(0.055, 0.014, 6, 12);
  for (const rx of [-0.52, 0.52]) {
    for (let i = 0; i < 12; i++) {
      const sz = 3.75 - i * 0.72;
      const matStrap = i % 3 === 0 ? matPinkStrap : matYellowRail;

      const tether = new THREE.Mesh(strapTetherGeom, matStrap);
      tether.position.set(rx, 2.39, sz);
      cabInteriorGroup.add(tether);

      const handle = new THREE.Mesh(strapRingGeom, matStrap);
      handle.rotation.y = Math.PI / 2;
      handle.position.set(rx, 2.24, sz);
      cabInteriorGroup.add(handle);
    }
  }

  // Blue Passenger Seats with Silver Tubular Frames
  const seatBaseGeom = new THREE.BoxGeometry(0.42, 0.08, 0.44);
  const seatBackGeom = new THREE.BoxGeometry(0.08, 0.52, 0.42);
  const seatFrameGeom = new THREE.BoxGeometry(0.04, 0.44, 0.04);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const sz = 3.85 - i * 0.56;
      const base = new THREE.Mesh(seatBaseGeom, matSeatBlue);
      base.position.set(s * 0.88, 1.24, sz);
      cabInteriorGroup.add(base);

      const back = new THREE.Mesh(seatBackGeom, matSeatBlue);
      back.position.set(s * 1.05, 1.52, sz);
      cabInteriorGroup.add(back);

      const leg = new THREE.Mesh(seatFrameGeom, matSeatFrame);
      leg.position.set(s * 0.74, 1.02, sz);
      cabInteriorGroup.add(leg);
    }
  }

  const fwdSeatBase = new THREE.BoxGeometry(0.46, 0.08, 0.44);
  const fwdSeatBack = new THREE.BoxGeometry(0.44, 0.54, 0.08);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const sz = -1.25 - i * 0.85;
      const base = new THREE.Mesh(fwdSeatBase, matSeatBlue);
      base.position.set(s * 0.84, 1.26, sz);
      cabInteriorGroup.add(base);

      const back = new THREE.Mesh(fwdSeatBack, matSeatBlue);
      back.position.set(s * 0.84, 1.54, sz - 0.19);
      cabInteriorGroup.add(back);
    }
  }

  // ==========================================================================
  // 7. INTERNAL CHASSIS, ENERGY PACK, REAR DRIVE, AXLES & AIR SUSPENSION
  // ==========================================================================
  const internals = buildTransjakartaInternals(chassisGroup, engineGroup);

  // ==========================================================================
  // 8. 4 HEAVY-DUTY 22.5" COMMERCIAL WHEELS (Resting cleanly on Y = 0)
  // ==========================================================================
  const wheelMaterials = {
    matTireRubber,
    matRimMetal,
    matDarkMetal,
    matDarkVent,
    matCaliper,
  };

  const wheelSpecs = [
    {
      id: 'FL',
      isFront: true,
      isLeft: true,
      baseX: SPEC.frontTrackX,
      baseY: SPEC.frontWheelR,
      baseZ: SPEC.frontAxleZ,
      radius: SPEC.frontWheelR,
      width: SPEC.frontTireW,
    },
    {
      id: 'FR',
      isFront: true,
      isLeft: false,
      baseX: -SPEC.frontTrackX,
      baseY: SPEC.frontWheelR,
      baseZ: SPEC.frontAxleZ,
      radius: SPEC.frontWheelR,
      width: SPEC.frontTireW,
    },
    {
      id: 'RL',
      isFront: false,
      isLeft: true,
      baseX: SPEC.rearTrackX,
      baseY: SPEC.rearWheelR,
      baseZ: SPEC.rearAxleZ,
      radius: SPEC.rearWheelR,
      width: SPEC.rearTireW,
    },
    {
      id: 'RR',
      isFront: false,
      isLeft: false,
      baseX: -SPEC.rearTrackX,
      baseY: SPEC.rearWheelR,
      baseZ: SPEC.rearAxleZ,
      radius: SPEC.rearWheelR,
      width: SPEC.rearTireW,
    },
  ];

  const frontTireGeom = buildContouredBusTireGeometry(SPEC.frontWheelR, SPEC.frontTireW);
  const rearTireGeom = buildContouredBusTireGeometry(SPEC.rearWheelR, SPEC.rearTireW);

  const wheels = wheelSpecs.map((ws) => {
    const w = createCommercialBusWheel(
      ws,
      wheelMaterials,
      ws.isFront ? frontTireGeom : rearTireGeom
    );
    group.add(w.steerPivot);
    return w;
  });

  // ==========================================================================
  // 9. ASSEMBLE & RETURN VEHICLE CONTRACT OBJECT
  // ==========================================================================
  const assembly = {
    id: 'transjakarta-bus',
    group,
    chassisGroup,
    wheels,
    paintMaterials: [matBodyBlue],
    tailLedMat,
    fanRotors: [],
    parts: {
      bodyGroup,
      cabGroup,
      engineGroup,
      frameGroup: internals.frameGroup,
      batteryGroup: internals.batteryGroup,
      engineInternalGroup: internals.engineInternalGroup,
      frontAxleGroup: internals.frontAxleGroup,
      rearAxleGroup: internals.rearAxleGroup,
      suspensionGroups: internals.suspensionGroups,
      cabInteriorGroup: null,
    },
  };

  assembly.dispose = () => disposeVehicleAssembly(assembly);
  return assembly;
}
