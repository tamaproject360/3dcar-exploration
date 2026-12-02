import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BatchedRenderer,
  ParticleSystem,
  SphereEmitter,
  ConstantValue,
  IntervalValue,
  ColorRange,
  SizeOverLife,
  PiecewiseBezier,
  Bezier,
  Vector4,
} from 'three.quarks';

function createSoftDiscTexture(coreRgba, edgeRgba) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, coreRgba);
  grad.addColorStop(0.45, coreRgba);
  grad.addColorStop(1.0, edgeRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const WEATHER_PRESETS = {
  snow: {
    core: 'rgba(240, 248, 255, 0.95)',
    edge: 'rgba(200, 225, 255, 0.0)',
    blending: THREE.AdditiveBlending,
    rate: 120,
    radius: 26,
    heightOffset: 11,
    speed: [1.6, 3.2],
    size: [0.06, 0.16],
    life: [3.2, 5.2],
    colorA: [0.92, 0.97, 1.0, 0.85],
    colorB: [0.75, 0.88, 1.0, 0.45],
    rotX: Math.PI * 0.52,
  },
  forest: {
    core: 'rgba(255, 226, 130, 0.92)',
    edge: 'rgba(130, 220, 140, 0.0)',
    blending: THREE.AdditiveBlending,
    rate: 28,
    radius: 24,
    heightOffset: 2.2,
    speed: [0.15, 0.48],
    size: [0.05, 0.12],
    life: [3.0, 5.5],
    colorA: [1.0, 0.86, 0.42, 0.92],
    colorB: [0.55, 0.95, 0.58, 0.55],
    rotX: 0,
  },
  circuit: {
    core: 'rgba(200, 225, 255, 0.55)',
    edge: 'rgba(120, 165, 255, 0.0)',
    blending: THREE.AdditiveBlending,
    rate: 24,
    radius: 22,
    heightOffset: 4.5,
    speed: [0.3, 0.9],
    size: [0.04, 0.09],
    life: [2.2, 4.0],
    colorA: [0.75, 0.88, 1.0, 0.42],
    colorB: [0.35, 0.65, 1.0, 0.18],
    rotX: 0,
  },
  studio: {
    core: 'rgba(210, 225, 250, 0.42)',
    edge: 'rgba(150, 175, 220, 0.0)',
    blending: THREE.AdditiveBlending,
    rate: 18,
    radius: 20,
    heightOffset: 3.5,
    speed: [0.12, 0.35],
    size: [0.04, 0.08],
    life: [2.8, 4.8],
    colorA: [0.78, 0.86, 0.98, 0.32],
    colorB: [0.52, 0.66, 0.86, 0.12],
    rotX: 0,
  },
};

/**
 * GPU-batched three.quarks atmospheric weather system following the vehicle seamlessly
 * across infinite open-world Drive Stages (snowfall, woodland fireflies, night dust motes).
 */
export default function StageWeatherQuarks({ enabled = false, preset = 'studio', driveStateRef }) {
  const { scene } = useThree();
  const cfg = WEATHER_PRESETS[preset] || WEATHER_PRESETS.studio;

  const { batchRenderer, system, texture, material } = useMemo(() => {
    const batch = new BatchedRenderer();
    const tex = createSoftDiscTexture(cfg.core, cfg.edge);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: cfg.blending,
    });

    const ps = new ParticleSystem({
      duration: 5.0,
      looping: true,
      worldSpace: true,
      startLife: new IntervalValue(cfg.life[0], cfg.life[1]),
      startSpeed: new IntervalValue(cfg.speed[0], cfg.speed[1]),
      startSize: new IntervalValue(cfg.size[0], cfg.size[1]),
      startColor: new ColorRange(new Vector4(...cfg.colorA), new Vector4(...cfg.colorB)),
      emissionOverTime: new ConstantValue(cfg.rate),
      shape: new SphereEmitter({ radius: cfg.radius, thickness: 0.9 }),
      material: mat,
      behaviors: [
        new SizeOverLife(
          new PiecewiseBezier([[new Bezier(0.2, 1.0, 1.0, 0.1), 0]])
        ),
      ],
    });
    ps.emitter.rotation.x = cfg.rotX;
    batch.addSystem(ps);

    return { batchRenderer: batch, system: ps, texture: tex, material: mat };
  }, [cfg]);

  useEffect(() => {
    scene.add(batchRenderer);
    scene.add(system.emitter);
    return () => {
      scene.remove(system.emitter);
      system.dispose?.();
      scene.remove(batchRenderer);
      material.dispose();
      texture.dispose();
    };
  }, [scene, batchRenderer, system, material, texture]);

  useEffect(() => {
    batchRenderer.visible = enabled;
    if (enabled) system.play();
    else system.pause();
  }, [enabled, batchRenderer, system]);

  useFrame((_, delta) => {
    if (!enabled) return;
    const s = driveStateRef?.current;
    const cx = s?.x ?? 0;
    const cz = s?.z ?? 0;
    const sinH = Math.sin(s?.heading ?? 0);
    const cosH = Math.cos(s?.heading ?? 0);

    // Lead the weather volume slightly ahead of the car for dense immersion at high speed
    system.emitter.position.set(cx + sinH * 10, cfg.heightOffset, cz + cosH * 10);
    batchRenderer.update(Math.min(delta, 0.05));
  });

  return null;
}
