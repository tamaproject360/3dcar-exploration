import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

function easeInOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function staggeredEase(progress, start, end) {
  const local = (progress - start) / Math.max(0.001, end - start);
  return easeInOutCubic(local);
}

const DEFAULT_OFFSETS = {
  cab:        { start: 0.00, end: 0.90, pos: [0, 1.85, -0.05] },
  body:       { start: 0.05, end: 0.95, pos: [0, 1.08, 0] },
  frame:      { start: 0.08, end: 0.96, pos: [0, 0.44, 0] },
  battery:    { start: 0.10, end: 0.94, pos: [0, 0.04, 0.04] },
  engine:     { start: 0.06, end: 0.98, pos: [0, 0.42, -1.32] },
  frontAxle:  { start: 0.08, end: 0.96, pos: [0, 0.20, 0.74] },
  rearAxle:   { start: 0.08, end: 0.96, pos: [0, 0.20, -0.52] },
  suspension: { start: 0.10, end: 1.00, lateral: 0.54, y: 0.28, longitudinal: 0.15 },
  wheels:     { start: 0.04, end: 0.98, lateral: 1.15, y: 0.18, longitudinal: 0.17 },
};

export default function ExplodedViewController({
  exploded,
  driveMode,
  viewMode = 'showcase',
  vehicle,
  carAssemblyRef,
  labelAlphaRef,
}) {
  const progressRef = useRef(0);
  const wasActiveRef = useRef(false);
  const [labelOpacity, setLabelOpacity] = useState(0);
  const lastOpacityEmitRef = useRef(-1);

  const explodedSupported = vehicle?.capabilities?.explodedView !== false;
  const animDuration = vehicle?.exploded?.duration || 2.0;
  const offsets = useMemo(
    () => ({ ...DEFAULT_OFFSETS, ...(vehicle?.exploded?.offsets || {}) }),
    [vehicle]
  );
  const callouts = useMemo(
    () => (explodedSupported ? vehicle?.exploded?.callouts || [] : []),
    [vehicle, explodedSupported]
  );

  const lineObjects = useMemo(() => {
    return callouts.map((c) => {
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
  }, [callouts]);

  useEffect(() => {
    return () => {
      lineObjects.forEach((line) => {
        line.geometry?.dispose();
        line.material?.dispose();
      });
    };
  }, [lineObjects]);

  useFrame((_, rawDelta) => {
    if (!explodedSupported) return;
    const assembly = carAssemblyRef?.current;
    if (!assembly || !assembly.parts) return;

    const dt = Math.min(rawDelta, 0.05);
    const target = exploded && !driveMode ? 1 : 0;

    if (Math.abs(progressRef.current - target) > 0.0001) {
      const dir = target > progressRef.current ? 1 : -1;
      progressRef.current = THREE.MathUtils.clamp(
        progressRef.current + (dir * dt) / animDuration,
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
      suspensionGroups = [],
      cabInteriorGroup,
    } = assembly.parts;

    // Show internal assemblies when exploding OR in X-Ray/Wireframe; hide cleanly when assembled Showcase
    const showInternals = p > 0.003 || viewMode !== 'showcase';
    if (frameGroup) frameGroup.visible = showInternals;
    if (batteryGroup) batteryGroup.visible = showInternals;
    if (engineInternalGroup) engineInternalGroup.visible = showInternals;
    if (frontAxleGroup) frontAxleGroup.visible = showInternals;
    if (rearAxleGroup) rearAxleGroup.visible = showInternals;
    if (cabInteriorGroup) cabInteriorGroup.visible = showInternals;
    for (let i = 0; i < suspensionGroups.length; i++) {
      if (suspensionGroups[i]?.group) suspensionGroups[i].group.visible = showInternals;
    }

    const applyPosOffset = (group, cfg) => {
      if (!group || !cfg?.pos) return;
      const t = staggeredEase(p, cfg.start, cfg.end);
      group.position.set(t * cfg.pos[0], t * cfg.pos[1], t * cfg.pos[2]);
    };

    applyPosOffset(cabGroup, offsets.cab);
    applyPosOffset(bodyGroup, offsets.body);
    applyPosOffset(frameGroup, offsets.frame);
    applyPosOffset(batteryGroup, offsets.battery);
    applyPosOffset(engineGroup, offsets.engine);
    applyPosOffset(frontAxleGroup, offsets.frontAxle);
    applyPosOffset(rearAxleGroup, offsets.rearAxle);

    if (suspensionGroups.length > 0 && offsets.suspension) {
      const sCfg = offsets.suspension;
      const tSusp = staggeredEase(p, sCfg.start, sCfg.end);
      for (let i = 0; i < suspensionGroups.length; i++) {
        const s = suspensionGroups[i];
        if (!s?.group) continue;
        s.group.position.set(
          s.side * tSusp * sCfg.lateral,
          tSusp * sCfg.y,
          (s.isFront ? 1 : -1) * tSusp * sCfg.longitudinal
        );
      }
    }

    if (!driveMode && assembly.wheels?.length > 0 && offsets.wheels) {
      const wCfg = offsets.wheels;
      const tWheels = staggeredEase(p, wCfg.start, wCfg.end);
      for (let i = 0; i < assembly.wheels.length; i++) {
        const w = assembly.wheels[i];
        const sideSign = w.baseX < 0 ? -1 : 1;
        w.steerPivot.position.set(
          w.baseX + sideSign * tWheels * wCfg.lateral,
          w.baseY + tWheels * wCfg.y,
          w.baseZ + (w.isFront ? 1 : -1) * tWheels * wCfg.longitudinal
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

  if (!explodedSupported || callouts.length === 0) {
    return null;
  }

  return (
    <group>
      {callouts.map((c, idx) => (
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
