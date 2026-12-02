import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import StageFloatingIslandModel from './StageFloatingIslands.jsx';
import { soundEngine } from '../audio/soundEngine.js';

const ISLAND_SPACING = 8.4;

/**
 * Individual floating island slot inside the 3D carousel track.
 * Gently hovers, rotates slowly, scales subtly on hover, and triggers selection when clicked.
 */
function FloatingIslandSlot({
  stage,
  index,
  isActive,
  hovered,
  onHoverChange,
  onConfirm,
}) {
  const slotRef = useRef(null);
  const spinRef = useRef(null);
  const glowRingRef = useRef(null);
  const scaleRef = useRef(isActive ? 1.0 : 0.78);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (slotRef.current) {
      const targetScale = isActive ? (hovered ? 1.07 : 1.0) : 0.76;
      scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, Math.min(1, dt * 8));
      slotRef.current.scale.setScalar(scaleRef.current);

      const bobAmp = isActive ? 0.085 : 0.04;
      const hoverLift = isActive && hovered ? 0.14 : 0;
      slotRef.current.position.y = Math.sin(t * 1.45 + index * 1.4) * bobAmp + hoverLift - 0.18;
    }

    if (spinRef.current) {
      spinRef.current.rotation.y += dt * (isActive ? (hovered ? 0.42 : 0.24) : 0.12);
    }

    if (glowRingRef.current) {
      const mat = glowRingRef.current.material;
      const targetOpacity = isActive ? (hovered ? 0.55 : 0.26) : 0.05;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, Math.min(1, dt * 8));
    }
  });

  const accentColor = stage.accent || '#60a5fa';

  return (
    <group position={[index * ISLAND_SPACING, 0, 0]}>
      <group
        ref={slotRef}
        onClick={(e) => {
          e.stopPropagation();
          if (isActive) {
            onConfirm(stage.id);
          }
        }}
        onPointerOver={(e) => {
          if (!isActive) return;
          e.stopPropagation();
          onHoverChange(true);
        }}
        onPointerOut={(e) => {
          if (!isActive) return;
          e.stopPropagation();
          onHoverChange(false);
        }}
      >
        <group ref={spinRef} rotation={[0, -0.45, 0]}>
          <StageFloatingIslandModel stageId={stage.id} accent={accentColor} />
        </group>

        {/* Generous invisible hit volume so clicking anywhere on the floating island feels effortless */}
        {isActive && (
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[2.65, 2.35, 2.35, 16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        )}
      </group>

      {/* Soft accent halo & floating drop-shadow ring beneath the island */}
      <mesh ref={glowRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, 0]}>
        <ringGeometry args={[1.65, 2.15, 42]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={0.22}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.54, 0]}>
        <circleGeometry args={[2.1, 36]} />
        <meshBasicMaterial color="#000000" transparent opacity={isActive ? 0.42 : 0.14} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Horizontal 3D carousel track smoothly sliding to center the selected island.
 */
function CarouselScene({ stages, focusedIndex, hovered, onHoverChange, onConfirm }) {
  const trackRef = useRef(null);
  const currentXRef = useRef(-focusedIndex * ISLAND_SPACING);

  // Snap immediately on first mount so it starts centered on the currently active stage
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current && trackRef.current) {
      currentXRef.current = -focusedIndex * ISLAND_SPACING;
      trackRef.current.position.x = currentXRef.current;
      initializedRef.current = true;
    }
  }, [focusedIndex]);

  useFrame((_, rawDelta) => {
    if (!trackRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const targetX = -focusedIndex * ISLAND_SPACING;
    currentXRef.current = THREE.MathUtils.lerp(
      currentXRef.current,
      targetX,
      1 - Math.exp(-8.5 * dt)
    );
    trackRef.current.position.x = currentXRef.current;
  });

  const activeAccent = stages[focusedIndex]?.accent || '#60a5fa';

  return (
    <>
      <ambientLight intensity={0.72} color="#dbe8ff" />
      <hemisphereLight args={['#eef5ff', '#1c2433', 0.85]} />
      <directionalLight position={[4.5, 7.2, 5.5]} intensity={1.75} color="#fff9ee" />
      <directionalLight position={[-5.2, 3.8, -3.5]} intensity={0.85} color="#a9c8ff" />
      <pointLight position={[0, 2.2, 3.2]} intensity={3.2} distance={14} color={activeAccent} />

      <group ref={trackRef}>
        {stages.map((stage, idx) => (
          <FloatingIslandSlot
            key={stage.id}
            stage={stage}
            index={idx}
            isActive={idx === focusedIndex}
            hovered={idx === focusedIndex && hovered}
            onHoverChange={onHoverChange}
            onConfirm={onConfirm}
          />
        ))}
      </group>
    </>
  );
}

/**
 * 3D Floating Island Stage Carousel Popup.
 * Shown when the user clicks "Drive" (or opens Stage Picker via G):
 * - Browse all registered stages with left/right carousel arrows
 * - Stage title floats clearly above each 3D floating island preview
 * - Click directly on the floating island (or press Enter) to confirm & enter Drive Mode!
 */
