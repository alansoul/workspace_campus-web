'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_THEME_SETTINGS,
  THEME_SETTINGS_EVENT,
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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<ThemeSettings>(() => loadThemeSettings());

  useEffect(() => {
    applyDomTheme(settings.mode);
  }, [settings.mode]);

  useEffect(() => {
    const onThemeEvent = (ev: Event) => {
      const custom = ev as CustomEvent<ThemeSettings>;
      if (custom.detail) {
        setSettings(custom.detail);
      } else {
        setSettings(loadThemeSettings());
      }
    };
    const onStorage = () => {
      setSettings(loadThemeSettings());
    };
    window.addEventListener(THEME_SETTINGS_EVENT, onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(THEME_SETTINGS_EVENT, onThemeEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<ThemeSettings>) => {
    setSettings((prev) => {
      const next: ThemeSettings = { ...prev, ...patch };
      saveThemeSettings(next);
      return next;
    });
  }, []);

  const toggleMode = useCallback(() => {
    setSettings((prev) => {
      const next: ThemeSettings = {
        ...prev,
        mode: prev.mode === 'dark' ? 'light' : 'dark',
      };
      saveThemeSettings(next);
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    saveThemeSettings(DEFAULT_THEME_SETTINGS);
    setSettings(DEFAULT_THEME_SETTINGS);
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
