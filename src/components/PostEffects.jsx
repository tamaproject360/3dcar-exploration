import React, { useEffect } from 'react';
import { EffectComposer, Bloom, N8AO, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

export default function PostEffects({
  enableN8AO = true,
  enabled = true,
  driveMode = false,
  stageId = 'proving-ground',
  onReady,
}) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  if (!enabled) return null;

  // Stage-aware cinematic grading: crisp AO grounding & controlled glow for lights/aurora/lanterns
  const aoRadius = driveMode ? 0.82 : 0.55;
  const aoIntensity = driveMode ? 2.25 : 2.05;
  const bloomIntensity = !driveMode
    ? 0.48
    : stageId === 'snow-tundra'
      ? 0.42
      : stageId === 'forest-pass'
        ? 0.58
        : 0.54;
  const bloomThreshold = driveMode && stageId === 'snow-tundra' ? 1.15 : 1.0;
  const vignetteDarkness = driveMode && stageId === 'snow-tundra' ? 0.44 : 0.54;

  return (
    <EffectComposer multisampling={0}>
      <N8AO
        enabled={enableN8AO}
        aoRadius={aoRadius}
        distanceFalloff={1.25}
        intensity={aoIntensity}
        quality="medium"
        halfRes
      />
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={bloomThreshold}
        luminanceSmoothing={0.28}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.22} darkness={vignetteDarkness} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
