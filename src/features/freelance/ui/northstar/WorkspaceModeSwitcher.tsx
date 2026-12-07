'use client';

import React from 'react';
import { Briefcase, Building2, ShieldCheck, UserCheck } from 'lucide-react';
import type { WorkspaceMode } from '@/features/auth/types/auth.types';

interface WorkspaceModeSwitcherProps {
  activeMode?: WorkspaceMode;
  isAdminCapable?: boolean;
  isAgencyCapable?: boolean;
  isBusy?: boolean;
  layout?: 'pill' | 'grid';
  onSwitch: (mode: WorkspaceMode) => void | Promise<void>;
}

const MODES: Array<{
  mode: WorkspaceMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { mode: 'FREELANCER', label: 'Freelancer', icon: UserCheck },
  { mode: 'CLIENT', label: 'Client', icon: Briefcase },
  { mode: 'AGENCY', label: 'Agency', icon: Building2 },
  { mode: 'ADMIN', label: 'Admin', icon: ShieldCheck },
];

export function WorkspaceModeSwitcher({
  activeMode = 'FREELANCER',
  isAdminCapable = false,
  isAgencyCapable = true,
  isBusy = false,
  layout = 'pill',
  onSwitch,
}: WorkspaceModeSwitcherProps) {
  const visibleModes = MODES.filter((item) => {
    if (item.mode === 'ADMIN') return isAdminCapable;
    if (item.mode === 'AGENCY') return isAgencyCapable;
    return true;
  });

  const isGrid = layout === 'grid';

  return (
    <div
      role="group"
      aria-label="Workspace Role Switcher"
      className={
        isGrid
          ? 'grid grid-cols-2 gap-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 p-1'
          : 'inline-flex flex-wrap items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 p-0.5 gap-0.5 max-w-full'
      }
    >
      {visibleModes.map((item) => {
        const Icon = item.icon;
        const active = activeMode === item.mode;
        return (
          <button
            key={item.mode}
            type="button"
            disabled={isBusy}
            aria-pressed={active}
            onClick={() => onSwitch(item.mode)}
            className={`inline-flex items-center ${isGrid ? 'justify-center w-full' : ''} gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14A800] ${
              active
                ? 'bg-[#14A800] text-white shadow-xs border border-[#14A800]'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-white'
            } ${isBusy ? 'opacity-60 cursor-wait' : ''}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
