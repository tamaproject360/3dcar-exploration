import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BatchedRenderer,
  ParticleSystem,
  ConeEmitter,
  ConstantValue,
  IntervalValue,
  ColorRange,
  SizeOverLife,
  PiecewiseBezier,
  Bezier,
  Vector4,
} from 'three.quarks';
import { createRadialGlowTexture } from '../vehicles/contract.js';

const _worldPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _flipY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

export default function QuarksThrusters({
  enabled = false,
  nozzleOffsets = [],
  carAssemblyRef,
  onReady,
}) {
  const { scene } = useThree();

  const offsetVectors = useMemo(
    () =>
      (nozzleOffsets || []).map((o) =>
        o instanceof THREE.Vector3 ? o.clone() : new THREE.Vector3(o[0], o[1], o[2])
      ),
    [nozzleOffsets]
  );

  const { batchRenderer, systems, glowTexture, particleMat } = useMemo(() => {
    if (offsetVectors.length === 0) {
      return { batchRenderer: null, systems: [], glowTexture: null, particleMat: null };
    }

    const batch = new BatchedRenderer();
    const tex = createRadialGlowTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xffffff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const createdSystems = offsetVectors.map((offset) => {
      const ps = new ParticleSystem({
        duration: 1.5,
        looping: true,
        worldSpace: true,
        startLife: new IntervalValue(0.22, 0.45),
        startSpeed: new IntervalValue(1.8, 3.2),
        startSize: new IntervalValue(0.05, 0.11),
        startColor: new ColorRange(
          new Vector4(1.0, 0.58, 0.22, 0.85),
          new Vector4(1.0, 0.14, 0.06, 0.0)
        ),
        emissionOverTime: new ConstantValue(38),
        shape: new ConeEmitter({ radius: 0.032, angle: 0.14 }),
        material: mat,
        behaviors: [
          new SizeOverLife(
            new PiecewiseBezier([[new Bezier(1, 0.82, 0.4, 0.04), 0]])
          ),
        ],
      });
      ps.emitter.position.copy(offset);
      ps.emitter.rotation.y = Math.PI;
      batch.addSystem(ps);
      return ps;
    });

    return { batchRenderer: batch, systems: createdSystems, glowTexture: tex, particleMat: mat };
  }, [offsetVectors]);

  useEffect(() => {
    if (!batchRenderer) {
      onReady?.();
      return;
    }

    scene.add(batchRenderer);
    systems.forEach((ps) => scene.add(ps.emitter));
    onReady?.();

    return () => {
      systems.forEach((ps) => {
        scene.remove(ps.emitter);
        ps.dispose?.();
      });
      scene.remove(batchRenderer);
      particleMat?.dispose();
      glowTexture?.dispose();
    };
  }, [scene, batchRenderer, systems, glowTexture, particleMat, onReady]);

  useEffect(() => {
    if (!batchRenderer) return;
    batchRenderer.visible = enabled;
    systems.forEach((ps) => {
      if (enabled) ps.play();
      else ps.pause();
    });
  }, [enabled, batchRenderer, systems]);

  useFrame((_, delta) => {
    if (!enabled || !batchRenderer) return;

    const chassis = carAssemblyRef?.current?.chassisGroup;
    if (chassis) {
      chassis.getWorldQuaternion(_worldQuat);
      for (let i = 0; i < systems.length; i++) {
        _worldPos.copy(offsetVectors[i]).applyMatrix4(chassis.matrixWorld);
        systems[i].emitter.position.copy(_worldPos);
        systems[i].emitter.quaternion.copy(_worldQuat).multiply(_flipY);
      }
    }

    batchRenderer.update(Math.min(delta, 0.05));
  });

  return null;
}
