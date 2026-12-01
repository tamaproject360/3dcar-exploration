import React, { useEffect } from 'react';
import { EffectComposer, Bloom, N8AO, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

export default function PostEffects({ enableN8AO = true, enabled = true, onReady }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <N8AO
        enabled={enableN8AO}
        aoRadius={0.55}
        distanceFalloff={1.15}
        intensity={2.05}
        quality="medium"
        halfRes
      />
      <Bloom
        intensity={0.48}
        luminanceThreshold={1.0}
        luminanceSmoothing={0.28}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.22} darkness={0.54} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
