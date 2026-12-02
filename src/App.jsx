import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from '@react-three/drei';
import {
  VEHICLE_REGISTRY,
  DEFAULT_VEHICLE_ID,
  getVehicleById,
} from './vehicles/registry.js';
import {
  applyVehiclePaintColor,
  disposeVehicleAssembly,
  resolveVehicleLegends,
} from './vehicles/contract.js';
import {
  STAGE_REGISTRY,
  DEFAULT_STAGE_ID,
  getStageById,
} from './stages/registry.js';
import { resolveStageAtmosphere } from './stages/contract.js';
import { soundEngine } from './audio/soundEngine.js';
import QuarksThrusters from './components/QuarksThrusters.jsx';
import TireParticles from './components/TireParticles.jsx';
import DriveStageRenderer from './components/DriveStageRenderer.jsx';
import DriveController from './components/DriveController.jsx';
import ExplodedViewController from './components/ExplodedViewController.jsx';
import ViewModeController from './components/ViewModeController.jsx';
import PaintWheelPopover from './components/PaintWheelPopover.jsx';
import PhysicsProps from './components/PhysicsProps.jsx';
import PostEffects from './components/PostEffects.jsx';
import PathTracerEngine from './components/PathTracerEngine.jsx';
import VehicleSelector from './components/VehicleSelector.jsx';
import { StageSelectorPills, StagePickerPopover } from './components/StageSelector.jsx';

function createInitialDriveState(spec = {}) {
  const frontR = spec.frontWheelR ?? 0.355;
  const rearR = spec.rearWheelR ?? 0.368;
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
    wheelY: [frontR, frontR, rearR, rearR],
    wheelBounceVel: [0, 0, 0, 0],
  };
}

function VehicleStage({ vehicle, initialPaintColor, fanAnimate, driveMode, carAssemblyRef, onReady }) {
  const [assembly, setAssembly] = useState(null);
  const paintOnMountRef = useRef(initialPaintColor);
  paintOnMountRef.current = initialPaintColor;

  useEffect(() => {
    let cancelled = false;
    let builtAssembly = null;

    const mountVehicle = async () => {
      const builder =
        typeof vehicle.build === 'function'
          ? vehicle.build
          : await vehicle.loadBuilder();

      if (cancelled) return;

      builtAssembly = await builder();
      if (cancelled) {
        if (builtAssembly?.dispose) builtAssembly.dispose();
        else disposeVehicleAssembly(builtAssembly);
        return;
      }

      if (paintOnMountRef.current) {
        applyVehiclePaintColor(builtAssembly, paintOnMountRef.current);
      }

      carAssemblyRef.current = builtAssembly;
      setAssembly(builtAssembly);
      onReady?.(builtAssembly);
    };

    mountVehicle();

    return () => {
      cancelled = true;
      if (builtAssembly) {
        if (carAssemblyRef.current === builtAssembly) {
          carAssemblyRef.current = null;
        }
        if (builtAssembly.dispose) builtAssembly.dispose();
        else disposeVehicleAssembly(builtAssembly);
      }
      setAssembly(null);
    };
  }, [vehicle, carAssemblyRef, onReady]);

  // Idle fan rotation in Studio Mode (DriveController handles RPM-linked fan spin in Drive Mode)
  useFrame((_, delta) => {
    if (!fanAnimate || driveMode || !assembly?.fanRotors?.length) return;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < assembly.fanRotors.length; i++) {
      assembly.fanRotors[i].rotation.z += dt * (i % 2 === 0 ? 2.4 : -2.4);
    }
  });

  if (!assembly?.group) return null;
  return <primitive object={assembly.group} />;
}

function FollowFloorBounceLights({ vehicle, driveStateRef }) {
  const rearCfg = vehicle?.lights?.rearBounce || {
    offsetZ: -2.42,
    targetOffsetZ: -2.95,
    y: 0.34,
    color: '#ff1a12',
    intensity: 16,
    distance: 5.5,
  };
  const frontCfg = vehicle?.lights?.frontBounce || {
    offsetZ: 2.45,
    targetOffsetZ: 2.85,
    y: 0.32,
    color: '#f2f6ff',
    intensity: 7.5,
    distance: 4.5,
  };

  const rearLightRef = useRef();
  const frontLightRef = useRef();
  const rearTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, rearCfg.targetOffsetZ);
    return o;
  }, [rearCfg.targetOffsetZ]);
  const frontTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, frontCfg.targetOffsetZ);
    return o;
  }, [frontCfg.targetOffsetZ]);

  useFrame(() => {
    const s = driveStateRef.current;
    if (!s || !rearLightRef.current || !frontLightRef.current) return;
    const sinH = Math.sin(s.heading);
    const cosH = Math.cos(s.heading);
    const baseY = s.heaveY;

    rearLightRef.current.position.set(
      s.x + sinH * rearCfg.offsetZ,
      rearCfg.y + baseY,
      s.z + cosH * rearCfg.offsetZ
    );
    rearTarget.position.set(
      s.x + sinH * rearCfg.targetOffsetZ,
      baseY * 0.2,
      s.z + cosH * rearCfg.targetOffsetZ
    );

    frontLightRef.current.position.set(
      s.x + sinH * frontCfg.offsetZ,
      frontCfg.y + baseY,
      s.z + cosH * frontCfg.offsetZ
    );
    frontTarget.position.set(
      s.x + sinH * frontCfg.targetOffsetZ,
      baseY * 0.2,
      s.z + cosH * frontCfg.targetOffsetZ
    );
  });

  return (
    <>
      <primitive object={rearTarget} />
      <primitive object={frontTarget} />
      <spotLight
        ref={rearLightRef}
        position={[0, rearCfg.y, rearCfg.offsetZ]}
        target={rearTarget}
        angle={0.95}
        penumbra={1}
        intensity={rearCfg.intensity}
        distance={rearCfg.distance}
        decay={1.6}
        color={rearCfg.color}
      />
      <spotLight
        ref={frontLightRef}
        position={[0, frontCfg.y, frontCfg.offsetZ]}
        target={frontTarget}
        angle={0.9}
        penumbra={1}
        intensity={frontCfg.intensity}
        distance={frontCfg.distance}
        decay={1.7}
        color={frontCfg.color}
      />
    </>
  );
}

