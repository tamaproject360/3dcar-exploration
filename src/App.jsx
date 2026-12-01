import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from '@react-three/drei';
import { buildHypercar, SPEC } from './buildHypercar.js';
import { updateCsmBodyPaintColor } from './materials/carShaders.js';
import { soundEngine } from './audio/soundEngine.js';
import QuarksThrusters from './components/QuarksThrusters.jsx';
import TireParticles from './components/TireParticles.jsx';
import ProvingGround from './components/ProvingGround.jsx';
import DriveController from './components/DriveController.jsx';
import ExplodedViewController from './components/ExplodedViewController.jsx';
import ViewModeController from './components/ViewModeController.jsx';
import PaintWheelPopover from './components/PaintWheelPopover.jsx';
import PhysicsProps from './components/PhysicsProps.jsx';
import PostEffects from './components/PostEffects.jsx';
import PathTracerEngine from './components/PathTracerEngine.jsx';

// Camera presets closely framing the 7 studio reference angles
const CAMERA_PRESETS = {
  'Hero 3/4':  { pos: [-4.15, 2.25, 3.95], target: [0, 0.46, -0.04] },
  'Front 3/4': { pos: [3.45, 0.96, 3.85],  target: [0, 0.46, 0.12] },
  'Side':      { pos: [-5.85, 0.88, -0.02], target: [0, 0.48, -0.04] },
  'Rear':      { pos: [0.0, 0.74, -5.45],  target: [0, 0.46, -0.15] },
  'Rear 3/4':  { pos: [3.45, 1.50, -3.75], target: [0, 0.48, -0.15] },
  'Top':       { pos: [0.01, 6.85, 0.25],  target: [0, 0.42, -0.04] },
};

const EXPLODED_CAMERA_PRESET = {
  pos: [-6.55, 3.35, 6.25],
  target: [-0.25, 1.28, -0.15],
};

const VIEW_LEGENDS = {
  showcase: {
    title: 'Showcase Legend',
    items: [
      { color: '#c8ccd0', label: 'Metallic Body Paint' },
      { color: '#14161a', label: 'Obsidian Canopy & Skirts' },
      { color: '#8f7b62', label: 'Titanium Thruster Nozzles' },
      { color: '#ff221a', label: 'Rear LED Bar & Markers' },
    ],
  },
  wireframe: {
    title: 'Wireframe Legend',
    items: [
      { color: '#45b8ff', glow: '#45b8ff', label: 'Exterior Body, Cab & Wheels' },
      { color: '#256fe8', glow: '#256fe8', label: 'Internal Frame, Engine & Axles' },
    ],
  },
  xray: {
    title: 'X-Ray Legend',
    items: [
      { color: '#ff7a1a', glow: '#ff6a00', label: 'Engine, HV Cables & Suspension' },
      { color: '#3b82f6', glow: '#2563eb', label: 'Frame, Battery Pack & Axles' },
      { color: '#7cc4ff', translucent: true, label: 'See-Through Body, Cab & Wheels' },
    ],
  },
};

function createInitialDriveState() {
  return {
    x: 0,
    z: 0,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    throttle: 0,
    braking: false,
    heaveY: 0,
    heaveVel: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    wheelY: [SPEC.frontWheelR, SPEC.frontWheelR, SPEC.rearWheelR, SPEC.rearWheelR],
    wheelBounceVel: [0, 0, 0, 0],
  };
}

function HypercarAssembly({ fanAnimate, driveMode, carAssemblyRef, onReady }) {
  const assembly = useMemo(() => buildHypercar(), []);

  useEffect(() => {
    carAssemblyRef.current = assembly;
    onReady?.(assembly.csgStats);
  }, [assembly, carAssemblyRef, onReady]);

  // Idle fan rotation in Studio Mode (DriveController handles RPM-linked fan spin in Drive Mode)
  useFrame((_, delta) => {
    if (!fanAnimate || driveMode) return;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < assembly.fanRotors.length; i++) {
      assembly.fanRotors[i].rotation.z += dt * (i % 2 === 0 ? 2.4 : -2.4);
    }
  });

  return <primitive object={assembly.group} />;
}

