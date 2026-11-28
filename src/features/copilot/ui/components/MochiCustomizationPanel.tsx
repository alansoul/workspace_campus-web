'use client';

import React from 'react';
import {
  Palette,
  Sparkles,
  Sun,
  Wind,
  RotateCcw,
  Cpu,
  Mic,
} from 'lucide-react';
import {
  MochiCustomizationConfig,
  MochiFurPreset,
} from '../../types/mochi.types';
import {
  MOCHI_ENVIRONMENTS,
  MOCHI_PRESETS,
} from '../../utils/mochi-settings';

interface MochiCustomizationPanelProps {
  config: MochiCustomizationConfig;
  onUpdate: (patch: Partial<MochiCustomizationConfig>) => void;
  onApplyPreset: (preset: MochiFurPreset) => void;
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
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono text-[11px] text-slate-500">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-purple-600"
      />
    </label>
  );
}

export function MochiCustomizationPanel({
  config,
  onUpdate,
  onApplyPreset,
  onReset,
  compact = false,
}: MochiCustomizationPanelProps) {
  return (
    <div className={`space-y-5 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* Quick Presets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-purple-600" />
            Quick Coat Presets
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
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
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? 'border-purple-600 bg-purple-50/70 text-purple-900 ring-1 ring-purple-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-white shadow-xs"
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
        <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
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
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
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
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Palette className="h-3.5 w-3.5 text-pink-500" />
          Hair & Light Colors
        </span>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            { label: 'Root Color', key: 'baseColor' as const, value: config.baseColor },
            { label: 'Tip Color', key: 'tipColor' as const, value: config.tipColor },
            { label: 'Key Light', key: 'keyColor' as const, value: config.keyColor },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2 cursor-pointer"
            >
              <div>
                <div className="text-[11px] font-semibold text-slate-700">{item.label}</div>
                <div className="font-mono text-[10px] uppercase text-slate-500">{item.value}</div>
              </div>
              <input
                type="color"
                value={item.value}
                onChange={(e) => onUpdate({ [item.key]: e.target.value })}
                className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Physical Grooming & Hair Shading Sliders */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:grid-cols-2">
        <div className="space-y-3">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Wind className="h-3.5 w-3.5 text-blue-600" />
            Fur & Motion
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
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            Hair Shading & Lighting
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

      {/* Engine & Prompt Reactivity */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onUpdate({ gpuFurEnabled: !config.gpuFurEnabled })}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left"
        >
          <span className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-purple-600" />
            <span>
              <span className="block text-xs font-bold text-slate-800">
                {config.gpuFurEnabled ? 'GPU Fur Simulation ON' : 'Lightweight WebGL Mode'}
              </span>
              <span className="block text-[10px] text-slate-500">
                60k strands + GPGPU physics vs fast battery mode
              </span>
            </span>
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              config.gpuFurEnabled
                ? 'bg-purple-100 text-purple-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {config.gpuFurEnabled ? 'ON' : 'ECO'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ voiceReactivity: !config.voiceReactivity })}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left"
        >
          <span className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-blue-600" />
            <span>
              <span className="block text-xs font-bold text-slate-800">
                Voice & Prompt Reaction
              </span>
              <span className="block text-[10px] text-slate-500">
                Reacts live to speech level, prompts & AI mood
              </span>
            </span>
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              config.voiceReactivity
                ? 'bg-blue-100 text-blue-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {config.voiceReactivity ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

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