function StudioCameraRig({ controlsRef, cameraConfig, presetRequest, userAutoRotate, enabled }) {
  const { camera } = useThree();
  const lerpState = useRef(null);
  const idleTimer = useRef(null);
  const [effectiveAutoRotate, setEffectiveAutoRotate] = useState(userAutoRotate);

  const presets = cameraConfig?.presets || {};
  const explodedPreset = cameraConfig?.explodedPreset;
  const orbitTarget = cameraConfig?.orbitTarget || [0, 0.48, -0.04];
  const minDistance = cameraConfig?.minDistance ?? 2.5;
  const maxDistance = cameraConfig?.maxDistance ?? 15.0;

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
        ? explodedPreset
        : presets[presetRequest.key];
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
  }, [presetRequest, camera, controlsRef, enabled, presets, explodedPreset]);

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
      target={orbitTarget}
      enableDamping
      dampingFactor={0.055}
      enablePan={false}
      minDistance={minDistance}
      maxDistance={maxDistance}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI * 0.488}
      autoRotate={effectiveAutoRotate}
      autoRotateSpeed={0.55}
    />
  );
}

export default function App() {
  const [selectedVehicleId, setSelectedVehicleId] = useState(DEFAULT_VEHICLE_ID);
  const [selectedStageId, setSelectedStageId] = useState(DEFAULT_STAGE_ID);
  const [stagePickerOpen, setStagePickerOpen] = useState(false);

  const activeVehicle = useMemo(
    () => getVehicleById(selectedVehicleId),
    [selectedVehicleId]
  );
  const activeStage = useMemo(
    () => getStageById(selectedStageId),
    [selectedStageId]
  );
  const stageAtmo = useMemo(
    () => resolveStageAtmosphere(activeStage),
    [activeStage]
  );

  const capabilities = activeVehicle.capabilities || {};
  const canExplode = capabilities.explodedView !== false;
  const canThrusters = capabilities.thrusters !== false && (activeVehicle.thrusters?.offsets?.length ?? 0) > 0;
  const canPaint = capabilities.paintable !== false;
  const cameraPresets = activeVehicle.camera?.presets || {};
  const initialCamKey = activeVehicle.camera?.initialPreset || Object.keys(cameraPresets)[0] || 'Hero 3/4';
  const initialCamPos = cameraPresets[initialCamKey]?.pos || [-4.15, 2.25, 3.95];

  const controlsRef = useRef(null);
  const carAssemblyRef = useRef(null);
  const rapierCarBodyRef = useRef(null);
  const glRef = useRef(null);
  const cameraRef = useRef(null);
  const explodedAlphaRef = useRef(0);
  const keySpotRef = useRef(null);
  const keySpotTarget = useMemo(() => new THREE.Object3D(), []);
  const keySpotTargetRef = useRef(keySpotTarget);
  const driveStateRef = useRef(createInitialDriveState(activeVehicle.spec));

  const [assemblyVersion, setAssemblyVersion] = useState(0);
  const [driveMode, setDriveMode] = useState(false);
  const [explodedView, setExplodedView] = useState(false);
  const [viewMode, setViewMode] = useState('showcase'); // 'showcase' | 'wireframe' | 'xray'
  const [viewFading, setViewFading] = useState(false);
  const fadeTimerRef = useRef(null);
  const [shotFlash, setShotFlash] = useState(false);
  const [shotToast, setShotToast] = useState('');
  const shotTimerRef = useRef(null);
  const [legendVisible, setLegendVisible] = useState(true);
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [fsToast, setFsToast] = useState('');
  const fsToastTimerRef = useRef(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [telemetry, setTelemetry] = useState({ mph: 0, gear: 'P', rpmNorm: 0 });

  const [activeCam, setActiveCam] = useState(initialCamKey);
  const [presetRequest, setPresetRequest] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [n8aoOn] = useState(true);
  const [thrustersOn, setThrustersOn] = useState(false);
  const [paintColor, setPaintColor] = useState(activeVehicle.defaultPaint || '#c8ccd0');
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

  const handleVehicleReady = useCallback(() => {
    setAssemblyVersion((v) => v + 1);
    markReady(['csg', 'csm']);
  }, [markReady]);

  const handleQuarksReady = useCallback(() => markReady(['quarks']), [markReady]);
  const handleRapierReady = useCallback(() => markReady(['rapier']), [markReady]);
  const handlePostReady = useCallback(() => markReady(['postprocessing', 'n8ao']), [markReady]);
  const handlePtReady = useCallback(() => markReady(['pathtracer']), [markReady]);

  const flashFsToast = useCallback((msg, durationMs = 1800) => {
    clearTimeout(fsToastTimerRef.current);
    setFsToast(msg);
    fsToastTimerRef.current = setTimeout(() => setFsToast(''), durationMs);
  }, []);

  const handleSelectVehicle = useCallback((nextId) => {
    if (nextId === selectedVehicleId) return;
    const nextVehicle = getVehicleById(nextId);
    soundEngine.playSfx('mode');
    soundEngine.stopDriveMotor();

    setSelectedVehicleId(nextVehicle.id);
    setDriveMode(false);
    setExplodedView(false);
    explodedAlphaRef.current = 0;
    setPaintOpen(false);
    setPathTracerOn(false);
    setTelemetry({ mph: 0, gear: 'P', rpmNorm: 0 });
    driveStateRef.current = createInitialDriveState(nextVehicle.spec);

    setPaintColor(nextVehicle.defaultPaint || '#c8ccd0');
    if (nextVehicle.capabilities?.thrusters === false || !(nextVehicle.thrusters?.offsets?.length > 0)) {
      setThrustersOn(false);
    }

    const nextCamKey =
      nextVehicle.camera?.initialPreset ||
      Object.keys(nextVehicle.camera?.presets || {})[0] ||
      'Hero 3/4';
    setActiveCam(nextCamKey);
    setPresetRequest({ key: nextCamKey, seq: Date.now() });

    if (fullscreenMode) {
      flashFsToast(`Vehicle: ${nextVehicle.name}`, 2000);
    }
  }, [selectedVehicleId, fullscreenMode, flashFsToast]);

  const handleCamPreset = useCallback((key) => {
    soundEngine.playSfx('click');
    setDriveMode(false);
    setActiveCam(key);
    setPresetRequest({ key, seq: Date.now() });
  }, []);

  const toggleDriveMode = useCallback(() => {
    setDriveMode((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.preloadAllSfx();
        soundEngine.playSfx('ignition');
        setExplodedView(false);
        setPaintOpen(false);
        setStagePickerOpen(false);
        setPathTracerOn(false);
        setTelemetry({ mph: 0, gear: 'P', rpmNorm: 0 });
      } else {
        soundEngine.playSfx('click');
        setStagePickerOpen(false);
        setPresetRequest({ key: initialCamKey, seq: Date.now() });
        setActiveCam(initialCamKey);
      }
      return next;
    });
  }, [initialCamKey]);

  const handleSelectStage = useCallback((nextStageId) => {
    if (nextStageId === selectedStageId) return;
    const nextStage = getStageById(nextStageId);
    soundEngine.playSfx('mode');
    setSelectedStageId(nextStage.id);
    setTelemetry({ mph: 0, gear: 'P', rpmNorm: 0 });
    if (fullscreenMode || driveMode) {
      flashFsToast(`Stage: ${nextStage.name}`, 1800);
    }
  }, [selectedStageId, fullscreenMode, driveMode, flashFsToast]);

  const handleDriveWithStage = useCallback((nextStageId) => {
    const nextStage = getStageById(nextStageId);
    setSelectedStageId(nextStage.id);
    soundEngine.preloadAllSfx();
    soundEngine.playSfx('ignition');
    setDriveMode(true);
    setExplodedView(false);
    setPaintOpen(false);
    setStagePickerOpen(false);
    setPathTracerOn(false);
    setTelemetry({ mph: 0, gear: 'P', rpmNorm: 0 });
    if (fullscreenMode) {
      flashFsToast(`Drive Stage: ${nextStage.name}`, 2200);
    }
  }, [fullscreenMode, flashFsToast]);

  const toggleStagePicker = useCallback(() => {
    soundEngine.playSfx('click');
    setStagePickerOpen((prev) => {
      const next = !prev;
      if (next) setPaintOpen(false);
      return next;
    });
  }, []);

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
    clearTimeout(fsToastTimerRef.current);
    soundEngine.stopDriveMotor();
    soundEngine.setBgmEnabled(false);
  }, []);

  // Sync clean fullscreen state if user exits native browser fullscreen via ESC
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    soundEngine.playSfx('click');
    setFullscreenMode((prev) => {
      const next = !prev;
      if (next) {
        setPaintOpen(false);
        setShowShortcuts(false);
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        flashFsToast('Full Screen — Press H for Shortcuts · F or ESC to Exit', 3200);
      } else {
        setShowShortcuts(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
      return next;
    });
  }, [flashFsToast]);

  const toggleLegend = useCallback(() => {
    soundEngine.playSfx('click');
    setLegendVisible((prev) => !prev);
  }, []);

  const handlePaintChange = useCallback((hex) => {
    if (!canPaint) return;
    setPaintColor(hex);
    applyVehiclePaintColor(carAssemblyRef.current, hex);
    if (viewMode !== 'showcase') {
      switchViewMode('showcase');
    }
  }, [canPaint, viewMode, switchViewMode]);

  const togglePaintOpen = useCallback(() => {
    if (!canPaint) return;
    soundEngine.playSfx('click');
    setPaintOpen((prev) => {
      const next = !prev;
      if (next) {
        setStagePickerOpen(false);
        if (viewMode !== 'showcase') {
          switchViewMode('showcase');
        }
      }
      return next;
    });
  }, [canPaint, viewMode, switchViewMode]);

  const toggleBgm = useCallback(() => {
    setBgmOn((prev) => {
      const next = !prev;
      soundEngine.setBgmEnabled(next);
      if (next) soundEngine.playSfx('click');
      return next;
    });
  }, []);

  const toggleSfx = useCallback(() => {
    setSfxOn((prev) => {
      const next = !prev;
      soundEngine.setSfxEnabled(next);
      if (next) {
        soundEngine.preloadAllSfx();
        soundEngine.playSfx('click');
      }
      return next;
    });
  }, []);

  const handleScreenshot = useCallback(() => {
    const gl = glRef.current;
    if (!gl || !gl.domElement) return;
    soundEngine.playSfx('shutter');

    const srcCanvas = gl.domElement;
    const modeTag = driveMode ? `drive-${activeStage.id}` : explodedView ? 'exploded' : viewMode;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `${activeVehicle.id}-${modeTag}-${stamp}.png`;

    // Shutter flash visual feedback
    setShotFlash(true);
    requestAnimationFrame(() => {
      setTimeout(() => setShotFlash(false), 60);
    });

    // Composite WebGL frame + projected 2D Exploded View callout labels so labels appear in PNG
    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcCanvas.width;
    outCanvas.height = srcCanvas.height;
    const ctx = outCanvas.getContext('2d');
    ctx.drawImage(srcCanvas, 0, 0);

    const labelAlpha = explodedAlphaRef.current;
    const camera = cameraRef.current;
    const callouts = activeVehicle.exploded?.callouts || [];
    if (labelAlpha > 0.02 && camera && callouts.length > 0) {
      const dpr = srcCanvas.width / Math.max(1, srcCanvas.clientWidth || window.innerWidth);
      const fontSize = Math.round(10.5 * dpr);
      const padX = Math.round(10 * dpr);
      const padY = Math.round(4.5 * dpr);
      const proj = new THREE.Vector3();

      ctx.save();
      ctx.globalAlpha = labelAlpha;
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        proj.set(c.tip[0], c.tip[1], c.tip[2]).project(camera);
        if (proj.z > 1) continue;

        const px = (proj.x * 0.5 + 0.5) * outCanvas.width;
        const py = (-proj.y * 0.5 + 0.5) * outCanvas.height;
        const text = c.name.toUpperCase();

        // Emulate letter-spacing 0.14em cleanly across browsers
        const letterGap = fontSize * 0.14;
        let textW = 0;
        for (let k = 0; k < text.length; k++) {
          textW += ctx.measureText(text[k]).width + (k < text.length - 1 ? letterGap : 0);
        }

        const pillW = textW + padX * 2;
        const pillH = fontSize + padY * 2;
        const radius = pillH / 2;
        const left = px - pillW / 2;
        const top = py - pillH / 2;

        // Pill shadow & background
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 12 * dpr;
        ctx.shadowOffsetY = 3 * dpr;
        ctx.beginPath();
        ctx.roundRect(left, top, pillW, pillH, radius);
        ctx.fillStyle = 'rgba(10, 13, 19, 0.88)';
        ctx.fill();
        ctx.restore();

        // Crisp pill border
        ctx.beginPath();
        ctx.roundRect(left, top, pillW, pillH, radius);
        ctx.lineWidth = Math.max(1, 1 * dpr);
        ctx.strokeStyle = 'rgba(215, 225, 240, 0.48)';
        ctx.stroke();

        // Tracked uppercase label text
        ctx.fillStyle = '#eef3fa';
        ctx.textAlign = 'left';
        let cursorX = px - textW / 2;
        for (let k = 0; k < text.length; k++) {
          const ch = text[k];
          ctx.fillText(ch, cursorX, py + 0.5 * dpr);
          cursorX += ctx.measureText(ch).width + letterGap;
        }
      }
      ctx.restore();
    }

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

    if (outCanvas.toBlob) {
      outCanvas.toBlob((blob) => {
        if (blob) triggerDownload(URL.createObjectURL(blob), true);
      }, 'image/png');
    } else {
      triggerDownload(outCanvas.toDataURL('image/png'), false);
    }
  }, [activeVehicle, activeStage.id, driveMode, explodedView, viewMode]);

  const toggleExplodedView = useCallback(() => {
    if (!canExplode) return;
    setExplodedView((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playSfx('explode');
        setDriveMode(false);
        setPathTracerOn(false);
        setPresetRequest({ key: '__exploded__', seq: Date.now() });
      } else {
        soundEngine.playSfx('assemble');
        setPresetRequest({ key: activeCam || initialCamKey, seq: Date.now() });
      }
      return next;
    });
  }, [canExplode, activeCam, initialCamKey]);

  // Global keyboard shortcuts (works everywhere, especially in Full Screen mode)
  useEffect(() => {
    const camKeys = Object.keys(cameraPresets);

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();

      // Always-available shortcuts (even while driving)
      if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (key === 'escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (stagePickerOpen) {
          setStagePickerOpen(false);
          return;
        }
        if (paintOpen) {
          setPaintOpen(false);
          return;
        }
        if (driveMode) {
          toggleDriveMode();
          if (fullscreenMode) flashFsToast('Exited Drive Mode');
          return;
        }
        if (fullscreenMode) {
          toggleFullscreen();
        }
        return;
      }

      if (key === 'h' || key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      // Cycle registered vehicles with [ and ]
      if ((key === '[' || key === ']') && VEHICLE_REGISTRY.length > 1) {
        const curIdx = VEHICLE_REGISTRY.findIndex((v) => v.id === activeVehicle.id);
        const delta = key === ']' ? 1 : -1;
        const nextIdx = (curIdx + delta + VEHICLE_REGISTRY.length) % VEHICLE_REGISTRY.length;
        handleSelectVehicle(VEHICLE_REGISTRY[nextIdx].id);
        return;
      }

      // Cycle modular Drive Stages with , and . (works live in Drive Mode or Studio Mode)
      if ((key === ',' || key === '.') && STAGE_REGISTRY.length > 1) {
        const curIdx = STAGE_REGISTRY.findIndex((s) => s.id === activeStage.id);
        const delta = key === '.' ? 1 : -1;
        const nextIdx = (curIdx + delta + STAGE_REGISTRY.length) % STAGE_REGISTRY.length;
        handleSelectStage(STAGE_REGISTRY[nextIdx].id);
        return;
      }

      // Open / close Stage Picker with G
      if (key === 'g') {
        toggleStagePicker();
        return;
      }

      // While in Drive Mode, reserve WASD, R, Space, and Arrow keys for driving
      if (driveMode) {
        if (key === 'x') {
          toggleDriveMode();
          if (fullscreenMode) flashFsToast('Exited Drive Mode');
        } else if (key === 'k') {
          handleScreenshot();
        } else if (key === 'm') {
          toggleBgm();
          if (fullscreenMode) flashFsToast(bgmOn ? 'BGM OFF' : 'BGM ON');
        } else if (key === 'n') {
          toggleSfx();
          if (fullscreenMode) flashFsToast(sfxOn ? 'SFX OFF' : 'SFX ON');
        } else if (key === 't' && canThrusters) {
          setThrustersOn((v) => {
            const next = !v;
            soundEngine.playSfx(next ? 'thruster' : 'click');
            if (fullscreenMode) flashFsToast(next ? 'Thrusters ON' : 'Thrusters OFF');
            return next;
          });
        } else if (key === '1') {
          switchViewMode('showcase');
          if (fullscreenMode) flashFsToast('View: Showcase');
        } else if (key === '2') {
          switchViewMode('wireframe');
          if (fullscreenMode) flashFsToast('View: Wireframe');
        } else if (key === '3') {
          switchViewMode('xray');
          if (fullscreenMode) flashFsToast('View: X-Ray');
        }
        return;
      }

      // Studio / Full Screen shortcuts (when NOT driving)
      if (key === 'd') {
        toggleDriveMode();
        if (fullscreenMode) flashFsToast('Drive Mode — WASD/Arrows · X or ESC to Exit', 2600);
      } else if (key === 'e' && canExplode) {
        toggleExplodedView();
        if (fullscreenMode) flashFsToast(explodedView ? 'Assembling Vehicle' : 'Exploded View');
      } else if (key === '1') {
        switchViewMode('showcase');
        if (fullscreenMode) flashFsToast('View: Showcase');
      } else if (key === '2') {
        switchViewMode('wireframe');
        if (fullscreenMode) flashFsToast('View: Wireframe');
      } else if (key === '3') {
        switchViewMode('xray');
        if (fullscreenMode) flashFsToast('View: X-Ray');
      } else if (key === 'v') {
        const order = ['showcase', 'wireframe', 'xray'];
        const next = order[(order.indexOf(viewMode) + 1) % order.length];
        switchViewMode(next);
        if (fullscreenMode) flashFsToast(`View: ${next.toUpperCase()}`);
      } else if (key === 'c' && camKeys.length > 0) {
        const nextIdx = (camKeys.indexOf(activeCam) + 1) % camKeys.length;
        const nextCam = camKeys[nextIdx];
        handleCamPreset(nextCam);
        if (fullscreenMode) flashFsToast(`Camera: ${nextCam}`);
      } else if (key >= '4' && key <= '9') {
        const cam = camKeys[Number(key) - 4];
        if (cam) {
          handleCamPreset(cam);
          if (fullscreenMode) flashFsToast(`Camera: ${cam}`);
        }
      } else if (key === 'o') {
        soundEngine.playSfx('click');
        setAutoRotate((v) => {
          const next = !v;
          if (fullscreenMode) flashFsToast(next ? 'Auto Turn ON' : 'Auto Turn OFF');
          return next;
        });
      } else if (key === 't' && canThrusters) {
        setThrustersOn((v) => {
          const next = !v;
          soundEngine.playSfx(next ? 'thruster' : 'click');
          if (fullscreenMode) flashFsToast(next ? 'Thrusters ON' : 'Thrusters OFF');
          return next;
        });
      } else if (key === 'l') {
        toggleLegend();
        if (fullscreenMode) flashFsToast(legendVisible ? 'Legend Hidden' : 'Legend Shown');
      } else if (key === 'p' && canPaint) {
        togglePaintOpen();
      } else if (key === 'm') {
        toggleBgm();
        if (fullscreenMode) flashFsToast(bgmOn ? 'BGM OFF' : 'BGM ON');
      } else if (key === 'n') {
        toggleSfx();
        if (fullscreenMode) flashFsToast(sfxOn ? 'SFX OFF' : 'SFX ON');
      } else if (key === 's' || key === 'k') {
        handleScreenshot();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeVehicle.id,
    activeStage.id,
    cameraPresets,
    canExplode,
    canThrusters,
    canPaint,
    driveMode,
    explodedView,
    viewMode,
    activeCam,
    fullscreenMode,
    paintOpen,
    stagePickerOpen,
    showShortcuts,
    legendVisible,
    bgmOn,
    sfxOn,
    toggleFullscreen,
    toggleDriveMode,
    toggleExplodedView,
    switchViewMode,
    handleCamPreset,
    handleSelectVehicle,
    handleSelectStage,
    toggleStagePicker,
    toggleLegend,
    togglePaintOpen,
    toggleBgm,
    toggleSfx,
    handleScreenshot,
    flashFsToast,
  ]);

  const showStudioFloor = !(driveMode && activeStage.hideStudioFloorInDrive);
  const rpmBarPct = Math.min(100, Math.max(6, (telemetry.rpmNorm ?? 0) * 100));
  const resolvedLegends = useMemo(
    () => resolveVehicleLegends(activeVehicle, paintColor),
    [activeVehicle, paintColor]
  );
  const activeLegend = resolvedLegends[viewMode] || resolvedLegends.showcase;

  return (
    <>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 35, near: 0.08, far: 420, position: initialCamPos }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl, camera }) => {
          glRef.current = gl;
          cameraRef.current = camera;
          markReady(['drei']);
        }}
      >
        <color attach="background" args={[driveMode ? stageAtmo.background : '#06070a']} />
        {!pathTracerOn && (
          <fog
            attach="fog"
            args={[
              driveMode ? stageAtmo.fogColor : '#06070a',
              driveMode ? stageAtmo.fogNear : explodedView ? 14 : 7.5,
              driveMode ? stageAtmo.fogFar : explodedView ? 34 : 22,
            ]}
          />
        )}

        {/* Dramatic Studio / Stage-Adaptive Lighting Rig */}
        <ambientLight
          intensity={driveMode ? stageAtmo.ambientIntensity : 0.14}
          color={driveMode ? stageAtmo.ambientColor : '#c8d6eb'}
        />
        <hemisphereLight
          args={[
            driveMode ? stageAtmo.hemiSkyColor : '#dce6f7',
            driveMode ? stageAtmo.hemiGroundColor : '#090b0f',
            driveMode ? stageAtmo.hemiIntensity : 0.42,
          ]}
        />

        {/* Overhead-Diagonal Main Key Softbox Spotlight (follows vehicle in Drive Mode) */}
        <primitive object={keySpotTarget} />
        <spotLight
          ref={keySpotRef}
          target={keySpotTarget}
          position={[-4.2, 6.8, 3.6]}
          angle={0.62}
          penumbra={0.85}
          intensity={driveMode ? stageAtmo.keyLightIntensity : 58}
          distance={24}
          decay={1.45}
          color={driveMode ? stageAtmo.keyLightColor : '#f7f9ff'}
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
        <FollowFloorBounceLights vehicle={activeVehicle} driveStateRef={driveStateRef} />

        {/* Stage-Adaptive Photographic Reflection Rig via drei Environment */}
        {!pathTracerOn && (
          <Environment key={driveMode ? `env-${activeStage.id}` : 'env-studio'} resolution={512} frames={1}>
            {driveMode && activeStage.id === 'snow-tundra' ? (
              <>
                <Lightformer form="rect" intensity={3.4} position={[0, 7, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[18, 4, 1]} color="#7dd3fc" />
                <Lightformer form="rect" intensity={2.6} position={[-6, 4.5, -4]} rotation={[0.4, Math.PI / 3, 0]} scale={[14, 2.2, 1]} color="#34d399" />
                <Lightformer form="rect" intensity={2.2} position={[7, 2.5, 3]} rotation={[0, -Math.PI / 2, 0]} scale={[12, 2.0, 1]} color="#e6f3ff" />
                <Lightformer form="ring" intensity={1.8} position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={16} color="#b9d6ee" />
              </>
            ) : driveMode && activeStage.id === 'forest-pass' ? (
              <>
                <Lightformer form="rect" intensity={2.8} position={[0, 6.5, 3]} rotation={[Math.PI / 2.2, 0, 0]} scale={[14, 3.2, 1]} color="#d9f0d8" />
                <Lightformer form="circle" intensity={3.2} position={[-5, 2.4, 5]} rotation={[0.2, Math.PI / 3, 0]} scale={4.2} color="#ffcf7d" />
                <Lightformer form="rect" intensity={1.8} position={[6.5, 2.2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 2.0, 1]} color="#7ab886" />
                <Lightformer form="rect" intensity={1.1} position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[14, 14, 1]} color="#2c3d28" />
              </>
            ) : driveMode && activeStage.id === 'circuit-straight' ? (
              <>
                <Lightformer form="rect" intensity={4.2} position={[0, 6.0, 1]} rotation={[Math.PI / 2, 0, 0]} scale={[16, 2.4, 1]} color="#edf4ff" />
                <Lightformer form="rect" intensity={2.8} position={[-7, 2.6, 0]} rotation={[0, Math.PI / 2, 0]} scale={[14, 1.4, 1]} color="#60a5fa" />
                <Lightformer form="rect" intensity={2.8} position={[7, 2.6, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[14, 1.4, 1]} color="#f8fafc" />
                <Lightformer form="rect" intensity={1.6} position={[0, 2.2, -7]} rotation={[0, 0, 0]} scale={[10, 1.2, 1]} color="#ff4d3d" />
              </>
            ) : (
              <>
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
              </>
            )}
          </Environment>
        )}

        {/* Cinematic Polished Dark Slate Studio Floor (hidden when active Drive Stage supplies its own ground) */}
        {showStudioFloor && (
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
        )}

        {/* Modular Drive Stage Renderer (Proving Ground, GP Circuit, Snow Park, Evergreen Forest, ...) */}
        <DriveStageRenderer stage={activeStage} visible={driveMode} driveStateRef={driveStateRef} />

        {/* Modular Vehicle Stage (Lazy-loads active vehicle & disposes GPU resources on switch) */}
        <VehicleStage
          key={activeVehicle.id}
          vehicle={activeVehicle}
          initialPaintColor={paintColor}
          fanAnimate={!pathTracerOn && capabilities.fanRotors !== false}
          driveMode={driveMode}
          carAssemblyRef={carAssemblyRef}
          onReady={handleVehicleReady}
        />

        {/* Drive Physics, 4-Wheel Independent Suspension & Chase Camera */}
        <DriveController
          key={`drive-${activeVehicle.id}`}
          enabled={driveMode}
          vehicle={activeVehicle}
          stage={activeStage}
          carAssemblyRef={carAssemblyRef}
          driveStateRef={driveStateRef}
          followLightRef={keySpotRef}
          followLightTargetRef={keySpotTargetRef}
          rapierCarBodyRef={rapierCarBodyRef}
          onTelemetry={setTelemetry}
        />

        {/* Smooth Exploded View Animation & 3D Callout Leader Lines */}
        <ExplodedViewController
          key={`exploded-${activeVehicle.id}`}
          exploded={explodedView && canExplode}
          driveMode={driveMode}
          viewMode={viewMode}
          vehicle={activeVehicle}
          carAssemblyRef={carAssemblyRef}
          labelAlphaRef={explodedAlphaRef}
        />

        {/* Showcase / Wireframe / X-Ray View Mode Material & Edge Manager */}
        <ViewModeController
          viewMode={viewMode}
          exploded={explodedView && canExplode}
          carAssemblyRef={carAssemblyRef}
          assemblyVersion={assemblyVersion}
        />

        {/* three.quarks Tire Mist / Snow Spray / Forest Dust Behind All 4 Tires */}
        <TireParticles
          key={`tires-${activeStage.id}`}
          enabled={driveMode && !pathTracerOn}
          stage={activeStage}
          driveStateRef={driveStateRef}
          carAssemblyRef={carAssemblyRef}
        />

        {/* three.quarks Rear Thrusters (Follows Car, Driven by Vehicle Nozzle Offsets) */}
        <QuarksThrusters
          key={`thrusters-${activeVehicle.id}`}
          enabled={thrustersOn && canThrusters && !pathTracerOn}
          nozzleOffsets={activeVehicle.thrusters?.offsets || []}
          carAssemblyRef={carAssemblyRef}
          onReady={handleQuarksReady}
        />

        {/* @react-three/rapier Physics (Dynamic Vehicle Colliders + Interactive Stage Props) */}
        <Suspense fallback={null}>
          <PhysicsProps
            key={`physics-${activeVehicle.id}-${driveMode ? activeStage.id : 'studio'}`}
            active={!pathTracerOn}
            driveMode={driveMode}
            stageId={activeStage.id}
            carBodyRef={rapierCarBodyRef}
            colliders={activeVehicle.physics?.colliders}
            onReady={handleRapierReady}
          />
        </Suspense>

        {/* Studio Orbit Camera Controls (disabled while Chase Camera drives) */}
        <StudioCameraRig
          controlsRef={controlsRef}
          cameraConfig={activeVehicle.camera}
          presetRequest={presetRequest}
          userAutoRotate={autoRotate && !pathTracerOn}
          enabled={!driveMode}
        />

        {/* @react-three/postprocessing + n8ao + Vignette + ACES Filmic */}
        <PostEffects
          enableN8AO={n8aoOn && viewMode === 'showcase'}
          enabled={!pathTracerOn}
          driveMode={driveMode}
          stageId={activeStage.id}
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
      {fsToast && !shotToast && <div className="fs-toast">{fsToast}</div>}

      {/* Top-Center 3 View Buttons: Showcase | Wireframe | X-Ray */}
      {!fullscreenMode && (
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
      )}

      {/* Top-Right Compact Controls: BGM, SFX, Legend Toggle & Full Screen */}
      {!fullscreenMode && (
        <div className="hud-audio-controls" role="group" aria-label="Audio and display controls">
          <button
            className={`audio-btn ${bgmOn ? 'active' : ''}`}
            onClick={toggleBgm}
            title="Toggle Upbeat Hip-Hop BGM (Shortcut: M)"
          >
            <span className="audio-dot" />
            BGM
          </button>
          <button
            className={`audio-btn ${sfxOn ? 'active' : ''}`}
            onClick={toggleSfx}
            title="Toggle Sports Car Engine & SFX (Shortcut: N)"
          >
            <span className="audio-dot" />
            SFX
          </button>
          <div className="hud-divider" />
          <button
            className={`audio-btn legend-toggle-btn ${legendVisible ? 'active' : ''}`}
            onClick={toggleLegend}
            title="Toggle Showcase Legend (Shortcut: L)"
            aria-pressed={legendVisible}
          >
            Legend
          </button>
          <button
            className="audio-btn fs-btn"
            onClick={toggleFullscreen}
            title="Clean Full Screen Mode — Press H for Keyboard Shortcuts (Shortcut: F)"
          >
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="10 2 14 2 14 6" />
              <polyline points="6 14 2 14 2 10" />
              <line x1="14" y1="2" x2="9.5" y2="6.5" />
              <line x1="2" y1="14" x2="6.5" y2="9.5" />
            </svg>
            Full Screen
          </button>
        </div>
      )}

      {/* Bottom-Left Compact Color Legend (toggleable) */}
      {!fullscreenMode && legendVisible && (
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
      )}

      {/* Top-Left Studio Title, Vehicle Selector & Live Drive Stage Switcher */}
      {!fullscreenMode && (
        <div className="hud-top-left">
          <div className="hud-title">CAR STUDIO</div>
          <VehicleSelector
            vehicles={VEHICLE_REGISTRY}
            activeId={activeVehicle.id}
            onSelect={handleSelectVehicle}
          />
          {driveMode && (
            <StageSelectorPills
              stages={STAGE_REGISTRY}
              activeId={activeStage.id}
              onSelect={handleSelectStage}
            />
          )}
        </div>
      )}

      {/* Bottom MPH Speedometer (Visible in Drive Mode) */}
      {driveMode && (
        <div
          className={`drive-hud ${fullscreenMode ? 'fs-minimal' : ''}`}
          aria-label="Vehicle speed in miles per hour"
        >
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
          {!fullscreenMode && (
            <div className="drive-keys-hint">
              W/S or &uarr;/&darr; Drive &bull; A/D or &larr;/&rarr; Steer &bull; Space Brake &bull; R Reset
            </div>
          )}
        </div>
      )}

      {/* Bottom Studio & Drive Controls */}
      {!fullscreenMode && (
        <div className="hud-controls" role="toolbar" aria-label="Studio controls">
          <button
            className={`hud-btn drive-btn ${driveMode ? 'active' : ''}`}
            onClick={toggleDriveMode}
            title="Drive Mode (Shortcut: D)"
          >
            {driveMode ? 'Exit Drive' : 'Drive'}
          </button>

          {STAGE_REGISTRY.length > 1 && (
            <button
              className={`hud-btn stage-btn ${stagePickerOpen ? 'active' : ''}`}
              onClick={toggleStagePicker}
              title={`Choose Drive Stage Arena (${activeStage.name}) — Shortcut: G`}
            >
              <span
                className="stage-pill-dot"
                style={{ backgroundColor: activeStage.accent || '#ff3828' }}
              />
              {activeStage.shortName || 'Stage'}
            </button>
          )}

          {canExplode && (
            <button
              className={`hud-btn explode-btn ${explodedView ? 'active' : ''}`}
              onClick={toggleExplodedView}
              title="Exploded View (Shortcut: E)"
            >
              {explodedView ? 'Assemble' : 'Exploded View'}
            </button>
          )}

          <div className="hud-divider" />

          {Object.keys(cameraPresets).map((key) => (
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
              title="Toggle Auto Turn (Shortcut: O)"
            >
              Auto Turn
            </button>
          )}

          {canThrusters && (
            <button
              className={`hud-btn ${thrustersOn ? 'active' : ''}`}
              onClick={() => {
                setThrustersOn((v) => {
                  const next = !v;
                  soundEngine.playSfx(next ? 'thruster' : 'click');
                  return next;
                });
              }}
              title="Toggle Rear Thrusters (Shortcut: T)"
            >
              Thrusters
            </button>
          )}

          {canPaint && (
            <button
              className={`hud-btn paint-btn ${paintOpen ? 'active' : ''}`}
              onClick={togglePaintOpen}
              title="Change metallic body paint color (Shortcut: P)"
            >
              <span className="paint-btn-dot" style={{ backgroundColor: paintColor }} />
              Paint
            </button>
          )}

          <div className="hud-divider" />

          <button
            className="hud-btn shot-btn"
            onClick={handleScreenshot}
            title="Download clean PNG screenshot (Shortcut: S or K)"
          >
            Screenshot
          </button>
        </div>
      )}

      {/* Modular Drive Stage Picker Popover (Shortcut: G) */}
      <StagePickerPopover
        open={stagePickerOpen}
        stages={STAGE_REGISTRY}
        activeId={activeStage.id}
        driveMode={driveMode}
        onSelect={handleSelectStage}
        onDriveWithStage={handleDriveWithStage}
        onClose={() => setStagePickerOpen(false)}
      />

      {/* Interactive Circular Color Wheel Paint Popover */}
      {canPaint && (
        <PaintWheelPopover
          open={paintOpen}
          colorHex={paintColor}
          defaultColor={activeVehicle.defaultPaint || '#c8ccd0'}
          presets={activeVehicle.paintPresets}
          onChange={handlePaintChange}
          onClose={() => setPaintOpen(false)}
        />
      )}

      {/* Keyboard Shortcuts Reference Overlay (Press H or ?) */}
      {showShortcuts && (
        <div className="shortcuts-modal" role="dialog" aria-label="Keyboard shortcuts">
          <div className="shortcuts-header">
            <span>Keyboard Shortcuts</span>
            <button
              type="button"
              className="paint-close-btn"
              onClick={() => setShowShortcuts(false)}
              aria-label="Close shortcuts"
            >
              &times;
            </button>
          </div>
          <div className="shortcuts-grid">
            <div><kbd>F</kbd> Full Screen</div>
            <div><kbd>ESC</kbd> Exit Mode / FS</div>
            <div><kbd>D</kbd> Enter Drive</div>
            <div><kbd>X</kbd> Exit Drive</div>
            <div><kbd>G</kbd> Stage Picker</div>
            <div><kbd>,</kbd><kbd>.</kbd> Cycle Stages</div>
            {canExplode && <div><kbd>E</kbd> Exploded View</div>}
            <div><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> View Modes</div>
            <div><kbd>V</kbd> Cycle Views</div>
            <div><kbd>C</kbd> / <kbd>4-9</kbd> Cameras</div>
            <div><kbd>O</kbd> Auto Turn</div>
            {canThrusters && <div><kbd>T</kbd> Thrusters</div>}
            {canPaint && <div><kbd>P</kbd> Paint Wheel</div>}
            <div><kbd>L</kbd> Toggle Legend</div>
            <div><kbd>S</kbd> / <kbd>K</kbd> Screenshot</div>
            <div><kbd>M</kbd> / <kbd>N</kbd> BGM / SFX</div>
            {VEHICLE_REGISTRY.length > 1 && <div><kbd>[</kbd><kbd>]</kbd> Switch Vehicle</div>}
            <div><kbd>H</kbd> Show / Hide Help</div>
          </div>
        </div>
      )}
    </>
  );
}
