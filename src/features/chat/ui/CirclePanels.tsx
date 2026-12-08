'use client';

import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Calendar,
  FileText,
  FolderOpen,
  Hash,
  Laptop,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Plus,
  Search,
  Shield,
  ShieldBan,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  Video,
  Wifi,
} from 'lucide-react';
import { toast } from 'sonner';
import { LocationShareModal } from './RichMediaModals';
import type {
  ActiveCallSession,
  ActiveWebCallEntry,
  BlockedUserRecord,
  CallNetworkProfile,
  CampusEventItem,
  Channel,
  ChatMessage,
  CircleDevice,
  CircleMeResponse,
  CircleNavSection,
  CirclePreferences,
  CirclePresenceStatus,
  CircleSearchMessageHit,
  CircleSearchUser,
  CircleVisibility,
  SavedMessageRecord,
} from '../types/chat.types';
import { axiosInstance } from '@/lib/api';
import { circleApi } from '../services/circle.api';
import { CommunityWorkbench } from './CommunityWorkbench';
import {
  AvatarDpUploader,
  CallsUpgradeSection,
  StatusUpdatesPanel,
} from './CallsAndStatusPanels';
import { resolveChatAssetUrl, toAxiosAssetPath } from '../utils/messageFormat';

function formatBytesCompact(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface OnlineMember {
  userId: string;
  name: string;
  status?: string;
  customText?: string | null;
}

export const PRESENCE_META: Record<
  CirclePresenceStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  ONLINE: {
    label: 'Online',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  IDLE: {
    label: 'Idle',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  DND: {
    label: 'Do Not Disturb',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  INVISIBLE: {
    label: 'Invisible',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  },
  OFFLINE: {
    label: 'Offline',
    dotClass: 'bg-slate-300 dark:bg-slate-600',
    badgeClass: 'bg-slate-500/10 text-slate-500 dark:text-slate-400',
  },
  IN_CALL: {
    label: 'In a Call',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  IN_MEETING: {
    label: 'In a Meeting',
    dotClass: 'bg-teal-500',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  FOCUS: {
    label: 'Focus Mode',
    dotClass: 'bg-teal-500',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
};

interface CirclePanelsProps {
  section: Exclude<CircleNavSection, 'messages'>;
  userName: string;
  circleMe: CircleMeResponse | null;
  circleLoading: boolean;
  channels: Channel[];
  directChats: Channel[];
  onlineMembers: OnlineMember[];
  activeMessages: ChatMessage[];
  activeChannel: Channel | null;
  isConnected: boolean;
  activeLiveKitRoom: string | null;
  activeCalls?: ActiveWebCallEntry[];
  availableRemoteCalls?: ActiveCallSession[];
  defaultNetworkProfile?: CallNetworkProfile;
  devices: CircleDevice[];
  blockedUsers: BlockedUserRecord[];
  currentDeviceKey: string;
  onNavigate: (next: CircleNavSection) => void;
  onOpenChannel: (channel: Channel) => void;
  onOpenChannelId: (channelId: string) => void;
  onStartDirect?: (payload: {
    targetUserId?: string;
    username?: string;
    friendEmail?: string;
  }) => Promise<void>;
  onStartDirectByEmail?: (email: string) => Promise<void>;
  onOpenAddFriend: () => void;
  onOpenCreateChannel: () => void;
  onStartCall: (channelId: string, isVideo: boolean, targetUserId?: string) => void;
  onEndCall: (sessionId?: string, endForAll?: boolean) => void;
  onJoinRemoteCall?: (session: ActiveCallSession) => Promise<void>;
  onTransferCallHere?: (session: ActiveCallSession) => Promise<void>;
  onSwitchCall?: (sessionId: string) => void;
  onToggleHoldCall?: (sessionId: string) => void;
  onChangeDefaultNetworkProfile?: (profile: CallNetworkProfile) => void;
  onUnsaveMessage?: (messageId: string) => Promise<void>;
  onUploadFile?: (file: File) => Promise<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }>;
  onUpdateProfile: (payload: {
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
    status?: CirclePresenceStatus;
    customText?: string | null;
    customEmoji?: string | null;
  }) => Promise<void>;
  onUpdatePreferences: (
    payload: Partial<Omit<CirclePreferences, 'userId'>>,
  ) => Promise<void>;
  onRevokeDevice: (deviceId: string) => Promise<void>;
  onBlockUser: (userId: string) => Promise<void>;
  onUnblockUser: (userId: string) => Promise<void>;
}

export function CirclePanels({
  section,
  userName,
  circleMe,
  circleLoading,
  channels,
  directChats,
  onlineMembers,
  activeMessages,
  activeChannel,
  isConnected,
  activeLiveKitRoom,
  activeCalls = [],
  availableRemoteCalls = [],
  defaultNetworkProfile = 'AUTO',
  devices,
  blockedUsers,
  currentDeviceKey,
  onNavigate,
  onOpenChannel,
  onOpenChannelId,
  onStartDirect,
  onStartDirectByEmail,
  onOpenAddFriend,
  onOpenCreateChannel,
  onStartCall,
  onEndCall,
  onJoinRemoteCall,
  onTransferCallHere,
  onSwitchCall,
  onToggleHoldCall,
  onChangeDefaultNetworkProfile,
  onUnsaveMessage,
  onUploadFile,
  onUpdateProfile,
  onUpdatePreferences,
  onRevokeDevice,
  onBlockUser,
  onUnblockUser,
}: CirclePanelsProps) {
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [discoverUsers, setDiscoverUsers] = useState<CircleSearchUser[]>([]);
  const [loadedDiscoverQuery, setLoadedDiscoverQuery] = useState<string | null>(null);
  const [locationTargetPeer, setLocationTargetPeer] = useState<CircleSearchUser | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<CircleSearchMessageHit[]>([]);
  const [searchUsersHits, setSearchUsersHits] = useState<CircleSearchUser[]>([]);
  const [loadedSearchQuery, setLoadedSearchQuery] = useState<string | null>(null);

  const [events, setEvents] = useState<CampusEventItem[]>([]);
  const [chatEvents, setChatEvents] = useState<
    Array<import('../types/chat.types').ChatEventCardSummary & { channelId: string; channelName: string }>
  >([]);
  const [gmailEvents, setGmailEvents] = useState<
    Array<{
      id: string;
      externalId: string;
      title: string;
      description: string;
      venue?: string | null;
      organizer?: string;
      sourceUrl?: string | null;
      startsAt: string;
    }>
  >([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<{ connected: boolean; email?: string | null }>({
    connected: false,
  });
  const [syncingGmail, setSyncingGmail] = useState(false);

  const [filesScope, setFilesScope] = useState<'all' | 'channel'>('all');
  const [filesTypeFilter, setFilesTypeFilter] = useState<string>('ALL');
  const [serverFiles, setServerFiles] = useState<
    Array<{
      id: string;
      channelId: string;
      channelName: string;
      fileUrl: string;
      fileName: string;
      fileType: string;
      fileSize?: number | null;
      senderName: string;
      createdAt: string;
    }>
  >([]);
  const [loadedFilesKey, setLoadedFilesKey] = useState<string | null>(null);

  const [quietStartEdit, setQuietStartEdit] = useState<string | null>(null);
  const [quietEndEdit, setQuietEndEdit] = useState<string | null>(null);

  const [savedItems, setSavedItems] = useState<SavedMessageRecord[]>([]);
  const [savedLoaded, setSavedLoaded] = useState(false);

  const [fullNameEdit, setFullNameEdit] = useState<string | null>(null);
  const [bioEdit, setBioEdit] = useState<string | null>(null);
  const [customStatusEdit, setCustomStatusEdit] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const fullNameDraft = fullNameEdit ?? circleMe?.user?.fullName ?? '';
  const bioDraft = bioEdit ?? circleMe?.user?.bio ?? '';
  const customStatusDraft = customStatusEdit ?? circleMe?.presence?.customText ?? '';

  const discoverLoading = section === 'discover' && loadedDiscoverQuery !== discoverQuery;
  const eventsLoading = section === 'events' && !eventsLoaded;
  const trimmedSearch = searchQuery.trim();
  const searching =
    section === 'search' && Boolean(trimmedSearch) && loadedSearchQuery !== trimmedSearch;
  const visibleSearchHits = trimmedSearch ? searchHits : [];
  const visibleSearchUsers = trimmedSearch ? searchUsersHits : [];

  useEffect(() => {
    if (section !== 'discover') return;
    let active = true;
    const targetQuery = discoverQuery;
    circleApi
      .searchUsers(targetQuery, 24)
      .then((list) => {
        if (!active) return;
        setDiscoverUsers(list);
        setLoadedDiscoverQuery(targetQuery);
      })
      .catch(() => {
        if (!active) return;
        setDiscoverUsers([]);
        setLoadedDiscoverQuery(targetQuery);
      });
    return () => {
      active = false;
    };
  }, [section, discoverQuery]);

  useEffect(() => {
    if (section !== 'events') return;
    let active = true;
    const loadEvents = async () => {
      try {
        const [unified, gmStatus] = await Promise.all([
          typeof circleApi.listCircleEventsUnified === 'function'
            ? circleApi.listCircleEventsUnified()
            : circleApi.listCampusEvents().then((campusEvents) => ({
                chatEvents: [],
                campusEvents,
                gmailEvents: [],
              })),
          typeof circleApi.getGmailStatus === 'function'
            ? circleApi.getGmailStatus().catch(() => ({ connected: false }))
            : Promise.resolve({ connected: false }),
        ]);
        if (!active) return;
        setEvents(unified.campusEvents);
        setChatEvents(unified.chatEvents);
        setGmailEvents(unified.gmailEvents);
        setGmailStatus(gmStatus);
        setEventsLoaded(true);
      } catch {
        if (!active) return;
        setEvents([]);
        setEventsLoaded(true);
      }
    };
    void loadEvents();
    return () => {
      active = false;
    };
  }, [section]);

  const filesKey = `${filesScope}:${filesScope === 'channel' ? (activeChannel?.id || '') : 'all'}:${filesTypeFilter}`;
  const filesLoading =
    section === 'files' &&
    typeof circleApi.listCircleFiles === 'function' &&
    loadedFilesKey !== filesKey;

  useEffect(() => {
    if (section !== 'files') return;
    if (typeof circleApi.listCircleFiles !== 'function') return;
    let active = true;
    const keySnapshot = filesKey;
    circleApi
      .listCircleFiles({
        ...(filesScope === 'channel' && activeChannel ? { channelId: activeChannel.id } : {}),
        ...(filesTypeFilter !== 'ALL' ? { fileType: filesTypeFilter } : {}),
        limit: 80,
      })
      .then((list) => {
        if (!active) return;
        setServerFiles(list);
        setLoadedFilesKey(keySnapshot);
      })
      .catch(() => {
        if (!active) return;
        setServerFiles([]);
        setLoadedFilesKey(keySnapshot);
      });
    return () => {
      active = false;
    };
  }, [section, filesKey, filesScope, filesTypeFilter, activeChannel]);

  useEffect(() => {
    if (section !== 'saved') return;
    let active = true;
    circleApi
      .listSaved()
      .then((list) => {
        if (!active) return;
        setSavedItems(list);
        setSavedLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setSavedItems([]);
        setSavedLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    if (section !== 'search' || !trimmedSearch) return;
    let active = true;
    const q = trimmedSearch;
    const handle = window.setTimeout(() => {
      Promise.all([
        circleApi.searchMessages(q, undefined, 20).catch(() => ({ results: [], total: 0 })),
        circleApi.searchUsers(q, 12).catch(() => []),
      ]).then(([msgRes, usrRes]) => {
        if (!active) return;
        setSearchHits(msgRes.results);
        setSearchUsersHits(usrRes);
        setLoadedSearchQuery(q);
      });
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [section, trimmedSearch]);

  const rawStatus: CirclePresenceStatus = circleMe?.presence?.status ?? 'ONLINE';
  const currentStatus: CirclePresenceStatus =
    isConnected && rawStatus === 'OFFLINE' ? 'ONLINE' : rawStatus;
  const statusMeta = PRESENCE_META[currentStatus] ?? PRESENCE_META.ONLINE;
  const preferences = circleMe?.preferences;

  const mediaMessages =
    serverFiles.length > 0
      ? serverFiles
      : activeMessages
          .filter((m) => Boolean(m.fileUrl) && !m.isDeleted)
          .map((m) => ({
            id: m.id,
            channelId: m.channelId,
            channelName: activeChannel?.isDirect
              ? activeChannel.friend?.name || 'Direct Chat'
              : `#${activeChannel?.name || 'channel'}`,
            fileUrl: m.fileUrl!,
            fileName: m.fileName || 'Shared Attachment',
            fileType: m.fileType || 'FILE',
            fileSize: m.fileSize ?? null,
            senderName: m.senderName,
            createdAt: m.createdAt,
          }));

  const handleOpenSharedFile = async (fileUrl: string, fileName: string) => {
    const resolved = resolveChatAssetUrl(fileUrl);
    const axiosPath = toAxiosAssetPath(fileUrl || resolved);
    if (!axiosPath) {
      window.open(resolved, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const res = await axiosInstance.get<Blob>(axiosPath, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.target = '_blank';
      a.download = fileName || 'attachment';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch {
      toast.error('This file is no longer available on the server. Re-upload it in chat.');
    }
  };

  const handleSyncGmailEvents = async () => {
    if (!gmailStatus.connected) {
      try {
        const res = await circleApi.getGmailConnectUrl('chat');
        if (res?.url) {
          window.location.assign(res.url);
          return;
        }
      } catch {
        toast.error('Unable to start Gmail OAuth connect flow.');
        return;
      }
    }
    setSyncingGmail(true);
    try {
      const res = await circleApi.runGmailSync();
      if (!res?.success && res?.error === 'AUTH_REQUIRED') {
        const oauth = await circleApi.getGmailConnectUrl('chat');
        if (oauth?.url) window.location.assign(oauth.url);
        return;
      }
      const unified = await circleApi.listCircleEventsUnified();
      setEvents(unified.campusEvents);
      setChatEvents(unified.chatEvents);
      setGmailEvents(unified.gmailEvents);
      toast.success(
        `Synced Gmail: ${res?.syncedEventsCount ?? unified.gmailEvents.length} event(s) found.`,
      );
    } catch {
      toast.error('Failed to sync Gmail events.');
    } finally {
      setSyncingGmail(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        fullName: fullNameDraft.trim() || undefined,
        bio: bioDraft.trim(),
        customText: customStatusDraft.trim() || null,
      });
      setFullNameEdit(null);
      setBioEdit(null);
      setCustomStatusEdit(null);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePref = async (
    key: keyof Omit<CirclePreferences, 'userId'>,
    value: boolean | CircleVisibility | string | null,
  ) => {
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({ [key]: value });
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="chat-scrollbar flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* HOME */}
        {section === 'home' && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/70">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusMeta.dotClass}`} />
                  <span>Northstar Circle · {isConnected ? 'Connected' : 'Connecting…'}</span>
                </div>
                <h1 className="mt-1 text-2xl font-bold tracking-tight">
                  Welcome back, {circleMe?.user?.fullName || userName}
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {circleMe?.presence?.customText
                    ? `Status: ${circleMe.presence.customText}`
                    : `${channels.length} channels · ${directChats.length} direct chats · ${onlineMembers.length} peers online`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Open Messages</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAddFriend}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Mail className="h-4 w-4" />
                  <span>New DM</span>
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Channels ({channels.length})
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenCreateChannel}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {channels.slice(0, 6).map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onOpenChannel(ch)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-900"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Hash className="h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{ch.name}</div>
                          {ch.description && (
                            <div className="truncate text-xs text-slate-500">{ch.description}</div>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">Open</span>
                    </button>
                  ))}
                  {channels.length === 0 && (
                    <p className="py-4 text-center text-sm text-slate-500">No channels loaded yet.</p>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Direct Conversations ({directChats.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('discover')}
                    className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    Browse People
                  </button>
                </div>
                <div className="space-y-1.5">
                  {directChats.slice(0, 6).map((dm) => (
                    <button
                      key={dm.id}
                      type="button"
                      onClick={() => onOpenChannel(dm)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-900"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                          {(dm.friend?.name || 'P')[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">
                            {dm.friend?.name || 'Direct Chat'}
                          </div>
                          {dm.friend?.username ? (
                            <div className="truncate text-xs text-slate-500">
                              @{dm.friend.username}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">Message</span>
                    </button>
                  ))}
                  {directChats.length === 0 && (
                    <p className="py-4 text-center text-sm text-slate-500">
                      No direct conversations yet. Start a DM from Discover or New DM.
                    </p>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* COMMUNITIES */}
        {section === 'communities' && (
          <CommunityWorkbench
            channels={channels}
            currentUserId={circleMe?.user.id}
            onOpenChannel={onOpenChannel}
            onOpenCreateChannel={onOpenCreateChannel}
          />
        )}

        {/* STATUS & 24H UPDATES */}
        {section === 'updates' && (
          <StatusUpdatesPanel
            userName={userName}
            userAvatarUrl={circleMe?.user?.avatarUrl}
            onUploadFile={onUploadFile}
          />
        )}

        {/* CALLS */}
        {section === 'calls' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold">Cross-Device Voice &amp; Video Hub</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Adaptive 1-on-1 cinema, simultaneous multi-calls, low-bandwidth recovery, and instant device transfer.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onChangeDefaultNetworkProfile && (
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900">
                    <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Default Quality</span>
                    <select
                      aria-label="Default Call Network Quality"
                      value={defaultNetworkProfile}
                      onChange={(e) =>
                        onChangeDefaultNetworkProfile(e.target.value as CallNetworkProfile)
                      }
                      className="bg-transparent font-semibold text-emerald-600 outline-none dark:text-emerald-300"
                    >
                      <option value="AUTO">Auto Adaptive</option>
                      <option value="HIGH_HD">High HD (1080p)</option>
                      <option value="BALANCED">Balanced (720p)</option>
                      <option value="LOW_BANDWIDTH">Low Bandwidth (240p)</option>
                      <option value="AUDIO_ONLY">Audio Priority</option>
                    </select>
                  </label>
                )}
                {activeLiveKitRoom && (
                  <button
                    type="button"
                    onClick={() => onEndCall()}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
                  >
                    Leave Active Room
                  </button>
                )}
              </div>
            </div>

            {/* Active Multi-Calls on This Device */}
            {activeCalls.length > 0 && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/20">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Active &amp; Held Calls on This Device ({activeCalls.length})
                </h2>
                <div className="space-y-2">
                  {activeCalls.map((call) => (
                    <div
                      key={call.sessionId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/70 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span>{call.title}</span>
                          {call.isOnHold ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                              ON HOLD
                            </span>
                          ) : (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              LIVE · {call.networkProfile}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {call.mode === 'DIRECT_ONE_TO_ONE' ? '1-on-1 Cinema Stage' : 'Group Room'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {onSwitchCall && (
                          <button
                            type="button"
                            onClick={() => onSwitchCall(call.sessionId)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Focus
                          </button>
                        )}
                        {onToggleHoldCall && (
                          <button
                            type="button"
                            onClick={() => onToggleHoldCall(call.sessionId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700"
                          >
                            {call.isOnHold ? (
                              <Play className="h-3.5 w-3.5" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" />
                            )}
                            <span>{call.isOnHold ? 'Resume' : 'Hold'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEndCall(call.sessionId, false)}
                          className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300"
                        >
                          Leave
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Cross-Device Handoff Sessions */}
            {availableRemoteCalls.length > 0 && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/20">
                <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Smartphone className="h-4 w-4" />
                  <span>Ongoing Calls Across Your Devices ({availableRemoteCalls.length})</span>
                </h2>
                <div className="space-y-2">
                  {availableRemoteCalls.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/70 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {session.isDirect ? 'Direct Call' : `#${session.channelName || 'room'}`}
                        </div>
                        <div className="text-xs text-slate-500">
                          {session.activeParticipantCount ?? session.joinedDevices?.length ?? 1} active participant(s) ·{' '}
                          {session.mode}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {onJoinRemoteCall && (
                          <button
                            type="button"
                            onClick={() => void onJoinRemoteCall(session)}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                          >
                            Join Alongside
                          </button>
                        )}
                        {onTransferCallHere && (
                          <button
                            type="button"
                            onClick={() => void onTransferCallHere(session)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Transfer Here
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <CallsUpgradeSection
              rooms={[...directChats, ...channels]}
              onStartCall={onStartCall}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {[...directChats, ...channels].map((room) => (
                <div
                  key={room.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="min-w-0 pr-3">
                    <div className="truncate font-semibold">
                      {room.isDirect ? room.friend?.name || 'Direct Peer' : `#${room.name}`}
                    </div>
                    <div className="text-xs text-slate-500">
                      {room.isDirect ? '1-to-1 Cinema Call' : 'Group Voice & Video'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartCall(room.id, false, room.friend?.id)}
                      aria-label={`Start audio call in ${room.name}`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>Audio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall(room.id, true, room.friend?.id)}
                      aria-label={`Start video call in ${room.name}`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>Video</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SAVED BOOKMARKS */}
        {section === 'saved' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-xl font-bold">Saved Bookmarks</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Important messages and files you bookmarked across channels and DMs.
              </p>
            </div>
            {!savedLoaded ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading saved messages…</span>
              </div>
            ) : savedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                <Bookmark className="mx-auto h-8 w-8 text-slate-400" />
                <h2 className="mt-3 text-sm font-semibold">No bookmarked messages yet</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Hover any message inside a chat and click Bookmark to save it here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                          {item.message.senderName}
                        </span>
                        <span>· {new Date(item.savedAt).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">
                        {item.message.content || item.message.fileName || 'Attachment'}
                      </p>
                      {item.note && (
                        <p className="mt-1 text-xs italic text-slate-500">Note: {item.note}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChannelId(item.channelId)}
                        className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        Jump to chat
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (onUnsaveMessage) {
                            await onUnsaveMessage(item.message.id);
                          } else {
                            await circleApi.unsaveMessage(item.message.id);
                          }
                          setSavedItems((prev) =>
                            prev.filter((s) => s.message.id !== item.message.id),
                          );
                        }}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* EVENTS */}
        {section === 'events' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold">Campus &amp; Gmail Events</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Chat schedules, university events, and real Gmail synced invitations.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {gmailStatus.connected && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Mail className="h-3.5 w-3.5" />
                    <span>{gmailStatus.email || 'Gmail Connected'}</span>
                  </span>
                )}
                <button
                  type="button"
                  disabled={syncingGmail}
                  onClick={() => void handleSyncGmailEvents()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {syncingGmail ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {gmailStatus.connected ? 'Sync Gmail Events' : 'Connect Real Gmail'}
                  </span>
                </button>
              </div>
            </div>
            {eventsLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading events…</span>
              </div>
            ) : events.length === 0 && chatEvents.length === 0 && gmailEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                <Calendar className="mx-auto h-8 w-8 text-slate-400" />
                <h2 className="mt-3 text-sm font-semibold">No upcoming events right now</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Connect Gmail to sync invitations or create an Event card in any chat.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {gmailEvents.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                      Synced from Gmail ({gmailEvents.length})
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {gmailEvents.map((ev) => {
                        const startIso = new Date(ev.startsAt)
                          .toISOString()
                          .replace(/[-:]/g, '')
                          .replace(/\.\d{3}/, '');
                        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                          ev.title,
                        )}&details=${encodeURIComponent(ev.description || '')}${
                          ev.venue ? `&location=${encodeURIComponent(ev.venue)}` : ''
                        }&dates=${startIso}/${startIso}`;
                        return (
                          <div
                            key={ev.id}
                            className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-semibold text-sm">{ev.title}</div>
                              <span className="shrink-0 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                Gmail
                              </span>
                            </div>
                            {ev.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                                {ev.description}
                              </p>
                            )}
                            <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-slate-500">
                              {ev.organizer && <span>From: {ev.organizer}</span>}
                              {ev.venue && <span>· {ev.venue}</span>}
                              <span>· {new Date(ev.startsAt).toLocaleDateString()}</span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {ev.sourceUrl && (
                                <a
                                  href={ev.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                                >
                                  Open in Gmail
                                </a>
                              )}
                              <a
                                href={gcalUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                Add to Google Calendar
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {chatEvents.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Circle Chat Events ({chatEvents.length})
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {chatEvents.map((ce) => (
                        <div
                          key={ce.id}
                          className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm">{ce.title}</span>
                            <button
                              type="button"
                              onClick={() => onOpenChannelId(ce.channelId)}
                              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                            >
                              {ce.channelName}
                            </button>
                          </div>
                          {ce.description && (
                            <p className="mt-1 text-xs text-slate-500">{ce.description}</p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
                            {ce.location && <span>📍 {ce.location}</span>}
                            <span>🕒 {new Date(ce.startsAt).toLocaleString()}</span>
                            <span>✓ {ce.goingCount ?? 0} Going</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {events.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Campus Events ({events.length})
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {events.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                        >
                          <div className="font-semibold">{ev.title}</div>
                          {ev.description && (
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                              {ev.description}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                            {ev.location && <span>Location: {ev.location}</span>}
                            {ev.eventDate && (
                              <span>Date: {new Date(ev.eventDate).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* DISCOVER */}
        {section === 'discover' && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-bold">Discover Peers</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Find verified campus peers and start direct conversations.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={discoverQuery}
                  onChange={(e) => setDiscoverQuery(e.target.value)}
                  placeholder="Search name or @username…"
                  aria-label="Search campus peers"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            {discoverLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching directory…</span>
              </div>
            ) : discoverUsers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                No matching active users found.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {discoverUsers.map((peer) => {
                  const peerStatus = (peer.presenceStatus as CirclePresenceStatus) || 'OFFLINE';
                  const dot = PRESENCE_META[peerStatus]?.dotClass ?? 'bg-slate-400';
                  return (
                    <div
                      key={peer.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
                            <span className="truncate font-semibold">{peer.fullName}</span>
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {peer.username ? `@${peer.username}` : 'Campus peer'}
                          </div>
                          {peer.bio && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                              {peer.bio}
                            </p>
                          )}
                        </div>
                        {peer.university?.shortCode && (
                          <span className="shrink-0 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                            {peer.university.shortCode}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onBlockUser(peer.id)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        >
                          Block
                        </button>
                        <button
                          type="button"
                          onClick={() => setLocationTargetPeer(peer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/30 cursor-pointer"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Location</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onStartDirect
                              ? onStartDirect({ targetUserId: peer.id })
                              : onStartDirectByEmail?.(peer.username)
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Message
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* FILES */}
        {section === 'files' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold">Shared Files &amp; Media</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Persistent attachments across{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {filesScope === 'channel' && activeChannel
                      ? activeChannel.isDirect
                        ? activeChannel.friend?.name || 'Direct Chat'
                        : `#${activeChannel.name}`
                      : 'all your accessible conversations'}
                  </span>
                  .
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilesScope('all')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    filesScope === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  All Chats
                </button>
                {activeChannel && (
                  <button
                    type="button"
                    onClick={() => setFilesScope('channel')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      filesScope === 'channel'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    This Chat
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'IMAGE', 'PDF', 'DOCUMENT', 'VIDEO', 'AUDIO'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilesTypeFilter(t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                    filesTypeFilter === t
                      ? 'bg-slate-900 text-white dark:bg-emerald-600'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t === 'ALL' ? 'All Files' : t}
                </button>
              ))}
            </div>
            {filesLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading files…</span>
              </div>
            ) : mediaMessages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm text-slate-500">
                  No shared files matched this filter yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {mediaMessages.map((fileMsg) => (
                  <div key={fileMsg.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText className="h-5 w-5 shrink-0 text-emerald-500" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {fileMsg.fileName || 'Shared Attachment'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {fileMsg.fileType || 'FILE'}
                          {fileMsg.fileSize ? ` · ${formatBytesCompact(fileMsg.fileSize)}` : ''} ·{' '}
                          {fileMsg.channelName} · Shared by {fileMsg.senderName}
                        </div>
                      </div>
                    </div>
                    {fileMsg.fileUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleOpenSharedFile(fileMsg.fileUrl, fileMsg.fileName)
                        }
                        className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Open
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {section === 'notifications' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-xl font-bold">Notifications &amp; Quiet Hours</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Control notification lock-screen privacy previews and focus schedules.
              </p>
            </div>
            <div className="space-y-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold">Hide message preview in notifications</div>
                  <div className="text-xs text-slate-500">
                    When enabled, push/toast banners omit message body content.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(preferences?.privateNotificationPreview)}
                  disabled={savingPrefs}
                  onClick={() =>
                    handleTogglePref(
                      'privateNotificationPreview',
                      !preferences?.privateNotificationPreview,
                    )
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    preferences?.privateNotificationPreview
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {preferences?.privateNotificationPreview ? 'Protected On' : 'Standard Preview'}
                </button>
              </div>
              <div className="border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
                <div>
                  <div className="text-sm font-semibold">Quiet Hours Schedule</div>
                  <div className="text-xs text-slate-500">
                    Mute incoming push alerts between these hours (24h format, e.g. 22:00 to 07:00).
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Start
                    </label>
                    <input
                      type="time"
                      value={quietStartEdit ?? preferences?.quietHoursStart ?? '22:00'}
                      onChange={(e) => setQuietStartEdit(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      End
                    </label>
                    <input
                      type="time"
                      value={quietEndEdit ?? preferences?.quietHoursEnd ?? '07:00'}
                      onChange={(e) => setQuietEndEdit(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingPrefs}
                    onClick={async () => {
                      setSavingPrefs(true);
                      try {
                        await onUpdatePreferences({
                          quietHoursStart: quietStartEdit ?? preferences?.quietHoursStart ?? '22:00',
                          quietHoursEnd: quietEndEdit ?? preferences?.quietHoursEnd ?? '07:00',
                        });
                        toast.success('Quiet hours saved.');
                      } finally {
                        setSavingPrefs(false);
                      }
                    }}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Save Quiet Hours
                  </button>
                  {(preferences?.quietHoursStart || preferences?.quietHoursEnd) && (
                    <button
                      type="button"
                      disabled={savingPrefs}
                      onClick={async () => {
                        setSavingPrefs(true);
                        try {
                          await onUpdatePreferences({
                            quietHoursStart: null,
                            quietHoursEnd: null,
                          });
                          setQuietStartEdit(null);
                          setQuietEndEdit(null);
                          toast.success('Quiet hours cleared.');
                        } finally {
                          setSavingPrefs(false);
                        }
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 cursor-pointer"
                    >
                      Disable
                    </button>
                  )}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800">
                Realtime Socket Status: {isConnected ? 'Connected & Receiving' : 'Reconnecting'}
              </div>
            </div>
          </div>
        )}

        {/* SEARCH */}
        {section === 'search' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-xl font-bold">Global Circle Search</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Search accessible messages and active campus members.
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages or people…"
                aria-label="Global Circle search"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            {searching && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching…</span>
              </div>
            )}

            {!searching && trimmedSearch && (
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Messages ({visibleSearchHits.length})
                  </h2>
                  {visibleSearchHits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => onOpenChannelId(hit.channelId)}
                      className="block w-full rounded-xl border border-slate-200 p-3 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          {hit.channel?.isDirect ? 'Direct Message' : `#${hit.channel?.name || 'channel'}`}
                        </span>
                        <span>{hit.senderName}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm">{hit.content}</p>
                    </button>
                  ))}
                  {visibleSearchHits.length === 0 && (
                    <p className="text-sm text-slate-500">No matching messages in your channels.</p>
                  )}
                </section>

                <section className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    People ({visibleSearchUsers.length})
                  </h2>
                  {visibleSearchUsers.map((usr) => (
                    <div
                      key={usr.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-sm font-medium">{usr.fullName}</div>
                        <div className="truncate text-xs text-slate-500">
                          {usr.username ? `@${usr.username}` : 'Campus peer'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onStartDirect
                            ? onStartDirect({ targetUserId: usr.id })
                            : onStartDirectByEmail?.(usr.username)
                        }
                        className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Message
                      </button>
                    </div>
                  ))}
                  {visibleSearchUsers.length === 0 && (
                    <p className="text-sm text-slate-500">No matching active peers.</p>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* PROFILE OR SETTINGS */}
        {(section === 'profile' || section === 'settings') && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold">
                  {section === 'profile'
                    ? 'Circle Profile & Presence'
                    : 'Privacy, Devices & Consent'}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Manage how peers see your availability, active devices, and optional AI tools.
                </p>
              </div>
              {circleLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />}
            </div>

            {/* Display Picture (DP) Uploader */}
            <AvatarDpUploader
              userName={userName}
              avatarUrl={circleMe?.user?.avatarUrl}
              onUploadFile={onUploadFile}
              onSaveAvatarUrl={async (avatarUrl) => {
                await onUpdateProfile({ avatarUrl });
              }}
            />

            {/* Presence & Profile Form */}
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-800"
            >
              <div>
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Availability Status
                </span>
                <div
                  role="group"
                  aria-label="Availability Status"
                  className="mt-2 flex flex-wrap gap-2"
                >
                  {(['ONLINE', 'IDLE', 'DND', 'INVISIBLE', 'FOCUS'] as CirclePresenceStatus[]).map(
                    (st) => {
                      const meta = PRESENCE_META[st];
                      const active = currentStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateProfile({ status: st })}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                          <span>{meta.label}</span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="circle-display-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Display Name
                  </label>
                  <input
                    id="circle-display-name"
                    type="text"
                    value={fullNameDraft}
                    onChange={(e) => setFullNameEdit(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="circle-custom-status"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Custom Status Note
                  </label>
                  <input
                    id="circle-custom-status"
                    type="text"
                    placeholder="e.g. Studying in library"
                    value={customStatusDraft}
                    onChange={(e) => setCustomStatusEdit(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="circle-bio"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Bio
                </label>
                <textarea
                  id="circle-bio"
                  rows={2}
                  value={bioDraft}
                  onChange={(e) => setBioEdit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Profile</span>
                </button>
              </div>
            </form>

            {/* Privacy & AI Consent */}
            <div className="space-y-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="h-4 w-4 text-emerald-500" />
                <span>Privacy &amp; Explicit AI Consent</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="privacy-online"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Who can see my online status
                  </label>
                  <select
                    id="privacy-online"
                    value={preferences?.onlineStatusVisibility || 'EVERYONE'}
                    disabled={savingPrefs}
                    onChange={(e) =>
                      handleTogglePref(
                        'onlineStatusVisibility',
                        e.target.value as CircleVisibility,
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="CONTACTS">Contacts &amp; Channel Members</option>
                    <option value="NOBODY">Nobody</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="privacy-lastseen"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Who can see my last seen
                  </label>
                  <select
                    id="privacy-lastseen"
                    value={preferences?.lastSeenVisibility || 'EVERYONE'}
                    disabled={savingPrefs}
                    onChange={(e) =>
                      handleTogglePref(
                        'lastSeenVisibility',
                        e.target.value as CircleVisibility,
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="CONTACTS">Contacts &amp; Channel Members</option>
                    <option value="NOBODY">Nobody</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="privacy-dp"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Who can see my profile photo (DP)
                  </label>
                  <select
                    id="privacy-dp"
                    value={preferences?.profilePhotoVisibility || 'EVERYONE'}
                    disabled={savingPrefs}
                    onChange={(e) =>
                      handleTogglePref(
                        'profilePhotoVisibility',
                        e.target.value as CircleVisibility,
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="CONTACTS">Contacts &amp; Channel Members</option>
                    <option value="NOBODY">Nobody</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="privacy-status"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Who can see my 24h status updates
                  </label>
                  <select
                    id="privacy-status"
                    value={preferences?.statusVisibility || 'EVERYONE'}
                    disabled={savingPrefs}
                    onChange={(e) =>
                      handleTogglePref(
                        'statusVisibility',
                        e.target.value as CircleVisibility,
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="CONTACTS">Contacts &amp; Channel Members</option>
                    <option value="NOBODY">Nobody</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePref('readReceiptsEnabled', !preferences?.readReceiptsEnabled)
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-medium dark:border-slate-700"
                >
                  <span>Send Read Receipts</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {preferences?.readReceiptsEnabled !== false ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePref(
                      'typingIndicatorsEnabled',
                      !preferences?.typingIndicatorsEnabled,
                    )
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-medium dark:border-slate-700"
                >
                  <span>Share Typing Indicators</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {preferences?.typingIndicatorsEnabled !== false ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePref('aiAssistEnabled', !preferences?.aiAssistEnabled)
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-medium dark:border-slate-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-teal-500" />
                    <span>Opt-in AI Assist</span>
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {preferences?.aiAssistEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePref(
                      'voiceTranscriptionEnabled',
                      !preferences?.voiceTranscriptionEnabled,
                    )
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-medium dark:border-slate-700"
                >
                  <span>Voice Note Transcription (Opt-in)</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {preferences?.voiceTranscriptionEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </button>
              </div>
            </div>

            {/* Devices & Blocked Users */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="space-y-3 rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Laptop className="h-4 w-4 text-emerald-500" />
                  <span>Connected Devices ({devices.length})</span>
                </div>
                <div className="space-y-2">
                  {devices.map((dev) => {
                    const isCurrent = dev.deviceKey === currentDeviceKey;
                    return (
                      <div
                        key={dev.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {dev.platform === 'ANDROID' || dev.platform === 'IOS' ? (
                            <Smartphone className="h-4 w-4 shrink-0 text-slate-400" />
                          ) : (
                            <Laptop className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold">
                              {dev.deviceName}{' '}
                              {isCurrent && (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  (This device)
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {dev.platform} · Active{' '}
                              {new Date(dev.lastActiveAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRevokeDevice(dev.id)}
                          aria-label={`Revoke device ${dev.deviceName}`}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                  {devices.length === 0 && (
                    <p className="text-xs text-slate-500">No active devices registered.</p>
                  )}
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldBan className="h-4 w-4 text-rose-500" />
                  <span>Blocked Users ({blockedUsers.length})</span>
                </div>
                <div className="space-y-2">
                  {blockedUsers.map((blk) => (
                    <div
                      key={blk.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">
                          {blk.blockedUser?.fullName || blk.blockedId}
                        </div>
                        {blk.blockedUser?.username ? (
                          <div className="truncate text-[11px] text-slate-500">
                            @{blk.blockedUser.username}
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => onUnblockUser(blk.blockedId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Unblock</span>
                      </button>
                    </div>
                  ))}
                  {blockedUsers.length === 0 && (
                    <p className="text-xs text-slate-500">You have not blocked any users.</p>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {locationTargetPeer && (
        <LocationShareModal
          preselectedUsers={[locationTargetPeer]}
          onClose={() => setLocationTargetPeer(null)}
          onShareLocation={async (loc) => {
            try {
              const res = await circleApi.sendLocationShare({
                label: loc.label,
                address: loc.address || '',
                lat: loc.lat,
                lng: loc.lng,
                isLive: Boolean(loc.isLive),
                accuracyMeters: loc.accuracyMeters,
                source: loc.source,
                recipientUserIds: loc.recipientUsers.map((u) => u.id),
              });
              toast.success(
                `Location shared to ${res.sentCount} person${res.sentCount === 1 ? '' : 's'}.`,
              );
              setLocationTargetPeer(null);
            } catch {
              toast.error('Could not share location right now.');
            }
          }}
        />
      )}
    </div>
  );
}
