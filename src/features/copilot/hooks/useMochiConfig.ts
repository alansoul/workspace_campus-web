'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AtlasColorPreset,
  MochiCustomizationConfig,
  MochiFurPreset,
} from '../types/mochi.types';
import {
  DEFAULT_MOCHI_CONFIG,
  MOCHI_SETTINGS_EVENT,
  loadMochiConfig,
  saveMochiConfig,
} from '../utils/mochi-settings';

export function useMochiConfig() {
  const [config, setConfig] = useState<MochiCustomizationConfig>(() =>
    loadMochiConfig(),
  );

  useEffect(() => {
    const onConfigEvent = (event: Event) => {
      const custom = event as CustomEvent<MochiCustomizationConfig>;
      if (custom.detail) {
        setConfig(custom.detail);
      } else {
        setConfig(loadMochiConfig());
      }
    };

    const onStorage = () => {
      setConfig(loadMochiConfig());
    };

    window.addEventListener(MOCHI_SETTINGS_EVENT, onConfigEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(MOCHI_SETTINGS_EVENT, onConfigEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateConfig = useCallback(
    (patch: Partial<MochiCustomizationConfig>) => {
      setConfig((prev) => {
        const next: MochiCustomizationConfig = {
          ...prev,
          ...patch,
          presetName:
            patch.presetName !== undefined ? patch.presetName : prev.presetName,
        };
        saveMochiConfig(next);
        return next;
      });
    },
    [],
  );

  const applyAtlasPreset = useCallback((preset: AtlasColorPreset) => {
    setConfig((prev) => {
      const next: MochiCustomizationConfig = {
        ...prev,
        persona: 'atlas',
        atlasPresetName: preset.name,
        atlasBodyColor: preset.body,
        atlasGlowColor: preset.glow,
        atlasRingColor: preset.ring,
        atlasStarColor: preset.star,
      };
      saveMochiConfig(next);
      return next;
    });
  }, []);

  const applyPreset = useCallback((preset: MochiFurPreset) => {
    setConfig((prev) => {
      const next: MochiCustomizationConfig = {
        ...prev,
        presetName: preset.name,
        baseColor: preset.baseColor,
        tipColor: preset.tipColor,
        keyColor: preset.keyColor,
        furLength: preset.furLength,
        furDensity: preset.furDensity,
        roughness: preset.roughness,
        specular: preset.specular,
        clumping: preset.clumping,
        curliness: preset.curliness,
      };
      saveMochiConfig(next);
      return next;
    });
  }, []);

  const resetConfig = useCallback(() => {
    saveMochiConfig(DEFAULT_MOCHI_CONFIG);
    setConfig(DEFAULT_MOCHI_CONFIG);
  }, []);

  return { config, setConfig, updateConfig, applyPreset, applyAtlasPreset, resetConfig };
}