export default function StageCarouselModal({
  open,
  stages,
  activeId,
  driveMode,
  onSelectAndDrive,
  onClose,
}) {
  const initialIndex = useMemo(() => {
    const idx = stages.findIndex((s) => s.id === activeId);
    return idx >= 0 ? idx : 0;
  }, [stages, activeId]);

  const [focusedIndex, setFocusedIndex] = useState(initialIndex);
  const [islandHovered, setIslandHovered] = useState(false);

  // Sync focused island to currently active stage whenever modal opens
  useEffect(() => {
    if (open) {
      setFocusedIndex(initialIndex);
      setIslandHovered(false);
    }
  }, [open, initialIndex]);

  const handleStep = useCallback(
    (delta) => {
      if (!stages.length) return;
      soundEngine.playSfx('click');
      setIslandHovered(false);
      setFocusedIndex((prev) => (prev + delta + stages.length) % stages.length);
    },
    [stages.length]
  );

  const focusedStage = stages[focusedIndex] || stages[0];

  const handleConfirm = useCallback(
    (stageId) => {
      const targetId = stageId || focusedStage?.id;
      if (!targetId) return;
      onSelectAndDrive(targetId);
    },
    [focusedStage, onSelectAndDrive]
  );

  // Keyboard navigation while carousel popup is open (Arrows / [ ] / Enter / Escape)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft' || e.key === '[') {
        e.preventDefault();
        e.stopPropagation();
        handleStep(-1);
      } else if (e.key === 'ArrowRight' || e.key === ']') {
        e.preventDefault();
        e.stopPropagation();
        handleStep(1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        handleConfirm(focusedStage?.id);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose, handleStep, handleConfirm, focusedStage]);

  if (!open || !focusedStage) return null;

  const surfaceLabel = focusedStage.surface?.label || 'Tarmac';
  const layoutLabel =
    focusedStage.boundary?.type === 'infinite'
      ? 'Infinite 360°'
      : focusedStage.boundary?.loopZ
        ? 'Endless Straight'
        : 'Open Arena';

  return (
    <div
      className="stage-carousel-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Drive Stage"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="stage-carousel-modal">
        {/* Top Modal Bar */}
        <div className="stage-carousel-topbar">
          <div className="stage-carousel-kicker">
            {driveMode ? 'SWITCH DRIVE STAGE' : 'SELECT DRIVE STAGE'}
            <span className="stage-carousel-counter">
              {' · '}
              {focusedIndex + 1} / {stages.length}
            </span>
          </div>
          <button
            type="button"
            className="stage-carousel-close"
            onClick={onClose}
            aria-label="Close stage selector"
            title="Cancel (ESC)"
          >
            &times;
          </button>
        </div>

        {/* Stage Title Floating Directly Above the 3D Floating Island */}
        <div className="stage-island-header" key={focusedStage.id}>
          <div className="stage-island-title-row">
            <span
              className="stage-island-accent-dot"
              style={{
                backgroundColor: focusedStage.accent || '#60a5fa',
                boxShadow: `0 0 14px ${focusedStage.accent || '#60a5fa'}`,
              }}
            />
            <h2 className="stage-island-title">{focusedStage.name}</h2>
          </div>
          <div className="stage-island-badges">
            <span>{focusedStage.category || 'Arena'}</span>
            <span>&bull;</span>
            <span>{surfaceLabel}</span>
            <span>&bull;</span>
            <span>{layoutLabel}</span>
          </div>
        </div>

        {/* 3D Floating Island Viewport + Left/Right Carousel Arrows */}
        <div
          className={`stage-carousel-viewport ${islandHovered ? 'island-hovered' : ''}`}
        >
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 2.75, 6.25], fov: 36, near: 0.1, far: 60 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <CarouselScene
              stages={stages}
              focusedIndex={focusedIndex}
              hovered={islandHovered}
              onHoverChange={setIslandHovered}
              onConfirm={handleConfirm}
            />
          </Canvas>

          {stages.length > 1 && (
            <>
              <button
                type="button"
                className="stage-carousel-nav prev"
                onClick={() => handleStep(-1)}
                aria-label="Previous stage"
                title="Previous Stage (←)"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <button
                type="button"
                className="stage-carousel-nav next"
                onClick={() => handleStep(1)}
                aria-label="Next stage"
                title="Next Stage (→)"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Bottom Description, Click-to-Drive Prompt & Carousel Pagination Dots */}
        <div className="stage-carousel-footer">
          {focusedStage.description && (
            <p className="stage-carousel-desc">{focusedStage.description}</p>
          )}

          <button
            type="button"
            className={`stage-carousel-confirm ${islandHovered ? 'hovered' : ''}`}
            onClick={() => handleConfirm(focusedStage.id)}
            style={{
              '--stage-accent': focusedStage.accent || '#60a5fa',
            }}
          >
            <span
              className="stage-pill-dot"
              style={{
                backgroundColor: focusedStage.accent || '#60a5fa',
                boxShadow: `0 0 10px ${focusedStage.accent || '#60a5fa'}`,
              }}
            />
            {driveMode
              ? `Switch to ${focusedStage.shortName || focusedStage.name}`
              : `Click Floating Island to Drive · ${focusedStage.shortName || focusedStage.name}`}
          </button>

          {stages.length > 1 && (
            <div className="stage-carousel-dots" role="tablist" aria-label="Stage pages">
              {stages.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === focusedIndex}
                  aria-label={s.name}
                  className={`stage-carousel-dot ${idx === focusedIndex ? 'active' : ''}`}
                  onClick={() => {
                    if (idx !== focusedIndex) {
                      soundEngine.playSfx('click');
                      setFocusedIndex(idx);
                    }
                  }}
                  style={
                    idx === focusedIndex
                      ? { backgroundColor: s.accent || '#ffffff', boxShadow: `0 0 10px ${s.accent || '#ffffff'}` }
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
