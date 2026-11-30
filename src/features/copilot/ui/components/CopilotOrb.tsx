'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { SlidersHorizontal } from 'lucide-react';
import { useMochiConfig } from '../../hooks/useMochiConfig';
import { MochiAction, MochiMood } from '../../types/mochi.types';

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
  idle: 'Ready · Pet or boop Mochi',
  listening: 'Listening to you...',
  thinking: 'Thinking...',
  speaking: 'Speaking',
  happy: 'Happy to help!',
  confused: 'Analyzing question...',
  alert: 'Heads up!',
};

const QUICK_ACTIONS: Array<{ id: MochiAction; label: string }> = [
  { id: 'wave_tentacles', label: 'Wave' },
  { id: 'swim_pulse', label: 'Swim' },
  { id: 'celebrate_twirl', label: 'Twirl' },
  { id: 'excited_hop', label: 'Hop' },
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
  const { config } = useMochiConfig();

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

  const isTransparent = config.environment === 'transparent';

  return (
    <div
      className={`flex flex-col items-center transition-all duration-700 ${
        compact ? 'mb-0' : 'mb-3'
      } ${show ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-4'}`}
    >
      <div
        className={`relative overflow-visible ${
          isTransparent
            ? 'bg-transparent'
            : 'overflow-hidden rounded-3xl border border-white/80 shadow-[0_18px_45px_rgba(109,40,217,0.14)] bg-slate-950/90'
        } ${
          compact
            ? 'h-28 w-36'
            : 'h-64 w-full max-w-2xl sm:h-72 md:h-80'
        }`}
      >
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

        {onCustomize && !compact && (
          <button
            type="button"
            onClick={onCustomize}
            title="Customize Mochi AI & Colors"
            className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/60 bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-xs backdrop-blur-md transition hover:bg-white cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3 text-purple-600" />
            <span>{config.presetName}</span>
          </button>
        )}
      </div>

      {!compact && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-purple-100 bg-white/90 px-3 py-0.5 text-[11px] font-semibold text-purple-700 shadow-2xs">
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
          <span>{MOOD_LABELS[mood]}</span>
        </div>
      )}
      {!compact && onTriggerAction && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          {QUICK_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onTriggerAction(act.id)}
              className="rounded-full border border-sky-200/80 bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 shadow-2xs transition hover:border-sky-300 hover:bg-sky-50 cursor-pointer"
            >
              {act.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
