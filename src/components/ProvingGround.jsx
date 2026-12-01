import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TRACK_BUMPS, TRACK_RADIUS } from '../driving/trackHeight.js';

/**
 * Generates an exact raised-cosine 3D bump mesh matching getGroundHeight(x, z).
 */
function buildBumpGeometry(width, length, height) {
  const segX = 24;
  const segZ = 20;
  const geom = new THREE.PlaneGeometry(width, length, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const halfW = width * 0.5;
  const halfL = length * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const dx = Math.abs(vx);
    const dz = Math.abs(vz);
    const zProfile = 0.5 * (1 + Math.cos((dz / halfL) * Math.PI));
    const edgeFade = dx > halfW - 0.25
      ? 0.5 * (1 + Math.cos(((dx - (halfW - 0.25)) / 0.25) * Math.PI))
      : 1.0;
    pos.setY(i, height * zProfile * edgeFade + 0.002);
  }

  geom.computeVertexNormals();
  return geom;
}

export default function ProvingGround({ visible }) {
  const bumpMeshes = useMemo(
    () =>
      TRACK_BUMPS.map((b) => ({
        ...b,
        geometry: buildBumpGeometry(b.width, b.length, b.height),
      })),
    []
  );

  // Perimeter studio guide bollards around R = TRACK_RADIUS
  const bollards = useMemo(() => {
    const arr = [];
    const count = 36;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      arr.push([Math.cos(a) * TRACK_RADIUS, Math.sin(a) * TRACK_RADIUS]);
    }
    return arr;
  }, []);

  // Lane dash markings along main testing straight so velocity feels crisp & immediate
  const laneDashes = useMemo(() => {
    const arr = [];
    for (let z = -56; z <= 72; z += 5.5) {
      arr.push(z);
    }
    return arr;
  }, []);

  if (!visible) return null;

  return (
    <group>
      {/* Expansive dark asphalt proving-ground apron beyond the central reflective studio disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <circleGeometry args={[TRACK_RADIUS + 26, 96]} />
        <meshStandardMaterial color="#0e1015" metalness={0.18} roughness={0.62} />
      </mesh>

      {/* Subtle architectural proving-ground lane borders */}
      {[-4.0, 4.0, 12.0, -13.5].map((lx) => (
        <mesh key={lx} rotation={[-Math.PI / 2, 0, 0]} position={[lx, 0.004, 12]}>
          <planeGeometry args={[0.075, 130]} />
          <meshStandardMaterial
            color="#3d4554"
            emissive="#2a3444"
            emissiveIntensity={0.7}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Dashed center reference markers for clear speed sensation */}
      {laneDashes.map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, z]}>
          <planeGeometry args={[0.10, 2.2]} />
          <meshStandardMaterial
            color="#586375"
            emissive="#3b4556"
            emissiveIntensity={0.55}
            roughness={0.45}
          />
        </mesh>
      ))}

      {/* Real 3D suspension bumps matching getGroundHeight() 1:1 */}
      {bumpMeshes.map((b) => (
        <group key={b.id} position={[b.x, 0, b.z]}>
          <mesh geometry={b.geometry} receiveShadow castShadow>
            <meshStandardMaterial color="#1f232c" metalness={0.32} roughness={0.52} />
          </mesh>
          {/* Crisp illuminated crest accent strip along top of each bump */}
          <mesh position={[0, b.height + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[b.width * 0.86, 0.065]} />
            <meshStandardMaterial
              color={b.accent}
              emissive={b.accent}
              emissiveIntensity={1.65}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle circular track boundary guide ring & glowing studio bollards */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[TRACK_RADIUS - 0.12, TRACK_RADIUS + 0.12, 128]} />
        <meshStandardMaterial
          color="#ff2a1e"
          emissive="#ff2a1e"
          emissiveIntensity={1.4}
          toneMapped={false}
        />
      </mesh>

      {bollards.map(([bx, bz], i) => (
        <group key={i} position={[bx, 0, bz]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 0.84, 12]} />
            <meshStandardMaterial color="#1c2028" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.80, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.08, 12]} />
            <meshStandardMaterial
              color="#ff2a1e"
              emissive="#ff2a1e"
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
