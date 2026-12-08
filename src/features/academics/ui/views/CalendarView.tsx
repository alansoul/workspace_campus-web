'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileDown,
  FlaskConical,
  GraduationCap,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import { openOrDownloadAcademicFile } from '../../utils/academic-file.utils';

type CalendarCategory = 'All' | 'Exam' | 'Assignment' | 'Practical' | 'Event' | 'Class';

interface CalendarAgendaItem {
  id: string;
  title: string;
  category: Exclude<CalendarCategory, 'All'>;
  timeStr?: string;
  subtitle?: string;
  venue?: string;
  syllabus?: string;
  attachmentUrl?: string;
  attachmentName?: string;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const CATEGORY_STYLE: Record<
  Exclude<CalendarCategory, 'All'>,
  { chip: string; dot: string; pill: string; border: string }
> = {
  Exam: {
    chip: 'bg-rose-600 text-white',
    dot: 'bg-rose-500',
    pill: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
    border: 'border-l-rose-500',
  },
  Assignment: {
    chip: 'bg-indigo-600 text-white',
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
    border: 'border-l-indigo-500',
  },
  Practical: {
    chip: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
    border: 'border-l-emerald-500',
  },
  Event: {
    chip: 'bg-amber-600 text-white',
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    border: 'border-l-amber-500',
  },
  Class: {
    chip: 'bg-sky-600 text-white',
    dot: 'bg-sky-500',
    pill: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
    border: 'border-l-sky-500',
  },
};

function parseLooseDateParts(
  raw?: string | null,
  fallbackYear?: number,
): { year: number; month: number; day: number } | null {
  const s = (raw || '').trim();
  if (!s) return null;

  const iso = s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return { year: Number(iso[1]), month: Number(iso[2]) - 1, day: Number(iso[3]) };
  }

  const dmy = s.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (dmy) {
    return { year: Number(dmy[3]), month: Number(dmy[2]) - 1, day: Number(dmy[1]) };
  }

  const monNames: Record<string, number> = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    sept: 8,
    oct: 9,
    nov: 10,
    dec: 11,
  };
  const named = s.match(
    /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s,]*(20\d{2})?\b/i,
  );
  if (named) {
    const mKey = named[2].slice(0, 4).toLowerCase();
    const mIdx = monNames[mKey] ?? monNames[mKey.slice(0, 3)];
    if (mIdx !== undefined) {
      return {
        year: named[3] ? Number(named[3]) : fallbackYear || new Date().getFullYear(),
        month: mIdx,
        day: Number(named[1]),
      };
    }
  }

  const revNamed = s.match(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})[\s,]*(20\d{2})?\b/i,
  );
  if (revNamed) {
    const mKey = revNamed[1].slice(0, 4).toLowerCase();
    const mIdx = monNames[mKey] ?? monNames[mKey.slice(0, 3)];
    if (mIdx !== undefined) {
      return {
        year: revNamed[3] ? Number(revNamed[3]) : fallbackYear || new Date().getFullYear(),
        month: mIdx,
        day: Number(revNamed[2]),
      };
    }
  }

  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    return { year: dt.getFullYear(), month: dt.getMonth(), day: dt.getDate() };
  }
  return null;
}

