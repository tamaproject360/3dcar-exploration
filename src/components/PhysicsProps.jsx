import React, { useEffect } from 'react';
import { Physics, RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import { DEFAULT_VEHICLE_PHYSICS } from '../vehicles/contract.js';

/**
 * Interactive @react-three/rapier dynamic props spawned per Drive Stage.
 * Knocking through cones, bollards, or wooden crates sends them flying realistically
 * via the car's live kinematicPosition RigidBody collider!
 */
const STAGE_DYNAMIC_PROPS = {
  'proving-ground': [
    // Studio safety cones along right & left test approach lanes
    { id: 'pg-c1', kind: 'cone', pos: [-4.2, 0.35, 11], color: '#ff521a', stripe: '#f8fafc' },
    { id: 'pg-c2', kind: 'cone', pos: [ 4.2, 0.35, 11], color: '#ff521a', stripe: '#f8fafc' },
    { id: 'pg-c3', kind: 'cone', pos: [-4.2, 0.35, 22], color: '#ff521a', stripe: '#f8fafc' },
    { id: 'pg-c4', kind: 'cone', pos: [ 4.2, 0.35, 22], color: '#ff521a', stripe: '#f8fafc' },
    { id: 'pg-c5', kind: 'cone', pos: [ 7.5, 0.35, 15], color: '#f59e0b', stripe: '#f8fafc' },
    { id: 'pg-c6', kind: 'cone', pos: [-7.5, 0.35, 28], color: '#38bdf8', stripe: '#f8fafc' },
    { id: 'pg-b1', kind: 'barrel', pos: [ 9.5, 0.45, 26], color: '#e85d1e' },
    { id: 'pg-b2', kind: 'barrel', pos: [10.4, 0.45, 26.8], color: '#e85d1e' },
  ],
  'circuit-straight': [
    // FIA foam trackside chicane bollards & distance marker boards on shoulders
    { id: 'cc-1', kind: 'bollard', pos: [-8.9, 0.45, 36], color: '#ff2a1e' },
    { id: 'cc-2', kind: 'bollard', pos: [ 8.9, 0.45, 36], color: '#ff2a1e' },
    { id: 'cc-3', kind: 'bollard', pos: [-8.9, 0.45, 86], color: '#38bdf8' },
    { id: 'cc-4', kind: 'bollard', pos: [ 8.9, 0.45, 86], color: '#38bdf8' },
    { id: 'cc-5', kind: 'bollard', pos: [-8.9, 0.45, 140], color: '#ff2a1e' },
    { id: 'cc-6', kind: 'bollard', pos: [ 8.9, 0.45, 140], color: '#ff2a1e' },
  ],
  'snow-tundra': [
    // Alpine winter slalom cones & frosted markers scattered across the snow meadow
    { id: 'sn-1', kind: 'cone', pos: [-5.5, 0.35, 16], color: '#ef4444', stripe: '#e0f2fe' },
    { id: 'sn-2', kind: 'cone', pos: [ 5.5, 0.35, 16], color: '#0ea5e9', stripe: '#e0f2fe' },
    { id: 'sn-3', kind: 'cone', pos: [-7.0, 0.35, 34], color: '#ef4444', stripe: '#e0f2fe' },
    { id: 'sn-4', kind: 'cone', pos: [ 7.0, 0.35, 34], color: '#0ea5e9', stripe: '#e0f2fe' },
    { id: 'sn-5', kind: 'barrel', pos: [12.0, 0.45, 24], color: '#38bdf8' },
    { id: 'sn-6', kind: 'barrel', pos: [-13.5, 0.45, 22], color: '#ef4444' },
  ],
  'forest-pass': [
    // Keep the natural forest spawn clearing clean and unobstructed
  ],
};

function DynamicStageProp({ prop }) {
  if (prop.kind === 'cone') {
    return (
      <RigidBody
        position={prop.pos}
        colliders={false}
        mass={1.4}
        restitution={0.45}
        friction={0.55}
        linearDamping={0.4}
        angularDamping={0.5}
      >
        <CylinderCollider args={[0.32, 0.22]} />
        <group>
          <mesh position={[0, -0.29, 0]} castShadow>
            <boxGeometry args={[0.42, 0.06, 0.42]} />
            <meshStandardMaterial color="#181b22" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.02, 0]} castShadow>
            <coneGeometry args={[0.19, 0.62, 12]} />
            <meshStandardMaterial color={prop.color} roughness={0.42} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.095, 0.135, 0.14, 12]} />
            <meshStandardMaterial
              color={prop.stripe}
              emissive={prop.stripe}
              emissiveIntensity={0.65}
              roughness={0.3}
            />
          </mesh>
        </group>
      </RigidBody>
    );
  }

  if (prop.kind === 'bollard') {
    return (
      <RigidBody
        position={prop.pos}
        colliders={false}
        mass={1.1}
        restitution={0.55}
        friction={0.45}
        linearDamping={0.35}
        angularDamping={0.45}
      >
        <CylinderCollider args={[0.44, 0.11]} />
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.09, 0.11, 0.88, 12]} />
            <meshStandardMaterial color="#1f242e" metalness={0.35} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.30, 0]}>
            <cylinderGeometry args={[0.096, 0.096, 0.14, 12]} />
            <meshStandardMaterial
              color={prop.color}
              emissive={prop.color}
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        </group>
      </RigidBody>
    );
  }

  if (prop.kind === 'crate') {
    return (
      <RigidBody
        position={prop.pos}
        colliders="cuboid"
        mass={2.2}
        restitution={0.32}
        friction={0.65}
        linearDamping={0.35}
        angularDamping={0.4}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.78, 0.78]} />
          <meshStandardMaterial color={prop.color} roughness={0.86} metalness={0.05} />
        </mesh>
      </RigidBody>
    );
  }

  // Default: lightweight crash-test barrel
  return (
    <RigidBody
      position={prop.pos}
      colliders={false}
      mass={1.8}
      restitution={0.48}
      friction={0.5}
      linearDamping={0.35}
      angularDamping={0.4}
    >
      <CylinderCollider args={[0.44, 0.28]} />
      <group>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.27, 0.27, 0.88, 16]} />
          <meshStandardMaterial color={prop.color} roughness={0.44} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.276, 0.276, 0.12, 16]} />
          <meshStandardMaterial color="#f1f5f9" emissive="#e2e8f0" emissiveIntensity={0.45} roughness={0.35} />
        </mesh>
      </group>
    </RigidBody>
  );
}

