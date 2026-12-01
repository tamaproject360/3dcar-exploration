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

function createSoftSmokeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(235, 240, 248, 0.82)');
  grad.addColorStop(0.35, 'rgba(185, 195, 210, 0.45)');
  grad.addColorStop(0.72, 'rgba(110, 120, 138, 0.14)');
  grad.addColorStop(1.0, 'rgba(70, 78, 92, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _wheelWorldPos = new THREE.Vector3();
const _backwardDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

/**
 * Per-tire three.quarks particle emitter system.
 * Spawns trailing road mist / dust / tire smoke directly behind each of the 4 tires
 * scaled dynamically by vehicle speed, cornering slip, throttle, and bump compression.
 */
export default function TireParticles({ enabled, driveStateRef, carAssemblyRef }) {
  const { scene } = useThree();

  const { batchRenderer, emitters, smokeTexture } = useMemo(() => {
    const batch = new BatchedRenderer();
    const tex = createSoftSmokeTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const list = ['FL', 'FR', 'RL', 'RR'].map((id) => {
      const isRear = id.startsWith('R');
      const emissionGen = new ConstantValue(0);
      const speedGen = new IntervalValue(0.8, 2.2);

      const ps = new ParticleSystem({
        duration: 2.0,
        looping: true,
        worldSpace: true,
        startLife: new IntervalValue(0.38, 0.82),
        startSpeed: speedGen,
        startSize: new IntervalValue(isRear ? 0.16 : 0.11, isRear ? 0.34 : 0.24),
        startColor: new ColorRange(
          new Vector4(0.76, 0.80, 0.87, isRear ? 0.46 : 0.30),
          new Vector4(0.45, 0.49, 0.56, 0.0)
        ),
        emissionOverTime: emissionGen,
        shape: new ConeEmitter({ radius: isRear ? 0.11 : 0.08, angle: 0.36 }),
        material: mat,
        behaviors: [
          new SizeOverLife(
            new PiecewiseBezier([[new Bezier(0.45, 1.05, 1.45, 1.85), 0]])
          ),
        ],
      });

      batch.addSystem(ps);
      return { id, isRear, ps, emissionGen, speedGen };
    });

    return { batchRenderer: batch, emitters: list, smokeTexture: tex };
  }, []);

  useEffect(() => {
    scene.add(batchRenderer);
    emitters.forEach((e) => scene.add(e.ps.emitter));

    return () => {
      emitters.forEach((e) => {
        scene.remove(e.ps.emitter);
        e.ps.dispose?.();
      });
      scene.remove(batchRenderer);
      smokeTexture.dispose();
    };
  }, [scene, batchRenderer, emitters, smokeTexture]);

  useEffect(() => {
    batchRenderer.visible = enabled;
    emitters.forEach((e) => {
      if (enabled) {
        e.ps.play();
      } else {
        e.emissionGen.value = 0;
        e.ps.pause();
      }
    });
  }, [enabled, batchRenderer, emitters]);

  useFrame((_, delta) => {
    if (!enabled) return;
    const assembly = carAssemblyRef?.current;
    const state = driveStateRef?.current;
    if (!assembly || !state) return;

    const absSpeed = Math.abs(state.speed); // m/s
    const speedMph = absSpeed * 2.23694;
    const heading = state.heading;
    const moveDirSign = state.speed >= -0.2 ? 1 : -1;

    // Direction behind tire relative to travel direction
    _backwardDir.set(-Math.sin(heading) * moveDirSign, 0, -Math.cos(heading) * moveDirSign);

    for (let i = 0; i < assembly.wheels.length; i++) {
      const wheel = assembly.wheels[i];
      const em = emitters[i];
      if (!wheel || !em) continue;

      wheel.steerPivot.getWorldPosition(_wheelWorldPos);

      // Position emitter directly behind tire contact patch near the road surface
      em.ps.emitter.position.set(
        _wheelWorldPos.x + _backwardDir.x * (wheel.radius * 0.72),
        Math.max(0.05, _wheelWorldPos.y - wheel.radius * 0.78),
        _wheelWorldPos.z + _backwardDir.z * (wheel.radius * 0.72)
      );

      // Aim ConeEmitter (+Z local) backward and gently upward behind the tire
      em.ps.emitter.lookAt(
        em.ps.emitter.position.x + _backwardDir.x,
        em.ps.emitter.position.y + 0.24,
        em.ps.emitter.position.z + _backwardDir.z
      );

      // Compute dynamic emission rate from speed, cornering slip, throttle & bump bounce
      const wheelBumpKick = Math.abs(state.wheelBounceVel?.[i] ?? 0);
      const slipBoost = Math.abs(state.steerAngle) * absSpeed * 1.4;
      const throttleBoost = state.throttle > 0.1 && em.isRear ? 12 : 0;
      const brakeBoost = state.braking && speedMph > 6 ? 24 : 0;
      const baseRate = speedMph > 2.5 ? Math.min(55, (speedMph - 2.0) * (em.isRear ? 0.95 : 0.45)) : 0;
      const bumpBoost = wheelBumpKick > 0.25 ? Math.min(35, wheelBumpKick * 28) : 0;

      em.emissionGen.value = baseRate + slipBoost + throttleBoost + brakeBoost + bumpBoost;
      em.speedGen.a = 0.7 + absSpeed * 0.16;
      em.speedGen.b = 1.6 + absSpeed * 0.30;
    }

    batchRenderer.update(Math.min(delta, 0.05));
  });

  return null;
}
