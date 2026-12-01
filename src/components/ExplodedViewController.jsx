import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

const ANIM_DURATION = 2.0; // seconds

function easeInOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function staggeredEase(progress, start, end) {
  const local = (progress - start) / Math.max(0.001, end - start);
  return easeInOutCubic(local);
}

// 8 Callout definitions: anchor directly on each part + crisp non-overlapping elbow & label tip
export const EXPLODED_CALLOUTS = [
  {
    id: 'cab',
    name: 'Cab',
    anchor: [0.22, 3.00, -0.18],
    elbow:  [0.58, 3.36, -0.18],
    tip:    [1.12, 3.36, -0.18],
  },
  {
    id: 'body',
    name: 'Body',
    anchor: [-0.92, 1.88, 0.05],
    elbow:  [-1.58, 2.48, -0.15],
    tip:    [-2.18, 2.48, -0.25],
  },
  {
    id: 'engine',
    name: 'Engine',
    anchor: [-0.35, 0.96, -2.95],
    elbow:  [-0.95, 1.56, -3.45],
    tip:    [-1.48, 1.56, -3.65],
  },
  {
    id: 'frame',
    name: 'Frame',
    anchor: [-0.54, 0.78, -0.35],
    elbow:  [-1.28, 1.15, -0.78],
    tip:    [-1.85, 1.15, -1.02],
  },
  {
    id: 'suspension',
    name: 'Suspension',
    anchor: [-1.14, 0.74, -1.52],
    elbow:  [-1.78, 0.80, -2.05],
    tip:    [-2.35, 0.80, -2.35],
  },
  {
    id: 'battery',
    name: 'Battery',
    anchor: [0.28, 0.30, 0.15],
    elbow:  [1.02, 0.42, 0.65],
    tip:    [1.62, 0.42, 0.88],
  },
  {
    id: 'axles',
    name: 'Axles',
    anchor: [0.16, 0.56, 2.09],
    elbow:  [0.72, 0.86, 2.62],
    tip:    [1.26, 0.86, 2.84],
  },
  {
    id: 'wheels',
    name: 'Wheels',
    anchor: [-1.98, 0.54, 1.53],
    elbow:  [-2.68, 0.72, 1.55],
    tip:    [-3.22, 0.72, 1.55],
  },
];

