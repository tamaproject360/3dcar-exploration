import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { buildRaisedCosineBumpGeometry, wrapAroundCenter } from '../contract.js';
import {
  createAtmosphericSkyMaterial,
  createLightBeamMaterial,
  createStudioAsphaltCsmMaterial,
} from '../../materials/stageShaders.js';
import StageWeatherQuarks from '../../components/StageWeatherQuarks.jsx';
import {
  PROVING_GROUND_ARCHES as STUDIO_ARCHES,
  PROVING_GROUND_BUMPS,
  PROVING_GROUND_TILE,
} from './index.js';

export default function ProvingGroundStage({ driveStateRef }) {
  const skyRef = useRef(null);
  const groundRef = useRef(null);
  const sparkleGroupRef = useRef(null);
  const bumpGroupRefs = useRef([]);
  const archGroupRefs = useRef([]);

  const asphaltMat = useMemo(() => createStudioAsphaltCsmMaterial(), []);
  const skyMat = useMemo(
    () =>
      createAtmosphericSkyMaterial({
        zenithColor: '#03050a',
        midColor: '#090e18',
        horizonColor: '#131d2e',
        horizonGlowColor: '#3b82f6',
        horizonGlowStrength: 0.22,
      }),
    []
  );
  const beamMat = useMemo(() => createLightBeamMaterial('#c8e2ff', 0.11), []);

  const bumpMeshes = useMemo(
    () =>
      PROVING_GROUND_BUMPS.map((b) => ({
        ...b,
        geometry: buildRaisedCosineBumpGeometry(b.width, b.length, b.height),
      })),
    []
  );

  useEffect(() => {
    return () => {
      asphaltMat.dispose();
      skyMat.dispose();
      beamMat.dispose();
      bumpMeshes.forEach((b) => b.geometry.dispose());
    };
  }, [asphaltMat, skyMat, beamMat, bumpMeshes]);

  useFrame((state) => {
    const s = driveStateRef?.current;
    const cx = s?.x ?? 0;
    const cz = s?.z ?? 0;
    const t = state.clock.elapsedTime;

    skyMat.uniforms.uTime.value = t;
    asphaltMat.uniforms.uTime.value = t;

    if (skyRef.current) skyRef.current.position.set(cx, 0, cz);
    if (groundRef.current) groundRef.current.position.set(cx, -0.002, cz);
    if (sparkleGroupRef.current) sparkleGroupRef.current.position.set(cx, 0, cz);

    for (let i = 0; i < bumpMeshes.length; i++) {
      const grp = bumpGroupRefs.current[i];
      if (!grp) continue;
      const b = bumpMeshes[i];
      grp.position.set(
        wrapAroundCenter(b.x, cx, PROVING_GROUND_TILE),
        0,
        wrapAroundCenter(b.z, cz, PROVING_GROUND_TILE)
      );
    }

    for (let i = 0; i < STUDIO_ARCHES.length; i++) {
      const grp = archGroupRefs.current[i];
      if (!grp) continue;
      const a = STUDIO_ARCHES[i];
      grp.position.set(
        wrapAroundCenter(a.x, cx, PROVING_GROUND_TILE),
        0,
        wrapAroundCenter(a.z, cz, PROVING_GROUND_TILE)
      );
    }
  });

  return (
    <group>
      {/* Atmospheric Dark Architectural Studio Sky Dome */}
      <mesh ref={skyRef} material={skyMat} frustumCulled={false}>
        <sphereGeometry args={[185, 32, 20]} />
      </mesh>

      {/* Infinite World-Space Wet-Slate Asphalt & Anti-Aliased Metric Grid (CSM) */}
      <mesh
        ref={groundRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.002, 0]}
        material={asphaltMat}
        receiveShadow
      >
        <planeGeometry args={[280, 280]} />
      </mesh>

      {/* Repeating Architectural Overhead Studio Softbox Light Arches */}
      {STUDIO_ARCHES.map((a, idx) => (
        <group
          key={a.id}
          ref={(el) => {
            archGroupRefs.current[idx] = el;
          }}
          position={[a.x, 0, a.z]}
          rotation={[0, a.rotY, 0]}
        >
          {/* Twin chamfered dark-titanium pylons */}
          {[-7.2, 7.2].map((px) => (
            <group key={px} position={[px, 0, 0]}>
              <mesh position={[0, 3.3, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.42, 6.6, 0.72]} />
                <meshStandardMaterial color="#151922" metalness={0.72} roughness={0.32} />
              </mesh>
              {/* Vertical LED telemetry strip on inner pylon face */}
              <mesh position={[px < 0 ? 0.22 : -0.22, 3.1, 0]}>
                <boxGeometry args={[0.04, 5.4, 0.08]} />
                <meshStandardMaterial
                  color="#60a5fa"
                  emissive="#3b82f6"
                  emissiveIntensity={2.1}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          {/* Overhead cantilever softbox beam */}
          <mesh position={[0, 6.55, 0]} castShadow>
            <boxGeometry args={[14.9, 0.48, 1.35]} />
            <meshStandardMaterial color="#121620" metalness={0.68} roughness={0.34} />
          </mesh>
          {/* Glowing high-output photographic LED light diffuser bar */}
          <mesh position={[0, 6.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12.8, 0.75]} />
            <meshStandardMaterial
              color="#f8fbff"
              emissive="#e2eeff"
              emissiveIntensity={2.8}
              toneMapped={false}
            />
          </mesh>
          {/* Soft volumetric downward studio light sheet */}
          <mesh position={[0, 3.15, 0]} material={beamMat}>
            <cylinderGeometry args={[4.4, 7.2, 6.3, 20, 1, true]} />
          </mesh>
        </group>
      ))}

      {/* Toroidally repeating 3D suspension bumps matching getGroundHeight() 1:1 */}
      {bumpMeshes.map((b, idx) => (
        <group
          key={b.id}
          ref={(el) => {
            bumpGroupRefs.current[idx] = el;
          }}
          position={[b.x, 0, b.z]}
        >
          <mesh geometry={b.geometry} receiveShadow castShadow>
            <meshStandardMaterial color="#1c212c" metalness={0.48} roughness={0.42} />
          </mesh>
          <mesh position={[0, b.height + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[b.width * 0.88, 0.075]} />
            <meshStandardMaterial
              color={b.accent}
              emissive={b.accent}
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Drei floating studio dust motes + three.quarks atmosphere */}
      <group ref={sparkleGroupRef}>
        <Sparkles
          count={70}
          scale={[38, 6, 38]}
          position={[0, 3.2, 0]}
          size={1.6}
          speed={0.25}
          opacity={0.32}
          color="#a8c9ff"
        />
      </group>
      <StageWeatherQuarks enabled preset="studio" driveStateRef={driveStateRef} />
    </group>
  );
}
