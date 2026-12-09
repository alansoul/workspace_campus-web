'use client';

import React, { useState } from 'react';
import { CAMPUS_TIMETABLES_REGISTRY } from '../../data/academics.data';
import type { DayTimetable, SubjectItem } from '../../types/academics.types';
import type { BranchCode } from '../../hooks/useAcademicsWorkspace';
import { axiosInstance } from '@/lib/api';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTimetable: (data: {
    institution: string;
    branch: BranchCode;
    semester: number;
    batch?: string;
    roomNo: string;
    effectiveDate: string;
    timetable: DayTimetable[];
    subjects: SubjectItem[];
  }) => void;
  currentBranch: BranchCode;
  currentSemester: number;
  currentBatch?: string;
}

interface RawParsedSlot {
  id?: string;
  subjectName?: string;
  subject?: string;
  code?: string;
  type?: DayTimetable['slots'][number]['type'];
  startTime?: string;
  endTime?: string;
  room?: string;
  faculty?: string;
}

interface RawParsedDay {
  day: string;
  dateStr?: string;
  slots?: RawParsedSlot[];
}

interface RawOcrResponse {
  success?: boolean;
  modelUsed?: string;
  data?: {
    institution?: string;
    roomNo?: string;
    effectiveDate?: string;
    timetable?: RawParsedDay[];
    subjects?: SubjectItem[];
  };
  timetable?: RawParsedDay[];
  institution?: string;
  roomNo?: string;
  effectiveDate?: string;
  subjects?: SubjectItem[];
  error?: string;
}

/**
 * Fallback subject derivation if AI returns schedule slots without the legend summary
 */
function deriveSubjectsFromTimetable(timetable: DayTimetable[]): SubjectItem[] {
  const map = new Map<string, { faculty: string; code: string; count: number }>();

  timetable.forEach((day) => {
    (day.slots || []).forEach((slot) => {
      const name = slot.subjectName.trim();
      if (!name) return;
      const existing = map.get(name) || {
        faculty: slot.faculty || 'Faculty',
        code: slot.code || 'AC101',
        count: 0,
      };
      existing.count += 1;
      map.set(name, existing);
    });
  });

  return Array.from(map.entries()).map(([name, meta], idx) => ({
    id: `sub-${idx + 1}`,
    name,
    code: meta.code,
    faculty: meta.faculty,
    classesPerWeek: meta.count,
    credits: meta.count >= 4 ? 4 : meta.count >= 2 ? 2 : 1,
    assignmentsCount: 2,
    filesCount: 3,
    unitsCompleted: 1,
    totalUnits: 4,
    attendancePct: 85,
  }));
}

function inferBranchFromFilename(fileName: string): BranchCode | null {
  const upper = fileName.toUpperCase();
  if (/\b(AIML|AI[\s_-]*ML)\b/.test(upper)) return 'AIML';
  if (/\b(DSAI|DS[\s_-]*AI)\b/.test(upper)) return 'DSAI';
  if (/\bECE\b/.test(upper)) return 'ECE';
  if (/\bMECH\b/.test(upper)) return 'MECH';
  if (/\bCSE\b/.test(upper)) return 'CSE';
  return null;
}

