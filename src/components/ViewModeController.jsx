import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Lightweight Fresnel X-Ray Ghost Shell ShaderMaterial.
 * Crystal-clear straight-on so internal engine, cables & suspension shine clearly,
 * with a crisp frosted cyan-blue contour rim at grazing angles.
 */
function createXrayGhostMaterial(tintHex = 0x78c4ff, baseAlpha = 0.08, rimAlpha = 0.52) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color(tintHex) },
      uBaseAlpha: { value: baseAlpha },
      uRimAlpha: { value: rimAlpha },
      uFade: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uBaseAlpha;
      uniform float uRimAlpha;
      uniform float uFade;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(abs(dot(normalize(vWorldNormal), viewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.3);
        float alpha = (uBaseAlpha + fresnel * uRimAlpha) * uFade;
        vec3 col = mix(uColor * 0.65, uColor * 1.45, fresnel);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export default function ViewModeController({
  viewMode,
  exploded,
  carAssemblyRef,
  assemblyVersion = 0,
}) {
  const fadeLevelRef = useRef(1);
  const appliedModeRef = useRef('showcase');
  const wireBuiltAssemblyRef = useRef(null);

  // Shared lightweight materials allocated ONCE (zero per-frame GC / laptop friendly)
  const mats = useMemo(() => {
    const wireOcclusion = new THREE.MeshBasicMaterial({
      color: 0x040912,
      transparent: true,
      opacity: 0.32,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const wireOuterLine = new THREE.LineBasicMaterial({
      color: 0x45b8ff,
      transparent: true,
      opacity: 0.92,
    });

    const wireInnerLine = new THREE.LineBasicMaterial({
      color: 0x256fe8,
      transparent: true,
      opacity: 0.58,
    });

    const xrayBodyGhost = createXrayGhostMaterial(0x7cc4ff, 0.06, 0.48);
    const xrayWheelGhost = createXrayGhostMaterial(0x66a8e8, 0.08, 0.34);

    // Vivid orange highlight for Engine, HV Cables & Suspension in X-Ray mode
    const xrayOrange = new THREE.MeshStandardMaterial({
      color: 0xff7a1a,
      emissive: 0xff5200,
      emissiveIntensity: 1.55,
      metalness: 0.35,
      roughness: 0.32,
      toneMapped: false,
    });

    const xrayCableOrange = new THREE.MeshStandardMaterial({
      color: 0xff9b2e,
      emissive: 0xff6a00,
      emissiveIntensity: 2.35,
      metalness: 0.2,
      roughness: 0.25,
      toneMapped: false,
    });

    // Cool structural blueprint blue for Frame, Battery modules & Axles in X-Ray mode
    const xrayBlueStruct = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.38,
      transparent: true,
      opacity: 0.78,
    });

    return {
      wireOcclusion,
      wireOuterLine,
      wireInnerLine,
      xrayBodyGhost,
      xrayWheelGhost,
      xrayOrange,
      xrayCableOrange,
      xrayBlueStruct,
    };
  }, []);

  // Dispose shared materials cleanly on unmount
  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Apply view mode materials + lazy-cached EdgesGeometry overlays for any VehicleAssembly
  useEffect(() => {
    const assembly = carAssemblyRef?.current;
    if (!assembly) return;

    const parts = assembly.parts || {};
    const {
      bodyGroup,
      cabGroup,
      engineGroup,
      frameGroup,
      batteryGroup,
      engineInternalGroup,
      frontAxleGroup,
      rearAxleGroup,
      suspensionGroups = [],
      cabInteriorGroup,
    } = parts;

    const internalGroups = [
      frameGroup,
      batteryGroup,
      engineInternalGroup,
      frontAxleGroup,
      rearAxleGroup,
      cabInteriorGroup,
      ...suspensionGroups.map((s) => s?.group),
    ].filter(Boolean);

    // Show internal mechanical groups whenever in X-Ray, Wireframe, or Exploded View
    const needInternals = viewMode !== 'showcase' || exploded;
    for (const g of internalGroups) {
      g.visible = needInternals;
    }

    const addWireToGroup = (root, lineMat, thresholdAngle) => {
      if (!root) return;
      root.traverse((obj) => {
        if (!obj.isMesh || obj.userData.__isWireOverlay || !obj.geometry) return;
        if (!obj.userData.__wireOverlay) {
          const edgesGeom = new THREE.EdgesGeometry(obj.geometry, thresholdAngle);
          const lines = new THREE.LineSegments(edgesGeom, lineMat);
          lines.userData.__isWireOverlay = true;
          lines.raycast = () => {};
          obj.add(lines);
          obj.userData.__wireOverlay = lines;
        }
      });
    };

    // Build EdgesGeometry wireframe overlays ONCE lazily per assembly on first visit to Wireframe mode
    if (viewMode === 'wireframe' && wireBuiltAssemblyRef.current !== assembly) {
      if (bodyGroup || cabGroup) {
        addWireToGroup(bodyGroup, mats.wireOuterLine, 13);
        addWireToGroup(cabGroup, mats.wireOuterLine, 18);
      } else {
        addWireToGroup(assembly.chassisGroup || assembly.group, mats.wireOuterLine, 15);
      }
      addWireToGroup(engineGroup, mats.wireInnerLine, 20);
      addWireToGroup(frameGroup, mats.wireInnerLine, 20);
      addWireToGroup(batteryGroup, mats.wireInnerLine, 20);
      addWireToGroup(frontAxleGroup, mats.wireInnerLine, 22);
      addWireToGroup(rearAxleGroup, mats.wireInnerLine, 22);
      suspensionGroups.forEach((s) => addWireToGroup(s?.group, mats.wireInnerLine, 22));
      (assembly.wheels || []).forEach((w) => addWireToGroup(w.steerPivot, mats.wireOuterLine, 20));
      wireBuiltAssemblyRef.current = assembly;
    }

    // Helper: traverse meshes, cache original material once, and apply mode material
    const applyGroupStyle = (root, resolveMat, showWire) => {
      if (!root) return;
      root.traverse((obj) => {
        if (obj.userData.__isWireOverlay) {
          obj.visible = showWire;
          return;
        }
        if (!obj.isMesh) return;

        if (!obj.userData.__origMaterial) {
          obj.userData.__origMaterial = obj.material;
          obj.userData.__origCastShadow = obj.castShadow;
        }

        if (viewMode === 'showcase') {
          obj.material = obj.userData.__origMaterial;
          obj.castShadow = obj.userData.__origCastShadow;
        } else if (viewMode === 'wireframe') {
          obj.material = mats.wireOcclusion;
          obj.castShadow = false;
        } else if (viewMode === 'xray') {
          obj.material = resolveMat(obj);
          obj.castShadow = false;
        }
      });
    };

    const isWire = viewMode === 'wireframe';

    // Exterior shell & wheels -> Ghost translucent shell in X-Ray
    if (bodyGroup || cabGroup) {
      applyGroupStyle(bodyGroup, () => mats.xrayBodyGhost, isWire);
      applyGroupStyle(cabGroup, () => mats.xrayBodyGhost, isWire);
    } else {
      applyGroupStyle(assembly.chassisGroup || assembly.group, () => mats.xrayBodyGhost, isWire);
    }
    (assembly.wheels || []).forEach((w) =>
      applyGroupStyle(w.steerPivot, () => mats.xrayWheelGhost, isWire)
    );

    // Engine & Suspension -> Highlighted vivid Orange in X-Ray
    applyGroupStyle(
      engineGroup,
      (m) => (m.userData.xrayRole === 'cable' ? mats.xrayCableOrange : mats.xrayOrange),
      isWire
    );
    suspensionGroups.forEach((s) =>
      applyGroupStyle(s?.group, () => mats.xrayOrange, isWire)
    );

    // Battery -> Blue cell pack + glowing Orange HV cables & BMS
    applyGroupStyle(
      batteryGroup,
      (m) => (m.userData.xrayRole === 'cable' ? mats.xrayCableOrange : mats.xrayBlueStruct),
      isWire
    );

    // Frame & Axles -> Cool blueprint structural blue in X-Ray
    applyGroupStyle(frameGroup, () => mats.xrayBlueStruct, isWire);
    applyGroupStyle(frontAxleGroup, () => mats.xrayBlueStruct, isWire);
    applyGroupStyle(rearAxleGroup, () => mats.xrayBlueStruct, isWire);

    // Trigger smooth quick fade-in ramp on mode switch
    if (appliedModeRef.current !== viewMode) {
      fadeLevelRef.current = 0.08;
      appliedModeRef.current = viewMode;
    }
  }, [viewMode, exploded, carAssemblyRef, assemblyVersion, mats]);

  // Smoothly ramp material fade intensity over ~0.30s after switching modes
  useFrame((_, rawDelta) => {
    if (fadeLevelRef.current >= 1) return;
    const dt = Math.min(rawDelta, 0.05);
    fadeLevelRef.current = Math.min(1, fadeLevelRef.current + dt / 0.30);
    const s = fadeLevelRef.current * fadeLevelRef.current * (3 - 2 * fadeLevelRef.current);

    mats.wireOuterLine.opacity = 0.92 * s;
    mats.wireInnerLine.opacity = 0.58 * s;
    mats.xrayBodyGhost.uniforms.uFade.value = s;
    mats.xrayWheelGhost.uniforms.uFade.value = s;
    mats.xrayOrange.emissiveIntensity = 1.55 * s;
    mats.xrayCableOrange.emissiveIntensity = 2.35 * s;
  });

  return null;
}
