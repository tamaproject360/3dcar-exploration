import * as THREE from 'three';

/**
 * Builds detailed internal automotive mechanical assemblies for Exploded View:
 * - Carbon-titanium monocoque spaceframe (frameGroup)
 * - Structural high-voltage underfloor battery pack (batteryGroup)
 * - Electric tri-motor drive unit & inverter core (engineInternalGroup)
 * - Front & rear AWD drive axles with differentials & CV boots (frontAxleGroup, rearAxleGroup)
 * - 4-corner double-wishbone coilover suspension with real 3D helical springs (suspensionGroups)
 * - Minimalist cockpit tub inside the panoramic canopy (cabInteriorGroup)
 */
export function buildInternalAssemblies(SPEC, sharedMats) {
  const { matMatteTrim, matTitaniumBronze, matDarkInner } = sharedMats;

  const matCarbonFrame = new THREE.MeshPhysicalMaterial({
    color: 0x262a33,
    metalness: 0.45,
    roughness: 0.36,
    clearcoat: 0.4,
  });

  const matMachinedAlum = new THREE.MeshStandardMaterial({
    color: 0xa8b0ba,
    metalness: 0.88,
    roughness: 0.24,
  });

  const matCopperCoil = new THREE.MeshStandardMaterial({
    color: 0xc8743c,
    metalness: 0.9,
    roughness: 0.24,
  });

  const matHvOrange = new THREE.MeshStandardMaterial({
    color: 0xe86a18,
    emissive: 0x5c2204,
    emissiveIntensity: 0.35,
    metalness: 0.2,
    roughness: 0.42,
  });

  const matBatteryCell = new THREE.MeshStandardMaterial({
    color: 0x1c2532,
    metalness: 0.55,
    roughness: 0.34,
  });

  const matSpringGold = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    metalness: 0.85,
    roughness: 0.22,
  });

  const matCockpit = new THREE.MeshStandardMaterial({
    color: 0x161920,
    metalness: 0.12,
    roughness: 0.72,
  });

  const addShadow = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // ==========================================================================
  // 1. FRAME (Carbon-Titanium Monocoque Spaceframe + Front/Rear Crash Subframes)
  // ==========================================================================
  const frameGroup = new THREE.Group();

  // Twin sculpted side chassis rails
  for (const side of [-1, 1]) {
    const mainRail = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 3.28), matCarbonFrame));
    mainRail.position.set(side * 0.54, 0.31, -0.02);
    frameGroup.add(mainRail);

    // Upper sill rocker structural beam
    const upperBeam = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 1.75), matMachinedAlum));
    upperBeam.position.set(side * 0.62, 0.43, -0.04);
    frameGroup.add(upperBeam);

    // Front & rear suspension strut towers
    for (const tz of [SPEC.frontAxleZ, SPEC.rearAxleZ]) {
      const tower = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.26, 16), matMachinedAlum));
      tower.position.set(side * 0.54, 0.48, tz);
      frameGroup.add(tower);
    }
  }

  // Center carbon backbone spine tunnel
  const centerSpine = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 2.25), matCarbonFrame));
  centerSpine.position.set(0, 0.39, -0.05);
  frameGroup.add(centerSpine);

  // Structural crossmembers (front crash beam, firewall, rear bulkhead, rear crash beam)
  const crossZ = [1.66, 1.24, 0.76, -0.82, -1.26, -1.68];
  for (const cz of crossZ) {
    const w = Math.abs(cz) > 1.5 ? 1.18 : 1.16;
    const beam = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, 0.085, 0.09), matCarbonFrame));
    beam.position.set(0, 0.31, cz);
    frameGroup.add(beam);
  }

  // Sculpted front firewall & rear roll-hoop structural arch
  const frontBulkhead = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.26, 0.06), matCarbonFrame));
  frontBulkhead.position.set(0, 0.48, 0.78);
  frameGroup.add(frontBulkhead);

  const rearBulkhead = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.30, 0.07), matCarbonFrame));
  rearBulkhead.position.set(0, 0.50, -0.84);
  frameGroup.add(rearBulkhead);

  // Front & rear tubular aluminum crash-box horns
  for (const side of [-1, 1]) {
    const fHorn = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), matMachinedAlum));
    fHorn.position.set(side * 0.42, 0.31, 1.82);
    frameGroup.add(fHorn);

    const rHorn = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.26), matMachinedAlum));
    rHorn.position.set(side * 0.42, 0.31, -1.80);
    frameGroup.add(rHorn);
  }

  // ==========================================================================
  // 2. BATTERY (Underfloor Structural Lithium-Ion High-Voltage Pack)
  // ==========================================================================
  const batteryGroup = new THREE.Group();

  // Protective anodized base tray
  const batTray = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.045, 1.56), matMachinedAlum));
  batTray.position.set(0, 0.185, -0.02);
  batteryGroup.add(batTray);

  // 8 Segmented Lithium-Ion Cell Modules (2 columns × 4 rows)
  for (let row = 0; row < 4; row++) {
    for (const col of [-1, 1]) {
      const mod = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.082, 0.32), matBatteryCell));
      mod.position.set(col * 0.255, 0.245, -0.56 + row * 0.36);
      batteryGroup.add(mod);

      // Brushed metallic cooling plate lid on each module
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.012, 0.28), matMachinedAlum);
      lid.position.set(col * 0.255, 0.290, -0.56 + row * 0.36);
      batteryGroup.add(lid);
    }
  }

  // Central orange High-Voltage busbar conduit & front/rear junction headers
  const hvSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.68, 12), matHvOrange);
  hvSpine.rotation.x = Math.PI / 2;
  hvSpine.position.set(0, 0.285, -0.02);
  hvSpine.userData.xrayRole = 'cable';
  batteryGroup.add(hvSpine);

  // Twin curved HV power cable runs from Battery rearward into Engine/Inverter & forward to front drive
  for (const side of [-1, 1]) {
    const rearCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.28, -0.76),
      new THREE.Vector3(side * 0.16, 0.34, -1.04),
      new THREE.Vector3(side * 0.13, 0.48, -1.26),
      new THREE.Vector3(side * 0.11, 0.56, -1.42),
    ]);
    const rearCable = new THREE.Mesh(new THREE.TubeGeometry(rearCableCurve, 18, 0.018, 8, false), matHvOrange);
    rearCable.userData.xrayRole = 'cable';
    batteryGroup.add(rearCable);

    const frontCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.12, 0.28, 0.72),
      new THREE.Vector3(side * 0.14, 0.33, 1.02),
      new THREE.Vector3(side * 0.10, 0.37, 1.28),
    ]);
    const frontCable = new THREE.Mesh(new THREE.TubeGeometry(frontCableCurve, 14, 0.015, 8, false), matHvOrange);
    frontCable.userData.xrayRole = 'cable';
    batteryGroup.add(frontCable);
  }

  const bmsBox = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.18), matHvOrange));
  bmsBox.position.set(0, 0.270, 0.74);
  bmsBox.userData.xrayRole = 'cable';
  batteryGroup.add(bmsBox);

  // ==========================================================================
  // 3. ENGINE (Internal Rear Tri-Motor Electric Powertrain + Inverter Core)
  // ==========================================================================
  const engineInternalGroup = new THREE.Group();

  // Central dual-stator transverse electric drive motor drum
  const motorDrum = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.88, 28), matMachinedAlum));
  motorDrum.rotation.z = Math.PI / 2;
  motorDrum.position.set(0, 0.41, -1.48);
  engineInternalGroup.add(motorDrum);

  // Copper rotor/stator end-bells & cooling ribs
  for (const sx of [-0.36, -0.18, 0, 0.18, 0.36]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.012, 10, 28), matCarbonFrame);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(sx, 0.41, -1.48);
    engineInternalGroup.add(rib);
  }

  for (const side of [-1, 1]) {
    const copperBell = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.055, 24), matCopperCoil);
    copperBell.rotation.z = Math.PI / 2;
    copperBell.position.set(side * 0.46, 0.41, -1.48);
    engineInternalGroup.add(copperBell);
  }

  // Top-mounted Silicon-Carbide Power Inverter & Cooling Manifold
  const inverter = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.42), matCarbonFrame));
  inverter.position.set(0, 0.58, -1.52);
  engineInternalGroup.add(inverter);

  for (let f = -4; f <= 4; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.024, 0.016), matMachinedAlum);
    fin.position.set(0, 0.642, -1.52 + f * 0.042);
    engineInternalGroup.add(fin);
  }

  // High-voltage orange 3-phase power cables linking inverter to motor
  for (const cx of [-0.12, 0, 0.12]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10), matHvOrange);
    cable.position.set(cx, 0.51, -1.26);
    cable.rotation.x = 0.32;
    cable.userData.xrayRole = 'cable';
    engineInternalGroup.add(cable);
  }

  // Compressed cold-gas thruster pressure plenum tank feeding the 4 rear nozzles
  const gasTank = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.86, 22), matTitaniumBronze));
  gasTank.rotation.z = Math.PI / 2;
  gasTank.position.set(0, 0.48, -1.80);
  engineInternalGroup.add(gasTank);

  // ==========================================================================
  // 4. AXLES (Front & Rear AWD Drive Half-Shafts, Differentials & CV Boots)
  // ==========================================================================
  function buildAxleUnit(zPos, yPos, halfSpan) {
    const axle = new THREE.Group();

    // Central differential gearbox housing
    const diff = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), matMachinedAlum));
    diff.scale.set(1.25, 0.92, 1.05);
    diff.position.set(0, yPos, zPos);
    axle.add(diff);

    // Left & right machined steel half-shafts
    const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, halfSpan * 2, 16), matMachinedAlum));
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0, yPos, zPos);
    axle.add(shaft);

    // Ribbed rubber inner & outer CV joint boots
    for (const side of [-1, 1]) {
      for (const bx of [0.24, halfSpan - 0.12]) {
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.11, 14), matMatteTrim);
        boot.rotation.z = Math.PI / 2;
        boot.position.set(side * bx, yPos, zPos);
        axle.add(boot);
      }
      // Hub flange end
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 18), matTitaniumBronze);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(side * halfSpan, yPos, zPos);
      axle.add(flange);
    }

    return axle;
  }

  const frontAxleGroup = buildAxleUnit(SPEC.frontAxleZ, SPEC.frontWheelR, 0.72);
  const rearAxleGroup = buildAxleUnit(SPEC.rearAxleZ, SPEC.rearWheelR, 0.70);

  // ==========================================================================
  // 5. SUSPENSION (4 Corners: Double-Wishbone A-Arms + Real 3D Helical Coilovers)
  // ==========================================================================
  function createCoilSpringGeom(radius, height, turns) {
    const pts = [];
    const steps = turns * 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, 0.009, 6, false);
  }

  const sharedSpringGeom = createCoilSpringGeom(0.036, 0.21, 7);

  function buildSuspensionCorner(side, zPos, hubY) {
    // side = -1 (Right, -X) or +1 (Left, +X)
    const susp = new THREE.Group();
    const innerX = side * 0.44;
    const outerX = side * 0.72;

    const addLink = (p1, p2, r = 0.014, mat = matMachinedAlum) => {
      const v1 = new THREE.Vector3(...p1);
      const v2 = new THREE.Vector3(...p2);
      const dir = new THREE.Vector3().subVectors(v2, v1);
      const len = dir.length();
      const mesh = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat));
      mesh.position.copy(v1).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      susp.add(mesh);
    };

    // Lower double-wishbone A-arm
    addLink([innerX, hubY - 0.09, zPos + 0.14], [outerX, hubY - 0.07, zPos], 0.015);
    addLink([innerX, hubY - 0.09, zPos - 0.14], [outerX, hubY - 0.07, zPos], 0.015);

    // Upper double-wishbone A-arm
    addLink([innerX, hubY + 0.11, zPos + 0.11], [outerX, hubY + 0.09, zPos], 0.013);
    addLink([innerX, hubY + 0.11, zPos - 0.11], [outerX, hubY + 0.09, zPos], 0.013);

    // Upright steering/hub knuckle
    const upright = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.21, 0.085), matCarbonFrame));
    upright.position.set(outerX, hubY + 0.01, zPos);
    susp.add(upright);

    // Tilted coilover shock absorber + real 3D gold helical spring
    const coilGroup = new THREE.Group();
    coilGroup.position.set(side * 0.58, hubY + 0.11, zPos);
    coilGroup.rotation.z = side * 0.30;

    const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 12), matDarkInner);
    coilGroup.add(damper);

    const springMesh = new THREE.Mesh(sharedSpringGeom, matSpringGold);
    coilGroup.add(springMesh);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14), matTitaniumBronze);
    topCap.position.y = 0.115;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14), matTitaniumBronze);
    botCap.position.y = -0.115;
    coilGroup.add(topCap, botCap);

    susp.add(coilGroup);
    return susp;
  }

  const suspensionGroups = [
    { id: 'FL', side: -1, isFront: true,  group: buildSuspensionCorner(-1, SPEC.frontAxleZ, SPEC.frontWheelR) },
    { id: 'FR', side:  1, isFront: true,  group: buildSuspensionCorner( 1, SPEC.frontAxleZ, SPEC.frontWheelR) },
    { id: 'RL', side: -1, isFront: false, group: buildSuspensionCorner(-1, SPEC.rearAxleZ,  SPEC.rearWheelR) },
    { id: 'RR', side:  1, isFront: false, group: buildSuspensionCorner( 1, SPEC.rearAxleZ,  SPEC.rearWheelR) },
  ];

  // ==========================================================================
  // 6. CAB INTERIOR (Sleek Minimalist Cockpit Tub inside Panoramic Glass Canopy)
  // ==========================================================================
  const cabInteriorGroup = new THREE.Group();

  const dash = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.13, 0.36), matCockpit));
  dash.position.set(0, 0.72, 0.54);
  cabInteriorGroup.add(dash);

  // Subtle center display screen inside cockpit
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.14, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x162235, emissive: 0x2665b8, emissiveIntensity: 0.9 })
  );
  screen.position.set(0, 0.78, 0.34);
  screen.rotation.x = -0.25;
  cabInteriorGroup.add(screen);

  // Futuristic Yoke Steering Wheel
  const yoke = new THREE.Group();
  yoke.position.set(0.33, 0.76, 0.30);
  yoke.rotation.x = 0.25;
  const yBot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.024, 0.024), matMachinedAlum);
  yBot.position.y = -0.05;
  const yL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.10, 0.024), matCockpit);
  yL.position.x = -0.115;
  const yR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.10, 0.024), matCockpit);
  yR.position.x = 0.115;
  yoke.add(yBot, yL, yR);
  cabInteriorGroup.add(yoke);

  // Twin sculpted sports bucket seats
  for (const sx of [-0.33, 0.33]) {
    const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.44), matCockpit));
    base.position.set(sx, 0.46, -0.08);
    const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.085), matCockpit));
    back.position.set(sx, 0.71, -0.32);
    back.rotation.x = -0.28;
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.07), matCarbonFrame);
    bolster.position.set(sx, 0.96, -0.40);
    bolster.rotation.x = -0.2;
    cabInteriorGroup.add(base, back, bolster);
  }

  return {
    frameGroup,
    batteryGroup,
    engineInternalGroup,
    frontAxleGroup,
    rearAxleGroup,
    suspensionGroups,
    cabInteriorGroup,
  };
}
