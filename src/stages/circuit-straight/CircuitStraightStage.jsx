import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { CIRCUIT_ROAD_HALF_W } from './index.js';
import {
  createAtmosphericSkyMaterial,
  createCircuitTarmacCsmMaterial,
  createLightBeamMaterial,
} from '../../materials/stageShaders.js';
import { buildMountainRangeRingGeometry } from '../geometryBuilders.js';
import StageWeatherQuarks from '../../components/StageWeatherQuarks.jsx';

const TRACK_SPAN = 540;
const TRACK_CENTER_Z = 115;

export default function CircuitStraightStage({ driveStateRef }) {
  const skyGroupRef = useRef(null);
  const kerbRedRef = useRef(null);
  const kerbWhiteRef = useRef(null);
  const lightPoleRef = useRef(null);
  const lightHeadRef = useRef(null);
  const lightBeamRef = useRef(null);
  const postRef = useRef(null);

  const tarmacMat = useMemo(() => createCircuitTarmacCsmMaterial(), []);
  const skyMat = useMemo(
    () =>
      createAtmosphericSkyMaterial({
        zenithColor: '#040712',
        midColor: '#0c162c',
        horizonColor: '#1b2b48',
        horizonGlowColor: '#60a5fa',
        horizonGlowStrength: 0.36,
      }),
    []
  );
  const beamMat = useMemo(() => createLightBeamMaterial('#d8eaff', 0.075), []);
  const mountainGeom = useMemo(
    () => buildMountainRangeRingGeometry({ radius: 162, baseY: -3, maxPeakHeight: 28, seed: 505 }),
    []
  );

  const kerbSegments = useMemo(() => {
    const red = [];
    const white = [];
    let idx = 0;
    for (let z = -140; z <= 370; z += 3.0) {
      const target = idx % 2 === 0 ? red : white;
      target.push([-CIRCUIT_ROAD_HALF_W - 0.42, z]);
      target.push([CIRCUIT_ROAD_HALF_W + 0.42, z]);
      idx++;
    }
    return { red, white };
  }, []);

  const lightPoles = useMemo(() => {
    const arr = [];
    for (let z = -110; z <= 350; z += 26) {
      arr.push([-12.4, z, 1]);
      arr.push([12.4, z, -1]);
    }
    return arr;
  }, []);

  const barrierPosts = useMemo(() => {
    const arr = [];
    for (let z = -130; z <= 360; z += 6) {
      arr.push([-11.4, z], [11.4, z]);
    }
    return arr;
  }, []);

  const gantries = useMemo(() => [12, 95, 180, 265], []);

  useEffect(() => {
    return () => {
      tarmacMat.dispose();
      skyMat.dispose();
      beamMat.dispose();
      mountainGeom.dispose();
    };
  }, [tarmacMat, skyMat, beamMat, mountainGeom]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (kerbRedRef.current) {
      kerbSegments.red.forEach(([x, z], i) => {
        dummy.position.set(x, 0.025, z);
        dummy.rotation.set(0, 0, x < 0 ? -0.05 : 0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kerbRedRef.current.setMatrixAt(i, dummy.matrix);
      });
      kerbRedRef.current.instanceMatrix.needsUpdate = true;
    }

    if (kerbWhiteRef.current) {
      kerbSegments.white.forEach(([x, z], i) => {
        dummy.position.set(x, 0.025, z);
        dummy.rotation.set(0, 0, x < 0 ? -0.05 : 0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kerbWhiteRef.current.setMatrixAt(i, dummy.matrix);
      });
      kerbWhiteRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lightPoleRef.current && lightHeadRef.current && lightBeamRef.current) {
      lightPoles.forEach(([x, z, dir], i) => {
        dummy.position.set(x, 4.1, z);
        dummy.rotation.set(0, 0, dir * -0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lightPoleRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x + dir * 1.65, 8.1, z);
        dummy.rotation.set(0, 0, dir * -0.22);
        dummy.updateMatrix();
        lightHeadRef.current.setMatrixAt(i, dummy.matrix);

        // Angled volumetric stadium floodlight cone aiming onto racing surface
        dummy.position.set(x + dir * 3.8, 4.0, z);
        dummy.rotation.set(0, 0, dir * 0.44);
        dummy.updateMatrix();
        lightBeamRef.current.setMatrixAt(i, dummy.matrix);
      });
      lightPoleRef.current.instanceMatrix.needsUpdate = true;
      lightHeadRef.current.instanceMatrix.needsUpdate = true;
      lightBeamRef.current.instanceMatrix.needsUpdate = true;
    }

    if (postRef.current) {
      barrierPosts.forEach(([x, z], i) => {
        dummy.position.set(x, 0.52, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postRef.current.setMatrixAt(i, dummy.matrix);
      });
      postRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [kerbSegments, lightPoles, barrierPosts]);

  useFrame((state) => {
    const s = driveStateRef?.current;
    skyMat.uniforms.uTime.value = state.clock.elapsedTime;
    if (skyGroupRef.current && s) {
      skyGroupRef.current.position.set(s.x, 0, s.z);
    }
  });

  return (
    <group>
      {/* Stadium Twilight Sky Dome, Starfield & Distant Mountain Skyline */}
      <group ref={skyGroupRef}>
        <mesh material={skyMat} frustumCulled={false}>
          <sphereGeometry args={[195, 32, 20]} />
        </mesh>
        <Stars radius={150} depth={30} count={1400} factor={3.2} saturation={0.35} fade speed={0.4} />
        <mesh geometry={mountainGeom} frustumCulled={false}>
          <meshStandardMaterial color="#0b1322" roughness={0.95} metalness={0.05} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Outer dark gravel / infield runoff */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, TRACK_CENTER_Z]} receiveShadow>
        <planeGeometry args={[220, TRACK_SPAN]} />
        <meshStandardMaterial color="#101520" metalness={0.08} roughness={0.92} />
      </mesh>

      {/* Main GP Racing Asphalt Straightway (World-Space CSM Shader with Rubber Grooves!) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.0, TRACK_CENTER_Z]}
        material={tarmacMat}
        receiveShadow
      >
        <planeGeometry args={[CIRCUIT_ROAD_HALF_W * 2, TRACK_SPAN]} />
      </mesh>

      {/* Alternating Sculpted Red & White FIA Rumble Kerbs */}
      <instancedMesh ref={kerbRedRef} args={[null, null, kerbSegments.red.length]} receiveShadow>
        <boxGeometry args={[0.98, 0.05, 2.94]} />
        <meshStandardMaterial color="#e0241e" emissive="#6a0c09" emissiveIntensity={0.45} roughness={0.44} />
      </instancedMesh>
      <instancedMesh ref={kerbWhiteRef} args={[null, null, kerbSegments.white.length]} receiveShadow>
        <boxGeometry args={[0.98, 0.05, 2.94]} />
        <meshStandardMaterial color="#edf2fa" roughness={0.38} />
      </instancedMesh>

      {/* Metallic Ribbed Armco Safety Barriers + Blue LED Safety Guide Rails */}
      {[-11.2, 11.2].map((bx) => (
        <group key={bx} position={[bx, 0, TRACK_CENTER_Z]}>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.72, TRACK_SPAN]} />
            <meshStandardMaterial color="#252e3d" metalness={0.58} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.84, 0]} castShadow>
            <boxGeometry args={[0.24, 0.24, TRACK_SPAN]} />
            <meshStandardMaterial color="#3c485c" metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[bx < 0 ? 0.14 : -0.14, 0.94, 0]}>
            <boxGeometry args={[0.04, 0.075, TRACK_SPAN]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#2563eb"
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={postRef} args={[null, null, barrierPosts.length]}>
        <boxGeometry args={[0.14, 1.04, 0.14]} />
        <meshStandardMaterial color="#1c222e" metalness={0.65} roughness={0.38} />
      </instancedMesh>

      {/* Starting Grid Checkered Strip & Painted Pole Position Boxes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 6.5]}>
        <planeGeometry args={[CIRCUIT_ROAD_HALF_W * 2 - 0.6, 1.05]} />
        <meshStandardMaterial color="#eef3fa" roughness={0.42} />
      </mesh>
      {[0, -10, -20].map((gz, i) => (
        <mesh
          key={gz}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[i % 2 === 0 ? 0 : -3.4, 0.007, gz + 2.3]}
        >
          <planeGeometry args={[2.6, 0.14]} />
          <meshStandardMaterial color="#f2f6fc" roughness={0.38} />
        </mesh>
      ))}

      {/* Overhead GP Truss Gantries with 5-Pod F1 Starting Lights & Sector LEDs */}
      {gantries.map((gz, idx) => (
        <group key={gz} position={[0, 0, gz]}>
          {[-11.3, 11.3].map((gx) => (
            <mesh key={gx} position={[gx, 4.1, 0]} castShadow>
              <boxGeometry args={[0.72, 8.2, 0.95]} />
              <meshStandardMaterial color="#1c2330" metalness={0.68} roughness={0.34} />
            </mesh>
          ))}
          <mesh position={[0, 7.65, 0]} castShadow>
            <boxGeometry args={[23.5, 1.25, 1.05]} />
            <meshStandardMaterial color="#121722" metalness={0.55} roughness={0.38} />
          </mesh>
          {/* F1 5-Pod Starting Lights on the First Gantry */}
          {idx === 0 &&
            [-3.6, -1.8, 0, 1.8, 3.6].map((lx) => (
              <group key={lx} position={[lx, 6.82, -0.56]}>
                <mesh>
                  <boxGeometry args={[0.92, 0.42, 0.24]} />
                  <meshStandardMaterial color="#0b0e14" metalness={0.5} roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, -0.13]}>
                  <circleGeometry args={[0.14, 16]} />
                  <meshStandardMaterial
                    color="#ff2218"
                    emissive="#ff1a12"
                    emissiveIntensity={3.4}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}
          {/* High-Intensity Sector Light Strip */}
          <mesh position={[0, 8.26, -0.54]}>
            <boxGeometry args={[18.5, 0.14, 0.06]} />
            <meshStandardMaterial
              color={idx === 0 ? '#ff2a1e' : idx === gantries.length - 1 ? '#22c55e' : '#38bdf8'}
              emissive={idx === 0 ? '#ff2a1e' : idx === gantries.length - 1 ? '#22c55e' : '#38bdf8'}
              emissiveIntensity={2.8}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Stadium Floodlight Towers + Additive Volumetric Light Cones */}
      <instancedMesh ref={lightPoleRef} args={[null, null, lightPoles.length]}>
        <cylinderGeometry args={[0.09, 0.16, 8.2, 8]} />
        <meshStandardMaterial color="#273142" metalness={0.72} roughness={0.32} />
      </instancedMesh>
      <instancedMesh ref={lightHeadRef} args={[null, null, lightPoles.length]}>
        <boxGeometry args={[1.9, 0.2, 0.56]} />
        <meshStandardMaterial
          color="#f8fbff"
          emissive="#dcecff"
          emissiveIntensity={2.9}
          toneMapped={false}
        />
      </instancedMesh>
      <instancedMesh ref={lightBeamRef} args={[null, null, lightPoles.length]} material={beamMat}>
        <coneGeometry args={[3.4, 9.2, 16, 1, true]} />
      </instancedMesh>

      {/* Architectural Illuminated Spectator Grandstands */}
      {[34, 134, 226].map((sz) => (
        <group key={sz} position={[-19.5, 0, sz]}>
          <mesh position={[0, 1.5, 0]} receiveShadow>
            <boxGeometry args={[7.0, 3.0, 40]} />
            <meshStandardMaterial color="#151b26" metalness={0.35} roughness={0.62} />
          </mesh>
          <mesh position={[-1.4, 3.8, 0]}>
            <boxGeometry args={[4.4, 1.9, 40]} />
            <meshStandardMaterial color="#1d2636" metalness={0.38} roughness={0.55} />
          </mesh>
          {/* Warm VIP hospitality concourse glass strip */}
          <mesh position={[3.52, 2.4, 0]}>
            <boxGeometry args={[0.08, 0.72, 36]} />
            <meshStandardMaterial
              color="#fde68a"
              emissive="#f59e0b"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
          {/* Swept architectural grandstand canopy */}
          <mesh position={[0.6, 6.5, 0]} rotation={[0, 0, -0.15]}>
            <boxGeometry args={[9.2, 0.3, 41]} />
            <meshStandardMaterial color="#2b364a" metalness={0.62} roughness={0.34} />
          </mesh>
        </group>
      ))}

      <StageWeatherQuarks enabled preset="circuit" driveStateRef={driveStateRef} />
    </group>
  );
}
