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
  | 'updates'
  | 'communities'
  | 'calls'
  | 'saved'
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
  username?: string | null;
  avatarUrl?: string | null;
}

export type CircleChannelType =
  | 'TEXT'
  | 'ANNOUNCEMENT'
  | 'FORUM'
  | 'MEDIA'
  | 'VOICE'
  | 'STAGE'
  | 'EVENT'
  | 'RESOURCE';

export type CommunityVisibility = 'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE';

export type CirclePermission =
  | 'VIEW_CHANNEL'
  | 'SEND_MESSAGES'
  | 'CREATE_THREADS'
  | 'SEND_IN_THREADS'
  | 'MANAGE_MESSAGES'
  | 'MANAGE_CHANNELS'
  | 'MANAGE_ROLES'
  | 'KICK_MEMBERS'
  | 'BAN_MEMBERS'
  | 'MUTE_MEMBERS'
  | 'MANAGE_INVITES'
  | 'MODERATE_THREADS'
  | 'START_CALLS'
  | 'SPEAK_IN_STAGE'
  | 'ADMINISTRATOR';

export interface EffectiveChannelPermissions {
  isOwner: boolean;
  isAdmin: boolean;
  isBanned: boolean;
  basePermissions: CirclePermission[];
  permissions: CirclePermission[];
  appliedOverrideRoleIds: string[];
  canView: boolean;
  canSend: boolean;
  canCreateThread: boolean;
  canSendInThread: boolean;
  canManageMessages: boolean;
  canManageChannels: boolean;
  canManageRoles: boolean;
  canModerateMembers: boolean;
  canModerateThreads: boolean;
}

export type ChatWallpaperThemeId =
  | 'default'
  | 'midnight'
  | 'emerald'
  | 'indigo'
  | 'sunset';

export interface ConversationUserState {
  isPinned: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  isMuted: boolean;
  chatTheme: ChatWallpaperThemeId;
}

export interface Channel {
  id: string;
  name: string;
  description?: string | null;
  type?: CircleChannelType | string;
  topic?: string | null;
  isDirect?: boolean;
  isPrivate?: boolean;
  isLocked?: boolean;
  slowModeSeconds?: number;
  communityId?: string | null;
  categoryId?: string | null;
  position?: number;
  effectivePermissions?: EffectiveChannelPermissions | null;
  unreadCount?: number;
  activeVoiceCount?: number;
  memberCount?: number;
  isBlocked?: boolean;
  userState?: ConversationUserState;
  friend?: FriendProfile;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface HydratedReplyTo {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  fileUrl?: string | null;
  fileType?: string | null;
  fileName?: string | null;
  isDeleted?: boolean;
}

export type CircleMessageType =
  | 'TEXT'
  | 'IMAGE'
  | 'VIDEO'
  | 'AUDIO'
  | 'FILE'
  | 'STICKER'
  | 'GIF'
  | 'LOCATION'
  | 'CONTACT'
  | 'POLL'
  | 'PAYMENT_REQUEST'
  | 'EVENT';

export type EventRsvpResponse = 'GOING' | 'MAYBE' | 'DECLINED';

export interface ChatPaymentRequestSummary {
  id: string;
  channelId: string;
  messageId: string;
  requesterId: string;
  upiId: string;
  payeeName: string;
  amountPaise: number;
  amountRupees: string;
  currency: string;
  note?: string | null;
  escrowContractId?: string | null;
  status: 'PENDING' | 'VERIFICATION_PENDING' | 'PAID' | 'CANCELLED' | string;
  utrNumber?: string | null;
  submittedById?: string | null;
  submittedAt?: string | null;
  verifiedMethod?: string | null;
  gatewayProvider?: string | null;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  paidById?: string | null;
  paidAt?: string | null;
  upiUri: string;
  createdAt: string;
}

export interface ChatEventCardSummary {
  id: string;
  channelId: string;
  messageId: string;
  creatorId: string;
  title: string;
  description?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt?: string | null;
  goingCount: number;
  maybeCount: number;
  declinedCount: number;
  totalRsvps: number;
  myResponse: EventRsvpResponse | null;
  createdAt: string;
}

export interface ChatPollOptionSummary {
  id: string;
  text: string;
  position: number;
  voteCount: number;
  votedByMe: boolean;
}

export interface ChatPollSummary {
  id: string;
  channelId: string;
  messageId: string;
  createdById: string;
  question: string;
  allowMultiple: boolean;
  isClosed: boolean;
  totalVotes: number;
  options: ChatPollOptionSummary[];
}

export interface CircleGifItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  width: number;
  height: number;
  tags: string[];
}

