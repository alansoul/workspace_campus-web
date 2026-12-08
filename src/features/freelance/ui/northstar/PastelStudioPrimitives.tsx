'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, HelpCircle, Settings } from 'lucide-react';
import type { WorkspaceMode } from '@/features/auth/types/auth.types';
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';

export type PastelKpiTone = 'mint' | 'sky' | 'periwinkle' | 'lavender';

const KPI_TONE_CLASSES: Record<PastelKpiTone, string> = {
  mint: 'bg-gradient-to-br from-[#DCFCEB] to-[#C6F6DD] border-[#B2ECCE] text-slate-900 dark:from-emerald-950/75 dark:to-teal-950/55 dark:border-emerald-500/25 dark:text-white',
  sky: 'bg-gradient-to-br from-[#DCEFFE] to-[#C8E4FD] border-[#B4D8FB] text-slate-900 dark:from-sky-950/75 dark:to-blue-950/55 dark:border-sky-500/25 dark:text-white',
  periwinkle:
    'bg-gradient-to-br from-[#DEE6FF] to-[#CAD8FE] border-[#B8CAFC] text-slate-900 dark:from-indigo-950/75 dark:to-blue-950/55 dark:border-indigo-500/25 dark:text-white',
  lavender:
    'bg-gradient-to-br from-[#EBDDFF] to-[#DDC8FE] border-[#CCB2FC] text-slate-900 dark:from-violet-950/75 dark:to-purple-950/55 dark:border-violet-500/25 dark:text-white',
};

const KPI_LABEL_CLASSES: Record<PastelKpiTone, string> = {
  mint: 'text-emerald-950/75 dark:text-emerald-200/80',
  sky: 'text-sky-950/75 dark:text-sky-200/80',
  periwinkle: 'text-indigo-950/75 dark:text-indigo-200/80',
  lavender: 'text-violet-950/75 dark:text-violet-200/80',
};

const KPI_ICON_CLASSES: Record<PastelKpiTone, string> = {
  mint: 'text-emerald-800/70 dark:text-emerald-300',
  sky: 'text-sky-800/70 dark:text-sky-300',
  periwinkle: 'text-indigo-800/70 dark:text-indigo-300',
  lavender: 'text-violet-800/70 dark:text-violet-300',
};

export interface PastelKpiCardProps {
  label: string;
  value: React.ReactNode;
  sublabel?: React.ReactNode;
  tone: PastelKpiTone;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  href?: string;
}

export function PastelKpiCard({
  label,
  value,
  sublabel,
  tone,
  icon: Icon,
  onClick,
  href,
}: PastelKpiCardProps) {
  const baseClass = `ns-card-interactive block w-full text-left rounded-2xl border p-4 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.18)] ${KPI_TONE_CLASSES[tone]}`;

  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-xs font-medium leading-tight ${KPI_LABEL_CLASSES[tone]}`}>
          {label}
        </p>
        <Icon className={`h-4 w-4 shrink-0 ${KPI_ICON_CLASSES[tone]}`} />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums leading-none">
        {value}
      </p>
      {sublabel ? (
        <p className={`mt-1.5 text-[11px] font-medium leading-tight ${KPI_LABEL_CLASSES[tone]}`}>
          {sublabel}
        </p>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} cursor-pointer`}>
        {inner}
      </button>
    );
  }
  return <div className={baseClass}>{inner}</div>;
}

export interface StudioRailItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
  onClick?: () => void;
  href?: string;
}

export function PastelDesktopIconRail({ items }: { items: StudioRailItem[] }) {
  return (
    <aside
      aria-label="Workspace quick rail"
      className="hidden lg:flex w-14 shrink-0 flex-col items-center justify-between border-r border-slate-200/75 dark:border-white/10 bg-white/75 dark:bg-[#0B1221]/80 backdrop-blur-md py-4 select-none sticky top-14 h-[calc(100vh-56px)] z-20"
    >
      <div className="flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href="/dashboard"
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition mb-1 border border-transparent hover:border-slate-200/80 dark:hover:border-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        {items.map((item) => {
          const Icon = item.icon;
          const cls = `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition cursor-pointer ${
            item.active
              ? 'bg-[#0F9D68]/15 text-[#0F8A5C] dark:bg-emerald-500/20 dark:text-emerald-300 border border-[#0F9D68]/25 shadow-2xs'
              : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
          }`;
          if (item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={cls}
              >
                <Icon className="h-4 w-4" />
              </Link>
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              title={item.label}
              aria-label={item.label}
              className={cls}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-1.5 pt-3 border-t border-slate-200/60 dark:border-white/10">
        <Link
          href="/trust-and-safety"
          title="Help & Escrow Safety"
          aria-label="Help & Escrow Safety"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition"
        >
          <HelpCircle className="h-4 w-4" />
        </Link>
        <Link
          href="/settings"
          title="Workspace Settings"
          aria-label="Workspace Settings"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>
    </aside>
  );
}

export function PastelActiveModeCard({
  activeMode,
  isAdminCapable,
  isAgencyCapable = true,
  isBusy = false,
  onSwitch,
}: {
  activeMode: WorkspaceMode;
  isAdminCapable: boolean;
  isAgencyCapable?: boolean;
  isBusy?: boolean;
  onSwitch: (mode: WorkspaceMode) => void | Promise<void>;
}) {
  return (
    <div className="ns-studio-card rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Workspace role</p>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCEB] dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-semibold text-[#0F6E4A] dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0F9D68]" />
          Live
        </span>
      </div>
      <WorkspaceModeSwitcher
        layout="grid"
        activeMode={activeMode}
        isAdminCapable={isAdminCapable}
        isAgencyCapable={isAgencyCapable}
        isBusy={isBusy}
        onSwitch={onSwitch}
      />
    </div>
  );
}

export function PastelEditorialHero({
  title,
  badge,
  subtitle,
  actions,
}: {
  title: string;
  badge: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-200/70 dark:border-white/10 bg-white/55 dark:bg-[#0B1120]/65 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl sm:text-[31px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-white leading-tight">
              {title}
            </h1>
            <span className="rounded-full bg-[#DFF7EC] dark:bg-emerald-500/15 border border-[#BCECD6] dark:border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B7D54] dark:text-emerald-300">
              {badge}
            </span>
          </div>
          <p className="mt-0.5 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
