'use client';

import { useState } from 'react';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';

export function AttendanceView() {
  const {
    attendance,
    logAttendance,
    addCustomAttendanceSubject,
    deleteAttendanceSubject,
  } = useAcademicsWorkspace();

  const [activeMenuSubject, setActiveMenuSubject] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [totalClasses, setTotalClasses] = useState('0');
  const [attendedClasses, setAttendedClasses] = useState('0');

  // Open modal for a new subject
  const handleOpenAdd = () => {
    setIsEditMode(false);
    setSubjectName('');
    setTotalClasses('0');
    setAttendedClasses('0');
    setIsModalOpen(true);
  };

  // Open modal to update counts for an existing subject
  const handleOpenEdit = (sub: { subject: string; totalClasses: number; attended: number }) => {
    setIsEditMode(true);
    setSubjectName(sub.subject);
    setTotalClasses(sub.totalClasses.toString());
    setAttendedClasses(sub.attended.toString());
    setIsModalOpen(true);
  };

  const handleDelete = (name: string) => {
    if (window.confirm(`Are you sure you want to delete "${name}" from your attendance tracker?`)) {
      deleteAttendanceSubject?.(name);
      if (isModalOpen && subjectName === name) {
        setIsModalOpen(false);
        setIsEditMode(false);
      }
    }
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;

    addCustomAttendanceSubject(
      subjectName.trim(),
      parseInt(totalClasses, 10) || 0,
      parseInt(attendedClasses, 10) || 0,
    );

    setSubjectName('');
    setTotalClasses('0');
    setAttendedClasses('0');
    setIsModalOpen(false);
    setIsEditMode(false);
  };

  const totalClassesAll = attendance.reduce((s, a) => s + a.totalClasses, 0);
  const attendedAll = attendance.reduce((s, a) => s + a.attended, 0);
  const overallPct =
    totalClassesAll > 0 ? Math.round((attendedAll / totalClassesAll) * 100) : 100;
  const atRiskCount = attendance.filter((a) => a.attendancePct < 75).length;

  return (
    <div className="space-y-6">
      {/* Header Bento Card with Aggregate KPI & Add Subject Button */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Attendance Tracker
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Attendance Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track course attendance in real time. Maintain 75% or higher to remain eligible for examinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/85 dark:bg-[#131C31] px-4 py-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Aggregate</p>
              <p
                className={`text-sm font-extrabold ${
                  overallPct < 75
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {overallPct}%
              </p>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">At Risk (&lt;75%)</p>
              <p
                className={`text-sm font-extrabold ${
                  atRiskCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {atRiskCount} {atRiskCount === 1 ? 'course' : 'courses'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-sm shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <span className="text-base font-bold leading-none">+</span> Add Subject
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {attendance.map((sub) => {
          const isWarning = sub.attendancePct < 75;

          return (
            <div
              key={sub.subject}
              className={`bg-white/95 dark:bg-[#0F1626]/95 border rounded-3xl p-5 shadow-xs transition-all ${
                isWarning
                  ? 'border-amber-300 dark:border-amber-500/50 ring-2 ring-amber-100 dark:ring-amber-500/15'
                  : 'border-slate-200/80 dark:border-slate-800/90'
              }`}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">{sub.subject}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {sub.attended} attended / {sub.totalClasses} total classes
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-2xl font-black ${
                      isWarning
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {sub.attendancePct}%
                  </span>

                  {/* Three Dots Action Menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveMenuSubject(
                          activeMenuSubject === sub.subject ? null : sub.subject,
                        )
                      }
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Course actions"
                      aria-label="Course actions"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {/* Dropdown Menu */}
                    {activeMenuSubject === sub.subject && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setActiveMenuSubject(null)}
                        />
                        <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-slate-700 shadow-xl z-30 py-1 text-xs animate-in fade-in zoom-in-95 duration-100">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuSubject(null);
                              handleOpenEdit(sub);
                            }}
                            className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer font-medium transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            <span>Update count</span>
                          </button>
                          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuSubject(null);
                              handleDelete(sub.subject);
                            }}
                            className="w-full px-3 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer font-medium transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Delete course</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isWarning ? 'bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(sub.attendancePct, 100)}%` }}
                />
              </div>

              <p
                className={`text-xs font-medium mb-4 ${
                  isWarning
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {sub.statusText}
              </p>

              {/* Counter Buttons */}
              <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => logAttendance(sub.subject, true)}
                  className="flex-1 py-1.5 px-3 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  + Attended
                </button>
                <button
                  type="button"
                  onClick={() => logAttendance(sub.subject, false)}
                  className="flex-1 py-1.5 px-3 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  + Missed
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Attendance Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                {isEditMode ? `Update Count: ${subjectName}` : 'Add Course to Tracker'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setIsEditMode(false);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject / Course Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IT Workshop Lab or Machine Learning"
                  value={subjectName}
                  disabled={isEditMode}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className={`w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 ${
                    isEditMode ? 'bg-slate-50 dark:bg-slate-900 text-slate-500 cursor-not-allowed' : ''
                  }`}
                />
                {isEditMode && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Subject name is locked while updating counts.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Total Classes Held
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={totalClasses}
                    onChange={(e) => setTotalClasses(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Classes Attended
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={attendedClasses}
                    onChange={(e) => setAttendedClasses(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                {isEditMode ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(subjectName)}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-xl transition-colors cursor-pointer"
                  >
                    Delete Course
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsEditMode(false);
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    {isEditMode ? 'Save Count' : 'Add Subject'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}