// campus-web/src/features/academics/ui/AcademicsHeader.tsx
'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import { Icons } from './AcademicsIcons';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import type { StudentProfile } from '../types/academics.types';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  profile: StudentProfile;
  todayFormatted: string;
  greeting: string;
  selectedBranch: string;
  onBranchChange: (b: string) => void;
  selectedSemester: number;
  onSemesterChange: (s: number) => void;
  onOpenMobileSidebar?: () => void;
}

export function AcademicsHeader({
  searchQuery,
  onSearchChange,
  profile,
  todayFormatted,
  greeting,
  selectedBranch,
  onBranchChange,
  selectedSemester,
  onSemesterChange,
  onOpenMobileSidebar,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/75 dark:border-slate-800/80 bg-white/85 dark:bg-[#0D1322]/90 px-4 backdrop-blur-md sm:h-18 sm:px-8">
      {/* 1. Mobile Drawer Toggle + Live Greeting & Date */}
      <div className="flex min-w-0 items-center gap-3">
        {onOpenMobileSidebar && (
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open academic navigation"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-2xs transition hover:bg-slate-50 dark:hover:bg-slate-700 md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase sm:text-[11px]">
            {greeting}
          </p>
          <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {todayFormatted}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* 2. Branch & Semester Matrix Selectors (Desktop inline + compact mobile pill) */}
        <div className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-100/85 dark:bg-slate-800/85 p-1 text-[11px] sm:text-xs">
          <select
            value={selectedBranch}
            onChange={(e) => onBranchChange(e.target.value)}
            aria-label="Select branch"
            className="cursor-pointer bg-transparent px-1.5 sm:px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200 outline-hidden"
          >
            <option value="CSE" className="dark:bg-slate-900">CSE</option>
            <option value="ECE" className="dark:bg-slate-900">ECE</option>
            <option value="AIML" className="dark:bg-slate-900">AIML</option>
            <option value="DSAI" className="dark:bg-slate-900">DSAI</option>
            <option value="MECH" className="dark:bg-slate-900">MECH</option>
          </select>
          <span className="text-slate-300 dark:text-slate-600">|</span>
          <select
            value={selectedSemester}
            onChange={(e) => onSemesterChange(Number(e.target.value))}
            aria-label="Select semester"
            className="cursor-pointer bg-transparent px-1 sm:px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200 outline-hidden"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={sem} className="dark:bg-slate-900">
                Sem {sem}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Global Search Input */}
        <div className="relative">
          <Icons.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search courses, notes..."
            className="w-28 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100/75 dark:bg-slate-800/80 py-2 pl-9 pr-2.5 text-xs text-slate-800 dark:text-slate-100 shadow-2xs outline-hidden transition placeholder:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus:w-40 focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-900 sm:w-56 sm:pr-11 sm:focus:w-64"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block">
            ⌘K
          </kbd>
        </div>

        {/* 4. Profile Avatar Pill (Synced across Profile, Sidebar, Header & Circle) */}
        <CircleAvatar
          src={profile.avatarUrl}
          name={profile.name}
          initials={profile.avatarText || 'AS'}
          sizeClass="w-8 h-8 text-xs"
          className="!border !border-indigo-200 !bg-indigo-50 !text-indigo-700 shadow-2xs shrink-0"
        />
      </div>
    </header>
  );
}