export default function PhysicsProps({
  active = true,
  driveMode = false,
  stageId = 'proving-ground',
  carBodyRef,
  colliders = DEFAULT_VEHICLE_PHYSICS.colliders,
  onReady,
}) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  // Clear stale Rapier WASM RigidBody ref on unmount so DriveController never touches a freed pointer
  useEffect(() => {
    return () => {
      if (carBodyRef) {
        carBodyRef.current = null;
      }
    };
  }, [carBodyRef]);

  if (!active) return null;

  const activeColliders =
    Array.isArray(colliders) && colliders.length > 0
      ? colliders
      : DEFAULT_VEHICLE_PHYSICS.colliders;

  const stageProps = driveMode ? STAGE_DYNAMIC_PROPS[stageId] || [] : [];

  return (
    <Physics gravity={[0, -9.81, 0]}>
      {/* Expansive static ground collider covering studio & infinite open-world drive stages */}
      <RigidBody type="fixed" restitution={0.62} friction={0.5}>
        <CuboidCollider args={[50000, 0.2, 50000]} position={[0, -0.2, 0]} />
      </RigidBody>

      {/* Kinematic car collider synced live with DriveController */}
      <RigidBody ref={carBodyRef} type="kinematicPosition" restitution={0.58} friction={0.35}>
        {activeColliders.map((col, idx) => (
          <CuboidCollider
            key={`car-col-${idx}`}
            args={col.args}
            position={col.position}
          />
        ))}
      </RigidBody>

      {/* Stage-specific interactive dynamic physics props (only spawned in Drive Mode) */}
      {stageProps.map((prop) => (
        <DynamicStageProp key={`${stageId}-${prop.id}`} prop={prop} />
      ))}
    </Physics>
  );
}
