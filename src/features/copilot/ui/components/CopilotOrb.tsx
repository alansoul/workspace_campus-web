'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Dice5, SlidersHorizontal, Sparkles } from 'lucide-react';
import { ATLAS_ANIMATIONS, pickRandomAtlasAct } from '../../engine/atlasAnimations';
import { useMochiConfig } from '../../hooks/useMochiConfig';
import { MochiAction, MochiMood } from '../../types/mochi.types';
import type { AtlasActStatus } from './AtlasCanvas';

const MochiCanvas = dynamic(
  () => import('./MochiCanvas').then((m) => m.MochiCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-14 w-14 animate-pulse rounded-full bg-linear-to-tr from-sky-200 to-indigo-200 opacity-75" />
      </div>
    ),
  },
);

const AtlasCanvas = dynamic(
  () => import('./AtlasCanvas').then((m) => m.AtlasCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-16 w-16 animate-pulse rounded-full bg-linear-to-tr from-purple-400 via-fuchsia-400 to-indigo-400 opacity-75" />
      </div>
    ),
  },
);

interface CopilotOrbProps {
  show: boolean;
  mood?: MochiMood;
  audioLevel?: number;
  boopTrigger?: number;
  activeAction?: MochiAction;
  actionTrigger?: number;
  onTriggerAction?: (action: MochiAction) => void;
  compact?: boolean;
  onCustomize?: () => void;
}

const MOOD_LABELS: Record<MochiMood, string> = {
  idle: 'Ready · Click to bounce, drag to pet, dbl-click for trick',
  listening: 'Listening to you...',
  thinking: 'Analyzing campus context...',
  speaking: 'Responding',
  happy: 'Happy to help!',
  confused: 'Inspecting question...',
  alert: 'Heads up!',
};

const QUICK_ACTIONS: Array<{ id: MochiAction; icon: string; label: string }> = [
  { id: 'happy_spin', icon: '💫', label: 'Spin' },
  { id: 'blow_kiss', icon: '😘', label: 'Love' },
  { id: 'victory_backflip', icon: '🤸', label: 'Flip' },
  { id: 'supernova_burst', icon: '🌌', label: 'Supernova' },
  { id: 'sleepy_nap', icon: '💤', label: 'Nap' },
];

export function CopilotOrb({
  show,
  mood = 'idle',
  audioLevel = 0,
  boopTrigger = 0,
  activeAction = 'idle',
  actionTrigger = 0,
  onTriggerAction,
  compact = false,
  onCustomize,
}: CopilotOrbProps) {
  const { config, updateConfig } = useMochiConfig();
  const [recentActs, setRecentActs] = useState<string[]>([]);
  const [actStatus, setActStatus] = useState<AtlasActStatus>({
    actId: null,
    actName: 'Idle: Gentle Float',
    icon: '✨',
    index: 0,
    total: ATLAS_ANIMATIONS.length,
  });

  if (!config.enabled) {
    return (
      <div
        className={`flex flex-col items-center mb-4 transition-all duration-700 ${
          show ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-50 translate-y-6'
        }`}
      >
        <div className="animate-orb-float relative cursor-pointer group">
          <div
            className="w-16 h-16 rounded-full shadow-[0_16px_50px_rgba(168,85,247,0.45)] group-hover:scale-105 transition-transform duration-300"
            style={{
              background:
                'radial-gradient(circle at 32% 28%, #FFFFFF 0%, #E9D5FF 20%, #C084FC 45%, #9333EA 75%, #581C87 100%)',
            }}
          />
        </div>
      </div>
    );
  }

  const isAtlas = config.persona !== 'mochi';
  const isWorkspaceTransparent =
    (isAtlas && config.atlasBgTheme === 'workspace') ||
    (!isAtlas && config.environment === 'transparent');

  const triggerSurprise = () => {
    const chosen = pickRandomAtlasAct(ATLAS_ANIMATIONS, recentActs);
    setRecentActs((prev) => [...prev.slice(-4), chosen.id]);
    onTriggerAction?.(chosen.id);
  };

  return (
    <div
      className={`flex w-full flex-col items-center transition-all duration-700 ${
        compact ? 'mb-0' : 'mb-3'
      } ${show ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-4'}`}
    >
      <div
        className={`relative transition-all ${
          isWorkspaceTransparent
            ? 'bg-transparent overflow-visible'
            : 'overflow-hidden rounded-3xl border border-purple-200/40 dark:border-purple-400/20 shadow-[0_18px_45px_rgba(109,40,217,0.16)] bg-slate-950/90'
        } ${
          compact
            ? 'h-24 w-32'
            : 'h-60 w-full max-w-2xl sm:h-72 md:h-80'
        }`}
      >
        {isAtlas ? (
          <AtlasCanvas
            config={config}
            mood={mood}
            audioLevel={audioLevel}
            boopTrigger={boopTrigger}
            activeAction={activeAction}
            actionTrigger={actionTrigger}
            onActStatusChange={setActStatus}
            className="h-full w-full"
            showActPill={!compact}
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
            showHint={false}
          />
        )}

        {onCustomize && !compact && (
          <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateConfig({ persona: isAtlas ? 'mochi' : 'atlas' })
              }
              title="Switch 3D Companion (Atlas / Mochi)"
              className="inline-flex items-center gap-1 rounded-full border border-purple-200/70 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[10px] font-semibold text-purple-700 dark:text-purple-200 shadow-xs backdrop-blur-md transition hover:scale-105 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              <span>{isAtlas ? 'Atlas Bot' : 'Mochi Fur'}</span>
            </button>
            <button
              type="button"
              onClick={onCustomize}
              title="Customize Atlas AI & Colors"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 shadow-xs backdrop-blur-md transition hover:bg-white cursor-pointer"
            >
              <SlidersHorizontal className="h-3 w-3 text-purple-600" />
              <span>{isAtlas ? config.atlasPresetName : config.presetName}</span>
            </button>
          </div>
        )}
      </div>

      {!compact && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 dark:border-purple-400/25 bg-white/90 dark:bg-slate-900/90 px-3 py-1 text-[11px] font-semibold text-purple-700 dark:text-purple-200 shadow-2xs backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              mood === 'thinking'
                ? 'animate-ping bg-amber-500'
                : mood === 'speaking' || mood === 'listening'
                  ? 'animate-pulse bg-emerald-500'
                  : mood === 'alert'
                    ? 'bg-rose-500'
                    : 'bg-purple-500'
            }`}
          />
          <span>
            {isAtlas && actStatus.actId
              ? `${actStatus.icon} ${actStatus.actName}`
              : MOOD_LABELS[mood]}
          </span>
        </div>
      )}

      {!compact && onTriggerAction && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 px-2">
          <button
            type="button"
            onClick={triggerSurprise}
            className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-600 px-3 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Dice5 className="h-3.5 w-3.5" />
            <span>Surprise Me</span>
          </button>
          {QUICK_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onTriggerAction(act.id)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition hover:border-purple-300 hover:text-purple-700 active:scale-95 cursor-pointer"
            >
              <span>{act.icon}</span>
              <span>{act.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