export function CalendarView() {
  const { exams, assignments, practicals, events, timetable } =
    useAcademicsWorkspace();

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [categoryFilter, setCategoryFilter] = useState<CalendarCategory>('All');
  const [showWeeklyClasses, setShowWeeklyClasses] = useState(true);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const changeMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setSelectedDay(1);
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(now.getDate());
  };

  // Pre-compute agenda items per day of the active month cleanly
  const itemsByDay = useMemo(() => {
    const map = new Map<number, CalendarAgendaItem[]>();
    const add = (day: number, item: CalendarAgendaItem) => {
      if (day < 1 || day > daysInMonth) return;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return;
      const list = map.get(day) || [];
      list.push(item);
      map.set(day, list);
    };

    for (const ex of exams) {
      const p = parseLooseDateParts(ex.dateStr, viewYear);
      if (p && p.year === viewYear && p.month === viewMonth) {
        add(p.day, {
          id: `ex-${ex.id}`,
          title: ex.title,
          category: 'Exam',
          timeStr: ex.timeStr || '09:30 AM',
          subtitle: `${ex.subject} · ${ex.type}`,
          venue: ex.room,
          syllabus: ex.syllabus,
          attachmentUrl: ex.attachmentUrl,
          attachmentName: ex.attachmentName,
        });
      }
    }

    for (const asg of assignments) {
      const p = parseLooseDateParts(asg.dueDate, viewYear);
      if (p && p.year === viewYear && p.month === viewMonth) {
        add(p.day, {
          id: `asg-${asg.id}`,
          title: asg.title,
          category: 'Assignment',
          timeStr: 'Due Date',
          subtitle: `${asg.subject} · ${asg.priority} priority`,
          syllabus: asg.description,
          attachmentUrl: asg.attachmentUrl,
          attachmentName: asg.attachments?.[0],
        });
      }
    }

    for (const pr of practicals) {
      const p = parseLooseDateParts(pr.dueDateStr || pr.dueDate || pr.recordDueDate, viewYear);
      if (p && p.year === viewYear && p.month === viewMonth) {
        add(p.day, {
          id: `pr-${pr.id}`,
          title: pr.title,
          category: 'Practical',
          timeStr: pr.dueInDaysText || 'Lab Record',
          subtitle: pr.subject,
          venue: pr.labName || pr.labRoom,
          attachmentUrl: pr.attachmentUrl || pr.manualUrl,
          attachmentName: pr.attachmentName,
        });
      }
    }

    for (const evt of events) {
      const p = parseLooseDateParts(evt.dateTimeStr, viewYear);
      if (p && p.year === viewYear && p.month === viewMonth) {
        add(p.day, {
          id: `evt-${evt.id}`,
          title: evt.title,
          category: 'Event',
          timeStr: evt.dateTimeStr,
          subtitle: `${evt.category} · ${evt.organizer || 'Campus'}`,
          venue: evt.venue,
          syllabus: evt.description,
          attachmentUrl: evt.attachmentUrl,
          attachmentName: evt.attachmentName,
        });
      }
    }

    if (showWeeklyClasses || categoryFilter === 'Class') {
      for (let d = 1; d <= daysInMonth; d += 1) {
        const wd = FULL_WEEKDAYS[new Date(viewYear, viewMonth, d).getDay()];
        const dayObj = timetable.find((t) => t.day.toLowerCase() === wd.toLowerCase());
        if (dayObj && Array.isArray(dayObj.slots)) {
          for (const slot of dayObj.slots) {
            if (!slot.subjectName || /lunch|break/i.test(slot.subjectName)) continue;
            add(d, {
              id: `cls-${d}-${slot.id}`,
              title: slot.subjectName,
              category: 'Class',
              timeStr: `${slot.startTime} – ${slot.endTime}`,
              subtitle: `${slot.code} · ${slot.type} · ${slot.faculty}`,
              venue: slot.room,
            });
          }
        }
      }
    }

    return map;
  }, [
    exams,
    assignments,
    practicals,
    events,
    timetable,
    viewYear,
    viewMonth,
    daysInMonth,
    categoryFilter,
    showWeeklyClasses,
  ]);

  const selectedAgenda = itemsByDay.get(selectedDay) || [];
  const selectedDateObj = new Date(viewYear, viewMonth, selectedDay);
  const selectedDateTitle = selectedDateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  // Summary counts for month
  const monthCounts = useMemo(() => {
    let examCount = 0;
    let deadlineCount = 0;
    let eventCount = 0;
    for (const items of itemsByDay.values()) {
      for (const it of items) {
        if (it.category === 'Exam') examCount += 1;
        else if (it.category === 'Assignment' || it.category === 'Practical') deadlineCount += 1;
        else if (it.category === 'Event') eventCount += 1;
      }
    }
    return { examCount, deadlineCount, eventCount };
  }, [itemsByDay]);

  const handleOpenAttachment = async (url?: string, name?: string) => {
    if (!url) return;
    try {
      await openOrDownloadAcademicFile(url, name);
    } catch {
      toast.error('Unable to open attached PDF document.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Rich Banner */}
      <div className="rounded-3xl border border-emerald-200/70 dark:border-emerald-500/25 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-[#0D1F22] dark:via-[#0F1626] dark:to-[#0E1B2E] p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300 uppercase">
            <CalendarIcon className="w-3.5 h-3.5" /> Unified Academic Calendar
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Schedule, Exams, Deadlines &amp; Events
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Live synced across Gmail circulars, Timetable, Coursework and WhatsApp groups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-rose-200/70 dark:border-rose-500/30 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">
              Exams
            </span>
            <span className="font-extrabold text-rose-600 dark:text-rose-400 text-sm">
              {monthCounts.examCount}
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-indigo-200/70 dark:border-indigo-500/30 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">
              Deadlines
            </span>
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm">
              {monthCounts.deadlineCount}
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-amber-200/70 dark:border-amber-500/30 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-semibold uppercase">
              Events
            </span>
            <span className="font-extrabold text-amber-600 dark:text-amber-400 text-sm">
              {monthCounts.eventCount}
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Strip + Month Nav */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['All', 'Exam', 'Assignment', 'Practical', 'Event', 'Class'] as CalendarCategory[]).map(
            (cat) => {
              const active = categoryFilter === cat;
              const activeClass =
                cat === 'All'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : CATEGORY_STYLE[cat].chip;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                    active
                      ? activeClass
                      : 'bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat !== 'All' && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-white/90' : CATEGORY_STYLE[cat].dot
                      }`}
                    />
                  )}
                  {cat === 'All' ? 'All Items' : `${cat}s`}
                </button>
              );
            },
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showWeeklyClasses}
              onChange={(e) => setShowWeeklyClasses(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Show classes
          </label>
          <button
            type="button"
            onClick={jumpToToday}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      {/* Main Split: Rich Month Grid + Detailed Day Agenda Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Month Grid (8 cols) */}
        <div className="xl:col-span-8 bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => changeMonth(1)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {WEEKDAY_NAMES.map((wd) => (
              <div key={wd} className="py-1.5">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div
                key={`pad-${i}`}
                className="min-h-[76px] sm:min-h-[96px] rounded-2xl bg-slate-50/40 dark:bg-slate-900/20"
              />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
              const items = itemsByDay.get(dayNum) || [];
              const nonClassItems = items.filter((it) => it.category !== 'Class');
              const classCount = items.length - nonClassItems.length;
              const isSelected = selectedDay === dayNum;
              const isTodayCell =
                dayNum === today.getDate() &&
                viewMonth === today.getMonth() &&
                viewYear === today.getFullYear();

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedDay(dayNum)}
                  className={`min-h-[76px] sm:min-h-[96px] p-1.5 sm:p-2 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer overflow-hidden ${
                    isSelected
                      ? 'bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-500 ring-2 ring-emerald-500/30 shadow-xs'
                      : isTodayCell
                        ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-300 dark:border-sky-500/40'
                        : 'bg-white dark:bg-[#131C31] border-slate-200/70 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-extrabold px-1.5 py-0.5 rounded-lg ${
                        isTodayCell
                          ? 'bg-sky-600 text-white'
                          : isSelected
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {classCount > 0 && (
                      <span className="hidden sm:inline text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300">
                        {classCount} cls
                      </span>
                    )}
                  </div>

                  {/* Mini visual pills */}
                  <div className="space-y-1 w-full mt-1">
                    {nonClassItems.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className={`hidden sm:block truncate text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${CATEGORY_STYLE[item.category].pill}`}
                      >
                        {item.title}
                      </div>
                    ))}
                    <div className="flex sm:hidden flex-wrap gap-1 mt-1">
                      {items.slice(0, 4).map((item) => (
                        <span
                          key={item.id}
                          className={`w-1.5 h-1.5 rounded-full ${CATEGORY_STYLE[item.category].dot}`}
                        />
                      ))}
                    </div>
                    {nonClassItems.length > 2 && (
                      <span className="hidden sm:block text-[9px] font-bold text-slate-400">
                        +{nonClassItems.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky Day Agenda Inspector (4 cols) */}
        <div className="xl:col-span-4 bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Selected Day Agenda
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                {selectedDateTitle}
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
              {selectedAgenda.length}
            </span>
          </div>

          {selectedAgenda.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Clear schedule on this day
              </p>
              <p className="text-xs text-slate-400">
                Synced exams, assignment deadlines, events, and timetable slots will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {selectedAgenda.map((item) => {
                const style = CATEGORY_STYLE[item.category];
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 border-l-4 ${style.border} bg-slate-50/70 dark:bg-[#131C31] p-3.5 space-y-2`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.pill}`}
                      >
                        {item.category === 'Exam' && <GraduationCap className="w-3 h-3" />}
                        {item.category === 'Practical' && <FlaskConical className="w-3 h-3" />}
                        {item.category === 'Assignment' && <BookOpen className="w-3 h-3" />}
                        {item.category}
                      </span>
                      {item.timeStr && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <Clock className="w-3 h-3" /> {item.timeStr}
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      {item.subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.subtitle}
                        </p>
                      )}
                    </div>

                    {item.venue && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        {item.venue}
                      </p>
                    )}

                    {item.syllabus && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.syllabus}
                      </p>
                    )}

                    {item.attachmentUrl && (
                      <button
                        type="button"
                        onClick={() => handleOpenAttachment(item.attachmentUrl, item.attachmentName)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        {item.attachmentName || 'Download PDF'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
