'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  FileDown,
  FileText,
  GraduationCap,
  MapPin,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ExamItem } from '../../types/academics.types';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import {
  cleanAcademicText,
  fileToBase64,
  openOrDownloadAcademicFile,
} from '../../utils/academic-file.utils';
import { academicsService } from '../../services/academics.service';

function parseExamTimestamp(dateStr?: string): number {
  if (!dateStr) return Number.MAX_SAFE_INTEGER;
  const iso = dateStr.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) {
    const t = Date.parse(iso[1]);
    if (!Number.isNaN(t)) return t;
  }
  const direct = Date.parse(dateStr);
  if (!Number.isNaN(direct)) return direct;
  return Number.MAX_SAFE_INTEGER;
}

function getCountdownLabel(dateStr?: string): { label: string; isPast: boolean; isUrgent: boolean } {
  const ts = parseExamTimestamp(dateStr);
  if (ts === Number.MAX_SAFE_INTEGER) {
    return { label: dateStr || 'Scheduled', isPast: false, isUrgent: false };
  }
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const diffDays = Math.round((ts - todayStart.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return { label: 'Completed', isPast: true, isUrgent: false };
  if (diffDays === 0) return { label: 'Today', isPast: false, isUrgent: true };
  if (diffDays === 1) return { label: 'Tomorrow', isPast: false, isUrgent: true };
  return {
    label: `In ${diffDays} days`,
    isPast: false,
    isUrgent: diffDays <= 7,
  };
}

export function ExamsView() {
  const {
    exams,
    handleCreateExam,
    handleUpdateExam,
    handleDeleteExam,
    isAdmin,
  } = useAcademicsWorkspace();

  const [typeFilter, setTypeFilter] = useState<'All' | 'Upcoming' | 'Theory' | 'Practical' | 'Past'>('All');
  const [searchLocal, setSearchLocal] = useState('');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [type, setType] = useState<ExamItem['type']>('Mid-semester');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('09:30 AM');
  const [room, setRoom] = useState('Examination Hall');
  const [seatInfo, setSeatInfo] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const sortedExams = useMemo(() => {
    return [...exams].sort((a, b) => parseExamTimestamp(a.dateStr) - parseExamTimestamp(b.dateStr));
  }, [exams]);

  const nextUpcoming = useMemo(() => {
    return (
      sortedExams.find((ex) => !getCountdownLabel(ex.dateStr).isPast) || sortedExams[0] || null
    );
  }, [sortedExams]);

  const filteredExams = useMemo(() => {
    const q = searchLocal.trim().toLowerCase();
    return sortedExams.filter((ex) => {
      const cd = getCountdownLabel(ex.dateStr);
      if (typeFilter === 'Upcoming' && cd.isPast) return false;
      if (typeFilter === 'Past' && !cd.isPast) return false;
      if (typeFilter === 'Practical' && !String(ex.type).toLowerCase().includes('practical')) {
        return false;
      }
      if (typeFilter === 'Theory' && String(ex.type).toLowerCase().includes('practical')) {
        return false;
      }
      if (q) {
        return (
          ex.title.toLowerCase().includes(q) ||
          ex.subject.toLowerCase().includes(q) ||
          (ex.room || '').toLowerCase().includes(q) ||
          (ex.syllabus || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sortedExams, typeFilter, searchLocal]);

  const handleOpenAdd = () => {
    setEditingExamId(null);
    setTitle('');
    setSubject('');
    setType('Mid-semester');
    setDateStr(new Date().toISOString().slice(0, 10));
    setTimeStr('09:30 AM');
    setRoom('Main Examination Hall');
    setSeatInfo('');
    setSyllabus('');
    setAttachmentName('');
    setAttachmentUrl('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ex: ExamItem) => {
    setEditingExamId(ex.id);
    setTitle(ex.title);
    setSubject(ex.subject);
    setType(ex.type);
    setDateStr(ex.dateStr);
    setTimeStr(ex.timeStr);
    setRoom(ex.room);
    setSeatInfo(ex.seatInfo || '');
    setSyllabus(ex.syllabus || '');
    setAttachmentName(ex.attachmentName || '');
    setAttachmentUrl(ex.attachmentUrl || '');
    setIsModalOpen(true);
  };

  const handlePdfUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingPdf(true);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await academicsService.uploadAsset({
        kind: 'academic_pdf',
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        base64Data,
      });
      setAttachmentName(uploaded.fileName);
      setAttachmentUrl(uploaded.fileUrl);
      toast.success('Datesheet / syllabus PDF uploaded.');
    } catch {
      toast.error('Failed to upload PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim() || !dateStr.trim()) return;

    const payload = {
      title: title.trim(),
      subject: subject.trim(),
      type,
      dateStr: dateStr.trim(),
      timeStr: timeStr.trim() || '09:30 AM',
      room: room.trim() || 'Examination Hall',
      seatInfo: seatInfo.trim() || undefined,
      syllabus: syllabus.trim() || 'As announced in class circular.',
      attachmentName: attachmentName || undefined,
      attachmentUrl: attachmentUrl || undefined,
    };

    if (editingExamId) {
      handleUpdateExam?.(editingExamId, payload);
    } else {
      handleCreateExam?.(payload);
    }
    setIsModalOpen(false);
    setEditingExamId(null);
  };

  const handleDownloadPdf = async (url?: string, name?: string, forceDownload = false) => {
    if (!url) return;
    try {
      await openOrDownloadAcademicFile(url, name || 'exam-datesheet.pdf', forceDownload);
    } catch {
      toast.error('Unable to open exam document.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Rich Top Header Banner */}
      <div className="rounded-3xl border border-amber-200/80 dark:border-amber-500/25 bg-gradient-to-br from-amber-50 via-white to-teal-50 dark:from-[#1E1A11] dark:via-[#0F1626] dark:to-[#0C1D1E] p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-700 dark:text-amber-300 uppercase">
            <GraduationCap className="w-3.5 h-3.5" /> Assessments &amp; Datesheets
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Examinations Hub
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Live exam schedules, seating rooms, syllabus topics, and auto-downloaded PDF datesheets from Gmail.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700 text-xs flex items-center gap-3">
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">Total</span>
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">{exams.length}</span>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">With PDF</span>
              <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                {exams.filter((e) => Boolean(e.attachmentUrl)).length}
              </span>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Schedule Exam
            </button>
          )}
        </div>
      </div>

      {/* Next Up Countdown Hero Card (Emerald-Teal Accent instead of purple slab) */}
      {nextUpcoming && (
        <div className="relative overflow-hidden rounded-3xl border border-teal-500/30 bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 p-6 sm:p-7 text-white shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wide">
                  <Sparkles className="w-3 h-3" /> Next Exam
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-teal-100 text-xs font-semibold">
                  {getCountdownLabel(nextUpcoming.dateStr).label}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-xs font-semibold">
                  {nextUpcoming.type}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {nextUpcoming.title}
              </h3>

              <p className="text-sm text-teal-100/90 leading-relaxed">
                {nextUpcoming.subject}
                {nextUpcoming.syllabus ? ` · Syllabus: ${nextUpcoming.syllabus}` : ''}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-teal-100">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Calendar className="w-4 h-4 text-amber-300" /> {nextUpcoming.dateStr}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Clock className="w-4 h-4 text-amber-300" /> {nextUpcoming.timeStr || '09:30 AM'}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <MapPin className="w-4 h-4 text-amber-300" /> {nextUpcoming.room || 'Exam Hall'}
                </span>
              </div>
            </div>

            {nextUpcoming.attachmentUrl && (
              <button
                type="button"
                onClick={() =>
                  handleDownloadPdf(nextUpcoming.attachmentUrl, nextUpcoming.attachmentName)
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition shrink-0 cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                {nextUpcoming.attachmentName || 'Open Datesheet PDF'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search + Filter Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['All', 'Upcoming', 'Theory', 'Practical', 'Past'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer shrink-0 ${
                typeFilter === tab
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchLocal}
            onChange={(e) => setSearchLocal(e.target.value)}
            placeholder="Filter exams by subject or room..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1626] text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Multi-Info Exam Cards Grid */}
      {filteredExams.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1626] rounded-3xl">
          <GraduationCap className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No examinations match this view
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Connect your university Gmail in MCP &amp; Plugins to auto-fetch datesheets &amp; PDFs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredExams.map((ex) => {
            const countdown = getCountdownLabel(ex.dateStr);
            return (
              <div
                key={ex.id}
                className="relative bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs hover:shadow-md hover:border-teal-300 dark:hover:border-teal-500/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Badges Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        {ex.subject}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30">
                        {ex.type}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          countdown.isPast
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            : countdown.isUrgent
                              ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
                              : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {countdown.label}
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setActiveMenuId(activeMenuId === ex.id ? null : ex.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {activeMenuId === ex.id && (
                          <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 z-20 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                handleOpenEdit(ex);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                handleDeleteExam?.(ex.id);
                              }}
                              className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                      {cleanAcademicText(ex.title)}
                    </h3>
                  </div>

                  {/* Dense 3-Column Meta Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50/90 dark:bg-[#131C31] border border-slate-100 dark:border-slate-800 p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Date
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 mt-0.5 block truncate">
                        {ex.dateStr}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Time
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 mt-0.5 block truncate">
                        {ex.timeStr || '09:30 AM'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Hall / Room
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 mt-0.5 block truncate">
                        {ex.room || 'TBD'}
                      </span>
                    </div>
                  </div>

                  {ex.seatInfo && (
                    <p className="text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-500/10 px-3 py-1.5 rounded-xl">
                      Seat / Reporting: {ex.seatInfo}
                    </p>
                  )}

                  {ex.syllabus && (
                    <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Syllabus &amp; Instructions:{' '}
                      </span>
                      <span className="whitespace-pre-line">{cleanAcademicText(ex.syllabus)}</span>
                    </div>
                  )}
                </div>

                {/* Footer: Source & Datesheet PDF Download */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    Source: {ex.source === 'gmail' ? 'Gmail Auto-Sync' : ex.source === 'whatsapp' ? 'WhatsApp Group' : 'University Portal'}
                  </span>

                  {ex.attachmentUrl ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(ex.attachmentUrl, ex.attachmentName, false)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(ex.attachmentUrl, ex.attachmentName, true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100 dark:hover:bg-teal-500/25 px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        {ex.attachmentName || 'Download PDF'}
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <FileText className="w-3.5 h-3.5" /> No PDF attached
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Exam Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                {editingExamId ? 'Update Exam Schedule' : 'Schedule Examination'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. End-Semester Theory Exam — DBMS"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Subject</label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. CS201 DBMS"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Assessment Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ExamItem['type'])}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  >
                    <option value="Mid-semester">Mid-semester</option>
                    <option value="End-semester">End-semester</option>
                    <option value="Quiz">Quiz</option>
                    <option value="Practical">Practical</option>
                    <option value="Internal assessment">Internal assessment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Date</label>
                  <input
                    required
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    placeholder="YYYY-MM-DD"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Time</label>
                  <input
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    placeholder="09:30 AM"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Room / Hall</label>
                  <input
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="Room 138"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Seat / Reporting Info (Optional)</label>
                <input
                  value={seatInfo}
                  onChange={(e) => setSeatInfo(e.target.value)}
                  placeholder="e.g. Report 15 mins early with University ID Card"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Syllabus / Topics</label>
                <textarea
                  rows={2}
                  value={syllabus}
                  onChange={(e) => setSyllabus(e.target.value)}
                  placeholder="Modules 1-4, ER Diagrams, Normalization..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Attach Datesheet / Syllabus PDF (Optional)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => handlePdfUpload(e.target.files?.[0])}
                  className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold"
                />
                {uploadingPdf && <p className="text-xs text-teal-600 mt-1">Uploading...</p>}
                {attachmentName && (
                  <p className="text-xs text-emerald-600 mt-1">Attached: {attachmentName}</p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                >
                  {editingExamId ? 'Save Changes' : 'Save Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
