'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  AudioLines,
  BookOpenCheck,
  Check,
  ChevronDown,
  FileCode2,
  FileText,
  Film,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { CopilotAttachment } from '../../types/copilot.types';
import { formatFileSize } from '../../utils/mediaAttachments';

interface CopilotPromptBoxProps {
  inputPrompt: string;
  setInputPrompt: (val: string) => void;
  typedPlaceholder: string;
  onSubmit: () => void;
  isLoading: boolean;
  writingStyle: string;
  setWritingStyle: (style: string) => void;
  includeCitations: boolean;
  setIncludeCitations: (val: boolean) => void;
  attachedContext: string;
  onClearContext: () => void;
  onOpenAttachPopover: (type: 'academics' | 'timetable' | 'exams') => void;
  attachments: CopilotAttachment[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  isListening?: boolean;
  isTalkMode?: boolean;
  onToggleVoiceMic?: () => void;
  onToggleTalkMode?: () => void;
}

const CLARITY_MODES = [
  { id: 'balanced', label: 'Balanced', desc: 'Direct answer + structured bullets or table' },
  { id: 'concise', label: 'Concise', desc: '1-line answer + tight executive bullets' },
  { id: 'academic', label: 'Deep Academic', desc: 'Summary, methodology, evidence table & next steps' },
  { id: 'coding', label: 'Code & Architecture', desc: 'Clean code blocks, trade-offs & edge cases' },
  { id: 'tutor', label: 'Step-by-Step Tutor', desc: 'Mental model, worked example & practice check' },
];

export function CopilotPromptBox({
  inputPrompt,
  setInputPrompt,
  typedPlaceholder,
  onSubmit,
  isLoading,
  writingStyle,
  setWritingStyle,
  includeCitations,
  setIncludeCitations,
  attachedContext,
  onClearContext,
  onOpenAttachPopover,
  attachments,
  onAddFiles,
  onRemoveAttachment,
  isListening = false,
  isTalkMode = false,
  onToggleVoiceMic,
  onToggleTalkMode,
}: CopilotPromptBoxProps) {
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedStyleObj = CLARITY_MODES.find((s) => s.id === writingStyle) || CLARITY_MODES[0];
  const hasPayload = Boolean(inputPrompt.trim()) || attachments.length > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
      e.target.value = '';
    }
    setShowAttachMenu(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      onAddFiles(files);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative rounded-[28px] border bg-white/95 dark:bg-[#0f1628]/92 backdrop-blur-xl transition-all duration-200 ${
          isDragging
            ? 'border-purple-500 ring-4 ring-purple-500/20 shadow-2xl'
            : 'border-slate-200/90 dark:border-slate-700/80 shadow-[0_18px_50px_rgba(99,102,241,0.10)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.42)] focus-within:border-purple-400/90 dark:focus-within:border-purple-500/70 focus-within:ring-4 focus-within:ring-purple-500/10'
        }`}
      >
        {/* Hidden universal any-file picker */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="*/*"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Attach any photo, video, PDF, or file"
        />

        {/* Pinned Academic Context & Uploaded Media Preview Chips */}
        {(attachedContext || attachments.length > 0) && (
          <div className="px-4 pt-3.5 pb-1 flex flex-wrap gap-2">
            {attachedContext && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-500/15 border border-purple-200/80 dark:border-purple-500/30 text-purple-800 dark:text-purple-200 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span className="truncate max-w-[220px]">Workspace Context Attached</span>
                <button
                  type="button"
                  onClick={onClearContext}
                  aria-label="Remove attached workspace context"
                  className="p-0.5 rounded-full hover:bg-purple-200/60 dark:hover:bg-purple-500/30 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {attachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 shadow-2xs max-w-[230px]"
              >
                {att.kind === 'image' && att.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-7 h-7 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : att.kind === 'video' ? (
                  <span className="w-7 h-7 rounded-lg bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-300 flex items-center justify-center shrink-0">
                    <Film className="w-3.5 h-3.5" />
                  </span>
                ) : att.kind === 'code' ? (
                  <span className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <FileCode2 className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[11px] leading-tight">{att.name}</p>
                  <p className="text-[10px] text-slate-400">
                    {att.durationSec ? `${att.durationSec}s · ` : ''}
                    {formatFileSize(att.size)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="p-0.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Single-cursor Native Textarea (eliminates dual-cursor glitch cleanly) */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-1" />
          <textarea
            rows={2}
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder={
              typedPlaceholder ||
              'Ask Atlas anything — coursework, code, photos, videos, or files...'
            }
            aria-label="Prompt Atlas AI Copilot"
            className="w-full bg-transparent resize-none text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none leading-relaxed caret-purple-600 dark:caret-purple-400"
          />
        </div>

        {/* Bottom Controls Bar */}
        <div className="px-3.5 sm:px-4 pb-3 pt-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 relative">
            {/* + Universal File / Photo / Video / Academic Context Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowAttachMenu(!showAttachMenu);
                  setShowStyleMenu(false);
                }}
                aria-label="Attach files, photos, videos, or academic context"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700/70 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Add Files &amp; Media</span>
              </button>

              {showAttachMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowAttachMenu(false)} />
                  <div className="absolute left-0 bottom-full mb-2 w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1628] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-500/15 transition flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Upload Photos, Videos &amp; Files
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          PNG/JPG, MP4/WebM, PDF, code, docs, CSV
                        </p>
                      </div>
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Quick Campus Data
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAttachPopover('academics');
                        setShowAttachMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 transition flex items-center gap-2 cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-purple-500" />
                      <span>Pin Attendance &amp; 75% Margin</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAttachPopover('timetable');
                        setShowAttachMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 transition flex items-center gap-2 cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-sky-500" />
                      <span>Pin Today’s Lecture Schedule</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAttachPopover('exams');
                        setShowAttachMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 transition flex items-center gap-2 cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-amber-500" />
                      <span>Pin Exams &amp; Active Tasks</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Clarity Selector (opens cleanly above toolbar to never cover hero greeting below) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowStyleMenu(!showStyleMenu);
                  setShowAttachMenu(false);
                }}
                title="Controls how Atlas formats and structures answers"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/70 transition cursor-pointer"
              >
                <span className="text-slate-400 dark:text-slate-400">Clarity:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {selectedStyleObj.label}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showStyleMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowStyleMenu(false)} />
                  <div className="absolute left-0 bottom-full mb-2 w-64 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1628] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    {CLARITY_MODES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => {
                          setWritingStyle(style.id);
                          setShowStyleMenu(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl transition flex items-start justify-between gap-2 cursor-pointer ${
                          writingStyle === style.id
                            ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-800 dark:text-purple-100'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">{style.label}</p>
                          <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {style.desc}
                          </p>
                        </div>
                        {writingStyle === style.id && (
                          <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Grounded Citation Toggle with helpful explanation */}
            <button
              type="button"
              onClick={() => setIncludeCitations(!includeCitations)}
              title="When enabled, Atlas attaches verified campus sources & uploaded files actually used to answer."
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                includeCitations
                  ? 'border-purple-300 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cite Sources</span>
            </button>

            {/* Voice Dictation (Mic to Input Text) */}
            {onToggleVoiceMic && (
              <button
                type="button"
                onClick={onToggleVoiceMic}
                aria-label={isListening ? 'Stop voice dictation' : 'Dictate prompt by voice'}
                title={isListening ? 'Listening... Click to stop' : 'Voice dictation'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isListening && !isTalkMode
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 animate-pulse'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-100 dark:hover:bg-purple-500/20 hover:text-purple-700'
                }`}
              >
                {isListening && !isTalkMode ? (
                  <MicOff className="w-3.5 h-3.5" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {/* Hands-free Talk Mode */}
            {onToggleTalkMode && (
              <button
                type="button"
                onClick={onToggleTalkMode}
                title="Hands-free two-way voice conversation with Atlas"
                className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isTalkMode
                    ? 'bg-linear-to-r from-purple-600 to-fuchsia-600 text-white shadow-sm shadow-purple-500/25'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-slate-700'
                }`}
              >
                <AudioLines className={`w-3.5 h-3.5 ${isTalkMode ? 'animate-pulse' : ''}`} />
                <span>Talk</span>
              </button>
            )}

            {/* Send Button */}
            <button
              type="button"
              onClick={onSubmit}
              disabled={!hasPayload || isLoading}
              aria-label="Send message to Atlas AI"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                hasPayload && !isLoading
                  ? 'bg-slate-900 dark:bg-purple-600 text-white hover:bg-slate-800 dark:hover:bg-purple-500 shadow-sm cursor-pointer hover:scale-105'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
