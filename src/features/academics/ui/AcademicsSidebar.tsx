'use client';

import React from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { AcademicTab, StudentProfile } from '../types/academics.types';
import { Icons } from './AcademicsIcons';

interface SidebarProps {
  activeTab: AcademicTab;
  onSelectTab: (tab: AcademicTab) => void;
  profile: StudentProfile;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS: { id: AcademicTab; label: string; icon: keyof typeof Icons }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'Dashboard' },
  { id: 'timetable', label: 'Timetable', icon: 'Timetable' },
  { id: 'calendar', label: 'Calendar', icon: 'Calendar' },
  { id: 'subjects', label: 'Subjects', icon: 'Subjects' },
  { id: 'drive', label: 'Lecture Drive', icon: 'Drive' },
  { id: 'assignments', label: 'Assignments', icon: 'Assignments' },
  { id: 'practicals', label: 'Practicals', icon: 'Practicals' },
  { id: 'exams', label: 'Exams', icon: 'Exams' },
  { id: 'attendance', label: 'Attendance', icon: 'Attendance' },
  { id: 'notices', label: 'Notices', icon: 'Notices' },
  { id: 'events', label: 'Events', icon: 'Events' },
  { id: 'tasks', label: 'Tasks', icon: 'Tasks' },
  { id: 'resources', label: 'Resources', icon: 'Resources' },
  { id: 'plugins', label: 'MCP & Plugins', icon: 'Plugin' },
  { id: 'profile', label: 'Profile', icon: 'Profile' },
];

export function AcademicsSidebar({
  activeTab,
  onSelectTab,
  profile,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  // Compute clean display name & initial from dynamic institution
  const collegeDisplayName = profile.collegeName.includes('IIIT')
    ? 'IIIT Naya Raipur'
    : profile.collegeName.length > 22
      ? `${profile.collegeName.slice(0, 20)}...`
      : profile.collegeName || 'Campus Workspace';

  const collegeInitial = collegeDisplayName.trim()[0] || 'I';

  const handleSelect = (tab: AcademicTab) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 select-none flex-col justify-between border-r border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0D1322]/95 backdrop-blur-md transition-transform duration-200 md:sticky md:top-0 md:z-30 md:translate-x-0 ${
        mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      <div>
        {/* Dynamic College Identity Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 px-5 py-4.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-tr from-indigo-600 to-blue-500 text-lg font-bold text-white shadow-sm shadow-indigo-500/20">
              {collegeInitial}
            </div>
            <div className="overflow-hidden">
              <h1
                className="truncate text-sm leading-tight font-bold tracking-tight text-slate-900 dark:text-white"
                title={profile.collegeName}
              >
                {collegeDisplayName}
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Academic Hub OS</p>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 md:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scrollable Navigation List */}
        <nav className="scrollbar-none max-h-[calc(100vh-195px)] space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const IconComp = Icons[item.icon];
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-indigo-50/90 dark:bg-indigo-500/15 font-semibold text-indigo-700 dark:text-indigo-300 shadow-2xs ring-1 ring-indigo-200/60 dark:ring-indigo-500/30'
                    : 'font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100/75 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <IconComp
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? 'stroke-2 text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Student Profile & Info Details Pill */}
      <div className="border-t border-slate-100 dark:border-slate-800/80 p-3">
        <button
          type="button"
          onClick={() => handleSelect('profile')}
          className={`flex w-full cursor-pointer flex-col gap-2 rounded-2xl border p-2.5 text-left transition-all duration-150 ${
            activeTab === 'profile'
              ? 'border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/15 shadow-2xs'
              : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-[#11192c] hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center gap-3">
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={profile.name}
                width={36}
                height={36}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-white dark:ring-slate-700 shrink-0"
                unoptimized
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold text-xs flex items-center justify-center ring-2 ring-white dark:ring-slate-700 shrink-0">
                {profile.avatarText}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{profile.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile.branch.replace('B.Tech · ', '')} · Sem {profile.semester}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-1.5 border-t border-slate-200/60 dark:border-slate-700/60 pt-1.5 text-[10px] font-semibold">
            <span className="truncate rounded-md bg-white dark:bg-slate-900 px-1.5 py-0.5 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
              {profile.rollNumber || 'Global'}
            </span>
            {profile.cgpa ? (
              <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                CGPA {profile.cgpa}
              </span>
            ) : null}
            <span className="text-indigo-600 dark:text-indigo-400 shrink-0">Info →</span>
          </div>
        </button>
      </div>
    </aside>
  );
}