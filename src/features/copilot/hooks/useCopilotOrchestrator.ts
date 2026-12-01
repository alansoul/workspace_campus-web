'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { copilotService, COPILOT_MODEL_CATALOG } from '../services/copilot.service';
import { academicsService } from '@/features/academics/services/academics.service';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { recordAskedQuestion } from '@/features/dashboard/utils/activityTracker';
import {
  AgentStep,
  BookmarkedCopilotItem,
  CopilotAttachment,
  CopilotFolder,
  CopilotMessage,
  CopilotModelCatalogItem,
  CopilotProviderId,
  CopilotSavedThread,
  ExampleStarter,
  ScheduledPromptTask,
} from '../types/copilot.types';
import { MochiAction, MochiMood } from '../types/mochi.types';
import {
  ATLAS_ANIMATIONS,
  matchAtlasActsForPrompt,
  pickRandomAtlasAct,
} from '../engine/atlasAnimations';
import { useMochiConfig } from './useMochiConfig';
import { processFileToCopilotAttachment } from '../utils/mediaAttachments';

export type CopilotNavTab =
  | 'chat'
  | 'scheduled'
  | 'library'
  | 'acts'
  | 'campus'
  | 'materials'
  | 'bookmarks'
  | 'studio';

const BOOKMARKS_KEY = 'northstar_copilot_bookmarks_v2';
const FOLDERS_KEY = 'northstar_copilot_folders_v1';
const THREADS_KEY = 'northstar_copilot_threads_v1';
const LIBRARY_KEY = 'northstar_copilot_media_library_v1';
const SCHEDULED_KEY = 'northstar_copilot_scheduled_v1';

const DEFAULT_SCHEDULED_TASKS: ScheduledPromptTask[] = [
  {
    id: 'sched-morning-brief',
    title: 'Daily Lecture & Attendance Brief',
    prompt: 'Give me a structured table of my lectures today and highlight any courses near the 75% attendance mark.',
    cadence: 'Weekdays',
    enabled: true,
  },
  {
    id: 'sched-exam-sprint',
    title: 'Weekend Exam & Assignment Audit',
    prompt: 'List all active assignments, pending tasks, and upcoming exams ranked by deadline priority.',
    cadence: 'Weekly',
    enabled: false,
  },
];

function buildThreadTitle(messages: CopilotMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser) return 'New Conversation';
  const cleaned = firstUser.content.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 44) return cleaned || 'Media Analysis';
  return `${cleaned.slice(0, 41)}...`;
}

function deriveLocalStarterSuggestions(opts: {
  branch?: string | null;
  semester?: number | null;
  skills?: string[];
  seedOffset?: number;
}): ExampleStarter[] {
  const offset = opts.seedOffset || 0;
  const branch = opts.branch || 'CSE';
  const sem = opts.semester || 1;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = dayNames[new Date().getDay()];
  const skillPool = opts.skills?.length ? opts.skills : ['TypeScript', 'Algorithms', 'System Design'];
  const skillA = skillPool[offset % skillPool.length];
  const skillB = skillPool[(offset + 1) % skillPool.length];

  const dynamicBank: ExampleStarter[] = [
    {
      id: `loc-tt-${offset}`,
      text: `Summarize ${today}'s ${branch} Sem ${sem} lecture schedule and open tasks`,
      category: 'Timetable',
      domain: 'TIMETABLE',
      source: 'workspace',
    },
    {
      id: `loc-att-${offset}`,
      text: `Analyze my ${branch} attendance safety margins against the 75% threshold`,
      category: 'Academics',
      domain: 'ACADEMICS',
      source: 'workspace',
    },
    {
      id: `loc-code-${offset}`,
      text: `Create a concise architecture comparison table for ${skillA} vs ${skillB}`,
      category: skillA,
      domain: 'CODING',
      source: 'workspace',
    },
    {
      id: `loc-media-${offset}`,
      text: `Extract key takeaways or study flashcards from a file, photo, or video I upload`,
      category: 'Multimodal',
      domain: 'MULTIMODAL',
      source: 'workspace',
    },
  ];

  return dynamicBank;
}

function readStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useCopilotOrchestrator() {
  const { user } = useAuthSession();
  const { config: companionConfig } = useMochiConfig();

  const [selectedModel, setSelectedModel] = useState<CopilotProviderId>(() => {
    if (typeof window === 'undefined') return 'system';
    const saved = window.localStorage.getItem('northstar_copilot_provider') as CopilotProviderId | null;
    return saved && ['system', 'gemini', 'groq', 'openai', 'local', 'huggingface'].includes(saved)
      ? saved
      : 'system';
  });
  const [selectedModelId, setSelectedModelId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'auto';
    return window.localStorage.getItem('northstar_copilot_model_id') || 'auto';
  });
  const [modelCatalog, setModelCatalog] = useState<CopilotModelCatalogItem[]>(COPILOT_MODEL_CATALOG);

  const [userApiKey, setUserApiKey] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem('northstar_copilot_api_key') || '';
  });
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);

  const [includeCitations, setIncludeCitations] = useState(true);
  const [writingStyle, setWritingStyle] = useState('balanced');
  const [attachedContext, setAttachedContext] = useState('');
  const [inputPrompt, setInputPromptState] = useState('');

  const [attachments, setAttachments] = useState<CopilotAttachment[]>([]);
  const [libraryItems, setLibraryItems] = useState<CopilotAttachment[]>(() =>
    readStorageJson<CopilotAttachment[]>(LIBRARY_KEY, []),
  );
  const [folders, setFolders] = useState<CopilotFolder[]>(() =>
    readStorageJson<CopilotFolder[]>(FOLDERS_KEY, []),
  );
  const [savedThreads, setSavedThreads] = useState<CopilotSavedThread[]>(() =>
    readStorageJson<CopilotSavedThread[]>(THREADS_KEY, []),
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(() => `thr-${Date.now()}`);
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledPromptTask[]>(() => {
    const saved = readStorageJson<ScheduledPromptTask[] | null>(SCHEDULED_KEY, null);
    return saved && saved.length > 0 ? saved : DEFAULT_SCHEDULED_TASKS;
  });

  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedReasoningIds, setExpandedReasoningIds] = useState<Record<string, boolean>>({});
  const [quotaRemaining, setQuotaRemaining] = useState<number>(20);

  const [mochiMood, setMochiMood] = useState<MochiMood>('idle');
  const [mochiAction, setMochiAction] = useState<MochiAction>('idle');
  const [actionTrigger, setActionTrigger] = useState<number>(0);
  const [recentActIds, setRecentActIds] = useState<string[]>([]);

  const [navTab, setNavTab] = useState<CopilotNavTab>('chat');
  const [bookmarks, setBookmarks] = useState<BookmarkedCopilotItem[]>(() =>
    readStorageJson<BookmarkedCopilotItem[]>(BOOKMARKS_KEY, []),
  );
  const [activeAgentSteps, setActiveAgentSteps] = useState<AgentStep[]>([]);

  const [suggestionSeed, setSuggestionSeed] = useState<number>(0);
  const [suggestionsLoading, setSuggestionsLoading] = useState<boolean>(false);
  const [suggestionsSource, setSuggestionsSource] = useState<string>('workspace-context');
  const [remoteSuggestions, setRemoteSuggestions] = useState<ExampleStarter[]>([]);

  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [typedPlaceholder, setTypedPlaceholder] = useState('');
  const charIndexRef = useRef(0);

  const setInputPrompt = useCallback(
    (val: string) => {
      setInputPromptState(val);
      if (val.length > 0 && mochiMood === 'idle') {
        setMochiAction('typing_curious');
        setActionTrigger((t) => t + 1);
      }
    },
    [mochiMood],
  );

  // Persist Library, Folders, Threads, Scheduled Tasks
  const persistJson = useCallback((key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Handle quota overflow gracefully
    }
  }, []);

  // Load dynamic suggestions + model catalog from backend
  const refreshSuggestions = useCallback(
    async (mode: 'telemetry' | 'ai' = 'telemetry') => {
      const nextSeed = suggestionSeed + 1;
      setSuggestionSeed(nextSeed);
      setSuggestionsLoading(true);
      try {
        const res = await copilotService.fetchDynamicSuggestions({
          seed: nextSeed,
          mode,
        });
        if (res.suggestions && res.suggestions.length > 0) {
          setRemoteSuggestions(res.suggestions);
          setSuggestionsSource(res.source || 'live-telemetry');
          return;
        }

        // Also enrich from live academics cache if backend returned empty
        const [att, tt] = await Promise.allSettled([
          academicsService.getAttendance().catch(() => []),
          academicsService.getTimetable(user?.branch || 'CSE', user?.semester || 1).catch(() => null),
        ]);
        const derived: ExampleStarter[] = [];
        if (att.status === 'fulfilled' && Array.isArray(att.value) && att.value.length > 0) {
          const risk = [...att.value].sort((a, b) => a.attendancePct - b.attendancePct)[0];
          derived.push({
            id: `cli-att-${nextSeed}`,
            text: `Check my ${risk.subject} (${Math.round(risk.attendancePct)}%) attendance margin vs 75%`,
            category: 'Attendance',
            domain: 'ACADEMICS',
            source: 'telemetry',
          });
        }
        if (tt.status === 'fulfilled' && tt.value?.roomNo) {
          derived.push({
            id: `cli-tt-${nextSeed}`,
            text: `What lectures are scheduled in Room ${tt.value.roomNo} today?`,
            category: 'Timetable',
            domain: 'TIMETABLE',
            source: 'telemetry',
          });
        }
        const fallbackLocal = deriveLocalStarterSuggestions({
          branch: user?.branch,
          semester: user?.semester,
          seedOffset: nextSeed,
        });
        setRemoteSuggestions([...derived, ...fallbackLocal].slice(0, 4));
      } finally {
        setSuggestionsLoading(false);
      }
    },
    [suggestionSeed, user?.branch, user?.semester],
  );

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      setSuggestionsLoading(true);
      const [sugRes, catalog] = await Promise.all([
        copilotService.fetchDynamicSuggestions({ seed: 0 }),
        copilotService.fetchModelCatalog(),
      ]);
      if (cancelled) return;
      if (catalog.length > 0) setModelCatalog(catalog);
      if (sugRes.suggestions?.length > 0) {
        setRemoteSuggestions(sugRes.suggestions);
        setSuggestionsSource(sugRes.source || 'live-telemetry');
      }
      setSuggestionsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const exampleCards = useMemo<ExampleStarter[]>(() => {
    if (remoteSuggestions.length > 0) return remoteSuggestions;
    return deriveLocalStarterSuggestions({
      branch: user?.branch,
      semester: user?.semester,
      seedOffset: suggestionSeed,
    });
  }, [remoteSuggestions, suggestionSeed, user?.branch, user?.semester]);

  // Dynamic placeholder rotation driven by the live example cards
  const dynamicPlaceholders = useMemo(() => {
    if (exampleCards.length > 0) {
      return [
        'Ask Atlas anything — coursework, code, photos, videos, or files...',
        ...exampleCards.slice(0, 3).map((c) => `Try: "${c.text}"`),
      ];
    }
    return [
      'Ask Atlas anything — coursework, code, photos, videos, or files...',
      'Upload a photo, video clip, PDF, or code snippet to analyze together...',
    ];
  }, [exampleCards]);

  useEffect(() => {
    if (inputPrompt.trim().length > 0) return;

    const currentString = dynamicPlaceholders[placeholderIndex % dynamicPlaceholders.length];
    let timeout: ReturnType<typeof setTimeout>;

    const typeNextChar = () => {
      if (charIndexRef.current < currentString.length) {
        charIndexRef.current += 1;
        setTypedPlaceholder(currentString.slice(0, charIndexRef.current));
        timeout = setTimeout(typeNextChar, 34);
      } else {
        timeout = setTimeout(() => {
          charIndexRef.current = 0;
          setTypedPlaceholder('');
          setPlaceholderIndex((prev) => (prev + 1) % dynamicPlaceholders.length);
        }, 2800);
      }
    };

    charIndexRef.current = 0;
    timeout = setTimeout(() => {
      setTypedPlaceholder('');
      typeNextChar();
    }, 180);

    return () => clearTimeout(timeout);
  }, [placeholderIndex, inputPrompt, dynamicPlaceholders]);

  // Trigger a prompt-matched random Atlas 3D Act
  const triggerRandomActForText = useCallback(
    (text: string): { id: string; name: string; icon: string } => {
      const pool = matchAtlasActsForPrompt(text);
      const chosen = pickRandomAtlasAct(pool, recentActIds);
      setRecentActIds((prev) => [...prev.slice(-4), chosen.id]);
      setMochiAction(chosen.id);
      setActionTrigger((t) => t + 1);
      return { id: chosen.id, name: chosen.name, icon: chosen.icon };
    },
    [recentActIds],
  );

  // Attachments handler (photos, videos, PDFs, code, documents, any file)
  const addAttachmentFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).slice(0, 6);
      if (list.length === 0) return;
      const threadTitle = buildThreadTitle(messages);
      const processed = await Promise.all(
        list.map((f) => processFileToCopilotAttachment(f, threadTitle)),
      );
      setAttachments((prev) => [...prev, ...processed].slice(0, 6));
      setMochiMood('happy');
      triggerRandomActForText('analyze upload photo file');
    },
    [messages, triggerRandomActForText],
  );

  const removeAttachment = useCallback((id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const clearAttachments = useCallback(() => {
    setAttachments([]);
  }, []);

  const attachAcademicContext = useCallback((summary: string) => {
    setAttachedContext((prev) => (prev ? `${prev}\n• ${summary}` : `• ${summary}`));
    setMochiMood('happy');
  }, []);

  const clearAttachedContext = useCallback(() => {
    setAttachedContext('');
  }, []);

  const saveModelSettings = useCallback(
    (provider: CopilotProviderId, key: string, modelId?: string) => {
      setSelectedModel(provider);
      setUserApiKey(key);
      const resolvedModelId =
        modelId ||
        COPILOT_MODEL_CATALOG.find((m) => m.provider === provider)?.id ||
        'auto';
      setSelectedModelId(resolvedModelId);
      try {
        localStorage.setItem('northstar_copilot_provider', provider);
        localStorage.setItem('northstar_copilot_model_id', resolvedModelId);
        if (key) {
          localStorage.setItem('northstar_copilot_api_key', key);
        } else {
          localStorage.removeItem('northstar_copilot_api_key');
        }
      } catch {
        // Ignore storage error
      }
      setShowApiKeyModal(false);
    },
    [],
  );

  // Sync current thread into savedThreads list
  const upsertSavedThread = useCallback(
    (threadMessages: CopilotMessage[]) => {
      if (threadMessages.length === 0) return;
      const now = new Date().toISOString();
      setSavedThreads((prev) => {
        const existing = prev.find((t) => t.id === activeThreadId);
        const strippedMsgs = threadMessages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            ...a,
            // Avoid bloating localStorage with full multi-MB base64 strings while preserving thumbnail/snippet
            dataUrlOrBase64: a.size < 180_000 ? a.dataUrlOrBase64 : undefined,
          })),
        }));
        const nextThread: CopilotSavedThread = existing
          ? {
              ...existing,
              title: existing.title === 'New Conversation' ? buildThreadTitle(threadMessages) : existing.title,
              updatedAt: now,
              messages: strippedMsgs,
            }
          : {
              id: activeThreadId,
              title: buildThreadTitle(threadMessages),
              folderId: null,
              pinned: false,
              updatedAt: now,
              messages: strippedMsgs,
            };
        const nextList = [nextThread, ...prev.filter((t) => t.id !== activeThreadId)].slice(0, 40);
        persistJson(THREADS_KEY, nextList);
        return nextList;
      });
    },
    [activeThreadId, persistJson],
  );

  const toggleBookmark = useCallback(
    (assistantMsg: CopilotMessage) => {
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === assistantMsg.id);
        let next: BookmarkedCopilotItem[];
        if (exists) {
          next = prev.filter((b) => b.id !== assistantMsg.id);
        } else {
          const msgIdx = messages.findIndex((m) => m.id === assistantMsg.id);
          const precedingUser = msgIdx > 0 ? messages[msgIdx - 1] : null;
          next = [
            {
              id: assistantMsg.id,
              question: precedingUser?.content || 'Atlas Insight',
              answer: assistantMsg.content,
              savedAt: new Date().toLocaleString(),
              citations: assistantMsg.citations,
            },
            ...prev,
          ].slice(0, 40);
        }
        persistJson(BOOKMARKS_KEY, next);
        return next;
      });
    },
    [messages, persistJson],
  );

  const removeBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const next = prev.filter((b) => b.id !== id);
        persistJson(BOOKMARKS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const removeLibraryItem = useCallback(
    (id: string) => {
      setLibraryItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        persistJson(LIBRARY_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  // Folders & Threads operations
  const createFolder = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const folder: CopilotFolder = {
        id: `fld-${Date.now()}`,
        name: clean,
        createdAt: new Date().toISOString(),
      };
      setFolders((prev) => {
        const next = [folder, ...prev].slice(0, 20);
        persistJson(FOLDERS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const deleteFolder = useCallback(
    (folderId: string) => {
      setFolders((prev) => {
        const next = prev.filter((f) => f.id !== folderId);
        persistJson(FOLDERS_KEY, next);
        return next;
      });
      setSavedThreads((prev) => {
        const next = prev.map((t) => (t.folderId === folderId ? { ...t, folderId: null } : t));
        persistJson(THREADS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const togglePinThread = useCallback(
    (threadId: string) => {
      setSavedThreads((prev) => {
        const next = prev.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t));
        persistJson(THREADS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const moveThreadToFolder = useCallback(
    (threadId: string, folderId: string | null) => {
      setSavedThreads((prev) => {
        const next = prev.map((t) => (t.id === threadId ? { ...t, folderId } : t));
        persistJson(THREADS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const renameThread = useCallback(
    (threadId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      setSavedThreads((prev) => {
        const next = prev.map((t) => (t.id === threadId ? { ...t, title: clean } : t));
        persistJson(THREADS_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const deleteSavedThread = useCallback(
    (threadId: string) => {
      setSavedThreads((prev) => {
        const next = prev.filter((t) => t.id !== threadId);
        persistJson(THREADS_KEY, next);
        return next;
      });
      if (threadId === activeThreadId) {
        setMessages([]);
        setActiveThreadId(`thr-${Date.now()}`);
      }
    },
    [activeThreadId, persistJson],
  );

  const loadThread = useCallback(
    (threadId: string) => {
      const found = savedThreads.find((t) => t.id === threadId);
      if (!found) return;
      setActiveThreadId(found.id);
      setMessages(found.messages);
      setNavTab('chat');
      setMochiMood('happy');
    },
    [savedThreads],
  );

  // Scheduled Prompts
  const addScheduledTask = useCallback(
    (task: Omit<ScheduledPromptTask, 'id' | 'enabled'>) => {
      const nextItem: ScheduledPromptTask = {
        ...task,
        id: `sched-${Date.now()}`,
        enabled: true,
      };
      setScheduledTasks((prev) => {
        const next = [nextItem, ...prev];
        persistJson(SCHEDULED_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const toggleScheduledTask = useCallback(
    (id: string) => {
      setScheduledTasks((prev) => {
        const next = prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s));
        persistJson(SCHEDULED_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const deleteScheduledTask = useCallback(
    (id: string) => {
      setScheduledTasks((prev) => {
        const next = prev.filter((s) => s.id !== id);
        persistJson(SCHEDULED_KEY, next);
        return next;
      });
    },
    [persistJson],
  );

  const handleSendMessage = async (
    overridePrompt?: string,
    overrideAttachments?: CopilotAttachment[],
  ) => {
    const rawText = (overridePrompt ?? inputPrompt).trim();
    const activeAttachments = overrideAttachments ?? attachments;
    if ((!rawText && activeAttachments.length === 0) || isLoading) return;

    const queryToSend =
      rawText ||
      `Analyze the ${activeAttachments.length} attached file(s)/media item(s) and explain the key insights.`;

    setNavTab('chat');
    if (!overridePrompt) setInputPrompt('');
    if (!overrideAttachments && activeAttachments.length > 0) {
      // Archive into Media Library cleanly
      setLibraryItems((prev) => {
        const merged = [
          ...activeAttachments.map((a) => ({
            ...a,
            threadTitle: rawText || a.name,
            // Preserve lightweight thumbnail/snippet for library view
            dataUrlOrBase64: a.size < 250_000 ? a.dataUrlOrBase64 : undefined,
          })),
          ...prev,
        ].slice(0, 36);
        persistJson(LIBRARY_KEY, merged);
        return merged;
      });
      setAttachments([]);
    }

    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: queryToSend,
      attachments: activeAttachments.length ? activeAttachments : undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextWithUser = [...messages, userMsg];
    setMessages(nextWithUser);
    setIsLoading(true);
    setMochiMood('thinking');

    const thinkAct = triggerRandomActForText(queryToSend);
    const thinkingSteps: AgentStep[] = [
      {
        agentName: 'Triage Router',
        action: `Routing "${queryToSend.slice(0, 42)}" · ${thinkAct.icon} ${thinkAct.name}`,
        status: 'running',
      },
      {
        agentName: selectedModel === 'local' ? 'Local Edge' : 'Multimodal Synthesizer',
        action: `Executing via ${selectedModelId} (${writingStyle})`,
        status: 'pending',
      },
    ];
    setActiveAgentSteps(thinkingSteps);

    recordAskedQuestion(queryToSend, selectedModel);

    try {
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await copilotService.queryCopilot(
        queryToSend,
        {
          citations: includeCitations,
          model: selectedModelId,
          writingStyle,
          personality: companionConfig.atlasPersonality,
          persona: companionConfig.persona,
          attachedContext: attachedContext || undefined,
          attachments: activeAttachments.length ? activeAttachments : undefined,
          history: historyPayload,
        },
        selectedModel,
        userApiKey || undefined,
      );

      if (response.quotaRemaining !== undefined) {
        setQuotaRemaining(response.quotaRemaining);
      }

      const lower = queryToSend.toLowerCase();
      if (response.quotaExceeded) {
        setMochiMood('alert');
        setMochiAction('startled_shake');
        setActionTrigger((t) => t + 1);
      } else {
        setMochiMood(lower.includes('thank') || lower.includes('great') ? 'happy' : 'speaking');
        triggerRandomActForText(`${queryToSend} ${response.content.slice(0, 140)}`);
      }

      const assistantMsg: CopilotMessage = {
        id: `atlas-${Date.now()}`,
        role: 'assistant',
        content: response.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agentSteps: response.agentSteps,
        citations: response.citations,
        citationDetails: response.citationDetails,
        suggestedFollowUps: response.suggestedFollowUps,
        activeModel: response.activeModel,
        clarityApplied: response.clarityApplied,
        isError: response.quotaExceeded,
      };

      const completedMsgs = [...nextWithUser, assistantMsg];
      setMessages(completedMsgs);
      upsertSavedThread(completedMsgs);
      setExpandedReasoningIds((prev) => ({ ...prev, [assistantMsg.id]: true }));
    } catch {
      setMochiMood('confused');
      setMochiAction('startled_shake');
      setActionTrigger((t) => t + 1);

      const errorMsg: CopilotMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: '⚠️ Connection to Atlas AI was interrupted. Please check your selected Engine key or network connection and retry.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setActiveAgentSteps([]);
    }
  };

  const regenerateResponse = useCallback(
    async (assistantMsgId: string) => {
      if (isLoading) return;
      const idx = messages.findIndex((m) => m.id === assistantMsgId);
      if (idx <= 0) return;
      const userTurn = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
      if (!userTurn) return;
      await handleSendMessage(userTurn.content, userTurn.attachments);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, messages],
  );

  const toggleReasoning = (id: string) => {
    setExpandedReasoningIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleNewChat = () => {
    if (messages.length > 0) upsertSavedThread(messages);
    setMessages([]);
    setAttachments([]);
    setActiveThreadId(`thr-${Date.now()}`);
    setNavTab('chat');
    setMochiMood('idle');
    setMochiAction('celebrate_twirl');
    setActionTrigger((t) => t + 1);
  };

  const triggerManualAct = useCallback((actId: MochiAction) => {
    setMochiAction(actId);
    setActionTrigger((t) => t + 1);
  }, []);

  return {
    user,
    selectedModel,
    setSelectedModel,
    selectedModelId,
    setSelectedModelId,
    modelCatalog,
    userApiKey,
    setUserApiKey,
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
    clearAttachments,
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
    renameThread,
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
    totalAtlasActs: ATLAS_ANIMATIONS.length,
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
    activeAgentSteps,
  };
}
