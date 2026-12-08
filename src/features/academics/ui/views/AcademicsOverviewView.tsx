'use client';

import React from 'react';
import {
  CalendarClock,
  ClipboardList,
  GraduationCap,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { ScheduleSlot, AssignmentItem, CampusNotice, AcademicTab } from '../../types/academics.types';
import { InteractiveTrendGraph } from '@/components/ui/InteractiveTrendGraph';
import { cleanAcademicText, getNextUpcomingExam } from '../../utils/academic-file.utils';

interface AttendanceItem {
  subject?: string;
  attended?: number;
  totalClasses?: number;
  attendancePct?: number;
  statusText?: string;
}

interface ExamInfo {
  id?: string;
  title?: string;
  subject?: string;
  dateStr?: string;
  room?: string;
  relativeNotice?: string;
  timeStr?: string;
}

interface OverviewProps {
  onNavigate: (tab: AcademicTab) => void;
  todaySchedule: ScheduleSlot[];
  assignments: AssignmentItem[];
  notices: CampusNotice[];
  exams?: ExamInfo[];
  attendance?: AttendanceItem[];
}

export function AcademicsOverviewView({
  onNavigate,
  todaySchedule = [],
  assignments = [],
  notices = [],
  exams = [],
  attendance = [],
}: OverviewProps) {
  // 1. Live Classes Today
  const classesTodayCount = todaySchedule.length;
  const nextClassText =
    classesTodayCount > 0
      ? `Next ${todaySchedule[0].subjectName || 'Class'} at ${todaySchedule[0].startTime || '09:00'}`
      : 'No classes today';

  // 2. Live Assignments Due
  const pendingAssignments = assignments.filter((a) => a.status !== 'Submitted');
  const dueCount = pendingAssignments.length;
  const overdueCount = assignments.filter((a) =>
    (a.relativeDue || '').toLowerCase().includes('overdue'),
  ).length;

  // 3. Live Next Upcoming Exam (always picks chronological earliest non-past exam)
  const nextExam = getNextUpcomingExam(exams || []);
  const nextExamTime = nextExam
    ? nextExam.dateStr || nextExam.relativeNotice || 'Scheduled'
    : 'None scheduled';
  const nextExamSubject = nextExam
    ? `${nextExam.subject}${nextExam.room ? ` · ${nextExam.room}` : ''}`
    : 'No exams scheduled';

  // 4. Live Weighted Attendance Average (Never hardcoded 85%)
  const totalAttended = attendance.reduce((sum, item) => sum + (item.attended || 0), 0);
  const totalHeld = attendance.reduce((sum, item) => sum + (item.totalClasses || 0), 0);
  const avgAttendance =
    totalHeld > 0
      ? Math.round((totalAttended / totalHeld) * 100)
      : attendance.length > 0
      ? Math.round(
          attendance.reduce((sum, item) => sum + (item.attendancePct || 0), 0) / attendance.length,
        )
      : 0;
  const isAttendanceWarning = attendance.length > 0 && avgAttendance < 75;

  return (
    <div className="space-y-6">
      {/* Interactive Attendance Health Spline Graph with 75% Statutory Threshold */}
      {attendance.length > 0 && (
        <InteractiveTrendGraph
          title="Attendance Trajectory by Course"
          subtitle="Interactive hover/tap breakdown with 75% statutory benchmark"
          accent="indigo"
          thresholdValue={75}
          thresholdLabel="75% Statutory Min"
          maxValueOverride={100}
          defaultMode="area"
          points={attendance.slice(0, 8).map((row, idx) => {
            const pct =
              typeof row.attendancePct === 'number'
                ? Math.round(row.attendancePct)
                : row.totalClasses && row.totalClasses > 0
                  ? Math.round(((row.attended || 0) / row.totalClasses) * 100)
                  : 0;
            const rawName = (row.subject || `Sub ${idx + 1}`).trim();
            const shortLabel =
              rawName.length > 9 ? `${rawName.slice(0, 8)}…` : rawName;
            return {
              key: `${rawName}-${idx}`,
              label: shortLabel,
              value: pct,
              displayValue: `${pct}%`,
              meta:
                row.totalClasses !== undefined
                  ? `${row.attended || 0}/${row.totalClasses} classes`
                  : row.statusText,
            };
          })}
        />
      )}

      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('timetable')}
          className="group cursor-pointer rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Classes today</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {classesTodayCount}
          </p>
          <p className="mt-1.5 truncate text-xs font-semibold text-indigo-600 dark:text-indigo-400">{nextClassText}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="group cursor-pointer rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-sky-300 dark:hover:border-sky-500/50 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Due this week</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{dueCount}</p>
          <p
            className={`mt-1.5 text-xs font-semibold ${
              overdueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {overdueCount > 0 ? `${overdueCount} overdue` : 'On track'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('exams')}
          className="group cursor-pointer rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-violet-300 dark:hover:border-violet-500/50 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Next exam</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300">
              <GraduationCap className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 truncate text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {nextExamTime}
          </p>
          <p className="mt-1.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">{nextExamSubject}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className={`group cursor-pointer rounded-3xl border p-4 sm:p-5 text-left shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${
            isAttendanceWarning
              ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-400'
              : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] hover:border-emerald-300 dark:hover:border-emerald-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Avg attendance</p>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                isAttendanceWarning
                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
              }`}
            >
              {isAttendanceWarning ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </div>
          </div>
          <p
            className={`mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight ${
              isAttendanceWarning ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-white'
            }`}
          >
            {avgAttendance}%
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full ${
                isAttendanceWarning ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, avgAttendance))}%` }}
            />
          </div>
          <p
            className={`mt-1.5 text-[11px] font-semibold ${
              isAttendanceWarning ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {isAttendanceWarning ? 'Below 75% goal' : '75% safe threshold'}
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule Card */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0F1626] rounded-3xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-white text-lg">Today&apos;s schedule</h3>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              Week view
            </button>
          </div>

          <div className="space-y-3">
            {todaySchedule.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No classes scheduled for today</p>
                <p className="text-xs text-slate-400 mt-0.5">Enjoy your break or check upcoming coursework!</p>
              </div>
            ) : (
              todaySchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-200 transition-all"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-white text-sm">{slot.subjectName}</p>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                        {slot.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {slot.startTime} – {slot.endTime} · {slot.room} · {slot.faculty}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Academic Hub Quick Launch Bento Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {[
              { id: 'profile' as const, emoji: '🪪', title: 'Info & Profile', sub: 'Credentials & DB' },
              { id: 'subjects' as const, emoji: '📚', title: 'Subjects', sub: 'Syllabus & Credits' },
              { id: 'drive' as const, emoji: '🗂️', title: 'Lecture Drive', sub: 'Notes & PYQs' },
              { id: 'resources' as const, emoji: '🏫', title: 'Campus Desk', sub: 'Faculty & Lost' },
            ].map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3 text-left hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition cursor-pointer"
              >
                <span className="text-base">{tile.emoji}</span>
                <p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{tile.title}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{tile.sub}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Deadlines & Notices Column */}
        <div className="space-y-6">
          {/* Upcoming Deadlines */}
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">Upcoming deadlines</h3>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {assignments.length === 0 ? (
                <p className="text-xs text-slate-400">All caught up! No pending assignments.</p>
              ) : (
                assignments.slice(0, 4).map((asg) => (
                  <div key={asg.id} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {asg.subject ? asg.subject[0] : 'A'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{cleanAcademicText(asg.title)}</p>
                      <p className="text-[11px] text-rose-500 dark:text-rose-400 font-medium">{asg.relativeDue || asg.dueDate}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Latest Notices */}
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">Latest notices</h3>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                All notices
              </button>
            </div>
            {notices.length === 0 ? (
              <p className="text-xs text-slate-400">No circulars posted yet.</p>
            ) : (
              notices.slice(0, 2).map((notice) => (
                <div key={notice.id} className="p-3 bg-slate-50/70 dark:bg-slate-800/50 rounded-xl space-y-1">
                  <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 uppercase bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded">
                    {notice.category}
                  </span>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{cleanAcademicText(notice.title)}</p>
                  <p className="text-[11px] text-slate-400">{notice.dateStr}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}