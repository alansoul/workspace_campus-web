'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Dice5, Sparkles } from 'lucide-react';
import { MochiAction, MochiMood } from '../../types/mochi.types';
import { useMochiConfig } from '../../hooks/useMochiConfig';
import {
  ATLAS_ANIMATIONS,
  AtlasAnimationDef,
  pickRandomAtlasAct,
} from '../../engine/atlasAnimations';
import type { AtlasActStatus } from './AtlasCanvas';

const MochiCanvas = dynamic(
  () => import('./MochiCanvas').then((m) => m.MochiCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-purple-100/70 dark:bg-purple-900/30 animate-pulse flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-purple-500 animate-spin" />
        </div>
      </div>
    ),
  },
);

const AtlasCanvas = dynamic(
  () => import('./AtlasCanvas').then((m) => m.AtlasCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-linear-to-br from-purple-400/30 via-fuchsia-400/20 to-sky-400/30 animate-pulse flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-purple-500 animate-spin" />
        </div>
      </div>
    ),
  },
);

interface CopilotOrbProps {
  mood: MochiMood;
  activeAction: MochiAction;
  actionTrigger: number;
  audioLevel?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  compact?: boolean;
  showActPill?: boolean;
  showStatusPill?: boolean;
  showPresetBadge?: boolean;
  showQuickActions?: boolean;
  onTriggerAction?: (actId: MochiAction) => void;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-12 h-12',
  sm: 'w-20 h-20',
  md: 'w-36 h-36 sm:w-44 sm:h-44',
  lg: 'w-44 h-44 sm:w-52 sm:h-52',
};

const QUICK_ACTIONS: Array<{ id: MochiAction; label: string; icon: string }> = [
  { id: 'happy_spin', label: 'Spin', icon: '💫' },
  { id: 'love_struck_float', label: 'Love', icon: '😍' },
  { id: 'victory_backflip', label: 'Flip', icon: '🤸' },
  { id: 'supernova_burst', label: 'Supernova', icon: '🌌' },
  { id: 'sleepy_nap', label: 'Nap', icon: '💤' },
];

export function CopilotOrb({
  mood,
  activeAction,
  actionTrigger,
  audioLevel = 0,
  size = 'lg',
  compact = false,
  showActPill = false,
  showStatusPill = false,
  showPresetBadge = false,
  showQuickActions = false,
  onTriggerAction,
  className = '',
}: CopilotOrbProps) {
  const { config } = useMochiConfig();
  const [boopTrigger, setBoopTrigger] = useState(0);
  const [actStatus, setActStatus] = useState<AtlasActStatus>({
    actId: null,
    actName: 'Idle: Gentle Float',
    icon: '✨',
    index: 0,
    total: ATLAS_ANIMATIONS.length,
  });
  const [recentSurpriseIds, setRecentSurpriseIds] = useState<string[]>([]);

  const isAtlas = config.persona !== 'mochi';

  const triggerSurprise = () => {
    const picked: AtlasAnimationDef = pickRandomAtlasAct(ATLAS_ANIMATIONS, recentSurpriseIds);
    setRecentSurpriseIds((prev) => [...prev.slice(-4), picked.id]);
    if (onTriggerAction) {
      onTriggerAction(picked.id);
    } else {
      setBoopTrigger((n) => n + 1);
    }
  };

  if (size === 'xs') {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 ${SIZE_CLASSES.xs} ${className}`}
        onClick={() => setBoopTrigger((n) => n + 1)}
        title={isAtlas ? 'Atlas 3D Companion' : 'Mochi Companion'}
      >
        <div
          className="pointer-events-none absolute -inset-2 rounded-full blur-md opacity-45"
          style={{
            background: `radial-gradient(circle, ${config.atlasGlowColor}88, transparent 70%)`,
          }}
        />
        {isAtlas ? (
          <AtlasCanvas
            config={config}
            mood={mood}
            audioLevel={audioLevel}
            boopTrigger={boopTrigger}
            activeAction={activeAction}
            actionTrigger={actionTrigger}
            showActPill={false}
            className="w-full h-full relative z-10"
          />
        ) : (
          <MochiCanvas
            config={config}
            mood={mood}
            audioLevel={audioLevel}
            boopTrigger={boopTrigger}
            activeAction={activeAction}
            actionTrigger={actionTrigger}
            className="w-full h-full relative z-10"
          />
        )}
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <div
        className={`relative flex items-center justify-center ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
      >
        {/* Multi-layered AI Aura radiating cleanly without heavy CSS filter blurs */}
        {!compact && (
          <div className="pointer-events-none absolute -inset-12 sm:-inset-16">
            <div
              className="absolute inset-0 rounded-full opacity-45 dark:opacity-35 transition-opacity duration-500"
              style={{
                background: `radial-gradient(closest-side at 42% 38%, ${config.atlasGlowColor || '#a855f7'}66, #818cf833 48%, transparent 100%)`,
              }}
            />
            <div
              className="absolute -inset-6 rounded-full opacity-35 dark:opacity-25"
              style={{
                background:
                  'radial-gradient(closest-side at 65% 58%, rgba(56, 189, 248, 0.35), rgba(244, 114, 182, 0.22) 52%, transparent 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-10 w-full h-full flex items-center justify-center">
          {isAtlas ? (
            <AtlasCanvas
              config={config}
              mood={mood}
              audioLevel={audioLevel}
              boopTrigger={boopTrigger}
              activeAction={activeAction}
              actionTrigger={actionTrigger}
              showActPill={showActPill}
              onActStatusChange={setActStatus}
              className="w-full h-full"
            />
          ) : (
            <MochiCanvas
              config={config}
              mood={mood}
              audioLevel={audioLevel}
              boopTrigger={boopTrigger}
              activeAction={activeAction}
              actionTrigger={actionTrigger}
              showHint={false}
              className="w-full h-full"
            />
          )}
        </div>

        {showPresetBadge && !compact && (
          <div className="pointer-events-none absolute top-1 right-1 z-20 flex items-center gap-1 rounded-full bg-slate-900/75 dark:bg-slate-800/80 text-white px-2.5 py-0.5 text-[10px] font-semibold border border-white/10 backdrop-blur-md">
            <span>{isAtlas ? '🤖 Atlas Bot' : '✨ Mochi Fur'}</span>
          </div>
        )}
      </div>

      {showStatusPill && !compact && (
        <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-slate-900/75 border border-purple-200/70 dark:border-purple-500/30 shadow-2xs text-[11px] font-semibold text-purple-900 dark:text-purple-200 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
          <span>{actStatus.actId ? `${actStatus.icon} ${actStatus.actName}` : 'Ready'}</span>
        </div>
      )}

      {showQuickActions && !compact && onTriggerAction && (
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
