import { axiosInstance } from '@/lib/api';
import type {
  BlockedUserRecord,
  CampusEventItem,
  CircleConversationsResponse,
  CircleCursorMessagesResponse,
  CircleDevice,
  CircleMeResponse,
  CirclePreferences,
  CirclePresenceStatus,
  CirclePublicProfile,
  CircleSearchMessageHit,
  CircleSearchUser,
} from '../types/chat.types';

const DEVICE_KEY_STORAGE = 'northstar_circle_device_key';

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
