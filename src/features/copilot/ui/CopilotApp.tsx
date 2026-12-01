'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  AudioLines,
  Bookmark,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Menu,
  Mic,
  MicOff,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  X,
  CalendarClock,
} from 'lucide-react';
import { useCopilotOrchestrator } from '../hooks/useCopilotOrchestrator';
import { CopilotOrb } from './components/CopilotOrb';
import { CopilotPromptBox } from './components/CopilotPromptBox';
import { AgentReasoningView } from './components/AgentReasoningView';
import { AiConfigModal } from './components/AiConfigModal';
import { MarkdownRenderer } from '@/features/academics/ui/components/MarkdownRenderer';
import { formatFileSize } from '../utils/mediaAttachments';
import {
  ActsGalleryPanel,
  AtlasStudioInlinePanel,
  BookmarksPanel,
  CampusMindPanel,
  HelpGuideModal,
  MaterialsVaultPanel,
  MediaLibraryPanel,
  ScheduledPromptsPanel,
  SearchThreadModal,
} from './components/CopilotSidebarPanels';
import { academicsService } from '@/features/academics/services/academics.service';
import {
  loadQuestionHistory,
  TrackedQuestionEntry,
} from '@/features/dashboard/utils/activityTracker';
import { useMochiConfig } from '../hooks/useMochiConfig';
import type { CopilotMessage, CopilotProviderId } from '../types/copilot.types';

function stripMarkdownForSpeech(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' Code snippet omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function downloadBlobFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const FOLLOWUP_CLARITY_OPTIONS = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'concise', label: 'Concise' },
  { id: 'academic', label: 'Deep Academic' },
  { id: 'coding', label: 'Code & Arch' },
  { id: 'tutor', label: 'Step Tutor' },
];

