'use client';

import { useState } from 'react';
import { FileDown, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import type { AssignmentStatus } from '../../types/academics.types';
import {
  cleanAcademicText,
  openOrDownloadAcademicFile,
} from '../../utils/academic-file.utils';

export function AssignmentsView() {
  const {
    assignments,
    assignmentFilter,
    setAssignmentFilter,
    updateAssignmentStatus,
    handleCreateAssignment,
    handleDeleteAssignment,
  } = useAcademicsWorkspace();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Programming with C');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  const filterTabs: AssignmentStatus[] = ['All', 'Not Started', 'In Progress', 'Submitted', 'Overdue'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate.trim()) return;

    handleCreateAssignment({
      title: title.trim(),
      subject,
      priority,
      dueDate: dueDate.trim(),
      description: description.trim(),
    });

    setTitle('');
    setDueDate('');
    setDescription('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header with Title and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Coursework
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Assignments</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Everything issued this semester, sorted by deadline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-sm shadow-indigo-500/20 transition-all cursor-pointer"
        >
          <span className="text-base font-bold leading-none">+</span> New Assignment
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setAssignmentFilter(tab)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${
              assignmentFilter === tab
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Assignment Cards */}
      {assignments.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1626] rounded-3xl">
          <p className="text-slate-500 dark:text-slate-400 text-sm">No assignments found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((asg) => {
            const isDone = asg.status === 'Submitted';

            return (
              <div
                key={asg.id}
                className="bg-white/95 dark:bg-[#0F1626]/95 border border-slate-200/80 dark:border-slate-800/90 rounded-3xl p-5 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {asg.subject}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                          asg.priority === 'High'
                            ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
                            : 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {asg.priority} priority
                      </span>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                          isDone
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                            : asg.status === 'In Progress'
                              ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {asg.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">
                    {cleanAcademicText(asg.title)}
                  </h3>
                  {asg.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 mb-4 leading-relaxed whitespace-pre-line">
                      {cleanAcademicText(asg.description)}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 mt-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Due: {asg.dueDate}</span>

                  <div className="flex flex-wrap items-center gap-2">
                    {asg.attachmentUrl && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void openOrDownloadAcademicFile(
                              asg.attachmentUrl,
                              asg.attachments?.[0] || `${asg.title}.pdf`,
                              false,
                            ).catch(() => toast.error('Unable to open attachment.'))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void openOrDownloadAcademicFile(
                              asg.attachmentUrl,
                              asg.attachments?.[0] || `${asg.title}.pdf`,
                              true,
                            ).catch(() => toast.error('Unable to download attachment.'))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Save
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        updateAssignmentStatus(asg.id, isDone ? 'In Progress' : 'Submitted')
                      }
                      className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                      }`}
                    >
                      {isDone ? 'Mark as In Progress' : 'Mark as submitted'}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete assignment"
                      onClick={() => handleDeleteAssignment?.(asg.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">Add New Assignment</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assignment Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Verilog 4-Bit Ripple Carry Adder"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Programming with C">Programming with C</option>
                    <option value="Calculus">Calculus</option>
                    <option value="Linear Algebra">Linear Algebra</option>
                    <option value="Digital Electronics">Digital Electronics</option>
                    <option value="IT Workshop">IT Workshop</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 25 Oct 2026 or Next Monday"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Problem statement, questions, or submission instructions..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Save Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}