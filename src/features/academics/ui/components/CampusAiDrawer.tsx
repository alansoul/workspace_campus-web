'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Icons } from '../AcademicsIcons';
import {
  AiChatMessage,
  StudentProfile,
  GeminiModelId,
  GeminiThinkingLevel,
  GeminiModelConfig,
  DayTimetable,
  AssignmentItem,
  CampusNotice,
  PracticalExperiment,
  ExamItem,
  AttendanceSubject,
  CampusEvent,
  AcademicTask,
  DriveFile,
} from '../../types/academics.types';
import { axiosInstance } from '@/lib/api';
import { MarkdownRenderer } from './MarkdownRenderer';

type EventWithMeta = CampusEvent & {
  registeredCount?: number;
  attendees?: unknown[];
};



interface CampusAiDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  profile: StudentProfile;
  timetable?: DayTimetable[];
  assignments?: AssignmentItem[];
  notices?: CampusNotice[];
  practicals?: PracticalExperiment[];
  exams?: ExamItem[];
  attendance?: AttendanceSubject[];
  events?: CampusEvent[];
  tasks?: AcademicTask[];
  driveFiles?: DriveFile[];
  activeTab?: string;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

const GEMINI_MODELS: GeminiModelConfig[] = [
  {
    id: '2.5-flash',
    name: 'Gemini 2.5 Flash',
    badge: 'Flash',
    description: 'Fast & accurate campus help',
    apiModel: 'gemini-2.5-flash',
  },
  {
    id: '2.5-flash-lite',
    name: 'Gemini 2.5 Flash-Lite',
    badge: 'Lite',
    description: 'Fastest everyday answers',
    apiModel: 'gemini-2.5-flash-lite',
  },
  {
    id: '2.0-flash',
    name: 'Gemini 2.0 Flash',
    badge: 'Stable',
    description: 'Reliable structured fallback',
    apiModel: 'gemini-2.0-flash',
  },
  {
    id: '2.5-pro',
    name: 'Gemini 2.5 Pro',
    badge: 'Pro',
    description: 'Deep reasoning & analysis',
    apiModel: 'gemini-2.5-pro',
  },
];

const THINKING_LEVELS: { id: GeminiThinkingLevel; label: string; desc: string }[] = [
  { id: 'low', label: 'Low', desc: 'Quick and efficient' },
  { id: 'medium', label: 'Medium', desc: 'Balanced depth' },
  { id: 'high', label: 'High', desc: 'Extra thorough' },
];

