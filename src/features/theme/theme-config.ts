export type ThemeMode = 'light' | 'dark';
export type ToggleAccent = 'ice' | 'cyan' | 'amethyst' | 'gold' | 'emerald';
export type ToggleBackdrop = 'transparent' | 'studio';

export interface ThemeSettings {
  mode: ThemeMode;
  accent: ToggleAccent;
  backdrop: ToggleBackdrop;
  speed: number;
  soundEnabled: boolean;
}

export interface AccentPalette {
  id: ToggleAccent;
  name: string;
  coreTop: string;
  coreBot: string;
  mid: string;
  glow: string;
  deep: string;
  pool: string;
  flash: string;
  traceCore: string;
}

export const ACCENT_PALETTES: Record<ToggleAccent, AccentPalette> = {
  ice: {
    id: 'ice',
    name: 'Ice Blue',
    coreTop: '#ffffff',
    coreBot: '#e8f5ff',
    mid: '#7dd3fc',
    glow: '#6ecbff',
    deep: '#38bdf8',
    pool: '#38bdf8',
    flash: '#5eead4',
    traceCore: '#f0f9ff',
  },
  cyan: {
    id: 'cyan',
    name: 'Northstar Cyan',
    coreTop: '#ffffff',
    coreBot: '#e0fdff',
    mid: '#67f5ff',
    glow: '#38f2ff',
    deep: '#06b6d4',
    pool: '#22d3ee',
    flash: '#a5f3fc',
    traceCore: '#ecfeff',
  },
  amethyst: {
    id: 'amethyst',
    name: 'Amethyst',
    coreTop: '#ffffff',
    coreBot: '#f5ebff',
    mid: '#d8b4fe',
    glow: '#c084fc',
    deep: '#9333ea',
    pool: '#a855f7',
    flash: '#f0abfc',
    traceCore: '#faf5ff',
  },
  gold: {
    id: 'gold',
    name: 'Solar Gold',
    coreTop: '#fffef8',
    coreBot: '#fef3c7',
    mid: '#fde68a',
    glow: '#fbbf24',
    deep: '#d97706',
    pool: '#f59e0b',
    flash: '#fef08a',
    traceCore: '#fffbeb',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    coreTop: '#f8fffc',
    coreBot: '#d1fae5',
    mid: '#6ee7b7',
    glow: '#34d399',
    deep: '#059669',
    pool: '#10b981',
    flash: '#5eead4',
    traceCore: '#ecfdf5',
  },
};

export const THEME_SETTINGS_STORAGE_KEY = 'northstar_theme_settings_v1';
export const THEME_SETTINGS_EVENT = 'northstar-theme-changed';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  mode: 'light',
  accent: 'ice',
  backdrop: 'transparent',
  speed: 1.0,
  soundEnabled: true,
};

function sanitizeAccent(val: unknown): ToggleAccent {
  if (val === 'ice' || val === 'cyan' || val === 'amethyst' || val === 'gold' || val === 'emerald') {
    return val;
  }
  return DEFAULT_THEME_SETTINGS.accent;
}

export function loadThemeSettings(): ThemeSettings {
  if (typeof window === 'undefined') return DEFAULT_THEME_SETTINGS;
  try {
    const raw = window.localStorage.getItem(THEME_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    const rawSpeed = Number(parsed.speed);
    return {
      mode: parsed.mode === 'dark' ? 'dark' : 'light',
      accent: sanitizeAccent(parsed.accent),
      backdrop: parsed.backdrop === 'studio' ? 'studio' : 'transparent',
      speed: Number.isFinite(rawSpeed) ? Math.max(0.5, Math.min(2.0, rawSpeed)) : 1.0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent<ThemeSettings>(THEME_SETTINGS_EVENT, { detail: settings }));
  } catch {
    // Ignore storage quota errors
  }
}