export function CopilotApp() {
  const {
    user,
    selectedModel,
    selectedModelId,
    modelCatalog,
    userApiKey,
    showApiKeyModal,
    setShowApiKeyModal,
    saveModelSettings,
    includeCitations,
    setIncludeCitations,
    writingStyle,
    setWritingStyle,
    attachedContext,
    attachAcademicContext,
    clearAttachedContext,
    attachments,
    addAttachmentFiles,
    removeAttachment,
    libraryItems,
    removeLibraryItem,
    folders,
    createFolder,
    deleteFolder,
    savedThreads,
    activeThreadId,
    loadThread,
    togglePinThread,
    moveThreadToFolder,
    deleteSavedThread,
    scheduledTasks,
    addScheduledTask,
    toggleScheduledTask,
    deleteScheduledTask,
    inputPrompt,
    setInputPrompt,
    messages,
    isLoading,
    expandedReasoningIds,
    toggleReasoning,
    quotaRemaining,
    mochiMood,
    setMochiMood,
    mochiAction,
    actionTrigger,
    triggerManualAct,
    totalAtlasActs,
    typedPlaceholder,
    exampleCards,
    suggestionsLoading,
    suggestionsSource,
    refreshSuggestions,
    handleSendMessage,
    regenerateResponse,
    handleNewChat,
    navTab,
    setNavTab,
    bookmarks,
    toggleBookmark,
    removeBookmark,
  } = useCopilotOrchestrator();

  const { config: companionConfig } = useMochiConfig();

  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [isTalkMode, setIsTalkMode] = useState(false);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);
  const [liveInterim, setLiveInterim] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);

  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [downloadMenuMsgId, setDownloadMenuMsgId] = useState<string | null>(null);
  const [folderMenuThreadId, setFolderMenuThreadId] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [showBottomAttachMenu, setShowBottomAttachMenu] = useState(false);
  const [showBottomClarityMenu, setShowBottomClarityMenu] = useState(false);

  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const silenceSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSpokenIdRef = useRef<string | null>(null);
  const bottomFileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioLevelIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const recentHistory: TrackedQuestionEntry[] = searchModalOpen ? loadQuestionHistory() : [];

  // Smooth scroll only inside active message stream (zero initial hero page jumping)
  useEffect(() => {
    if (messages.length > 0 && navTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isLoading, navTab]);

  // Read responses aloud automatically in Talk mode
  const speakAnswer = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const plain = stripMarkdownForSpeech(text);
        if (!plain) return;
        const utter = new SpeechSynthesisUtterance(plain.slice(0, 1800));
        utter.rate = 1.04;
        utter.pitch = 1.02;
        utter.onstart = () => {
          setIsSpeakingAudio(true);
          setMochiMood('speaking');
        };
        utter.onend = () => {
          setIsSpeakingAudio(false);
          setMochiMood('idle');
        };
        utter.onerror = () => {
          setIsSpeakingAudio(false);
        };
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeakingAudio(false);
      }
    },
    [setMochiMood],
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingAudio(false);
    setMochiMood('idle');
  }, [setMochiMood]);

  useEffect(() => {
    if (!isTalkMode || messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest.role === 'assistant' && !latest.isError && latest.id !== lastSpokenIdRef.current) {
      lastSpokenIdRef.current = latest.id;
      speakAnswer(latest.content);
    }
  }, [isTalkMode, messages, speakAnswer]);

  const stopVoiceCapture = useCallback(() => {
    if (silenceSubmitTimerRef.current) {
      clearTimeout(silenceSubmitTimerRef.current);
      silenceSubmitTimerRef.current = null;
    }
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped recognition
    }
    recognitionRef.current = null;
    setIsListening(false);
    setLiveInterim('');
    setAudioLevel(0);
    setMochiMood('idle');
  }, [setMochiMood]);

  // Synchronous SpeechRecognition start directly inside user click handler (crucial for Chrome/Edge/Android)
  const startVoiceCapture = useCallback(
    (talkModeEnabled: boolean) => {
      if (typeof window === 'undefined') return;
      type SpeechRecEvent = {
        resultIndex?: number;
        results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
      };
      type SpeechRecCtor = new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onstart: () => void;
        onresult: (e: SpeechRecEvent) => void;
        onerror: (e: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };

      const win = window as unknown as {
        SpeechRecognition?: SpeechRecCtor;
        webkitSpeechRecognition?: SpeechRecCtor;
      };

      const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Recognition) {
        setVoiceBanner(
          'Live browser speech-to-text requires Chrome, Edge, or Safari. Please check browser permissions or type directly.',
        );
        return;
      }

      stopSpeech();
      setVoiceBanner(null);

      try {
        const rec = new Recognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = navigator.language || 'en-US';

        const seedPrompt = inputPrompt.trim();
        let finalizedSessionText = '';

        rec.onstart = () => {
          setIsListening(true);
          setMochiMood('listening');
          triggerManualAct('listening_ear_perk');
          if (!audioLevelIntervalRef.current) {
            audioLevelIntervalRef.current = setInterval(() => {
              setAudioLevel(0.28 + Math.random() * 0.45);
            }, 140);
          }
        };

        rec.onresult = (ev: SpeechRecEvent) => {
          let finalizedChunk = '';
          let interimChunk = '';
          const startIdx = ev.resultIndex ?? 0;

          for (let i = startIdx; i < ev.results.length; i++) {
            const res = ev.results[i];
            const segment = res?.[0]?.transcript || '';
            if (res?.isFinal) {
              finalizedChunk += `${segment} `;
            } else {
              interimChunk += segment;
            }
          }

          if (finalizedChunk.trim()) {
            finalizedSessionText = `${finalizedSessionText} ${finalizedChunk}`.trim();
          }

          const combined = [seedPrompt, finalizedSessionText, interimChunk.trim()]
            .filter(Boolean)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();

          setLiveInterim(interimChunk.trim());
          setInputPrompt(combined);

          // In hands-free Talk mode, auto-send once user finishes a spoken thought
          if (talkModeEnabled && finalizedSessionText.trim()) {
            if (silenceSubmitTimerRef.current) clearTimeout(silenceSubmitTimerRef.current);
            const readyText = [seedPrompt, finalizedSessionText].filter(Boolean).join(' ').trim();
            silenceSubmitTimerRef.current = setTimeout(() => {
              stopVoiceCapture();
              if (readyText) {
                handleSendMessage(readyText);
              }
            }, 1500);
          }
        };

        rec.onerror = (ev: { error?: string }) => {
          const code = ev?.error || 'unknown';
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setVoiceBanner('Microphone access blocked. Allow mic access in your browser address bar to use voice input.');
          } else if (code === 'no-speech') {
            setVoiceBanner('No speech detected. Speak clearly near your microphone.');
          } else if (code !== 'aborted') {
            setVoiceBanner(`Voice recognition error (${code}).`);
          }
          stopVoiceCapture();
        };

        rec.onend = () => {
          stopVoiceCapture();
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        setVoiceBanner('Unable to initialize microphone recognition in this browser window.');
        stopVoiceCapture();
      }
    },
    [handleSendMessage, inputPrompt, setInputPrompt, setMochiMood, stopSpeech, stopVoiceCapture, triggerManualAct],
  );

  useEffect(() => {
    return () => {
      stopVoiceCapture();
      stopSpeech();
    };
  }, [stopSpeech, stopVoiceCapture]);

  const handleToggleMic = () => {
    if (isListening) {
      setIsTalkMode(false);
      stopVoiceCapture();
    } else {
      setIsTalkMode(false);
      startVoiceCapture(false);
    }
  };

  const handleToggleTalk = () => {
    if (isTalkMode || isListening) {
      setIsTalkMode(false);
      stopVoiceCapture();
      stopSpeech();
    } else {
      setIsTalkMode(true);
      startVoiceCapture(true);
    }
  };

  const handleQuickAttach = async (type: 'academics' | 'timetable' | 'exams') => {
    try {
      if (type === 'academics') {
        const records = await academicsService.getAttendance().catch(() => []);
        if (records.length > 0) {
          const summary = records
            .slice(0, 6)
            .map((r) => `${r.subject}: ${r.attendancePct}% (${r.attended}/${r.totalClasses})`)
            .join(', ');
          attachAcademicContext(`Attendance snapshot: ${summary}`);
        } else {
          attachAcademicContext('Live attendance records context enabled');
        }
      } else if (type === 'timetable') {
        const tt = await academicsService
          .getTimetable(user?.branch || 'CSE', user?.semester || 1)
          .catch(() => null);
        attachAcademicContext(
          tt?.roomNo
            ? `Timetable Room ${tt.roomNo} (${user?.branch || 'CSE'} Sem ${user?.semester || 1})`
            : 'Master semester timetable context enabled',
        );
      } else {
        const exams = await academicsService.getExams().catch(() => []);
        if (exams.length > 0) {
          attachAcademicContext(
            `Upcoming exams: ${exams.slice(0, 4).map((e) => `${e.subject} (${e.dateStr})`).join(', ')}`,
          );
        } else {
          attachAcademicContext('Scheduled exams & pending assignments context enabled');
        }
      }
    } catch {
      attachAcademicContext('Workspace academic records attached');
    }
  };

  const greetingTime = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  })();

  const activeModelMeta =
    modelCatalog.find((m) => m.id === selectedModelId) ||
    modelCatalog.find((m) => m.provider === selectedModel);

  const companionBadgeLabel =
    activeModelMeta?.label ||
    (selectedModel === 'local'
      ? 'Ollama Local'
      : selectedModel === 'huggingface'
        ? 'Hugging Face'
        : selectedModel === 'gemini'
          ? 'Google Gemini'
          : selectedModel === 'groq'
            ? 'Groq Cloud'
            : selectedModel === 'openai'
              ? 'OpenAI'
              : 'Northstar Auto');

  const companionIconSrc =
    companionConfig.persona === 'mochi' ? '/icons/mochi.svg' : '/icons/atlas.svg';

  const handleCopyMessage = async (msg: CopilotMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleDownloadAnswer = (msg: CopilotMessage, ext: 'md' | 'txt' | 'print', msgIdx: number) => {
    setDownloadMenuMsgId(null);
    const prevQuestion = msgIdx > 0 ? messages[msgIdx - 1]?.content : 'Atlas Answer';
    const stamp = new Date().toISOString().slice(0, 10);

    if (ext === 'print') {
      const w = window.open('', '_blank', 'width=840,height=720');
      if (w) {
        const escaped = msg.content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        w.document.write(`
          <html><head><title>Atlas AI Answer - ${stamp}</title>
          <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:740px;margin:40px auto;line-height:1.65;color:#0f172a;padding:0 20px}
          h1{font-size:18px;border-bottom:1px solid #e2e8f0;padding-bottom:8px}
          pre{white-space:pre-wrap;font-family:inherit;font-size:14px}</style></head>
          <body><h1>${prevQuestion}</h1><p><small>Generated by Atlas AI Copilot · ${stamp}</small></p>
          <pre>${escaped}</pre></body></html>
        `);
        w.document.close();
        w.print();
      }
      return;
    }

    const header =
      ext === 'md'
        ? `# ${prevQuestion}\n\n> Generated by Atlas AI (${msg.activeModel || companionBadgeLabel}) · ${stamp}\n\n`
        : `${prevQuestion}\nGenerated by Atlas AI (${msg.activeModel || companionBadgeLabel}) · ${stamp}\n${'-'.repeat(56)}\n\n`;

    const citationsBlock =
      msg.citations && msg.citations.length > 0
        ? `\n\n${ext === 'md' ? '## Sources\n- ' : 'Sources:\n* '}${msg.citations.join(
            ext === 'md' ? '\n- ' : '\n* ',
          )}`
        : '';

    const finalContent =
      ext === 'md'
        ? `${header}${msg.content}${citationsBlock}`
        : `${header}${stripMarkdownForSpeech(msg.content)}${citationsBlock}`;

    downloadBlobFile(
      finalContent,
      `atlas-answer-${stamp}.${ext}`,
      ext === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    );
  };

  const handleExportThread = () => {
    if (messages.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const md = messages
      .map(
        (m) =>
          `### ${m.role === 'user' ? 'You' : 'Atlas AI'} (${m.timestamp})\n\n${m.content}`,
      )
      .join('\n\n---\n\n');
    downloadBlobFile(
      `# Atlas Copilot Session — ${stamp}\n\n${md}`,
      `atlas-session-${stamp}.md`,
      'text/markdown;charset=utf-8',
    );
  };

  const userInitials = useMemo(() => {
    const raw = user?.name || user?.email || 'A';
    return raw
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user?.email, user?.name]);

  const pinnedThreads = savedThreads.filter((t) => t.pinned);
  const looseThreads = savedThreads.filter((t) => !t.pinned && !t.folderId);

  const groupedModels = useMemo(() => {
    const providers: CopilotProviderId[] = ['system', 'gemini', 'groq', 'huggingface', 'openai', 'local'];
    return providers
      .map((p) => ({
        provider: p,
        title:
          p === 'system'
            ? 'Northstar Cloud'
            : p === 'gemini'
              ? 'Google Gemini'
              : p === 'groq'
                ? 'Groq Cloud'
                : p === 'huggingface'
                  ? 'Hugging Face'
                  : p === 'openai'
                    ? 'OpenAI'
                    : 'Local Ollama',
        models: modelCatalog.filter((m) => m.provider === p),
      }))
      .filter((g) => g.models.length > 0);
  }, [modelCatalog]);

  const primaryNavItems = [
    { id: 'chat' as const, icon: SquarePen, label: 'New chat', isAction: true },
    { id: 'scheduled' as const, icon: CalendarClock, label: 'Scheduled' },
    { id: 'library' as const, icon: ImageIcon, label: 'Library', badge: libraryItems.length || undefined },
    { id: 'acts' as const, icon: Sparkles, label: 'Plugins & Acts', badge: `${totalAtlasActs}+` },
    { id: 'campus' as const, icon: Compass, label: 'Explore Campus' },
    { id: 'materials' as const, icon: FolderOpen, label: 'Study Materials' },
    { id: 'bookmarks' as const, icon: Bookmark, label: 'Bookmarks', badge: bookmarks.length || undefined },
    { id: 'studio' as const, icon: Palette, label: 'Atlas 3D Studio' },
  ];

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full select-none">
      {/* Sidebar Top Brand & Collapse */}
      <div className="px-3 py-3 border-b border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={companionIconSrc}
              alt="Atlas AI"
              className="w-7 h-7 rounded-xl object-contain shrink-0 shadow-2xs"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Atlas AI
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Northstar Copilot
              </p>
            </div>
          </div>
        )}
        <div className="flex items-center gap-1">
          {!collapsed && (
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Search chats"
              title="Search chats & bookmarks"
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Navigation + Pinned + Folders + Chats */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4 chat-scrollbar">
        {/* Core ChatGPT-style Actions */}
        <div className="space-y-0.5">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const active = navTab === item.id && !(item.isAction && messages.length > 0);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.isAction) {
                    handleNewChat();
                  } else {
                    setNavTab(item.id);
                  }
                  setMobileDrawerOpen(false);
                }}
                title={item.label}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                  collapsed ? 'justify-center' : ''
                } ${
                  active
                    ? 'bg-purple-50 dark:bg-purple-500/18 text-purple-800 dark:text-purple-100 font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 font-medium'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-purple-100/80 dark:bg-purple-500/25 px-1.5 py-0.5 text-[9.5px] font-bold text-purple-700 dark:text-purple-200">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Pinned Chats */}
        {!collapsed && pinnedThreads.length > 0 && (
          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Pinned
            </p>
            {pinnedThreads.map((t) => (
              <div
                key={t.id}
                className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs transition ${
                  t.id === activeThreadId && navTab === 'chat'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    loadThread(t.id);
                    setMobileDrawerOpen(false);
                  }}
                  className="flex-1 min-w-0 text-left truncate cursor-pointer"
                >
                  {t.title}
                </button>
                <button
                  type="button"
                  onClick={() => togglePinThread(t.id)}
                  title="Unpin"
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <PinOff className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Folders / Projects (ChatGPT-style workspace organization) */}
        {!collapsed && (
          <div className="space-y-1.5">
            <div className="px-2.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Folders &amp; Projects
              </span>
              <button
                type="button"
                onClick={() => setCreatingFolder((v) => !v)}
                title="Create new folder"
                className="p-1 rounded-md text-slate-400 hover:text-purple-600 dark:hover:text-purple-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            {creatingFolder && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newFolderName.trim()) {
                    createFolder(newFolderName);
                    setNewFolderName('');
                    setCreatingFolder(false);
                  }
                }}
                className="px-2 flex items-center gap-1"
              >
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name..."
                  className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs focus:outline-none focus:border-purple-400"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}

            {folders.map((folder) => {
              const folderThreads = savedThreads.filter((t) => t.folderId === folder.id);
              const isOpen = expandedFolders[folder.id] ?? true;
              return (
                <div key={folder.id} className="space-y-0.5">
                  <div className="group flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFolders((prev) => ({ ...prev, [folder.id]: !isOpen }))
                      }
                      className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <Folder className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span className="truncate">{folder.name}</span>
                      <ChevronRight
                        className={`w-3 h-3 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFolder(folder.id)}
                      title="Delete folder"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  {isOpen &&
                    folderThreads.map((t) => (
                      <div
                        key={t.id}
                        className={`group flex items-center gap-1.5 rounded-xl pl-7 pr-2 py-1.5 text-xs transition ${
                          t.id === activeThreadId && navTab === 'chat'
                            ? 'bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-100 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            loadThread(t.id);
                            setMobileDrawerOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left truncate cursor-pointer"
                        >
                          {t.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveThreadToFolder(t.id, null)}
                          title="Remove from folder"
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Saved Threads */}
        {!collapsed && looseThreads.length > 0 && (
          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Your Chats
            </p>
            {looseThreads.slice(0, 15).map((t) => (
              <div key={t.id} className="relative">
                <div
                  className={`group flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs transition ${
                    t.id === activeThreadId && navTab === 'chat'
                      ? 'bg-purple-50/90 dark:bg-purple-500/18 text-purple-900 dark:text-purple-100 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/75 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      loadThread(t.id);
                      setMobileDrawerOpen(false);
                    }}
                    className="flex-1 min-w-0 text-left truncate cursor-pointer"
                  >
                    {t.title}
                  </button>
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePinThread(t.id)}
                      title="Pin chat"
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    {folders.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFolderMenuThreadId(folderMenuThreadId === t.id ? null : t.id)
                        }
                        title="Move to folder"
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <FolderInput className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteSavedThread(t.id)}
                      title="Delete chat"
                      className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-500/20 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {folderMenuThreadId === t.id && (
                  <div className="mx-2 mt-1 mb-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-lg text-[11px] space-y-0.5">
                    {folders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          moveThreadToFolder(t.id, f.id);
                          setFolderMenuThreadId(null);
                        }}
                        className="w-full text-left px-2 py-1 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-500/20 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Folder className="w-3 h-3" />
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom User & Settings Footer (ChatGPT-style bottom profile card) */}
      <div className="p-2.5 border-t border-slate-200/70 dark:border-slate-800/80 space-y-1.5 shrink-0">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/75 px-2.5 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-linear-to-br from-purple-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {userInitials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.name || 'Workspace Member'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.role || 'STUDENT'} · {quotaRemaining < 999 ? `${quotaRemaining} free left` : 'BYOK / Local'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                aria-label="Help Guide"
                title="Copilot Guide"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowApiKeyModal(true)}
                aria-label="Engine Settings"
                title="Models & Keys"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowApiKeyModal(true)}
            title="Models & Studio"
            className="w-full py-2 flex justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  const glowColor = companionConfig.atlasGlowColor || '#a855f7';

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-[#f8f8fd] dark:bg-[#070B14] text-slate-800 dark:text-slate-100 font-sans antialiased">
      {/* Ambient Mesh Gradient Radiating From Atlas Across the Workspace Canvas */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute left-1/2 top-[28%] -translate-x-1/2 -translate-y-1/2 w-[920px] h-[560px] rounded-full blur-[120px] opacity-30 dark:opacity-20 transition-colors duration-700"
          style={{
            background: `radial-gradient(ellipse at 50% 45%, ${glowColor}88 0%, rgba(129, 140, 248, 0.42) 38%, rgba(56, 189, 248, 0.24) 64%, transparent 78%)`,
          }}
        />
        <div
          className="absolute right-[-10%] bottom-[-12%] w-[520px] h-[420px] rounded-full blur-[110px] opacity-22 dark:opacity-14"
          style={{
            background: 'radial-gradient(circle, rgba(244, 114, 182, 0.5), rgba(99, 102, 241, 0.2), transparent 72%)',
          }}
        />
      </div>

      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 relative z-20 border-r border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B101E]/85 backdrop-blur-xl transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#0B101E] border-r border-slate-200 dark:border-slate-800 shadow-2xl z-10">
            {renderSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Main Centered Copilot Workspace */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 min-h-0">
        {/* Clean Sub-Header */}
        <header className="h-12 px-3 sm:px-6 border-b border-slate-200/60 dark:border-slate-800/70 bg-white/60 dark:bg-[#0B101E]/65 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open Atlas Menu"
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Upgraded Multi-Provider + Specific Model Switcher */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setShowModelDropdown(!showModelDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200/85 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 hover:border-purple-300 dark:hover:border-purple-500/60 text-xs font-semibold text-slate-800 dark:text-slate-100 transition shadow-2xs cursor-pointer max-w-[235px] sm:max-w-xs"
              >
                <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                <span className="truncate">{companionBadgeLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {showModelDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowModelDropdown(false)} />
                  <div className="absolute left-0 mt-2 w-80 max-h-[70vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0f1628] border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50 space-y-2 animate-in fade-in zoom-in-95 duration-150 chat-scrollbar">
                    {groupedModels.map((group) => (
                      <div key={group.provider} className="space-y-0.5">
                        <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {group.title}
                        </p>
                        {group.models.map((m) => {
                          const isCurrent =
                            selectedModel === m.provider && selectedModelId === m.id;
                          return (
                            <button
                              key={`${m.provider}-${m.id}`}
                              type="button"
                              onClick={() => {
                                saveModelSettings(m.provider, userApiKey, m.id);
                                setShowModelDropdown(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                                isCurrent
                                  ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-800 dark:text-purple-100 font-bold'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="truncate">{m.label}</p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {m.badge}
                                  {m.supportsVision ? ' · Vision & Files' : ''}
                                </p>
                              </div>
                              {isCurrent && (
                                <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowModelDropdown(false);
                          setShowApiKeyModal(true);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-500/15 text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>API Keys, Custom Model &amp; 3D Studio...</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNavTab('studio')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 dark:border-purple-500/35 bg-purple-50/80 dark:bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-200 hover:brightness-105 cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Customize Atlas</span>
            </button>

            {messages.length > 0 && navTab === 'chat' && (
              <button
                type="button"
                onClick={handleExportThread}
                title="Download entire conversation as Markdown"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-200/80 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Export</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 dark:bg-purple-600 text-white hover:bg-slate-800 dark:hover:bg-purple-500 text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>
        </header>

        {/* Voice Status / Error Banner */}
        {(voiceBanner || isListening || isSpeakingAudio) && (
          <div className="px-4 py-1.5 bg-purple-50/90 dark:bg-purple-950/50 border-b border-purple-200/70 dark:border-purple-500/30 flex items-center justify-center gap-3 text-xs shrink-0 z-20">
            {isListening && (
              <div className="flex items-center gap-2 font-semibold text-purple-800 dark:text-purple-100">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span>
                  {isTalkMode ? 'Talk Mode Listening' : 'Listening'}:{' '}
                  <span className="font-normal italic">
                    {liveInterim || 'Speak naturally into your microphone...'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const txt = inputPrompt.trim();
                    stopVoiceCapture();
                    if (txt) handleSendMessage(txt);
                  }}
                  className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[11px] font-semibold hover:bg-purple-500 cursor-pointer"
                >
                  Send Now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsTalkMode(false);
                    stopVoiceCapture();
                  }}
                  className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                >
                  Stop
                </button>
              </div>
            )}
            {isSpeakingAudio && !isListening && (
              <div className="flex items-center gap-2 font-semibold text-purple-800 dark:text-purple-100">
                <Volume2 className="w-3.5 h-3.5 animate-pulse text-purple-600 dark:text-purple-400" />
                <span>Atlas is speaking aloud...</span>
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5" />
                  <span>Stop Audio</span>
                </button>
              </div>
            )}
            {voiceBanner && (
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-medium">
                <span>{voiceBanner}</span>
                <button
                  type="button"
                  onClick={() => setVoiceBanner(null)}
                  className="p-0.5 rounded-full hover:bg-rose-100 dark:hover:bg-rose-500/20 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Stationary Compact Companion Bar During Active Conversation (OUTSIDE scroll container -> Zero Overlap!) */}
        {navTab === 'chat' && messages.length > 0 && (
          <div className="shrink-0 px-4 pt-2.5 pb-1.5 z-10">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white/90 dark:bg-[#0f1628]/90 backdrop-blur-md px-3.5 py-2 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <CopilotOrb
                  mood={mochiMood}
                  activeAction={mochiAction}
                  actionTrigger={actionTrigger}
                  audioLevel={audioLevel}
                  size="xs"
                  compact
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {companionConfig.persona === 'mochi' ? 'Mochi AI Companion' : 'Atlas AI Companion'}
                  </p>
                  <p className="text-[11px] font-medium text-purple-600 dark:text-purple-400 capitalize">
                    {mochiMood === 'thinking'
                      ? 'Synthesizing...'
                      : mochiMood === 'listening'
                        ? 'Listening...'
                        : mochiMood === 'speaking'
                          ? 'Speaking...'
                          : `${activeModelMeta?.label || companionBadgeLabel}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleTalk}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                    isTalkMode || isListening
                      ? 'border-purple-500 bg-purple-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <AudioLines className={`h-3.5 w-3.5 ${isListening ? 'animate-pulse' : ''}`} />
                  <span>{isTalkMode ? 'Talking' : 'Talk'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNavTab('studio')}
                  className="inline-flex items-center gap-1 rounded-full border border-purple-200 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-200 hover:brightness-105 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Appearance</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 chat-scrollbar min-h-0">
          {navTab === 'scheduled' ? (
            <ScheduledPromptsPanel
              tasks={scheduledTasks}
              onAdd={addScheduledTask}
              onToggle={toggleScheduledTask}
              onDelete={deleteScheduledTask}
              onRunNow={(prompt) => handleSendMessage(prompt)}
            />
          ) : navTab === 'library' ? (
            <MediaLibraryPanel
              items={libraryItems}
              onAskAboutItem={(item) => {
                setNavTab('chat');
                handleSendMessage(
                  `Please inspect "${item.name}" and explain its key points clearly.`,
                  [item],
                );
              }}
              onDeleteItem={removeLibraryItem}
            />
          ) : navTab === 'acts' ? (
            <ActsGalleryPanel
              onTriggerAct={triggerManualAct}
              activeAction={mochiAction}
              actionTrigger={actionTrigger}
            />
          ) : navTab === 'campus' ? (
            <CampusMindPanel
              onAskAtlas={(q: string) => {
                setNavTab('chat');
                handleSendMessage(q);
              }}
            />
          ) : navTab === 'materials' ? (
            <MaterialsVaultPanel
              onAskAtlas={(q: string) => {
                setNavTab('chat');
                handleSendMessage(q);
              }}
            />
          ) : navTab === 'bookmarks' ? (
            <BookmarksPanel
              bookmarks={bookmarks}
              onRemove={removeBookmark}
              onReask={(q: string) => {
                setNavTab('chat');
                handleSendMessage(q);
              }}
            />
          ) : navTab === 'studio' ? (
            <AtlasStudioInlinePanel
              activeAction={mochiAction}
              actionTrigger={actionTrigger}
            />
          ) : messages.length === 0 ? (
            /* Centered Clean Landing Hero Stage */
            <div className="min-h-full flex flex-col items-center justify-center py-6 max-w-4xl mx-auto">
              <div className="w-full flex flex-col items-center space-y-5">
                {/* Clean Luminous 3D Companion (no noisy text pills/overlays) */}
                <CopilotOrb
                  mood={mochiMood}
                  activeAction={mochiAction}
                  actionTrigger={actionTrigger}
                  audioLevel={audioLevel}
                  size="md"
                  showActPill={false}
                  showStatusPill={false}
                  showPresetBadge={false}
                  showQuickActions={false}
                />

                {/* Clean Personalized Greeting */}
                <div className="text-center space-y-1">
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {greetingTime}, {user?.name?.split(' ')[0] || 'Scholar'}
                  </h1>
                  <p className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
                    What can{' '}
                    <span className="bg-linear-to-r from-indigo-600 via-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
                      Atlas
                    </span>{' '}
                    help you solve today?
                  </p>
                </div>

                {/* Centered Multimodal Prompt Box */}
                <CopilotPromptBox
                  inputPrompt={inputPrompt}
                  setInputPrompt={setInputPrompt}
                  typedPlaceholder={typedPlaceholder}
                  onSubmit={() => handleSendMessage()}
                  isLoading={isLoading}
                  writingStyle={writingStyle}
                  setWritingStyle={setWritingStyle}
                  includeCitations={includeCitations}
                  setIncludeCitations={setIncludeCitations}
                  attachedContext={attachedContext}
                  onClearContext={clearAttachedContext}
                  onOpenAttachPopover={handleQuickAttach}
                  attachments={attachments}
                  onAddFiles={addAttachmentFiles}
                  onRemoveAttachment={removeAttachment}
                  isListening={isListening}
                  isTalkMode={isTalkMode}
                  onToggleVoiceMic={handleToggleMic}
                  onToggleTalkMode={handleToggleTalk}
                />

                {/* Dynamically Auto-Generated Suggested Prompts (Zero Hardcoded List!) */}
                <div className="w-full max-w-2xl space-y-2.5 pt-1">
                  <div className="flex items-center justify-end gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => refreshSuggestions('telemetry')}
                      disabled={suggestionsLoading}
                      title="Refresh questions from live campus state"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-800/80 hover:text-purple-700 dark:hover:text-purple-300 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${suggestionsLoading ? 'animate-spin' : ''}`} />
                      <span>{suggestionsSource === 'ai-synthesized' ? 'AI Fresh' : 'Refresh'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => refreshSuggestions('ai')}
                      disabled={suggestionsLoading}
                      title="Ask AI to synthesize fresh study & project prompts"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-purple-600 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-500/15 transition cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Generate New</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {exampleCards.map((card, i) => (
                      <button
                        key={card.id || `${card.category}-${i}`}
                        type="button"
                        onClick={() => handleSendMessage(card.text)}
                        className="group p-3.5 rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/85 dark:bg-[#0f1628]/80 backdrop-blur-md hover:border-purple-300 dark:hover:border-purple-500/50 hover:shadow-md hover:shadow-purple-500/5 transition-all text-left flex flex-col justify-between gap-2 cursor-pointer"
                      >
                        <p className="text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-purple-900 dark:group-hover:text-white transition-colors">
                          {card.text}
                        </p>
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                          <span>{card.category}</span>
                          <ArrowUp className="w-3 h-3 rotate-45 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Centered Conversation Thread Stream */
            <div className="max-w-3xl mx-auto py-5 space-y-6 pb-8">
              {messages.map((msg, mIdx) => {
                const isSaved = bookmarks.some((b) => b.id === msg.id);
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 sm:gap-4 ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[86%] sm:max-w-[78%] space-y-2">
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="flex flex-wrap justify-end gap-2">
                            {msg.attachments.map((att) => (
                              <div
                                key={att.id}
                                className="rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xs max-w-[210px]"
                              >
                                {att.kind === 'image' && att.previewUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={att.previewUrl}
                                    alt={att.name}
                                    className="w-40 h-28 object-cover rounded-xl"
                                  />
                                ) : att.kind === 'video' && att.previewUrl ? (
                                  <video
                                    src={att.previewUrl}
                                    controls
                                    className="w-44 h-28 rounded-xl bg-black"
                                  />
                                ) : (
                                  <div className="flex items-center gap-2 px-2 py-1 text-xs">
                                    <FileText className="w-4 h-4 text-purple-600 shrink-0" />
                                    <span className="truncate font-semibold">{att.name}</span>
                                    <span className="text-[10px] text-slate-400">
                                      {formatFileSize(att.size)}
                                    </span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="rounded-3xl rounded-tr-lg bg-linear-to-br from-slate-900 to-indigo-950 dark:from-purple-600 dark:to-indigo-700 text-white px-4.5 py-3 text-sm leading-relaxed shadow-sm">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full space-y-3">
                        <div className="flex gap-3 items-start">
                          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-purple-200/80 dark:border-purple-500/40 bg-white dark:bg-slate-900 shadow-2xs mt-0.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={companionIconSrc}
                              alt="Atlas"
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-3">
                            {msg.agentSteps && msg.agentSteps.length > 0 && (
                              <AgentReasoningView
                                steps={msg.agentSteps}
                                isExpanded={!!expandedReasoningIds[msg.id]}
                                onToggle={() => toggleReasoning(msg.id)}
                                isProcessing={false}
                              />
                            )}

                            {/* Rich ChatGPT-Grade Markdown, Tables & Code Rendering */}
                            <div className="rounded-3xl border border-slate-200/85 dark:border-slate-800 bg-white/95 dark:bg-[#0f1628]/95 backdrop-blur-md p-5 sm:p-6 shadow-xs">
                              <MarkdownRenderer content={msg.content} />

                              {/* Grounded Clickable Sources (ONLY shown when actual sources were used) */}
                              {msg.citations && msg.citations.length > 0 && (
                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <BookOpenCheck className="w-3.5 h-3.5 text-purple-500" />
                                    <span>Grounded Sources Used</span>
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {msg.citationDetails && msg.citationDetails.length > 0
                                      ? msg.citationDetails.map((cit) =>
                                          cit.route ? (
                                            <Link
                                              key={cit.id}
                                              href={cit.route}
                                              title={cit.summary}
                                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-purple-400 hover:text-purple-700 dark:hover:text-purple-200 transition"
                                            >
                                              <ExternalLink className="w-3 h-3 text-purple-500" />
                                              <span>{cit.title}</span>
                                            </Link>
                                          ) : (
                                            <span
                                              key={cit.id}
                                              title={cit.summary}
                                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                                            >
                                              <FileText className="w-3 h-3 text-purple-500" />
                                              <span>{cit.title}</span>
                                            </span>
                                          ),
                                        )
                                      : msg.citations.map((cit, i) => (
                                          <span
                                            key={i}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                                          >
                                            <ExternalLink className="w-3 h-3" />
                                            <span>{cit}</span>
                                          </span>
                                        ))}
                                  </div>
                                </div>
                              )}

                              {/* Answer Presentation Toolbar (Copy, Download Answer, Read Aloud, Regenerate, Bookmark) */}
                              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 relative">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyMessage(msg)}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                  >
                                    {copiedMsgId === msg.id ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                          Copied
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>

                                  {/* Download Answer Dropdown */}
                                  <div className="relative">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDownloadMenuMsgId(
                                          downloadMenuMsgId === msg.id ? null : msg.id,
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-500/15 hover:text-purple-700 dark:hover:text-purple-200 transition cursor-pointer"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>Download</span>
                                      <ChevronDown className="w-3 h-3 opacity-70" />
                                    </button>

                                    {downloadMenuMsgId === msg.id && (
                                      <>
                                        <div
                                          className="fixed inset-0 z-30"
                                          onClick={() => setDownloadMenuMsgId(null)}
                                        />
                                        <div className="absolute left-0 bottom-full mb-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1628] shadow-xl p-1 z-40 text-xs">
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadAnswer(msg, 'md', mIdx)}
                                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                          >
                                            <FileCode2 className="w-3.5 h-3.5 text-purple-500" />
                                            <span>Markdown (.md)</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadAnswer(msg, 'txt', mIdx)}
                                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                          >
                                            <FileText className="w-3.5 h-3.5 text-sky-500" />
                                            <span>Plain Text (.txt)</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadAnswer(msg, 'print', mIdx)}
                                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                          >
                                            <Printer className="w-3.5 h-3.5 text-emerald-500" />
                                            <span>Print / Save PDF</span>
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      isSpeakingAudio ? stopSpeech() : speakAnswer(msg.content)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                  >
                                    {isSpeakingAudio ? (
                                      <>
                                        <Square className="w-3 h-3 text-rose-500" />
                                        <span>Stop</span>
                                      </>
                                    ) : (
                                      <>
                                        <Volume2 className="w-3.5 h-3.5" />
                                        <span>Listen</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => regenerateResponse(msg.id)}
                                    disabled={isLoading}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Regenerate</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleBookmark(msg)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                      isSaved
                                        ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <Bookmark className="w-3.5 h-3.5" />
                                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                                  </button>
                                </div>

                                {msg.activeModel && (
                                  <span className="text-[10.5px] font-mono text-slate-400">
                                    {msg.activeModel}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Contextual Auto-Generated Follow-Ups */}
                            {mIdx === messages.length - 1 &&
                              msg.suggestedFollowUps &&
                              msg.suggestedFollowUps.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {msg.suggestedFollowUps.map((f, fIdx) => (
                                    <button
                                      key={fIdx}
                                      type="button"
                                      onClick={() => handleSendMessage(f)}
                                      className="text-xs font-medium px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-[#0f1628]/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-purple-400 dark:hover:border-purple-500 hover:text-purple-700 dark:hover:text-purple-200 transition shadow-2xs cursor-pointer"
                                    >
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-purple-200/80 dark:border-purple-500/40 bg-white dark:bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={companionIconSrc}
                      alt="Atlas thinking"
                      className="w-full h-full object-cover animate-pulse"
                    />
                  </div>
                  <div className="flex-1 rounded-3xl border border-purple-200/70 dark:border-purple-500/30 bg-white/90 dark:bg-[#0f1628]/90 p-5 text-xs text-slate-500 dark:text-slate-400 space-y-2.5">
                    <div className="flex items-center gap-2 font-semibold text-purple-700 dark:text-purple-300">
                      <Layers className="w-4 h-4 animate-spin" />
                      <span>Atlas is thinking &amp; verifying context...</span>
                    </div>
                    <div className="space-y-2 animate-pulse">
                      <div className="h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded w-3/4" />
                      <div className="h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded w-1/2" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Bottom Centered Follow-up Bar (with Multimodal Upload + Clarity + Mic + Talk) */}
        {navTab === 'chat' && messages.length > 0 && (
          <div className="shrink-0 px-3 sm:px-6 pb-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/70 bg-white/75 dark:bg-[#0B101E]/85 backdrop-blur-xl z-20">
            <input
              ref={bottomFileInputRef}
              type="file"
              multiple
              accept="*/*"
              onChange={(e) => {
                if (e.target.files?.length) {
                  addAttachmentFiles(e.target.files);
                  e.target.value = '';
                }
                setShowBottomAttachMenu(false);
              }}
              className="hidden"
            />

            <div className="max-w-3xl mx-auto space-y-2">
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 px-1">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs shadow-2xs"
                    >
                      {att.kind === 'image' && att.previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={att.previewUrl}
                          alt={att.name}
                          className="w-5 h-5 rounded object-cover"
                        />
                      ) : att.kind === 'video' ? (
                        <Film className="w-3.5 h-3.5 text-fuchsia-500" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-purple-500" />
                      )}
                      <span className="max-w-[140px] truncate font-semibold text-[11px]">
                        {att.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(att.id)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-2xl sm:rounded-full border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#0f1628] shadow-lg px-2.5 py-1.5 flex items-center gap-1.5 sm:gap-2 focus-within:border-purple-400 dark:focus-within:border-purple-500">
                {/* + File/Photo/Video Upload Button */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBottomAttachMenu(!showBottomAttachMenu);
                      setShowBottomClarityMenu(false);
                    }}
                    title="Attach photos, videos, files, or campus context"
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-purple-100 dark:hover:bg-purple-500/20 hover:text-purple-700 transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  {showBottomAttachMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowBottomAttachMenu(false)}
                      />
                      <div className="absolute left-0 bottom-full mb-2 w-64 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1628] shadow-2xl p-1.5 z-40 text-xs space-y-1">
                        <button
                          type="button"
                          onClick={() => bottomFileInputRef.current?.click()}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-500/15 font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 cursor-pointer"
                        >
                          <ImageIcon className="w-4 h-4 text-purple-500" />
                          <span>Upload Photo, Video, PDF, File</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleQuickAttach('academics');
                            setShowBottomAttachMenu(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Pin Attendance Snapshot
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Compact Clarity Picker */}
                <div className="relative hidden sm:block">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBottomClarityMenu(!showBottomClarityMenu);
                      setShowBottomAttachMenu(false);
                    }}
                    title="Response Clarity Style"
                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>
                      {FOLLOWUP_CLARITY_OPTIONS.find((s) => s.id === writingStyle)?.label ||
                        'Balanced'}
                    </span>
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {showBottomClarityMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowBottomClarityMenu(false)}
                      />
                      <div className="absolute left-0 bottom-full mb-2 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1628] shadow-xl p-1 z-40 text-xs">
                        {FOLLOWUP_CLARITY_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setWritingStyle(opt.id);
                              setShowBottomClarityMenu(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer ${
                              writingStyle === opt.id
                                ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 font-bold'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {writingStyle === opt.id && <Check className="w-3 h-3" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <input
                  type="text"
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Message Atlas, attach media, or ask a follow-up..."
                  className="flex-1 min-w-0 bg-transparent px-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none caret-purple-600 dark:caret-purple-400"
                />

                {/* Mic Dictation Button */}
                <button
                  type="button"
                  onClick={handleToggleMic}
                  aria-label={isListening ? 'Stop voice dictation' : 'Voice dictation'}
                  title={isListening ? 'Stop Listening' : 'Voice-to-Text Dictation'}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                    isListening && !isTalkMode
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isListening && !isTalkMode ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                {/* Hands-free Talk Mode Button */}
                <button
                  type="button"
                  onClick={handleToggleTalk}
                  title="Hands-free Talk mode"
                  className={`hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-xs font-semibold transition cursor-pointer shrink-0 ${
                    isTalkMode
                      ? 'bg-linear-to-r from-purple-600 to-fuchsia-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <AudioLines className={`w-3.5 h-3.5 ${isTalkMode ? 'animate-pulse' : ''}`} />
                  <span>Talk</span>
                </button>

                {/* Send */}
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={(!inputPrompt.trim() && attachments.length === 0) || isLoading}
                  aria-label="Send follow-up message"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                    (inputPrompt.trim() || attachments.length > 0) && !isLoading
                      ? 'bg-slate-900 dark:bg-purple-600 text-white hover:bg-slate-800 dark:hover:bg-purple-500 shadow-sm'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AiConfigModal
        isOpen={showApiKeyModal}
        onClose={() => setShowApiKeyModal(false)}
        selectedModel={selectedModel}
        selectedModelId={selectedModelId}
        modelCatalog={modelCatalog}
        currentKey={userApiKey}
        onSave={saveModelSettings}
      />

      <SearchThreadModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        messages={messages}
        history={recentHistory}
        bookmarks={bookmarks}
        onSelectQuery={(q) => {
          setNavTab('chat');
          handleSendMessage(q);
        }}
      />

      <HelpGuideModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
      />
    </div>
  );
}