export function CampusAiDrawer({
  isOpen,
  onToggle,
  profile,
  timetable = [],
  assignments = [],
  notices = [],
  practicals = [],
  exams = [],
  attendance = [],
  events = [],
  tasks = [],
  driveFiles = [],
  activeTab = 'dashboard',
  initialPrompt,
  onClearInitialPrompt,
}: CampusAiDrawerProps) {
  const [selectedModelId, setSelectedModelId] = useState<GeminiModelId>('2.5-flash');
  const [thinkingLevel, setThinkingLevel] = useState<GeminiThinkingLevel>('low');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThinkingFlyoutOpen, setIsThinkingFlyoutOpen] = useState(false);

  // Settings & Custom API Key State (Tab Session Storage Only, Never Persisted in LocalStorage)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage?.getItem('northstar_atlas_session_key') || '';
    }
    return '';
  });
  const [apiKeyInput, setApiKeyInput] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage?.getItem('northstar_atlas_session_key') || '';
    }
    return '';
  });
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  // Security Purge: Automatically erase any exposed Gemini key from browser Local Storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user_gemini_api_key');
    }
  }, []);

  // Screen Reading Context Toggle
  const [readPageContext, setReadPageContext] = useState(true);

  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'assistant',
      text: `Hello ${profile.name}! I am your Campus AI Copilot for ${profile.collegeName}. Ready to assist with ${profile.branch} coursework and exams.`,
      timestamp: 'Just now',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeModel = GEMINI_MODELS.find((m) => m.id === selectedModelId) || GEMINI_MODELS[0];

  // Dynamically update initial greeting once real student profile & university name load
  useEffect(() => {
    if (!profile?.name && !profile?.collegeName) return;

    const timer = setTimeout(() => {
      setMessages((prev) => {
        // Only refresh initial greeting if user has not started a conversation yet
        if (prev.length <= 1) {
          return [
            {
              id: 'msg-1',
              sender: 'assistant',
              text: `Hello ${profile.name || 'Student'}! I am your Campus AI Copilot for ${profile.collegeName || 'your University'}. Ready to assist with ${profile.branch || 'Academic'} coursework and exams.`,
              timestamp: 'Just now',
            },
          ];
        }
        return prev;
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [profile?.name, profile?.collegeName, profile?.branch]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
        setIsThinkingFlyoutOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (initialPrompt) {
      const timer = setTimeout(() => {
        setInputText(initialPrompt);
        onClearInitialPrompt?.();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [initialPrompt, onClearInitialPrompt]);

  useEffect(() => {
    if (isOpen && typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Real API Key Validator: Pings Google Gemini through backend
  const handleTestApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setTestResult({ valid: false, message: 'Please enter an API key to test.' });
      return;
    }

    setIsTestingKey(true);
    setTestResult(null);

    try {
      const { data: res } = await axiosInstance.post<{
        valid: boolean;
        status: number;
        message: string;
      }>(
        '/ai/validate-key',
        { apiKey: apiKeyInput.trim() },
        { timeout: 15000 },
      );

      setTestResult({
        valid: res.valid,
        message: res.message,
      });

      // Session-only save so it works across routes in the open tab without persisting to disk
      if (res.valid) {
        const clean = apiKeyInput.trim();
        setCustomApiKey(clean);
        if (typeof window !== 'undefined') {
          window.sessionStorage?.setItem('northstar_atlas_session_key', clean);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification failed.';
      setTestResult({ valid: false, message: `Error: ${msg}` });
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = apiKeyInput.trim();
    setCustomApiKey(clean);
    if (typeof window !== 'undefined') {
      if (clean) {
        window.sessionStorage?.setItem('northstar_atlas_session_key', clean);
      } else {
        window.sessionStorage?.removeItem('northstar_atlas_session_key');
      }
    }
    setIsSettingsOpen(false);
  };

  const handleClearApiKey = () => {
    setCustomApiKey('');
    setApiKeyInput('');
    setTestResult(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user_gemini_api_key');
      window.sessionStorage?.removeItem('northstar_atlas_session_key');
    }
  };

  // Extracts live multi-module workspace data while strictly redacting PII
  const generatePageContextString = (): string => {
    if (!readPageContext) return '';

    // 1. Strict Privacy Shield: If viewing profile, never leak roll number or email
    if (activeTab === 'profile') {
      return `
=== ACTIVE SCREEN CONTEXT ===
Screen Tab: PROFILE
[PRIVACY RESTRICTION: The student is viewing their private profile. All contact emails, phone numbers, and credentials are strictly private and hidden.]
`;
    }

    const now = new Date();
    const liveTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const liveDateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    // Scrub any email pattern found anywhere in screen text
    const scrubEmails = (text: string) =>
      text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi, '[PROTECTED_EMAIL]');

    const liveNowStr = new Intl.DateTimeFormat('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(new Date());

    // 1. Timetable: Today & Weekly
    const todaySchedule = timetable.find((d) => d.isToday) || timetable[0];
    const todaySlotsSummary = todaySchedule?.slots?.length
      ? todaySchedule.slots
          .map(
            (s, idx) =>
              `Period ${idx + 1} [${s.startTime} – ${s.endTime}]: ${s.subjectName} (${s.code}) | Room: ${s.room} | Faculty: ${s.faculty}`,
          )
          .join('\n')
      : 'No scheduled classes today';

    const fullWeekSummary = timetable.length
      ? timetable
          .map((d) => `${d.day} (${d.slots.length} periods): ${d.slots.map((s) => s.subjectName).join(', ')}`)
          .join('\n')
      : 'No weekly schedule available';

    // 2. Attendance Analytics
    const attendanceSummary = attendance.length
      ? attendance
          .map(
            (a) =>
              `- ${a.subject}: ${a.attendancePct}% (${a.attended}/${a.totalClasses} classes attended) ${a.isWarning ? '⚠️ [BELOW 75%]' : '✅ [ON TRACK]'}`,
          )
          .join('\n')
      : 'No attendance records logged';

    // 3. Practicals & Labs
    const practicalsSummary = practicals.length
      ? practicals
          .map(
            (p) =>
              `- [${p.subject}] "${p.title}" | Lab: ${p.labName || p.labRoom || 'Main Lab'} | Faculty: ${p.faculty} | Due: ${p.dueInDaysText || 'Soon'} | Status: ${p.completed ? 'Completed' : 'Pending'}`,
          )
          .join('\n')
      : 'No practical experiments listed';

    // 4. Exams Schedule
    const examsSummary = exams.length
      ? exams
          .map(
            (e) =>
              `- [${e.subject}] "${e.title}" (${e.type}) | Date: ${e.dateStr} at ${e.timeStr || 'TBD'} | Room: ${e.room || 'TBD'} | Syllabus: ${e.syllabus || 'See departmental syllabus'}`,
          )
          .join('\n')
      : 'No examinations scheduled';

    // 5. Assignments & Coursework
    const assignmentsSummary = assignments.length
      ? assignments
          .map((a) => `- ${a.title} [${a.subject}] | Status: ${a.status} | Priority: ${a.priority} | Due: ${a.dueDate}`)
          .join('\n')
      : 'No pending coursework';

    // 6. Lecture Drive Files & Notes
    const driveSummary = driveFiles.length
      ? driveFiles
          .slice(0, 10)
          .map((f) => `- [${f.category}] ${f.name} (${f.subject}) | Size: ${f.size} | Uploaded: ${f.uploadDate}`)
          .join('\n')
      : 'No drive materials uploaded';

    // 7. Campus Events & Hackathons
    const eventsSummary = events.length
      ? events
          .map((ev) => {
            const item = ev as EventWithMeta;
            const rsvpCount =
              item.registeredCount ?? (Array.isArray(item.attendees) ? item.attendees.length : 0);
            return `- [${item.category}] "${item.title}" | When: ${item.dateTimeStr} | Venue: ${item.venue} | RSVPs: ${rsvpCount}`;
          })
          .join('\n')
      : 'No upcoming campus events';

    // 8. Academic Tasks & To-Dos
    const tasksSummary = tasks.length
      ? tasks
          .map(
            (t) =>
              `- [${t.priority} Priority] ${t.title} (${t.category}) | Status: ${t.completed ? 'Completed' : 'Pending'} | Due: ${t.dueDateText || 'Soon'}`,
          )
          .join('\n')
      : 'No personal tasks added';

    // 9. Notices & Circulars (kept compact so context never exceeds validation limits)
    const noticesSummary = notices.length
      ? notices
          .slice(0, 6)
          .map(
            (n) =>
              `- [${n.category}] ${n.title} (${n.dateStr}): ${(n.summary || '').slice(0, 220)}`,
          )
          .join('\n')
      : 'No active notices';

    const rawContext = `
=== LIVE CLOCK ===
Time: ${liveTimeStr}
Date: ${liveDateStr}

=== ACTIVE SCREEN CONTEXT ===
Active Tab: ${activeTab.toUpperCase()}
Student: ${profile.name} (${profile.branch}, Sem ${profile.semester})
=== TODAY'S LIVE DATE & SCREEN ===
Current Time (IST): ${liveNowStr}
Active Section on Screen: ${activeTab}
Student Branch & Semester: ${profile.branch} · Semester ${profile.semester}
Institution: ${profile.collegeName}

=== TODAY'S TIMETABLE ===
${todaySlotsSummary}

=== WEEKLY TIMETABLE ===
${fullWeekSummary}

=== ATTENDANCE TRACKER ===
${attendanceSummary}

=== PRACTICALS & LAB EXPERIMENTS ===
${practicalsSummary}

=== EXAM SCHEDULES ===
${examsSummary}

=== COURSEWORK ASSIGNMENTS ===
${assignmentsSummary}

=== LECTURE DRIVE MATERIALS ===
${driveSummary}

=== CAMPUS EVENTS & WORKSHOPS ===
${eventsSummary}

=== ACADEMIC TASKS / TO-DO ===
${tasksSummary}

=== CAMPUS NOTICES & CIRCULARS ===
${noticesSummary}
`;

    return scrubEmails(rawContext).slice(0, 14000);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    const now = new Date();
    const timeFormatted = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const userMsg: AiChatMessage = {
      id: `usr-${messages.length + 1}`,
      sender: 'user',
      text,
      timestamp: timeFormatted,
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputText('');
    setIsTyping(true);

    try {
      const pageContext = generatePageContextString();

      const { data: res } = await axiosInstance.post<{
        success: boolean;
        reply: string;
      }>('/ai/chat', {
        model: activeModel.apiModel,
        modelName: activeModel.name,
        thinkingLevel,
        userApiKey: customApiKey || undefined,
        pageContext: pageContext || undefined,
        messages: newHistory.map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
      });

      const aiMsg: AiChatMessage = {
        id: `ai-${newHistory.length + 1}`,
        sender: 'assistant',
        text: res.reply || 'No response returned from the model.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Check your backend Gemini configuration.';
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${newHistory.length + 1}`,
          sender: 'assistant',
          text: `⚠️ AI Engine Error: ${errorMsg}\n\nClick the ⚙️ settings icon to verify your Google Gemini API Key.`,
          timestamp: 'Now',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* 1. Floating Animated Side Trigger Button (Right Edge) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          title="Open Atlas Academic AI Copilot"
          className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-linear-to-l from-indigo-700 via-purple-600 to-blue-600 text-white pl-4 pr-3 py-3.5 rounded-l-2xl shadow-xl shadow-indigo-500/25 border-l-2 border-y-2 border-purple-400/50 hover:pl-5 transition-all flex items-center gap-2 group cursor-pointer"
        >
          <Icons.Sparkles className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform" />
          <span className="text-xs font-bold tracking-wide [writing-mode:vertical-rl] rotate-180">
            Atlas AI
          </span>
        </button>
      )}

      {/* 2. Slide-over AI Copilot Drawer */}
      <div
        className={`fixed inset-y-0 right-0 w-full sm:w-110 bg-white dark:bg-[#0D1322] shadow-2xl border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-900 dark:bg-[#070B14] text-white relative">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-linear-to-tr from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center text-white shadow-xs">
              <Icons.Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm tracking-tight">Atlas AI</h3>

                {/* Gemini Model Dropdown Selector */}
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(!isMenuOpen);
                      setIsThinkingFlyoutOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-medium transition cursor-pointer"
                  >
                    <span>{activeModel.badge}</span>
                    <span className="text-[10px] text-slate-400">▾</span>
                  </button>

                  {/* Google Gemini Popup Menu */}
                  {isMenuOpen && (
                    <div className="absolute left-0 top-full mt-2 w-56 rounded-2xl bg-[#1e1f20] border border-slate-700/80 shadow-2xl z-50 py-2 animate-in fade-in zoom-in-95 duration-100 select-none">
                      {GEMINI_MODELS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedModelId(item.id);
                            setIsMenuOpen(false);
                            setIsThinkingFlyoutOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-slate-800/80 transition flex items-start gap-2.5 cursor-pointer"
                        >
                          <span className="w-4 text-xs text-indigo-400 pt-0.5 font-bold">
                            {selectedModelId === item.id ? '✓' : ''}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-slate-100 leading-tight">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      ))}

                      {/* Thinking Level Menu Item */}
                      <div className="relative pt-1 border-t border-slate-800 mt-1">
                        <button
                          type="button"
                          onClick={() => setIsThinkingFlyoutOpen(!isThinkingFlyoutOpen)}
                          className="w-full text-left px-3.5 py-2 hover:bg-slate-800/80 transition flex items-center justify-between text-xs text-slate-200 cursor-pointer"
                        >
                          <span className="pl-6.5 font-medium">Thinking level</span>
                          <span className="text-slate-400 text-xs">▸</span>
                        </button>

                        {/* Thinking Level Submenu Flyout */}
                        {isThinkingFlyoutOpen && (
                          <div className="absolute left-full -top-1 ml-1 w-48 rounded-2xl bg-[#1e1f20] border border-slate-700/80 shadow-2xl py-2 z-50 animate-in fade-in duration-100">
                            {THINKING_LEVELS.map((level) => (
                              <button
                                key={level.id}
                                type="button"
                                onClick={() => {
                                  setThinkingLevel(level.id);
                                  setIsThinkingFlyoutOpen(false);
                                  setIsMenuOpen(false);
                                }}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-800/80 transition flex items-start gap-2 cursor-pointer"
                              >
                                <span className="w-3 text-xs text-indigo-400 font-bold">
                                  {thinkingLevel === level.id ? '✓' : ''}
                                </span>
                                <div>
                                  <p className="text-xs font-semibold text-slate-100 leading-tight">
                                    {level.label}
                                  </p>
                                  <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                    {level.desc}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 truncate max-w-55">
                {profile.branch} · Sem {profile.semester}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* ⚙️ API Key Settings Button */}
            <button
              type="button"
              onClick={() => {
                setApiKeyInput(customApiKey);
                setTestResult(null);
                setIsSettingsOpen(true);
              }}
              title="Configure & Test Gemini API Key"
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              ⚙️
            </button>
            <button
              type="button"
              onClick={onToggle}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Page Context Bar & Active Key Source */}
        <div className="px-3.5 py-2 bg-slate-50 dark:bg-[#0F1626] border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
          <button
            type="button"
            onClick={() => setReadPageContext(!readPageContext)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              readPageContext
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <span>{readPageContext ? '👁️ Screen Reading: Active' : '👁️ Screen Reading: Off'}</span>
          </button>
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            {customApiKey ? (
              <span className="text-indigo-600 dark:text-indigo-400 font-mono">🔑 Session Override ({customApiKey.slice(0, 6)}...)</span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">🛡️ Secure Server Engine</span>
            )}
          </span>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="p-2.5 bg-white dark:bg-[#0D1322] border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {['What class is next today?', 'Summarize notices on screen', 'List pending assignments', 'What is the current time'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleSendMessage(chip)}
              className="text-[11px] bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-700 dark:hover:text-indigo-200 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0 transition font-medium cursor-pointer"
            >
              ✦ {chip}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-xs whitespace-pre-wrap'
                    : 'bg-slate-100 dark:bg-[#161F33] text-slate-800 dark:text-slate-100 rounded-bl-xs shadow-xs border border-slate-200/50 dark:border-slate-800'
                }`}
              >
                {msg.sender === 'user' ? (
                  msg.text
                ) : (
                  <MarkdownRenderer content={msg.text} />
                )}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-1.5 p-3 rounded-2xl bg-slate-100 dark:bg-[#161F33] text-slate-500 dark:text-slate-300 text-xs w-44 animate-pulse">
              <span>Atlas reasoning ({activeModel.badge})...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0D1322] flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask Atlas (${activeModel.badge}) about classes, assignments...`}
            className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl outline-hidden focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl shadow-xs transition cursor-pointer"
          >
            <Icons.Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* 3. API Key & Real-Time Test Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">AI Provider Key & Testing</h3>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Paste your <strong>Gemini</strong> (<code>AIzaSy...</code>), <strong>Groq</strong> (<code>gsk_...</code>), <strong>Hugging Face</strong> (<code>hf_...</code>), or <strong>OpenAI</strong> (<code>sk-...</code>) key below and click <strong>Test Key</strong> to verify live connectivity.
            </p>

            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Personal AI API Key (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => {
                      setApiKeyInput(e.target.value);
                      setTestResult(null);
                    }}
                    placeholder="AIzaSy... / gsk_... / hf_... / sk-..."
                    className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-[#131C31] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl font-mono outline-hidden focus:border-indigo-500 focus:bg-white dark:focus:bg-[#162038]"
                  />
                  <button
                    type="button"
                    onClick={handleTestApiKey}
                    disabled={isTestingKey || !apiKeyInput.trim()}
                    className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl border border-indigo-200 transition cursor-pointer disabled:opacity-50"
                  >
                    {isTestingKey ? 'Testing...' : '⚡ Test Key'}
                  </button>
                </div>
              </div>

              {/* Real Test Result Banner */}
              {testResult && (
                <div
                  className={`p-3 rounded-2xl text-xs font-medium border leading-relaxed ${
                    testResult.valid
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {testResult.message}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleClearApiKey}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  Clear Key
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="px-3.5 py-1.5 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer"
                  >
                    Save & Close
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dim backdrop on mobile */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 bg-black/20 z-40 sm:hidden transition-opacity"
        />
      )}
    </>
  );
}