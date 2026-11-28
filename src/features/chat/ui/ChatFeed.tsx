'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Volume2,
  Video,
  Hash,
  Send,
  Loader2,
  User,
  Paperclip,
  FileText,
  Image as ImageIcon,
  Download,
  X,
  Moon,
  Sun,
  CheckCheck,
  Search,
  Pin,
  CornerUpLeft,
  Smile,
  Mic,
  Square,
  Menu,
  Copy,
} from 'lucide-react';
import { Channel, ChatMessage } from '../types/chat.types';
import {
  formatReplyPayload,
  isAudioAttachment,
  parseReplyPayload,
} from '../utils/messageFormat';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://workspace-campus-api.onrender.com';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉', '👏'];
const COMPOSER_EMOJIS = ['😀', '🙌', '🔥', '🚀', '❤️', '💡', '🎉', '👍', '📚', '💻'];

type ChatTheme = 'light' | 'dark';

interface ChatFeedProps {
  currentChannel: Channel | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  currentUserId?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  currentUserRole?: string;
  onSendMessage: (
    content: string,
    attachment?: {
      fileUrl?: string;
      fileType?: string;
      fileName?: string;
      fileSize?: number;
    },
  ) => void;
  onDeleteMessage?: (messageId: string, mode?: 'SOFT' | 'HARD') => void;
  onEditMessage?: (messageId: string, content: string) => void;
  onUploadFile: (file: File) => Promise<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }>;
  onStartCall: (isVideo: boolean) => void;
  getInitials: (name?: string) => string;
  theme: ChatTheme;
  onToggleTheme: () => void;
  onOpenMobileSidebar?: () => void;
}

