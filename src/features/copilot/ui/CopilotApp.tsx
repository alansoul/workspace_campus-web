'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  Plus,
  ArrowUp,
  MessageSquare,
  History,
  Compass,
  FolderOpen,
  Bookmark,
  Settings,
  HelpCircle,
  ChevronDown,
  Bot,
  ExternalLink,
  Layers,
  Mic,
  MicOff,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { ObsidianMoonToggle } from '@/components/ui/ObsidianMoonToggle';
import { useCopilotOrchestrator } from '../hooks/useCopilotOrchestrator';
import { CopilotOrb } from './components/CopilotOrb';
import { CopilotPromptBox } from './components/CopilotPromptBox';
import { AiConfigModal } from './components/AiConfigModal';

export function CopilotApp() {
  const { user } = useAuthSession();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [configModalTab, setConfigModalTab] = useState<'engine' | 'mochi'>('engine');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<string>('All');
  const [quotaWarning] = useState(false);

  const {
    greeting,
    inputPrompt,
    setInputPrompt,
    typedPlaceholder,
    citationsEnabled,
    setCitationsEnabled,
    selectedModel,
    activeNav,
    setActiveNav,
    messages,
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

  return (
    <div className="flex h-[calc(100dvh-56px)] min-h-[540px] w-full bg-[#FAFBFD] text-slate-800 font-sans overflow-hidden select-none">
      <style jsx global>{`
        @keyframes orbFloating {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-11px) scale(1.02); }
        }
        @keyframes shadowPulsing {
          0%, 100% { transform: scale(1); opacity: 0.38; }
          50% { transform: scale(0.82); opacity: 0.18; }
        }
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .animate-orb-float { animation: orbFloating 4.4s ease-in-out infinite; }
        .animate-shadow-pulse { animation: shadowPulsing 4.4s ease-in-out infinite; }
        .animate-cursor { animation: cursorBlink 1s infinite; }
      `}</style>

      {/* Collapsible Left Navigation Rail */}
      <aside
        className={`${
          isSidebarExpanded ? 'w-52 px-3 items-stretch' : 'w-16 items-center'
        } shrink-0 flex flex-col justify-between py-5 bg-white border-r border-slate-200/80 z-20 transition-all duration-300 ease-out ${
          showShell ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'
        }`}
      >
        <div className={`flex flex-col gap-5 w-full ${isSidebarExpanded ? 'items-stretch' : 'items-center'}`}>
          <div className={`flex items-center ${isSidebarExpanded ? 'justify-between px-1' : 'flex-col gap-2'}`}>
            <Link
              href="/dashboard"
              className="w-10 h-10 rounded-2xl overflow-hidden shadow-md hover:scale-105 active:scale-95 transition-all shrink-0"
              title="Back to Dashboard"
            >
              <Image src="/icons/mochi.svg" alt="Mochi AI" width={40} height={40} className="w-10 h-10 object-cover" />
            </Link>
            <button
              type="button"
              onClick={() => setIsSidebarExpanded((v) => !v)}
              title={isSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={isSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              {isSidebarExpanded ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>

          <nav className={`flex flex-col gap-1.5 w-full ${isSidebarExpanded ? 'px-0' : 'px-2 items-center'}`}>
            {[
              { id: 'chat', icon: MessageSquare, tooltip: 'Orchestrator' },
              { id: 'history', icon: History, tooltip: 'History' },
              { id: 'explore', icon: Compass, tooltip: 'Campus Mind' },
              { id: 'vault', icon: FolderOpen, tooltip: 'Materials' },
              { id: 'saved', icon: Bookmark, tooltip: 'Bookmarks' },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  title={item.tooltip}
                  className={`${
                    isSidebarExpanded ? 'w-full px-3 justify-start gap-2.5' : 'w-10 justify-center'
                  } h-10 rounded-xl flex items-center transition-all cursor-pointer ${
                    isActive
                      ? 'bg-sky-50 text-sky-700 font-semibold shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {isSidebarExpanded && <span className="text-xs truncate">{item.tooltip}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className={`flex flex-col gap-2.5 ${isSidebarExpanded ? 'items-stretch' : 'items-center'}`}>
          <button
            title="Help"
            className={`${
              isSidebarExpanded ? 'w-full px-3 justify-start gap-2.5' : 'w-9 justify-center'
            } h-9 rounded-xl flex items-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            {isSidebarExpanded && <span className="text-xs">Help</span>}
          </button>
          <button
            onClick={() => setIsConfigModalOpen(true)}
            title="AI Settings & API Keys"
            className={`${
              isSidebarExpanded ? 'w-full px-3 justify-start gap-2.5' : 'w-9 justify-center'
            } h-9 rounded-xl flex items-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {isSidebarExpanded && <span className="text-xs">Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main Canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header
          className={`h-16 shrink-0 flex items-center justify-between px-4 sm:px-8 border-b border-slate-200/70 bg-white sticky top-0 z-10 transition-all duration-700 ease-out ${
            showShell ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
  onClick={() => setIsConfigModalOpen(true)}
  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:border-purple-300 transition cursor-pointer"
>
              <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
              <span>{selectedModel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-purple-50 border border-purple-200/60 text-[11px] font-semibold text-purple-700">
              <Layers className="w-3 h-3" /> Multi-Agent Active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <ObsidianMoonToggle size={48} />

            <button
              onClick={() => {
                setConfigModalTab('mochi');
                setIsConfigModalOpen(true);
              }}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-purple-200 bg-purple-50 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize Mochi</span>
            </button>

            <button className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200/80 bg-white text-xs font-medium text-slate-500 hover:text-slate-800 hover:border-slate-300 transition">
              <Search className="w-3.5 h-3.5" />
              <span>Search thread</span>
            </button>

            <button
              onClick={resetThread}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xs hover:bg-slate-800 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Thread</span>
            </button>
          </div>
        </header>

        {/* Center Workspace */}
        <main className="flex-1 overflow-y-auto px-4 py-4">
          {activeNav === 'history' ? (
            <div className="max-w-3xl mx-auto py-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Tracked Questions &amp; Prompt Log
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real history of questions asked across AI, Academics, Marketplace, and Chat ({questionHistory.length} saved).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {questionHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Clear History
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveNav('chat')}
                    className="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Back to Copilot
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
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {questionHistory.filter((q) => historyFilter === 'All' || q.category === historyFilter).length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">No tracked questions yet</p>
                  <p className="text-xs text-slate-500">
                    Ask Mochi AI anything about attendance, timetables, notices, or freelance bounties to build your personal activity log.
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
                        onClick={() => {
                          setActiveNav('chat');
                          void handleSendMessage(entry.question);
                        }}
                        className="w-full text-left rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-sky-300 transition flex items-start justify-between gap-4 cursor-pointer"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                            {entry.question}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                              {entry.category}
                            </span>
                            <span className="font-mono uppercase">{entry.provider}</span>
                            <span>{new Date(entry.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-sky-600">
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
                className={`text-center mb-5 space-y-0.5 transition-all duration-700 ease-out delay-100 ${
                  showHeading ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                }`}
              >
                <h1 className="text-2xl sm:text-[28px] font-semibold text-slate-900 tracking-tight">
                  {greeting}, {firstName}
                </h1>
                <p className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-800">
                What&apos;s on{' '}
                <span className="text-transparent bg-clip-text bg-linear-to-r from-purple-600 via-pink-500 to-purple-600 font-bold">
                  your mind?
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
                onSubmit={() => handleSendMessage()}
              />

              <div className="w-full">
                <p
                  className={`text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2.5 px-1 transition-all duration-700 ${
                    showCards ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  GET STARTED WITH AN EXAMPLE BELOW
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {exampleCards.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={index}
                        onClick={() => handleSendMessage(item.title)}
                        style={{ transitionDelay: `${index * 110 + 200}ms` }}
                        className={`group bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col justify-between h-28 cursor-pointer hover:border-purple-300 hover:shadow-md hover:-translate-y-1 transition-all duration-700 ease-out ${
                          showCards ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
                        }`}
                      >
                        <h3 className="text-xs font-medium text-slate-700 leading-snug line-clamp-3 group-hover:text-slate-900">
                          {item.title}
                        </h3>
                        <div className="flex items-center justify-between pt-2">
                          <div className="w-6 h-6 rounded-lg bg-slate-50 group-hover:bg-purple-50 text-slate-400 group-hover:text-purple-600 flex items-center justify-center transition">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                            {item.category}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-24">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-sm">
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
                    <p className="text-xs font-bold text-slate-800">Mochi AI Companion</p>
                    <p className="text-[11px] text-purple-600 font-medium capitalize">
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
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isListeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListeningVoice ? 'Stop Mic' : 'Talk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfigModalTab('mochi');
                      setIsConfigModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Appearance</span>
                  </button>
                </div>
              </div>
              {messages.map((msg) => (
                <div key={msg.id} className="space-y-3">
                  {msg.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl bg-slate-900 text-white px-5 py-3.5 text-sm shadow-xs leading-relaxed">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-4 items-start">
                      <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>

                      <div className="flex-1 space-y-3">
                        {/* Agent reasoning hidden so only the clean answer appears */}
                        {msg.content && (
                          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 text-sm text-slate-800 shadow-xs leading-relaxed space-y-2.5">
                            <div className="whitespace-pre-line">{msg.content}</div>

                            {msg.citations && msg.citations.length > 0 && (
                              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-semibold text-slate-400">Sources:</span>
                                {msg.citations.map((cite, i) => (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium text-[11px] flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3 text-slate-400" />
                                    {cite}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {msg.suggestedFollowUps && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {msg.suggestedFollowUps.map((prompt, i) => (
                              <button
                                key={i}
                                onClick={() => handleSendMessage(prompt)}
                                className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:border-purple-300 hover:text-purple-700 transition shadow-2xs"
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
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Footer input when conversation is active */}
        {messages.length > 0 && activeNav !== 'history' && (
          <footer className="p-4 bg-white border-t border-slate-200/80">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs p-2 flex items-center gap-2">
              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask Copilot a follow-up or query next class..."
                className="flex-1 bg-transparent px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleVoiceTalk}
                title={isListeningVoice ? 'Stop microphone' : 'Talk to Mochi'}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition ${
                  isListeningVoice
                    ? 'bg-rose-500 text-white'
                    : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
                }`}
              >
                {isListeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputPrompt.trim() || isProcessing}
                className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 transition disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </footer>
        )}
      </div>
      
    {/* Model & Mochi Studio Config Modal */}
      {isConfigModalOpen && (
        <AiConfigModal
          key={configModalTab}
          isOpen={isConfigModalOpen}
          initialTab={configModalTab}
          onClose={() => setIsConfigModalOpen(false)}
          quotaWarning={quotaWarning}
        />
      )}
    </div>
  );
}