'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowUp,
  Bookmark,
  Bot,
  ChevronDown,
  Compass,
  Drama,
  ExternalLink,
  FolderOpen,
  HelpCircle,
  History,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { academicsService } from '@/features/academics/services/academics.service';
import { useCopilotOrchestrator } from '../hooks/useCopilotOrchestrator';
import { CopilotOrb } from './components/CopilotOrb';
import {
  type AttachedContextOption,
  CopilotPromptBox,
} from './components/CopilotPromptBox';
import { AiConfigModal } from './components/AiConfigModal';
import {
  ActsGalleryPanel,
  AtlasStudioInlinePanel,
  BookmarksPanel,
  CampusMindPanel,
  HelpGuideModal,
  MaterialsVaultPanel,
  SearchThreadModal,
} from './components/CopilotSidebarPanels';

const NAV_ITEMS = [
  { id: 'chat', icon: MessageSquare, label: 'Orchestrator' },
  { id: 'acts', icon: Drama, label: '56+ Acts' },
  { id: 'studio', icon: Palette, label: 'Atlas Studio' },
  { id: 'explore', icon: Compass, label: 'Campus Mind' },
  { id: 'vault', icon: FolderOpen, label: 'Materials' },
  { id: 'saved', icon: Bookmark, label: 'Bookmarks' },
  { id: 'history', icon: History, label: 'History' },
] as const;

