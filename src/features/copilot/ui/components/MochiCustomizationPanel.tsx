'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Mic,
  Orbit,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  AtlasColorPreset,
  MochiCustomizationConfig,
  MochiFurPreset,
} from '../../types/mochi.types';
import {
  ATLAS_ACCESSORIES,
  ATLAS_BG_THEMES,
  ATLAS_COLOR_PRESETS,
  ATLAS_EAR_STYLES,
  ATLAS_PARTICLE_STYLES,
  ATLAS_PERSONALITIES,
  MOCHI_ENVIRONMENTS,
  MOCHI_PRESETS,
} from '../../utils/mochi-settings';

interface MochiCustomizationPanelProps {
  config: MochiCustomizationConfig;
  onUpdate: (patch: Partial<MochiCustomizationConfig>) => void;
  onApplyPreset: (preset: MochiFurPreset) => void;
  onApplyAtlasPreset?: (preset: AtlasColorPreset) => void;
  onReset: () => void;
  compact?: boolean;
}

function SliderRow({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-300">
          {valueLabel}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-purple-600 dark:accent-purple-400"
      />
    </label>
  );
}

export function MochiCustomizationPanel({
  config,
  onUpdate,
  onApplyPreset,
  onApplyAtlasPreset,
  onReset,
  compact = false,
}: MochiCustomizationPanelProps) {
  const [copied, setCopied] = useState(false);
  const isAtlas = config.persona !== 'mochi';

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(config, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure in constrained contexts
    }
  };

  return (
    <div className={`space-y-5 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* Companion Persona Selector */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-100/80 dark:bg-slate-900/90 p-1.5">
        <button
          type="button"
          onClick={() => onUpdate({ persona: 'atlas' })}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${
            isAtlas
              ? 'bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
          }`}
        >
          <span>✨</span>
          <span>Atlas Realistic 3D</span>
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ persona: 'mochi' })}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${
            !isAtlas
              ? 'bg-linear-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
          }`}
        >
          <span>🫧</span>
          <span>Mochi-Puff Fur</span>
        </button>
      </div>

      {isAtlas ? (
        <>
          {/* Color & Material Presets */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                Atlas Finish &amp; Color Presets
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyConfig}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'JSON'}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ATLAS_COLOR_PRESETS.map((preset) => {
                const active = config.atlasPresetName === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onApplyAtlasPreset
                        ? onApplyAtlasPreset(preset)
                        : onUpdate({
                            atlasPresetName: preset.name,
                            atlasBodyColor: preset.body,
                            atlasGlowColor: preset.glow,
                            atlasRingColor: preset.ring,
                            atlasStarColor: preset.star,
                          })
                    }
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-500/20 text-purple-900 dark:text-purple-100 ring-1 ring-purple-500'
                        : 'border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/60 shadow-xs"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${preset.body}, ${preset.glow})`,
                      }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Pickers */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Body Ceramic', key: 'atlasBodyColor' as const, value: config.atlasBodyColor },
              { label: 'Core Glow', key: 'atlasGlowColor' as const, value: config.atlasGlowColor },
              { label: 'Orbital Ring', key: 'atlasRingColor' as const, value: config.atlasRingColor },
              { label: 'Northstar', key: 'atlasStarColor' as const, value: config.atlasStarColor },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/80 dark:bg-slate-900/80 px-3 py-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {item.label}
                  </div>
                  <div className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                    {item.value}
                  </div>
                </div>
                <input
                  type="color"
                  value={item.value}
                  onChange={(e) =>
                    onUpdate({ [item.key]: e.target.value, atlasPresetName: 'Custom' })
                  }
                  className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0 shrink-0"
                />
              </label>
            ))}
          </div>

          {/* Ears & 3D Accessories */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/80 dark:bg-slate-900/80 p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                🐾 Ears &amp; Head Style
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {ATLAS_EAR_STYLES.map((ear) => {
                  const active = config.atlasEarStyle === ear.id;
                  return (
                    <button
                      key={ear.id}
                      type="button"
                      onClick={() => onUpdate({ atlasEarStyle: ear.id })}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'border-purple-500 bg-purple-100 dark:bg-purple-500/30 text-purple-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-purple-300'
                      }`}
                    >
                      <span>{ear.icon}</span>
                      <span>{ear.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                👑 3D Accessories
              </span>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-3">
                {ATLAS_ACCESSORIES.map((acc) => {
                  const active = config.atlasAccessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => onUpdate({ atlasAccessory: acc.id })}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'border-purple-500 bg-purple-100 dark:bg-purple-500/30 text-purple-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-purple-300'
                      }`}
                    >
                      <span>{acc.icon}</span>
                      <span className="truncate">{acc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Physical Shading & Orbital Ring Studio */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/80 dark:bg-slate-900/80 p-4 sm:grid-cols-2">
            <div className="space-y-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                Material &amp; Elasticity
              </span>
              <SliderRow
                label="Glossiness / Clearcoat"
                valueLabel={config.atlasGloss.toFixed(2)}
                value={config.atlasGloss}
                min={0}
                max={1}
                step={0.05}
                onChange={(atlasGloss) => onUpdate({ atlasGloss })}
              />
              <SliderRow
                label="Squish Elasticity"
                valueLabel={`${config.atlasSquish.toFixed(1)}x`}
                value={config.atlasSquish}
                min={0.4}
                max={1.8}
                step={0.1}
                onChange={(atlasSquish) => onUpdate({ atlasSquish })}
              />
              <SliderRow
                label="Atlas Scale"
                valueLabel={`${config.atlasScale.toFixed(2)}x`}
                value={config.atlasScale}
                min={0.7}
                max={1.35}
                step={0.05}
                onChange={(atlasScale) => onUpdate({ atlasScale })}
              />
              <SliderRow
                label="Animation Speed"
                valueLabel={`${config.atlasAnimSpeed.toFixed(1)}x`}
                value={config.atlasAnimSpeed}
                min={0.5}
                max={2.0}
                step={0.1}
                onChange={(atlasAnimSpeed) => onUpdate({ atlasAnimSpeed })}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Orbit className="h-3.5 w-3.5 text-sky-500" />
                  Orbital Ring Studio
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.atlasRingEnabled}
                      onChange={(e) => onUpdate({ atlasRingEnabled: e.target.checked })}
                      className="accent-purple-600"
                    />
                    Ring
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.atlasRingDouble}
                      onChange={(e) => onUpdate({ atlasRingDouble: e.target.checked })}
                      className="accent-purple-600"
                    />
                    Double
                  </label>
                </div>
              </div>
              <SliderRow
                label="Ring Tilt"
                valueLabel={`${Math.round(config.atlasRingTilt)}°`}
                value={config.atlasRingTilt}
                min={-60}
                max={60}
                step={1}
                onChange={(atlasRingTilt) => onUpdate({ atlasRingTilt })}
              />
              <SliderRow
                label="Orbit Speed"
                valueLabel={`${config.atlasRingSpeed.toFixed(1)}x`}
                value={config.atlasRingSpeed}
                min={0}
                max={3.0}
                step={0.1}
                onChange={(atlasRingSpeed) => onUpdate({ atlasRingSpeed })}
              />
              <SliderRow
                label="Ring Thickness"
                valueLabel={`${config.atlasRingThick.toFixed(1)}x`}
                value={config.atlasRingThick}
                min={0.4}
                max={2.2}
                step={0.1}
                onChange={(atlasRingThick) => onUpdate({ atlasRingThick })}
              />
              <SliderRow
                label="Aura Particle Density"
                valueLabel={`${Math.round(config.atlasParticleDensity)}`}
                value={config.atlasParticleDensity}
                min={10}
                max={120}
                step={5}
                onChange={(atlasParticleDensity) => onUpdate({ atlasParticleDensity })}
              />
            </div>
          </div>

          {/* Aura Style, Stage Backdrop & Personality */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Aura Particles
              </span>
              <select
                value={config.atlasParticleStyle}
                onChange={(e) =>
                  onUpdate({
                    atlasParticleStyle: e.target.value as MochiCustomizationConfig['atlasParticleStyle'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none"
              >
                {ATLAS_PARTICLE_STYLES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Stage Backdrop
              </span>
              <select
                value={config.atlasBgTheme}
                onChange={(e) =>
                  onUpdate({
                    atlasBgTheme: e.target.value as MochiCustomizationConfig['atlasBgTheme'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none"
              >
                {ATLAS_BG_THEMES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Copilot Personality
              </span>
              <select
                value={config.atlasPersonality}
                onChange={(e) =>
                  onUpdate({
                    atlasPersonality: e.target.value as MochiCustomizationConfig['atlasPersonality'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none"
              >
                {ATLAS_PERSONALITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Living Mode & Audio Switches */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onUpdate({ atlasAutoAct: !config.atlasAutoAct })}
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-500" />
                <span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    Living Mode (Auto-Acts)
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Spontaneously cycles 56+ cosmic acts while idle
                  </span>
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  config.atlasAutoAct
                    ? 'bg-emerald-100 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {config.atlasAutoAct ? 'LIVE' : 'PAUSED'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdate({ atlasSoundEnabled: !config.atlasSoundEnabled })}
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-sky-500" />
                <span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    Companion SFX &amp; Chimes
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Boops, purrs, and synthesized chimes on interactions
                  </span>
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  config.atlasSoundEnabled
                    ? 'bg-sky-100 dark:bg-sky-500/25 text-sky-700 dark:text-sky-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {config.atlasSoundEnabled ? 'ON' : 'MUTE'}
              </span>
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Quick Presets (Mochi-Puff Fur) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                Quick Coat Presets
              </span>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MOCHI_PRESETS.map((preset) => {
                const active = config.presetName === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-500/25 text-purple-900 dark:text-purple-100 ring-1 ring-purple-500'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/70 shadow-xs"
                      style={{
                        background: `linear-gradient(135deg, ${preset.baseColor}, ${preset.tipColor})`,
                      }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scene & Backdrop */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              AI Environment Scene
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MOCHI_ENVIRONMENTS.map((env) => {
                const active = config.environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onUpdate({ environment: env.id })}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-slate-900 dark:border-purple-400 bg-slate-900 dark:bg-purple-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {env.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Customization */}
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Palette className="h-3.5 w-3.5 text-pink-500" />
              Hair &amp; Light Colors
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                { label: 'Root Color', key: 'baseColor' as const, value: config.baseColor },
                { label: 'Tip Color', key: 'tipColor' as const, value: config.tipColor },
                { label: 'Key Light', key: 'keyColor' as const, value: config.keyColor },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-900/80 px-3 py-2 cursor-pointer"
                >
                  <div>
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {item.label}
                    </div>
                    <div className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                      {item.value}
                    </div>
                  </div>
                  <input
                    type="color"
                    value={item.value}
                    onChange={(e) => onUpdate({ [item.key]: e.target.value, presetName: 'Custom' })}
                    className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Physical Grooming & Hair Shading Sliders — Fixed Dark Contrast */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/80 dark:bg-slate-900/85 p-4 sm:grid-cols-2">
            <div className="space-y-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Wind className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                Fur &amp; Motion
              </span>
              <SliderRow
                label="Fur Length"
                valueLabel={`${Math.round(config.furLength * 100)}%`}
                value={config.furLength}
                min={0.14}
                max={0.55}
                step={0.01}
                onChange={(furLength) => onUpdate({ furLength })}
              />
              <SliderRow
                label="Fur Density"
                valueLabel={`${Math.round(config.furDensity * 100)}%`}
                value={config.furDensity}
                min={0.15}
                max={1.0}
                step={0.05}
                onChange={(furDensity) => onUpdate({ furDensity })}
              />
              <SliderRow
                label="Curl / Waviness"
                valueLabel={`${Math.round(config.curliness * 100)}%`}
                value={config.curliness}
                min={0}
                max={1.0}
                step={0.01}
                onChange={(curliness) => onUpdate({ curliness })}
              />
              <SliderRow
                label="Tuft Clumping"
                valueLabel={`${Math.round(config.clumping * 100)}%`}
                value={config.clumping}
                min={0}
                max={1.0}
                step={0.01}
                onChange={(clumping) => onUpdate({ clumping })}
              />
              <SliderRow
                label="Wind Breeze"
                valueLabel={config.windStrength.toFixed(2)}
                value={config.windStrength}
                min={0}
                max={2.5}
                step={0.05}
                onChange={(windStrength) => onUpdate({ windStrength })}
              />
            </div>

            <div className="space-y-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                Hair Shading &amp; Lighting
              </span>
              <SliderRow
                label="Roughness"
                valueLabel={config.roughness.toFixed(2)}
                value={config.roughness}
                min={0.1}
                max={0.98}
                step={0.01}
                onChange={(roughness) => onUpdate({ roughness })}
              />
              <SliderRow
                label="Specular Sheen"
                valueLabel={config.specular.toFixed(2)}
                value={config.specular}
                min={0}
                max={0.8}
                step={0.01}
                onChange={(specular) => onUpdate({ specular })}
              />
              <SliderRow
                label="Light Angle"
                valueLabel={`${Math.round(config.lightAngle)}°`}
                value={config.lightAngle}
                min={-180}
                max={180}
                step={1}
                onChange={(lightAngle) => onUpdate({ lightAngle })}
              />
              <SliderRow
                label="Key Intensity"
                valueLabel={config.lightIntensity.toFixed(2)}
                value={config.lightIntensity}
                min={0.3}
                max={2.5}
                step={0.05}
                onChange={(lightIntensity) => onUpdate({ lightIntensity })}
              />
              <SliderRow
                label="Rim Glow"
                valueLabel={config.rimIntensity.toFixed(2)}
                value={config.rimIntensity}
                min={0}
                max={2.5}
                step={0.05}
                onChange={(rimIntensity) => onUpdate({ rimIntensity })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onUpdate({ gpuFurEnabled: !config.gpuFurEnabled })}
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    {config.gpuFurEnabled ? 'GPU Fur Simulation ON' : 'Lightweight WebGL Mode'}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    60k strands + GPGPU physics vs fast battery mode
                  </span>
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  config.gpuFurEnabled
                    ? 'bg-purple-100 dark:bg-purple-500/30 text-purple-700 dark:text-purple-200'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {config.gpuFurEnabled ? 'ON' : 'ECO'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdate({ voiceReactivity: !config.voiceReactivity })}
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                <span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    Voice &amp; Prompt Reaction
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Reacts live to speech level, prompts &amp; AI mood
                  </span>
                </span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  config.voiceReactivity
                    ? 'bg-blue-100 dark:bg-sky-500/25 text-blue-700 dark:text-sky-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {config.voiceReactivity ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </>
      )}

      <SliderRow
        label="Prompt & Emotion Reaction Sensitivity"
        valueLabel={`${config.reactionSensitivity.toFixed(1)}x`}
        value={config.reactionSensitivity}
        min={0.4}
        max={2.0}
        step={0.1}
        onChange={(reactionSensitivity) => onUpdate({ reactionSensitivity })}
      />
    </div>
  );
}