export function ChatFeed({
  currentChannel,
  messages,
  isLoadingMessages,
  currentUserId,
  currentUserName,
  currentUserRole,
  onSendMessage,
  onDeleteMessage,
  onEditMessage,
  onUploadFile,
  onStartCall,
  getInitials,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
}: ChatFeedProps) {
  const [inputText, setInputText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [emojiMenuOpen, setEmojiMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [reactions, setReactions] = useState<Record<string, Record<string, number>>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<string, string[]>>({});
  const [pendingFile, setPendingFile] = useState<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editInput, setEditInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [acceptedMimeTypes, setAcceptedMimeTypes] = useState('*/*');

  const isDirect = currentChannel?.isDirect;
  const friendName = currentChannel?.friend?.name || 'Campus Friend';
  const friendEmail = currentChannel?.friend?.email;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingFile]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const visibleMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        (m.fileName || '').toLowerCase().includes(q),
    );
  }, [messages, searchTerm]);

  const channelPins = useMemo(() => {
    if (!currentChannel) return [];
    const ids = new Set(pinnedIds[currentChannel.id] || []);
    return messages.filter((m) => ids.has(m.id) && !m.isDeleted);
  }, [currentChannel, messages, pinnedIds]);

  const toggleReaction = (messageId: string, emoji: string) => {
    setReactions((prev) => {
      const msgReactions = { ...(prev[messageId] || {}) };
      msgReactions[emoji] = (msgReactions[emoji] || 0) + 1;
      return { ...prev, [messageId]: msgReactions };
    });
  };

  const togglePin = (messageId: string) => {
    if (!currentChannel) return;
    setPinnedIds((prev) => {
      const existing = prev[currentChannel.id] || [];
      const next = existing.includes(messageId)
        ? existing.filter((id) => id !== messageId)
        : [messageId, ...existing];
      return { ...prev, [currentChannel.id]: next };
    });
  };

  const openFilePicker = (mime: string) => {
    setAcceptedMimeTypes(mime);
    setMenuOpen(false);
    window.setTimeout(() => {
      fileInputRef.current?.click();
    }, 50);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const uploaded = await onUploadFile(file);
      setPendingFile(uploaded);
    } catch (error) {
      console.error('File upload failed:', error);
      window.alert('Failed to upload file. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const toggleVoiceRecording = async () => {
    if (isRecordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      return;
    }

    if (!currentChannel || typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (blob.size < 256) return;
        const file = new File([blob], `voice-note-${Date.now()}.webm`, {
          type: 'video/webm',
        });
        try {
          setIsUploading(true);
          const uploaded = await onUploadFile(file);
          onSendMessage(`🎤 Voice note (${recordingSec}s)`, {
            ...uploaded,
            fileType: 'AUDIO',
          });
        } catch {
          window.alert('Voice upload failed. Check connection and try again.');
        } finally {
          setIsUploading(false);
          setRecordingSec(0);
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSec(0);
      setIsRecordingVoice(true);
      recorder.start();
      recTimerRef.current = setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch {
      setIsRecordingVoice(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if ((!inputText.trim() && !pendingFile) || isUploading) return;

    const finalContent = replyingTo
      ? formatReplyPayload(
          replyingTo.senderName,
          parseReplyPayload(replyingTo.content).body || replyingTo.fileName || 'Attachment',
          inputText.trim(),
        )
      : inputText;

    onSendMessage(finalContent, pendingFile || undefined);
    setInputText('');
    setPendingFile(null);
    setReplyingTo(null);
    setMenuOpen(false);
    setEmojiMenuOpen(false);
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes || bytes < 0) return '';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileUrl = (fileUrl?: string | null): string => {
    if (!fileUrl) return '';
    if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
    return `${API_URL.replace(/\/$/, '')}/${fileUrl.replace(/^\//, '')}`;
  };

  const isDark = theme === 'dark';
  const mutedText = 'text-slate-500 dark:text-slate-400';

  return (
    <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-linear-to-br from-blue-50 via-white to-violet-50 text-slate-800 transition-colors duration-200 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 dark:text-slate-100">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={acceptedMimeTypes}
        className="hidden"
        aria-label="Choose attachment"
      />

      {/* Conversation header */}
      <header className="relative z-10 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/85 px-3 backdrop-blur-xl sm:px-5 dark:border-slate-800 dark:bg-slate-900/85">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open channels sidebar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 md:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-md shadow-indigo-500/20 sm:h-10 sm:w-10">
            {isDirect ? <User className="h-4 w-4 sm:h-5 sm:w-5" /> : <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              {isDirect ? friendName : `#${currentChannel?.name || 'hub'}`}
            </h2>
            <p className={`mt-0.5 truncate text-[11px] ${mutedText}`}>
              {isDirect
                ? friendEmail || 'Direct message'
                : currentChannel?.description || 'Campus discussion'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchTerm('');
            }}
            title="Search in conversation"
            aria-label="Search in conversation"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              searchOpen
                ? 'border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPinnedOpen((v) => !v)}
            title="Pinned messages"
            aria-label="Pinned messages"
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              pinnedOpen
                ? 'border-amber-400 bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Pin className="h-4 w-4" />
            {channelPins.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white">
                {channelPins.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onStartCall(false)}
            title="Audio call"
            aria-label="Start audio call"
            disabled={!currentChannel}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartCall(true)}
            title="Video call"
            aria-label="Start video call"
            disabled={!currentChannel}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-3 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5"
          >
            <Video className="h-4 w-4" />
            <span className="hidden sm:inline">Call</span>
          </button>
        </div>
      </header>

      {/* Search bar */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-white/95 px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search messages, files, or senders..."
            autoFocus
            className="flex-1 bg-transparent text-xs outline-none dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setSearchTerm('');
            }}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pinned messages panel */}
      {pinnedOpen && (
        <div className="border-b border-amber-200/80 bg-amber-50/90 px-4 py-3 text-xs dark:border-amber-500/20 dark:bg-amber-950/30">
          <div className="mb-1.5 flex items-center justify-between font-bold text-amber-800 dark:text-amber-300">
            <span className="flex items-center gap-1.5">
              <Pin className="h-3.5 w-3.5" /> Pinned Messages ({channelPins.length})
            </span>
            <button type="button" onClick={() => setPinnedOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {channelPins.length === 0 ? (
            <p className="text-[11px] text-amber-700/80 dark:text-amber-200/70">
              Hover any message and click Pin to highlight important announcements.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {channelPins.map((pin) => (
                <div
                  key={pin.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-1.5 dark:bg-slate-900/70"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-indigo-600">{pin.senderName}: </span>
                    <span>{parseReplyPayload(pin.content).body}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePin(pin.id)}
                    className="text-[10px] font-semibold text-rose-500 hover:underline shrink-0"
                  >
                    Unpin
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-5 sm:px-5 sm:py-6">
        {isLoadingMessages ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-xs text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              Loading messages...
            </div>
          </div>
        ) : !currentChannel ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-linear-to-br from-indigo-100 to-violet-100 text-indigo-600 dark:from-indigo-500/20 dark:to-violet-500/20 dark:text-indigo-300">
              <Sparkles className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Your campus conversations
            </h3>
            <p className={`mt-1 max-w-xs text-xs leading-5 ${mutedText}`}>
              Select a channel or direct message to start chatting.
            </p>
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-linear-to-br from-indigo-100 to-violet-100 text-indigo-600 dark:from-indigo-500/20 dark:to-violet-500/20 dark:text-indigo-300">
              {isDirect ? <User className="h-7 w-7" /> : <Hash className="h-7 w-7" />}
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              {searchTerm
                ? 'No matching messages found'
                : isDirect
                  ? `Start chatting with ${friendName}`
                  : `Welcome to #${currentChannel.name}!`}
            </h3>
            <p className={`mt-1 max-w-xs text-xs leading-5 ${mutedText}`}>
              {searchTerm
                ? 'Try another search keyword.'
                : 'Send a message, record a voice note, react, or share files.'}
            </p>
          </div>
        ) : (
          visibleMessages.map((msg) => {
            const isMe =
              Boolean(currentUserId && msg.senderId === currentUserId) ||
              Boolean(currentUserName && msg.senderName === currentUserName);

            const isAdmin =
              currentUserRole === 'ADMIN' ||
              currentUserRole === 'SUPER_ADMIN' ||
              currentUserRole === 'SUPERADMIN';

            const canEdit = isMe && !msg.isDeleted;
            const canDelete = (isMe || isAdmin) && !msg.isDeleted;
            const fileFullUrl = getFileUrl(msg.fileUrl);
            const parsed = parseReplyPayload(msg.content);
            const isAudio = isAudioAttachment(msg.fileType, msg.fileName);
            const msgReactions = reactions[msg.id] || {};
            const isPinned = (pinnedIds[currentChannel.id] || []).includes(msg.id);

            return (
              <div
                key={msg.id}
                className={`group relative flex w-full items-end gap-2.5 sm:gap-3 ${
                  isMe ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isMe && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-violet-600 text-[11px] font-bold uppercase text-white shadow-sm">
                    {getInitials(msg.senderName)}
                  </div>
                )}

                <div
                  className={`relative flex min-w-0 max-w-[88%] flex-col sm:max-w-[75%] ${
                    isMe ? 'items-end' : 'items-start'
                  }`}
                >
                  {!isMe && (
                    <div className="mb-1 flex items-baseline gap-2 px-1">
                      <span className="max-w-50 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {msg.senderName}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {msg.isEdited && (
                        <span className="text-[9px] italic text-slate-400 dark:text-slate-500">
                          (edited)
                        </span>
                      )}
                    </div>
                  )}

                  {msg.isDeleted ? (
                    <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/80 px-3.5 py-2 text-xs italic text-slate-400 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-500">
                      <span>🚫</span>
                      <span>{msg.content || 'This message was deleted'}</span>
                    </div>
                  ) : editingMessageId === msg.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editInput.trim() && onEditMessage) {
                          onEditMessage(msg.id, editInput.trim());
                        }
                        setEditingMessageId(null);
                      }}
                      className="flex w-full flex-col gap-1.5 rounded-2xl border border-indigo-400 bg-white p-2 shadow-md dark:border-indigo-500 dark:bg-slate-900"
                    >
                      <input
                        type="text"
                        value={editInput}
                        onChange={(e) => setEditInput(e.target.value)}
                        className="w-full bg-transparent px-2 py-1 text-xs text-slate-800 outline-none dark:text-white"
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setEditingMessageId(null)}
                          className="px-2 py-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div
                      className={`min-w-0 rounded-2xl p-3 text-xs leading-relaxed shadow-sm sm:p-3.5 ${
                        isMe
                          ? 'rounded-br-md bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-500/10'
                          : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {/* Quoted WhatsApp Reply Card */}
                      {parsed.replySender && (
                        <div
                          className={`mb-2 rounded-xl border-l-3 px-2.5 py-1.5 text-[11px] ${
                            isMe
                              ? 'border-white/70 bg-black/15 text-indigo-50'
                              : 'border-indigo-500 bg-indigo-50/70 text-slate-600 dark:bg-slate-900/60 dark:text-slate-300'
                          }`}
                        >
                          <div className="font-bold">{parsed.replySender}</div>
                          <div className="truncate opacity-85">{parsed.replySnippet}</div>
                        </div>
                      )}

                      {/* Audio Voice Note */}
                      {isAudio && msg.fileUrl && (
                        <div className="mb-2">
                          <audio controls src={fileFullUrl} className="h-9 max-w-60" />
                        </div>
                      )}

                      {/* Image attachment */}
                      {!isAudio && msg.fileType === 'IMAGE' && msg.fileUrl && (
                        <div className="mb-2 max-w-full overflow-hidden rounded-xl border border-black/5 bg-slate-100 dark:border-white/10 dark:bg-slate-900">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileFullUrl}
                            alt={msg.fileName || 'Photo attachment'}
                            loading="lazy"
                            className="max-h-80 max-w-full cursor-pointer object-contain transition hover:opacity-95"
                            onClick={() => window.open(fileFullUrl, '_blank', 'noopener,noreferrer')}
                          />
                        </div>
                      )}

                      {/* Document attachment */}
                      {!isAudio && (msg.fileType === 'PDF' || msg.fileType === 'DOCUMENT') && msg.fileUrl && (
                        <div
                          className={`mb-2 flex min-w-0 items-center justify-between gap-3 rounded-xl border p-3 ${
                            isMe
                              ? 'border-white/15 bg-black/10'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                                msg.fileType === 'PDF' ? 'bg-rose-500' : 'bg-indigo-500'
                              }`}
                            >
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">{msg.fileName || 'Attachment'}</p>
                              <p
                                className={`mt-1 text-[10px] ${
                                  isMe ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {formatFileSize(msg.fileSize)}
                                {msg.fileSize ? ' · ' : ''}
                                {msg.fileType}
                              </p>
                            </div>
                          </div>
                          <a
                            href={fileFullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={msg.fileName || 'document'}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                              isMe
                                ? 'bg-white/15 hover:bg-white/25'
                                : 'bg-white text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                            title="Download attachment"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        </div>
                      )}

                      {parsed.body && <p className="whitespace-pre-wrap break-words">{parsed.body}</p>}

                      <div
                        className={`mt-1.5 flex items-center justify-end gap-1.5 text-[9px] ${
                          isMe ? 'text-indigo-100/85' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {isPinned && <Pin className="h-2.5 w-2.5 text-amber-400" />}
                        {isMe && msg.isEdited && <span className="italic">(edited)</span>}
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isMe && <CheckCheck className="h-3.5 w-3.5 text-sky-200" />}
                      </div>
                    </div>
                  )}

                  {/* Discord-Style Reaction Pills */}
                  {Object.keys(msgReactions).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 px-1">
                      {Object.entries(msgReactions).map(([emoji, count]) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => toggleReaction(msg.id, emoji)}
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-white px-2 py-0.5 text-[11px] shadow-2xs hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800"
                        >
                          <span>{emoji}</span>
                          <span className="font-semibold text-indigo-600 dark:text-indigo-300">{count}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Hover Action Bar: Reactions + Reply + Pin + Copy + Edit/Delete */}
                  {!msg.isDeleted && editingMessageId !== msg.id && (
                    <div
                      className={`absolute -top-4 z-10 hidden items-center gap-0.5 rounded-xl border border-slate-200 bg-white px-1.5 py-0.5 shadow-md group-hover:flex dark:border-slate-700 dark:bg-slate-800 ${
                        isMe ? 'right-1' : 'left-1'
                      }`}
                    >
                      {QUICK_REACTIONS.slice(0, 4).map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => toggleReaction(msg.id, emoji)}
                          className="rounded-md px-1 py-0.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          {emoji}
                        </button>
                      ))}
                      <div className="mx-0.5 h-3.5 w-px bg-slate-200 dark:bg-slate-700" />
                      <button
                        type="button"
                        title="Reply"
                        onClick={() => setReplyingTo(msg)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700"
                      >
                        <CornerUpLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={isPinned ? 'Unpin' : 'Pin message'}
                        onClick={() => togglePin(msg.id)}
                        className={`rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-700 ${
                          isPinned ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Copy text"
                        onClick={() => void navigator.clipboard?.writeText(parsed.body)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          title="Edit message"
                          onClick={() => {
                            setEditingMessageId(msg.id);
                            setEditInput(parsed.body);
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700"
                        >
                          ✏️
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          title={isAdmin && !isMe ? 'Delete as Admin' : 'Delete message'}
                          onClick={() => {
                            const confirmText =
                              isAdmin && !isMe
                                ? `Delete message from "${msg.senderName}" as Admin?`
                                : 'Delete this message for everyone?';
                            if (window.confirm(confirmText)) {
                              onDeleteMessage?.(msg.id, 'SOFT');
                            }
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-slate-700"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* WhatsApp Reply Preview */}
      {replyingTo && (
        <div className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-2xl border-l-4 border-indigo-600 bg-white px-3.5 py-2 text-xs shadow-sm sm:mx-5 dark:bg-slate-900">
          <div className="min-w-0">
            <p className="font-bold text-indigo-600">Replying to {replyingTo.senderName}</p>
            <p className="truncate text-[11px] text-slate-500">
              {parseReplyPayload(replyingTo.content).body || replyingTo.fileName || 'Attachment'}
            </p>
          </div>
          <button type="button" onClick={() => setReplyingTo(null)} className="text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pending attachment preview */}
      {pendingFile && (
        <div className="mx-3 mb-2 flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 p-3 shadow-sm sm:mx-5 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              {pendingFile.fileType === 'IMAGE' ? (
                <ImageIcon className="h-4 w-4" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                {pendingFile.fileName}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                {formatFileSize(pendingFile.fileSize)} · Ready to send
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingFile(null)}
            aria-label="Remove attachment"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Attachment menu */}
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close attachment menu"
            className="absolute inset-0 z-20 cursor-default"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute bottom-21 left-3 z-30 flex w-56 flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 sm:left-5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => openFilePicker('.pdf,.doc,.docx,.txt,application/pdf')}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-indigo-600 text-white">
                <FileText className="h-4 w-4" />
              </span>
              <span>
                <span className="block font-semibold">Document</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">PDF, DOC, DOCX, TXT</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => openFilePicker('image/*')}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:bg-emerald-50 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 text-white">
                <ImageIcon className="h-4 w-4" />
              </span>
              <span>
                <span className="block font-semibold">Photos & images</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">Select an image to upload</span>
              </span>
            </button>
          </div>
        </>
      )}

      {/* Quick Emoji Picker Popover */}
      {emojiMenuOpen && (
        <div className="absolute bottom-20 right-14 z-30 flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {COMPOSER_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                setInputText((t) => t + em);
                setEmojiMenuOpen(false);
              }}
              className="rounded-lg p-1.5 text-base hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Message composer */}
      <div className="shrink-0 border-t border-slate-200/80 bg-white/85 p-3 backdrop-blur-xl sm:p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <form
          onSubmit={handleSubmit}
          className="relative flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/10 sm:gap-2 sm:px-3 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            disabled={isUploading || !currentChannel}
            aria-label="Attach a file"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40 ${
              menuOpen ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400'
            }`}
          >
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            placeholder={
              isRecordingVoice
                ? `Recording voice note (${recordingSec}s)... click stop to send`
                : !currentChannel
                  ? 'Select a conversation first...'
                  : pendingFile
                    ? 'Add a caption...'
                    : isDirect
                      ? `Message ${friendName}...`
                      : `Message #${currentChannel.name || 'general'}`
            }
            disabled={!currentChannel || isUploading || isRecordingVoice}
            className="min-w-0 flex-1 bg-transparent py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed dark:text-white"
          />

          <button
            type="button"
            onClick={() => setEmojiMenuOpen((v) => !v)}
            disabled={!currentChannel}
            aria-label="Insert emoji"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
          >
            <Smile className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleVoiceRecording}
            disabled={!currentChannel || isUploading}
            aria-label={isRecordingVoice ? 'Stop voice note' : 'Record voice note'}
            title={isRecordingVoice ? 'Stop & send voice note' : 'Record voice note'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40 ${
              isRecordingVoice
                ? 'bg-rose-500 text-white animate-pulse'
                : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'
            }`}
          >
            {isRecordingVoice ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
          </button>

          <button
            type="submit"
            disabled={!currentChannel || (!inputText.trim() && !pendingFile) || isUploading}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
