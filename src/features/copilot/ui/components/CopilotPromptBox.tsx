'use client';

import React, { useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Paperclip,
  Sparkles,
  X,
} from 'lucide-react';

export interface AttachedContextOption {
  label: string;
  summary: string;
}

interface CopilotPromptBoxProps {
  show: boolean;
  inputPrompt: string;
  setInputPrompt: (v: string) => void;
  typedPlaceholder: string;
  citationsEnabled: boolean;
  setCitationsEnabled: (v: boolean) => void;
  writingStyle: string;
  setWritingStyle: (style: string) => void;
  attachedContext: AttachedContextOption | null;
  setAttachedContext: (ctx: AttachedContextOption | null) => void;
  availableAttachments?: AttachedContextOption[];
  onSubmit: () => void;
  disabled?: boolean;
}

const WRITING_STYLES = [
  { id: 'balanced', label: 'Balanced Clarity' },
  { id: 'concise', label: 'Concise & Bullet Points' },
  { id: 'academic', label: 'Deep Academic Brief' },
  { id: 'coding', label: 'Code & Architecture First' },
  { id: 'socratic', label: 'Step-by-Step Tutor' },
];

export function CopilotPromptBox({
  show,
  inputPrompt,
  setInputPrompt,
  typedPlaceholder,
  citationsEnabled,
  setCitationsEnabled,
  writingStyle,
  setWritingStyle,
  attachedContext,
  setAttachedContext,
  availableAttachments = [],
  onSubmit,
  disabled,
}: CopilotPromptBoxProps) {
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const activeStyleLabel =
    WRITING_STYLES.find((s) => s.id === writingStyle)?.label || 'Writing Style';

  return (
    <div
      className={`relative w-full bg-white dark:bg-[#0f1523]/95 rounded-3xl border border-slate-200/90 dark:border-slate-700/70 shadow-[0_10px_35px_-8px_rgba(15,23,42,0.08)] p-4 mb-5 transition-all duration-700 ease-out focus-within:border-purple-400 focus-within:shadow-[0_14px_45px_-8px_rgba(168,85,247,0.18)] backdrop-blur-md ${
        show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      {attachedContext && (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-purple-200 dark:border-purple-500/35 bg-purple-50/80 dark:bg-purple-500/15 px-3 py-1.5 text-xs">
          <span className="truncate font-semibold text-purple-800 dark:text-purple-200">
            📎 Attached Context: {attachedContext.label}
          </span>
          <button
            type="button"
            onClick={() => setAttachedContext(null)}
            className="rounded-full p-0.5 text-purple-600 dark:text-purple-300 hover:bg-purple-200/50 cursor-pointer"
            aria-label="Remove attached context"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-start gap-3">
        <Sparkles className="w-4 h-4 text-purple-500 mt-1 shrink-0 animate-pulse" />
        <div className="relative w-full">
          <textarea
            rows={2}
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSubmit();
              }
            }}
            className="w-full bg-transparent resize-none text-sm text-slate-800 dark:text-slate-100 focus:outline-none leading-relaxed z-10 relative"
          />
          {!inputPrompt && (
            <div className="absolute top-0 left-0 text-sm text-slate-400 pointer-events-none select-none flex items-center overflow-hidden max-w-full">
              <span className="truncate">{typedPlaceholder}</span>
              <span className="w-0.5 h-4 bg-purple-500 ml-0.5 inline-block animate-cursor shrink-0" />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="relative flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAttachMenuOpen((v) => !v);
              setStyleMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
            <span>Attach Context</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStyleMenuOpen((v) => !v);
              setAttachMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <span>{activeStyleLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {attachMenuOpen && (
            <div className="absolute bottom-11 left-0 z-30 w-64 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl space-y-1">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Attach Live Academic Context
              </p>
              {availableAttachments.length > 0 ? (
                availableAttachments.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setAttachedContext(opt);
                      setAttachMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-500/20 cursor-pointer"
                  >
                    <span className="truncate">{opt.label}</span>
                    {attachedContext?.label === opt.label && (
                      <Check className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                    )}
                  </button>
                ))
              ) : (
                <p className="px-2 py-1.5 text-xs text-slate-400">
                  Campus sync data attaches automatically once loaded.
                </p>
              )}
            </div>
          )}

          {styleMenuOpen && (
            <div className="absolute bottom-11 left-24 z-30 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl space-y-0.5">
              {WRITING_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setWritingStyle(st.id);
                    setStyleMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                    writingStyle === st.id
                      ? 'bg-purple-50 dark:bg-purple-500/25 text-purple-700 dark:text-purple-200'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{st.label}</span>
                  {writingStyle === st.id && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={citationsEnabled}
              aria-label="Toggle citations"
              onClick={() => setCitationsEnabled(!citationsEnabled)}
              className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 cursor-pointer ${
                citationsEnabled ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                  citationsEnabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Citation
            </span>
          </label>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!inputPrompt.trim() || disabled}
            aria-label="Send prompt"
            className="w-9 h-9 rounded-full bg-slate-900 dark:bg-purple-600 text-white flex items-center justify-center shadow-xs hover:bg-slate-800 dark:hover:bg-purple-500 active:scale-90 transition-all disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
}
