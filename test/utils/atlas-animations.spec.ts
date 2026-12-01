import { beforeEach, describe, expect, it } from 'vitest';
import {
  ATLAS_ANIMATIONS,
  ATLAS_ANIMATION_CATEGORIES,
  matchAtlasActsForPrompt,
  pickRandomAtlasAct,
  resolveAtlasAct,
} from '@/features/copilot/engine/atlasAnimations';
import {
  DEFAULT_MOCHI_CONFIG,
  MOCHI_SETTINGS_STORAGE_KEY,
  loadMochiConfig,
  saveMochiConfig,
} from '@/features/copilot/utils/mochi-settings';

describe('Atlas 56-act choreography engine & customization', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('registers at least 56 unique valid choreographed acts across all 6 categories', () => {
    expect(ATLAS_ANIMATIONS.length).toBeGreaterThanOrEqual(56);

    const ids = new Set(ATLAS_ANIMATIONS.map((act) => act.id));
    expect(ids.size).toBe(ATLAS_ANIMATIONS.length);

    for (const act of ATLAS_ANIMATIONS) {
      expect(act.id.length).toBeGreaterThan(0);
      expect(act.name.length).toBeGreaterThan(0);
      expect(act.dur).toBeGreaterThan(0);
      expect(ATLAS_ANIMATION_CATEGORIES).toContain(act.cat);
      const midFrame = act.k(act.dur * 0.5, 0.5);
      expect(typeof midFrame).toBe('object');
    }
  });

  it('resolves direct Atlas act IDs and legacy Mochi actions safely', () => {
    expect(resolveAtlasAct('wave_bounce')?.id).toBe('wave_bounce');
    expect(resolveAtlasAct('northstar_ascension')?.cat).toBe('Cosmic & Magic Acts');
    expect(resolveAtlasAct('wave_tentacles')?.id).toBe('wave_bounce');
    expect(resolveAtlasAct('boop')?.id).toBe('jelly_wobble');
    expect(resolveAtlasAct('idle')).toBeNull();
    expect(resolveAtlasAct('nonexistent_act_id')).toBeNull();
  });

  it('matches prompt keywords to appropriate act pools and avoids recent acts', () => {
    const codingMatches = matchAtlasActsForPrompt('Help me debug this TypeScript timetable API');
    expect(codingMatches.length).toBeGreaterThan(0);
    expect(codingMatches.every((a) => a.cat === 'Thinking, Coding & Work')).toBe(true);

    const loveMatches = matchAtlasActsForPrompt('Thank you, you are so sweet!');
    expect(loveMatches.some((a) => a.id === 'blow_kiss' || a.id === 'love_struck_float')).toBe(true);

    const cosmicMatches = matchAtlasActsForPrompt('Show me a supernova star magic trick');
    expect(cosmicMatches.every((a) => a.cat === 'Cosmic & Magic Acts')).toBe(true);

    const subset = ATLAS_ANIMATIONS.slice(0, 3);
    const chosen = pickRandomAtlasAct(subset, [subset[0].id, subset[1].id]);
    expect(chosen.id).toBe(subset[2].id);

    const fallback = pickRandomAtlasAct(subset, subset.map((a) => a.id));
    expect(subset.map((a) => a.id)).toContain(fallback.id);
  });

  it('persists and sanitizes Atlas 3D avatar customization config safely', () => {
    saveMochiConfig({
      ...DEFAULT_MOCHI_CONFIG,
      persona: 'atlas',
      atlasPresetName: 'Cyber Neon',
      atlasBodyColor: '#1e1b4b',
      atlasEarStyle: 'halo',
      atlasAccessory: 'crown',
      atlasBgTheme: 'aurora',
      atlasScale: 1.25,
      atlasAnimSpeed: 1.5,
      atlasParticleDensity: 80,
    });

    const loaded = loadMochiConfig();
    expect(loaded.persona).toBe('atlas');
    expect(loaded.atlasPresetName).toBe('Cyber Neon');
    expect(loaded.atlasBodyColor).toBe('#1e1b4b');
    expect(loaded.atlasEarStyle).toBe('halo');
    expect(loaded.atlasAccessory).toBe('crown');
    expect(loaded.atlasBgTheme).toBe('aurora');
    expect(loaded.atlasScale).toBe(1.25);

    window.localStorage.setItem(
      MOCHI_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        persona: 'invalid_persona',
        atlasBodyColor: 'not-a-hex',
        atlasEarStyle: 'wings',
        atlasAccessory: 'sword',
        atlasScale: 99,
        atlasParticleDensity: 9999,
      }),
    );
    const sanitized = loadMochiConfig();
    expect(sanitized.persona).toBe(DEFAULT_MOCHI_CONFIG.persona);
    expect(sanitized.atlasBodyColor).toBe(DEFAULT_MOCHI_CONFIG.atlasBodyColor);
    expect(sanitized.atlasEarStyle).toBe(DEFAULT_MOCHI_CONFIG.atlasEarStyle);
    expect(sanitized.atlasAccessory).toBe(DEFAULT_MOCHI_CONFIG.atlasAccessory);
    expect(sanitized.atlasScale).toBeLessThanOrEqual(1.35);
    expect(sanitized.atlasParticleDensity).toBeLessThanOrEqual(120);
  });
});