function FollowFloorBounceLights({ driveStateRef }) {
  const rearLightRef = useRef();
  const frontLightRef = useRef();
  const rearTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, -2.95);
    return o;
  }, []);
  const frontTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, 2.85);
    return o;
  }, []);

  useFrame(() => {
    const s = driveStateRef.current;
    if (!s || !rearLightRef.current || !frontLightRef.current) return;
    const sinH = Math.sin(s.heading);
    const cosH = Math.cos(s.heading);
    const baseY = s.heaveY;

    rearLightRef.current.position.set(s.x - sinH * 2.42, 0.34 + baseY, s.z - cosH * 2.42);
    rearTarget.position.set(s.x - sinH * 2.95, baseY * 0.2, s.z - cosH * 2.95);

    frontLightRef.current.position.set(s.x + sinH * 2.45, 0.32 + baseY, s.z + cosH * 2.45);
    frontTarget.position.set(s.x + sinH * 2.85, baseY * 0.2, s.z + cosH * 2.85);
  });

  return (
    <>
      <primitive object={rearTarget} />
      <primitive object={frontTarget} />
      <spotLight
        ref={rearLightRef}
        position={[0, 0.34, -2.42]}
        target={rearTarget}
        angle={0.95}
        penumbra={1}
        intensity={16}
        distance={5.5}
        decay={1.6}
        color="#ff1a12"
      />
      <spotLight
        ref={frontLightRef}
        position={[0, 0.32, 2.45]}
        target={frontTarget}
        angle={0.9}
        penumbra={1}
        intensity={7.5}
        distance={4.5}
        decay={1.7}
        color="#f2f6ff"
      />
    </>
  );
}

function StudioCameraRig({ controlsRef, presetRequest, userAutoRotate, enabled }) {
  const { camera } = useThree();
  const lerpState = useRef(null);
  const idleTimer = useRef(null);
  const [effectiveAutoRotate, setEffectiveAutoRotate] = useState(userAutoRotate);

  useEffect(() => {
    setEffectiveAutoRotate(userAutoRotate && enabled);
  }, [userAutoRotate, enabled]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !enabled) return;

    const onStart = () => {
      lerpState.current = null;
      setEffectiveAutoRotate(false);
      clearTimeout(idleTimer.current);
    };

    const onEnd = () => {
      clearTimeout(idleTimer.current);
      if (userAutoRotate && enabled) {
        idleTimer.current = setTimeout(() => {
          setEffectiveAutoRotate(true);
        }, 3200);
      }
    };

    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      clearTimeout(idleTimer.current);
    };
  }, [controlsRef, userAutoRotate, enabled]);

  useEffect(() => {
    if (!presetRequest || !enabled) return;
    const preset =
      presetRequest.key === '__exploded__'
        ? EXPLODED_CAMERA_PRESET
        : CAMERA_PRESETS[presetRequest.key];
    if (!preset || !controlsRef.current) return;
    setEffectiveAutoRotate(false);
    clearTimeout(idleTimer.current);
    lerpState.current = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      startTarget: controlsRef.current.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      progress: 0,
    };
  }, [presetRequest, camera, controlsRef, enabled]);

  useFrame((_, delta) => {
    if (!enabled || !lerpState.current || !controlsRef.current) return;
    const st = lerpState.current;
    st.progress = Math.min(1, st.progress + Math.min(delta, 0.05) * 1.4);
    const s = st.progress * st.progress * (3 - 2 * st.progress);
    camera.position.lerpVectors(st.startPos, st.endPos, s);
    controlsRef.current.target.lerpVectors(st.startTarget, st.endTarget, s);
    if (st.progress >= 1) {
      lerpState.current = null;
      if (userAutoRotate) {
        idleTimer.current = setTimeout(() => setEffectiveAutoRotate(true), 2400);
      }
    }
  });

  if (!enabled) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0.48, -0.04]}
      enableDamping
      dampingFactor={0.055}
      enablePan={false}
      minDistance={2.5}
      maxDistance={15.0}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI * 0.488}
      autoRotate={effectiveAutoRotate}
      autoRotateSpeed={0.55}
    />
  );
}

