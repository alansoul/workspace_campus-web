import { axiosInstance } from '@/lib/api';
import {
  isProtectedChatAssetUrl,
  resolveChatAssetUrl,
  toAxiosAssetPath,
} from '../utils/messageFormat';
import type {
  ActiveCallSession,
  AdaptiveCallPresetsMap,
  BlockedUserRecord,
  CallMode,
  CallNetworkProfile,
  CallParticipantSummary,
  CampusEventItem,
  Channel,
  ChannelRoleOverride,
  ChatMessage,
  ChatPollSummary,
  ChatThread,
  CircleChannelType,
  CircleConversationsResponse,
  CircleCursorMessagesResponse,
  CircleDevice,
  CircleGifItem,
  CircleMeResponse,
  CirclePermission,
  CirclePreferences,
  CirclePresenceStatus,
  CirclePublicProfile,
  CircleSearchMessageHit,
  CircleSearchUser,
  CircleStickersResponse,
  CommunityCategory,
  CommunityDetail,
  CommunityInvite,
  CommunityRole,
  CommunitySummary,
  CommunityVisibility,
  CustomStickerItem,
  EffectiveChannelPermissions,
  ForumPost,
  MessageDraftRecord,
  ReactionSummary,
  SavedMessageRecord,
} from '../types/chat.types';

const DEVICE_KEY_STORAGE = 'northstar_circle_device_key';

export function generateClientMessageId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `msg-${globalThis.crypto.randomUUID()}`;
  }
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const bytes = globalThis.crypto.getRandomValues(new Uint32Array(2));
    return `msg-${bytes[0].toString(16)}-${bytes[1].toString(16)}`;
  }
  return `msg-${Date.now()}-${performance.now().toString(36).replace('.', '')}`;
}

export function getOrCreateWebDeviceKey(): string {
  if (typeof window === 'undefined') return 'web-ssr';
  try {
    const existing = window.localStorage.getItem(DEVICE_KEY_STORAGE);
    if (existing && existing.trim()) return existing;
    const generated =
      typeof globalThis.crypto !== 'undefined' &&
      typeof globalThis.crypto.randomUUID === 'function'
        ? `web-${globalThis.crypto.randomUUID()}`
        : typeof globalThis.crypto !== 'undefined' &&
            typeof globalThis.crypto.getRandomValues === 'function'
          ? `web-${Array.from(
              globalThis.crypto.getRandomValues(new Uint32Array(2)),
            ).join('-')}`
          : `web-${Date.now()}`;
    window.localStorage.setItem(DEVICE_KEY_STORAGE, generated);
    return generated;
  } catch {
    return 'web-browser-session';
  }
}

export function getWebDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  if (ua.includes('Edg/')) return 'Edge Web Client';
  if (ua.includes('Chrome/')) return 'Chrome Web Client';
  if (ua.includes('Firefox/')) return 'Firefox Web Client';
  if (ua.includes('Safari/')) return 'Safari Web Client';
  return 'Web Browser Client';
}

