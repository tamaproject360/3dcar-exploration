import React, { Suspense, useMemo } from 'react';

const lazyStageCache = new Map();

function getLazyStageComponent(stage) {
  if (!stage?.id || typeof stage.loadComponent !== 'function') return null;
  if (!lazyStageCache.has(stage.id)) {
    lazyStageCache.set(stage.id, React.lazy(stage.loadComponent));
  }
  return lazyStageCache.get(stage.id);
}

/**
 * Renders the currently active modular Drive Stage using React.lazy code-splitting.
 * Passes driveStateRef so infinite 360° stages can seamlessly wrap terrain & props around the car.
 */
export default function DriveStageRenderer({ stage, visible, driveStateRef }) {
  const StageComponent = useMemo(() => getLazyStageComponent(stage), [stage]);

  if (!visible || !StageComponent) return null;

  return (
    <Suspense fallback={null}>
      <StageComponent key={stage.id} stage={stage} driveStateRef={driveStateRef} />
    </Suspense>
  );
}
