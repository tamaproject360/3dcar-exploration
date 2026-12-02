import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  createCsmBodyPaintMaterial,
} from '../../materials/carShaders.js';
import { disposeVehicleAssembly } from '../contract.js';
import { MINI_CAR_SPEC as SPEC } from './index.js';

function loadPbrMap(loader, url, { isColor = false, repeat = [2, 2] } = {}) {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

/**
 * Loads the Blender (bpy 5.3.0) Mini Car GLB asset, upgrades its materials
 * to CAR STUDIO CSM shaders + CC0 1K Poly Haven PBR textures, and rigs the
 * 4-wheel steerPivot -> spinGroup hierarchy plus internal X-Ray / Exploded groups.
 */
export async function buildMiniCar() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('/models/vehicles/mini-car/mini_car.glb');
  const raw = gltf.scene;
  raw.updateMatrixWorld(true);

  const texLoader = new THREE.TextureLoader();
  const metalBase = '/textures/vehicles/mini-car/metal_plate';
  const rubberBase = '/textures/vehicles/mini-car/rubber';

  // Upgraded CAR STUDIO materials
  const matBodySilver = createCsmBodyPaintMaterial(SPEC.colors.bodySilver);
  // Deep pitch-black gloss glass blending seamlessly with the piano-black greenhouse
  const matCabGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x030406),
    metalness: 0.08,
    roughness: 0.03,
    ior: 1.52,
    reflectivity: 0.92,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.35,
  });
  const matCabGlossBlack = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(SPEC.colors.cabGlossBlack),
    metalness: 0.16,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.65,
  });

  const matMatteTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SPEC.colors.matteTrim),
    normalMap: loadPbrMap(texLoader, `${rubberBase}/normal.jpg`, { repeat: [4, 4] }),
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughnessMap: loadPbrMap(texLoader, `${rubberBase}/roughness.jpg`, { repeat: [4, 4] }),
    metalness: 0.22,
    roughness: 0.56,
    envMapIntensity: 0.95,
  });

  const matTireRubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x181a20),
    normalMap: loadPbrMap(texLoader, `${rubberBase}/normal.jpg`, { repeat: [6, 2] }),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: loadPbrMap(texLoader, `${rubberBase}/roughness.jpg`, { repeat: [6, 2] }),
    metalness: 0.04,
    roughness: 0.78,
    envMapIntensity: 0.75,
  });

  const matAlloySilver = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe2e7ef),
    normalMap: loadPbrMap(texLoader, `${metalBase}/normal.jpg`, { repeat: [2, 2] }),
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughnessMap: loadPbrMap(texLoader, `${metalBase}/roughness.jpg`, { repeat: [2, 2] }),
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.60,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.85,
  });

  const matChromeSilver = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf2f5fa),
    metalness: 0.94,
    roughness: 0.10,
    clearcoat: 0.85,
    clearcoatRoughness: 0.05,
    envMapIntensity: 2.0,
  });

  const matBrakeRotor = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x949ca8),
    normalMap: loadPbrMap(texLoader, `${metalBase}/normal.jpg`, { repeat: [3, 3] }),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: loadPbrMap(texLoader, `${metalBase}/roughness.jpg`, { repeat: [3, 3] }),
    metalness: 0.88,
    roughness: 0.34,
    envMapIntensity: 1.35,
  });

  const matLedWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SPEC.colors.headlightLed),
    emissive: new THREE.Color(0xeef5ff),
    emissiveIntensity: 2.35,
    roughness: 0.15,
    toneMapped: false,
  });

  const matLedAmber = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SPEC.colors.signalAmberLed),
    emissive: new THREE.Color(0xf07814),
    emissiveIntensity: 2.3,
    roughness: 0.20,
    toneMapped: false,
  });

  const tailLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xa80008),
    emissive: new THREE.Color(0xff0206),
    emissiveIntensity: 1.55,
    roughness: 0.18,
    toneMapped: false,
  });

  const matInternalFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3a4250),
    metalness: 0.78,
    roughness: 0.36,
  });

  const matInternalBattery = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x263242),
    metalness: 0.45,
    roughness: 0.42,
  });

  const matHvOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xff6a14),
    metalness: 0.22,
    roughness: 0.32,
  });

  const materialMap = {
    BodySilverMat: matBodySilver,
    CabGlossBlackMat: matCabGlossBlack,
    ObsidianGlassMat: matCabGlass,
    MatteTrimMat: matMatteTrim,
    TireRubberMat: matTireRubber,
    AlloySilverMat: matAlloySilver,
    ChromeSilverMat: matChromeSilver,
    BrakeRotorMat: matBrakeRotor,
    LedWhiteMat: matLedWhite,
    LedAmberMat: matLedAmber,
    LedRedMat: tailLedMat,
    InternalFrameMat: matInternalFrame,
    InternalBatMat: matInternalBattery,
    HvOrangeMat: matHvOrange,
  };

  // Track original GLTF materials to dispose cleanly after replacement
  const replacedGlbMats = new Set();

  const upgradeObjectMaterials = (rootObj, { castShadow = true } = {}) => {
    if (!rootObj) return;
    rootObj.traverse((obj) => {
      if (!obj.isMesh) return;
      const isLight = obj.name.startsWith('Light_');
      obj.castShadow = castShadow && !isLight;
      obj.receiveShadow = !isLight;

      const swapMat = (m) => {
        if (!m) return m;
        const upgraded = materialMap[m.name];
        if (upgraded) {
          replacedGlbMats.add(m);
          return upgraded;
        }
        return m;
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(swapMat);
      } else {
        obj.material = swapMat(obj.material);
      }
    });
  };

  // Assemble semantic CAR STUDIO hierarchy
  const group = new THREE.Group();
  group.name = 'mini-car';

  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'ChassisGroup';
  group.add(chassisGroup);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BodyGroup';
  const cabGroup = new THREE.Group();
  cabGroup.name = 'CabGroup';
  const engineGroup = new THREE.Group();
  engineGroup.name = 'EngineGroup';
  const frameGroup = new THREE.Group();
  frameGroup.name = 'FrameGroup';
  const batteryGroup = new THREE.Group();
  batteryGroup.name = 'BatteryGroup';
  const frontAxleGroup = new THREE.Group();
  frontAxleGroup.name = 'FrontAxleGroup';
  const rearAxleGroup = new THREE.Group();
  rearAxleGroup.name = 'RearAxleGroup';
  const cabInteriorGroup = new THREE.Group();
  cabInteriorGroup.name = 'CabInteriorGroup';

  chassisGroup.add(
    bodyGroup,
    cabGroup,
    engineGroup,
    frameGroup,
    batteryGroup,
    frontAxleGroup,
    rearAxleGroup
  );
  frameGroup.add(cabInteriorGroup);

  const moveNodeTo = (nodeName, targetGroup, { castShadow = true, isCable = false } = {}) => {
    const node = raw.getObjectByName(nodeName);
    if (!node) return null;
    node.parent?.remove(node);
    upgradeObjectMaterials(node, { castShadow });
    if (isCable) {
      node.traverse((obj) => {
        if (obj.isMesh) obj.userData.xrayRole = 'cable';
      });
    }
    targetGroup.add(node);
    return node;
  };

  // Exterior body + trim + lights -> bodyGroup
  moveNodeTo('Body_Silver', bodyGroup);
  moveNodeTo('Trim_And_Lights', bodyGroup);

  // Two-tone gloss black cabin + glass + mirrors + handles -> cabGroup
  moveNodeTo('Cab_Greenhouse', cabGroup);

  // Internal EV sub-assemblies (hidden in Showcase, revealed in X-Ray / Wireframe / Exploded)
  moveNodeTo('Internal_Frame', frameGroup);
  moveNodeTo('Internal_Battery', batteryGroup);
  moveNodeTo('Internal_Battery_Cables', batteryGroup, { isCable: true });
  const engineInternalGroup = moveNodeTo('Internal_Motor', engineGroup);
  moveNodeTo('Internal_Axle_Front', frontAxleGroup);
  moveNodeTo('Internal_Axle_Rear', rearAxleGroup);
  moveNodeTo('Internal_Cab_Interior', cabInteriorGroup);

  const suspensionDefs = [
    { id: 'FL', nodeName: 'Internal_Susp_FL', isFront: true, side: 1 },
    { id: 'FR', nodeName: 'Internal_Susp_FR', isFront: true, side: -1 },
    { id: 'RL', nodeName: 'Internal_Susp_RL', isFront: false, side: 1 },
    { id: 'RR', nodeName: 'Internal_Susp_RR', isFront: false, side: -1 },
  ];
  const suspensionGroups = [];
  for (const sd of suspensionDefs) {
    const sg = new THREE.Group();
    sg.name = `Suspension_${sd.id}`;
    sg.visible = false;
    moveNodeTo(sd.nodeName, sg);
    chassisGroup.add(sg);
    suspensionGroups.push({ group: sg, side: sd.side, isFront: sd.isFront });
  }

  // Hide internal assemblies at rest in Showcase mode
  frameGroup.visible = false;
  batteryGroup.visible = false;
  if (engineInternalGroup) engineInternalGroup.visible = false;
  frontAxleGroup.visible = false;
  rearAxleGroup.visible = false;
  cabInteriorGroup.visible = false;

  // Rig 4 wheels & non-rotating brake calipers:
  // Order [FR(-X), FL(+X), RR(-X), RL(+X)] aligns both IDs and DriveController lateral roll indices.
  const wheelDefs = [
    { id: 'FR', wheelName: 'Wheel_FR', brakeName: 'Brake_FR', isFront: true, isLeft: false, x: -SPEC.frontTrackX, z: SPEC.frontAxleZ, r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'FL', wheelName: 'Wheel_FL', brakeName: 'Brake_FL', isFront: true, isLeft: true,  x:  SPEC.frontTrackX, z: SPEC.frontAxleZ, r: SPEC.frontWheelR, w: SPEC.frontTireW },
    { id: 'RR', wheelName: 'Wheel_RR', brakeName: 'Brake_RR', isFront: false, isLeft: false, x: -SPEC.rearTrackX, z: SPEC.rearAxleZ,  r: SPEC.rearWheelR,  w: SPEC.rearTireW },
    { id: 'RL', wheelName: 'Wheel_RL', brakeName: 'Brake_RL', isFront: false, isLeft: true,  x:  SPEC.rearTrackX, z: SPEC.rearAxleZ,  r: SPEC.rearWheelR,  w: SPEC.rearTireW },
  ];

  const wheels = [];
  for (const wd of wheelDefs) {
    const steerPivot = new THREE.Group();
    steerPivot.name = `SteerPivot_${wd.id}`;
    const spinGroup = new THREE.Group();
    spinGroup.name = `SpinGroup_${wd.id}`;
    steerPivot.add(spinGroup);

    const wheelObj = raw.getObjectByName(wd.wheelName);
    const brakeObj = raw.getObjectByName(wd.brakeName);

    const baseX = wheelObj ? wheelObj.position.x : wd.x;
    const baseY = wheelObj ? wheelObj.position.y : wd.r;
    const baseZ = wheelObj ? wheelObj.position.z : wd.z;
    steerPivot.position.set(baseX, baseY, baseZ);

    if (wheelObj) {
      wheelObj.parent?.remove(wheelObj);
      wheelObj.position.set(0, 0, 0);
      upgradeObjectMaterials(wheelObj);
      spinGroup.add(wheelObj);
    }

    if (brakeObj) {
      brakeObj.parent?.remove(brakeObj);
      brakeObj.position.set(0, 0, 0);
      upgradeObjectMaterials(brakeObj);
      steerPivot.add(brakeObj);
    }

    group.add(steerPivot);
    wheels.push({
      id: wd.id,
      isFront: wd.isFront,
      isLeft: wd.isLeft,
      baseX,
      baseY,
      baseZ,
      radius: wd.r,
      width: wd.w,
      steerPivot,
      spinGroup,
    });
  }

  // Dispose unused placeholder GLB materials
  replacedGlbMats.forEach((m) => m?.dispose?.());

  const assembly = {
    id: 'mini-car',
    group,
    chassisGroup,
    wheels,
    fanRotors: [],
    tailLedMat,
    matBodySilver,
    paintMaterials: [matBodySilver],
    parts: {
      bodyGroup,
      cabGroup,
      engineGroup,
      frameGroup,
      batteryGroup,
      engineInternalGroup,
      frontAxleGroup,
      rearAxleGroup,
      suspensionGroups,
      cabInteriorGroup,
    },
  };

  assembly.dispose = () => disposeVehicleAssembly(assembly);
  return assembly;
}