export function AdminTimetableUploadModal({
  isOpen,
  onClose,
  onApplyTimetable,
  currentBranch,
  currentSemester,
  currentBatch = 'All',
}: ModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<'CSE_1' | 'ECE_1' | 'CUSTOM'>(
    currentBranch === 'ECE' ? 'ECE_1' : 'CSE_1'
  );
  const [branchOverride, setBranchOverride] = useState<BranchCode | null>(null);
  const [semesterOverride, setSemesterOverride] = useState<number | null>(null);
  const [batchOverride, setBatchOverride] = useState<string | null>(null);
  const targetBranch = branchOverride ?? currentBranch;
  const targetSemester = semesterOverride ?? currentSemester;
  const targetBatch = batchOverride ?? (currentBatch || 'All');
  const setTargetBranch = setBranchOverride;
  const setTargetSemester = setSemesterOverride;
  const setTargetBatch = setBatchOverride;
  const [selectedFileName, setSelectedFileName] = useState('');
  const [customParsedData, setCustomParsedData] = useState<{
    institution?: string;
    roomNo?: string;
    effectiveDate?: string;
    timetable: DayTimetable[];
    subjects: SubjectItem[];
  } | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const detected = inferBranchFromFilename(file.name);
    const activeBranch = detected || targetBranch;
    if (detected) {
      setTargetBranch(detected);
    }

    setSelectedFileName(file.name);
    setIsParsing(true);
    setErrorMessage(null);
    setStatusMessage(`Sending ${file.name} to Gemini AI Vision OCR...`);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = reader.result as string;

        try {
          const { data } = await axiosInstance.post<RawOcrResponse>(
            '/university/timetable/parse-document',
            {
              fileBase64: base64Data,
              mimeType: file.type || 'application/pdf',
              branch: activeBranch,
              semester: targetSemester,
              batch: targetBatch || 'All',
            },
          );

          if (data.success) {
            const parsed = data.data || data;
            const rawTimetable = parsed.timetable || [];

            if (Array.isArray(rawTimetable) && rawTimetable.length > 0) {
              const formattedTimetable: DayTimetable[] = rawTimetable.map(
                (d: RawParsedDay, dayIdx: number) => ({
                  day: d.day,
                  dateStr: d.dateStr || `Day ${dayIdx + 1}`,
                  isToday: false,
                  classCount: d.slots?.length || 0,
                  slots: (d.slots || []).map((s: RawParsedSlot, slotIdx: number) => ({
                    id: s.id || `slot-${dayIdx}-${slotIdx}`,
                    subjectName: s.subjectName || s.subject || 'Class',
                    code: s.code || 'AC101',
                    type: s.type || 'Theory',
                    startTime: s.startTime || '09:00',
                    endTime: s.endTime || '09:55',
                    room: s.room || parsed.roomNo || 'Room 138',
                    faculty: s.faculty || 'Faculty',
                    isToday: false,
                  })),
                }),
              );

              const derivedSubjects =
                parsed.subjects && parsed.subjects.length > 0
                  ? parsed.subjects
                  : deriveSubjectsFromTimetable(formattedTimetable);

              setCustomParsedData({
                institution: parsed.institution || 'Dr. SPM IIIT Naya Raipur',
                roomNo: parsed.roomNo || 'Room 138',
                effectiveDate: parsed.effectiveDate || '24/08/2026',
                timetable: formattedTimetable,
                subjects: derivedSubjects,
              });

              setSelectedPreset('CUSTOM');
              setStatusMessage(
                `✓ Extracted ${formattedTimetable.length} days and ${derivedSubjects.length} courses for ${activeBranch} · Sem ${targetSemester}${data.modelUsed ? ` (${data.modelUsed})` : ''}!`,
              );
              setIsParsing(false);
              return;
            }
          }

          // If AI extraction failed, show the specific server error
          setErrorMessage(data.error || 'Server failed to extract timetable.');
          setIsParsing(false);
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string; error?: string } } };
          const serverMsg =
            axiosErr?.response?.data?.error ||
            axiosErr?.response?.data?.message ||
            (err instanceof Error
              ? err.message
              : 'Network connection error while connecting to campus-api.');
          setErrorMessage(
            serverMsg.includes('is not valid JSON')
              ? 'AI Vision could not read a clear timetable grid from this image/PDF. Try a clearer image or PDF.'
              : serverMsg,
          );
          setIsParsing(false);
        }
      };
    } catch {
      setIsParsing(false);
      setErrorMessage('Could not read file from device.');
    }
  };
  

  const handleApply = () => {
    if (selectedPreset === 'CUSTOM' && customParsedData) {
      onApplyTimetable({
        institution: customParsedData.institution || 'Dr. SPM IIIT Naya Raipur',
        branch: targetBranch,
        semester: targetSemester,
        batch: targetBatch || 'All',
        roomNo: customParsedData.roomNo || 'Room 138',
        effectiveDate: customParsedData.effectiveDate || '24/08/2026',
        timetable: customParsedData.timetable,
        subjects: customParsedData.subjects,
      });
      onClose();
      return;
    }

    const config = CAMPUS_TIMETABLES_REGISTRY[selectedPreset === 'ECE_1' ? 'ECE_1' : 'CSE_1'];
    const branch: BranchCode = selectedPreset.startsWith('ECE') ? 'ECE' : 'CSE';

    onApplyTimetable({
      institution: config.institution,
      branch,
      semester: targetSemester,
      batch: targetBatch || 'All',
      roomNo: config.roomNo,
      effectiveDate: config.effectiveDate,
      timetable: config.timetable,
      subjects: config.subjects,
    });

    onClose();
  };

  const activePresetData =
    selectedPreset === 'CUSTOM' && customParsedData
      ? {
          roomNo: customParsedData.roomNo || 'Room 138',
          effectiveDate: customParsedData.effectiveDate || '24/08/2026',
          timetable: customParsedData.timetable,
          subjects: customParsedData.subjects,
        }
      : CAMPUS_TIMETABLES_REGISTRY[selectedPreset === 'ECE_1' ? 'ECE_1' : 'CSE_1'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0F1626] w-full max-w-2xl rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded">
                Gemini AI Vision OCR
              </span>
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                Import &amp; Sync College Timetable
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Target Scope:{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {targetBranch} · Semester {targetSemester} · {targetBatch}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 pt-2">
          {/* Target Branch / Semester / Batch */}
          <div className="grid grid-cols-3 gap-2">
            <select
              value={targetBranch}
              onChange={(e) => setTargetBranch(e.target.value as BranchCode)}
              aria-label="Target branch"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-hidden cursor-pointer"
            >
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="AIML">AIML</option>
              <option value="DSAI">DSAI</option>
              <option value="MECH">MECH</option>
            </select>
            <select
              value={targetSemester}
              onChange={(e) => setTargetSemester(Number(e.target.value))}
              aria-label="Target semester"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-hidden cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Sem {s}
                </option>
              ))}
            </select>
            <select
              value={targetBatch}
              onChange={(e) => setTargetBatch(e.target.value)}
              aria-label="Target batch"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-hidden cursor-pointer"
            >
              <option value="All">All Batches</option>
              <option value="Batch A">Batch A</option>
              <option value="Batch B">Batch B</option>
              <option value="Lab B1">Lab B1</option>
              <option value="Lab B2">Lab B2</option>
            </select>
          </div>

          {/* Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Verified Institution Presets:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset('CSE_1');
                  setCustomParsedData(null);
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  selectedPreset === 'CSE_1'
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-100 ring-2 ring-indigo-200 dark:ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">B.Tech Sem 1 — CSE</span>
                  <span className="text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-semibold">
                    Room 138
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  Dr. SPM IIIT Naya Raipur · Autumn 2026-27
                </p>
                <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-medium mt-1">
                  10 Subjects (Dr. Mithilesh, Dr. Ruhul, Dr. Manoj)
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedPreset('ECE_1');
                  setCustomParsedData(null);
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  selectedPreset === 'ECE_1'
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-100 ring-2 ring-indigo-200 dark:ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">B.Tech Sem 1 — ECE</span>
                  <span className="text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-semibold">
                    Room 122
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  Dr. SPM IIIT Naya Raipur · Autumn 2026-27
                </p>
                <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-medium mt-1">
                  10 Subjects (Dr. Ramakrishna, Dr. Maifuz, Dr. M K Rao)
                </p>
              </button>
            </div>
          </div>

          {/* Dynamic AI File Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Upload Official PDF / Timetable Image (Dynamic AI Sync):
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const droppedFile = e.dataTransfer?.files?.[0];
                if (!droppedFile) return;
                const input = document.getElementById('timetable-ai-upload') as HTMLInputElement | null;
                if (input && typeof DataTransfer !== 'undefined') {
                  const dt = new DataTransfer();
                  dt.items.add(droppedFile);
                  input.files = dt.files;
                }
                handleFileUpload({
                  target: { files: [droppedFile] },
                } as unknown as React.ChangeEvent<HTMLInputElement>);
              }}
              className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-2xl p-4 text-center cursor-pointer transition bg-slate-50/50 dark:bg-[#131C31]"
            >
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg"
                onChange={handleFileUpload}
                className="hidden"
                id="timetable-ai-upload"
              />
              <label htmlFor="timetable-ai-upload" className="cursor-pointer block space-y-1">
                <span className="text-2xl block">📄</span>
                {selectedFileName ? (
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">
                    {selectedFileName}
                  </span>
                ) : (
                  <span className="text-xs text-slate-600 dark:text-slate-300 block">
                    Click to select your timetable PDF from device
                  </span>
                )}
                <span className="text-[10px] text-slate-400 block">
                  Gemini extracts full periods, faculty mappings, and room allocations automatically
                </span>
              </label>
            </div>

            {isParsing && (
              <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 animate-pulse font-medium mt-2">
                <span className="animate-spin inline-block">🔄</span>
                <span>{statusMessage}</span>
              </div>
            )}

            {statusMessage && !isParsing && !errorMessage && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-2">
                {statusMessage}
              </p>
            )}

            {errorMessage && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-2">
                ⚠️ {errorMessage}
              </p>
            )}
          </div>

          {/* Live Preview */}
          <div className="bg-slate-50 dark:bg-[#131C31] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                Preview: {activePresetData.roomNo} (w.e.f. {activePresetData.effectiveDate})
              </span>
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                {activePresetData.timetable.length} Active Days · {activePresetData.subjects.length} Courses
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300 max-h-28 overflow-y-auto pr-1">
              {activePresetData.subjects.slice(0, 10).map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white dark:bg-[#0F1626] p-1.5 rounded-lg border border-slate-100 dark:border-slate-800 truncate shadow-2xs"
                >
                  <span className="font-bold text-slate-900 dark:text-white">{sub.name}</span>
                  <span className="block text-slate-400 text-[10px]">
                    {sub.faculty} ({sub.classesPerWeek} classes/wk)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isParsing}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isParsing}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              Deploy Timetable to Campus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}