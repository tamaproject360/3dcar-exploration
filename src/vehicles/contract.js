import * as THREE from 'three';
import { updateCsmBodyPaintColor } from '../materials/carShaders.js';

/**
 * Standard 3D coordinate system shared by every vehicle module.
 * - Scale: 1 unit = 1 meter
 * - Forward: +Z, Rear: -Z, Up: +Y
 * - Ground plane: Y = 0 (tires rest cleanly on Y = 0 at idle)
 */
export const VEHICLE_COORDINATE_SYSTEM = {
  units: 'meters',
  forwardAxis: '+Z',
  rearAxis: '-Z',
  upAxis: '+Y',
  groundY: 0,
};

export const DEFAULT_VEHICLE_PHYSICS = {
  maxFwdSpeed: 65.0,
  maxRevSpeed: -12.5,
  accelForce: 5.6,
  brakeForce: 16.5,
  handbrakeForce: 21.0,
  reverseForce: 3.6,
  aeroDragCoeff: 0.00058,
  rollingResist: 0.72,
  maxSteerLowSpeed: 0.48,
  maxSteerHighSpeed: 0.14,
  suspensionStiffness: 62.0,
  suspensionDamping: 10.5,
  maxDroop: 0.08,
  maxCompress: 0.16,
  chaseCam: {
    baseDist: 6.45,
    speedDistBoost: 1.05,
    height: 2.02,
    lookAhead: 2.6,
    lookHeight: 0.58,
  },
  colliders: [
    { args: [0.96, 0.30, 2.12], position: [0, 0.44, 0.02] },
    { args: [0.72, 0.23, 1.24], position: [0, 0.96, -0.26] },
  ],
};

export const DEFAULT_VIEW_LEGENDS = {
  showcase: {
    title: 'Showcase Legend',
    items: [
      { color: '#c8ccd0', label: 'Metallic Body Paint', dynamicPaint: true },
      { color: '#14161a', label: 'Glass Canopy & Trim' },
    ],
  },
  wireframe: {
    title: 'Wireframe Legend',
    items: [
      { color: '#45b8ff', glow: '#45b8ff', label: 'Exterior Body, Cab & Wheels' },
      { color: '#256fe8', glow: '#256fe8', label: 'Internal Frame, Drivetrain & Axles' },
    ],
  },
  xray: {
    title: 'X-Ray Legend',
    items: [
      { color: '#ff7a1a', glow: '#ff6a00', label: 'Drivetrain, HV Cables & Suspension' },
      { color: '#3b82f6', glow: '#2563eb', label: 'Frame, Battery Pack & Axles' },
      { color: '#7cc4ff', translucent: true, label: 'See-Through Body, Cab & Wheels' },
    ],
  },
};

export function mergeVehiclePhysics(physics = {}) {
  return {
    ...DEFAULT_VEHICLE_PHYSICS,
    ...physics,
    chaseCam: {
      ...DEFAULT_VEHICLE_PHYSICS.chaseCam,
      ...(physics.chaseCam || {}),
    },
    colliders:
      Array.isArray(physics.colliders) && physics.colliders.length > 0
        ? physics.colliders
        : DEFAULT_VEHICLE_PHYSICS.colliders,
  };
}

export function resolveVehicleLegends(vehicle, paintColor) {
  const legends = {
    showcase: vehicle?.legends?.showcase || DEFAULT_VIEW_LEGENDS.showcase,
    wireframe: vehicle?.legends?.wireframe || DEFAULT_VIEW_LEGENDS.wireframe,
    xray: vehicle?.legends?.xray || DEFAULT_VIEW_LEGENDS.xray,
  };

  return {
    ...legends,
    showcase: {
      ...legends.showcase,
      items: legends.showcase.items.map((item, idx) =>
        item.dynamicPaint || idx === 0 ? { ...item, color: paintColor } : item
      ),
    },
  };
}

/**
 * Creates a soft radial glow canvas texture usable by thruster plumes and LED halos.
 */
export function createRadialGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 180, 120, 0.85)');
  grad.addColorStop(0.62, 'rgba(255, 65, 25, 0.25)');
  grad.addColorStop(1.0, 'rgba(255, 20, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Updates body paint color on any VehicleAssembly.
 * Supports both CustomShaderMaterial (CSM) automotive paint and standard Three.js / GLB PBR materials.
 */
export function applyVehiclePaintColor(assembly, hexColor) {
  if (!assembly || !hexColor) return;
  const targets =
    Array.isArray(assembly.paintMaterials) && assembly.paintMaterials.length > 0
      ? assembly.paintMaterials
      : assembly.matBodySilver
        ? [assembly.matBodySilver]
        : [];

  for (let i = 0; i < targets.length; i++) {
    const mat = targets[i];
    if (!mat) continue;
    if (mat.uniforms?.uHighlightColor || mat.uniforms?.uShadowTint) {
      updateCsmBodyPaintColor(mat, hexColor);
    } else if (mat.color?.set) {
      mat.color.set(hexColor);
    }
  }
}

/**
 * Safely disposes all BufferGeometries, Materials, Textures, and cached Wireframe overlays
 * owned by a VehicleAssembly to prevent GPU memory leaks when switching vehicles.
 */
export function disposeVehicleAssembly(assembly) {
  if (!assembly?.group) return;

  const disposedGeoms = new Set();
  const disposedMats = new Set();
  const disposedTextures = new Set();

  const disposeMaterial = (mat) => {
    if (!mat || disposedMats.has(mat)) return;
    disposedMats.add(mat);

    for (const value of Object.values(mat)) {
      if (value && value.isTexture && !disposedTextures.has(value)) {
        disposedTextures.add(value);
        value.dispose();
      }
    }

    if (mat.uniforms) {
      for (const uniform of Object.values(mat.uniforms)) {
        const val = uniform?.value;
        if (val && val.isTexture && !disposedTextures.has(val)) {
          disposedTextures.add(val);
          val.dispose();
        }
      }
    }

    mat.dispose?.();
  };

  assembly.group.traverse((obj) => {
    if (obj.geometry && !disposedGeoms.has(obj.geometry)) {
      disposedGeoms.add(obj.geometry);
      obj.geometry.dispose();
    }

    // Only dispose vehicle-owned materials. If ViewModeController swapped obj.material,
    // __origMaterial holds the vehicle's true material while obj.material is shared by ViewModeController.
    const matEntry = obj.userData?.__isWireOverlay
      ? null
      : obj.userData?.__origMaterial || obj.material;

    if (matEntry) {
      if (Array.isArray(matEntry)) {
        matEntry.forEach(disposeMaterial);
      } else {
        disposeMaterial(matEntry);
      }
    }
  });
}
