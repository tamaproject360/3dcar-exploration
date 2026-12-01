import React, { useEffect } from 'react';
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier';

export default function PhysicsProps({ active = true, carBodyRef, onReady }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  if (!active) return null;

  return (
    <Physics gravity={[0, -9.81, 0]}>
      {/* Expansive static ground collider covering studio & proving ground */}
      <RigidBody type="fixed" restitution={0.62} friction={0.5}>
        <CuboidCollider args={[110, 0.2, 110]} position={[0, -0.2, 0]} />
      </RigidBody>

      {/* Kinematic car collider synced live with DriveController */}
      <RigidBody ref={carBodyRef} type="kinematicPosition" restitution={0.58} friction={0.35}>
        <CuboidCollider args={[0.96, 0.30, 2.12]} position={[0, 0.44, 0.02]} />
        <CuboidCollider args={[0.72, 0.23, 1.24]} position={[0, 0.96, -0.26]} />
        <CuboidCollider args={[0.98, 0.04, 0.18]} position={[0, 1.02, -2.10]} />
      </RigidBody>
    </Physics>
  );
}
