'use client';

import React from 'react';
import type { SubjectItem } from '../../types/academics.types';

interface SubjectsViewProps {
  subjects: SubjectItem[];
  selectedBranch: string;
  selectedSemester: number;
  roomNo: string;
  searchQuery?: string;
}

export function SubjectsView({
  subjects,
  selectedBranch,
  selectedSemester,
  roomNo,
  searchQuery = '',
}: SubjectsViewProps) {
  const totalWeeklyHours = subjects.reduce((sum, s) => sum + (s.classesPerWeek || 0), 0);
  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return (
    <div className="space-y-6">
      {/* Bento Header */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Semester {selectedSemester} · {selectedBranch} · {roomNo}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Subjects Catalog
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {searchQuery
              ? `Showing results matching "${searchQuery}"`
              : `Extracted directly from the master timetable for ${roomNo}.`}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/85 dark:bg-[#131C31] px-4 py-2.5 shrink-0">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Courses</p>
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">{subjects.length}</p>
          </div>
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Weekly Hrs</p>
            <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{totalWeeklyHours}</p>
          </div>
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Credits</p>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{totalCredits}</p>
          </div>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-[#0F1626]">
          <span className="text-3xl">🔍</span>
          <p className="text-slate-800 dark:text-slate-100 font-semibold text-sm mt-2">
            No subjects found
          </p>
          <p className="text-slate-400 text-xs mt-0.5">
            {searchQuery
              ? `No subject matches "${searchQuery}"`
              : 'Synced timetable courses will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((sub) => {
            const pct = sub.totalUnits > 0 ? Math.round((sub.unitsCompleted / sub.totalUnits) * 100) : 0;
            const safeAtt = sub.attendancePct >= 75;
            return (
              <div
                key={sub.id}
                className="bg-white/95 dark:bg-[#0F1626]/95 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800/90 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">
                      {sub.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {sub.code} · {sub.faculty}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300">
                    {sub.credits} cr
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 dark:border-slate-800/90 text-center">
                  <div className="rounded-xl bg-slate-50/80 dark:bg-[#131C31] py-2">
                    <p className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                      {sub.classesPerWeek}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">classes/wk</p>
                  </div>
                  <div className="rounded-xl bg-slate-50/80 dark:bg-[#131C31] py-2">
                    <p className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                      {sub.assignmentsCount}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">tasks</p>
                  </div>
                  <div className="rounded-xl bg-slate-50/80 dark:bg-[#131C31] py-2">
                    <p className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                      {sub.filesCount}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">notes</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      Syllabus {sub.unitsCompleted}/{sub.totalUnits} units ({pct}%)
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                        safeAtt
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {sub.attendancePct}% att
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
