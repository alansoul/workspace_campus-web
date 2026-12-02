import { axiosInstance } from '@/lib/api';
import type {
  ActiveCallSession,
  AdaptiveCallPresetsMap,
  BlockedUserRecord,
  CallMode,
  CallNetworkProfile,
  CallParticipantSummary,
  CampusEventItem,
  ChatMessage,
  CircleConversationsResponse,
  CircleCursorMessagesResponse,
  CircleDevice,
  CircleMeResponse,
  CirclePreferences,
  CirclePresenceStatus,
  CirclePublicProfile,
  CircleSearchMessageHit,
  CircleSearchUser,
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
};
