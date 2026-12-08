'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import * as socketModule from '@/lib/socket';
import { axiosInstance } from '@/lib/api';
import { circleApi, generateClientMessageId } from '../services/circle.api';

const { getSocket } = socketModule;
import type {
  Channel,
  ChatEventCardSummary,
  ChatMessage,
  ChatPaymentRequestSummary,
  ChatPollSummary,
  CirclePresence,
  CirclePresenceStatus,
  ConversationUserState,
  EventRsvpResponse,
  ReactionSummary,
  TypingUser,
} from '../types/chat.types';

export interface OnlineMember {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  status?: string;
  customText?: string | null;
}

export function useChat(activeUser?: {
  id?: string;
  fullName?: string;
  email?: string;
  role?: string;
}) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [directChats, setDirectChats] = useState<Channel[]>([]);
  const [currentChannel, setCurrentChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState<boolean>(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingOlder, setIsLoadingOlder] = useState<boolean>(false);
  const [onlineMembers, setOnlineMembers] = useState<OnlineMember[]>([]);
  const [selfPresence, setSelfPresence] = useState<Partial<CirclePresence> | null>(null);
  const [typingByChannel, setTypingByChannel] = useState<Record<string, TypingUser[]>>({});
  const [draftsByChannel, setDraftsByChannel] = useState<Record<string, string>>({});
  const [isLoadingChannels, setIsLoadingChannels] = useState<boolean>(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);

  const [isConnected, setIsConnected] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return getSocket().connected;
    }
    return false;
  });

  const [isCalling, setIsCalling] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const currentChannelRef = useRef<Channel | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const markedReadIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    currentChannelRef.current = currentChannel;
  }, [currentChannel]);

  const endCall = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setIsCalling(false);
    if (currentChannelRef.current) {
      const socket = socketRef.current || getSocket();
      socket.emit('call:end', { channelId: currentChannelRef.current.id });
    }
  }, []);

  const endCallRef = useRef(endCall);
  useEffect(() => {
    endCallRef.current = endCall;
  }, [endCall]);

  // 1. Initial Socket & Channels Setup
  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    if (
      activeUser?.id &&
      typeof (socketModule as { connectAuthenticatedSocket?: () => Promise<unknown> })
        .connectAuthenticatedSocket === 'function'
    ) {
      void (
        socketModule as { connectAuthenticatedSocket: () => Promise<unknown> }
      )
        .connectAuthenticatedSocket()
        .catch(() => null);
    }

    const syncSelfFromPayload = (raw?: Partial<CirclePresence> | null) => {
      if (!raw || typeof raw.status !== 'string') return;
      setSelfPresence((prev) => ({
        ...prev,
        ...raw,
      }));
    };

    const onConnect = () => {
      setIsConnected(true);
      socket.emit('user:register', undefined, (ack?: { presence?: Partial<CirclePresence> }) => {
        if (ack?.presence) {
          syncSelfFromPayload(ack.presence);
        }
      });
      if (currentChannelRef.current?.id) {
        socket.emit('joinChannel', currentChannelRef.current.id);
      }
    };
    const onDisconnect = () => setIsConnected(false);
    const onSelfPresence = (payload: Partial<CirclePresence>) => {
      syncSelfFromPayload(payload);
    };
    const onPresenceSync = (users: OnlineMember[]) => {
      setOnlineMembers(users);
      if (activeUser?.id) {
        const selfEntry = users.find((u) => u.userId === activeUser.id);
        if (selfEntry?.status) {
          setSelfPresence((prev) => ({
            ...prev,
            userId: activeUser.id,
            status: selfEntry.status as CirclePresenceStatus,
            customText: selfEntry.customText ?? prev?.customText ?? null,
          }));
        }
      }
    };
    const onCallEnded = () => endCallRef.current();

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('circle:presence:self', onSelfPresence);
    socket.on('presence:sync', onPresenceSync);
    socket.on('call:ended', onCallEnded);

    let isMounted = true;

    async function loadData() {
      try {
        const userId = activeUser?.id;
        let loadedChannels: Channel[] = [];
        let loadedDirects: Channel[] = [];

        const requestedChannelId =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('channel')
            : null;

        try {
          const conv = await circleApi.listConversations();
          if (conv && (Array.isArray(conv.channels) || Array.isArray(conv.directs))) {
            loadedChannels = conv.channels || [];
            loadedDirects = conv.directs || [];
          }
        } catch {
          const [channelsRes, directRes] = await Promise.all([
            axiosInstance.get<Channel[]>('/chat/channels', {
              params: userId ? { userId } : undefined,
            }),
            userId
              ? axiosInstance.get<Channel[]>('/chat/direct', {
                  params: { userId },
                })
              : Promise.resolve(null),
          ]);
          loadedChannels = channelsRes?.data || [];
          loadedDirects = directRes?.data || [];
        }

        // If navigated directly to /chat?channel=<id> (e.g., freshly hired contract room) and the
        // 8s circle:convs cache didn't contain it yet, bypass cache via /chat/channels & /chat/direct.
        let requestedMatch = requestedChannelId
          ? loadedChannels.find((c) => c.id === requestedChannelId) ??
            loadedDirects.find((d) => d.id === requestedChannelId) ??
            null
          : null;

        if (requestedChannelId && !requestedMatch) {
          try {
            const [freshChannelsRes, freshDirectRes] = await Promise.all([
              axiosInstance.get<Channel[]>('/chat/channels', {
                params: userId ? { userId } : undefined,
              }),
              userId
                ? axiosInstance.get<Channel[]>('/chat/direct', {
                    params: { userId },
                  })
                : Promise.resolve(null),
            ]);
            const freshChannels = freshChannelsRes?.data || [];
            const freshDirects = freshDirectRes?.data || [];
            const matchInCh = freshChannels.find((c) => c.id === requestedChannelId);
            const matchInDm = freshDirects.find((d) => d.id === requestedChannelId);
            if (matchInCh) {
              loadedChannels = [
                matchInCh,
                ...loadedChannels.filter((c) => c.id !== matchInCh.id),
              ];
              requestedMatch = matchInCh;
            } else if (matchInDm) {
              loadedDirects = [
                matchInDm,
                ...loadedDirects.filter((d) => d.id !== matchInDm.id),
              ];
              requestedMatch = matchInDm;
            }
          } catch {
            // Keep initial conversation list cleanly
          }
        }

        if (isMounted) {
          setChannels(loadedChannels);
          setDirectChats(loadedDirects);
          if (requestedMatch) {
            setCurrentChannel(requestedMatch);
          } else if (loadedChannels.length > 0) {
            setCurrentChannel((prev) => prev ?? loadedChannels[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load chat data:', err);
      } finally {
        if (isMounted) setIsLoadingChannels(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('circle:presence:self', onSelfPresence);
      socket.off('presence:sync', onPresenceSync);
      socket.off('call:ended', onCallEnded);
    };
  }, [activeUser?.id]);

  // 2. Active Channel History, Draft & Real-Time Listeners
  useEffect(() => {
    if (!currentChannel) return;

    const socket = socketRef.current || getSocket();
    const channelId = currentChannel.id;
    let isMounted = true;
    const typingTimers = typingTimersRef.current;

    Promise.all([
      circleApi.getConversationMessages(channelId, undefined, 40).catch(async () => {
        const { data } = await axiosInstance.get<ChatMessage[]>(
          `/chat/channels/${channelId}/messages`,
          { params: { limit: 50 } },
        );
        return {
          messages: data || [],
          hasMore: false,
          nextCursor: null,
        };
      }),
      circleApi.getDraft(channelId).catch(() => null),
    ])
      .then(([page, draft]) => {
        if (!isMounted) return;
        setMessages(page.messages || []);
        setHasMoreMessages(Boolean(page.hasMore));
        setNextCursor(page.nextCursor || null);
        if (draft?.content) {
          setDraftsByChannel((prev) => ({ ...prev, [channelId]: draft.content }));
        }
        setIsLoadingMessages(false);
      })
      .catch(() => {
        if (isMounted) setIsLoadingMessages(false);
      });

    socket.emit('joinChannel', channelId);

    const onNewMessage = (msg: ChatMessage) => {
      if (msg.channelId !== channelId || msg.threadId) return;
      setMessages((prev) => {
        if (
          prev.some(
            (m) =>
              m.id === msg.id ||
              (msg.clientMessageId && m.clientMessageId === msg.clientMessageId),
          )
        ) {
          return prev.map((m) =>
            m.id === msg.id ||
            (msg.clientMessageId && m.clientMessageId === msg.clientMessageId)
              ? msg
              : m,
          );
        }
        return [...prev, msg];
      });
      setTypingByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] || []).filter((t) => t.userId !== msg.senderId),
      }));
    };

    const onMessageDeleted = (data: {
      messageId: string;
      channelId?: string;
      isSoftDeleted?: boolean;
      newContent?: string;
    }) => {
      setMessages((prev) =>
        data.isSoftDeleted
          ? prev.map((m) =>
              m.id === data.messageId
                ? {
                    ...m,
                    content: data.newContent || 'This message was deleted',
                    isDeleted: true,
                    fileUrl: undefined,
                  }
                : m,
            )
          : prev.filter((m) => m.id !== data.messageId),
      );
    };

    const onMessageEdited = (data: { messageId: string; content: string }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId ? { ...m, content: data.content, isEdited: true } : m,
        ),
      );
    };

    const onReactionUpdated = (data: {
      channelId: string;
      messageId: string;
      reactionsSummary: ReactionSummary[];
    }) => {
      if (data.channelId !== channelId) return;
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== data.messageId) return m;
          const prevMine = new Set(
            (m.reactionsSummary || []).filter((r) => r.reactedByMe).map((r) => r.emoji),
          );
          return {
            ...m,
            reactionsSummary: (data.reactionsSummary || []).map((r) => ({
              ...r,
              reactedByMe: prevMine.has(r.emoji),
            })),
          };
        }),
      );
    };

    const onPinUpdated = (data: {
      channelId: string;
      messageId: string;
      isPinned: boolean;
      pinnedById: string | null;
    }) => {
      if (data.channelId !== channelId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId
            ? { ...m, isPinned: data.isPinned, pinnedById: data.pinnedById }
            : m,
        ),
      );
    };

    const onTypingUpdate = (data: {
      channelId: string;
      userId: string;
      name: string;
      isTyping: boolean;
    }) => {
      if (data.channelId !== channelId || data.userId === activeUser?.id) return;
      const timerKey = `${channelId}:${data.userId}`;
      if (typingTimers[timerKey]) {
        clearTimeout(typingTimers[timerKey]);
        delete typingTimers[timerKey];
      }

      if (data.isTyping) {
        setTypingByChannel((prev) => {
          const list = prev[channelId] || [];
          if (list.some((t) => t.userId === data.userId)) return prev;
          return {
            ...prev,
            [channelId]: [...list, { userId: data.userId, name: data.name }],
          };
        });
        typingTimers[timerKey] = setTimeout(() => {
          setTypingByChannel((prev) => ({
            ...prev,
            [channelId]: (prev[channelId] || []).filter((t) => t.userId !== data.userId),
          }));
        }, 5000);
      } else {
        setTypingByChannel((prev) => ({
          ...prev,
          [channelId]: (prev[channelId] || []).filter((t) => t.userId !== data.userId),
        }));
      }
    };

    const onReadUpdated = (data: {
      channelId: string;
      messageId: string;
      userId: string;
    }) => {
      if (data.channelId !== channelId || data.userId === activeUser?.id) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId
            ? { ...m, readByCount: Math.max(1, (m.readByCount || 0) + 1) }
            : m,
        ),
      );
    };

    const onPollUpdated = (data: {
      channelId: string;
      messageId: string;
      poll: ChatPollSummary;
      actorUserId?: string;
    }) => {
      if (data.channelId !== channelId || !data.poll) return;
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== data.messageId && m.poll?.id !== data.poll.id) return m;
          const prevMine = new Set(
            (m.poll?.options || []).filter((o) => o.votedByMe).map((o) => o.id),
          );
          const mergedOptions =
            data.actorUserId && data.actorUserId === activeUser?.id
              ? data.poll.options
              : data.poll.options.map((opt) => ({
                  ...opt,
                  votedByMe: prevMine.has(opt.id),
                }));
          return {
            ...m,
            poll: { ...data.poll, options: mergedOptions },
          };
        }),
      );
    };

    const onPaymentUpdated = (data: {
      channelId: string;
      messageId: string;
      paymentRequest: ChatPaymentRequestSummary;
    }) => {
      if (data.channelId !== channelId || !data.paymentRequest) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId || m.paymentRequest?.id === data.paymentRequest.id
            ? { ...m, paymentRequest: data.paymentRequest }
            : m,
        ),
      );
    };

    const onEventUpdated = (data: {
      channelId: string;
      messageId: string;
      eventCard: ChatEventCardSummary;
      actorUserId?: string;
    }) => {
      if (data.channelId !== channelId || !data.eventCard) return;
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== data.messageId && m.eventCard?.id !== data.eventCard.id) return m;
          const preservedMyResponse =
            data.actorUserId && data.actorUserId === activeUser?.id
              ? data.eventCard.myResponse
              : m.eventCard?.myResponse ?? null;
          return {
            ...m,
            eventCard: { ...data.eventCard, myResponse: preservedMyResponse },
          };
        }),
      );
    };

    socket.on('newMessage', onNewMessage);
    socket.on('message_deleted', onMessageDeleted);
    socket.on('message_edited', onMessageEdited);
    socket.on('circle:reaction:updated', onReactionUpdated);
    socket.on('circle:pin:updated', onPinUpdated);
    socket.on('circle:typing:update', onTypingUpdate);
    socket.on('circle:read:updated', onReadUpdated);
    socket.on('circle:poll:updated', onPollUpdated);
    socket.on('circle:payment:updated', onPaymentUpdated);
    socket.on('circle:event:updated', onEventUpdated);

    return () => {
      isMounted = false;
      Object.values(typingTimers).forEach((t) => clearTimeout(t));
      socket.emit('leaveChannel', channelId);
      socket.off('newMessage', onNewMessage);
      socket.off('message_deleted', onMessageDeleted);
      socket.off('message_edited', onMessageEdited);
      socket.off('circle:reaction:updated', onReactionUpdated);
      socket.off('circle:pin:updated', onPinUpdated);
      socket.off('circle:typing:update', onTypingUpdate);
      socket.off('circle:read:updated', onReadUpdated);
      socket.off('circle:poll:updated', onPollUpdated);
      socket.off('circle:payment:updated', onPaymentUpdated);
      socket.off('circle:event:updated', onEventUpdated);
    };
  }, [currentChannel, activeUser?.id]);

  // Cursor Pagination: Load older messages
  const loadOlderMessages = useCallback(async () => {
    if (!currentChannel || !hasMoreMessages || !nextCursor || isLoadingOlder) return;
    setIsLoadingOlder(true);
    try {
      const page = await circleApi.getConversationMessages(currentChannel.id, nextCursor, 40);
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const prepended = (page.messages || []).filter((m) => !seen.has(m.id));
        return [...prepended, ...prev];
      });
      setHasMoreMessages(Boolean(page.hasMore));
      setNextCursor(page.nextCursor || null);
    } finally {
      setIsLoadingOlder(false);
    }
  }, [currentChannel, hasMoreMessages, nextCursor, isLoadingOlder]);

  // Upload File to Backend
  const uploadFile = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await axiosInstance.post<{
      fileUrl: string;
      fileName: string;
      fileType: string;
      fileSize: number;
    }>('/chat/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return data;
  };

  // Send Message with idempotent clientMessageId & replyToId + REST fallback
  const sendMessage = useCallback(
    async (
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
    ) => {
      if (
        !currentChannel ||
        (!content.trim() && !attachment?.fileUrl && !attachment?.metadata)
      ) {
        return;
      }
      const clientMessageId = generateClientMessageId();
      const channelId = currentChannel.id;

      // Clear draft state immediately
      setDraftsByChannel((prev) => {
        const next = { ...prev };
        delete next[channelId];
        return next;
      });
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      void circleApi.upsertDraft(channelId, '').catch(() => null);

      const socket = socketRef.current || getSocket();
      socket.emit('circle:typing:stop', { channelId });

      const messagePayload = {
        channelId,
        content: content.trim(),
        clientMessageId,
        ...(replyToId ? { replyToId } : {}),
        ...attachment,
      };

      const sendViaRestFallback = async (): Promise<void> => {
        try {
          const created = await circleApi.sendMessage(channelId, {
            content: content.trim(),
            clientMessageId,
            ...(replyToId ? { replyToId } : {}),
            ...attachment,
          });
          setMessages((prev) =>
            prev.some((m) => m.id === created.id || m.clientMessageId === clientMessageId)
              ? prev
              : [...prev, created],
          );
        } catch (err: unknown) {
          const apiMsg =
            typeof err === 'object' &&
            err !== null &&
            'response' in err &&
            typeof (err as { response?: { data?: { message?: string } } }).response?.data
              ?.message === 'string'
              ? (err as { response: { data: { message: string } } }).response.data.message
              : 'Unable to send message right now.';
          toast.error(apiMsg);
        }
      };

      if (socket.connected) {
        let settled = false;
        const ackTimer = setTimeout(() => {
          if (!settled) {
            settled = true;
            void sendViaRestFallback();
          }
        }, 3500);

        socket.emit(
          'circle:message:send',
          messagePayload,
          (ack?: { error?: string; id?: string }) => {
            if (settled) return;
            settled = true;
            clearTimeout(ackTimer);
            if (ack?.error) {
              void sendViaRestFallback();
            }
          },
        );
      } else {
        await sendViaRestFallback();
      }
    },
    [currentChannel],
  );

  const deleteMessage = useCallback(
    (messageId: string, mode: 'SOFT' | 'HARD' = 'SOFT') => {
      if (!currentChannel) return;
      const socket = socketRef.current || getSocket();

      setMessages((prev) =>
        mode === 'SOFT'
          ? prev.map((m) =>
              m.id === messageId
                ? {
                    ...m,
                    content: 'This message was deleted',
                    isDeleted: true,
                    fileUrl: undefined,
                  }
                : m,
            )
          : prev.filter((m) => m.id !== messageId),
      );

      if (socket.connected) {
        socket.emit(
          'delete_message',
          {
            messageId,
            channelId: currentChannel.id,
            mode,
            userId: activeUser?.id,
            userEmail: activeUser?.email,
            userRole: activeUser?.role,
          },
          (response?: { error?: string }) => {
            if (response?.error) {
              void circleApi.deleteMessageRest(messageId).catch(() => {
                window.alert(`Delete failed: ${response.error}`);
              });
            }
          },
        );
      } else {
        void circleApi.deleteMessageRest(messageId).catch((err) => {
          console.error('Delete REST fallback failed:', err);
        });
      }
    },
    [currentChannel, activeUser],
  );

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      const trimmed = content.trim();
      if (!currentChannel || !trimmed) return;
      const socket = socketRef.current || getSocket();

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, content: trimmed, isEdited: true } : m,
        ),
      );

      if (socket.connected) {
        socket.emit(
          'edit_message',
          {
            messageId,
            channelId: currentChannel.id,
            content: trimmed,
            userId: activeUser?.id,
          },
          (response?: { error?: string }) => {
            if (response?.error) {
              void circleApi.editMessage(messageId, trimmed).catch(() => {
                toast.error(`Edit failed: ${response.error}`);
              });
            }
          },
        );
      } else {
        try {
          const updated = await circleApi.editMessage(messageId, trimmed);
          if (updated?.id) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === messageId
                  ? { ...m, content: updated.content || trimmed, isEdited: true }
                  : m,
              ),
            );
          }
        } catch {
          toast.error('Failed to save message edit. Check connection and try again.');
        }
      }
    },
    [currentChannel, activeUser?.id],
  );

  const toggleReaction = useCallback(async (messageId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const current = [...(m.reactionsSummary || [])];
        const idx = current.findIndex((r) => r.emoji === emoji);
        if (idx >= 0) {
          const item = current[idx];
          if (item.reactedByMe) {
            if (item.count <= 1) {
              current.splice(idx, 1);
            } else {
              current[idx] = { ...item, count: item.count - 1, reactedByMe: false };
            }
          } else {
            current[idx] = { ...item, count: item.count + 1, reactedByMe: true };
          }
        } else {
          current.push({ emoji, count: 1, reactedByMe: true });
        }
        return { ...m, reactionsSummary: current };
      }),
    );

    try {
      const res = await circleApi.toggleReaction(messageId, emoji);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, reactionsSummary: res.reactionsSummary } : m,
        ),
      );
    } catch (err) {
      console.error('Reaction toggle failed:', err);
    }
  }, []);

  const togglePin = useCallback(async (messageId: string, currentlyPinned: boolean) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isPinned: !currentlyPinned } : m)),
    );
    try {
      if (currentlyPinned) {
        await circleApi.unpinMessage(messageId);
      } else {
        await circleApi.pinMessage(messageId);
      }
    } catch (err) {
      console.error('Pin toggle failed:', err);
    }
  }, []);

  const toggleSave = useCallback(async (messageId: string, currentlySaved: boolean) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isSaved: !currentlySaved } : m)),
    );
    try {
      if (currentlySaved) {
        await circleApi.unsaveMessage(messageId);
      } else {
        await circleApi.saveMessage(messageId);
      }
    } catch (err) {
      console.error('Bookmark toggle failed:', err);
    }
  }, []);

  const forwardMessage = useCallback(
    async (messageId: string, targetChannelId: string) => {
      const forwarded = await circleApi.forwardMessage(messageId, targetChannelId);
      if (currentChannel?.id === targetChannelId) {
        setMessages((prev) =>
          prev.some((m) => m.id === forwarded.id) ? prev : [...prev, forwarded],
        );
      }
      return forwarded;
    },
    [currentChannel?.id],
  );

  const emitTyping = useCallback(
    (isTyping: boolean) => {
      if (!currentChannel) return;
      const socket = socketRef.current || getSocket();
      if (!socket.connected) return;
      socket.emit(isTyping ? 'circle:typing:start' : 'circle:typing:stop', {
        channelId: currentChannel.id,
      });
    },
    [currentChannel],
  );

  const saveDraft = useCallback(
    (content: string, replyToId?: string | null) => {
      if (!currentChannel) return;
      const channelId = currentChannel.id;
      setDraftsByChannel((prev) => ({ ...prev, [channelId]: content }));

      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
      draftTimerRef.current = setTimeout(() => {
        void circleApi.upsertDraft(channelId, content, replyToId).catch(() => null);
      }, 450);
    },
    [currentChannel],
  );

  const markRead = useCallback(
    (messageId: string) => {
      if (!currentChannel || markedReadIdsRef.current.has(messageId)) return;
      markedReadIdsRef.current.add(messageId);
      const socket = socketRef.current || getSocket();
      if (socket.connected) {
        socket.emit('circle:read:update', {
          channelId: currentChannel.id,
          messageId,
        });
      } else {
        void circleApi.markRead(currentChannel.id, messageId).catch(() => null);
      }
    },
    [currentChannel],
  );

  const startDirectChat = async (payload: {
    targetUserId?: string;
    username?: string;
    friendEmail?: string;
  }) => {
    if (!activeUser?.id) return { success: false, error: 'User not logged in' };
    try {
      const { data } = await axiosInstance.post<Channel>('/chat/direct', {
        currentUserId: activeUser.id,
        ...(payload.targetUserId ? { targetUserId: payload.targetUserId.trim() } : {}),
        ...(payload.username ? { username: payload.username.trim().replace(/^@+/, '') } : {}),
        ...(payload.friendEmail ? { friendEmail: payload.friendEmail.trim() } : {}),
      });

      setDirectChats((prev) => {
        const exists = prev.some((c) => c.id === data.id);
        return exists ? prev : [data, ...prev];
      });

      setCurrentChannel(data);
      return { success: true };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : 'Connection error';
      return { success: false, error: errorMessage };
    }
  };

  const addFriendByEmail = async (identifier: string) => {
    const cleaned = identifier.trim();
    const isEmail = cleaned.includes('@') && cleaned.includes('.') && !cleaned.startsWith('@');
    return startDirectChat(
      isEmail ? { friendEmail: cleaned } : { username: cleaned.replace(/^@+/, '') },
    );
  };

  const createGroup = async (name: string, description?: string) => {
    try {
      const { data: newGroup } = await axiosInstance.post<Channel>('/chat/channels', {
        name,
        description,
        userId: activeUser?.id || 'campus-user',
      });
      setChannels((prev) => [...prev, newGroup]);
      setCurrentChannel(newGroup);
    } catch (err) {
      console.error('Failed to create group:', err);
    }
  };

  const startCall = async (isVideo: boolean) => {
    if (!currentChannel) return;
    setIsCalling(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: isVideo,
      });
      localStreamRef.current = stream;

      const socket = socketRef.current || getSocket();
      socket.emit('call:start', {
        channelId: currentChannel.id,
        callerName: activeUser?.fullName || 'Campus Peer',
        isVideo,
      });
    } catch (err) {
      console.error('Media stream error:', err);
      setIsCalling(false);
    }
  };

  const activeTypingUsers = currentChannel
    ? typingByChannel[currentChannel.id] || []
    : [];

  const currentDraft = currentChannel
    ? draftsByChannel[currentChannel.id] ?? ''
    : '';

  return {
    channels,
    directChats,
    currentChannel,
    selectChannel: (ch: Channel) => {
      setCurrentChannel(ch);
      setIsLoadingMessages(true);
      setChannels((prev) =>
        prev.map((c) => (c.id === ch.id ? { ...c, unreadCount: 0 } : c)),
      );
      setDirectChats((prev) =>
        prev.map((c) => (c.id === ch.id ? { ...c, unreadCount: 0 } : c)),
      );
    },
    messages,
    hasMoreMessages,
    isLoadingOlder,
    loadOlderMessages,
    onlineMembers,
    selfPresence,
    typingUsers: activeTypingUsers,
    currentDraft,
    saveDraft,
    emitTyping,
    isLoadingChannels,
    isLoadingMessages,
    isConnected,
    sendMessage,
    deleteMessage,
    editMessage,
    toggleReaction,
    togglePin,
    toggleSave,
    forwardMessage,
    createPoll: async (
      channelId: string,
      payload: { question: string; options: string[]; allowMultiple?: boolean },
    ) => {
      const created = await circleApi.createPoll(channelId, payload);
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      );
      return created;
    },
    votePoll: async (messageId: string, pollId: string, optionId: string) => {
      const updated = await circleApi.votePoll(pollId, optionId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId || m.poll?.id === pollId ? { ...m, poll: updated } : m,
        ),
      );
      return updated;
    },
    closePoll: async (messageId: string, pollId: string) => {
      const updated = await circleApi.closePoll(pollId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId || m.poll?.id === pollId ? { ...m, poll: updated } : m,
        ),
      );
      return updated;
    },
    createPaymentRequest: async (
      channelId: string,
      payload: {
        upiId: string;
        payeeName: string;
        amountPaise: number;
        note?: string;
        escrowContractId?: string;
      },
    ) => {
      const created = await circleApi.createPaymentRequest(channelId, payload);
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      );
      return created;
    },
    submitPaymentUtr: async (paymentId: string, utrNumber: string) => {
      const updated = await circleApi.submitPaymentUtr(paymentId, utrNumber);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId ? { ...m, paymentRequest: updated } : m,
        ),
      );
      return updated;
    },
    markPaymentPaid: async (paymentId: string) => {
      const updated = await circleApi.markPaymentPaid(paymentId);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId ? { ...m, paymentRequest: updated } : m,
        ),
      );
      return updated;
    },
    rejectPaymentUtr: async (paymentId: string) => {
      const updated = await circleApi.rejectPaymentUtr(paymentId);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId ? { ...m, paymentRequest: updated } : m,
        ),
      );
      return updated;
    },
    createChatGatewayOrder: async (
      paymentId: string,
      provider: 'RAZORPAY_ROUTE' | 'CASHFREE_EASY_SPLIT' = 'RAZORPAY_ROUTE',
    ) => {
      const res = await circleApi.createChatGatewayOrder(paymentId, provider);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId
            ? { ...m, paymentRequest: res.paymentRequest }
            : m,
        ),
      );
      return res;
    },
    captureSandboxChatGatewayOrder: async (paymentId: string) => {
      const updated = await circleApi.captureSandboxChatGatewayOrder(paymentId);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId ? { ...m, paymentRequest: updated } : m,
        ),
      );
      return updated;
    },
    cancelPaymentRequest: async (paymentId: string) => {
      const updated = await circleApi.cancelPaymentRequest(paymentId);
      setMessages((prev) =>
        prev.map((m) =>
          m.paymentRequest?.id === paymentId ? { ...m, paymentRequest: updated } : m,
        ),
      );
      return updated;
    },
    createChatEvent: async (
      channelId: string,
      payload: {
        title: string;
        description?: string;
        location?: string;
        startsAt: string;
        endsAt?: string;
      },
    ) => {
      const created = await circleApi.createChatEvent(channelId, payload);
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      );
      return created;
    },
    rsvpChatEvent: async (eventId: string, response: EventRsvpResponse) => {
      const updated = await circleApi.rsvpChatEvent(eventId, response);
      setMessages((prev) =>
        prev.map((m) =>
          m.eventCard?.id === eventId ? { ...m, eventCard: updated } : m,
        ),
      );
      return updated;
    },
    updateConversationState: async (
      channelId: string,
      patch: Partial<ConversationUserState>,
    ) => {
      const applyPatch = (ch: Channel): Channel => {
        if (ch.id !== channelId) return ch;
        const nextState: ConversationUserState = {
          isPinned: ch.userState?.isPinned ?? false,
          isFavorite: ch.userState?.isFavorite ?? false,
          isArchived: ch.userState?.isArchived ?? false,
          isMuted: ch.userState?.isMuted ?? false,
          chatTheme: ch.userState?.chatTheme ?? 'default',
          ...patch,
        };
        return { ...ch, userState: nextState };
      };
      const sortPinned = (list: Channel[]) =>
        [...list].sort(
          (a, b) => Number(Boolean(b.userState?.isPinned)) - Number(Boolean(a.userState?.isPinned)),
        );

      setChannels((prev) => sortPinned(prev.map(applyPatch)));
      setDirectChats((prev) => sortPinned(prev.map(applyPatch)));
      setCurrentChannel((prev) => (prev ? applyPatch(prev) : prev));

      try {
        const saved = await circleApi.updateConversationState(channelId, patch);
        return saved;
      } catch {
        toast.error('Unable to save chat preference.');
        return null;
      }
    },
    markRead,
    uploadFile,
    startDirectChat,
    addFriendByEmail,
    createGroup,
    startCall,
    endCall,
    isCalling,
    localStreamRef,
  };
}
