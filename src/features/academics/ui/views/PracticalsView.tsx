'use client';

import React, { useState } from 'react';
import { Check, FileDown, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PracticalExperiment } from '../../types/academics.types';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import { openOrDownloadAcademicFile } from '../../utils/academic-file.utils';

export function PracticalsView() {
  const {
    practicals,
    markPracticalComplete,
    handleCreatePractical,
    handleUpdatePractical,
    handleDeletePractical,
    isAdmin,
  } = useAcademicsWorkspace();

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPracId, setEditingPracId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [labName, setLabName] = useState('Lab 1');
  const [faculty, setFaculty] = useState('');
  const [dueInDaysText, setDueInDaysText] = useState('Due in 3 days');
  const [dueDateStr, setDueDateStr] = useState('');
  const [tagInput, setTagInput] = useState('');

  const handleOpenAdd = () => {
    setEditingPracId(null);
    setTitle('');
    setSubject('');
    setLabName('Lab 1');
    setFaculty('');
    setDueInDaysText('Due in 3 days');
    setDueDateStr(new Date().toISOString().slice(0, 10));
    setTagInput('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prac: PracticalExperiment) => {
    setEditingPracId(prac.id);
    setTitle(prac.title);
    setSubject(prac.subject);
    setLabName(prac.labName || prac.labRoom || prac.lab || 'Lab 1');
    setFaculty(prac.faculty || '');
    setDueInDaysText(prac.dueInDaysText || prac.recordDueDate || 'Due in 3 days');
    setDueDateStr(prac.dueDateStr || '');
    setTagInput(prac.tags ? prac.tags.join(', ') : '');
    setIsModalOpen(true);
  };

  const handleDelete = (id: string, pracTitle: string) => {
    if (window.confirm(`Are you sure you want to remove "${pracTitle}"?`)) {
      handleDeletePractical?.(id);
      if (isModalOpen && editingPracId === id) {
        setIsModalOpen(false);
        setEditingPracId(null);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;

    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload = {
      title: title.trim(),
      subject: subject.trim(),
      labName,
      faculty: faculty.trim() || 'Course Instructor',
      dueInDaysText: dueInDaysText.trim() || (dueDateStr ? `Due ${dueDateStr}` : 'Due in 3 days'),
      dueDateStr: dueDateStr.trim() || undefined,
      tags: tags.length > 0 ? tags : ['Lab Manual', 'Source Code'],
    };

    if (editingPracId) {
      handleUpdatePractical?.(editingPracId, payload);
    } else {
      handleCreatePractical?.(payload);
    }

    setIsModalOpen(false);
    setEditingPracId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Labs
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">Practicals</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Experiments, lab manuals and record submissions.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <span className="text-base font-bold leading-none">+</span> Add Practical
          </button>
        )}
      </div>

      {/* Practicals Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {practicals.map((prac) => (
          <div
            key={prac.id}
            className="bg-white/95 dark:bg-[#0F1626]/95 border border-slate-200/80 dark:border-slate-800/90 rounded-3xl p-5 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4 relative"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 rounded-md">
                  {prac.subject}
                </span>
                <div className="flex items-center gap-2">
                  {prac.dueDateStr && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {prac.dueDateStr}
                    </span>
                  )}
                  <span>{prac.dueInDaysText || prac.recordDueDate || 'Due soon'}</span>

                  {isAdmin && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuId(activeMenuId === prac.id ? null : prac.id)
                        }
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {activeMenuId === prac.id && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setActiveMenuId(null)} />
                          <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-slate-700 shadow-xl z-30 py-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                handleOpenEdit(prac);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                              <span>Update Practical</span>
                            </button>
                            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                handleDelete(prac.id, prac.title);
                              }}
                              className="w-full px-3 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              <span>Delete Practical</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <h4 className="font-bold text-slate-900 dark:text-white text-base">{prac.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {prac.labName || prac.labRoom || 'Lab 1'} {prac.faculty ? `· ${prac.faculty}` : ''}
              </p>

              {prac.tags && prac.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {prac.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#131C31] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              {prac.attachmentUrl || prac.manualUrl ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void openOrDownloadAcademicFile(
                        prac.attachmentUrl || prac.manualUrl,
                        prac.attachmentName || `${prac.title}.pdf`,
                        false,
                      ).catch(() => toast.error('Unable to open lab manual.'))
                    }
                    className="text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100 px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void openOrDownloadAcademicFile(
                        prac.attachmentUrl || prac.manualUrl,
                        prac.attachmentName || `${prac.title}.pdf`,
                        true,
                      ).catch(() => toast.error('Unable to download lab manual.'))
                    }
                    className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                  📄 Lab manual
                </span>
              )}

              {/* Student Action: Toggle Completion Status */}
              <button
                type="button"
                onClick={() => markPracticalComplete(prac.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  prac.completed
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                }`}
              >
                {prac.completed ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Completed</span>
                  </>
                ) : (
                  'Mark completed'
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Admin Add/Edit Modal */}
      {isModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                {editingPracId ? 'Update Lab Practical' : 'Add Lab Practical'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingPracId(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Experiment Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 4-Bit Ripple Carry Adder in Verilog HDL"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Digital Electronics - Exp 3"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Lab / Room</label>
                  <input
                    type="text"
                    placeholder="e.g. Lab 1"
                    value={labName}
                    onChange={(e) => setLabName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Faculty / Instructor</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Manoj"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDateStr}
                    onChange={(e) => setDueDateStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Timing</label>
                  <input
                    type="text"
                    placeholder="e.g. Due in 3 days"
                    value={dueInDaysText}
                    onChange={(e) => setDueInDaysText(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deliverable Tags (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Verilog Code, Simulation Waveforms, FPGA Bitstream"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                {editingPracId ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingPracId, title)}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-xl transition-colors cursor-pointer"
                  >
                    Delete Practical
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingPracId(null);
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
                  >
                    {editingPracId ? 'Save Changes' : 'Create Practical'}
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