import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import CustomShaderMaterial from 'three-custom-shader-material';

export default function CsgPedestal({ visible = true, onReady }) {
  const csmRef = useRef();

  // Precision studio turntable ring sculpted via three-bvh-csg boolean subtractions
  const csgGeometry = useMemo(() => {
    const evaluator = new Evaluator();

    // Outer chamfered disc base
    const baseGeom = new THREE.CylinderGeometry(3.05, 3.16, 0.055, 64);
    let current = new Brush(baseGeom);
    current.updateMatrixWorld();

    // Subtract inner circular recess so the car sits flush on the studio floor at y=0
    const innerHole = new Brush(new THREE.CylinderGeometry(2.68, 2.68, 0.14, 64));
    innerHole.updateMatrixWorld();
    current = evaluator.evaluate(current, innerHole, SUBTRACTION);

    // Carve 12 radial cooling slots around the perimeter ring using CSG
    const slotGeom = new THREE.BoxGeometry(0.11, 0.08, 0.34);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const slot = new Brush(slotGeom);
      slot.position.set(Math.sin(angle) * 2.91, 0.018, Math.cos(angle) * 2.91);
      slot.rotation.y = angle;
      slot.updateMatrixWorld();
      current = evaluator.evaluate(current, slot, SUBTRACTION);
    }

    const result = current.geometry;
    result.computeVertexNormals();
    return result;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color('#ff3b1f') },
      uBase: { value: new THREE.Color('#1d2129') },
    }),
    []
  );

  useEffect(() => {
    if (csgGeometry && onReady) {
      onReady({
        csgVertices: csgGeometry.attributes.position?.count ?? 0,
      });
    }
    return () => {
      csgGeometry?.dispose();
    };
  }, [csgGeometry, onReady]);

  useFrame((_, delta) => {
    if (csmRef.current?.uniforms?.uTime) {
      csmRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  if (!visible) return null;

  return (
    <group position={[0, 0.015, -0.02]}>
      {/* CSG-machined studio ring */}
      <mesh geometry={csgGeometry} receiveShadow castShadow>
        <meshStandardMaterial color="#1b1e24" metalness={0.55} roughness={0.42} />
      </mesh>

      {/* Animated CustomShaderMaterial brushed metallic accent ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.029, 0]}>
        <ringGeometry args={[2.685, 2.735, 96]} />
        <CustomShaderMaterial
          ref={csmRef}
          baseMaterial={THREE.MeshPhysicalMaterial}
          uniforms={uniforms}
          metalness={0.85}
          roughness={0.22}
          clearcoat={0.7}
          vertexShader={`
            varying vec2 vRingUv;
            varying vec3 vWorldPos;
            void main() {
              vRingUv = uv;
              vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform vec3 uAccent;
            uniform vec3 uBase;
            varying vec2 vRingUv;
            varying vec3 vWorldPos;
            void main() {
              float angle = atan(vWorldPos.z, vWorldPos.x);
              float pulse = 0.5 + 0.5 * sin(angle * 4.0 - uTime * 2.2);
              float sweep = smoothstep(0.65, 1.0, pulse);
              vec3 col = mix(uBase, uAccent, sweep * 0.85);
              csm_DiffuseColor = vec4(col, 1.0);
              csm_Emissive = uAccent * sweep * 1.45;
            }
          `}
        />
      </mesh>
    </group>
  );
}
