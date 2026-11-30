import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_MOCHI_CONFIG,
  MOCHI_PRESETS,
  MOCHI_SETTINGS_STORAGE_KEY,
  inferMochiMoodFromText,
  loadMochiConfig,
  saveMochiConfig,
} from '@/features/copilot/utils/mochi-settings';
import { createBlobCreature } from '@/features/copilot/engine/blobCreature.js';
import { createGPUFurSystem } from '@/features/copilot/engine/furSystem.js';

describe('Mochi customization config & mood reaction', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists and clamps custom colors, fur settings, and environment safely', () => {
    saveMochiConfig({
      ...DEFAULT_MOCHI_CONFIG,
      presetName: MOCHI_PRESETS[2].name,
      baseColor: '#131638',
      tipColor: '#67e8f9',
      furLength: 0.48,
      environment: 'highrise',
    });

    const loaded = loadMochiConfig();
    expect(loaded.presetName).toBe('Midnight Velvet');
    expect(loaded.baseColor).toBe('#131638');
    expect(loaded.tipColor).toBe('#67e8f9');
    expect(loaded.furLength).toBe(0.48);
    expect(loaded.environment).toBe('highrise');

    window.localStorage.setItem(
      MOCHI_SETTINGS_STORAGE_KEY,
      JSON.stringify({ baseColor: 'bad-hex', furLength: 99, environment: 'invalid' }),
    );
    const sanitized = loadMochiConfig();
    expect(sanitized.baseColor).toBe(DEFAULT_MOCHI_CONFIG.baseColor);
    expect(sanitized.furLength).toBe(0.56);
    expect(sanitized.environment).toBe(DEFAULT_MOCHI_CONFIG.environment);
  });

  it('infers expressive Mochi mood from prompts and AI responses', () => {
    expect(inferMochiMoodFromText('How does attendance buffer work?')).toBe('confused');
    expect(inferMochiMoodFromText('Hello!', 'Great, all set!')).toBe('happy');
    expect(inferMochiMoodFromText('Check exam', 'Warning: missed deadline')).toBe('alert');
    expect(inferMochiMoodFromText('Summarize notes', 'Here is your summary.')).toBe('speaking');
  });

  it('initializes 3D jellyfish plushy geometry and fur system without runtime errors', () => {
    const creature = createBlobCreature();
    expect(creature.bodyGeometry.index).not.toBeNull();
    expect(creature.bodyGeometry.attributes.aGroomTangent).toBeDefined();
    expect(creature.bodyGeometry.attributes.aPlushZone).toBeDefined();
    expect(creature.bodyGeometry.attributes.aFollicleMask).toBeDefined();

    const fur = createGPUFurSystem(creature.bodyGeometry, DEFAULT_MOCHI_CONFIG);
    expect(fur.shellMesh).toBeDefined();
    expect(fur.strandMesh).toBeDefined();
    expect(() => creature.triggerAction('swim_pulse')).not.toThrow();
    expect(() => creature.triggerAction('celebrate_twirl')).not.toThrow();
  });
});