export default function ExplodedViewController({
  exploded,
  driveMode,
  viewMode = 'showcase',
  carAssemblyRef,
  labelAlphaRef,
}) {
  const progressRef = useRef(0);
  const wasActiveRef = useRef(false);
  const [labelOpacity, setLabelOpacity] = useState(0);
  const lastOpacityEmitRef = useRef(-1);

  const lineObjects = useMemo(() => {
    return EXPLODED_CALLOUTS.map((c) => {
      const geom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...c.anchor),
        new THREE.Vector3(...c.elbow),
        new THREE.Vector3(...c.tip),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xdbe3ef,
        transparent: true,
        opacity: 0,
        depthTest: false,
      });
      return new THREE.Line(geom, mat);
    });
  }, []);

  useFrame((_, rawDelta) => {
    const assembly = carAssemblyRef?.current;
    if (!assembly || !assembly.parts) return;

    const dt = Math.min(rawDelta, 0.05);
    const target = exploded && !driveMode ? 1 : 0;

    if (Math.abs(progressRef.current - target) > 0.0001) {
      const dir = target > progressRef.current ? 1 : -1;
      progressRef.current = THREE.MathUtils.clamp(
        progressRef.current + (dir * dt) / ANIM_DURATION,
        0,
        1
      );
      wasActiveRef.current = true;
    } else if (!wasActiveRef.current) {
      return;
    }

    const p = progressRef.current;
    const {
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
    } = assembly.parts;

    // Show rich internal assemblies when exploding OR in X-Ray/Wireframe; hide cleanly when assembled Showcase
    const showInternals = p > 0.003 || viewMode !== 'showcase';
    frameGroup.visible = showInternals;
    batteryGroup.visible = showInternals;
    engineInternalGroup.visible = showInternals;
    frontAxleGroup.visible = showInternals;
    rearAxleGroup.visible = showInternals;
    cabInteriorGroup.visible = showInternals;
    for (let i = 0; i < suspensionGroups.length; i++) {
      suspensionGroups[i].group.visible = showInternals;
    }

    // Smooth staggered 2-second ease-in-out motion for all 8 main subsystems
    const tCab    = staggeredEase(p, 0.00, 0.90);
    const tBody   = staggeredEase(p, 0.05, 0.95);
    const tFrame  = staggeredEase(p, 0.08, 0.96);
    const tBat    = staggeredEase(p, 0.10, 0.94);
    const tEngine = staggeredEase(p, 0.06, 0.98);
    const tAxles  = staggeredEase(p, 0.08, 0.96);
    const tSusp   = staggeredEase(p, 0.10, 1.00);
    const tWheels = staggeredEase(p, 0.04, 0.98);

    // 1. Cab floats highest
    cabGroup.position.set(0, tCab * 1.85, -tCab * 0.05);

    // 2. Body shell + wing floats cleanly above Frame
    bodyGroup.position.set(0, tBody * 1.08, 0);

    // 3. Frame monocoque hovers cleanly above Battery
    frameGroup.position.set(0, tFrame * 0.44, 0);

    // 4. Battery pack lifts subtly off glossy floor for crisp shadow separation
    batteryGroup.position.set(0, tBat * 0.04, tBat * 0.04);

    // 5. Engine (electric tri-motor + inverter + 4 thrusters + 4 fans) slides cleanly rearward
    engineGroup.position.set(0, tEngine * 0.42, -tEngine * 1.32);

    // 6. Front & Rear AWD Axles glide cleanly forward / rearward
    frontAxleGroup.position.set(0, tAxles * 0.20, tAxles * 0.74);
    rearAxleGroup.position.set(0, tAxles * 0.20, -tAxles * 0.52);

    // 7. 4-Corner Coilover Double-Wishbone Suspension floats outboard between Axles & Wheels
    for (let i = 0; i < suspensionGroups.length; i++) {
      const s = suspensionGroups[i];
      s.group.position.set(
        s.side * tSusp * 0.54,
        tSusp * 0.28,
        (s.isFront ? 1 : -1) * tSusp * 0.15
      );
    }

    // 8. 4 Wheels glide radially outward cleanly past the suspension
    if (!driveMode) {
      for (let i = 0; i < assembly.wheels.length; i++) {
        const w = assembly.wheels[i];
        const sideSign = w.baseX < 0 ? -1 : 1;
        w.steerPivot.position.set(
          w.baseX + sideSign * tWheels * 1.15,
          w.baseY + tWheels * 0.18,
          w.baseZ + (w.isFront ? 1 : -1) * tWheels * 0.17
        );
        w.steerPivot.rotation.set(0, 0, 0);
      }
    }

    // Fade in thin leader lines & small callout labels smoothly once parts separate
    const alpha = THREE.MathUtils.clamp((p - 0.52) / 0.38, 0, 1);
    if (labelAlphaRef) labelAlphaRef.current = alpha;
    for (let i = 0; i < lineObjects.length; i++) {
      lineObjects[i].material.opacity = alpha * 0.78;
      lineObjects[i].visible = alpha > 0.01;
    }

    const quantized = Math.round(alpha * 25) / 25;
    if (quantized !== lastOpacityEmitRef.current) {
      lastOpacityEmitRef.current = quantized;
      setLabelOpacity(quantized);
    }

    if (p === 0 && target === 0) {
      if (labelAlphaRef) labelAlphaRef.current = 0;
      wasActiveRef.current = false;
    }
  });

  return (
    <group>
      {EXPLODED_CALLOUTS.map((c, idx) => (
        <group key={c.id}>
          <primitive object={lineObjects[idx]} />
          {labelOpacity > 0.02 && (
            <>
              <mesh position={c.anchor}>
                <sphereGeometry args={[0.024, 12, 12]} />
                <meshBasicMaterial
                  color="#f4f7ff"
                  transparent
                  opacity={labelOpacity}
                  depthTest={false}
                />
              </mesh>
              <Html
                position={c.tip}
                center
                style={{
                  opacity: labelOpacity,
                  pointerEvents: 'none',
                }}
              >
                <div className="explode-label">{c.name}</div>
              </Html>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