export interface BuiltinStickerItem {
  id: string;
  packId: string;
  packName: string;
  label: string;
  emoji: string;
  bgColor: string;
  accentColor: string;
}

export interface CustomStickerItem {
  id: string;
  ownerId: string;
  packName: string;
  label: string;
  emoji?: string | null;
  imageUrl: string;
  createdAt: string;
}

export interface CircleStickersResponse {
  builtinPacks: Array<{
    id: string;
    name: string;
    stickers: BuiltinStickerItem[];
  }>;
  customStickers: CustomStickerItem[];
}

export interface ChatMessage {
  id: string;
  content: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  messageType?: CircleMessageType | string;
  metadata?: Record<string, unknown> | null;
  poll?: ChatPollSummary | null;
  paymentRequest?: ChatPaymentRequestSummary | null;
  eventCard?: ChatEventCardSummary | null;
  clientMessageId?: string | null;
  forwardedFromId?: string | null;
  replyToId?: string | null;
  replyTo?: HydratedReplyTo | null;
  threadId?: string | null;
  status?: string;
  fileUrl?: string | null;
  fileType?: 'IMAGE' | 'PDF' | 'DOCUMENT' | 'AUDIO' | 'VIDEO' | string | null;
  fileName?: string | null;
  fileSize?: number | null;
  createdAt: string;
  editedAt?: string | null;
  isDeleted?: boolean;
  isEdited?: boolean;
  reactionsSummary?: ReactionSummary[];
  isPinned?: boolean;
  pinnedById?: string | null;
  isSaved?: boolean;
  readByCount?: number;
}

export interface SavedMessageRecord {
  id: string;
  note: string | null;
  savedAt: string;
  channelId: string;
  message: ChatMessage;
}

export interface MessageDraftRecord {
  id?: string;
  channelId: string;
  userId?: string;
  content: string;
  replyToId?: string | null;
  updatedAt?: string;
}

export interface TypingUser {
  userId: string;
  name: string;
}

export type CallNetworkProfile =
  | 'AUTO'
  | 'HIGH_HD'
  | 'BALANCED'
  | 'LOW_BANDWIDTH'
  | 'AUDIO_ONLY';

export type CallMode = 'DIRECT_ONE_TO_ONE' | 'GROUP_CALL' | 'STAGE' | 'HUDDLE';

export interface AdaptiveCallPreset {
  label: string;
  maxWidth: number;
  maxHeight: number;
  maxFps: number;
  maxVideoBitrateBps: number;
  maxAudioBitrateBps: number;
  simulcast: boolean;
  dynacast: boolean;
  red: boolean;
  dtx: boolean;
  preferredVideoQuality: 'HIGH' | 'MEDIUM' | 'LOW' | 'OFF';
}

export type AdaptiveCallPresetsMap = Record<
  'HIGH_HD' | 'BALANCED' | 'LOW_BANDWIDTH' | 'AUDIO_ONLY',
  AdaptiveCallPreset
>;

export interface CallParticipantSummary {
  id?: string;
  sessionId: string;
  userId: string;
  deviceKey: string;
  platform: string;
  networkProfile: CallNetworkProfile;
  audioMuted: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  isOnHold: boolean;
  joinedAt?: string;
  leftAt?: string | null;
}

export interface ActiveCallSession {
  id: string;
  channelId: string;
  roomName: string;
  mode: CallMode;
  initiatedById: string;
  isVideo: boolean;
  qualityMode: CallNetworkProfile;
  status: 'RINGING' | 'ACTIVE' | 'ENDED' | string;
  channelName?: string;
  isDirect?: boolean;
  joinedDevices?: Array<{
    deviceKey: string;
    platform: string;
    networkProfile: CallNetworkProfile;
    isOnHold: boolean;
  }>;
  participants?: CallParticipantSummary[];
  activeParticipantCount?: number;
  startedAt?: string;
}

export interface CallHistoryItem {
  id: string;
  channelId: string;
  roomName: string;
  title: string;
  isDirect: boolean;
  isVideo: boolean;
  mode: string;
  status: string;
  direction: 'INCOMING' | 'OUTGOING';
  missed: boolean;
  durationSec: number;
  participantCount: number;
  peerUserId?: string | null;
  peerUsername?: string | null;
  peerAvatarUrl?: string | null;
  startedAt: string;
  endedAt?: string | null;
}

