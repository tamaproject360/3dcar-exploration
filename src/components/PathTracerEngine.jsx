import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
import * as THREE from 'three';

export default function PathTracerEngine({ enabled, controlsRef, onSamples, onReady }) {
  const { gl, scene, camera, size } = useThree();
  const tracerRef = useRef(null);
  const envTexRef = useRef(null);
  const prevBgRef = useRef(null);
  const prevEnvRef = useRef(null);
  const readyFiredRef = useRef(false);

  useEffect(() => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady?.();
    }
  }, [onReady]);

  useEffect(() => {
    if (!enabled) {
      if (tracerRef.current) {
        tracerRef.current.dispose();
        tracerRef.current = null;
      }
      if (prevEnvRef.current !== null) {
        scene.environment = prevEnvRef.current;
        prevEnvRef.current = null;
      }
      if (prevBgRef.current !== null) {
        scene.background = prevBgRef.current;
        prevBgRef.current = null;
      }
      if (envTexRef.current) {
        envTexRef.current.dispose();
        envTexRef.current = null;
      }
      onSamples?.(0);
      return;
    }

    // Set up an equirectangular gradient studio dome compatible with WebGLPathTracer
    prevEnvRef.current = scene.environment;
    prevBgRef.current = scene.background;

    const gradTex = new GradientEquirectTexture();
    gradTex.topColor.set(0xeef3ff);
    gradTex.bottomColor.set(0x14171d);
    gradTex.update();
    envTexRef.current = gradTex;
    scene.environment = gradTex;
    scene.background = new THREE.Color(0x0d0f14);

    const pt = new WebGLPathTracer(gl);
    pt.bounces = 3;
    pt.transmissiveBounces = 2;
    pt.filterGlossyFactor = 0.5;
    pt.renderScale = Math.min(window.devicePixelRatio, 1.5);
    pt.setScene(scene, camera);
    tracerRef.current = pt;

    const controls = controlsRef?.current;
    const handleControlsChange = () => {
      pt.updateCamera();
    };
    controls?.addEventListener('change', handleControlsChange);

    return () => {
      controls?.removeEventListener('change', handleControlsChange);
      pt.dispose();
      tracerRef.current = null;
      if (prevEnvRef.current !== null) {
        scene.environment = prevEnvRef.current;
        prevEnvRef.current = null;
      }
      if (prevBgRef.current !== null) {
        scene.background = prevBgRef.current;
        prevBgRef.current = null;
      }
      gradTex.dispose();
      envTexRef.current = null;
    };
  }, [enabled, gl, scene, camera, controlsRef, onSamples]);

  useEffect(() => {
    if (tracerRef.current && enabled) {
      tracerRef.current.updateCamera();
    }
  }, [size.width, size.height, enabled]);

  // Priority > 0 takes over rendering when PathTracer is enabled
  useFrame(() => {
    if (enabled && tracerRef.current) {
      tracerRef.current.renderSample();
      onSamples?.(Math.floor(tracerRef.current.samples));
    }
  }, enabled ? 1 : 0);

  return null;
}
