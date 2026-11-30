import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_THEME_SETTINGS,
  THEME_SETTINGS_STORAGE_KEY,
  loadThemeSettings,
  saveThemeSettings,
} from '@/features/theme/theme-config';

describe('theme-config & Obsidian Chrome Toggle customization', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists dark mode, accent palette, backdrop, speed, and audio settings', () => {
    saveThemeSettings({
      mode: 'dark',
      accent: 'amethyst',
      backdrop: 'studio',
      speed: 1.5,
      soundEnabled: false,
    });

    const loaded = loadThemeSettings();
    expect(loaded.mode).toBe('dark');
    expect(loaded.accent).toBe('amethyst');
    expect(loaded.backdrop).toBe('studio');
    expect(loaded.speed).toBe(1.5);
    expect(loaded.soundEnabled).toBe(false);
  });

  it('clamps speed and falls back cleanly on malformed localStorage data', () => {
    window.localStorage.setItem(
      THEME_SETTINGS_STORAGE_KEY,
      JSON.stringify({ mode: 'invalid', accent: 'nope', speed: 99 }),
    );
    const sanitized = loadThemeSettings();
    expect(sanitized.mode).toBe(DEFAULT_THEME_SETTINGS.mode);
    expect(sanitized.accent).toBe(DEFAULT_THEME_SETTINGS.accent);
    expect(sanitized.speed).toBe(2.0);
  });
});
