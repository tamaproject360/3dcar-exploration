import * as THREE from 'three';
import { TRANSJAKARTA_BUS_SPEC as SPEC } from './index.js';

/**
 * Builds the internal heavy-duty bus chassis, underfloor energy pack, rear drivetrain,
 * front/rear beam axles, and 4-corner air-spring suspension for X-Ray and Exploded View.
 */
export function buildTransjakartaInternals(chassisGroup, engineGroup) {
  const matSteelFrame = new THREE.MeshStandardMaterial({
    color: 0x2b323d,
    metalness: 0.78,
    roughness: 0.38,
  });
  const matAlloyCast = new THREE.MeshStandardMaterial({
    color: 0x7c8694,
    metalness: 0.84,
    roughness: 0.28,
  });
  const matDarkDrive = new THREE.MeshStandardMaterial({
    color: 0x1e242d,
    metalness: 0.65,
    roughness: 0.45,
  });
  const matBatteryCase = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    metalness: 0.55,
    roughness: 0.36,
  });
  const matAirBellow = new THREE.MeshStandardMaterial({
    color: 0x171a1f,
    metalness: 0.15,
    roughness: 0.78,
  });
  const matHvCable = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: 0xff5500,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  // 1. Heavy-Duty Ladder Frame (twin longitudinal C-rails + crossmembers)
  const frameGroup = new THREE.Group();
  frameGroup.name = 'FrameGroup';
  const railGeom = new THREE.BoxGeometry(0.14, 0.22, 10.9);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(railGeom, matSteelFrame);
    rail.position.set(s * 0.56, 0.58, 0.0);
    rail.castShadow = true;
    frameGroup.add(rail);
  }
  const crossGeom = new THREE.BoxGeometry(1.32, 0.14, 0.12);
  const crossZPositions = [-5.25, -4.15, -2.70, -1.25, 0.0, 1.45, 3.30, 4.55, 5.30];
  for (const z of crossZPositions) {
    const cross = new THREE.Mesh(crossGeom, matSteelFrame);
    cross.position.set(0, 0.58, z);
    frameGroup.add(cross);
  }
  // Outrigger floor support beams
  const outriggerGeom = new THREE.BoxGeometry(2.26, 0.07, 0.08);
  for (const z of [-4.6, -1.6, 0.6, 2.2, 4.7]) {
    const out = new THREE.Mesh(outriggerGeom, matSteelFrame);
    out.position.set(0, 0.68, z);
    frameGroup.add(out);
  }
  chassisGroup.add(frameGroup);

  // 2. Underfloor Energy / Battery Pack + HV Orange Cables
  const batteryGroup = new THREE.Group();
  batteryGroup.name = 'BatteryGroup';
  const packHousing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 3.75), matBatteryCase);
  packHousing.position.set(0, 0.56, 0.35);
  batteryGroup.add(packHousing);

  const cellGeom = new THREE.BoxGeometry(0.32, 0.27, 0.68);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cell = new THREE.Mesh(cellGeom, matAlloyCast);
      cell.position.set(-0.54 + col * 0.36, 0.58, -1.05 + row * 0.92);
      batteryGroup.add(cell);
    }
  }

  // HV Cables running from underfloor pack to rear drive unit
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.28, 0.66, 0.20),
      new THREE.Vector3(s * 0.34, 0.66, -1.40),
      new THREE.Vector3(s * 0.30, 0.72, -3.20),
      new THREE.Vector3(s * 0.24, 0.84, -4.35),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 8, false), matHvCable);
    cable.userData.xrayRole = 'cable';
    batteryGroup.add(cable);
  }
  chassisGroup.add(batteryGroup);

  // 3. Rear Traction Drive Unit & Cooling Assembly
  const engineInternalGroup = new THREE.Group();
  engineInternalGroup.name = 'EngineInternalGroup';
  const motorBlock = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 1.38), matAlloyCast);
  motorBlock.position.set(0, 0.86, -4.65);
  engineInternalGroup.add(motorBlock);

  const inverterBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.78), matDarkDrive);
  inverterBox.position.set(0, 1.34, -4.55);
  engineInternalGroup.add(inverterBox);

  // Rear cooling radiator & twin fans
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.78, 0.16), matDarkDrive);
  radiator.position.set(0, 0.92, -5.45);
  engineInternalGroup.add(radiator);

  // Driveshaft linking rear traction motor to rear portal axle
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.55, 14), matAlloyCast);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0.68, -3.45);
  engineInternalGroup.add(shaft);

  // Rear HV busbar loop
  const rearBusbar = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.028, 8, 20, Math.PI),
    matHvCable
  );
  rearBusbar.position.set(0, 1.24, -4.65);
  rearBusbar.userData.xrayRole = 'cable';
  engineInternalGroup.add(rearBusbar);
  (engineGroup || chassisGroup).add(engineInternalGroup);

  // 4. Heavy-Duty Front Steer Axle
  const frontAxleGroup = new THREE.Group();
  frontAxleGroup.name = 'FrontAxleGroup';
  const frontBeam = new THREE.Mesh(
    new THREE.BoxGeometry(SPEC.frontTrackX * 2 - 0.18, 0.14, 0.16),
    matSteelFrame
  );
  frontBeam.position.set(0, SPEC.frontWheelR, SPEC.frontAxleZ);
  frontAxleGroup.add(frontBeam);

  const tieRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, SPEC.frontTrackX * 2 - 0.24, 10),
    matAlloyCast
  );
  tieRod.rotation.z = Math.PI / 2;
  tieRod.position.set(0, SPEC.frontWheelR - 0.06, SPEC.frontAxleZ - 0.14);
  frontAxleGroup.add(tieRod);
  chassisGroup.add(frontAxleGroup);

  // 5. Heavy-Duty Rear Portal Drive Axle
  const rearAxleGroup = new THREE.Group();
  rearAxleGroup.name = 'RearAxleGroup';
  const rearTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, SPEC.rearTrackX * 2 - 0.14, 16),
    matSteelFrame
  );
  rearTube.rotation.z = Math.PI / 2;
  rearTube.position.set(0, SPEC.rearWheelR, SPEC.rearAxleZ);
  rearAxleGroup.add(rearTube);

  const diffHousing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), matAlloyCast);
  diffHousing.scale.set(1.15, 0.95, 1.15);
  diffHousing.position.set(0, SPEC.rearWheelR, SPEC.rearAxleZ);
  rearAxleGroup.add(diffHousing);
  chassisGroup.add(rearAxleGroup);

  // 6. 4-Corner Heavy-Duty Air-Spring Suspension
  const suspensionGroups = [];
  const corners = [
    { id: 'FL', isFront: true,  isLeft: true,  x: SPEC.frontTrackX - 0.28, z: SPEC.frontAxleZ },
    { id: 'FR', isFront: true,  isLeft: false, x: -(SPEC.frontTrackX - 0.28), z: SPEC.frontAxleZ },
    { id: 'RL', isFront: false, isLeft: true,  x: SPEC.rearTrackX - 0.28,  z: SPEC.rearAxleZ },
    { id: 'RR', isFront: false, isLeft: false, x: -(SPEC.rearTrackX - 0.28), z: SPEC.rearAxleZ },
  ];

  const bellowGeom = new THREE.CylinderGeometry(0.13, 0.14, 0.34, 14);
  const damperGeom = new THREE.CylinderGeometry(0.036, 0.036, 0.42, 10);
  const armGeom = new THREE.BoxGeometry(0.09, 0.09, 0.62);

  for (const c of corners) {
    const sg = new THREE.Group();
    sg.name = `Suspension_${c.id}`;
    sg.userData = { isFront: c.isFront, isLeft: c.isLeft };

    const bellow = new THREE.Mesh(bellowGeom, matAirBellow);
    bellow.position.set(c.x, 0.72, c.z);
    sg.add(bellow);

    const damper = new THREE.Mesh(damperGeom, matHvCable);
    damper.position.set(c.x, 0.74, c.z + (c.isFront ? -0.18 : 0.18));
    damper.userData.xrayRole = 'cable';
    sg.add(damper);

    const arm = new THREE.Mesh(armGeom, matSteelFrame);
    arm.position.set(c.x, 0.56, c.z + (c.isFront ? -0.22 : 0.22));
    sg.add(arm);

    chassisGroup.add(sg);
    suspensionGroups.push({
      group: sg,
      side: c.isLeft ? 1 : -1,
      isFront: c.isFront,
    });
  }

  return {
    frameGroup,
    batteryGroup,
    engineInternalGroup,
    frontAxleGroup,
    rearAxleGroup,
    suspensionGroups,
  };
}
