'use client';

import React from 'react';
import { Briefcase, Building2, Shield, UserCheck } from 'lucide-react';

export type WorkspaceModeType = 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN';

interface WorkspaceModeSwitcherProps {
  activeMode: WorkspaceModeType;
  isAdminCapable?: boolean;
  isAgencyCapable?: boolean;
  disabled?: boolean;
  onSwitch: (mode: WorkspaceModeType) => void;
  compact?: boolean;
  layout?: 'row' | 'grid';
}

const MODES: Array<{
  mode: WorkspaceModeType;
  label: string;
  shortLabel: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    mode: 'FREELANCER',
    label: 'Freelancer',
    shortLabel: 'Work',
    hint: 'Deliver projects & services',
    icon: UserCheck,
  },
  {
    mode: 'CLIENT',
    label: 'Client',
    shortLabel: 'Hire',
    hint: 'Post briefs & fund escrow',
    icon: Briefcase,
  },
  {
    mode: 'AGENCY',
    label: 'Agency',
    shortLabel: 'Team',
    hint: 'Manage multi-seat studio',
    icon: Building2,
  },
  {
    mode: 'ADMIN',
    label: 'Admin',
    shortLabel: 'Admin',
    hint: 'Governance & escrow audit',
    icon: Shield,
  },
];

export function WorkspaceModeSwitcher({
  activeMode,
  isAdminCapable = false,
  isAgencyCapable = true,
  disabled = false,
  onSwitch,
  compact = false,
  layout = 'row',
}: WorkspaceModeSwitcherProps) {
  const visibleModes = MODES.filter((item) => {
    if (item.mode === 'ADMIN') return isAdminCapable;
    if (item.mode === 'AGENCY') return isAgencyCapable || activeMode === 'AGENCY';
    return true;
  });

  return (
    <div
      role="group"
      aria-label="Active workspace role"
      className={`${
        layout === 'grid'
          ? 'grid grid-cols-2 gap-1.5'
          : 'inline-flex flex-wrap items-center gap-1'
      } rounded-xl border border-[var(--orbit-border,#E5E7EF)] bg-[var(--orbit-surface-2,#EEF0F6)] p-1`}
    >
      {visibleModes.map(({ mode, label, shortLabel, hint, icon: Icon }) => {
        const isActive = activeMode === mode;
        return (
          <button
            key={mode}
            type="button"
            title={hint}
            aria-pressed={isActive}
            disabled={disabled}
            onClick={() => onSwitch(mode)}
            className={`orbit-focus-ring inline-flex items-center gap-1.5 rounded-lg font-medium transition-all cursor-pointer disabled:opacity-50 ${
              compact ? 'px-2.5 py-1.5 text-[12px]' : 'px-3 py-1.5 text-[12px]'
            } ${
              isActive
                ? 'bg-[var(--orbit-primary,#6558F5)] text-white shadow-xs'
                : 'text-[var(--orbit-text-secondary,#74788B)] hover:text-[var(--orbit-text,#14172B)] hover:bg-[var(--orbit-surface,#FFFFFF)]/70'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{compact ? shortLabel : label}</span>
          </button>
        );
      })}
    </div>
  );
}
