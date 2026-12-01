'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  DEFAULT_MOCHI_CONFIG,
  clampNum,
  sanitizeHex,
} from '@/features/copilot/utils/mochi-settings';
import {
  CompanionPersona,
  MochiAction,
  MochiCustomizationConfig,
  MochiEnvironmentId,
  MochiMood,
} from '@/features/copilot/types/mochi.types';

const MochiCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/MochiCanvas').then(
      (m) => m.MochiCanvas,
    ),
  { ssr: false },
);

const AtlasCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/AtlasCanvas').then(
      (m) => m.AtlasCanvas,
    ),
  { ssr: false },
);

declare global {
  interface Window {
    setMochiConfig?: (patch: Partial<MochiCustomizationConfig>) => void;
    setMochiState?: (state: {
      mood?: MochiMood;
      audioLevel?: number;
      boop?: boolean;
      action?: MochiAction;
    }) => void;
  }
}

export default function MochiEmbedPage() {
  const [config, setConfig] = useState<MochiCustomizationConfig>(() => {
    const base: MochiCustomizationConfig = {
      ...DEFAULT_MOCHI_CONFIG,
      environment: 'transparent',
      atlasBgTheme: 'workspace',
    };
    if (typeof window === 'undefined') return base;
    const params = new URLSearchParams(window.location.search);
    const personaParam = params.get('persona') as CompanionPersona | null;
    const envParam = params.get('env') as MochiEnvironmentId | null;
    const validEnvs = new Set<MochiEnvironmentId>([
      'transparent',
      'studio',
      'meadow',
      'highrise',
      'ar',
    ]);
    return {
      ...base,
      persona: personaParam === 'mochi' ? 'mochi' : 'atlas',
      baseColor: sanitizeHex(params.get('baseColor'), base.baseColor),
      tipColor: sanitizeHex(params.get('tipColor'), base.tipColor),
      keyColor: sanitizeHex(params.get('keyColor'), base.keyColor),
      atlasBodyColor: sanitizeHex(params.get('atlasBodyColor'), base.atlasBodyColor),
      atlasGlowColor: sanitizeHex(params.get('atlasGlowColor'), base.atlasGlowColor),
      atlasRingColor: sanitizeHex(params.get('atlasRingColor'), base.atlasRingColor),
      atlasStarColor: sanitizeHex(params.get('atlasStarColor'), base.atlasStarColor),
      furLength: clampNum(params.get('furLength'), 0.14, 0.56, base.furLength),
      furDensity: clampNum(params.get('furDensity'), 0.15, 1.0, base.furDensity),
      curliness: clampNum(params.get('curliness'), 0, 1, base.curliness),
      clumping: clampNum(params.get('clumping'), 0, 1, base.clumping),
      roughness: clampNum(params.get('roughness'), 0.1, 0.98, base.roughness),
      specular: clampNum(params.get('specular'), 0, 0.85, base.specular),
      windStrength: clampNum(params.get('windStrength'), 0, 2.5, base.windStrength),
      lightAngle: clampNum(params.get('lightAngle'), -180, 180, base.lightAngle),
      lightIntensity: clampNum(params.get('lightIntensity'), 0.3, 2.5, base.lightIntensity),
      rimIntensity: clampNum(params.get('rimIntensity'), 0, 2.5, base.rimIntensity),
      environment: envParam && validEnvs.has(envParam) ? envParam : base.environment,
      gpuFurEnabled: params.get('gpu') !== '0',
    };
  });
  const [mood, setMood] = useState<MochiMood>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [boopTrigger, setBoopTrigger] = useState(0);
  const [activeAction, setActiveAction] = useState<MochiAction>('idle');
  const [actionTrigger, setActionTrigger] = useState(0);

  useEffect(() => {
    window.setMochiConfig = (patch) => {
      setConfig((prev) => ({ ...prev, ...patch }));
    };

    window.setMochiState = (next) => {
      if (next.mood) setMood(next.mood);
      if (typeof next.audioLevel === 'number') {
        setAudioLevel(Math.max(0, Math.min(1, next.audioLevel)));
      }
      if (next.boop) {
        setBoopTrigger((c) => c + 1);
      }
      if (next.action) {
        setActiveAction(next.action);
        setActionTrigger((c) => c + 1);
      }
    };

    return () => {
      delete window.setMochiConfig;
      delete window.setMochiState;
    };
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent">
      {config.persona === 'atlas' ? (
        <AtlasCanvas
          config={config}
          mood={mood}
          audioLevel={audioLevel}
          boopTrigger={boopTrigger}
          activeAction={activeAction}
          actionTrigger={actionTrigger}
          className="h-full w-full"
        />
      ) : (
        <MochiCanvas
          config={config}
          mood={mood}
          audioLevel={audioLevel}
          boopTrigger={boopTrigger}
          activeAction={activeAction}
          actionTrigger={actionTrigger}
          className="h-full w-full"
          interactiveZoom={false}
        />
      )}
    </div>
  );
}