export function CopilotApp() {
  const { user } = useAuthSession();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [configModalTab, setConfigModalTab] = useState<'engine' | 'mochi'>('engine');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<string>('All');
  const [quotaWarning] = useState(false);
  const [availableAttachments, setAvailableAttachments] = useState<
    AttachedContextOption[]
  >([]);

  const {
    greeting,
    inputPrompt,
    setInputPrompt,
    typedPlaceholder,
    citationsEnabled,
    setCitationsEnabled,
    selectedModel,
    writingStyle,
    setWritingStyle,
    attachedContext,
    setAttachedContext,
    activeNav,
    setActiveNav,
    messages,
    bookmarks,
    toggleBookmark,
    removeBookmark,
    questionHistory,
    clearHistory,
    isProcessing,
    mochiMood,
    audioLevel,
    setAudioLevel,
    boopTrigger,
    mochiAction,
    actionTrigger,
    triggerMochiAction,
    isListeningVoice,
    setIsListeningVoice,
    showShell,
    showOrb,
    showHeading,
    showInputBox,
    showCards,
    messagesEndRef,
    handleSendMessage,
    exampleCards,
    resetThread,
  } = useCopilotOrchestrator();

  const micCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      micCleanupRef.current?.();
    };
  }, []);

  // Hydrate quick Academic Context chips for the Attach button
  useEffect(() => {
    let active = true;
    async function loadAttachments() {
      const [att, exams, notices] = await Promise.all([
        academicsService.getAttendance(),
        academicsService.getExams(),
        academicsService.getNotices(),
      ]);
      if (!active) return;
      const opts: AttachedContextOption[] = [];
      if (att.length > 0) {
        const summary = att
          .slice(0, 6)
          .map((a) => `${a.subject}: ${a.attendancePct}% (${a.attended}/${a.totalClasses})`)
          .join('; ');
        opts.push({ label: `Attendance (${att.length} courses)`, summary });
      }
      if (exams.length > 0) {
        const summary = exams
          .slice(0, 5)
          .map((e) => `${e.subject} — ${e.title} (${e.dateStr})`)
          .join('; ');
        opts.push({ label: `Upcoming Exams (${exams.length})`, summary });
      }
      if (notices.length > 0) {
        const summary = notices
          .slice(0, 4)
          .map((n) => `${n.title}: ${n.summary}`)
          .join(' | ');
        opts.push({ label: `Campus Notices (${notices.length})`, summary });
      }
      setAvailableAttachments(opts);
    }
    void loadAttachments();
    return () => {
      active = false;
    };
  }, []);

  const toggleVoiceTalk = async () => {
    if (isListeningVoice) {
      micCleanupRef.current?.();
      micCleanupRef.current = null;
      setIsListeningVoice(false);
      setAudioLevel(0);
      return;
    }

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);
      let raf = 0;

      const tick = () => {
        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i += 1) sum += buffer[i];
        const avg = sum / buffer.length / 128;
        setAudioLevel(Math.min(1, avg));
        raf = requestAnimationFrame(tick);
      };
      tick();

      type SpeechRecCtor = new () => {
        continuous: boolean;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecCtor;
        webkitSpeechRecognition?: SpeechRecCtor;
      };
      const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
      let rec: InstanceType<SpeechRecCtor> | null = null;
      if (Recognition) {
        rec = new Recognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          const last = ev.results[ev.results.length - 1];
          if (last?.[0]?.transcript) {
            setInputPrompt(last[0].transcript);
          }
        };
        rec.onerror = () => {};
        rec.start();
      }

      setIsListeningVoice(true);
      micCleanupRef.current = () => {
        cancelAnimationFrame(raf);
        rec?.stop();
        stream.getTracks().forEach((t) => t.stop());
        void audioCtx.close();
      };
    } catch {
      setIsListeningVoice(false);
      setAudioLevel(0);
    }
  };

  const renderSidebarLinks = (expanded: boolean) => (
    <nav className={`flex flex-col gap-1.5 w-full ${expanded ? 'px-0' : 'px-2 items-center'}`}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeNav === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveNav(item.id);
              setMobileNavOpen(false);
            }}
            title={item.label}
            className={`${
              expanded ? 'w-full px-3 justify-start gap-2.5' : 'w-10 justify-center'
            } h-10 rounded-xl flex items-center transition-all cursor-pointer ${
              isActive
                ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 font-semibold shadow-2xs ring-1 ring-purple-200/70 dark:ring-purple-500/30'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {expanded && <span className="text-xs truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-[calc(100dvh-56px)] min-h-[540px] w-full bg-[#FAFBFD] dark:bg-[#070a11] text-slate-800 dark:text-slate-100 font-sans overflow-hidden select-none">
      {/* Mobile Sidebar Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs md:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Navigation Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-white dark:bg-[#0f1523] border-r border-slate-200 dark:border-slate-800 p-4 transition-transform duration-200 md:hidden ${
          mobileNavOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <Image
                src="/icons/mochi.svg"
                alt="Atlas AI"
                width={34}
                height={34}
                className="w-8.5 h-8.5 rounded-xl object-cover"
              />
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Atlas Copilot
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close Copilot navigation"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {renderSidebarLinks(true)}
        </div>

        <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setIsHelpModalOpen(true);
            }}
            className="w-full px-3 h-9 rounded-xl flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Atlas Guide &amp; Help</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setConfigModalTab('engine');
              setIsConfigModalOpen(true);
            }}
            className="w-full px-3 h-9 rounded-xl flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Engine &amp; API Keys</span>
          </button>
        </div>
      </aside>

      {/* Desktop Left Navigation Rail */}
      <aside
        className={`hidden md:flex ${
          isSidebarExpanded ? 'w-52 px-3 items-stretch' : 'w-16 items-center'
        } shrink-0 flex-col justify-between py-5 bg-white dark:bg-[#0f1523] border-r border-slate-200/80 dark:border-slate-800 z-20 transition-all duration-300 ease-out ${
          showShell ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'
        }`}
      >
        <div
          className={`flex flex-col gap-5 w-full ${isSidebarExpanded ? 'items-stretch' : 'items-center'}`}
        >
          <div
            className={`flex items-center ${isSidebarExpanded ? 'justify-between px-1' : 'flex-col gap-2'}`}
          >
            <Link
              href="/dashboard"
              className="w-10 h-10 rounded-2xl overflow-hidden shadow-md hover:scale-105 active:scale-95 transition-all shrink-0"
              title="Back to Dashboard"
            >
              <Image
                src="/icons/mochi.svg"
                alt="Atlas AI"
                width={40}
                height={40}
                className="w-10 h-10 object-cover"
              />
            </Link>
            <button
              type="button"
              onClick={() => setIsSidebarExpanded((v) => !v)}
              title={isSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={isSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {isSidebarExpanded ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          </div>

          {renderSidebarLinks(isSidebarExpanded)}
        </div>

        <div className={`flex flex-col gap-2.5 ${isSidebarExpanded ? 'items-stretch' : 'items-center'}`}>
          <button
            type="button"
            onClick={() => setIsHelpModalOpen(true)}
            title="Atlas Help & Shortcuts"
            className={`${
              isSidebarExpanded ? 'w-full px-3 justify-start gap-2.5' : 'w-9 justify-center'
            } h-9 rounded-xl flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            {isSidebarExpanded && <span className="text-xs">Help</span>}
          </button>
          <button
            type="button"
            onClick={() => {
              setConfigModalTab('engine');
              setIsConfigModalOpen(true);
            }}
            title="AI Settings & API Keys"
            className={`${
              isSidebarExpanded ? 'w-full px-3 justify-start gap-2.5' : 'w-9 justify-center'
            } h-9 rounded-xl flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {isSidebarExpanded && <span className="text-xs">Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden bg-[#FAFBFD] dark:bg-[radial-gradient(circle_at_22%_18%,rgba(139,92,246,0.12)_0%,transparent_45%),radial-gradient(circle_at_82%_82%,rgba(56,189,248,0.08)_0%,transparent_45%),linear-gradient(180deg,#070a11_0%,#0b101b_100%)]">
        {/* Copilot Action Toolbar (Single-Toggle Clean Header — Duplicate ObsidianToggle Removed) */}
        <header
          className={`h-14 sm:h-16 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 border-b border-slate-200/70 dark:border-slate-800 bg-white/90 dark:bg-[#0f1523]/90 backdrop-blur-md sticky top-0 z-10 transition-all duration-500 ${
            showShell ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Copilot menu"
              className="md:hidden h-9 w-9 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setConfigModalTab('engine');
                setIsConfigModalOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:border-purple-300 transition cursor-pointer max-w-[190px] sm:max-w-none"
            >
              <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse shrink-0" />
              <span className="truncate">{selectedModel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-500/20 border border-purple-200/60 dark:border-purple-500/30 text-[11px] font-semibold text-purple-700 dark:text-purple-200">
              <Layers className="w-3 h-3" /> 56+ Acts Live
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveNav(activeNav === 'studio' ? 'chat' : 'studio')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-purple-200 dark:border-purple-500/35 bg-purple-50 dark:bg-purple-500/20 text-xs font-semibold text-purple-700 dark:text-purple-200 hover:brightness-105 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize Atlas</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              aria-label="Search threads"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search thread</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveNav('chat');
                resetThread();
              }}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-slate-900 dark:bg-purple-600 text-white text-xs font-semibold shadow-xs hover:bg-slate-800 dark:hover:bg-purple-500 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Thread</span>
            </button>
          </div>
        </header>

        {/* Center Workspace */}
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 select-text">
          {activeNav === 'acts' ? (
            <ActsGalleryPanel
              onTriggerAct={(actId) => triggerMochiAction(actId)}
              activeAction={mochiAction}
              actionTrigger={actionTrigger}
            />
          ) : activeNav === 'studio' ? (
            <AtlasStudioInlinePanel
              activeAction={mochiAction}
              actionTrigger={actionTrigger}
            />
          ) : activeNav === 'explore' ? (
            <CampusMindPanel onAskAtlas={(prompt) => void handleSendMessage(prompt)} />
          ) : activeNav === 'vault' ? (
            <MaterialsVaultPanel onAskAtlas={(prompt) => void handleSendMessage(prompt)} />
          ) : activeNav === 'saved' ? (
            <BookmarksPanel
              bookmarks={bookmarks}
              onRemove={removeBookmark}
              onReask={(q) => void handleSendMessage(q)}
            />
          ) : activeNav === 'history' ? (
            <div className="max-w-3xl mx-auto py-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Tracked Questions &amp; Prompt Log
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Real history of questions asked across AI, Academics, Marketplace, and Chat ({questionHistory.length} saved).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {questionHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Clear History
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveNav('chat')}
                    className="px-3.5 py-1.5 rounded-full bg-slate-900 dark:bg-purple-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Back to Atlas
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All', 'AI', 'Academics', 'Marketplace', 'Communication'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHistoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      historyFilter === cat
                        ? 'bg-slate-900 dark:bg-purple-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {questionHistory.filter((q) => historyFilter === 'All' || q.category === historyFilter)
                .length === 0 ? (
                <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1523] p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    No tracked questions yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ask Atlas AI anything about attendance, timetables, notices, or freelance bounties to build your personal activity log.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {questionHistory
                    .filter((q) => historyFilter === 'All' || q.category === historyFilter)
                    .map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => void handleSendMessage(entry.question)}
                        className="w-full text-left rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-4 hover:border-purple-300 transition flex items-start justify-between gap-4 cursor-pointer"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                            {entry.question}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="rounded-full bg-sky-50 dark:bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">
                              {entry.category}
                            </span>
                            <span className="font-mono uppercase">{entry.provider}</span>
                            <span>{new Date(entry.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-sky-600 dark:text-sky-400">
                          Re-ask →
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-full w-full flex-col items-center">
              <div className="my-auto flex w-full max-w-3xl flex-col items-center py-2">
                <CopilotOrb
                  show={showOrb}
                  mood={mochiMood}
                  audioLevel={audioLevel}
                  boopTrigger={boopTrigger}
                  activeAction={mochiAction}
                  actionTrigger={actionTrigger}
                  onTriggerAction={(act) => triggerMochiAction(act)}
                  onCustomize={() => {
                    setConfigModalTab('mochi');
                    setIsConfigModalOpen(true);
                  }}
                />

                <div
                  className={`text-center mb-5 space-y-1 transition-all duration-700 ease-out delay-100 ${
                    showHeading ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                  }`}
                >
                  <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                    {greeting}, {firstName}
                  </h1>
                  <p className="text-lg sm:text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-200">
                    What can{' '}
                    <span className="text-transparent bg-clip-text bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500 dark:from-purple-400 dark:via-pink-400 dark:to-sky-400 font-bold">
                      Atlas help you build?
                    </span>
                  </p>
                </div>

                <CopilotPromptBox
                  show={showInputBox}
                  inputPrompt={inputPrompt}
                  setInputPrompt={setInputPrompt}
                  typedPlaceholder={typedPlaceholder}
                  citationsEnabled={citationsEnabled}
                  setCitationsEnabled={setCitationsEnabled}
                  writingStyle={writingStyle}
                  setWritingStyle={setWritingStyle}
                  attachedContext={attachedContext}
                  setAttachedContext={setAttachedContext}
                  availableAttachments={availableAttachments}
                  onSubmit={() => void handleSendMessage()}
                  disabled={isProcessing}
                />

                <div className="w-full">
                  <div className="flex items-center justify-between px-1 mb-2.5">
                    <p
                      className={`text-[11px] font-bold tracking-wider uppercase text-slate-400 transition-all duration-700 ${
                        showCards ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                      }`}
                    >
                      Get started with an example below
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveNav('acts')}
                      className="text-[11px] font-semibold text-purple-600 dark:text-purple-300 hover:underline cursor-pointer"
                    >
                      Browse 56+ Acts →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {exampleCards.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => void handleSendMessage(item.title)}
                          style={{ transitionDelay: `${index * 90 + 140}ms` }}
                          className={`group text-left bg-white dark:bg-[#0f1523] rounded-2xl border border-slate-200/80 dark:border-slate-700/70 p-3.5 flex flex-col justify-between h-28 cursor-pointer hover:border-purple-400 hover:shadow-md hover:-translate-y-0.5 transition-all duration-500 ease-out ${
                            showCards
                              ? 'opacity-100 translate-y-0 scale-100'
                              : 'opacity-0 translate-y-6 scale-95'
                          }`}
                        >
                          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug line-clamp-3 group-hover:text-slate-900 dark:group-hover:text-white">
                            {item.title}
                          </h3>
                          <div className="flex items-center justify-between pt-2 w-full">
                            <div className="w-6 h-6 rounded-lg bg-slate-50 dark:bg-slate-800 group-hover:bg-purple-50 dark:group-hover:bg-purple-500/20 text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-300 flex items-center justify-center transition">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                              {item.category}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-24">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white/95 dark:bg-[#0f1523]/95 backdrop-blur-md px-4 py-2.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <CopilotOrb
                    show={true}
                    compact={true}
                    mood={mochiMood}
                    audioLevel={audioLevel}
                    boopTrigger={boopTrigger}
                    activeAction={mochiAction}
                    actionTrigger={actionTrigger}
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                      Atlas AI Companion
                    </p>
                    <p className="text-[11px] text-purple-600 dark:text-purple-300 font-medium capitalize">
                      State: {mochiMood}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleVoiceTalk}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isListeningVoice
                        ? 'bg-rose-500 text-white'
                        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isListeningVoice ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                    <span>{isListeningVoice ? 'Stop Mic' : 'Talk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfigModalTab('mochi');
                      setIsConfigModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-200 dark:border-purple-500/35 bg-purple-50 dark:bg-purple-500/20 px-3 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-200 hover:brightness-105 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Appearance</span>
                  </button>
                </div>
              </div>

              {messages.map((msg, mIdx) => {
                const prevUserQuestion =
                  mIdx > 0 && messages[mIdx - 1]?.role === 'user'
                    ? messages[mIdx - 1].content
                    : undefined;
                const isSaved = bookmarks.some((b) => b.id === msg.id);
                return (
                  <div key={msg.id} className="space-y-3">
                    {msg.role === 'user' ? (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl bg-slate-900 dark:bg-purple-600 text-white px-5 py-3.5 text-sm shadow-xs leading-relaxed whitespace-pre-line">
                          {msg.content}
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-3 sm:gap-4 items-start">
                        <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                          <Bot className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0 space-y-3">
                          {msg.content ? (
                            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-5 text-sm text-slate-800 dark:text-slate-100 shadow-xs leading-relaxed space-y-3">
                              <div className="whitespace-pre-line">{msg.content}</div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                                <div className="flex flex-wrap items-center gap-2">
                                  {msg.actedAnimation && (
                                    <button
                                      type="button"
                                      onClick={() => triggerMochiAction(msg.actedAnimation!.id)}
                                      className="inline-flex items-center gap-1 rounded-full bg-purple-50 dark:bg-purple-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-200 cursor-pointer"
                                    >
                                      <span>{msg.actedAnimation.icon}</span>
                                      <span>Acted: {msg.actedAnimation.name}</span>
                                    </button>
                                  )}
                                  {msg.citations?.map((cite, i) => (
                                    <span
                                      key={i}
                                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-[11px] flex items-center gap-1"
                                    >
                                      <ExternalLink className="w-3 h-3 text-slate-400" />
                                      {cite}
                                    </span>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(msg, prevUserQuestion)}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                    isSaved
                                      ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                      : 'text-slate-400 hover:text-purple-600 dark:hover:text-purple-300'
                                  }`}
                                >
                                  <Bookmark className="w-3.5 h-3.5" />
                                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#0f1523] p-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                              <span className="h-2 w-2 rounded-full bg-purple-500 animate-ping" />
                              <span>Atlas is synthesizing campus intelligence...</span>
                            </div>
                          )}

                          {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {msg.suggestedFollowUps.map((prompt, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => void handleSendMessage(prompt)}
                                  className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-purple-400 hover:text-purple-700 dark:hover:text-purple-200 transition shadow-2xs cursor-pointer"
                                >
                                  {prompt}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Footer input when conversation is active */}
        {messages.length > 0 && activeNav === 'chat' && (
          <footer className="p-3 sm:p-4 bg-white dark:bg-[#0f1523] border-t border-slate-200/80 dark:border-slate-800">
            <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs p-2 flex items-center gap-2">
              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSendMessage();
                  }
                }}
                placeholder="Ask Atlas a follow-up or query next class..."
                className="flex-1 bg-transparent px-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleVoiceTalk}
                title={isListeningVoice ? 'Stop microphone' : 'Talk to Atlas'}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  isListeningVoice
                    ? 'bg-rose-500 text-white'
                    : 'bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 hover:brightness-105'
                }`}
              >
                {isListeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => void handleSendMessage()}
                disabled={!inputPrompt.trim() || isProcessing}
                aria-label="Send message"
                className="w-8 h-8 rounded-xl bg-slate-900 dark:bg-purple-600 text-white flex items-center justify-center hover:bg-slate-800 dark:hover:bg-purple-500 transition disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </footer>
        )}
      </div>

      {/* Modals */}
      {isConfigModalOpen && (
        <AiConfigModal
          key={configModalTab}
          isOpen={isConfigModalOpen}
          initialTab={configModalTab}
          onClose={() => setIsConfigModalOpen(false)}
          quotaWarning={quotaWarning}
        />
      )}
      <SearchThreadModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        messages={messages}
        history={questionHistory}
        bookmarks={bookmarks}
        onSelectQuery={(q) => void handleSendMessage(q)}
      />
      <HelpGuideModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
      />
    </div>
  );
}