export interface CallLinkItem {
  id: string;
  code: string;
  channelId?: string | null;
  createdById: string;
  creatorName?: string;
  title: string;
  isVideo: boolean;
  scheduledFor?: string | null;
  expiresAt?: string | null;
  isRevoked: boolean;
  joinPath: string;
  createdAt: string;
}

export interface CircleStatusItem {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string | null;
  mediaType: 'TEXT' | 'IMAGE' | 'VIDEO' | string;
  textContent?: string | null;
  mediaUrl?: string | null;
  bgColor: string;
  privacy: 'EVERYONE' | 'CONTACTS' | 'ONLY_ME' | string;
  createdAt: string;
  expiresAt: string;
  viewedByMe: boolean;
  viewCount?: number;
  viewers?: Array<{
    userId: string;
    fullName: string;
    username: string;
    viewedAt: string;
  }>;
}

export interface CircleStatusAuthorGroup {
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string | null;
  latestAt: string;
  unviewedCount: number;
  isMuted: boolean;
  items: CircleStatusItem[];
}

export interface CircleStatusFeedResponse {
  myStatuses: CircleStatusItem[];
  recent: CircleStatusAuthorGroup[];
  viewed: CircleStatusAuthorGroup[];
  muted: CircleStatusAuthorGroup[];
}

export interface ActiveWebCallEntry {
  sessionId: string;
  channelId: string;
  roomName: string;
  title: string;
  mode: CallMode;
  isVideo: boolean;
  networkProfile: CallNetworkProfile;
  isOnHold: boolean;
  isDirect: boolean;
  targetUserId?: string;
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
  profilePhotoVisibility?: CircleVisibility;
  statusVisibility?: CircleVisibility;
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

export interface CommunityRole {
  id: string;
  communityId: string;
  name: string;
  color: string;
  position: number;
  isDefault: boolean;
  permissions: CirclePermission[];
  permissionsJson?: string | null;
}

export interface CommunityCategory {
  id: string;
  communityId: string;
  name: string;
  position: number;
}

export interface ChannelRoleOverride {
  id?: string;
  channelId: string;
  roleId: string;
  allowJson?: string | null;
  denyJson?: string | null;
  allow?: CirclePermission[];
  deny?: CirclePermission[];
}

export interface CommunityChannel extends Channel {
  roleOverrides?: ChannelRoleOverride[];
}

export interface RoleBadgeSummary {
  id: string;
  name: string;
  color: string;
  position: number;
}

export interface CommunityMemberItem {
  id: string;
  communityId: string;
  userId: string;
  nickname?: string | null;
  mutedUntil?: string | null;
  joinedAt: string;
  displayName?: string;
  fullName?: string;
  username?: string | null;
  avatarUrl?: string | null;
  roleIds: string[];
  primaryRole?: RoleBadgeSummary | null;
  roleBadges?: RoleBadgeSummary[];
}

export interface CommunitySummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconUrl?: string | null;
  visibility: CommunityVisibility;
  universityId?: string | null;
  ownerId: string;
  isMember: boolean;
  memberCount: number;
  channelCount: number;
  unreadCount?: number;
  createdAt: string;
}

export interface CommunityDetail extends CommunitySummary {
  myPermissions: EffectiveChannelPermissions | null;
  categories: CommunityCategory[];
  roles: CommunityRole[];
  channels: CommunityChannel[];
  members: CommunityMemberItem[];
}

export interface CommunityInvite {
  id: string;
  communityId: string;
  code: string;
  createdById: string;
  expiresAt?: string | null;
  maxUses?: number | null;
  useCount: number;
  isRevoked: boolean;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  channelId: string;
  parentMessageId?: string | null;
  title: string;
  createdById: string;
  isArchived: boolean;
  isLocked: boolean;
  messageCount: number;
  lastMessageAt?: string | null;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  isLocked: boolean;
  threadId?: string | null;
  replyCount: number;
  createdAt: string;
}

export interface LocationSuggestionItem {
  label: string;
  address: string;
  lat: number;
  lng: number;
  category?: string;
  source?: string;
  mapUrl?: string;
}

export interface SendLocationSharePayload {
  label: string;
  address?: string;
  lat: number;
  lng: number;
  isLive?: boolean;
  accuracyMeters?: number;
  source?: string;
  channelId?: string;
  channelIds?: string[];
  targetUserId?: string;
  recipientUserIds?: string[];
  replyToId?: string;
}
