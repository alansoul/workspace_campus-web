'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { getSocket } from '@/lib/socket';
import { useChat } from '../hooks/useChat';
import { ChatSidebar } from './ChatSidebar';
import { ChatFeed } from './ChatFeed';
import { ChatRoster } from './ChatRoster';
import { CircleAppShell } from './CircleAppShell';
import { CirclePanels } from './CirclePanels';
import { CommunitySidebar } from './CommunitySidebar';
import { CommunityWorkbench } from './CommunityWorkbench';
import { notifyAvatarUpdated } from './CircleAvatar';
import {
  circleApi,
  getOrCreateWebDeviceKey,
  getWebDeviceLabel,
} from '../services/circle.api';
import type {
  BlockedUserRecord,
  Channel,
  CircleDevice,
  CircleMeResponse,
  CircleNavSection,
  CirclePreferences,
  CirclePresenceStatus,
  CommunityDetail,
  CommunitySummary,
} from '../types/chat.types';
import { useCall } from '../context/CallContext';
import {
  Mail,
  Menu,
  AlertCircle,
  Loader2,
  Hash,
  Smartphone,
  ArrowLeftRight,
  Phone,
} from 'lucide-react';

type ChatTheme = 'light' | 'dark';

export function ChatApp() {
  const auth = useAuthSession() as {
    user?: { fullName?: string; email?: string; id?: string };
    session?: {
      user?: { fullName?: string; email?: string; id?: string };
    };
  };

  const activeUser = auth?.user || auth?.session?.user;

  const {
    channels,
    directChats,
    currentChannel,
    selectChannel,
    messages,
    hasMoreMessages,
    isLoadingOlder,
    loadOlderMessages,
    onlineMembers,
    selfPresence,
    typingUsers,
    currentDraft,
    saveDraft,
    emitTyping,
    isLoadingChannels,
    isLoadingMessages,
    isConnected,
    sendMessage,
    deleteMessage, // <-- from useChat
    editMessage,
    toggleReaction,
    togglePin,
    toggleSave,
    forwardMessage,
    createPoll,
    votePoll,
    closePoll,
    createPaymentRequest,
    submitPaymentUtr,
    markPaymentPaid,
    rejectPaymentUtr,
    createChatGatewayOrder,
    captureSandboxChatGatewayOrder,
    cancelPaymentRequest,
    createChatEvent,
    rsvpChatEvent,
    updateConversationState,
    markRead,
    uploadFile,
    startDirectChat,
    addFriendByEmail,
    createGroup,
  } = useChat(activeUser);

  // Consume the global workspace call system
  const {
    activeLiveKitRoom,
    activeCalls,
    availableRemoteCalls,
    defaultNetworkProfile,
    setDefaultNetworkProfile,
    startCall,
    joinRemoteSession,
    transferCallHere,
    switchFocusedCall,
    toggleHoldCall,
    endCall,
  } = useCall();

  const [activeSection, setActiveSection] = useState<CircleNavSection>('messages');
  const [circleMe, setCircleMe] = useState<CircleMeResponse | null>(null);
  const [circleLoading, setCircleLoading] = useState(false);
  const [devices, setDevices] = useState<CircleDevice[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const currentDeviceKey = getOrCreateWebDeviceKey();

  const refreshCircleState = useCallback(async () => {
    if (!activeUser?.id) return;
    setCircleLoading(true);
    try {
      const [meData, deviceList, blockList] = await Promise.all([
        circleApi.getMe().catch(() => null),
        circleApi.listDevices().catch(() => []),
        circleApi.listBlockedUsers().catch(() => []),
      ]);
      if (meData) setCircleMe(meData);
      setDevices(deviceList);
      setBlockedUsers(blockList);
    } finally {
      setCircleLoading(false);
    }
  }, [activeUser?.id]);

  useEffect(() => {
    if (!activeUser?.id) return;
    let active = true;
    circleApi
      .registerDevice({
        deviceKey: currentDeviceKey,
        platform: 'WEB',
        deviceName: getWebDeviceLabel(),
      })
      .catch(() => null)
      .finally(() => {
        if (active) {
          void refreshCircleState();
        }
      });
    return () => {
      active = false;
    };
  }, [activeUser?.id, currentDeviceKey, refreshCircleState]);

  const connectedRefreshRef = useRef(false);

  useEffect(() => {
    if (!isConnected) {
      connectedRefreshRef.current = false;
      return;
    }
    if (!activeUser?.id || connectedRefreshRef.current) return;
    if (circleMe && circleMe.presence?.status !== 'OFFLINE') return;
    connectedRefreshRef.current = true;
    let active = true;
    void circleApi
      .getMe()
      .then((meData) => {
        if (active && meData) setCircleMe(meData);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [activeUser?.id, isConnected, circleMe]);

  const effectiveCircleMe = useMemo<CircleMeResponse | null>(() => {
    if (!circleMe) return null;
    const rawStatus = selfPresence?.status ?? circleMe.presence?.status ?? 'ONLINE';
    const promotedStatus =
      isConnected && rawStatus === 'OFFLINE' ? 'ONLINE' : rawStatus;
    return {
      ...circleMe,
      presence: {
        ...circleMe.presence,
        ...(selfPresence ?? {}),
        status: promotedStatus,
      },
    };
  }, [circleMe, selfPresence, isConnected]);

  const [theme, setTheme] = useState<ChatTheme>('light');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [friendEmailInput, setFriendEmailInput] = useState('');
  const [friendError, setFriendError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [channelNameInput, setChannelNameInput] = useState('');
  const [channelDescInput, setChannelDescInput] = useState('');
  const [channelError, setChannelError] = useState<string | null>(null);
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);

  const [communities, setCommunities] = useState<CommunitySummary[]>([]);
  const [communitiesLoaded, setCommunitiesLoaded] = useState(false);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [selectedCommunityDetail, setSelectedCommunityDetail] =
    useState<CommunityDetail | null>(null);
  const [loadingCommunityDetail, setLoadingCommunityDetail] = useState(false);
  const [communityViewMode, setCommunityViewMode] = useState<'workbench' | 'channel'>('workbench');
  const loadingCommunities = activeSection === 'communities' && !communitiesLoaded;

  const userName =
    activeUser?.fullName ||
    activeUser?.email?.split('@')[0] ||
    'Campus User';

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const handleAddFriendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = friendEmailInput.trim();
    if (!email || isSubmitting) return;

    setFriendError(null);
    setIsSubmitting(true);

    try {
      const result = await addFriendByEmail(email);
      if (result.success) {
        setFriendEmailInput('');
        setAddFriendOpen(false);
      } else {
        setFriendError(result.error || 'Failed to find friend.');
      }
    } catch (error) {
      console.error('Failed to add friend:', error);
      setFriendError('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openAddFriend = () => {
    setFriendError(null);
    setAddFriendOpen(true);
  };

  const closeAddFriend = () => {
    if (isSubmitting) return;
    setAddFriendOpen(false);
    setFriendError(null);
  };

  const toggleTheme = () => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'));
  };

  const openCreateChannel = () => {
    setChannelError(null);
    setCreateChannelOpen(true);
  };

  const closeCreateChannel = () => {
    if (isCreatingChannel) return;
    setCreateChannelOpen(false);
    setChannelError(null);
  };

  const handleCreateChannelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = channelNameInput.trim();
    if (!cleanName || isCreatingChannel) return;

    setChannelError(null);
    setIsCreatingChannel(true);
    try {
      await createGroup(cleanName, channelDescInput.trim() || undefined);
      setChannelNameInput('');
      setChannelDescInput('');
      setCreateChannelOpen(false);
    } catch (error) {
      console.error('Failed to create channel:', error);
      setChannelError('Something went wrong. Please try again.');
    } finally {
      setIsCreatingChannel(false);
    }
  };

  const handleSelectCommunity = useCallback(async (communityId: string) => {
    setSelectedCommunityId(communityId);
    setLoadingCommunityDetail(true);
    try {
      const detail = await circleApi.getCommunityDetail(communityId);
      setSelectedCommunityDetail(detail);
    } catch {
      toast.error('Unable to load community channels.');
    } finally {
      setLoadingCommunityDetail(false);
    }
  }, []);

  const handleSyncCommunities = useCallback(
    (list: CommunitySummary[] | null, detail: CommunityDetail | null) => {
      if (list) {
        setCommunities(list);
        setCommunitiesLoaded(true);
      }
      if (detail) {
        setSelectedCommunityId(detail.id);
        setSelectedCommunityDetail(detail);
      }
    },
    [],
  );

  useEffect(() => {
    if (activeSection !== 'communities' || communitiesLoaded) return;
    let active = true;
    void (async () => {
      try {
        const list = await circleApi.listCommunities();
        if (!active) return;
        setCommunities(list);
        setCommunitiesLoaded(true);
        const targetId =
          (currentChannel?.communityId &&
            list.some((c) => c.id === currentChannel.communityId) &&
            currentChannel.communityId) ||
          selectedCommunityId ||
          list[0]?.id ||
          null;
        setSelectedCommunityId(targetId);
        if (targetId) {
          setLoadingCommunityDetail(true);
          const detail = await circleApi.getCommunityDetail(targetId).catch(() => null);
          if (active && detail) setSelectedCommunityDetail(detail);
          if (active) setLoadingCommunityDetail(false);
        }
      } catch {
        if (active) setCommunitiesLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeSection, communitiesLoaded, currentChannel?.communityId, selectedCommunityId]);

  const handleSelectSection = useCallback(
    (nextSection: CircleNavSection) => {
      setActiveSection(nextSection);
      setMobileSidebarOpen(false);
      if (nextSection === 'communities' && activeSection === 'communities') {
        setCommunityViewMode('workbench');
      }
    },
    [activeSection],
  );

  const handleMarkCommunityRead = async (communityId: string) => {
    try {
      await circleApi.markCommunityRead(communityId);
      setCommunities((prev) =>
        prev.map((c) => (c.id === communityId ? { ...c, unreadCount: 0 } : c)),
      );
      setSelectedCommunityDetail((prev) =>
        prev && prev.id === communityId
          ? {
              ...prev,
              unreadCount: 0,
              channels: prev.channels.map((ch) => ({ ...ch, unreadCount: 0 })),
            }
          : prev,
      );
      toast.success('Space marked as read.');
    } catch {
      toast.error('Unable to mark space as read.');
    }
  };

  const handleOpenChannel = (channel: Channel) => {
    selectChannel(channel);
    if (channel.communityId) {
      if (channel.communityId !== selectedCommunityId) {
        void handleSelectCommunity(channel.communityId);
      } else {
        setSelectedCommunityDetail((prev) => {
          if (!prev) return prev;
          const prevChannelUnread =
            prev.channels.find((ch) => ch.id === channel.id)?.unreadCount ?? 0;
          if (prevChannelUnread === 0) return prev;
          const nextTotal = Math.max(0, (prev.unreadCount ?? 0) - prevChannelUnread);
          setCommunities((list) =>
            list.map((c) =>
              c.id === prev.id ? { ...c, unreadCount: nextTotal } : c,
            ),
          );
          return {
            ...prev,
            unreadCount: nextTotal,
            channels: prev.channels.map((ch) =>
              ch.id === channel.id ? { ...ch, unreadCount: 0 } : ch,
            ),
          };
        });
      }
      setSelectedCommunityId(channel.communityId);
      setCommunityViewMode('channel');
      setActiveSection('communities');
    } else {
      setActiveSection('messages');
    }
    setMobileSidebarOpen(false);
  };

  const handleOpenChannelId = (channelId: string) => {
    const matched = [...channels, ...directChats].find((c) => c.id === channelId);
    if (matched) {
      handleOpenChannel(matched);
    }
  };

  const handleStartDirect = async (payload: {
    targetUserId?: string;
    username?: string;
    friendEmail?: string;
  }) => {
    const res = await startDirectChat(payload);
    if (res.success) {
      setActiveSection('messages');
    } else if (res.error) {
      toast.error(res.error);
    }
  };

  const handleUpdateProfile = async (payload: {
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
    status?: CirclePresenceStatus;
    customText?: string | null;
    customEmoji?: string | null;
  }) => {
    try {
      const updated = await circleApi.updateProfile(payload);
      setCircleMe(updated);
      if (payload.avatarUrl !== undefined) {
        notifyAvatarUpdated(updated?.user?.avatarUrl ?? null);
      }
      if (payload.status !== undefined || payload.customText !== undefined) {
        getSocket().emit('circle:presence:update', {
          status: payload.status,
          customText: payload.customText,
          customEmoji: payload.customEmoji,
        });
      }
      toast.success('Circle profile & presence updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  const handleUpdatePreferences = async (
    payload: Partial<Omit<CirclePreferences, 'userId'>>,
  ) => {
    try {
      const prefs = await circleApi.updatePreferences(payload);
      setCircleMe((prev) => (prev ? { ...prev, preferences: prefs } : prev));
      toast.success('Privacy settings saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save privacy settings.');
    }
  };

  const handleRevokeDevice = async (deviceId: string) => {
    try {
      await circleApi.revokeDevice(deviceId);
      setDevices((prev) => prev.filter((d) => d.id !== deviceId));
      toast.success('Device session revoked.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to revoke device.');
    }
  };

  const handleBlockUser = async (userId: string) => {
    try {
      await circleApi.blockUser(userId);
      await refreshCircleState();
      toast.success('User blocked.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to block user.');
    }
  };

  const handleUnblockUser = async (userId: string) => {
    try {
      await circleApi.unblockUser(userId);
      setBlockedUsers((prev) => prev.filter((b) => b.blockedId !== userId));
      toast.success('User unblocked.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to unblock user.');
    }
  };

  const renderFeedStage = (isCommunityStage: boolean) => {
    const remoteOnlyCalls = availableRemoteCalls.filter(
      (remote) =>
        !activeCalls.some(
          (local) =>
            local.sessionId === remote.id || local.channelId === remote.channelId,
        ),
    );

    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {remoteOnlyCalls.length > 0 && (() => {
          const primaryRemote = remoteOnlyCalls[0];
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 bg-emerald-50/90 px-4 py-2 text-xs text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="flex min-w-0 items-center gap-2">
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate font-medium">
                  Active call on another device:{' '}
                  <strong>
                    {primaryRemote.isDirect
                      ? 'Direct Call'
                      : `#${primaryRemote.channelName || 'room'}`}
                  </strong>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void joinRemoteSession(primaryRemote)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C5EFC0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#008069] hover:bg-[#ECF9F1] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#00A884]"
                >
                  <Phone className="h-3 w-3" />
                  <span>Join</span>
                </button>
                <button
                  type="button"
                  onClick={() => void transferCallHere(primaryRemote)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  <span>Transfer Here</span>
                </button>
              </div>
            </div>
          );
        })()}

        <ChatFeed
          currentChannel={currentChannel}
          messages={messages}
          isLoadingMessages={isLoadingMessages}
          hasMoreMessages={hasMoreMessages}
          isLoadingOlder={isLoadingOlder}
          onLoadOlder={() => void loadOlderMessages()}
          typingUsers={typingUsers}
          initialDraft={currentDraft}
          onDraftChange={saveDraft}
          onTyping={emitTyping}
          currentUserId={activeUser?.id}
          currentUserName={effectiveCircleMe?.user?.fullName || userName}
          currentUserAvatarUrl={effectiveCircleMe?.user?.avatarUrl ?? null}
          currentUserRole={(activeUser as { role?: string })?.role}
          currentCommunityName={
            isCommunityStage ? selectedCommunityDetail?.name || null : null
          }
          communityMembers={
            isCommunityStage ? selectedCommunityDetail?.members : undefined
          }
          onBackToSpace={
            isCommunityStage ? () => setCommunityViewMode('workbench') : undefined
          }
          onSendMessage={sendMessage}
          onCreatePoll={createPoll}
          onVotePoll={votePoll}
          onClosePoll={closePoll}
          onCreatePaymentRequest={createPaymentRequest}
          onSubmitPaymentUtr={submitPaymentUtr}
          onMarkPaymentPaid={markPaymentPaid}
          onRejectPaymentUtr={rejectPaymentUtr}
          onCreateChatGatewayOrder={createChatGatewayOrder}
          onCaptureSandboxChatGatewayOrder={captureSandboxChatGatewayOrder}
          onCancelPaymentRequest={cancelPaymentRequest}
          onCreateChatEvent={createChatEvent}
          onRsvpChatEvent={rsvpChatEvent}
          onChangeChatWallpaper={(chId, wp) =>
            updateConversationState(chId, { chatTheme: wp })
          }
          onStartDirect={(friendId) => handleStartDirect({ targetUserId: friendId })}
          onDeleteMessage={deleteMessage}
          onEditMessage={editMessage}
          onToggleReaction={toggleReaction}
          onTogglePin={togglePin}
          onToggleSave={toggleSave}
          onForwardMessage={forwardMessage}
          forwardTargets={[...directChats, ...channels].filter(
            (c) => c.id !== currentChannel?.id,
          )}
          onMarkRead={markRead}
          onUploadFile={uploadFile}
          onStartCall={(isVideo) => {
            if (!currentChannel) return;
            const targetUserId = currentChannel.isDirect
              ? currentChannel.friend?.id
              : undefined;
            const title = currentChannel.isDirect
              ? currentChannel.friend?.name || 'Direct Peer'
              : `#${currentChannel.name}`;
            startCall(currentChannel.id, isVideo, targetUserId, {
              title,
              isDirect: Boolean(currentChannel.isDirect),
            });
          }}
          getInitials={getInitials}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAddFriend={openAddFriend}
          onOpenCreateChannel={openCreateChannel}
        />
      </div>
    );
  };

  return (
    <div
      data-chat-theme={theme}
      className={`chat-workspace relative flex h-[calc(100dvh-3.5rem)] min-h-0 w-full select-none overflow-hidden font-sans antialiased ${
        theme === 'dark' ? 'dark' : ''
      }`}
    >
      <CircleAppShell
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        presenceStatus={effectiveCircleMe?.presence?.status ?? (isConnected ? 'ONLINE' : 'OFFLINE')}
        userInitials={getInitials(effectiveCircleMe?.user?.fullName || userName)}
        userAvatarUrl={effectiveCircleMe?.user?.avatarUrl ?? null}
        userName={effectiveCircleMe?.user?.fullName || userName}
        activeCallCount={activeCalls.length}
      >
        {activeSection === 'messages' ? (
          <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
            {mobileSidebarOpen && (
              <div
                className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
                onClick={() => setMobileSidebarOpen(false)}
                aria-hidden="true"
              />
            )}

            <ChatSidebar
              channels={channels}
              directChats={directChats}
              currentChannel={currentChannel}
              onlineMembers={onlineMembers}
              onSelectChannel={selectChannel}
              onUpdateConversationState={updateConversationState}
              onOpenAddFriend={openAddFriend}
              onOpenCreateChannel={openCreateChannel}
              isLoadingChannels={isLoadingChannels}
              isConnected={isConnected}
              userName={effectiveCircleMe?.user?.fullName || userName}
              userInitials={getInitials(effectiveCircleMe?.user?.fullName || userName)}
              userAvatarUrl={effectiveCircleMe?.user?.avatarUrl ?? null}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
              onOpenAlerts={() => setActiveSection('notifications')}
            />

            {renderFeedStage(false)}

            <ChatRoster
              onlineMembers={onlineMembers}
              isCalling={Boolean(activeLiveKitRoom)}
              onEndCall={() => endCall()}
              getInitials={getInitials}
            />
          </div>
        ) : activeSection === 'communities' ? (
          <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
            <CommunitySidebar
              communities={communities}
              selectedCommunityId={selectedCommunityId}
              communityDetail={selectedCommunityDetail}
              loadingCommunities={loadingCommunities}
              loadingDetail={loadingCommunityDetail}
              currentChannelId={currentChannel?.id}
              viewMode={
                communityViewMode === 'channel' && currentChannel?.communityId
                  ? 'channel'
                  : 'workbench'
              }
              onSelectCommunity={(id) => void handleSelectCommunity(id)}
              onOpenChannel={handleOpenChannel}
              onShowOverview={() => setCommunityViewMode('workbench')}
              onMarkCommunityRead={(id) => void handleMarkCommunityRead(id)}
              isConnected={isConnected}
              userName={effectiveCircleMe?.user?.fullName || userName}
              userInitials={getInitials(effectiveCircleMe?.user?.fullName || userName)}
              userAvatarUrl={effectiveCircleMe?.user?.avatarUrl ?? null}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />

            {communityViewMode === 'channel' && currentChannel?.communityId ? (
              <>
                {renderFeedStage(true)}
                <ChatRoster
                  onlineMembers={onlineMembers}
                  isCalling={Boolean(activeLiveKitRoom)}
                  onEndCall={() => endCall()}
                  getInitials={getInitials}
                />
              </>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
                <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-2.5 md:hidden dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Menu className="h-3.5 w-3.5" />
                    <span>Spaces &amp; Channels</span>
                  </button>
                  <span className="truncate text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {selectedCommunityDetail?.name || 'Spaces Hub'}
                  </span>
                </div>

                <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                  <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
                    <CommunityWorkbench
                      channels={channels}
                      currentUserId={activeUser?.id}
                      externalSelectedId={selectedCommunityId}
                      onSyncCommunities={handleSyncCommunities}
                      onOpenChannel={handleOpenChannel}
                      onOpenCreateChannel={openCreateChannel}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <CirclePanels
            section={activeSection}
            userName={userName}
            circleMe={effectiveCircleMe}
            circleLoading={circleLoading}
            channels={channels}
            directChats={directChats}
            onlineMembers={onlineMembers}
            activeMessages={messages}
            activeChannel={currentChannel}
            isConnected={isConnected}
            activeLiveKitRoom={activeLiveKitRoom}
            activeCalls={activeCalls}
            availableRemoteCalls={availableRemoteCalls}
            defaultNetworkProfile={defaultNetworkProfile}
            devices={devices}
            blockedUsers={blockedUsers}
            currentDeviceKey={currentDeviceKey}
            onNavigate={handleSelectSection}
            onOpenChannel={handleOpenChannel}
            onOpenChannelId={handleOpenChannelId}
            onStartDirect={handleStartDirect}
            onOpenAddFriend={openAddFriend}
            onOpenCreateChannel={openCreateChannel}
            onStartCall={(channelId, isVideo, targetUserId) => {
              const room = [...directChats, ...channels].find((c) => c.id === channelId);
              startCall(channelId, isVideo, targetUserId, {
                title: room?.isDirect
                  ? room.friend?.name || 'Direct Peer'
                  : `#${room?.name || 'room'}`,
                isDirect: Boolean(room?.isDirect ?? targetUserId),
              });
            }}
            onEndCall={endCall}
            onJoinRemoteCall={joinRemoteSession}
            onTransferCallHere={transferCallHere}
            onSwitchCall={switchFocusedCall}
            onToggleHoldCall={toggleHoldCall}
            onChangeDefaultNetworkProfile={setDefaultNetworkProfile}
            onUnsaveMessage={async (messageId) => {
              await toggleSave(messageId, true);
            }}
            onUpdateProfile={handleUpdateProfile}
            onUploadFile={uploadFile}
            onUpdatePreferences={handleUpdatePreferences}
            onRevokeDevice={handleRevokeDevice}
            onBlockUser={handleBlockUser}
            onUnblockUser={handleUnblockUser}
          />
        )}
      </CircleAppShell>


      {/* Add Friend Dialog */}
      {addFriendOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeAddFriend();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#008069] text-white shadow-sm dark:bg-[#00A884] dark:text-[#0B141A]">
                <Mail className="h-5 w-5" />
              </div>

              <div>
                <h3 className="text-base font-bold">Start direct message</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Start a direct conversation
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Enter a classmate&apos;s @username or campus email to start messaging. Peer emails stay hidden from public lists.
            </p>

            <form onSubmit={handleAddFriendSubmit} className="mt-5 space-y-3">
              <label
                htmlFor="friend-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                @username or campus email
              </label>

              <input
                id="friend-email"
                type="text"
                autoComplete="off"
                placeholder="@aarav or classmate@campus.edu.in"
                value={friendEmailInput}
                onChange={(e) => {
                  setFriendEmailInput(e.target.value);
                  if (friendError) setFriendError(null);
                }}
                required
                disabled={isSubmitting}
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3.5 py-3 text-sm text-[#111B21] outline-none transition placeholder:text-[#667781] focus:border-[#008069] focus:ring-4 focus:ring-[#008069]/15 disabled:opacity-60 dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF] dark:placeholder:text-[#8696A0]"
              />

              {friendError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{friendError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeAddFriend}
                  disabled={isSubmitting}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#54656F] transition hover:bg-[#F0F2F5] disabled:opacity-50 dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !friendEmailInput.trim()}
                  className="flex items-center gap-2 rounded-xl bg-[#008069] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#017561] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isSubmitting ? 'Starting…' : 'Start chat'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Channel Dialog */}
      {createChannelOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCreateChannel();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
                <Hash className="h-5 w-5" />
              </div>

              <div>
                <h3 className="text-base font-bold">Create campus channel</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Launch a group room for study, clubs, or projects
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateChannelSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="channel-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Channel name
                </label>
                <input
                  id="channel-name"
                  type="text"
                  placeholder="e.g. ml-study-group"
                  value={channelNameInput}
                  onChange={(e) => {
                    setChannelNameInput(e.target.value);
                    if (channelError) setChannelError(null);
                  }}
                  required
                  disabled={isCreatingChannel}
                  className="mt-1 w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111B21] outline-none transition placeholder:text-[#667781] focus:border-[#008069] focus:ring-4 focus:ring-[#008069]/15 disabled:opacity-60 dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF] dark:placeholder:text-[#8696A0]"
                />
              </div>

              <div>
                <label
                  htmlFor="channel-description"
                  className="block text-xs font-semibold text-[#3B4A54] dark:text-[#D1D7DB]"
                >
                  Topic (optional)
                </label>
                <input
                  id="channel-description"
                  type="text"
                  placeholder="Share notes, links, and lab prep"
                  value={channelDescInput}
                  onChange={(e) => setChannelDescInput(e.target.value)}
                  disabled={isCreatingChannel}
                  className="mt-1 w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111B21] outline-none transition placeholder:text-[#667781] focus:border-[#008069] focus:ring-4 focus:ring-[#008069]/15 disabled:opacity-60 dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF] dark:placeholder:text-[#8696A0]"
                />
              </div>

              {channelError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{channelError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeCreateChannel}
                  disabled={isCreatingChannel}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isCreatingChannel || !channelNameInput.trim()}
                  className="flex items-center gap-2 rounded-xl bg-linear-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingChannel && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isCreatingChannel ? 'Creating…' : 'Create channel'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}