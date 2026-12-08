'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';

export function SubjectsView() {
  const {
    subjects,
    selectedBranch,
    selectedSemester,
    roomNo,
    createSubject,
    updateSubject,
    deleteSubject,
    refreshSubjects,
    openAiDrawerWithPrompt,
    isAdmin,
  } = useAcademicsWorkspace();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [faculty, setFaculty] = useState('');
  const [credits, setCredits] = useState('4');
  const [weeklyHours, setWeeklyHours] = useState('4');
  const [room, setRoom] = useState(roomNo || 'Room 138');
  const [saving, setSaving] = useState(false);

  const totalWeeklyHours = subjects.reduce((acc, s) => acc + (s.classesPerWeek || 0), 0);
  const totalCredits = subjects.reduce((acc, s) => acc + (s.credits || 0), 0);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    try {
      await createSubject({
        code: code.trim(),
        name: name.trim(),
        faculty: faculty.trim() || 'Faculty Assigned',
        credits: Number(credits) || 4,
        weeklyHours: Number(weeklyHours) || 4,
        room: room.trim() || roomNo || 'Campus',
      });
      setCode('');
      setName('');
      setFaculty('');
      setIsAddOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Semester {selectedSemester} · {selectedBranch} {roomNo ? `· ${roomNo}` : ''}
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Live Subjects Catalog
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Dynamically synced with Timetable, Assignments, Notes, Exams &amp; Attendance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Courses</span>
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                {subjects.length}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Weekly Hrs</span>
              <span className="font-extrabold text-sm text-teal-600 dark:text-teal-400">
                {totalWeeklyHours}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Credits</span>
              <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                {totalCredits}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshSubjects()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </div>
      </div>

      {/* Empty State */}
      {subjects.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1626] rounded-3xl space-y-2">
          <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No subjects enrolled for {selectedBranch} · Sem {selectedSemester}
          </p>
          <p className="text-xs text-slate-400">
            Import a Timetable or click &ldquo;+ Add Subject&rdquo; to populate your live curriculum.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const syllabusPct =
              sub.totalUnits > 0
                ? Math.min(100, Math.round((sub.unitsCompleted / sub.totalUnits) * 100))
                : 0;
            return (
              <div
                key={sub.id}
                className="bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">
                        {sub.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {sub.code} · {sub.faculty}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 text-xs font-bold">
                        {sub.credits} cr
                      </span>
                      {(isAdmin || sub.source === 'manual') && !sub.id.startsWith('live-sub-') && (
                        <button
                          type="button"
                          onClick={() => void deleteSubject(sub.id)}
                          aria-label={`Delete ${sub.name}`}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-[#131C31] rounded-2xl p-2.5 text-xs">
                    <div>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {sub.classesPerWeek}
                      </span>
                      <span className="text-[10px] text-slate-400">cls/wk</span>
                    </div>
                    <div>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {sub.assignmentsCount}
                      </span>
                      <span className="text-[10px] text-slate-400">tasks</span>
                    </div>
                    <div>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {sub.filesCount}
                      </span>
                      <span className="text-[10px] text-slate-400">notes</span>
                    </div>
                  </div>

                  {sub.nextExam && (
                    <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{sub.nextExam}</span>
                    </div>
                  )}

                  {sub.room && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-teal-500" /> {sub.room}
                    </p>
                  )}
                </div>

                {/* Footer Progress & Attendance */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Syllabus {sub.unitsCompleted}/{sub.totalUnits} units ({syllabusPct}%)
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                      <UserCheck className="w-3.5 h-3.5" />
                      {typeof sub.attendancePct === 'number'
                        ? `${sub.attendancePct}% att`
                        : 'No att logs'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all"
                      style={{ width: `${syllabusPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {!sub.id.startsWith('live-sub-') ? (
                      <button
                        type="button"
                        onClick={() =>
                          void updateSubject(sub.id, {
                            syllabusDone:
                              sub.unitsCompleted >= sub.totalUnits
                                ? 0
                                : sub.unitsCompleted + 1,
                          })
                        }
                        className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                      >
                        + Advance Unit
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        openAiDrawerWithPrompt(
                          `Summarize key syllabus topics and preparation tips for ${sub.name} (${sub.code})`,
                        )
                      }
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Ask Atlas AI →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Subject Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Add Course Subject
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddSubject} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Code</label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CS204"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Course Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Computer Networks"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Faculty</label>
                  <input
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    placeholder="Dr. Sharma"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Room</label>
                  <input
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="Room 138"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Credits</label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Classes / Week</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
