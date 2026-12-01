'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Bookmark,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Copy,
  Dice5,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ATLAS_ANIMATION_CATEGORIES,
  ATLAS_ANIMATIONS,
  AtlasAnimationDef,
  pickRandomAtlasAct,
} from '../../engine/atlasAnimations';
import type {
  BookmarkedCopilotItem,
  CopilotAttachment,
  CopilotMessage,
  ScheduledPromptTask,
} from '../../types/copilot.types';
import type { MochiAction } from '../../types/mochi.types';
import { useMochiConfig } from '../../hooks/useMochiConfig';
import { MochiCustomizationPanel } from './MochiCustomizationPanel';
import { academicsService } from '@/features/academics/services/academics.service';
import type {
  AssignmentItem,
  AttendanceSubject,
  CampusNotice,
  DayTimetable,
  DriveFile,
  ExamItem,
} from '@/features/academics/types/academics.types';
import type { TrackedQuestionEntry } from '@/features/dashboard/utils/activityTracker';

const AtlasCanvas = dynamic(
  () => import('./AtlasCanvas').then((m) => m.AtlasCanvas),
  { ssr: false },
);

const MochiCanvas = dynamic(
  () => import('./MochiCanvas').then((m) => m.MochiCanvas),
  { ssr: false },
);

export function ActsGalleryPanel({
  onTriggerAct,
  activeAction,
  actionTrigger,
}: {
  onTriggerAct: (actId: MochiAction) => void;
  activeAction: MochiAction;
  actionTrigger: number;
}) {
  const { config } = useMochiConfig();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [recentIds, setRecentIds] = useState<string[]>([]);

  const filtered = ATLAS_ANIMATIONS.filter((a) => {
    const matchCat = category === 'All' || a.cat === category;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q || a.name.toLowerCase().includes(q) || a.cat.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handlePlay = (act: AtlasAnimationDef) => {
    setRecentIds((prev) => [...prev.slice(-4), act.id]);
    onTriggerAct(act.id);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-5">
      <div className="rounded-3xl border border-purple-200/70 dark:border-purple-500/25 bg-white/95 dark:bg-[#0f1523] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>🎭</span> Atlas {ATLAS_ANIMATIONS.length}+ Choreographed Acts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap any act to preview live, or click Surprise Me — Atlas also picks acts randomly from your prompts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handlePlay(pickRandomAtlasAct(ATLAS_ANIMATIONS, recentIds))}
            className="inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Dice5 className="h-4 w-4" />
            <span>Surprise Act</span>
          </button>
        </div>

        <div className="h-56 w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-950/90">
          {config.persona !== 'mochi' ? (
            <AtlasCanvas
              config={config}
              activeAction={activeAction}
              actionTrigger={actionTrigger}
              className="h-full w-full"
              showActPill
            />
          ) : (
            <MochiCanvas
              config={config}
              activeAction={activeAction}
              actionTrigger={actionTrigger}
              className="h-full w-full"
            />
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${ATLAS_ANIMATIONS.length} animations (e.g. Backflip, Matrix, Purr, Supernova)...`}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ATLAS_ANIMATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat === 'All' ? `All (${ATLAS_ANIMATIONS.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {filtered.map((act, idx) => {
          const isCurrent = activeAction === act.id;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => handlePlay(act)}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition active:scale-98 cursor-pointer ${
                isCurrent
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-500/20 ring-1 ring-purple-500'
                  : 'border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] hover:border-purple-300 dark:hover:border-purple-400/50'
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-500/20 text-lg">
                {act.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {act.name}
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  #{idx + 1} · {act.cat}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CampusMindPanel({
  onAskAtlas,
}: {
  onAskAtlas: (prompt: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<AttendanceSubject[]>([]);
  const [notices, setNotices] = useState<CampusNotice[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [timetable, setTimetable] = useState<DayTimetable[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [att, nots, asgs, exs, tt] = await Promise.all([
        academicsService.getAttendance(),
        academicsService.getNotices(),
        academicsService.getAssignments(),
        academicsService.getExams(),
        academicsService.getTimetable('CSE', 1),
      ]);
      if (!active) return;
      setAttendance(att);
      setNotices(nots);
      setAssignments(asgs);
      setExams(exs);
      setTimetable(tt?.schedule || []);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const totalAttended = attendance.reduce((s, a) => s + (a.attended || 0), 0);
  const totalHeld = attendance.reduce((s, a) => s + (a.totalClasses || 0), 0);
  const avgPct =
    totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 100) : 100;
  const pendingAsg = assignments.filter((a) => a.status !== 'Submitted').length;

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Campus Mind Intelligence
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live telemetry aggregated directly from your Academics database records.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAtlas(
              `Give me a full academic briefing: attendance (${avgPct}%), ${pendingAsg} pending assignments, and ${exams.length} scheduled exams.`,
            )
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Run Full Atlas Audit</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'Attendance Avg',
                value: `${avgPct}%`,
                hint: avgPct >= 75 ? '75% Statutory Safe' : 'Below 75% warning',
                prompt: 'Calculate exact classes I can skip or must attend per subject for 75%.',
              },
              {
                label: 'Pending Work',
                value: `${pendingAsg}`,
                hint: 'Open assignments',
                prompt: 'Prioritize my open assignments by deadline and difficulty.',
              },
              {
                label: 'Exams Tracked',
                value: `${exams.length}`,
                hint: exams[0]?.subject || 'No upcoming exam',
                prompt: 'Build a concise revision plan for my upcoming exams.',
              },
              {
                label: 'Active Notices',
                value: `${notices.length}`,
                hint: 'Campus circulars',
                prompt: 'Summarize the latest campus notices and key deadlines.',
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => onAskAtlas(stat.prompt)}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-4 text-left hover:border-indigo-400 transition cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                  {stat.value}
                </p>
                <p className="mt-1 truncate text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {stat.hint} →
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-purple-600" />
                Timetable &amp; Attendance Health
              </h3>
              {attendance.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No subject attendance logged yet ({timetable.length} timetable days synced).
                </p>
              ) : (
                <div className="space-y-2">
                  {attendance.slice(0, 5).map((sub) => (
                    <div
                      key={sub.subject}
                      className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {sub.subject}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          (sub.attendancePct || 0) < 75
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {sub.attendancePct}% ({sub.attended}/{sub.totalClasses})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-600" />
                Recent Official Circulars
              </h3>
              {notices.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No notices returned yet. Sync your institutional email in Academics.
                </p>
              ) : (
                <div className="space-y-2">
                  {notices.slice(0, 4).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() =>
                        onAskAtlas(`Explain action items from notice: "${n.title}" — ${n.summary}`)
                      }
                      className="w-full text-left rounded-xl bg-slate-50 dark:bg-slate-900/80 px-3 py-2 hover:ring-1 hover:ring-purple-400 transition cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {n.category} · Ask Atlas →
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function MaterialsVaultPanel({
  onAskAtlas,
}: {
  onAskAtlas: (prompt: string) => void;
}) {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const list = await academicsService.getNotes('CSE', 1);
      if (active) {
        setFiles(list);
        setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = files.filter((f) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.subject.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-purple-600" /> Lecture Drive &amp; Study Vault
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fetched directly from your university Lecture Drive repository.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter notes & PYQs..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-purple-400 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-18 rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1523] p-8 text-center space-y-2">
          <BookOpen className="h-7 w-7 mx-auto text-slate-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No drive materials found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload lecture slides or past papers inside Academics → Lecture Drive to study with Atlas here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((file) => (
            <div
              key={file.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                    {file.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-purple-50 dark:bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:text-purple-200">
                    {file.category}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {file.subject} · {file.author} · {file.size}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    onAskAtlas(`Create revision flashcards and key takeaways for ${file.subject} (${file.name}).`)
                  }
                  className="text-xs font-semibold text-purple-600 dark:text-purple-300 hover:underline cursor-pointer"
                >
                  ✨ Quiz / Summarize with Atlas
                </button>
                {file.fileUrl && file.fileUrl !== '#' && (
                  <a
                    href={file.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BookmarksPanel({
  bookmarks,
  onRemove,
  onReask,
}: {
  bookmarks: BookmarkedCopilotItem[];
  onRemove: (id: string) => void;
  onReask: (question: string) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  return (
    <div className="max-w-3xl mx-auto py-4 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-purple-600" /> Saved Atlas Insights ({bookmarks.length})
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Bookmark any Atlas response during chat to save exam revision sheets and code solutions here.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1523] p-8 text-center space-y-2">
          <Bookmark className="h-7 w-7 mx-auto text-slate-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No bookmarks saved yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click &ldquo;Save&rdquo; on any Atlas AI answer in Orchestrator chat.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {item.question}
                </p>
                {item.actedLabel && (
                  <span className="shrink-0 rounded-full bg-purple-50 dark:bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:text-purple-200">
                    {item.actedLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-4 whitespace-pre-line">
                {item.answer}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                <span className="text-slate-400">
                  {new Date(item.savedAt).toLocaleString()}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(item.answer).catch(() => {});
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedId === item.id ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReask(item.question)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 bg-purple-600 text-white font-semibold cursor-pointer"
                  >
                    Re-ask →
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label="Delete bookmark"
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AtlasStudioInlinePanel({
  activeAction,
  actionTrigger,
}: {
  activeAction: MochiAction;
  actionTrigger: number;
}) {
  const { config, updateConfig, applyPreset, applyAtlasPreset, resetConfig } =
    useMochiConfig();

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-purple-600" /> Atlas &amp; Mochi 3D Studio
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Customize Atlas 3D Realistic Bot or Mochi-Puff Fur with real-time live shaders and persistent storage.
        </p>
      </div>

      <div className="h-64 sm:h-72 w-full overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-950/90">
        {config.persona !== 'mochi' ? (
          <AtlasCanvas
            config={config}
            activeAction={activeAction}
            actionTrigger={actionTrigger}
            className="h-full w-full"
            showActPill
          />
        ) : (
          <MochiCanvas
            config={config}
            activeAction={actionTrigger > 0 ? activeAction : 'idle'}
            actionTrigger={actionTrigger}
            className="h-full w-full"
            showHint
          />
        )}
      </div>

      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-5">
        <MochiCustomizationPanel
          config={config}
          onUpdate={updateConfig}
          onApplyPreset={applyPreset}
          onApplyAtlasPreset={applyAtlasPreset}
          onReset={resetConfig}
        />
      </div>
    </div>
  );
}

export function SearchThreadModal({
  isOpen,
  onClose,
  messages,
  history,
  bookmarks,
  onSelectQuery,
}: {
  isOpen: boolean;
  onClose: () => void;
  messages: CopilotMessage[];
  history: TrackedQuestionEntry[];
  bookmarks: BookmarkedCopilotItem[];
  onSelectQuery: (q: string) => void;
}) {
  const [query, setQuery] = useState('');
  if (!isOpen) return null;
  const q = query.trim().toLowerCase();
  const matchedMessages = messages.filter((m) => m.content.toLowerCase().includes(q));
  const matchedHistory = history.filter((h) => h.question.toLowerCase().includes(q));
  const matchedBookmarks = bookmarks.filter(
    (b) => b.question.toLowerCase().includes(q) || b.answer.toLowerCase().includes(q),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1523] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Search className="h-4 w-4 text-purple-600" /> Search Threads, History &amp; Bookmarks
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search messages, saved insights, or prompt logs..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-purple-400 focus:outline-none"
        />

        <div className="max-h-80 overflow-y-auto space-y-3 text-xs">
          {matchedMessages.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Current Thread ({matchedMessages.length})
              </p>
              {matchedMessages.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900/80 p-2.5 text-slate-700 dark:text-slate-200 line-clamp-2"
                >
                  <span className="font-bold mr-1">{m.role === 'user' ? 'You:' : 'Atlas:'}</span>
                  {m.content}
                </div>
              ))}
            </div>
          )}

          {matchedBookmarks.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Bookmarks ({matchedBookmarks.length})
              </p>
              {matchedBookmarks.slice(0, 5).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onSelectQuery(b.question);
                    onClose();
                  }}
                  className="w-full text-left rounded-xl bg-purple-50/70 dark:bg-purple-500/15 p-2.5 font-semibold text-purple-900 dark:text-purple-100 hover:brightness-105 cursor-pointer"
                >
                  {b.question}
                </button>
              ))}
            </div>
          )}

          {matchedHistory.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Prompt History ({matchedHistory.length})
              </p>
              {matchedHistory.slice(0, 6).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    onSelectQuery(h.question);
                    onClose();
                  }}
                  className="w-full text-left rounded-xl bg-slate-50 dark:bg-slate-900/80 p-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {h.question}
                </button>
              ))}
            </div>
          )}

          {matchedMessages.length === 0 &&
            matchedBookmarks.length === 0 &&
            matchedHistory.length === 0 && (
              <p className="py-6 text-center text-slate-400">No matching thread entries found.</p>
            )}
        </div>
      </div>
    </div>
  );
}

export function HelpGuideModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1523] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-purple-600" /> Atlas Copilot Guide
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 p-3.5 space-y-1">
            <p className="font-bold text-slate-900 dark:text-slate-100">✨ Interactive 3D Companion Gestures</p>
            <p>Click/Tap Atlas for a squishy bounce, Drag horizontally/vertically to orbit 3D angles, Rub continuously to pet &amp; trigger purring hearts, or Double-Click for a surprise act across 56+ animations.</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 p-3.5 space-y-1">
            <p className="font-bold text-slate-900 dark:text-slate-100">🎲 Prompt-Driven Random Acts</p>
            <p>Ask about code, attendance, exams, celebrations, jokes, or magic — Atlas automatically picks matching acts at random while thinking and answering.</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 p-3.5 space-y-1">
            <p className="font-bold text-slate-900 dark:text-slate-100">⚙️ Engine Choices &amp; Privacy</p>
            <p>Click the model pill in the top toolbar to switch between Northstar Auto Cascade, Gemini 2.5 Flash/Pro, Groq Llama/DeepSeek, Hugging Face, OpenAI, or Local Ollama.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MediaLibraryPanel({
  items,
  onAskAboutItem,
  onDeleteItem,
}: {
  items: CopilotAttachment[];
  onAskAboutItem: (item: CopilotAttachment) => void;
  onDeleteItem: (id: string) => void;
}) {
  return (
    <div className="max-w-4xl mx-auto py-4 space-y-5">
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white/95 dark:bg-[#0f1628] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              <span>Media &amp; Files Library</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Photos, videos, PDFs, and code files shared with Atlas across your workspace threads.
            </p>
          </div>
          <span className="rounded-full bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-700 dark:text-purple-200">
            {items.length} file{items.length === 1 ? '' : 's'}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-10 text-center space-y-2">
            <ImageIcon className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No media or files uploaded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Use the “+ Add Files &amp; Media” button or drag photos, videos, PDFs, or source files directly into Atlas to inspect them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-900/70 overflow-hidden flex flex-col justify-between"
              >
                <div className="p-3 space-y-2.5">
                  {item.kind === 'image' && item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                    />
                  ) : item.kind === 'video' && item.previewUrl ? (
                    <video
                      src={item.previewUrl}
                      controls
                      className="w-full h-32 object-cover rounded-xl bg-black border border-slate-800"
                    />
                  ) : (
                    <div className="h-24 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                        {item.kind === 'video' ? (
                          <Film className="w-4 h-4" />
                        ) : item.kind === 'code' ? (
                          <FileCode2 className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </span>
                      <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 line-clamp-3">
                        {item.extractedText || item.mimeType}
                      </p>
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {item.threadTitle || item.mimeType}
                    </p>
                  </div>
                </div>

                <div className="px-3 py-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 bg-white/80 dark:bg-slate-950/60">
                  <button
                    type="button"
                    onClick={() => onAskAboutItem(item)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Ask Atlas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ScheduledPromptsPanel({
  tasks,
  onAdd,
  onToggle,
  onDelete,
  onRunNow,
}: {
  tasks: ScheduledPromptTask[];
  onAdd: (task: Omit<ScheduledPromptTask, 'id' | 'enabled'>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onRunNow: (prompt: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [cadence, setCadence] = useState<ScheduledPromptTask['cadence']>('Daily');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    onAdd({ title: title.trim(), prompt: prompt.trim(), cadence });
    setTitle('');
    setPrompt('');
  };

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-5">
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white/95 dark:bg-[#0f1628] p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            <span>Scheduled &amp; Recurring Prompts</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Save recurring study routines, attendance alerts, or code audit workflows and launch them in one click.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Routine title (e.g. Morning Class Prep)"
              className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-purple-400"
            />
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as ScheduledPromptTask['cadence'])}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-purple-400"
            >
              <option value="Daily">Daily</option>
              <option value="Weekdays">Weekdays</option>
              <option value="Weekly">Weekly</option>
              <option value="Exam Prep">Exam Prep</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Prompt instruction for Atlas..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              disabled={!title.trim() || !prompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-purple-500 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Routine</span>
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-slate-900/70 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {task.title}
                  </span>
                  <span className="rounded-full bg-purple-50 dark:bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-200">
                    {task.cadence}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {task.prompt}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggle(task.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                    task.enabled
                      ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {task.enabled ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => onRunNow(task.prompt)}
                  className="inline-flex items-center gap-1 rounded-full bg-purple-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-purple-500 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Run</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

