export type CirclePresenceStatus =
  | 'ONLINE'
  | 'IDLE'
  | 'DND'
  | 'INVISIBLE'
  | 'OFFLINE'
  | 'IN_CALL'
  | 'IN_MEETING'
  | 'FOCUS';

export type CircleVisibility = 'EVERYONE' | 'CONTACTS' | 'NOBODY';

export type CircleNavSection =
  | 'home'
  | 'messages'
  | 'communities'
  | 'calls'
  | 'events'
  | 'discover'
  | 'files'
  | 'notifications'
  | 'search'
  | 'profile'
  | 'settings';

export interface FriendProfile {
  id: string;
  name: string;
  email: string;
}

export interface Channel {
  id: string;
  name: string;
  description?: string | null;
  type?: string;
  topic?: string | null;
  isDirect?: boolean;
  isPrivate?: boolean;
  slowModeSeconds?: number;
  memberCount?: number;
  isBlocked?: boolean;
  friend?: FriendProfile;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  channelId: string;
  senderId: string;
  senderName: string;
  replyToId?: string | null;
  status?: string;
  fileUrl?: string | null;
  fileType?: 'IMAGE' | 'PDF' | 'DOCUMENT' | 'AUDIO' | 'VIDEO' | string | null;
  fileName?: string | null;
  fileSize?: number | null;
  createdAt: string;
  editedAt?: string | null;
  isDeleted?: boolean;
  isEdited?: boolean;
}

export interface CirclePresence {
  userId: string;
  status: CirclePresenceStatus;
  customText: string | null;
  customEmoji: string | null;
  customStatus?: string | null;
  activeSocketCount?: number;
  lastSeenAt: string | null;
}

export interface CirclePreferences {
  userId: string;
  lastSeenVisibility: CircleVisibility;
  onlineStatusVisibility: CircleVisibility;
  readReceiptsEnabled: boolean;
  typingIndicatorsEnabled: boolean;
  allowDmFromNonCampus: boolean;
  aiAssistEnabled: boolean;
  voiceTranscriptionEnabled: boolean;
  privateNotificationPreview: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

export interface CircleDevice {
  id: string;
  userId: string;
  deviceKey: string;
  platform: 'WEB' | 'ANDROID' | 'IOS' | 'WINDOWS' | 'MACOS' | 'LINUX' | string;
  deviceName: string;
  pushToken?: string | null;
  appVersion?: string | null;
  isRevoked: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface BlockedUserRecord {
  id: string;
  blockerId: string;
  blockedId: string;
  reason?: string | null;
  createdAt: string;
  blockedUser?: {
    id: string;
    fullName: string;
    username: string;
    email: string;
    avatarUrl?: string | null;
  } | null;
}

export interface CircleMeResponse {
  user: {
    id: string;
    email: string;
    username: string;
    fullName: string;
    bio?: string | null;
    avatarUrl?: string | null;
    branch?: string | null;
    batch?: number | null;
    role: string;
    status: string;
    universityId?: string | null;
    institutionalEmail?: string | null;
    university?: { id: string; name: string; shortCode: string } | null;
  };
  presence: CirclePresence;
  preferences: CirclePreferences;
  stats: {
    activeDeviceCount: number;
    blockedUserCount: number;
  };
}

export interface CircleSearchUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
  branch?: string | null;
  university?: { id: string; name: string; shortCode: string } | null;
  presenceStatus: string;
  customText?: string | null;
}

export interface CircleSearchMessageHit extends ChatMessage {
  channel?: {
    id: string;
    name: string;
    isDirect: boolean;
    type?: string;
  };
}

export interface CirclePublicProfile {
  id: string;
  username: string;
  fullName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  branch?: string | null;
  batch?: number | null;
  university?: { id: string; name: string; shortCode: string } | null;
  isBlocked: boolean;
  blockedByMe: boolean;
  canDirectMessage: boolean;
  presence: {
    status: string;
    customText: string | null;
    customEmoji: string | null;
    lastSeenAt: string | null;
  } | null;
}

export interface CircleConversationsResponse {
  channels: Channel[];
  directs: Channel[];
}

export interface CircleCursorMessagesResponse {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface CampusEventItem {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  category?: string | null;
  eventDate?: string | null;
  createdAt?: string;
}
