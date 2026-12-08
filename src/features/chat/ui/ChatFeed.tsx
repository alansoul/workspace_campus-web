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
  Menu,
  Copy,
  Bookmark,
  Forward,
  Ban,
  ChevronUp,
  Clock,
  Lock,
  MessageSquare,
  Camera,
  MapPin,
  MoreHorizontal,
  UserRound,
  BarChart3,
  Sticker,
  ExternalLink,
  Check,
  IndianRupee,
  Calendar,
  Palette,
} from 'lucide-react';
import { toast } from 'sonner';
import { buildSafeGoogleMapsUrl } from '../utils/locationUtils';
import {
  Channel,
  ChatMessage,
  ChatThread,
  ChatWallpaperThemeId,
  CommunityMemberItem,
  EffectiveChannelPermissions,
  EventRsvpResponse,
  TypingUser,
} from '../types/chat.types';
import { circleApi } from '../services/circle.api';
import { axiosInstance } from '@/lib/api';
import { ChannelTypeIcon } from './CommunityWorkbench';
import { ForumChannelView, ThreadDrawer } from './CommunityThreadForum';
import {
  isAudioAttachment,
  parseReplyPayload,
  resolveChatAssetUrl,
  toAxiosAssetPath,
} from '../utils/messageFormat';
import {
  EmojiPickerPopover,
  StickerPickPayload,
} from './EmojiPickerPopover';
import {
  CameraCaptureModal,
  ContactShareModal,
  LocationShareModal,
  PollCreatorModal,
  StickerCreatorModal,
} from './RichMediaModals';
import { CircleAvatar } from './CircleAvatar';
import {
  CHAT_WALLPAPER_THEMES,
  ChatEventCardView,
  EventCreatorModal,
  PaymentRequestCard,
  PaymentRequestModal,
} from './CommerceEventModals';
import { ResilientChatAudio, VoiceRecorderBar } from './VoiceNoteStudio';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://workspace-campus-api.onrender.com';

function ResilientChatImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const [fallbackState, setFallbackState] = useState<{
    forSrc: string;
    blobSrc: string | null;
    attemptedBlob: boolean;
    failed: boolean;
  }>({
    forSrc: src,
    blobSrc: null,
    attemptedBlob: false,
    failed: false,
  });

  const active =
    fallbackState.forSrc === src
      ? fallbackState
      : { forSrc: src, blobSrc: null, attemptedBlob: false, failed: false };
  const resolvedSrc = active.blobSrc ?? src;

  useEffect(() => {
    const blobToRevoke = active.blobSrc;
    return () => {
      if (blobToRevoke && blobToRevoke.startsWith('blob:')) {
        URL.revokeObjectURL(blobToRevoke);
      }
    };
  }, [active.blobSrc]);

  const handleImageError = async () => {
    if (!active.attemptedBlob && src) {
      setFallbackState({
        forSrc: src,
        blobSrc: null,
        attemptedBlob: true,
        failed: false,
      });
      try {
        const res = await axiosInstance.get<Blob>(toAxiosAssetPath(src), {
          responseType: 'blob',
        });
        if (res.data && res.data.size > 0) {
          const objectUrl = URL.createObjectURL(res.data);
          setFallbackState({
            forSrc: src,
            blobSrc: objectUrl,
            attemptedBlob: true,
            failed: false,
          });
          return;
        }
      } catch {
        // Fall through to clean fallback UI
      }
    }
    setFallbackState({
      forSrc: src,
      blobSrc: null,
      attemptedBlob: true,
      failed: true,
    });
  };

  if (active.failed) {
    return (
      <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 text-xs text-[#3B4A54] dark:border-white/10 dark:bg-slate-900/80 dark:text-[#D1D7DB]">
        <div className="flex min-w-0 items-center gap-2">
          <ImageIcon className="h-4 w-4 shrink-0 text-[#008069] dark:text-[#00A884]" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{alt}</p>
            <p className="text-[10px] opacity-75">Image preview unavailable</p>
          </div>
        </div>
        {src && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#008069] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#017561]"
          >
            <Download className="h-3 w-3" />
            Open
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="mb-2 max-w-full overflow-hidden rounded-xl border border-black/5 bg-slate-100 dark:border-white/10 dark:bg-slate-900">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={alt}
        loading="lazy"
        className="max-h-80 max-w-full cursor-pointer object-contain transition hover:opacity-95"
        onError={() => {
          void handleImageError();
        }}
        onClick={() => window.open(resolvedSrc, '_blank', 'noopener,noreferrer')}
      />
    </div>
  );
}

const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉', '👏'];

type ChatTheme = 'light' | 'dark';

interface ChatFeedProps {
  currentChannel: Channel | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  hasMoreMessages?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
  typingUsers?: TypingUser[];
  initialDraft?: string;
  onDraftChange?: (content: string, replyToId?: string | null) => void;
  onTyping?: (isTyping: boolean) => void;
  currentUserId?: string;
  currentUserName?: string;
  currentUserAvatarUrl?: string | null;
  currentUserRole?: string;
  currentCommunityName?: string | null;
  communityMembers?: CommunityMemberItem[];
  onBackToSpace?: () => void;
  onSendMessage: (
    content: string,
    attachment?: {
      fileUrl?: string;
      fileType?: string;
      fileName?: string;
      fileSize?: number;
      messageType?: string;
      metadata?: Record<string, unknown>;
    },
    replyToId?: string,
  ) => void;
  onCreatePoll?: (
    channelId: string,
    payload: { question: string; options: string[]; allowMultiple?: boolean },
  ) => Promise<unknown>;
  onVotePoll?: (
    messageId: string,
    pollId: string,
    optionId: string,
  ) => Promise<unknown>;
  onClosePoll?: (messageId: string, pollId: string) => Promise<unknown>;
  onCreatePaymentRequest?: (
    channelId: string,
    payload: {
      upiId: string;
      payeeName: string;
      amountPaise: number;
      note?: string;
      escrowContractId?: string;
    },
  ) => Promise<unknown>;
  onSubmitPaymentUtr?: (paymentId: string, utrNumber: string) => Promise<unknown>;
  onMarkPaymentPaid?: (paymentId: string) => Promise<unknown>;
  onRejectPaymentUtr?: (paymentId: string) => Promise<unknown>;
  onCreateChatGatewayOrder?: (
    paymentId: string,
    provider?: 'RAZORPAY_ROUTE' | 'CASHFREE_EASY_SPLIT',
  ) => Promise<{
    paymentRequest: import('../types/chat.types').ChatPaymentRequestSummary;
    order: {
      provider: string;
      providerOrderId: string;
      isSandbox: boolean;
      checkoutPayload: Record<string, unknown>;
    };
  }>;
  onCaptureSandboxChatGatewayOrder?: (paymentId: string) => Promise<unknown>;
  onCancelPaymentRequest?: (paymentId: string) => Promise<unknown>;
  onCreateChatEvent?: (
    channelId: string,
    payload: {
      title: string;
      description?: string;
      location?: string;
      startsAt: string;
      endsAt?: string;
    },
  ) => Promise<unknown>;
  onRsvpChatEvent?: (
    eventId: string,
    response: EventRsvpResponse,
  ) => Promise<unknown>;
  onChangeChatWallpaper?: (
    channelId: string,
    chatTheme: ChatWallpaperThemeId,
  ) => Promise<unknown>;
  onStartDirect?: (friendId: string) => Promise<unknown>;
  onDeleteMessage?: (messageId: string, mode?: 'SOFT' | 'HARD') => void;
  onEditMessage?: (messageId: string, content: string) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onTogglePin?: (messageId: string, currentlyPinned: boolean) => void;
  onToggleSave?: (messageId: string, currentlySaved: boolean) => void;
  onForwardMessage?: (messageId: string, targetChannelId: string) => Promise<unknown>;
  forwardTargets?: Channel[];
  onMarkRead?: (messageId: string) => void;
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
  onOpenAddFriend?: () => void;
  onOpenCreateChannel?: () => void;
}

export function ChatFeed({
  currentChannel,
  messages,
  isLoadingMessages,
  hasMoreMessages = false,
  isLoadingOlder = false,
  onLoadOlder,
  typingUsers = [],
  initialDraft = '',
  onDraftChange,
  onTyping,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  currentUserRole,
  currentCommunityName,
  communityMembers,
  onBackToSpace,
  onSendMessage,
  onCreatePoll,
  onVotePoll,
  onClosePoll,
  onCreatePaymentRequest,
  onSubmitPaymentUtr,
  onMarkPaymentPaid,
  onRejectPaymentUtr,
  onCreateChatGatewayOrder,
  onCaptureSandboxChatGatewayOrder,
  onCancelPaymentRequest,
  onCreateChatEvent,
  onRsvpChatEvent,
  onChangeChatWallpaper,
  onStartDirect,
  onDeleteMessage,
  onEditMessage,
  onToggleReaction,
  onTogglePin,
  onToggleSave,
  onForwardMessage,
  forwardTargets = [],
  onMarkRead,
  onUploadFile,
  onStartCall,
  getInitials,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
  onOpenAddFriend,
  onOpenCreateChannel,
}: ChatFeedProps) {
  const [draftOverrides, setDraftOverrides] = useState<Record<string, string>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [emojiMenuOpen, setEmojiMenuOpen] = useState(false);
  const [reactionPickerMessageId, setReactionPickerMessageId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<ChatMessage | null>(null);
  const [forwardingBusyId, setForwardingBusyId] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [voiceRecorderOpen, setVoiceRecorderOpen] = useState(false);
  const [activeRichModal, setActiveRichModal] = useState<
    'sticker' | 'camera' | 'location' | 'contact' | 'poll' | 'payment' | 'event' | null
  >(null);
  const [locationPrefill, setLocationPrefill] = useState<{
    label: string;
    address?: string;
    lat: number;
    lng: number;
    isLive?: boolean;
  } | null>(null);
  const [wallpaperPickerOpen, setWallpaperPickerOpen] = useState(false);
  const [pollVotingId, setPollVotingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<{ channelId: string; messageId: string } | null>(null);
  const [editInput, setEditInput] = useState('');
  const [editReplyPrefix, setEditReplyPrefix] = useState('');
  const [actionMenuState, setActionMenuState] = useState<{ channelId: string; messageId: string } | null>(null);
  const [activeThread, setActiveThread] = useState<ChatThread | null>(null);
  const [threadsPanelOpen, setThreadsPanelOpen] = useState(false);
  const [channelThreads, setChannelThreads] = useState<ChatThread[]>([]);
  const [effectivePerms, setEffectivePerms] =
    useState<EffectiveChannelPermissions | null>(null);
  const [slowCooldownUntil, setSlowCooldownUntil] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [acceptedMimeTypes, setAcceptedMimeTypes] = useState('*/*');

  const channelKey = currentChannel?.id || '__none__';
  const inputText = draftOverrides[channelKey] ?? initialDraft ?? '';
  const editingMessageId = editState?.channelId === channelKey ? editState.messageId : null;
  const openActionMenuMessageId =
    actionMenuState?.channelId === channelKey ? actionMenuState.messageId : null;
  const setEditingMessageId = (id: string | null) =>
    setEditState(id ? { channelId: channelKey, messageId: id } : null);
  const setOpenActionMenuMessageId = (
    updater: string | null | ((prev: string | null) => string | null),
  ) => {
    setActionMenuState((prev) => {
      const curId = prev?.channelId === channelKey ? prev.messageId : null;
      const nextId = typeof updater === 'function' ? updater(curId) : updater;
      return nextId ? { channelId: channelKey, messageId: nextId } : null;
    });
  };

  const roleByUserId = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const member of communityMembers || []) {
      if (member.primaryRole) {
        map.set(member.userId, {
          name: member.primaryRole.name,
          color: member.primaryRole.color || '#059669',
        });
      }
    }
    return map;
  }, [communityMembers]);

  const updateInputText = (value: string) => {
    setDraftOverrides((prev) => ({ ...prev, [channelKey]: value }));
    onDraftChange?.(value, replyingTo?.id ?? null);
    if (onTyping) {
      onTyping(value.trim().length > 0);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      if (value.trim().length > 0) {
        typingStopTimerRef.current = setTimeout(() => {
          onTyping(false);
        }, 2500);
      }
    }
  };

  const isDirect = currentChannel?.isDirect;
  const friendName = currentChannel?.friend?.name || 'Campus Friend';
  const friendUsername = currentChannel?.friend?.username;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, pendingFile]);

  useEffect(() => {
    if (!onMarkRead || messages.length === 0) return;
    const lastIncoming = [...messages]
      .reverse()
      .find((m) => !m.isDeleted && m.senderId !== currentUserId);
    if (lastIncoming) {
      onMarkRead(lastIncoming.id);
    }
  }, [messages, currentUserId, onMarkRead]);

  useEffect(() => {
    return () => {
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const channelId = currentChannel?.id;
    const isCommunityRoom = Boolean(currentChannel?.communityId);
    if (!channelId || !isCommunityRoom || typeof circleApi.getEffectiveChannelPermissions !== 'function') {
      return;
    }
    let active = true;
    circleApi
      .getEffectiveChannelPermissions(channelId)
      .then((perms) => {
        if (active) setEffectivePerms(perms);
      })
      .catch(() => {
        if (active) setEffectivePerms(null);
      });
    return () => {
      active = false;
    };
  }, [currentChannel?.id, currentChannel?.communityId]);

  useEffect(() => {
    if (slowCooldownUntil <= nowMs) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => clearInterval(timer);
  }, [slowCooldownUntil, nowMs]);

  const slowRemainingSec =
    slowCooldownUntil > nowMs ? Math.ceil((slowCooldownUntil - nowMs) / 1000) : 0;

  const isChannelReadOnly = Boolean(
    currentChannel &&
      !isDirect &&
      ((currentChannel.communityId && effectivePerms && !effectivePerms.canSend) ||
        (currentChannel.isLocked &&
          !effectivePerms?.isOwner &&
          !effectivePerms?.isAdmin &&
          !effectivePerms?.canManageMessages &&
          !effectivePerms?.canModerateThreads)),
  );

  const visibleThread =
    activeThread && currentChannel && activeThread.channelId === currentChannel.id
      ? activeThread
      : null;

  const handleOpenMessageThread = async (msg: ChatMessage) => {
    if (!currentChannel || typeof circleApi.createThread !== 'function') return;
    const snippet =
      parseReplyPayload(msg.content).body.slice(0, 48) ||
      `${msg.senderName}'s thread`;
    try {
      const thread = await circleApi.createThread(currentChannel.id, {
        title: snippet,
        parentMessageId: msg.id,
      });
      setActiveThread(thread);
      setThreadsPanelOpen(false);
    } catch {
      // Fallback: ignored if permissions forbid thread creation
    }
  };

  const handleToggleThreadsList = async () => {
    if (!currentChannel) return;
    const nextOpen = !threadsPanelOpen;
    setThreadsPanelOpen(nextOpen);
    if (nextOpen && typeof circleApi.listChannelThreads === 'function') {
      try {
        const list = await circleApi.listChannelThreads(currentChannel.id);
        setChannelThreads(list);
      } catch {
        setChannelThreads([]);
      }
    }
  };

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
    return messages.filter((m) => Boolean(m.isPinned) && !m.isDeleted);
  }, [currentChannel, messages]);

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

  const handleSendRecordedVoiceFile = async (file: File, durationSec: number) => {
    setIsUploading(true);
    try {
      const uploaded = await onUploadFile(file);
      onSendMessage(`🎤 Voice note (${Math.max(1, durationSec)}s)`, {
        ...uploaded,
        fileType: 'AUDIO',
        messageType: 'AUDIO',
        metadata: { kind: 'AUDIO', durationSec: Math.max(1, durationSec) },
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendGif = (gif: { id: string; title: string; url: string; previewUrl: string }) => {
    if (!currentChannel || isChannelReadOnly) return;
    onSendMessage(gif.title, {
      fileUrl: gif.url,
      fileType: 'GIF',
      fileName: `${gif.title}.gif`,
      messageType: 'GIF',
      metadata: {
        kind: 'GIF',
        gifId: gif.id,
        title: gif.title,
        previewUrl: gif.previewUrl,
        url: gif.url,
      },
    });
    setEmojiMenuOpen(false);
  };

  const handleSendSticker = (sticker: StickerPickPayload) => {
    if (!currentChannel || isChannelReadOnly) return;
    onSendMessage(sticker.label, {
      fileUrl: sticker.imageUrl || undefined,
      fileType: 'STICKER',
      fileName: sticker.label,
      messageType: 'STICKER',
      metadata: {
        kind: 'STICKER',
        stickerId: sticker.id,
        label: sticker.label,
        emoji: sticker.emoji,
        imageUrl: sticker.imageUrl,
        bgColor: sticker.bgColor,
        accentColor: sticker.accentColor,
        packName: sticker.packName,
      },
    });
    setEmojiMenuOpen(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if ((!inputText.trim() && !pendingFile) || isUploading || isChannelReadOnly || slowRemainingSec > 0) {
      return;
    }

    onSendMessage(inputText.trim(), pendingFile || undefined, replyingTo?.id);
    if (
      currentChannel?.slowModeSeconds &&
      currentChannel.slowModeSeconds > 0 &&
      !effectivePerms?.isOwner &&
      !effectivePerms?.isAdmin &&
      !effectivePerms?.canManageMessages
    ) {
      const now = Date.now();
      setNowMs(now);
      setSlowCooldownUntil(now + currentChannel.slowModeSeconds * 1000);
    }
    setDraftOverrides((prev) => ({ ...prev, [channelKey]: '' }));
    onDraftChange?.('', null);
    onTyping?.(false);
    setPendingFile(null);
    setReplyingTo(null);
    setMenuOpen(false);
    setEmojiMenuOpen(false);
  };

  const handleForwardConfirm = async (targetChannelId: string) => {
    if (!forwardingMessage || !onForwardMessage || forwardingBusyId) return;
    setForwardingBusyId(targetChannelId);
    try {
      await onForwardMessage(forwardingMessage.id, targetChannelId);
      setForwardingMessage(null);
    } finally {
      setForwardingBusyId(null);
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes || bytes < 0) return '';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileUrl = (fileUrl?: string | null): string =>
    resolveChatAssetUrl(fileUrl, API_URL);

  const isDark = theme === 'dark';
  const mutedText = 'text-[#54656F] dark:text-[#8696A0]';
  const activeWallpaperId: ChatWallpaperThemeId =
    (currentChannel?.userState?.chatTheme as ChatWallpaperThemeId) || 'default';
  const activeWallpaper =
    CHAT_WALLPAPER_THEMES[activeWallpaperId] || CHAT_WALLPAPER_THEMES.default;

  return (
    <main
      data-chat-wallpaper={activeWallpaper.id}
      className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden text-[#111B21] transition-colors duration-200 dark:text-[#E9EDEF] ${
        isDark ? activeWallpaper.darkCanvas : activeWallpaper.lightCanvas
      }`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={acceptedMimeTypes}
        className="hidden"
        aria-label="Choose attachment"
      />

      {/* Conversation header */}
      <header className="relative z-10 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-[#DFDBD2] bg-[#F0F2F5] px-3 sm:px-5 dark:border-[#2A3942] dark:bg-[#202C33]">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open channels sidebar"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DFDBD2] bg-white text-[#54656F] md:hidden dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#AEBAC1]"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          {isDirect ? (
            <CircleAvatar
              src={currentChannel?.friend?.avatarUrl}
              name={friendName}
              initials={getInitials(friendName)}
              sizeClass="h-10 w-10 text-xs"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#008069] text-white shadow-2xs dark:bg-[#00A884] dark:text-[#0B141A]">
              {currentChannel?.type ? (
                <ChannelTypeIcon type={currentChannel.type} className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-sm font-bold tracking-tight text-[#111B21] dark:text-[#E9EDEF]">
                {isDirect ? friendName : `#${currentChannel?.name || 'hub'}`}
              </h2>
              {!isDirect && currentChannel?.type && currentChannel.type !== 'TEXT' && (
                <span className="rounded-md bg-[#D9FDD3] px-1.5 py-0.5 text-[10px] font-semibold text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]">
                  {currentChannel.type}
                </span>
              )}
              {currentChannel?.isLocked && (
                <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                  <Lock className="h-2.5 w-2.5" />
                  Locked
                </span>
              )}
              {Boolean(currentChannel?.slowModeSeconds && currentChannel.slowModeSeconds > 0) && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  <Clock className="h-2.5 w-2.5" />
                  {currentChannel?.slowModeSeconds}s
                </span>
              )}
            </div>
            <p className={`mt-0.5 truncate text-[11px] ${mutedText}`}>
              {isDirect
                ? friendUsername
                  ? `@${friendUsername} · Direct message`
                  : 'Direct message'
                : currentCommunityName
                  ? `${currentCommunityName} · ${currentChannel?.topic || currentChannel?.description || 'Space channel'}`
                  : currentChannel?.topic || currentChannel?.description || 'Campus discussion'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!isDirect && currentChannel?.communityId && onBackToSpace && (
            <button
              type="button"
              onClick={onBackToSpace}
              className="hidden items-center gap-1 rounded-full border border-[#DFDBD2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3B4A54] transition hover:border-[#008069] hover:text-[#008069] sm:inline-flex dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]"
            >
              <span>Space Hub</span>
            </button>
          )}
          {!isDirect && currentChannel && (
            <button
              type="button"
              onClick={() => void handleToggleThreadsList()}
              title="Channel threads"
              aria-label="Channel threads"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                threadsPanelOpen
                  ? 'border-[#008069] bg-[#D9FDD3] text-[#008069] dark:border-[#00A884] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                  : 'border-transparent bg-white/80 text-[#54656F] hover:bg-white hover:text-[#008069] dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#111B21]'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchTerm('');
            }}
            title="Search in conversation"
            aria-label="Search in conversation"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
              searchOpen
                ? 'border-[#008069] bg-[#D9FDD3] text-[#008069] dark:border-[#00A884] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                : 'border-transparent bg-white/80 text-[#54656F] hover:bg-white hover:text-[#008069] dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#111B21]'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPinnedOpen((v) => !v)}
            title="Pinned messages"
            aria-label="Pinned messages"
            className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
              pinnedOpen
                ? 'border-amber-400 bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300'
                : 'border-transparent bg-white/80 text-[#54656F] hover:bg-white hover:text-[#008069] dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#111B21]'
            }`}
          >
            <Pin className="h-4 w-4" />
            {channelPins.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white">
                {channelPins.length}
              </span>
            )}
          </button>

          {currentChannel && onChangeChatWallpaper && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setWallpaperPickerOpen((v) => !v)}
                title="Chat wallpaper theme"
                aria-label="Chat wallpaper theme"
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                  wallpaperPickerOpen
                    ? 'border-[#008069] bg-[#D9FDD3] text-[#008069] dark:border-[#00A884] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'border-transparent bg-white/80 text-[#54656F] hover:bg-white hover:text-[#008069] dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#111B21]'
                }`}
              >
                <Palette className="h-4 w-4" />
              </button>
              {wallpaperPickerOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setWallpaperPickerOpen(false)}
                  />
                  <div className="absolute right-0 top-11 z-40 w-48 rounded-2xl border border-[#DFDBD2] bg-white p-2.5 shadow-xl dark:border-[#2A3942] dark:bg-[#202C33]">
                    <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-[#667781] dark:text-[#8696A0]">
                      Chat Wallpaper
                    </p>
                    <div className="space-y-1">
                      {Object.values(CHAT_WALLPAPER_THEMES).map((wp) => {
                        const selected = wp.id === activeWallpaper.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => {
                              setWallpaperPickerOpen(false);
                              void onChangeChatWallpaper(currentChannel.id, wp.id);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition ${
                              selected
                                ? 'bg-[#ECF9F1] font-semibold text-[#008069] dark:bg-[#005C4B]/40 dark:text-[#D9FDD3]'
                                : 'text-[#111B21] hover:bg-[#F0F2F5] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]'
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: wp.swatch }}
                            />
                            <span className="truncate">{wp.label}</span>
                            {selected && <Check className="ml-auto h-3.5 w-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#54656F] transition hover:bg-white hover:text-[#008069] dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#111B21]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onStartCall(false)}
            title="Audio call"
            aria-label="Start audio call"
            disabled={!currentChannel}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#54656F] transition hover:bg-[#D9FDD3] hover:text-[#008069] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#111B21]/60 dark:text-[#AEBAC1] dark:hover:bg-[#005C4B] dark:hover:text-[#D9FDD3]"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartCall(true)}
            title="Video call"
            aria-label="Start video call"
            disabled={!currentChannel}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#008069] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#017561] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#00A884] dark:text-[#0B141A]"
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
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {channelPins.map((pin) => (
                <div
                  key={pin.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-1.5 dark:bg-[#202C33]"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-[#008069] dark:text-[#00A884]">
                      {pin.senderName}:{' '}
                    </span>
                    <span>{parseReplyPayload(pin.content).body}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePin?.(pin.id, true)}
                    className="shrink-0 text-[10px] font-semibold text-rose-500 hover:underline"
                  >
                    Unpin
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active channel threads bar */}
      {threadsPanelOpen && currentChannel && (
        <div className="border-b border-[#D9E8DE] bg-[#F4FBF7] px-4 py-2.5 text-xs dark:border-[#2A3942] dark:bg-[#182229]">
          <div className="mb-1.5 flex items-center justify-between font-bold text-[#008069] dark:text-[#00A884]">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" /> Active Threads ({channelThreads.length})
            </span>
            <button type="button" onClick={() => setThreadsPanelOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {channelThreads.length === 0 ? (
            <p className="text-[11px] text-[#54656F] dark:text-[#8696A0]">
              No threads started yet. Hover any message and click Reply in thread.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {channelThreads.map((thr) => (
                <button
                  key={thr.id}
                  type="button"
                  onClick={() => {
                    setActiveThread(thr);
                    setThreadsPanelOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5EFC0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#008069] hover:bg-[#E7FCEB] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]"
                >
                  {thr.isLocked && <Lock className="h-3 w-3 text-rose-500" />}
                  <span className="max-w-44 truncate">{thr.title}</span>
                  <span className="text-[10px] text-[#667781]">({thr.messageCount})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {currentChannel?.type === 'FORUM' ? (
            <ForumChannelView
              channel={currentChannel}
              currentUserId={currentUserId}
              onOpenThread={(threadId, fallbackTitle) => {
                setActiveThread({
                  id: threadId,
                  channelId: currentChannel.id,
                  title: fallbackTitle,
                  createdById: currentUserId || '',
                  isArchived: false,
                  isLocked: false,
                  messageCount: 0,
                  createdAt: new Date().toISOString(),
                });
              }}
            />
          ) : (
            <>
              {(currentChannel?.type === 'VOICE' || currentChannel?.type === 'STAGE') && (
                <div
                  data-testid="voice-stage-lounge"
                  className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-[#ECF9F1] via-white to-[#F0F9FF] px-4 py-3 shadow-2xs sm:mx-5 dark:border-emerald-500/25 dark:from-[#0D2620] dark:via-[#182229] dark:to-[#111B21]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#008069] text-white shadow-xs dark:bg-[#00A884] dark:text-[#0B141A]">
                      {currentChannel.type === 'STAGE' ? (
                        <Sparkles className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#008069] dark:text-[#00A884]">
                          {currentChannel.type === 'STAGE'
                            ? 'Live Stage Room'
                            : 'Community Voice Lounge'}
                        </span>
                        {(currentChannel.activeVoiceCount ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            {currentChannel.activeVoiceCount} live now
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#54656F] dark:text-[#AEBAC1]">
                        {currentChannel.topic ||
                          currentChannel.description ||
                          'Drop in with LiveKit audio/video or chat in the room backchannel below.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartCall(false)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#008069] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#017561] dark:bg-[#00A884] dark:text-[#0B141A]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>
                        {currentChannel.type === 'STAGE' ? 'Join Stage Audio' : 'Join Voice'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C5EFC0] bg-white px-3 py-1.5 text-xs font-semibold text-[#008069] transition hover:bg-[#ECF9F1] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>Video</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Messages */}
      <div className="chat-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden px-3 pb-5 pt-6 sm:px-5 sm:pb-6">
        {hasMoreMessages && !searchTerm && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onLoadOlder}
              disabled={isLoadingOlder}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDBD2] bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#3B4A54] shadow-2xs transition hover:border-[#008069] hover:text-[#008069] disabled:opacity-50 dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]"
            >
              {isLoadingOlder ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
              <span>{isLoadingOlder ? 'Loading older…' : 'Load older messages'}</span>
            </button>
          </div>
        )}

        {isLoadingMessages ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#DFDBD2] bg-white/90 px-4 py-3 text-xs text-[#54656F] shadow-sm dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#AEBAC1]">
              <Loader2 className="h-4 w-4 animate-spin text-[#008069]" />
              Loading messages...
            </div>
          </div>
        ) : !currentChannel ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <h3 className="text-lg font-bold text-[#111B21] dark:text-[#E9EDEF]">
              Welcome to Northstar Circle
            </h3>
            <p className={`mt-1 max-w-sm text-xs leading-5 ${mutedText}`}>
              Select a conversation on the left or jump straight into an action below.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {onOpenAddFriend && (
                <button
                  type="button"
                  onClick={onOpenAddFriend}
                  className="group flex cursor-pointer flex-col items-center gap-2 text-xs font-medium text-[#3B4A54] dark:text-[#D1D7DB]"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DFDBD2] bg-white text-[#008069] shadow-sm transition group-hover:-translate-y-0.5 group-hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]">
                    <User className="h-5 w-5" />
                  </span>
                  <span>Add contact</span>
                </button>
              )}
              {onOpenCreateChannel && (
                <button
                  type="button"
                  onClick={onOpenCreateChannel}
                  className="group flex cursor-pointer flex-col items-center gap-2 text-xs font-medium text-[#3B4A54] dark:text-[#D1D7DB]"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DFDBD2] bg-white text-[#008069] shadow-sm transition group-hover:-translate-y-0.5 group-hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]">
                    <Hash className="h-5 w-5" />
                  </span>
                  <span>New channel</span>
                </button>
              )}
            </div>
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D9FDD3] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]">
              {isDirect ? <User className="h-6 w-6" /> : <Hash className="h-6 w-6" />}
            </div>
            <h3 className="mt-4 text-base font-bold text-[#111B21] dark:text-[#E9EDEF]">
              {searchTerm
                ? 'No matching messages found'
                : isDirect
                  ? `Start chatting with ${friendName}`
                  : `Welcome to #${currentChannel.name}!`}
            </h3>
            <p className={`mt-1 max-w-xs text-xs leading-5 ${mutedText}`}>
              {searchTerm
                ? 'Try another search keyword.'
                : 'Send a document, add a contact, create a channel, or start a call.'}
            </p>
            {!searchTerm && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => openFilePicker('.pdf,.doc,.docx,.txt,application/pdf')}
                  disabled={isChannelReadOnly}
                  className="group flex cursor-pointer flex-col items-center gap-2 text-xs font-medium text-[#3B4A54] disabled:opacity-40 dark:text-[#D1D7DB]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DFDBD2] bg-white text-[#008069] shadow-2xs transition group-hover:-translate-y-0.5 group-hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]">
                    <FileText className="h-5 w-5" />
                  </span>
                  <span>Send document</span>
                </button>
                {onOpenAddFriend && (
                  <button
                    type="button"
                    onClick={onOpenAddFriend}
                    className="group flex cursor-pointer flex-col items-center gap-2 text-xs font-medium text-[#3B4A54] dark:text-[#D1D7DB]"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DFDBD2] bg-white text-[#008069] shadow-2xs transition group-hover:-translate-y-0.5 group-hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]">
                      <User className="h-5 w-5" />
                    </span>
                    <span>Add contact</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartCall(true)}
                  className="group flex cursor-pointer flex-col items-center gap-2 text-xs font-medium text-[#3B4A54] dark:text-[#D1D7DB]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DFDBD2] bg-white text-[#008069] shadow-2xs transition group-hover:-translate-y-0.5 group-hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]">
                    <Video className="h-5 w-5" />
                  </span>
                  <span>Video call</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          visibleMessages.map((msg, msgIndex) => {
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
            const msgReactions = msg.reactionsSummary || [];
            const isPinned = Boolean(msg.isPinned);
            const isSaved = Boolean(msg.isSaved);
            const hasRead = (msg.readByCount || 0) > 0;

            const currentDate = new Date(msg.createdAt);
            const prevDate =
              msgIndex > 0 ? new Date(visibleMessages[msgIndex - 1].createdAt) : null;
            const showDateDivider =
              !prevDate || currentDate.toDateString() !== prevDate.toDateString();
            const nowDate = new Date();
            const yesterday = new Date(nowDate);
            yesterday.setDate(nowDate.getDate() - 1);
            const dateLabel =
              currentDate.toDateString() === nowDate.toDateString()
                ? 'Today'
                : currentDate.toDateString() === yesterday.toDateString()
                  ? 'Yesterday'
                  : currentDate.toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year:
                        currentDate.getFullYear() !== nowDate.getFullYear()
                          ? 'numeric'
                          : undefined,
                    });

            return (
              <React.Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="my-1 flex items-center justify-center">
                    <span className="rounded-full border border-slate-200/80 bg-white/85 px-3 py-0.5 text-[10px] font-semibold text-slate-500 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-400">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <div
                  className={`group relative flex w-full items-end gap-2.5 sm:gap-3 hover:z-30 focus-within:z-30 ${
                    isMe ? 'justify-end' : 'justify-start'
                  }`}
                >
                {!isMe && (
                  <CircleAvatar
                    src={
                      msg.senderAvatarUrl ||
                      (isDirect ? currentChannel?.friend?.avatarUrl : null)
                    }
                    name={msg.senderName}
                    initials={getInitials(msg.senderName)}
                    sizeClass="h-8 w-8 text-[11px]"
                  />
                )}

                <div
                  className={`relative flex min-w-0 max-w-[88%] flex-col sm:max-w-[75%] ${
                    isMe ? 'items-end' : 'items-start'
                  }`}
                >
                  {!isMe && (
                    <div className="mb-1 flex flex-wrap items-center gap-1.5 px-1">
                      <span className="max-w-50 truncate text-xs font-semibold text-[#008069] dark:text-[#00A884]">
                        {msg.senderName}
                      </span>
                      {roleByUserId.get(msg.senderId) && (
                        <span
                          data-testid={`sender-role-badge-${msg.senderId}`}
                          className="rounded-full border px-1.5 py-0.2 text-[9.5px] font-bold leading-4"
                          style={{
                            color: roleByUserId.get(msg.senderId)!.color,
                            borderColor: `${roleByUserId.get(msg.senderId)!.color}55`,
                            backgroundColor: `${roleByUserId.get(msg.senderId)!.color}16`,
                          }}
                        >
                          {roleByUserId.get(msg.senderId)!.name}
                        </span>
                      )}
                      <span className="text-[10px] text-[#667781] dark:text-[#8696A0]">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {msg.isEdited && (
                        <span className="text-[9px] italic text-[#667781] dark:text-[#8696A0]">
                          (edited)
                        </span>
                      )}
                    </div>
                  )}

                  {msg.isDeleted ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDBD2] bg-white/80 px-3 py-1 text-[11px] italic text-[#667781] dark:border-[#2A3942] dark:bg-[#202C33]/80 dark:text-[#8696A0]">
                      <Ban className="h-3 w-3 shrink-0" />
                      <span>This message was deleted</span>
                    </div>
                  ) : editingMessageId === msg.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmedEdit = editInput.trim();
                        if (trimmedEdit && onEditMessage) {
                          onEditMessage(
                            msg.id,
                            editReplyPrefix ? `${editReplyPrefix}${trimmedEdit}` : trimmedEdit,
                          );
                        }
                        setEditingMessageId(null);
                        setEditReplyPrefix('');
                      }}
                      className="flex min-w-60 w-full flex-col gap-1.5 rounded-2xl border border-[#008069] bg-white p-2 shadow-md dark:border-[#00A884] dark:bg-[#202C33]"
                    >
                      <input
                        type="text"
                        value={editInput}
                        onChange={(e) => setEditInput(e.target.value)}
                        className="w-full bg-transparent px-2 py-1 text-xs text-[#111B21] outline-none dark:text-[#E9EDEF]"
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId(null);
                            setEditReplyPrefix('');
                          }}
                          className="px-2 py-0.5 text-[#667781] hover:text-[#111B21] dark:hover:text-[#E9EDEF]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-[#008069] px-3 py-1 font-semibold text-white hover:bg-[#017561]"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="relative">
                      {/* Hover & Tap Action Bar (flips downward for top-most messages so it never clips) */}
                      <div
                        className={`pointer-events-auto absolute z-40 ${
                          msgIndex < 2 ? 'top-full pt-1.5' : 'bottom-full pb-1.5'
                        } ${
                          openActionMenuMessageId === msg.id
                            ? 'flex'
                            : 'hidden group-hover:flex group-focus-within:flex'
                        } ${isMe ? 'right-0' : 'left-0'}`}
                      >
                        <div className="flex items-center gap-0.5 rounded-full border border-[#DFDBD2] bg-white/95 px-2 py-0.5 shadow-lg backdrop-blur-md dark:border-[#2A3942] dark:bg-[#202C33]/95">
                        {QUICK_REACTIONS.slice(0, 4).map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onToggleReaction?.(msg.id, emoji)}
                            aria-label={`React with ${emoji}`}
                            className="cursor-pointer rounded-full px-1 py-0.5 text-xs transition hover:scale-110 hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          type="button"
                          title="More reactions"
                          aria-label="More reactions"
                          onClick={() =>
                            setReactionPickerMessageId((prev) =>
                              prev === msg.id ? null : msg.id,
                            )
                          }
                          className="cursor-pointer rounded-full p-1 text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#008069] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                        >
                          <Smile className="h-3.5 w-3.5" />
                        </button>
                        <div className="mx-0.5 h-3.5 w-px bg-[#DFDBD2] dark:bg-[#2A3942]" />
                        <button
                          type="button"
                          title="Reply"
                          aria-label="Reply to message"
                          onClick={() => setReplyingTo(msg)}
                          className="cursor-pointer rounded-full p-1 text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#008069] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                        >
                          <CornerUpLeft className="h-3.5 w-3.5" />
                        </button>
                        {!isDirect && !msg.isDeleted && (
                          <button
                            type="button"
                            title="Reply in thread"
                            aria-label="Reply in thread"
                            onClick={() => void handleOpenMessageThread(msg)}
                            className="cursor-pointer rounded-full p-1 text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#008069] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title={isPinned ? 'Unpin' : 'Pin message'}
                          aria-label={isPinned ? 'Unpin message' : 'Pin message'}
                          onClick={() => onTogglePin?.(msg.id, isPinned)}
                          className={`cursor-pointer rounded-full p-1 hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942] ${
                            isPinned ? 'text-amber-500' : 'text-[#54656F] hover:text-amber-500 dark:text-[#AEBAC1]'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={isSaved ? 'Remove bookmark' : 'Save bookmark'}
                          aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
                          onClick={() => onToggleSave?.(msg.id, isSaved)}
                          className={`cursor-pointer rounded-full p-1 hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942] ${
                            isSaved ? 'text-[#008069] dark:text-[#00A884]' : 'text-[#54656F] hover:text-[#008069] dark:text-[#AEBAC1]'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                        </button>
                        {onForwardMessage && (
                          <button
                            type="button"
                            title="Forward message"
                            aria-label="Forward message"
                            onClick={() => setForwardingMessage(msg)}
                            className="cursor-pointer rounded-full p-1 text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#008069] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                          >
                            <Forward className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Copy text"
                          aria-label="Copy message text"
                          onClick={() => void navigator.clipboard?.writeText(parsed.body)}
                          className="cursor-pointer rounded-full p-1 text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#111B21] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            title="Edit message"
                            aria-label="Edit message"
                            onClick={() => {
                              const prefixMatch = msg.content.match(/^\[\[reply:[^\]]+\]\]\r?\n/);
                              setEditReplyPrefix(prefixMatch ? prefixMatch[0] : '');
                              setEditingMessageId(msg.id);
                              setEditInput(parsed.body);
                              setOpenActionMenuMessageId(null);
                            }}
                            className="cursor-pointer rounded-full px-1.5 py-0.5 text-xs text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#008069] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                          >
                            Edit
                          </button>
                        )}
                          {canDelete && (
                            <button
                              type="button"
                              title={isAdmin && !isMe ? 'Delete as Admin' : 'Delete message'}
                              aria-label="Delete message"
                              onClick={() => {
                                const confirmText =
                                  isAdmin && !isMe
                                    ? `Delete message from "${msg.senderName}" as Admin?`
                                    : 'Delete this message for everyone?';
                                if (window.confirm(confirmText)) {
                                  onDeleteMessage?.(msg.id, 'SOFT');
                                }
                              }}
                              className="cursor-pointer rounded-full px-1.5 py-0.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-[#2A3942]"
                            >
                              Del
                            </button>
                          )}
                        </div>
                      </div>

                      {reactionPickerMessageId === msg.id && (
                        <div
                          className={`absolute bottom-full z-50 mb-9 ${
                            isMe ? 'right-0' : 'left-0'
                          }`}
                        >
                          <EmojiPickerPopover
                            title="React to message"
                            align={isMe ? 'right' : 'left'}
                            onClose={() => setReactionPickerMessageId(null)}
                            onSelect={(emoji) => {
                              onToggleReaction?.(msg.id, emoji);
                              setReactionPickerMessageId(null);
                            }}
                          />
                        </div>
                      )}

                      <div
                        className={`min-w-0 rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs sm:px-4 ${
                          isMe
                            ? 'rounded-tr-sm border border-[#C2F0BC] bg-[#D9FDD3] text-[#111B21] dark:border-[#00483B] dark:bg-[#005C4B] dark:text-[#E9EDEF]'
                            : 'rounded-tl-sm border border-[#E7E3DC] bg-white text-[#111B21] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]'
                        }`}
                      >
                        {msg.forwardedFromId && (
                          <div
                            className={`mb-1 flex items-center gap-1 text-[10px] font-medium italic ${
                              isMe ? 'text-[#54656F] dark:text-[#AEBAC1]' : 'text-[#667781] dark:text-[#8696A0]'
                            }`}
                          >
                            <Forward className="h-3 w-3" />
                            <span>Forwarded</span>
                          </div>
                        )}

                        {/* DB-Backed Quoted Reply OR Legacy Prefix Reply */}
                        {(msg.replyTo || parsed.replySender) && (
                          <div
                            className={`mb-2 rounded-xl border-l-4 px-2.5 py-1.5 text-[11px] ${
                              isMe
                                ? 'border-[#008069] bg-[#C9F2C2] text-[#3B4A54] dark:border-[#00A884] dark:bg-[#025144] dark:text-[#D1D7DB]'
                                : 'border-[#00A884] bg-[#F5F6F6] text-[#3B4A54] dark:bg-[#182229] dark:text-[#D1D7DB]'
                            }`}
                          >
                            <div className="font-bold text-[#008069] dark:text-[#00A884]">
                              {msg.replyTo?.senderName || parsed.replySender}
                            </div>
                            <div className="truncate opacity-85">
                              {msg.replyTo
                                ? msg.replyTo.isDeleted
                                  ? 'This message was deleted'
                                  : msg.replyTo.content || msg.replyTo.fileName || 'Attachment'
                                : parsed.replySnippet}
                            </div>
                          </div>
                        )}

                        {/* Audio Voice Note (authenticated blob player) */}
                        {isAudio && msg.fileUrl && (
                          <ResilientChatAudio
                            src={fileFullUrl}
                            durationSec={
                              typeof msg.metadata?.durationSec === 'number'
                                ? msg.metadata.durationSec
                                : null
                            }
                          />
                        )}

                        {/* Video attachment */}
                        {!isAudio &&
                          (msg.fileType === 'VIDEO' || msg.messageType === 'VIDEO') &&
                          msg.fileUrl && (
                            <div className="mb-2 overflow-hidden rounded-xl border border-black/10 bg-black">
                              <video
                                controls
                                preload="metadata"
                                src={fileFullUrl}
                                className="max-h-72 w-full max-w-sm rounded-xl object-contain"
                              />
                            </div>
                          )}

                        {/* GIF attachment */}
                        {(msg.messageType === 'GIF' || msg.fileType === 'GIF') && (
                          <div className="relative mb-1.5 overflow-hidden rounded-xl border border-black/10 bg-black/5 dark:border-white/10">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                getFileUrl(
                                  (typeof msg.metadata?.url === 'string'
                                    ? msg.metadata.url
                                    : msg.fileUrl) || undefined,
                                ) || ''
                              }
                              alt={
                                typeof msg.metadata?.title === 'string'
                                  ? msg.metadata.title
                                  : msg.content || 'GIF'
                              }
                              loading="lazy"
                              className="max-h-60 w-auto max-w-full rounded-xl object-contain"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
                              GIF
                            </span>
                          </div>
                        )}

                        {/* Sticker message */}
                        {(msg.messageType === 'STICKER' || msg.fileType === 'STICKER') && (() => {
                          const meta = msg.metadata || {};
                          const stickerImg = getFileUrl(
                            (typeof meta.imageUrl === 'string'
                              ? meta.imageUrl
                              : msg.fileUrl) || undefined,
                          );
                          const stickerEmoji =
                            typeof meta.emoji === 'string' ? meta.emoji : null;
                          const stickerLabel =
                            typeof meta.label === 'string' ? meta.label : msg.content;
                          const bgColor =
                            typeof meta.bgColor === 'string' ? meta.bgColor : '#ECF9F1';
                          const accentColor =
                            typeof meta.accentColor === 'string'
                              ? meta.accentColor
                              : '#008069';

                          if (stickerImg) {
                            return (
                              <div className="mb-1 flex flex-col items-center rounded-2xl bg-black/5 p-2 dark:bg-white/5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={stickerImg}
                                  alt={stickerLabel || 'Sticker'}
                                  className="h-32 w-32 rounded-xl object-contain"
                                />
                                {stickerLabel && (
                                  <span className="mt-1 text-[10px] font-bold text-[#3B4A54] dark:text-[#D1D7DB]">
                                    {stickerLabel}
                                  </span>
                                )}
                              </div>
                            );
                          }

                          return (
                            <div
                              className="mb-1 flex min-w-36 flex-col items-center justify-center rounded-2xl border px-4 py-3 text-center shadow-2xs"
                              style={{
                                backgroundColor: bgColor,
                                borderColor: accentColor,
                              }}
                            >
                              {stickerEmoji && (
                                <span className="text-4xl leading-none">{stickerEmoji}</span>
                              )}
                              <span
                                className="mt-1.5 text-xs font-extrabold tracking-wide uppercase"
                                style={{ color: accentColor }}
                              >
                                {stickerLabel}
                              </span>
                            </div>
                          );
                        })()}

                        {/* Shared Location Card */}
                        {msg.messageType === 'LOCATION' && (() => {
                          const meta = msg.metadata || {};
                          const lat = typeof meta.lat === 'number' ? meta.lat : 0;
                          const lng = typeof meta.lng === 'number' ? meta.lng : 0;
                          const label =
                            typeof meta.label === 'string'
                              ? meta.label
                              : 'Shared location';
                          const address =
                            typeof meta.address === 'string' ? meta.address : '';
                          const isLivePin = meta.isLive === true;
                          const accMeters =
                            typeof meta.accuracyMeters === 'number'
                              ? meta.accuracyMeters
                              : null;
                          const mapsHref = buildSafeGoogleMapsUrl(lat, lng);
                          return (
                            <div className="mb-1 w-72 max-w-full overflow-hidden rounded-xl border border-[#DFDBD2] bg-[#F8FAF9] text-[#111B21] dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]">
                              <div className="flex items-start gap-2.5 p-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                                  <MapPin className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate text-xs font-bold">{label}</p>
                                    {isLivePin && (
                                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                        LIVE{accMeters !== null ? ` ±${accMeters}m` : ''}
                                      </span>
                                    )}
                                  </div>
                                  {address && (
                                    <p className="truncate text-[10px] text-[#667781] dark:text-[#8696A0]">
                                      {address}
                                    </p>
                                  )}
                                  <p className="mt-0.5 font-mono text-[10px] text-[#54656F] dark:text-[#AEBAC1]">
                                    {lat.toFixed(5)}, {lng.toFixed(5)}
                                  </p>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 divide-x divide-[#DFDBD2] border-t border-[#DFDBD2] dark:divide-[#2A3942] dark:border-[#2A3942]">
                                <a
                                  href={mapsHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Open in Maps"
                                  className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold text-[#008069] hover:bg-[#ECF9F1] dark:text-[#00A884] dark:hover:bg-[#182229]"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>Maps</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard
                                      ?.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`)
                                      .then(() => toast.success('Coordinates copied.'))
                                      .catch(() => null);
                                  }}
                                  className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#182229] cursor-pointer"
                                >
                                  <Copy className="h-3 w-3" />
                                  <span>Copy</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLocationPrefill({
                                      label,
                                      address,
                                      lat,
                                      lng,
                                      isLive: isLivePin,
                                    });
                                    setActiveRichModal('location');
                                  }}
                                  className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold text-[#008069] hover:bg-[#ECF9F1] dark:text-[#00A884] dark:hover:bg-[#182229] cursor-pointer"
                                >
                                  <Forward className="h-3 w-3" />
                                  <span>Share</span>
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Shared Peer Contact Card (privacy-safe: zero email rendered) */}
                        {msg.messageType === 'CONTACT' && (() => {
                          const meta = msg.metadata || {};
                          const contactUserId =
                            typeof meta.userId === 'string' ? meta.userId : '';
                          const contactFullName =
                            typeof meta.fullName === 'string'
                              ? meta.fullName
                              : msg.content || 'Campus Peer';
                          const contactUsername =
                            typeof meta.username === 'string' ? meta.username : '';
                          const contactBranch =
                            typeof meta.branch === 'string' ? meta.branch : '';
                          const contactUni =
                            typeof meta.universityShortCode === 'string'
                              ? meta.universityShortCode
                              : '';

                          return (
                            <div className="mb-1 w-64 max-w-full overflow-hidden rounded-xl border border-[#DFDBD2] bg-[#F8FAF9] text-[#111B21] dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]">
                              <div className="flex items-center gap-2.5 p-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#008069] text-xs font-bold text-white dark:bg-[#00A884] dark:text-[#0B141A]">
                                  {getInitials(contactFullName)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold">{contactFullName}</p>
                                  {contactUsername && (
                                    <p className="truncate text-[10px] text-[#667781] dark:text-[#8696A0]">
                                      @{contactUsername}
                                      {contactBranch ? ` · ${contactBranch}` : ''}
                                      {contactUni ? ` · ${contactUni}` : ''}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {onStartDirect &&
                                contactUserId &&
                                contactUserId !== currentUserId && (
                                  <button
                                    type="button"
                                    onClick={() => void onStartDirect(contactUserId)}
                                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 border-t border-[#DFDBD2] py-1.5 text-[11px] font-semibold text-[#008069] hover:bg-[#ECF9F1] dark:border-[#2A3942] dark:text-[#00A884] dark:hover:bg-[#182229]"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    <span>Message Peer</span>
                                  </button>
                                )}
                            </div>
                          );
                        })()}

                        {/* Interactive Poll Card */}
                        {(msg.poll || msg.messageType === 'POLL') && msg.poll && (
                          <div className="mb-1 w-72 max-w-full rounded-xl border border-[#DFDBD2] bg-[#F8FAF9] p-3 text-[#111B21] dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]">
                            <div className="mb-2 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#008069] uppercase dark:text-[#00A884]">
                                  <BarChart3 className="h-3 w-3" />
                                  <span>
                                    {msg.poll.isClosed
                                      ? 'Poll closed'
                                      : msg.poll.allowMultiple
                                        ? 'Select one or more'
                                        : 'Select one'}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs font-bold">{msg.poll.question}</p>
                              </div>
                              <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-semibold text-[#54656F] dark:bg-white/10 dark:text-[#AEBAC1]">
                                {msg.poll.totalVotes} {msg.poll.totalVotes === 1 ? 'vote' : 'votes'}
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {msg.poll.options.map((opt) => {
                                const pct =
                                  msg.poll && msg.poll.totalVotes > 0
                                    ? Math.round((opt.voteCount / msg.poll.totalVotes) * 100)
                                    : 0;
                                const isVoted = Boolean(opt.votedByMe);
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    disabled={
                                      msg.poll?.isClosed ||
                                      !onVotePoll ||
                                      pollVotingId === opt.id
                                    }
                                    onClick={async () => {
                                      if (!msg.poll || !onVotePoll) return;
                                      setPollVotingId(opt.id);
                                      try {
                                        await onVotePoll(msg.id, msg.poll.id, opt.id);
                                      } finally {
                                        setPollVotingId(null);
                                      }
                                    }}
                                    className={`relative w-full cursor-pointer overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs transition disabled:cursor-default ${
                                      isVoted
                                        ? 'border-[#008069] bg-[#ECF9F1] font-semibold dark:border-[#00A884] dark:bg-[#005C4B]/40'
                                        : 'border-[#DFDBD2] bg-white hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:bg-[#202C33] dark:hover:bg-[#2A3942]'
                                    }`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#008069]/12 transition-all dark:bg-[#00A884]/20"
                                      style={{ width: `${pct}%` }}
                                    />
                                    <span className="relative flex items-center justify-between gap-2">
                                      <span className="flex min-w-0 items-center gap-1.5">
                                        {isVoted && (
                                          <Check className="h-3.5 w-3.5 shrink-0 text-[#008069] dark:text-[#00A884]" />
                                        )}
                                        <span className="truncate">{opt.text}</span>
                                      </span>
                                      <span className="shrink-0 text-[10px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
                                        {pct}% ({opt.voteCount})
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {!msg.poll.isClosed &&
                              onClosePoll &&
                              (msg.senderId === currentUserId || isAdmin) && (
                                <button
                                  type="button"
                                  onClick={() => void onClosePoll(msg.id, msg.poll!.id)}
                                  className="mt-2 text-[10px] font-semibold text-[#54656F] underline hover:text-rose-600 dark:text-[#AEBAC1]"
                                >
                                  Close poll
                                </button>
                              )}
                          </div>
                        )}

                        {/* In-Chat UPI Payment Request Card */}
                        {msg.paymentRequest && (
                          <PaymentRequestCard
                            payment={msg.paymentRequest}
                            currentUserId={currentUserId}
                            onSubmitUtr={onSubmitPaymentUtr}
                            onMarkPaid={onMarkPaymentPaid}
                            onRejectUtr={onRejectPaymentUtr}
                            onCreateGatewayOrder={onCreateChatGatewayOrder}
                            onCaptureSandboxGateway={onCaptureSandboxChatGatewayOrder}
                            onCancel={onCancelPaymentRequest}
                          />
                        )}

                        {/* In-Chat Campus Event RSVP Card */}
                        {msg.eventCard && (
                          <ChatEventCardView
                            event={msg.eventCard}
                            onRsvp={onRsvpChatEvent}
                          />
                        )}

                        {/* Image attachment */}
                        {!isAudio &&
                          msg.fileType === 'IMAGE' &&
                          msg.messageType !== 'GIF' &&
                          msg.messageType !== 'STICKER' &&
                          msg.fileUrl && (
                            <ResilientChatImage
                              src={fileFullUrl}
                              alt={msg.fileName || 'Photo attachment'}
                            />
                          )}

                        {/* Document attachment */}
                        {!isAudio &&
                          (msg.fileType === 'PDF' || msg.fileType === 'DOCUMENT') &&
                          msg.fileUrl && (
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
                                    msg.fileType === 'PDF' ? 'bg-rose-500' : 'bg-[#008069]'
                                  }`}
                                >
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold">
                                    {msg.fileName || 'Attachment'}
                                  </p>
                                  <p
                                    className={`mt-1 text-[10px] ${
                                      isMe ? 'text-[#54656F] dark:text-[#AEBAC1]' : 'text-[#667781] dark:text-[#8696A0]'
                                    }`}
                                  >
                                    {formatFileSize(msg.fileSize)}
                                    {msg.fileSize ? ' · ' : ''}
                                    {msg.fileType}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={async () => {
                                  const axiosPath = toAxiosAssetPath(msg.fileUrl || fileFullUrl);
                                  if (!axiosPath) {
                                    window.open(fileFullUrl, '_blank', 'noopener,noreferrer');
                                    return;
                                  }
                                  try {
                                    const res = await axiosInstance.get<Blob>(axiosPath, {
                                      responseType: 'blob',
                                    });
                                    const blobUrl = URL.createObjectURL(res.data);
                                    const a = document.createElement('a');
                                    a.href = blobUrl;
                                    a.target = '_blank';
                                    a.download = msg.fileName || 'document';
                                    a.click();
                                    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
                                  } catch {
                                    toast.error(
                                      'This file is no longer available on the server. Please re-upload it.',
                                    );
                                  }
                                }}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition cursor-pointer ${
                                  isMe
                                    ? 'bg-[#C5EFC0] text-[#008069] hover:bg-[#B2E8AC] dark:bg-[#025144] dark:text-[#D9FDD3]'
                                    : 'bg-[#F0F2F5] text-[#54656F] hover:bg-[#D9FDD3] hover:text-[#008069] dark:bg-[#111B21] dark:text-[#AEBAC1]'
                                }`}
                                title="Open or download attachment"
                                aria-label="Download attachment"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            </div>
                          )}

                        {parsed.body &&
                          !['GIF', 'STICKER', 'LOCATION', 'CONTACT', 'POLL'].includes(
                            msg.messageType || '',
                          ) && (
                            <p className="whitespace-pre-wrap break-words">{parsed.body}</p>
                          )}

                        <div
                          className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                            isMe ? 'text-[#54656F] dark:text-[#AEBAC1]' : 'text-[#667781] dark:text-[#8696A0]'
                          }`}
                        >
                          {isPinned && <Pin className="h-2.5 w-2.5 text-amber-500" />}
                          {isSaved && <Bookmark className="h-2.5 w-2.5 text-[#008069] dark:text-[#00A884]" />}
                          {isMe && msg.isEdited && <span className="italic">(edited)</span>}
                          {isMe && (
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                          {isMe && (
                            <CheckCheck
                              className={`h-3.5 w-3.5 ${
                                hasRead
                                  ? 'text-[#00A884] dark:text-[#34B7F1]'
                                  : 'text-[#667781]/70 dark:text-[#8696A0]/70'
                              }`}
                            />
                          )}
                          <button
                            type="button"
                            aria-label="Message actions"
                            title="Reply, Edit, Bookmark, Forward or Delete"
                            onClick={() =>
                              setOpenActionMenuMessageId((prev) =>
                                prev === msg.id ? null : msg.id,
                              )
                            }
                            className="ml-0.5 rounded-full p-0.5 text-[#54656F] hover:bg-black/10 dark:text-[#AEBAC1] dark:hover:bg-white/10 cursor-pointer"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Persistent Reaction Summary Pills */}
                  {msgReactions.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 px-1">
                      {msgReactions.map((r) => (
                        <button
                          key={r.emoji}
                          type="button"
                          onClick={() => onToggleReaction?.(msg.id, r.emoji)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] shadow-2xs transition ${
                            r.reactedByMe
                              ? 'border-[#008069] bg-[#D9FDD3] text-[#008069] dark:border-[#00A884] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                              : 'border-[#DFDBD2] bg-white text-[#3B4A54] hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#D1D7DB]'
                          }`}
                        >
                          <span>{r.emoji}</span>
                          <span className="font-semibold">{r.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {isMe && (
                  <CircleAvatar
                    src={currentUserAvatarUrl ?? msg.senderAvatarUrl}
                    name={currentUserName || msg.senderName}
                    initials={getInitials(currentUserName || msg.senderName)}
                    sizeClass="h-7 w-7 text-[10px]"
                  />
                )}
              </div>
              </React.Fragment>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator Strip */}
      {typingUsers.length > 0 && (
        <div className="mx-3 mb-1 flex items-center gap-2 px-2 text-[11px] font-medium text-[#008069] sm:mx-5 dark:text-[#00A884]">
          <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-[#00A884]" />
          <span>
            {typingUsers.length === 1
              ? `${typingUsers[0].name} is typing…`
              : `${typingUsers.map((t) => t.name).slice(0, 2).join(', ')} are typing…`}
          </span>
        </div>
      )}

      {/* Reply Preview */}
      {replyingTo && (
        <div className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-2xl border-l-4 border-[#008069] bg-white px-3.5 py-2 text-xs shadow-sm sm:mx-5 dark:border-[#00A884] dark:bg-[#202C33]">
          <div className="min-w-0">
            <p className="font-bold text-[#008069] dark:text-[#00A884]">
              Replying to {replyingTo.senderName}
            </p>
            <p className="truncate text-[11px] text-[#54656F] dark:text-[#8696A0]">
              {parseReplyPayload(replyingTo.content).body || replyingTo.fileName || 'Attachment'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="text-[#54656F] hover:text-[#111B21] dark:text-[#8696A0] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pending attachment preview */}
      {pendingFile && (
        <div className="mx-3 mb-2 flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-[#C5EFC0] bg-[#ECF9F1] p-3 shadow-sm sm:mx-5 dark:border-[#005C4B] dark:bg-[#182229]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008069] text-white">
              {pendingFile.fileType === 'IMAGE' ? (
                <ImageIcon className="h-4 w-4" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                {pendingFile.fileName}
              </p>
              <p className="mt-0.5 text-[10px] text-[#54656F] dark:text-[#8696A0]">
                {formatFileSize(pendingFile.fileSize)} · Ready to send
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingFile(null)}
            aria-label="Remove attachment"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#54656F] transition hover:bg-white hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* WhatsApp-style Attachment Tray */}
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close attachment menu"
            className="absolute inset-0 z-20 cursor-default"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute bottom-20 left-3 z-30 grid w-72 grid-cols-3 gap-2 rounded-2xl border border-[#DFDBD2] bg-white p-3 shadow-2xl shadow-black/15 sm:left-5 dark:border-[#2A3942] dark:bg-[#202C33]">
            <button
              type="button"
              onClick={() => openFilePicker('image/*,video/*')}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500 text-white shadow-xs">
                <ImageIcon className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Gallery
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('camera');
              }}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
                <Camera className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Camera
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                openFilePicker('.pdf,.doc,.docx,.txt,.csv,.zip,application/pdf')
              }
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 text-white shadow-xs">
                <FileText className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Document
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('location');
              }}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Location
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('contact');
              }}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-600 text-white shadow-xs">
                <UserRound className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Contact
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('poll');
              }}
              disabled={!onCreatePoll}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] disabled:opacity-40 dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs">
                <BarChart3 className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Poll
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('payment');
              }}
              disabled={!onCreatePaymentRequest}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] disabled:opacity-40 dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <IndianRupee className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Payment
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('event');
              }}
              disabled={!onCreateChatEvent}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] disabled:opacity-40 dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xs">
                <Calendar className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Event
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setActiveRichModal('sticker');
              }}
              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-fuchsia-600 text-white shadow-xs">
                <Sticker className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                Sticker
              </span>
            </button>
          </div>
        </>
      )}

      {/* Searchable WhatsApp-style Tabbed Emoji / GIF / Stickers Drawer */}
      {emojiMenuOpen && (
        <div className="absolute bottom-20 left-3 z-40 sm:left-5">
          <EmojiPickerPopover
            title="Emoji, GIFs & Stickers"
            align="left"
            showRichTabs
            onClose={() => setEmojiMenuOpen(false)}
            onSelect={(em) => updateInputText(inputText + em)}
            onSelectGif={handleSendGif}
            onSelectSticker={handleSendSticker}
            onOpenCreateSticker={() => {
              setEmojiMenuOpen(false);
              setActiveRichModal('sticker');
            }}
          />
        </div>
      )}

      {/* Rich Media Modals */}
      {activeRichModal === 'sticker' && (
        <StickerCreatorModal
          onClose={() => setActiveRichModal(null)}
          onCreatedAndSend={(sticker) => {
            handleSendSticker({
              id: sticker.id,
              label: sticker.label,
              imageUrl: sticker.imageUrl,
              packName: sticker.packName,
            });
            setActiveRichModal(null);
          }}
        />
      )}
      {activeRichModal === 'camera' && (
        <CameraCaptureModal
          onClose={() => setActiveRichModal(null)}
          onCaptureSend={async (file, kind, caption) => {
            const uploaded = await onUploadFile(file);
            onSendMessage(caption || (kind === 'VIDEO' ? 'Camera video' : 'Camera photo'), {
              ...uploaded,
              fileType: kind,
              messageType: kind,
              metadata: { kind },
            });
            setActiveRichModal(null);
          }}
        />
      )}
      {activeRichModal === 'location' && (
        <LocationShareModal
          currentChannelName={
            currentChannel
              ? currentChannel.isDirect
                ? currentChannel.friend?.name || currentChannel.name
                : `#${currentChannel.name}`
              : null
          }
          initialLocation={locationPrefill}
          onClose={() => {
            setActiveRichModal(null);
            setLocationPrefill(null);
          }}
          onShareLocation={async (loc) => {
            if (loc.includeCurrentChannel && loc.recipientUsers.length === 0) {
              onSendMessage(loc.label, {
                messageType: 'LOCATION',
                metadata: {
                  kind: 'LOCATION',
                  label: loc.label,
                  address: loc.address || '',
                  lat: loc.lat,
                  lng: loc.lng,
                  isLive: Boolean(loc.isLive),
                  ...(loc.accuracyMeters !== undefined
                    ? { accuracyMeters: loc.accuracyMeters }
                    : {}),
                  mapUrl: buildSafeGoogleMapsUrl(loc.lat, loc.lng),
                },
              });
            } else {
              try {
                const res = await circleApi.sendLocationShare({
                  label: loc.label,
                  address: loc.address || '',
                  lat: loc.lat,
                  lng: loc.lng,
                  isLive: Boolean(loc.isLive),
                  accuracyMeters: loc.accuracyMeters,
                  source: loc.source,
                  ...(loc.includeCurrentChannel && currentChannel?.id
                    ? { channelId: currentChannel.id }
                    : {}),
                  recipientUserIds: loc.recipientUsers.map((u) => u.id),
                });
                toast.success(
                  `Location shared to ${res.sentCount} conversation${res.sentCount === 1 ? '' : 's'}.`,
                );
              } catch {
                toast.error('Could not send location to selected recipients.');
              }
            }
            setActiveRichModal(null);
            setLocationPrefill(null);
          }}
        />
      )}
      {activeRichModal === 'contact' && (
        <ContactShareModal
          onClose={() => setActiveRichModal(null)}
          onShareContact={(contact) => {
            onSendMessage(contact.fullName, {
              messageType: 'CONTACT',
              metadata: {
                kind: 'CONTACT',
                userId: contact.userId,
                fullName: contact.fullName,
                username: contact.username,
                branch: contact.branch || null,
                universityShortCode: contact.universityShortCode || null,
              },
            });
            setActiveRichModal(null);
          }}
        />
      )}
      {activeRichModal === 'poll' && currentChannel && onCreatePoll && (
        <PollCreatorModal
          onClose={() => setActiveRichModal(null)}
          onCreatePoll={async (payload) => {
            await onCreatePoll(currentChannel.id, payload);
            setActiveRichModal(null);
          }}
        />
      )}
      {activeRichModal === 'payment' && currentChannel && onCreatePaymentRequest && (
        <PaymentRequestModal
          defaultPayeeName={currentUserName}
          onClose={() => setActiveRichModal(null)}
          onSubmit={async (payload) => {
            await onCreatePaymentRequest(currentChannel.id, payload);
            setActiveRichModal(null);
          }}
        />
      )}
      {activeRichModal === 'event' && currentChannel && onCreateChatEvent && (
        <EventCreatorModal
          onClose={() => setActiveRichModal(null)}
          onSubmit={async (payload) => {
            await onCreateChatEvent(currentChannel.id, payload);
            setActiveRichModal(null);
          }}
        />
      )}

      {/* Forward Message Modal */}
      {forwardingMessage && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setForwardingMessage(null);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Forward message to…</h3>
              <button
                type="button"
                onClick={() => setForwardingMessage(null)}
                className="text-[#667781] hover:text-[#111B21]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {forwardTargets.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#667781]">
                  No other destinations available.
                </p>
              ) : (
                forwardTargets.map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    disabled={forwardingBusyId === target.id}
                    onClick={() => handleForwardConfirm(target.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#DFDBD2] px-3 py-2 text-left text-xs font-medium hover:bg-[#ECF9F1] disabled:opacity-50 dark:border-[#2A3942] dark:hover:bg-[#2A3942]"
                  >
                    <span className="truncate">
                      {target.isDirect ? target.friend?.name || 'Direct Chat' : `#${target.name}`}
                    </span>
                    <span className="text-[11px] font-semibold text-[#008069] dark:text-[#00A884]">
                      {forwardingBusyId === target.id ? 'Sending…' : 'Forward'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Message composer */}
      <div className="shrink-0 border-t border-[#DFDBD2] bg-[#F0F2F5] p-2.5 sm:px-4 sm:py-3 dark:border-[#2A3942] dark:bg-[#202C33]">
        {voiceRecorderOpen && currentChannel && !isChannelReadOnly && (
          <VoiceRecorderBar
            disabled={isUploading}
            onSendVoiceFile={handleSendRecordedVoiceFile}
            onClose={() => setVoiceRecorderOpen(false)}
          />
        )}
        {(isChannelReadOnly || slowRemainingSec > 0) && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
            {isChannelReadOnly ? (
              <>
                <Lock className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>
                  {currentChannel?.isLocked
                    ? 'Channel is locked — only moderators can post.'
                    : currentChannel?.type === 'ANNOUNCEMENT'
                      ? 'Announcement channel — read-only for members.'
                      : 'You do not have permission to post in this channel.'}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>Slow mode active — next message available in {slowRemainingSec}s</span>
              </>
            )}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="relative flex items-center gap-1.5 rounded-full border border-[#DFDBD2] bg-white px-2.5 py-1.5 shadow-2xs transition focus-within:border-[#008069] focus-within:ring-2 focus-within:ring-[#008069]/15 sm:gap-2 sm:px-3 dark:border-[#2A3942] dark:bg-[#2A3942]"
        >
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            disabled={isUploading || !currentChannel || isChannelReadOnly}
            aria-label="Attach a file"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition disabled:opacity-40 ${
              menuOpen
                ? 'bg-[#008069] text-white'
                : 'text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#374248]'
            }`}
          >
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(event) => updateInputText(event.target.value)}
            placeholder={
              isChannelReadOnly
                ? 'Channel is read-only for your role'
                : slowRemainingSec > 0
                  ? `Slow mode: wait ${slowRemainingSec}s...`
                  : !currentChannel
                    ? 'Select a conversation first...'
                    : pendingFile
                      ? 'Add a caption...'
                      : isDirect
                        ? `Message ${friendName}...`
                        : `Message #${currentChannel.name || 'general'}`
            }
            disabled={!currentChannel || isUploading || isChannelReadOnly}
            className="min-w-0 flex-1 bg-transparent py-2 text-xs text-[#111B21] outline-none placeholder:text-[#667781] disabled:cursor-not-allowed dark:text-[#E9EDEF] dark:placeholder:text-[#8696A0]"
          />

          <button
            type="button"
            onClick={() => setEmojiMenuOpen((v) => !v)}
            disabled={!currentChannel || isChannelReadOnly}
            aria-label="Insert emoji"
            title="Emoji, GIF & Stickers"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
              emojiMenuOpen
                ? 'bg-[#D9FDD3] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                : 'text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#374248]'
            }`}
          >
            <Smile className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveRichModal('camera')}
            disabled={!currentChannel || isUploading || isChannelReadOnly}
            aria-label="Open camera"
            title="Camera (Photo & Video)"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#54656F] transition hover:bg-[#F0F2F5] disabled:opacity-40 dark:text-[#AEBAC1] dark:hover:bg-[#374248]"
          >
            <Camera className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setVoiceRecorderOpen((v) => !v)}
            disabled={!currentChannel || isUploading || isChannelReadOnly}
            aria-label={voiceRecorderOpen ? 'Close voice recorder' : 'Record voice note'}
            title="Voice Note Studio (Mic / Mic + System Audio)"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition disabled:opacity-40 ${
              voiceRecorderOpen
                ? 'bg-rose-500 text-white'
                : 'text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#374248]'
            }`}
          >
            <Mic className="h-4 w-4" />
          </button>

          <button
            type="submit"
            disabled={
              !currentChannel ||
              (!inputText.trim() && !pendingFile) ||
              isUploading ||
              isChannelReadOnly ||
              slowRemainingSec > 0
            }
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#008069] text-white shadow-xs transition hover:bg-[#017561] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#00A884] dark:text-[#0B141A]"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
            </>
          )}
        </div>
        {visibleThread && (
          <ThreadDrawer
            thread={visibleThread}
            canModerate={Boolean(
              effectivePerms?.isOwner ||
                effectivePerms?.isAdmin ||
                effectivePerms?.canModerateThreads,
            )}
            onClose={() => setActiveThread(null)}
          />
        )}
      </div>
    </main>
  );
}
