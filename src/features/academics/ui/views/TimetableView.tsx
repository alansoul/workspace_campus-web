'use client';

import React from 'react';
import type { BranchCode } from '../../hooks/useAcademicsWorkspace';

export interface TimetableSlot {
  id: string;
  subjectName: string;
  code?: string;
  type?: 'Theory' | 'Practical' | 'Tutorial' | string;
  startTime: string;
  endTime: string;
  room?: string;
  faculty?: string;
}

export interface TimetableDay {
  day: string;
  dateStr?: string;
  isToday?: boolean;
  classCount?: number;
  slots: TimetableSlot[];
}

interface TimetableViewProps {
  timetable: TimetableDay[];
  branch: BranchCode | string;
  semester: number | string;
  selectedBatch?: string;
  onBatchChange?: (batch: 'All' | 'Batch A' | 'Batch B' | 'Lab B1' | 'Lab B2') => void;
  roomNo?: string;
  effectiveDate?: string;
  institutionName?: string;
  isAdmin?: boolean;
  onOpenUploadModal: () => void;
}

export function TimetableView({
  timetable = [],
  branch,
  semester,
  selectedBatch = 'All',
  onBatchChange,
  roomNo = 'Room 138',
  effectiveDate = '07/09/2026',
  institutionName = 'International Institute of Information Technology',
  isAdmin = true,
  onOpenUploadModal,
}: TimetableViewProps) {
  const getBadgeStyle = (type?: string) => {
    switch (type?.toLowerCase()) {
      case 'practical':
      case 'lab':
        return 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-500/30';
      case 'tutorial':
        return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/30';
      default:
        return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-500/30';
    }
  };

  const totalWeeklyClasses = timetable.reduce(
    (sum, day) => sum + (day.slots?.length || 0),
    0,
  );
  const todayDay = timetable.find((d) => d.isToday);

  return (
    <div className="space-y-6">
      {/* Editorial Bento Header & Matrix Metadata */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              B.Tech Sem {semester} · {branch} · {roomNo}
            </span>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
              w.e.f. {effectiveDate}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Weekly Timetable
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{institutionName}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#131C31] px-4 py-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Today</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {todayDay?.slots?.length ?? 0} classes
              </p>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Weekly Load</p>
              <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                {totalWeeklyClasses} periods
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedBatch}
              onChange={(e) =>
                onBatchChange?.(
                  e.target.value as 'All' | 'Batch A' | 'Batch B' | 'Lab B1' | 'Lab B2',
                )
              }
              aria-label="Select batch"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-hidden cursor-pointer"
            >
              <option value="All">All Batches</option>
              <option value="Batch A">Batch A</option>
              <option value="Batch B">Batch B</option>
              <option value="Lab B1">Lab B1</option>
              <option value="Lab B2">Lab B2</option>
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700 active:scale-98 cursor-pointer"
              >
                <span>⚡</span>
                <span>Upload Timetable (PDF / OCR)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5-Day Lecture Columns Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5 items-start">
        {timetable.map((dayItem) => {
          const isToday = dayItem.isToday;
          const slots = dayItem.slots || [];

          return (
            <div
              key={dayItem.day}
              className={`flex flex-col rounded-3xl border transition-all ${
                isToday
                  ? 'border-indigo-300 dark:border-indigo-500/60 bg-white dark:bg-[#0F1626] shadow-md ring-2 ring-indigo-500/15'
                  : 'border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-[#0F1626]/90 hover:bg-white dark:hover:bg-[#11192C] shadow-xs'
              }`}
            >
              {/* Day Column Header */}
              <div
                className={`flex items-center justify-between border-b px-4 py-3.5 rounded-t-3xl ${
                  isToday
                    ? 'border-indigo-100 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-500/10'
                    : 'border-slate-100 dark:border-slate-800/80'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">{dayItem.day}</h3>
                    {isToday && (
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                        Today
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {roomNo} · {slots.length} periods
                  </p>
                </div>
              </div>

              {/* Slot Cards List with Invisible / Modern Scrollbar */}
              <div className="flex flex-col gap-2.5 p-3 max-h-[70vh] overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
                {slots.length === 0 ? (
                  <div className="py-12 text-center">
                    <span className="text-xl">☕</span>
                    <p className="mt-1 text-xs font-medium text-slate-400">No classes</p>
                  </div>
                ) : (
                  slots.map((slot, idx) => (
                    <div
                      key={slot.id || `${dayItem.day}-${idx}`}
                      className="group relative flex flex-col justify-between rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-[#131C31]/85 p-3.5 transition hover:border-indigo-200 dark:hover:border-indigo-500/40 hover:bg-white dark:hover:bg-[#17223B] hover:shadow-xs"
                    >
                      {/* Top Row: Subject & Category Pill */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition leading-snug">
                            {slot.subjectName}
                          </h4>
                          {slot.code && (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                              {slot.code}
                            </span>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-lg border px-2 py-0.5 text-[9px] font-bold tracking-wide ${getBadgeStyle(
                            slot.type,
                          )}`}
                        >
                          {slot.type || 'Theory'}
                        </span>
                      </div>

                      {/* Middle Row: Class Timing */}
                      <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 w-fit">
                        <span className="text-[10px] text-slate-400">🕒</span>
                        <span>
                          {slot.startTime} – {slot.endTime}
                        </span>
                      </div>

                      {/* Bottom Row: Room & Faculty */}
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800 pt-2 text-[10px] text-slate-400">
                        <span className="truncate max-w-24">{slot.room || roomNo}</span>
                        <span className="font-medium text-slate-600 dark:text-slate-300 truncate max-w-28 text-right">
                          {slot.faculty || 'Faculty'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}