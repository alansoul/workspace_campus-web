'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  DEFAULT_THEME_SETTINGS,
  THEME_SETTINGS_EVENT,
  THEME_SETTINGS_STORAGE_KEY,
  loadThemeSettings,
  saveThemeSettings,
  type ThemeSettings,
} from './theme-config';

interface ThemeContextValue {
  settings: ThemeSettings;
  isDark: boolean;
  toggleMode: () => void;
  updateSettings: (patch: Partial<ThemeSettings>) => void;
  resetSettings: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyDomTheme(mode: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
}

let cachedRawTheme: string | null | undefined = undefined;
let cachedThemeSnapshot: ThemeSettings = DEFAULT_THEME_SETTINGS;

function getClientThemeSnapshot(): ThemeSettings {
  if (typeof window === 'undefined') return DEFAULT_THEME_SETTINGS;
  try {
    const raw = window.localStorage.getItem(THEME_SETTINGS_STORAGE_KEY);
    if (raw === cachedRawTheme) {
      return cachedThemeSnapshot;
    }
    cachedRawTheme = raw;
    cachedThemeSnapshot = loadThemeSettings();
    return cachedThemeSnapshot;
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
}

function getServerThemeSnapshot(): ThemeSettings {
  return DEFAULT_THEME_SETTINGS;
}

function subscribeThemeStore(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleChange = () => {
    cachedRawTheme = undefined;
    onStoreChange();
  };
  window.addEventListener(THEME_SETTINGS_EVENT, handleChange);
  window.addEventListener('storage', handleChange);
  return () => {
    window.removeEventListener(THEME_SETTINGS_EVENT, handleChange);
    window.removeEventListener('storage', handleChange);
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const settings = useSyncExternalStore(
    subscribeThemeStore,
    getClientThemeSnapshot,
    getServerThemeSnapshot,
  );

  useEffect(() => {
    applyDomTheme(settings.mode);
  }, [settings.mode]);

  const updateSettings = useCallback((patch: Partial<ThemeSettings>) => {
    const current = getClientThemeSnapshot();
    saveThemeSettings({ ...current, ...patch });
  }, []);

  const toggleMode = useCallback(() => {
    const current = getClientThemeSnapshot();
    saveThemeSettings({
      ...current,
      mode: current.mode === 'dark' ? 'light' : 'dark',
    });
  }, []);

  const resetSettings = useCallback(() => {
    saveThemeSettings(DEFAULT_THEME_SETTINGS);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        settings,
        isDark: settings.mode === 'dark',
        toggleMode,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeSettings(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      settings: DEFAULT_THEME_SETTINGS,
      isDark: false,
      toggleMode: () => undefined,
      updateSettings: () => undefined,
      resetSettings: () => undefined,
    };
  }
  return ctx;
}
