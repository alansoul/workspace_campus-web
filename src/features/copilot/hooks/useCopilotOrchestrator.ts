'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookmarkedCopilotItem,
  CopilotMessage,
  ExampleStarter,
} from '../types/copilot.types';
import { MochiAction, MochiMood } from '../types/mochi.types';
import { inferMochiMoodFromText } from '../utils/mochi-settings';
import {
  ATLAS_ANIMATIONS,
  matchAtlasActsForPrompt,
  pickRandomAtlasAct,
  playAtlasSound,
} from '../engine/atlasAnimations';
import { useMochiConfig } from './useMochiConfig';
import {
  clearQuestionHistory,
  loadQuestionHistory,
  recordAskedQuestion,
  type TrackedQuestionEntry,
} from '@/features/dashboard/utils/activityTracker';
import { copilotService } from '../services/copilot.service';
import {
  GraduationCap,
  Calendar,
  Briefcase,
  MessagesSquare,
} from 'lucide-react';

const BOOKMARKS_KEY = 'northstar_atlas_bookmarks_v1';

function loadBookmarks(): BookmarkedCopilotItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useCopilotOrchestrator() {
  const { config: companionConfig } = useMochiConfig();

  const [greeting] = useState<string>(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  });

  const [inputPrompt, setInputPromptState] = useState<string>('');
  const [typedPlaceholder, setTypedPlaceholder] = useState<string>('');
  const [citationsEnabled, setCitationsEnabled] = useState<boolean>(true);
  const [selectedModel, setSelectedModel] = useState<string>('Atlas Mind Orchestrator');
  const [writingStyle, setWritingStyle] = useState<string>('balanced');
  const [attachedContext, setAttachedContext] = useState<{
    label: string;
    summary: string;
  } | null>(null);
  const [activeNav, setActiveNav] = useState<string>('chat');

  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkedCopilotItem[]>(() => loadBookmarks());
  const [questionHistory, setQuestionHistory] = useState<TrackedQuestionEntry[]>(() =>
    loadQuestionHistory(),
  );
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [expandedThoughtId, setExpandedThoughtId] = useState<string | null>(null);
  const [mochiMood, setMochiMood] = useState<MochiMood>('idle');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [boopTrigger, setBoopTrigger] = useState<number>(0);
  const [mochiAction, setMochiAction] = useState<MochiAction>('idle');
  const [actionTrigger, setActionTrigger] = useState<number>(0);
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);

  const moodTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypeActionRef = useRef<number>(0);
  const recentActsRef = useRef<string[]>([]);

  const triggerMochiAction = useCallback((action: MochiAction, resetAfterMs = 2600) => {
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    setMochiAction(action);
    if (action !== 'idle') {
      recentActsRef.current = [...recentActsRef.current.slice(-4), action];
      setActionTrigger((c) => c + 1);
      actionTimeoutRef.current = setTimeout(() => {
        setMochiAction('idle');
      }, resetAfterMs);
    }
  }, []);

  const triggerRandomActForContext = useCallback(
    (seedText: string, resetAfterMs = 2800) => {
      const pool = matchAtlasActsForPrompt(seedText);
      const chosen = pickRandomAtlasAct(pool, recentActsRef.current);
      triggerMochiAction(chosen.id, Math.max(resetAfterMs, chosen.dur * 1000));
      return chosen;
    },
    [triggerMochiAction],
  );

  const setInputPrompt = useCallback(
    (value: string) => {
      setInputPromptState(value);
      const now = Date.now();
      if (value.trim().length > 2 && now - lastTypeActionRef.current > 1100) {
        lastTypeActionRef.current = now;
        const codingPool = ATLAS_ANIMATIONS.filter(
          (a) => a.cat === 'Thinking, Coding & Work',
        );
        const chosen = pickRandomAtlasAct(codingPool, recentActsRef.current);
        triggerMochiAction(chosen.id, 1450);
      }
    },
    [triggerMochiAction],
  );

  // Entrance animation flags
  const [showShell, setShowShell] = useState<boolean>(false);
  const [showOrb, setShowOrb] = useState<boolean>(false);
  const [showHeading, setShowHeading] = useState<boolean>(false);
  const [showInputBox, setShowInputBox] = useState<boolean>(false);
  const [showCards, setShowCards] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tShell = setTimeout(() => setShowShell(true), 40);
    const tOrb = setTimeout(() => setShowOrb(true), 120);
    const tHeading = setTimeout(() => setShowHeading(true), 260);
    const tBox = setTimeout(() => setShowInputBox(true), 420);
    const tCards = setTimeout(() => setShowCards(true), 560);

    return () => {
      clearTimeout(tShell);
      clearTimeout(tOrb);
      clearTimeout(tHeading);
      clearTimeout(tBox);
      clearTimeout(tCards);
    };
  }, []);

  // Typewriter effect
  useEffect(() => {
    if (messages.length > 0) return;
    const fullText = 'Ask Atlas anything — schedule, 75% attendance, notes, coding, or bounties...';
    let index = 0;
    const startTimer = setTimeout(() => {
      const typeInterval = setInterval(() => {
        index++;
        setTypedPlaceholder(fullText.slice(0, index));
        if (index >= fullText.length) {
          clearInterval(typeInterval);
        }
      }, 28);
      return () => clearInterval(typeInterval);
    }, 520);
    return () => clearTimeout(startTimer);
  }, [messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  useEffect(() => {
    return () => {
      if (moodTimeoutRef.current) clearTimeout(moodTimeoutRef.current);
      if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    };
  }, []);

  const derivedMochiMood: MochiMood = isListeningVoice
    ? 'listening'
    : isProcessing
      ? 'thinking'
      : inputPrompt.trim().length > 2
        ? inferMochiMoodFromText(inputPrompt)
        : mochiMood;

  const pulseSpeakingMood = useCallback((nextMood: MochiMood) => {
    if (moodTimeoutRef.current) clearTimeout(moodTimeoutRef.current);
    setMochiMood(nextMood);
    if (nextMood === 'happy') {
      setBoopTrigger((c) => c + 1);
    }
    setAudioLevel(0.65);
    moodTimeoutRef.current = setTimeout(() => {
      setAudioLevel(0);
      setMochiMood('idle');
    }, 3200);
  }, []);

  const toggleBookmark = useCallback(
    (msg: CopilotMessage, pairedQuestion?: string) => {
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === msg.id);
        const next = exists
          ? prev.filter((b) => b.id !== msg.id)
          : [
              {
                id: msg.id,
                question: pairedQuestion || 'Saved Atlas Insight',
                answer: msg.content,
                savedAt: new Date().toISOString(),
                actedLabel: msg.actedAnimation
                  ? `${msg.actedAnimation.icon} ${msg.actedAnimation.name}`
                  : undefined,
              },
              ...prev,
            ];
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [],
  );

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputPrompt).trim();
    if (!query || isProcessing) return;

    setActiveNav('chat');

    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: attachedContext
        ? `${query}\n\n[Attached: ${attachedContext.label}]`
        : query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPromptState('');
    setIsProcessing(true);

    const activeProvider =
      typeof window !== 'undefined'
        ? localStorage.getItem('northstar_ai_provider') || 'huggingface'
        : 'huggingface';
    const nextHistory = recordAskedQuestion(query, activeProvider);
    setQuestionHistory(nextHistory);

    // 1. Immediately play a random Thinking/Coding act while querying AI
    const thinkingPool = ATLAS_ANIMATIONS.filter(
      (a) => a.cat === 'Thinking, Coding & Work',
    );
    const thinkingAct = pickRandomAtlasAct(thinkingPool, recentActsRef.current);
    triggerMochiAction(thinkingAct.id, 2600);

    const assistantMsgId = `assistant-${Date.now()}`;
    setExpandedThoughtId(assistantMsgId);

    const pendingMsg: CopilotMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      agentSteps: [
        { agentName: 'Atlas Triage Router', action: 'Parsing intent and campus scope...', status: 'running' },
        { agentName: 'Mind Synthesizer', action: 'Streaming completion...', status: 'pending' },
      ],
      citations: citationsEnabled ? ['Northstar Institutional Registry'] : [],
    };

    setMessages((prev) => [...prev, pendingMsg]);

    try {
      const result = await copilotService.queryOrchestrator(query, {
        citations: citationsEnabled,
        model: selectedModel,
        writingStyle,
        personality: companionConfig.atlasPersonality,
        persona: companionConfig.persona,
        attachedContext: attachedContext?.summary,
      });

      const contentText = result.content || 'Response generated.';
      const chosenAct = triggerRandomActForContext(`${query} ${contentText}`);
      playAtlasSound('sparkle', companionConfig.atlasSoundEnabled);

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: contentText,
                agentSteps: result.agentSteps || [],
                citations: result.citations || [],
                suggestedFollowUps: result.suggestedFollowUps || [],
                actedAnimation: {
                  id: chosenAct.id,
                  name: chosenAct.name,
                  icon: chosenAct.icon,
                },
              }
            : m,
        ),
      );
      const nextReplyMood = inferMochiMoodFromText(query, contentText);
      pulseSpeakingMood(nextReplyMood);
    } catch {
      const fallbackAct = triggerRandomActForContext('sorry error warning', 2000);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content:
                  'Failed to reach the AI engine. Check your network connection or switch provider in AI Engine Settings.',
                agentSteps: [
                  { agentName: 'Orchestrator', action: 'Engine communication error', status: 'completed' },
                ],
                actedAnimation: {
                  id: fallbackAct.id,
                  name: fallbackAct.name,
                  icon: fallbackAct.icon,
                },
              }
            : m,
        ),
      );
      pulseSpeakingMood('alert');
    } finally {
      setIsProcessing(false);
    }
  };

  const exampleCards: ExampleStarter[] = [
    {
      title: 'Calculate my 75% attendance buffer across CSE courses',
      icon: GraduationCap,
      category: 'Academics',
    },
    {
      title: 'Where is my next lecture and lab scheduled today?',
      icon: Calendar,
      category: 'Timetable',
    },
    {
      title: 'Are there any open Flutter or Next.js campus bounties?',
      icon: Briefcase,
      category: 'Marketplace',
    },
    {
      title: 'Summarize recent official announcements and exam notices',
      icon: MessagesSquare,
      category: 'Notices',
    },
  ];

  return {
    greeting,
    inputPrompt,
    setInputPrompt,
    typedPlaceholder,
    citationsEnabled,
    setCitationsEnabled,
    selectedModel,
    setSelectedModel,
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
    clearHistory: () => {
      clearQuestionHistory();
      setQuestionHistory([]);
    },
    isProcessing,
    expandedThoughtId,
    setExpandedThoughtId,
    mochiMood: derivedMochiMood,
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
    resetThread: () => {
      setMessages([]);
      setInputPrompt('');
    },
  };
}