export default function App() {
  const controlsRef = useRef(null);
  const carAssemblyRef = useRef(null);
  const rapierCarBodyRef = useRef(null);
  const glRef = useRef(null);
  const keySpotRef = useRef(null);
  const keySpotTarget = useMemo(() => new THREE.Object3D(), []);
  const keySpotTargetRef = useRef(keySpotTarget);
  const driveStateRef = useRef(createInitialDriveState());

  const [driveMode, setDriveMode] = useState(false);
  const [explodedView, setExplodedView] = useState(false);
  const [viewMode, setViewMode] = useState('showcase'); // 'showcase' | 'wireframe' | 'xray'
  const [viewFading, setViewFading] = useState(false);
  const fadeTimerRef = useRef(null);
  const [shotFlash, setShotFlash] = useState(false);
  const [shotToast, setShotToast] = useState('');
  const shotTimerRef = useRef(null);
  const [telemetry, setTelemetry] = useState({ mph: 0, gear: 'P', rpmNorm: 0 });

  const [activeCam, setActiveCam] = useState('Hero 3/4');
  const [presetRequest, setPresetRequest] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [n8aoOn] = useState(true);
  const [thrustersOn, setThrustersOn] = useState(false);
  const [paintColor, setPaintColor] = useState('#c8ccd0');
  const [paintOpen, setPaintOpen] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [pathTracerOn, setPathTracerOn] = useState(false);
  const [ptSamples, setPtSamples] = useState(0);

  const [libStatus, setLibStatus] = useState({
    drei: false,
    rapier: false,
    postprocessing: false,
    n8ao: false,
    csg: false,
    csm: false,
    quarks: false,
    pathtracer: false,
  });

  const markReady = useCallback((keys) => {
    setLibStatus((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const k of keys) {
        if (!next[k]) {
          next[k] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const handleCarReady = useCallback(() => {
    markReady(['csg', 'csm']);
  }, [markReady]);

  const handleQuarksReady = useCallback(() => markReady(['quarks']), [markReady]);
  const handleRapierReady = useCallback(() => markReady(['rapier']), [markReady]);
  const handlePostReady = useCallback(() => markReady(['postprocessing', 'n8ao']), [markReady]);
  const handlePtReady = useCallback(() => markReady(['pathtracer']), [markReady]);

  const handleCamPreset = (key) => {
    soundEngine.playSfx('click');
    if (driveMode) setDriveMode(false);
    setActiveCam(key);
    setPresetRequest({ key, seq: Date.now() });
  };

  const toggleDriveMode = () => {
    setDriveMode((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.preloadAllSfx();
        soundEngine.playSfx('ignition');
        setExplodedView(false);
        setPathTracerOn(false);
        setTelemetry({ mph: 0, gear: 'P', rpmNorm: 0 });
      } else {
        soundEngine.playSfx('click');
        setPresetRequest({ key: 'Hero 3/4', seq: Date.now() });
        setActiveCam('Hero 3/4');
      }
      return next;
    });
  };

  const switchViewMode = useCallback((nextMode) => {
    if (nextMode === viewMode) return;
    soundEngine.playSfx('mode');
    if (nextMode !== 'showcase') setPathTracerOn(false);
    clearTimeout(fadeTimerRef.current);
    setViewFading(true);
    fadeTimerRef.current = setTimeout(() => {
      setViewMode(nextMode);
      fadeTimerRef.current = setTimeout(() => {
        setViewFading(false);
      }, 150);
    }, 135);
  }, [viewMode]);

  useEffect(() => () => {
    clearTimeout(fadeTimerRef.current);
    clearTimeout(shotTimerRef.current);
    soundEngine.stopDriveMotor();
    soundEngine.setBgmEnabled(false);
  }, []);

  const handlePaintChange = useCallback((hex) => {
    setPaintColor(hex);
    const mat = carAssemblyRef.current?.matBodySilver;
    if (mat) {
      updateCsmBodyPaintColor(mat, hex);
    }
    if (viewMode !== 'showcase') {
      switchViewMode('showcase');
    }
  }, [viewMode, switchViewMode]);

  const togglePaintOpen = () => {
    soundEngine.playSfx('click');
    setPaintOpen((prev) => {
      const next = !prev;
      if (next && viewMode !== 'showcase') {
        switchViewMode('showcase');
      }
      return next;
    });
  };

  const toggleBgm = () => {
    setBgmOn((prev) => {
      const next = !prev;
      soundEngine.setBgmEnabled(next);
      if (next) soundEngine.playSfx('click');
      return next;
    });
  };

  const toggleSfx = () => {
    setSfxOn((prev) => {
      const next = !prev;
      soundEngine.setSfxEnabled(next);
      if (next) {
        soundEngine.preloadAllSfx();
        soundEngine.playSfx('click');
      }
      return next;
    });
  };

  const handleScreenshot = useCallback(() => {
    const gl = glRef.current;
    if (!gl || !gl.domElement) return;
    soundEngine.playSfx('shutter');

    const canvas = gl.domElement;
    const modeTag = driveMode ? 'drive' : explodedView ? 'exploded' : viewMode;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `hypercar-${modeTag}-${stamp}.png`;

    // Shutter flash visual feedback
    setShotFlash(true);
    requestAnimationFrame(() => {
      setTimeout(() => setShotFlash(false), 60);
    });

    const triggerDownload = (url, revoke = false) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 1000);

      clearTimeout(shotTimerRef.current);
      setShotToast(`Saved ${filename}`);
      shotTimerRef.current = setTimeout(() => setShotToast(''), 2400);
    };

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) triggerDownload(URL.createObjectURL(blob), true);
      }, 'image/png');
    } else {
      triggerDownload(canvas.toDataURL('image/png'), false);
    }
  }, [driveMode, explodedView, viewMode]);

  const toggleExplodedView = () => {
    setExplodedView((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playSfx('explode');
        setDriveMode(false);
        setPathTracerOn(false);
        setPresetRequest({ key: '__exploded__', seq: Date.now() });
      } else {
        soundEngine.playSfx('assemble');
        setPresetRequest({ key: activeCam || 'Hero 3/4', seq: Date.now() });
      }
      return next;
    });
  };

  const libEntries = [
    { key: 'csg', label: 'three-bvh-csg (Body Hull)' },
    { key: 'csm', label: 'CustomShaderMaterial' },
    { key: 'drei', label: '@react-three/drei' },
    { key: 'postprocessing', label: '@react-three/postprocessing' },
    { key: 'n8ao', label: 'n8ao' },
    { key: 'rapier', label: '@react-three/rapier' },
    { key: 'quarks', label: 'three.quarks' },
    { key: 'pathtracer', label: 'three-gpu-pathtracer' },
  ];

  const allReadyCount = Object.values(libStatus).filter(Boolean).length;
  const rpmBarPct = Math.min(100, Math.max(6, (telemetry.rpmNorm ?? 0) * 100));
  const activeLegend = useMemo(() => {
    if (viewMode !== 'showcase') return VIEW_LEGENDS[viewMode];
    return {
      ...VIEW_LEGENDS.showcase,
      items: VIEW_LEGENDS.showcase.items.map((item, idx) =>
        idx === 0 ? { ...item, color: paintColor } : item
      ),
    };
  }, [viewMode, paintColor]);

  return (
    <>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 35, near: 0.08, far: 220, position: [-4.15, 2.25, 3.95] }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl }) => {
          glRef.current = gl;
          markReady(['drei']);
        }}
      >
        <color attach="background" args={['#06070a']} />
        {!pathTracerOn && (
          <fog
            attach="fog"
            args={[
              '#06070a',
              driveMode ? 28 : explodedView ? 14 : 7.5,
              driveMode ? 98 : explodedView ? 34 : 22,
            ]}
          />
        )}

        {/* Dramatic Dark Automotive Studio Lighting Rig */}
        <ambientLight intensity={driveMode ? 0.24 : 0.14} color="#c8d6eb" />
        <hemisphereLight args={['#dce6f7', '#090b0f', driveMode ? 0.58 : 0.42]} />

        {/* Overhead-Diagonal Main Key Softbox Spotlight (follows vehicle in Drive Mode) */}
        <primitive object={keySpotTarget} />
        <spotLight
          ref={keySpotRef}
          target={keySpotTarget}
          position={[-4.2, 6.8, 3.6]}
          angle={0.62}
          penumbra={0.85}
          intensity={58}
          distance={24}
          decay={1.45}
          color="#f7f9ff"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />

        {/* Secondary Rear Overhead Rim Key */}
        <spotLight
          position={[0.6, 5.8, -4.6]}
          angle={0.58}
          penumbra={0.9}
          intensity={44}
          distance={18}
          decay={1.5}
          color="#e4ecff"
        />

        {/* Subtle Grazing Fill Lights */}
        <directionalLight position={[4.5, 1.8, 4.2]} intensity={0.78} color="#eef3ff" />
        <directionalLight position={[-4.2, 1.6, -2.5]} intensity={0.45} color="#dce6f8" />

        {/* Downward-Aimed Floor Reflection Bounce Lights following vehicle */}
        <FollowFloorBounceLights driveStateRef={driveStateRef} />

        {/* Photographic Overhead Softbox Reflection Rig via drei Environment */}
        {!pathTracerOn && (
          <Environment resolution={512} frames={1}>
            <Lightformer
              form="rect"
              intensity={3.6}
              position={[-1.4, 5.2, 0.6]}
              rotation={[Math.PI / 2.2, 0.15, 0.35]}
              scale={[11, 2.2, 1]}
              color="#f4f7ff"
            />
            <Lightformer
              form="rect"
              intensity={2.0}
              position={[-6.5, 1.9, 0.5]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[9, 1.2, 1]}
              color="#dce7ff"
            />
            <Lightformer
              form="rect"
              intensity={2.2}
              position={[6.2, 2.2, -1.2]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[8, 1.4, 1]}
              color="#ffffff"
            />
            <Lightformer
              form="circle"
              intensity={1.25}
              position={[-2.2, 5.2, 5.8]}
              rotation={[0.55, Math.PI, 0]}
              scale={3.4}
              color="#fff9f2"
            />
          </Environment>
        )}

        {/* Cinematic Polished Dark Slate Studio Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <circleGeometry args={[28, 72]} />
          {pathTracerOn ? (
            <meshStandardMaterial color="#12141a" metalness={0.25} roughness={0.35} />
          ) : (
            <MeshReflectorMaterial
              blur={[300, 100]}
              resolution={512}
              mixBlur={0.92}
              mixStrength={2.25}
              roughness={0.56}
              depthScale={1.05}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.45}
              color="#101218"
              metalness={0.48}
              mirror={0.62}
            />
          )}
        </mesh>

        {/* Drive Proving Ground: Speed Bumps, Staggered Suspension Humps & Lane Guides */}
        <ProvingGround visible={driveMode} />

        {/* CSG-Sculpted + CSM-Shaded Hypercar with Independent Suspension Wheels */}
        <HypercarAssembly
          fanAnimate={!pathTracerOn}
          driveMode={driveMode}
          carAssemblyRef={carAssemblyRef}
          onReady={handleCarReady}
        />

        {/* Drive Physics, 4-Wheel Independent Suspension & Chase Camera */}
        <DriveController
          enabled={driveMode}
          carAssemblyRef={carAssemblyRef}
          driveStateRef={driveStateRef}
          followLightRef={keySpotRef}
          followLightTargetRef={keySpotTargetRef}
          rapierCarBodyRef={rapierCarBodyRef}
          onTelemetry={setTelemetry}
        />

        {/* Smooth 2-Second Exploded View Animation & 3D Callout Leader Lines */}
        <ExplodedViewController
          exploded={explodedView}
          driveMode={driveMode}
          viewMode={viewMode}
          carAssemblyRef={carAssemblyRef}
        />

        {/* Showcase / Wireframe / X-Ray View Mode Material & Edge Manager */}
        <ViewModeController
          viewMode={viewMode}
          exploded={explodedView}
          carAssemblyRef={carAssemblyRef}
        />

        {/* three.quarks Tire Mist & Road Particles Behind All 4 Tires */}
        <TireParticles
          enabled={driveMode && !pathTracerOn}
          driveStateRef={driveStateRef}
          carAssemblyRef={carAssemblyRef}
        />

        {/* three.quarks Cold-Gas Rear Thrusters (Follows Car) */}
        <QuarksThrusters
          enabled={thrustersOn && !pathTracerOn}
          carAssemblyRef={carAssemblyRef}
          onReady={handleQuarksReady}
        />

        {/* @react-three/rapier Physics (clean car & floor colliders, no spheres) */}
        <Suspense fallback={null}>
          <PhysicsProps
            active={!pathTracerOn}
            carBodyRef={rapierCarBodyRef}
            onReady={handleRapierReady}
          />
        </Suspense>

        {/* Studio Orbit Camera Controls (disabled while Chase Camera drives) */}
        <StudioCameraRig
          controlsRef={controlsRef}
          presetRequest={presetRequest}
          userAutoRotate={autoRotate && !pathTracerOn}
          enabled={!driveMode}
        />

        {/* @react-three/postprocessing + n8ao + Vignette + ACES Filmic */}
        <PostEffects
          enableN8AO={n8aoOn && viewMode === 'showcase'}
          enabled={!pathTracerOn}
          onReady={handlePostReady}
        />

        {/* three-gpu-pathtracer */}
        <PathTracerEngine
          enabled={pathTracerOn}
          controlsRef={controlsRef}
          onSamples={setPtSamples}
          onReady={handlePtReady}
        />
      </Canvas>

      {/* Quick smooth crossfade veil during Showcase / Wireframe / X-Ray switch */}
      <div className={`view-fade-veil ${viewFading ? 'fading' : ''}`} />
      <div className={`screenshot-flash ${shotFlash ? 'active' : ''}`} />
      {shotToast && <div className="shot-toast">{shotToast}</div>}

      {/* Top-Center 3 View Buttons: Showcase | Wireframe | X-Ray */}
      <div className="hud-top-switcher" role="tablist" aria-label="Render view mode">
        <button
          role="tab"
          aria-selected={viewMode === 'showcase'}
          className={`view-mode-btn ${viewMode === 'showcase' ? 'active' : ''}`}
          onClick={() => switchViewMode('showcase')}
        >
          Showcase
        </button>
        <button
          role="tab"
          aria-selected={viewMode === 'wireframe'}
          className={`view-mode-btn wire ${viewMode === 'wireframe' ? 'active' : ''}`}
          onClick={() => switchViewMode('wireframe')}
        >
          Wireframe
        </button>
        <button
          role="tab"
          aria-selected={viewMode === 'xray'}
          className={`view-mode-btn xray ${viewMode === 'xray' ? 'active' : ''}`}
          onClick={() => switchViewMode('xray')}
        >
          X-Ray
        </button>
      </div>

      {/* Top-Right Compact Audio Controls: BGM & SFX */}
      <div className="hud-audio-controls" role="group" aria-label="Audio controls">
        <button
          className={`audio-btn ${bgmOn ? 'active' : ''}`}
          onClick={toggleBgm}
          title="Toggle Upbeat Hip-Hop BGM (136 BPM, Openverse)"
        >
          <span className="audio-dot" />
          BGM
        </button>
        <button
          className={`audio-btn ${sfxOn ? 'active' : ''}`}
          onClick={toggleSfx}
          title="Toggle Sports Car V8/Racing Engine & Earshot SFX"
        >
          <span className="audio-dot" />
          SFX
        </button>
      </div>

      {/* Bottom-Left Compact Color Legend */}
      <div className="hud-legend" aria-label="Color legend">
        <div className="hud-legend-title">{activeLegend.title}</div>
        <div className="hud-legend-list">
          {activeLegend.items.map((item) => (
            <div className="hud-legend-item" key={item.label}>
              <span
                className="hud-swatch"
                style={{
                  background: item.translucent ? 'rgba(124, 196, 255, 0.25)' : item.color,
                  borderColor: item.translucent ? '#7cc4ff' : 'rgba(255,255,255,0.28)',
                  boxShadow: item.glow ? `0 0 8px ${item.glow}` : 'none',
                }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top-Left Studio Title */}
      <div className="hud-top-left">
        <div className="hud-title">
          Electric Wedge Hypercar &mdash;{' '}
          {driveMode ? 'Drive Proving Ground' : explodedView ? 'Exploded Technical View' : 'Cinematic Studio'}
        </div>
      </div>

      {/* Bottom MPH Speedometer (Visible in Drive Mode) */}
      {driveMode && (
        <div className="drive-hud" aria-label="Vehicle speed in miles per hour">
          <div className="drive-speed-row">
            <span className={`drive-gear ${telemetry.gear === 'BRK' ? 'brk' : ''}`}>
              {telemetry.gear}
            </span>
            <span className="drive-speed-num">{telemetry.mph}</span>
            <span className="drive-speed-unit">MPH</span>
          </div>
          <div className="drive-bar-track">
            <div className="drive-bar-fill" style={{ width: `${rpmBarPct}%` }} />
          </div>
          <div className="drive-keys-hint">
            W/S or &uarr;/&darr; Drive &bull; A/D or &larr;/&rarr; Steer &bull; Space Brake &bull; R Reset
          </div>
        </div>
      )}

      {/* Bottom Studio & Drive Controls */}
      <div className="hud-controls" role="toolbar" aria-label="Studio controls">
        <button
          className={`hud-btn drive-btn ${driveMode ? 'active' : ''}`}
          onClick={toggleDriveMode}
        >
          {driveMode ? 'Exit Drive' : 'Drive'}
        </button>

        <button
          className={`hud-btn explode-btn ${explodedView ? 'active' : ''}`}
          onClick={toggleExplodedView}
        >
          {explodedView ? 'Assemble' : 'Exploded View'}
        </button>

        <div className="hud-divider" />

        {Object.keys(CAMERA_PRESETS).map((key) => (
          <button
            key={key}
            className={`hud-btn ${!driveMode && activeCam === key ? 'active' : ''}`}
            onClick={() => handleCamPreset(key)}
          >
            {key}
          </button>
        ))}

        <div className="hud-divider" />

        {!driveMode && (
          <button
            className={`hud-btn ${autoRotate ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playSfx('click');
              setAutoRotate((v) => !v);
            }}
          >
            Auto Turn
          </button>
        )}

        <button
          className={`hud-btn ${thrustersOn ? 'active' : ''}`}
          onClick={() => {
            setThrustersOn((v) => {
              const next = !v;
              soundEngine.playSfx(next ? 'thruster' : 'click');
              return next;
            });
          }}
        >
          Thrusters
        </button>

        <button
          className={`hud-btn paint-btn ${paintOpen ? 'active' : ''}`}
          onClick={togglePaintOpen}
          title="Change metallic body paint color"
        >
          <span className="paint-btn-dot" style={{ backgroundColor: paintColor }} />
          Paint
        </button>

        <div className="hud-divider" />

        <button
          className="hud-btn shot-btn"
          onClick={handleScreenshot}
          title="Download clean PNG screenshot"
        >
          Screenshot
        </button>
      </div>

      {/* Interactive Circular Color Wheel Paint Popover */}
      <PaintWheelPopover
        open={paintOpen}
        colorHex={paintColor}
        onChange={handlePaintChange}
        onClose={() => setPaintOpen(false)}
      />
    </>
  );
}