export const circleApi = {
  async getMe(): Promise<CircleMeResponse> {
    const { data } = await axiosInstance.get<CircleMeResponse>('/circle/me');
    return data;
  },

  async getPublicProfile(userId: string): Promise<CirclePublicProfile> {
    const { data } = await axiosInstance.get<CirclePublicProfile>(`/circle/users/${userId}`);
    return data;
  },

  async updateProfile(payload: {
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
    status?: CirclePresenceStatus;
    customText?: string | null;
    customEmoji?: string | null;
  }): Promise<CircleMeResponse> {
    const { data } = await axiosInstance.patch<CircleMeResponse>('/circle/profile', payload);
    return data;
  },

  async updatePreferences(
    payload: Partial<Omit<CirclePreferences, 'userId'>>,
  ): Promise<CirclePreferences> {
    const { data } = await axiosInstance.patch<CirclePreferences>('/circle/preferences', payload);
    return data;
  },

  async listDevices(): Promise<CircleDevice[]> {
    const { data } = await axiosInstance.get<CircleDevice[]>('/circle/devices');
    return Array.isArray(data) ? data : [];
  },

  async registerDevice(payload: {
    deviceKey: string;
    platform?: 'WEB' | 'ANDROID' | 'IOS' | 'WINDOWS' | 'MACOS' | 'LINUX';
    deviceName: string;
    pushToken?: string;
    appVersion?: string;
  }): Promise<CircleDevice> {
    const { data } = await axiosInstance.post<CircleDevice>('/circle/devices', payload);
    return data;
  },

  async revokeDevice(deviceId: string): Promise<CircleDevice> {
    const { data } = await axiosInstance.delete<CircleDevice>(`/circle/devices/${deviceId}`);
    return data;
  },

  async listBlockedUsers(): Promise<BlockedUserRecord[]> {
    const { data } = await axiosInstance.get<BlockedUserRecord[]>('/circle/blocks');
    return Array.isArray(data) ? data : [];
  },

  async blockUser(userId: string, reason?: string): Promise<BlockedUserRecord> {
    const { data } = await axiosInstance.post<BlockedUserRecord>(`/circle/blocks/${userId}`, {
      reason,
    });
    return data;
  },

  async unblockUser(userId: string): Promise<{ unblocked: boolean; blockedId: string }> {
    const { data } = await axiosInstance.delete<{ unblocked: boolean; blockedId: string }>(
      `/circle/blocks/${userId}`,
    );
    return data;
  },

  async listConversations(): Promise<CircleConversationsResponse> {
    const { data } =
      await axiosInstance.get<CircleConversationsResponse>('/circle/conversations');
    return data;
  },

  async getConversationMessages(
    channelId: string,
    cursor?: string,
    limit = 30,
  ): Promise<CircleCursorMessagesResponse> {
    const { data } = await axiosInstance.get<CircleCursorMessagesResponse>(
      `/circle/conversations/${channelId}/messages`,
      { params: { ...(cursor ? { cursor } : {}), limit } },
    );
    return data;
  },

  async sendMessage(
    channelId: string,
    payload: {
      content: string;
      messageType?: string;
      metadata?: Record<string, unknown>;
      clientMessageId?: string;
      replyToId?: string;
      fileUrl?: string;
      fileType?: string;
      fileName?: string;
      fileSize?: number;
    },
  ): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/conversations/${channelId}/messages`,
      payload,
    );
    return data;
  },

  async toggleReaction(
    messageId: string,
    emoji: string,
  ): Promise<{ active: boolean; messageId: string; reactionsSummary: ReactionSummary[] }> {
    const { data } = await axiosInstance.post<{
      active: boolean;
      messageId: string;
      reactionsSummary: ReactionSummary[];
    }>(`/circle/messages/${messageId}/reactions`, { emoji });
    return data;
  },

  async listPins(channelId: string): Promise<ChatMessage[]> {
    const { data } = await axiosInstance.get<ChatMessage[]>(
      `/circle/conversations/${channelId}/pins`,
    );
    return Array.isArray(data) ? data : [];
  },

  async pinMessage(messageId: string): Promise<{ id: string; messageId: string }> {
    const { data } = await axiosInstance.post<{ id: string; messageId: string }>(
      `/circle/messages/${messageId}/pin`,
    );
    return data;
  },

  async unpinMessage(messageId: string): Promise<{ unpinned: boolean; messageId: string }> {
    const { data } = await axiosInstance.delete<{ unpinned: boolean; messageId: string }>(
      `/circle/messages/${messageId}/pin`,
    );
    return data;
  },

  async listSaved(): Promise<SavedMessageRecord[]> {
    const { data } = await axiosInstance.get<SavedMessageRecord[]>('/circle/saved');
    return Array.isArray(data) ? data : [];
  },

  async saveMessage(messageId: string, note?: string): Promise<{ id: string; messageId: string }> {
    const { data } = await axiosInstance.post<{ id: string; messageId: string }>(
      `/circle/messages/${messageId}/save`,
      note ? { note } : {},
    );
    return data;
  },

  async unsaveMessage(messageId: string): Promise<{ removed: boolean; messageId: string }> {
    const { data } = await axiosInstance.delete<{ removed: boolean; messageId: string }>(
      `/circle/messages/${messageId}/save`,
    );
    return data;
  },

  async forwardMessage(messageId: string, targetChannelId: string): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/messages/${messageId}/forward`,
      { targetChannelId },
    );
    return data;
  },

  async markRead(
    channelId: string,
    messageId: string,
  ): Promise<{ recorded: boolean; channelId: string; messageId: string }> {
    const { data } = await axiosInstance.post<{
      recorded: boolean;
      channelId: string;
      messageId: string;
    }>(`/circle/conversations/${channelId}/read`, { messageId });
    return data;
  },

  async getDraft(channelId: string): Promise<MessageDraftRecord | null> {
    const { data } = await axiosInstance.get<MessageDraftRecord | null>(
      `/circle/conversations/${channelId}/draft`,
    );
    return data || null;
  },

  async upsertDraft(
    channelId: string,
    content: string,
    replyToId?: string | null,
  ): Promise<MessageDraftRecord | { cleared: boolean; channelId: string }> {
    const { data } = await axiosInstance.put<
      MessageDraftRecord | { cleared: boolean; channelId: string }
    >(`/circle/conversations/${channelId}/draft`, {
      content,
      ...(replyToId !== undefined ? { replyToId } : {}),
    });
    return data;
  },

  async listActiveCalls(): Promise<ActiveCallSession[]> {
    const { data } = await axiosInstance.get<ActiveCallSession[]>('/circle/calls/active');
    return Array.isArray(data) ? data : [];
  },

  async startOrJoinCall(payload: {
    channelId: string;
    targetUserId?: string;
    mode?: CallMode;
    isVideo?: boolean;
    qualityMode?: CallNetworkProfile;
    deviceKey?: string;
    platform?: string;
  }): Promise<{
    session: ActiveCallSession;
    participant: CallParticipantSummary;
    adaptivePresets: AdaptiveCallPresetsMap;
  }> {
    const { data } = await axiosInstance.post<{
      session: ActiveCallSession;
      participant: CallParticipantSummary;
      adaptivePresets: AdaptiveCallPresetsMap;
    }>('/circle/calls/start', payload);
    return data;
  },

  async getCallToken(
    channelId: string,
    params?: {
      deviceKey?: string;
      platform?: string;
      networkProfile?: CallNetworkProfile;
    },
  ): Promise<{
    token: string;
    identity: string;
    serverUrl: string;
    roomName: string;
    session: ActiveCallSession;
    participant: CallParticipantSummary;
    networkProfile: CallNetworkProfile;
    adaptivePresets: AdaptiveCallPresetsMap;
  }> {
    const { data } = await axiosInstance.get<{
      token: string;
      identity: string;
      serverUrl: string;
      roomName: string;
      session: ActiveCallSession;
      participant: CallParticipantSummary;
      networkProfile: CallNetworkProfile;
      adaptivePresets: AdaptiveCallPresetsMap;
    }>(`/circle/calls/${channelId}/token`, {
      params: {
        deviceKey: params?.deviceKey || getOrCreateWebDeviceKey(),
        platform: params?.platform || 'WEB',
        networkProfile: params?.networkProfile || 'AUTO',
      },
    });
    return data;
  },

  async updateCallParticipant(
    sessionId: string,
    payload: {
      deviceKey?: string;
      networkProfile?: CallNetworkProfile;
      audioMuted?: boolean;
      videoEnabled?: boolean;
      screenSharing?: boolean;
      isOnHold?: boolean;
    },
  ): Promise<CallParticipantSummary> {
    const { data } = await axiosInstance.patch<CallParticipantSummary>(
      `/circle/calls/${sessionId}/participant`,
      payload,
    );
    return data;
  },

  async transferCall(
    sessionId: string,
    payload: {
      fromDeviceKey?: string;
      targetDeviceKey: string;
      platform?: string;
    },
  ): Promise<{
    session: ActiveCallSession;
    participant: CallParticipantSummary;
    token: string;
    identity: string;
    serverUrl: string;
    adaptivePresets: AdaptiveCallPresetsMap;
  }> {
    const { data } = await axiosInstance.post<{
      session: ActiveCallSession;
      participant: CallParticipantSummary;
      token: string;
      identity: string;
      serverUrl: string;
      adaptivePresets: AdaptiveCallPresetsMap;
    }>(`/circle/calls/${sessionId}/transfer`, payload);
    return data;
  },

  async leaveCall(
    sessionId: string,
    payload?: { deviceKey?: string; endForAll?: boolean },
  ): Promise<{ sessionId: string; endedSession: boolean; remainingParticipants: number }> {
    const { data } = await axiosInstance.post<{
      sessionId: string;
      endedSession: boolean;
      remainingParticipants: number;
    }>(`/circle/calls/${sessionId}/leave`, payload || {});
    return data;
  },

  async searchMessages(
    q: string,
    channelId?: string,
    limit = 25,
  ): Promise<{ results: CircleSearchMessageHit[]; total: number }> {
    const { data } = await axiosInstance.get<{
      results: CircleSearchMessageHit[];
      total: number;
    }>('/circle/search/messages', {
      params: { q, ...(channelId ? { channelId } : {}), limit },
    });
    return data;
  },

  async searchUsers(q = '', limit = 20): Promise<CircleSearchUser[]> {
    const { data } = await axiosInstance.get<CircleSearchUser[]>('/circle/search/users', {
      params: { ...(q.trim() ? { q: q.trim() } : {}), limit },
    });
    return Array.isArray(data) ? data : [];
  },

  async listCampusEvents(): Promise<CampusEventItem[]> {
    try {
      const { data } = await axiosInstance.get<CampusEventItem[]>('/university/events');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  // ---------------------------------------------------------------------------
  // Phase 3: Communities, Categories, Roles, Overrides, Invites, Moderation, Threads & Forums
  // ---------------------------------------------------------------------------

  async listCommunities(): Promise<CommunitySummary[]> {
    const { data } = await axiosInstance.get<CommunitySummary[]>('/circle/communities');
    return Array.isArray(data) ? data : [];
  },

  async createCommunity(payload: {
    name: string;
    description?: string;
    visibility?: CommunityVisibility;
    iconUrl?: string;
  }): Promise<CommunityDetail> {
    const { data } = await axiosInstance.post<CommunityDetail>('/circle/communities', payload);
    return data;
  },

  async getCommunityDetail(communityId: string): Promise<CommunityDetail> {
    const { data } = await axiosInstance.get<CommunityDetail>(
      `/circle/communities/${communityId}`,
    );
    return data;
  },

  async joinCommunity(communityId: string): Promise<CommunityDetail> {
    const { data } = await axiosInstance.post<CommunityDetail>(
      `/circle/communities/${communityId}/join`,
    );
    return data;
  },

  async joinByInviteCode(code: string): Promise<CommunityDetail> {
    const { data } = await axiosInstance.post<CommunityDetail>(
      `/circle/communities/invites/${encodeURIComponent(code.trim().toUpperCase())}/join`,
    );
    return data;
  },

  async leaveCommunity(communityId: string): Promise<{ left: boolean }> {
    const { data } = await axiosInstance.post<{ left: boolean }>(
      `/circle/communities/${communityId}/leave`,
    );
    return data;
  },

  async markCommunityRead(
    communityId: string,
  ): Promise<{ markedChannels: number; readAt?: string }> {
    const { data } = await axiosInstance.post<{
      markedChannels: number;
      readAt?: string;
    }>(`/circle/communities/${communityId}/read`);
    return data;
  },

  async createCategory(
    communityId: string,
    payload: { name: string; position?: number },
  ): Promise<CommunityCategory> {
    const { data } = await axiosInstance.post<CommunityCategory>(
      `/circle/communities/${communityId}/categories`,
      payload,
    );
    return data;
  },

  async createCommunityChannel(
    communityId: string,
    payload: {
      name: string;
      description?: string;
      topic?: string;
      type?: CircleChannelType;
      categoryId?: string;
      isPrivate?: boolean;
      slowModeSeconds?: number;
    },
  ): Promise<Channel> {
    const { data } = await axiosInstance.post<Channel>(
      `/circle/communities/${communityId}/channels`,
      payload,
    );
    return data;
  },

  async updateChannelSettings(
    channelId: string,
    payload: {
      name?: string;
      topic?: string;
      type?: CircleChannelType;
      isPrivate?: boolean;
      isLocked?: boolean;
      slowModeSeconds?: number;
    },
  ): Promise<Channel> {
    const { data } = await axiosInstance.patch<Channel>(
      `/circle/channels/${channelId}/settings`,
      payload,
    );
    return data;
  },

  async createRole(
    communityId: string,
    payload: {
      name: string;
      color?: string;
      position?: number;
      permissions: CirclePermission[];
    },
  ): Promise<CommunityRole> {
    const { data } = await axiosInstance.post<CommunityRole>(
      `/circle/communities/${communityId}/roles`,
      payload,
    );
    return data;
  },

  async updateRole(
    communityId: string,
    roleId: string,
    payload: {
      name?: string;
      color?: string;
      position?: number;
      permissions?: CirclePermission[];
    },
  ): Promise<CommunityRole> {
    const { data } = await axiosInstance.patch<CommunityRole>(
      `/circle/communities/${communityId}/roles/${roleId}`,
      payload,
    );
    return data;
  },

  async assignMemberRoles(
    communityId: string,
    targetUserId: string,
    roleIds: string[],
  ): Promise<{ memberId: string; targetUserId: string; roleIds: string[] }> {
    const { data } = await axiosInstance.put<{
      memberId: string;
      targetUserId: string;
      roleIds: string[];
    }>(`/circle/communities/${communityId}/members/${targetUserId}/roles`, { roleIds });
    return data;
  },

  async upsertChannelOverride(
    channelId: string,
    roleId: string,
    payload: { allow: CirclePermission[]; deny: CirclePermission[] },
  ): Promise<ChannelRoleOverride> {
    const { data } = await axiosInstance.put<ChannelRoleOverride>(
      `/circle/channels/${channelId}/overrides/${roleId}`,
      payload,
    );
    return data;
  },

  async getEffectiveChannelPermissions(
    channelId: string,
  ): Promise<EffectiveChannelPermissions> {
    const { data } = await axiosInstance.get<EffectiveChannelPermissions>(
      `/circle/channels/${channelId}/effective-permissions`,
    );
    return data;
  },

  async listInvites(communityId: string): Promise<CommunityInvite[]> {
    const { data } = await axiosInstance.get<CommunityInvite[]>(
      `/circle/communities/${communityId}/invites`,
    );
    return Array.isArray(data) ? data : [];
  },

  async createInvite(
    communityId: string,
    payload?: { maxUses?: number; expiresInHours?: number },
  ): Promise<CommunityInvite> {
    const { data } = await axiosInstance.post<CommunityInvite>(
      `/circle/communities/${communityId}/invites`,
      payload || {},
    );
    return data;
  },

  async revokeInvite(
    communityId: string,
    inviteId: string,
  ): Promise<{ revoked: boolean }> {
    const { data } = await axiosInstance.delete<{ revoked: boolean }>(
      `/circle/communities/${communityId}/invites/${inviteId}`,
    );
    return data;
  },

  async kickMember(
    communityId: string,
    payload: { targetUserId: string; reason?: string },
  ): Promise<{ kicked: boolean; targetUserId: string }> {
    const { data } = await axiosInstance.post<{ kicked: boolean; targetUserId: string }>(
      `/circle/communities/${communityId}/moderate/kick`,
      payload,
    );
    return data;
  },

  async banMember(
    communityId: string,
    payload: { targetUserId: string; reason?: string },
  ): Promise<unknown> {
    const { data } = await axiosInstance.post(
      `/circle/communities/${communityId}/moderate/ban`,
      payload,
    );
    return data;
  },

  async muteMember(
    communityId: string,
    payload: { targetUserId: string; durationMinutes: number },
  ): Promise<unknown> {
    const { data } = await axiosInstance.post(
      `/circle/communities/${communityId}/moderate/mute`,
      payload,
    );
    return data;
  },

  async listChannelThreads(channelId: string): Promise<ChatThread[]> {
    const { data } = await axiosInstance.get<ChatThread[]>(
      `/circle/channels/${channelId}/threads`,
    );
    return Array.isArray(data) ? data : [];
  },

  async createThread(
    channelId: string,
    payload: { title: string; parentMessageId?: string; initialMessage?: string },
  ): Promise<ChatThread> {
    const { data } = await axiosInstance.post<ChatThread>(
      `/circle/channels/${channelId}/threads`,
      payload,
    );
    return data;
  },

  async getThreadMessages(
    threadId: string,
  ): Promise<{ thread: ChatThread; messages: ChatMessage[] }> {
    const { data } = await axiosInstance.get<{
      thread: ChatThread;
      messages: ChatMessage[];
    }>(`/circle/threads/${threadId}/messages`);
    return data;
  },

  async sendThreadMessage(
    threadId: string,
    payload: { content: string; clientMessageId?: string },
  ): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/threads/${threadId}/messages`,
      payload,
    );
    return data;
  },

  async updateThread(
    threadId: string,
    payload: { isLocked?: boolean; isArchived?: boolean },
  ): Promise<ChatThread> {
    const { data } = await axiosInstance.patch<ChatThread>(
      `/circle/threads/${threadId}`,
      payload,
    );
    return data;
  },

  async listForumPosts(channelId: string): Promise<ForumPost[]> {
    const { data } = await axiosInstance.get<ForumPost[]>(
      `/circle/channels/${channelId}/forum-posts`,
    );
    return Array.isArray(data) ? data : [];
  },

  async createForumPost(
    channelId: string,
    payload: { title: string; content: string; tags?: string[] },
  ): Promise<ForumPost> {
    const { data } = await axiosInstance.post<ForumPost>(
      `/circle/channels/${channelId}/forum-posts`,
      payload,
    );
    return data;
  },

  async updateForumPost(
    postId: string,
    payload: { isPinned?: boolean; isLocked?: boolean },
  ): Promise<ForumPost> {
    const { data } = await axiosInstance.patch<ForumPost>(
      `/circle/forum-posts/${postId}`,
      payload,
    );
    return data;
  },

  async searchGifs(
    q?: string,
    limit = 16,
  ): Promise<{ items: CircleGifItem[]; source: string }> {
    const { data } = await axiosInstance.get<{ items: CircleGifItem[]; source: string }>(
      '/circle/media/gifs',
      { params: { ...(q ? { q } : {}), limit } },
    );
    return data;
  },

  async listStickers(): Promise<CircleStickersResponse> {
    const { data } = await axiosInstance.get<CircleStickersResponse>(
      '/circle/media/stickers',
    );
    return data;
  },

  async createSticker(payload: {
    label: string;
    packName?: string;
    emoji?: string;
    imageUrl: string;
  }): Promise<CustomStickerItem> {
    const { data } = await axiosInstance.post<CustomStickerItem>(
      '/circle/media/stickers',
      payload,
    );
    return data;
  },

  async deleteSticker(stickerId: string): Promise<{ deleted: boolean; id: string }> {
    const { data } = await axiosInstance.delete<{ deleted: boolean; id: string }>(
      `/circle/media/stickers/${stickerId}`,
    );
    return data;
  },

  async createPoll(
    channelId: string,
    payload: { question: string; options: string[]; allowMultiple?: boolean },
  ): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/channels/${channelId}/polls`,
      payload,
    );
    return data;
  },

  async votePoll(pollId: string, optionId: string): Promise<ChatPollSummary> {
    const { data } = await axiosInstance.post<ChatPollSummary>(
      `/circle/polls/${pollId}/vote`,
      { optionId },
    );
    return data;
  },

  async closePoll(pollId: string): Promise<ChatPollSummary> {
    const { data } = await axiosInstance.post<ChatPollSummary>(
      `/circle/polls/${pollId}/close`,
    );
    return data;
  },

  // Phase 4: Call History, Call Links & Scheduled Calls
  async listCallHistory(
    filter: 'all' | 'missed' | 'incoming' | 'outgoing' = 'all',
  ): Promise<import('../types/chat.types').CallHistoryItem[]> {
    const { data } = await axiosInstance.get<
      import('../types/chat.types').CallHistoryItem[]
    >('/circle/calls/history', { params: { filter } });
    return Array.isArray(data) ? data : [];
  },

  async listCallLinks(): Promise<import('../types/chat.types').CallLinkItem[]> {
    const { data } = await axiosInstance.get<
      import('../types/chat.types').CallLinkItem[]
    >('/circle/calls/links');
    return Array.isArray(data) ? data : [];
  },

  async createCallLink(payload: {
    title: string;
    isVideo?: boolean;
    channelId?: string;
    scheduledFor?: string;
  }): Promise<import('../types/chat.types').CallLinkItem> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').CallLinkItem
    >('/circle/calls/links', payload);
    return data;
  },

  async resolveCallLink(
    code: string,
  ): Promise<import('../types/chat.types').CallLinkItem> {
    const { data } = await axiosInstance.get<
      import('../types/chat.types').CallLinkItem
    >(`/circle/calls/links/${encodeURIComponent(code.trim().toUpperCase())}`);
    return data;
  },

  async revokeCallLink(linkId: string): Promise<{ revoked: boolean; id: string }> {
    const { data } = await axiosInstance.delete<{ revoked: boolean; id: string }>(
      `/circle/calls/links/${encodeURIComponent(linkId)}`,
    );
    return data;
  },

  // Phase 5: 24h Status Updates
  async getStatusFeed(): Promise<
    import('../types/chat.types').CircleStatusFeedResponse
  > {
    const { data } = await axiosInstance.get<
      import('../types/chat.types').CircleStatusFeedResponse
    >('/circle/status/feed');
    return (
      data || {
        myStatuses: [],
        recent: [],
        viewed: [],
        muted: [],
      }
    );
  },

  async createStatus(payload: {
    mediaType?: 'TEXT' | 'IMAGE' | 'VIDEO';
    textContent?: string;
    mediaUrl?: string;
    bgColor?: string;
    privacy?: 'EVERYONE' | 'CONTACTS' | 'ONLY_ME';
  }): Promise<import('../types/chat.types').CircleStatusItem> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').CircleStatusItem
    >('/circle/status', payload);
    return data;
  },

  async updateStatus(
    statusId: string,
    payload: {
      textContent?: string;
      bgColor?: string;
      privacy?: 'EVERYONE' | 'CONTACTS' | 'ONLY_ME';
    },
  ): Promise<import('../types/chat.types').CircleStatusItem> {
    const { data } = await axiosInstance.patch<
      import('../types/chat.types').CircleStatusItem
    >(`/circle/status/${encodeURIComponent(statusId)}`, payload);
    return data;
  },

  async markStatusViewed(statusId: string): Promise<{ viewed: boolean }> {
    const { data } = await axiosInstance.post<{ viewed: boolean }>(
      `/circle/status/${encodeURIComponent(statusId)}/view`,
    );
    return data;
  },

  async deleteStatus(statusId: string): Promise<{ deleted: boolean }> {
    const { data } = await axiosInstance.delete<{ deleted: boolean }>(
      `/circle/status/${encodeURIComponent(statusId)}`,
    );
    return data;
  },

  async muteStatusAuthor(targetUserId: string): Promise<{ muted: boolean }> {
    const { data } = await axiosInstance.post<{ muted: boolean }>(
      `/circle/status/mute/${encodeURIComponent(targetUserId)}`,
    );
    return data;
  },

  async unmuteStatusAuthor(targetUserId: string): Promise<{ muted: boolean }> {
    const { data } = await axiosInstance.delete<{ muted: boolean }>(
      `/circle/status/mute/${encodeURIComponent(targetUserId)}`,
    );
    return data;
  },

  // Phases 6 & 7: In-Chat UPI Payments, Campus Events & Conversation State
  async createPaymentRequest(
    channelId: string,
    payload: {
      upiId: string;
      payeeName: string;
      amountPaise: number;
      note?: string;
      escrowContractId?: string;
    },
  ): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/channels/${encodeURIComponent(channelId)}/payments`,
      payload,
    );
    return data;
  },

  async submitPaymentUtr(
    paymentId: string,
    utrNumber: string,
  ): Promise<import('../types/chat.types').ChatPaymentRequestSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatPaymentRequestSummary
    >(`/circle/payments/${encodeURIComponent(paymentId)}/submit-utr`, {
      utrNumber,
    });
    return data;
  },

  async markPaymentPaid(
    paymentId: string,
  ): Promise<import('../types/chat.types').ChatPaymentRequestSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatPaymentRequestSummary
    >(`/circle/payments/${encodeURIComponent(paymentId)}/confirm`);
    return data;
  },

  async rejectPaymentUtr(
    paymentId: string,
  ): Promise<import('../types/chat.types').ChatPaymentRequestSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatPaymentRequestSummary
    >(`/circle/payments/${encodeURIComponent(paymentId)}/reject-utr`);
    return data;
  },

  async createChatGatewayOrder(
    paymentId: string,
    provider: 'RAZORPAY_ROUTE' | 'CASHFREE_EASY_SPLIT' = 'RAZORPAY_ROUTE',
  ): Promise<{
    paymentRequest: import('../types/chat.types').ChatPaymentRequestSummary;
    order: {
      provider: string;
      providerOrderId: string;
      isSandbox: boolean;
      checkoutPayload: Record<string, unknown>;
    };
  }> {
    const { data } = await axiosInstance.post<{
      paymentRequest: import('../types/chat.types').ChatPaymentRequestSummary;
      order: {
        provider: string;
        providerOrderId: string;
        isSandbox: boolean;
        checkoutPayload: Record<string, unknown>;
      };
    }>(`/circle/payments/${encodeURIComponent(paymentId)}/gateway-order`, {
      provider,
    });
    return data;
  },

  async captureSandboxChatGatewayOrder(
    paymentId: string,
  ): Promise<import('../types/chat.types').ChatPaymentRequestSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatPaymentRequestSummary
    >(`/circle/payments/${encodeURIComponent(paymentId)}/sandbox-capture`);
    return data;
  },

  async cancelPaymentRequest(
    paymentId: string,
  ): Promise<import('../types/chat.types').ChatPaymentRequestSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatPaymentRequestSummary
    >(`/circle/payments/${encodeURIComponent(paymentId)}/cancel`);
    return data;
  },

  async createChatEvent(
    channelId: string,
    payload: {
      title: string;
      description?: string;
      location?: string;
      startsAt: string;
      endsAt?: string;
    },
  ): Promise<ChatMessage> {
    const { data } = await axiosInstance.post<ChatMessage>(
      `/circle/channels/${encodeURIComponent(channelId)}/events`,
      payload,
    );
    return data;
  },

  async rsvpChatEvent(
    eventId: string,
    response: import('../types/chat.types').EventRsvpResponse,
  ): Promise<import('../types/chat.types').ChatEventCardSummary> {
    const { data } = await axiosInstance.post<
      import('../types/chat.types').ChatEventCardSummary
    >(`/circle/events/${encodeURIComponent(eventId)}/rsvp`, { response });
    return data;
  },

  async updateConversationState(
    channelId: string,
    payload: Partial<import('../types/chat.types').ConversationUserState>,
  ): Promise<
    { channelId: string } & import('../types/chat.types').ConversationUserState
  > {
    const { data } = await axiosInstance.patch<
      { channelId: string } & import('../types/chat.types').ConversationUserState
    >(`/circle/conversations/${encodeURIComponent(channelId)}/state`, payload);
    return data;
  },

  async searchLocations(
    query: string,
    limit = 8,
  ): Promise<import('../types/chat.types').LocationSuggestionItem[]> {
    const { data } = await axiosInstance.get<{
      results: import('../types/chat.types').LocationSuggestionItem[];
    }>('/circle/locations/search', {
      params: {
        ...(query.trim() ? { q: query.trim() } : {}),
        limit,
      },
    });
    return Array.isArray(data?.results) ? data.results : [];
  },

  async reverseLocation(
    lat: number,
    lng: number,
  ): Promise<import('../types/chat.types').LocationSuggestionItem> {
    const { data } = await axiosInstance.get<
      import('../types/chat.types').LocationSuggestionItem
    >('/circle/locations/reverse', {
      params: { lat, lng },
    });
    return data;
  },

  async sendLocationShare(
    payload: import('../types/chat.types').SendLocationSharePayload,
  ): Promise<{
    sentCount: number;
    location: Record<string, unknown>;
    deliveries: Array<{ channelId: string; message: ChatMessage }>;
  }> {
    const { data } = await axiosInstance.post<{
      sentCount: number;
      location: Record<string, unknown>;
      deliveries: Array<{ channelId: string; message: ChatMessage }>;
    }>('/circle/locations/send', payload);
    return data;
  },

  async detectMyLocation(): Promise<import('../types/chat.types').LocationSuggestionItem | null> {
    try {
      const { data } = await axiosInstance.get<{
        detected: boolean;
        location?: import('../types/chat.types').LocationSuggestionItem | null;
      }>('/circle/locations/me');
      return data?.detected && data.location ? data.location : null;
    } catch {
      return null;
    }
  },

  async editMessage(messageId: string, content: string): Promise<ChatMessage> {
    const { data } = await axiosInstance.patch<ChatMessage>(
      `/circle/messages/${encodeURIComponent(messageId)}`,
      { content },
    );
    return data;
  },

  async deleteMessageRest(messageId: string): Promise<{ success: boolean; messageId?: string }> {
    const { data } = await axiosInstance.delete<{ success: boolean; messageId?: string }>(
      `/circle/messages/${encodeURIComponent(messageId)}`,
    );
    return data;
  },

  async listCircleFiles(params?: {
    channelId?: string;
    fileType?: string;
    limit?: number;
  }): Promise<
    Array<{
      id: string;
      messageId: string;
      channelId: string;
      channelName: string;
      fileUrl: string;
      fileName: string;
      fileType: string;
      fileSize?: number | null;
      senderId: string;
      senderName: string;
      createdAt: string;
    }>
  > {
    const { data } = await axiosInstance.get<{ files?: Array<Record<string, unknown>> }>(
      '/circle/files',
      { params },
    );
    return (Array.isArray(data?.files) ? data.files : []) as Array<{
      id: string;
      messageId: string;
      channelId: string;
      channelName: string;
      fileUrl: string;
      fileName: string;
      fileType: string;
      fileSize?: number | null;
      senderId: string;
      senderName: string;
      createdAt: string;
    }>;
  },

  async listCircleEventsUnified(): Promise<{
    chatEvents: Array<import('../types/chat.types').ChatEventCardSummary & { channelId: string; channelName: string }>;
    campusEvents: CampusEventItem[];
    gmailEvents: Array<{
      id: string;
      externalId: string;
      source: string;
      title: string;
      description: string;
      venue?: string | null;
      organizer?: string;
      sourceUrl?: string | null;
      startsAt: string;
      endsAt?: string | null;
      isUnread: boolean;
      syncedAt: string;
    }>;
  }> {
    const { data } = await axiosInstance.get<{
      chatEvents?: Array<import('../types/chat.types').ChatEventCardSummary & { channelId: string; channelName: string }>;
      campusEvents?: CampusEventItem[];
      gmailEvents?: Array<{
        id: string;
        externalId: string;
        source: string;
        title: string;
        description: string;
        venue?: string | null;
        organizer?: string;
        sourceUrl?: string | null;
        startsAt: string;
        endsAt?: string | null;
        isUnread: boolean;
        syncedAt: string;
      }>;
    }>('/circle/events');
    return {
      chatEvents: Array.isArray(data?.chatEvents) ? data.chatEvents : [],
      campusEvents: Array.isArray(data?.campusEvents) ? data.campusEvents : [],
      gmailEvents: Array.isArray(data?.gmailEvents) ? data.gmailEvents : [],
    };
  },

  async listMcpConnectors(): Promise<{
    connectors: Array<{
      id: string;
      name: string;
      connected: boolean;
      accountLabel?: string | null;
      oauthConfigured?: boolean;
      supportsTokenAuth?: boolean;
      profileUrl?: string | null;
      syncedEventsCount?: number;
      tools?: string[];
    }>;
  }> {
    const { data } = await axiosInstance.get<{
      connectors?: Array<{
        id: string;
        name: string;
        connected: boolean;
        accountLabel?: string | null;
        oauthConfigured?: boolean;
        supportsTokenAuth?: boolean;
        profileUrl?: string | null;
        syncedEventsCount?: number;
        tools?: string[];
      }>;
    }>('/mcp/connectors');
    return { connectors: Array.isArray(data?.connectors) ? data.connectors : [] };
  },

  async getGithubConnectUrl(returnTo = 'academics'): Promise<{
    configured: boolean;
    supportsTokenFallback: boolean;
    url?: string | null;
    message?: string;
  }> {
    const { data } = await axiosInstance.get<{
      configured: boolean;
      supportsTokenFallback: boolean;
      url?: string | null;
      message?: string;
    }>('/mcp/github/connect-url', { params: { returnTo } });
    return data;
  },

  async connectGithubToken(token: string): Promise<{
    connected: boolean;
    account?: { login: string; name?: string; htmlUrl?: string; publicRepos?: number };
  }> {
    const { data } = await axiosInstance.post<{
      connected: boolean;
      account?: { login: string; name?: string; htmlUrl?: string; publicRepos?: number };
    }>('/mcp/github/token', { token });
    return data;
  },

  async disconnectGithub(): Promise<{ disconnected: boolean }> {
    const { data } = await axiosInstance.delete<{ disconnected: boolean }>('/mcp/github');
    return data;
  },

  async listGithubRepos(limit = 12): Promise<{
    connected: boolean;
    accountHandle?: string | null;
    repos: Array<{
      id: number;
      name: string;
      fullName: string;
      isPrivate: boolean;
      url: string;
      description: string;
      language?: string | null;
      stars: number;
      openIssues: number;
      updatedAt?: string | null;
    }>;
  }> {
    const { data } = await axiosInstance.get<{
      connected: boolean;
      accountHandle?: string | null;
      repos?: Array<{
        id: number;
        name: string;
        fullName: string;
        isPrivate: boolean;
        url: string;
        description: string;
        language?: string | null;
        stars: number;
        openIssues: number;
        updatedAt?: string | null;
      }>;
    }>('/mcp/github/repos', { params: { limit } });
    return {
      connected: Boolean(data?.connected),
      accountHandle: data?.accountHandle ?? null,
      repos: Array.isArray(data?.repos) ? data.repos : [],
    };
  },

  async getGmailStatus(): Promise<{ connected: boolean; email?: string | null }> {
    const { data } = await axiosInstance.get<{ connected: boolean; email?: string | null }>(
      '/universities/auth/google-gmail/status',
    );
    return data;
  },

  async getGmailConnectUrl(returnTo = 'chat'): Promise<{ url: string }> {
    const { data } = await axiosInstance.get<{ url: string }>(
      '/universities/auth/google-gmail/connect-url',
      { params: { returnTo } },
    );
    return data;
  },

  async disconnectGmail(): Promise<{ disconnected: boolean }> {
    const { data } = await axiosInstance.delete<{ disconnected: boolean }>(
      '/universities/auth/google-gmail',
    );
    return data;
  },

  async runGmailSync(): Promise<{
    success: boolean;
    error?: string;
    message?: string;
    scannedCount?: number;
    syncedEventsCount?: number;
  }> {
    const { data } = await axiosInstance.post<{
      success: boolean;
      error?: string;
      message?: string;
      scannedCount?: number;
      syncedEventsCount?: number;
    }>('/universities/email-sync/run', {});
    return data;
  },
};

function triggerBlobDownload(blob: Blob, fileName: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.download = fileName || 'attachment';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

/**
 * Downloads or opens a chat attachment cleanly:
 * - Protected `/api/chat/files/*` endpoints use `axiosInstance` (carrying cookies + auth).
 * - Public CDN URLs (e.g. Cloudinary `res.cloudinary.com`) must NOT send `withCredentials: true`
 *   because CDNs return `Access-Control-Allow-Origin: *`, which browsers reject with credentials.
 */
export async function openOrDownloadChatAttachment(
  rawUrl: string,
  fileName?: string | null,
): Promise<void> {
  const resolved = resolveChatAssetUrl(rawUrl);
  if (!resolved) {
    throw new Error('Missing attachment URL');
  }

  const protectedAsset =
    isProtectedChatAssetUrl(rawUrl) || isProtectedChatAssetUrl(resolved);

  if (protectedAsset) {
    const axiosPath = toAxiosAssetPath(resolved);
    const res = await axiosInstance.get<Blob>(axiosPath, {
      responseType: 'blob',
    });
    triggerBlobDownload(res.data, fileName || 'attachment');
    return;
  }

  try {
    const res = await fetch(resolved, {
      mode: 'cors',
      credentials: 'omit',
    });
    if (res.ok) {
      const blob = await res.blob();
      triggerBlobDownload(blob, fileName || 'attachment');
      return;
    }
  } catch {
    // External host may block programmatic fetch CORS; open directly in a new tab.
  }

  window.open(resolved, '_blank', 'noopener,noreferrer');
}
