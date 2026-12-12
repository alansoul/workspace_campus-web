import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CircleAppShell } from '../../src/features/chat/ui/CircleAppShell';
import { CirclePanels } from '../../src/features/chat/ui/CirclePanels';
import { ChatSidebar } from '../../src/features/chat/ui/ChatSidebar';
import { ChatFeed } from '../../src/features/chat/ui/ChatFeed';
import { CommunitySidebar } from '../../src/features/chat/ui/CommunitySidebar';
import { CommunityWorkbench } from '../../src/features/chat/ui/CommunityWorkbench';
import { EmojiPickerPopover } from '../../src/features/chat/ui/EmojiPickerPopover';
import { CircleAvatar } from '../../src/features/chat/ui/CircleAvatar';
import { resolveChatAssetUrl, toAxiosAssetPath } from '../../src/features/chat/utils/messageFormat';

vi.mock('@/lib/socket', () => ({
  getSocket: () => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    connected: true,
  }),
}));
import type {
  ActiveCallSession,
  ActiveWebCallEntry,
  Channel,
  ChatMessage,
  CircleMeResponse,
} from '../../src/features/chat/types/chat.types';

vi.mock('../../src/features/chat/services/circle.api', () => ({
  getOrCreateWebDeviceKey: () => 'web-test-key',
  getWebDeviceLabel: () => 'Chrome Web Client',
  generateClientMessageId: () => 'cid-test-123',
  circleApi: {
    searchUsers: vi.fn().mockResolvedValue([
      {
        id: 'peer-2',
        fullName: 'Aarav Rao',
        username: 'aarav',
        presenceStatus: 'ONLINE',
      },
    ]),
    searchMessages: vi.fn().mockResolvedValue({
      results: [
        {
          id: 'msg-1',
          content: 'Lab report uploaded',
          channelId: 'ch-1',
          senderId: 'peer-2',
          senderName: 'Aarav Rao',
          createdAt: '2026-12-01T10:00:00.000Z',
          channel: { id: 'ch-1', name: 'general', isDirect: false },
        },
      ],
      total: 1,
    }),
    listCampusEvents: vi.fn().mockResolvedValue([]),
    listSaved: vi.fn().mockResolvedValue([
      {
        id: 'sav-1',
        userId: 'user-1',
        messageId: 'msg-saved-1',
        channelId: 'ch-1',
        note: 'Important deadline',
        savedAt: '2026-12-02T10:00:00.000Z',
        message: {
          id: 'msg-saved-1',
          content: 'Final project demo is tomorrow at 10 AM',
          senderId: 'peer-2',
          senderName: 'Aarav Rao',
          channelId: 'ch-1',
          createdAt: '2026-12-02T09:00:00.000Z',
        },
      },
    ]),
    unsaveMessage: vi.fn().mockResolvedValue({ removed: true }),
    listCommunities: vi.fn().mockResolvedValue([
      {
        id: 'comm-1',
        name: 'AI Builders',
        slug: 'ai-builders-abc123',
        description: 'Campus ML club',
        visibility: 'CAMPUS_ONLY',
        ownerId: 'user-1',
        isMember: true,
        memberCount: 14,
        channelCount: 3,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ]),
    getCommunityDetail: vi.fn().mockResolvedValue({
      id: 'comm-1',
      name: 'AI Builders',
      slug: 'ai-builders-abc123',
      description: 'Campus ML club',
      visibility: 'CAMPUS_ONLY',
      ownerId: 'user-1',
      isMember: true,
      memberCount: 14,
      channelCount: 3,
      createdAt: '2026-12-02T10:00:00.000Z',
      myPermissions: {
        isOwner: true,
        isAdmin: true,
        isBanned: false,
        basePermissions: ['ADMINISTRATOR'],
        permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'MANAGE_CHANNELS', 'MANAGE_ROLES', 'MANAGE_INVITES', 'ADMINISTRATOR'],
        appliedOverrideRoleIds: [],
        canView: true,
        canSend: true,
        canCreateThread: true,
        canSendInThread: true,
        canManageMessages: true,
        canManageChannels: true,
        canManageRoles: true,
        canModerateMembers: true,
        canModerateThreads: true,
      },
      categories: [{ id: 'cat-1', communityId: 'comm-1', name: 'General', position: 0 }],
      roles: [
        { id: 'role-everyone', communityId: 'comm-1', name: '@everyone', color: '#64748B', position: 0, isDefault: true, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'] },
        { id: 'role-mod', communityId: 'comm-1', name: 'Moderator', color: '#059669', position: 50, isDefault: false, permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'MANAGE_MESSAGES'] },
      ],
      channels: [
        { id: 'ch-c1', name: 'general', type: 'TEXT', categoryId: 'cat-1', communityId: 'comm-1', slowModeSeconds: 15, isLocked: false, roleOverrides: [] },
        { id: 'ch-c2', name: 'papers', type: 'FORUM', categoryId: 'cat-1', communityId: 'comm-1', slowModeSeconds: 0, isLocked: false, roleOverrides: [] },
      ],
      members: [
        { id: 'mem-1', communityId: 'comm-1', userId: 'user-1', displayName: 'Ananya Verma', joinedAt: '2026-12-02T10:00:00.000Z', roleIds: [] },
      ],
    }),
    listInvites: vi.fn().mockResolvedValue([
      {
        id: 'inv-1',
        communityId: 'comm-1',
        code: 'NSAI2026',
        createdById: 'user-1',
        useCount: 2,
        maxUses: 25,
        isRevoked: false,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ]),
    createInvite: vi.fn().mockResolvedValue({
      id: 'inv-2',
      communityId: 'comm-1',
      code: 'NEWCODE9',
      createdById: 'user-1',
      useCount: 0,
      maxUses: 25,
      isRevoked: false,
      createdAt: '2026-12-02T10:00:00.000Z',
    }),
    getEffectiveChannelPermissions: vi.fn().mockResolvedValue({
      isOwner: false,
      isAdmin: false,
      isBanned: false,
      basePermissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'],
      permissions: ['VIEW_CHANNEL', 'SEND_MESSAGES'],
      appliedOverrideRoleIds: ['role-mod'],
      canView: true,
      canSend: true,
      canCreateThread: true,
      canSendInThread: true,
      canManageMessages: false,
      canManageChannels: false,
      canManageRoles: false,
      canModerateMembers: false,
      canModerateThreads: false,
    }),
    upsertChannelOverride: vi.fn().mockResolvedValue({
      channelId: 'ch-c1',
      roleId: 'role-everyone',
      allow: ['VIEW_CHANNEL'],
      deny: [],
    }),
    listForumPosts: vi.fn().mockResolvedValue([
      {
        id: 'fp-1',
        channelId: 'ch-forum',
        authorId: 'peer-2',
        authorName: 'Aarav Rao',
        title: 'Benchmarks for distributed KV',
        content: 'Share latency results here.',
        tags: ['systems', 'kv'],
        isPinned: true,
        isLocked: false,
        threadId: 'thr-forum-1',
        replyCount: 1,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ]),
    createForumPost: vi.fn().mockResolvedValue({
      id: 'fp-2',
      channelId: 'ch-forum',
      authorId: 'user-1',
      authorName: 'Ananya Verma',
      title: 'Raft log compaction notes',
      content: 'Testing snapshot streaming.',
      tags: ['raft'],
      isPinned: false,
      isLocked: false,
      threadId: 'thr-forum-2',
      replyCount: 0,
      createdAt: '2026-12-02T11:00:00.000Z',
    }),
    createThread: vi.fn().mockResolvedValue({
      id: 'thr-msg-1',
      channelId: 'ch-1',
      parentMessageId: 'm1',
      title: 'Exam prep notes ready!',
      createdById: 'user-1',
      isArchived: false,
      isLocked: false,
      messageCount: 1,
      createdAt: '2026-12-02T10:00:00.000Z',
    }),
    getThreadMessages: vi.fn().mockResolvedValue({
      thread: {
        id: 'thr-forum-1',
        channelId: 'ch-forum',
        title: 'Benchmarks for distributed KV',
        createdById: 'peer-2',
        isArchived: false,
        isLocked: false,
        messageCount: 1,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      messages: [
        {
          id: 'tm-1',
          channelId: 'ch-forum',
          threadId: 'thr-forum-1',
          senderId: 'peer-2',
          senderName: 'Aarav Rao',
          content: 'p99 latency dropped to 4ms.',
          createdAt: '2026-12-02T10:05:00.000Z',
        },
      ],
    }),
    sendThreadMessage: vi.fn().mockResolvedValue({
      id: 'tm-2',
      channelId: 'ch-forum',
      threadId: 'thr-forum-1',
      senderId: 'user-1',
      senderName: 'Ananya Verma',
      content: 'Reproduced cleanly on staging!',
      createdAt: '2026-12-02T10:06:00.000Z',
    }),
    listChannelThreads: vi.fn().mockResolvedValue([]),
    searchGifs: vi.fn().mockResolvedValue({
      items: [
        {
          id: 'gif-1',
          title: 'Celebration dance',
          url: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
          previewUrl: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.gif',
          width: 240,
          height: 180,
          tags: ['party'],
        },
      ],
      provider: 'fallback',
    }),
    listStickers: vi.fn().mockResolvedValue({
      builtinPacks: [
        {
          id: 'pack-campus',
          name: 'Campus Vibes',
          stickers: [
            {
              id: 'st-hi',
              packId: 'pack-campus',
              packName: 'Campus Vibes',
              label: 'Namaste Campus',
              emoji: '🙏',
              bgColor: '#ECF9F1',
              accentColor: '#008069',
            },
          ],
        },
      ],
      customStickers: [
        {
          id: 'cst-1',
          ownerId: 'user-1',
          label: 'Team Noted',
          imageUrl:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          packName: 'My Stickers',
          createdAt: '2026-12-03T10:00:00.000Z',
        },
      ],
    }),
    createSticker: vi.fn().mockResolvedValue({
      id: 'cst-2',
      ownerId: 'user-1',
      label: 'Custom Spark',
      imageUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      packName: 'My Stickers',
      createdAt: '2026-12-03T10:05:00.000Z',
    }),
    deleteSticker: vi.fn().mockResolvedValue({ removed: true }),
    listCallHistory: vi.fn().mockResolvedValue([
      {
        id: 'call-h1',
        channelId: 'dm-1',
        roomName: 'campus-dm-1',
        title: 'Aarav Rao',
        isDirect: true,
        isVideo: true,
        mode: 'DIRECT_ONE_TO_ONE',
        status: 'ENDED',
        direction: 'INCOMING',
        missed: true,
        durationSec: 0,
        participantCount: 1,
        peerUserId: 'peer-2',
        startedAt: '2026-12-04T10:00:00.000Z',
      },
    ]),
    listCallLinks: vi.fn().mockResolvedValue([
      {
        id: 'lnk-1',
        code: 'NS-SPRINT',
        createdById: 'user-1',
        title: 'Weekly Standup',
        isVideo: true,
        isRevoked: false,
        joinPath: '/chat?callCode=NS-SPRINT',
        createdAt: '2026-12-04T09:00:00.000Z',
      },
    ]),
    createCallLink: vi.fn().mockResolvedValue({
      id: 'lnk-2',
      code: 'NS-DEMO99',
      createdById: 'user-1',
      title: 'Demo Room',
      isVideo: true,
      isRevoked: false,
      joinPath: '/chat?callCode=NS-DEMO99',
      createdAt: '2026-12-04T10:00:00.000Z',
    }),
    revokeCallLink: vi.fn().mockResolvedValue({ revoked: true, id: 'lnk-1' }),
    getStatusFeed: vi.fn().mockResolvedValue({
      myStatuses: [
        {
          id: 'st-me-1',
          userId: 'user-1',
          authorName: 'Ananya Verma',
          authorUsername: 'ananya',
          mediaType: 'TEXT',
          textContent: 'Building Phase 5!',
          bgColor: '#008069',
          privacy: 'EVERYONE',
          createdAt: '2026-12-04T10:00:00.000Z',
          expiresAt: '2026-12-05T10:00:00.000Z',
          viewedByMe: true,
          viewCount: 2,
          viewers: [],
        },
      ],
      recent: [
        {
          userId: 'peer-2',
          authorName: 'Aarav Rao',
          authorUsername: 'aarav',
          latestAt: '2026-12-04T10:05:00.000Z',
          unviewedCount: 1,
          isMuted: false,
          items: [
            {
              id: 'st-peer-1',
              userId: 'peer-2',
              authorName: 'Aarav Rao',
              authorUsername: 'aarav',
              mediaType: 'TEXT',
              textContent: 'Lab demo at 4 PM',
              bgColor: '#1D4ED8',
              privacy: 'EVERYONE',
              createdAt: '2026-12-04T10:05:00.000Z',
              expiresAt: '2026-12-05T10:05:00.000Z',
              viewedByMe: false,
            },
          ],
        },
      ],
      viewed: [],
      muted: [],
    }),
    createStatus: vi.fn().mockResolvedValue({ id: 'st-new' }),
    markStatusViewed: vi.fn().mockResolvedValue({ viewed: true }),
    deleteStatus: vi.fn().mockResolvedValue({ deleted: true }),
    muteStatusAuthor: vi.fn().mockResolvedValue({ muted: true }),
    unmuteStatusAuthor: vi.fn().mockResolvedValue({ muted: false }),
  },
}));

const sampleMe: CircleMeResponse = {
  user: {
    id: 'user-1',
    email: 'ananya@iiitnr.edu.in',
    username: 'ananya',
    fullName: 'Ananya Verma',
    bio: 'Systems Engineer',
    role: 'STUDENT',
    status: 'ACTIVE',
  },
  presence: {
    userId: 'user-1',
    status: 'ONLINE',
    customText: 'Building Circle',
    customEmoji: null,
    lastSeenAt: '2026-12-02T10:00:00.000Z',
  },
  preferences: {
    userId: 'user-1',
    lastSeenVisibility: 'EVERYONE',
    onlineStatusVisibility: 'EVERYONE',
    readReceiptsEnabled: true,
    typingIndicatorsEnabled: true,
    allowDmFromNonCampus: true,
    aiAssistEnabled: false,
    voiceTranscriptionEnabled: false,
    privateNotificationPreview: false,
    quietHoursStart: null,
    quietHoursEnd: null,
  },
  stats: {
    activeDeviceCount: 1,
    blockedUserCount: 1,
  },
};

describe('Northstar Circle Web Phase 1 & 2 Shell, Panels, Messaging & Calls', () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('renders CircleAppShell navigation rail with Spaces, Saved, Calls badge and section switches', () => {
    const onSelectSection = vi.fn();
    render(
      <CircleAppShell
        activeSection="messages"
        onSelectSection={onSelectSection}
        presenceStatus="DND"
        userInitials="AV"
        activeCallCount={2}
      >
        <div>Stage Content</div>
      </CircleAppShell>,
    );

    expect(screen.getByText('Stage Content')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Spaces' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Saved' }).length).toBeGreaterThan(0);
    expect(screen.getByText('2')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Discover' })[0]);
    expect(onSelectSection).toHaveBeenCalledWith('discover');

    fireEvent.click(screen.getAllByRole('button', { name: 'Saved' })[0]);
    expect(onSelectSection).toHaveBeenCalledWith('saved');

    fireEvent.click(screen.getByRole('button', { name: 'Profile and Presence' }));
    expect(onSelectSection).toHaveBeenCalledWith('profile');
  });

  it('renders CirclePanels Home, Settings, Saved Bookmarks, and Cross-Device Call controls', async () => {
    const onNavigate = vi.fn();
    const onOpenChannelId = vi.fn();
    const onUpdateProfile = vi.fn().mockResolvedValue(undefined);
    const onUpdatePreferences = vi.fn().mockResolvedValue(undefined);
    const onRevokeDevice = vi.fn().mockResolvedValue(undefined);
    const onUnblockUser = vi.fn().mockResolvedValue(undefined);
    const onJoinRemoteCall = vi.fn().mockResolvedValue(undefined);
    const onTransferCallHere = vi.fn().mockResolvedValue(undefined);
    const onSwitchCall = vi.fn();
    const onToggleHoldCall = vi.fn();
    const onChangeDefaultNetworkProfile = vi.fn();
    const onUnsaveMessage = vi.fn().mockResolvedValue(undefined);

    const activeCalls: ActiveWebCallEntry[] = [
      {
        sessionId: 'sess-local-1',
        channelId: 'ch-1',
        roomName: 'campus-ch-1',
        title: '#general',
        mode: 'GROUP_CALL',
        isVideo: true,
        networkProfile: 'BALANCED',
        isOnHold: false,
        isDirect: false,
      },
    ];

    const availableRemoteCalls: ActiveCallSession[] = [
      {
        id: 'sess-remote-2',
        channelId: 'dm-1',
        roomName: 'campus-dm-1',
        mode: 'DIRECT_ONE_TO_ONE',
        status: 'ACTIVE',
        initiatedById: 'user-1',
        isVideo: true,
        qualityMode: 'AUTO',
        startedAt: '2026-12-02T10:00:00.000Z',
        isDirect: true,
        activeParticipantCount: 1,
        joinedDevices: [
          {
            deviceKey: 'android-pixel-1',
            platform: 'ANDROID',
            networkProfile: 'LOW_BANDWIDTH',
            isOnHold: false,
          },
        ],
      },
    ];

    const { rerender } = render(
      <CirclePanels
        section="home"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[{ id: 'ch-1', name: 'general', description: 'Campus lounge' }]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-test-key"
        onNavigate={onNavigate}
        onOpenChannel={vi.fn()}
        onOpenChannelId={onOpenChannelId}
        onStartDirectByEmail={vi.fn().mockResolvedValue(undefined)}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={onUpdateProfile}
        onUpdatePreferences={onUpdatePreferences}
        onRevokeDevice={onRevokeDevice}
        onBlockUser={vi.fn().mockResolvedValue(undefined)}
        onUnblockUser={onUnblockUser}
      />,
    );

    expect(screen.getByText(/Welcome back, Ananya Verma/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open Messages/i }));
    expect(onNavigate).toHaveBeenCalledWith('messages');

    // Settings panel
    rerender(
      <CirclePanels
        section="settings"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[{ id: 'ch-1', name: 'general' }]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[
          {
            id: 'dev-1',
            userId: 'user-1',
            deviceKey: 'web-test-key',
            platform: 'WEB',
            deviceName: 'Chrome Web Client',
            isRevoked: false,
            lastActiveAt: '2026-12-02T10:00:00.000Z',
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        ]}
        blockedUsers={[
          {
            id: 'blk-1',
            blockerId: 'user-1',
            blockedId: 'user-9',
            createdAt: '2026-12-02T10:00:00.000Z',
            blockedUser: {
              id: 'user-9',
              fullName: 'Spam Account',
              username: 'spam9',
            },
          },
        ]}
        currentDeviceKey="web-test-key"
        onNavigate={onNavigate}
        onOpenChannel={vi.fn()}
        onOpenChannelId={onOpenChannelId}
        onStartDirectByEmail={vi.fn().mockResolvedValue(undefined)}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={onUpdateProfile}
        onUpdatePreferences={onUpdatePreferences}
        onRevokeDevice={onRevokeDevice}
        onBlockUser={vi.fn().mockResolvedValue(undefined)}
        onUnblockUser={onUnblockUser}
      />,
    );

    expect(screen.getByText('(This device)')).toBeInTheDocument();
    expect(screen.getByText('Opt-in AI Assist').closest('button')).toHaveTextContent('Disabled');
    fireEvent.click(screen.getByRole('button', { name: 'Invisible' }));
    expect(onUpdateProfile).toHaveBeenCalledWith({ status: 'INVISIBLE' });
    fireEvent.click(screen.getByRole('button', { name: /Revoke device Chrome Web Client/i }));
    expect(onRevokeDevice).toHaveBeenCalledWith('dev-1');
    fireEvent.click(screen.getByRole('button', { name: /Unblock/i }));
    expect(onUnblockUser).toHaveBeenCalledWith('user-9');

    // Cross-device Calls Hub
    rerender(
      <CirclePanels
        section="calls"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[{ id: 'ch-1', name: 'general' }]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom="campus-ch-1"
        activeCalls={activeCalls}
        availableRemoteCalls={availableRemoteCalls}
        defaultNetworkProfile="AUTO"
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-test-key"
        onNavigate={onNavigate}
        onOpenChannel={vi.fn()}
        onOpenChannelId={onOpenChannelId}
        onStartDirectByEmail={vi.fn().mockResolvedValue(undefined)}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onJoinRemoteCall={onJoinRemoteCall}
        onTransferCallHere={onTransferCallHere}
        onSwitchCall={onSwitchCall}
        onToggleHoldCall={onToggleHoldCall}
        onChangeDefaultNetworkProfile={onChangeDefaultNetworkProfile}
        onUpdateProfile={onUpdateProfile}
        onUpdatePreferences={onUpdatePreferences}
        onRevokeDevice={onRevokeDevice}
        onBlockUser={vi.fn().mockResolvedValue(undefined)}
        onUnblockUser={onUnblockUser}
      />,
    );

    expect(screen.getByText(/Cross-Device Voice & Video Hub/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Default Call Network Quality'), {
      target: { value: 'LOW_BANDWIDTH' },
    });
    expect(onChangeDefaultNetworkProfile).toHaveBeenCalledWith('LOW_BANDWIDTH');

    fireEvent.click(screen.getByRole('button', { name: 'Focus' }));
    expect(onSwitchCall).toHaveBeenCalledWith('sess-local-1');

    fireEvent.click(screen.getByRole('button', { name: 'Hold' }));
    expect(onToggleHoldCall).toHaveBeenCalledWith('sess-local-1');

    fireEvent.click(screen.getByRole('button', { name: 'Join Alongside' }));
    expect(onJoinRemoteCall).toHaveBeenCalledWith(availableRemoteCalls[0]);

    fireEvent.click(screen.getByRole('button', { name: 'Transfer Here' }));
    expect(onTransferCallHere).toHaveBeenCalledWith(availableRemoteCalls[0]);

    // Saved Bookmarks Hub
    rerender(
      <CirclePanels
        section="saved"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[{ id: 'ch-1', name: 'general' }]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-test-key"
        onNavigate={onNavigate}
        onOpenChannel={vi.fn()}
        onOpenChannelId={onOpenChannelId}
        onStartDirectByEmail={vi.fn().mockResolvedValue(undefined)}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUnsaveMessage={onUnsaveMessage}
        onUpdateProfile={onUpdateProfile}
        onUpdatePreferences={onUpdatePreferences}
        onRevokeDevice={onRevokeDevice}
        onBlockUser={vi.fn().mockResolvedValue(undefined)}
        onUnblockUser={onUnblockUser}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Final project demo is tomorrow at 10 AM')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Jump to chat' }));
    expect(onOpenChannelId).toHaveBeenCalledWith('ch-1');
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => {
      expect(onUnsaveMessage).toHaveBeenCalledWith('msg-saved-1');
    });
  });

  it('renders single-rail ChatSidebar with All / Direct / Channels filter tabs', () => {
    const ch: Channel = { id: 'ch-1', name: 'general' };
    const dm: Channel = {
      id: 'dm-1',
      name: 'dm',
      isDirect: true,
      friend: { id: 'peer-2', name: 'Aarav Rao', username: 'aarav' },
    };

    render(
      <ChatSidebar
        channels={[ch]}
        directChats={[dm]}
        currentChannel={ch}
        onlineMembers={[]}
        onSelectChannel={vi.fn()}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        isLoadingChannels={false}
        isConnected={true}
        userName="Ananya Verma"
        userInitials="AV"
      />,
    );

    expect(screen.getByText('Aarav Rao')).toBeInTheDocument();
    expect(screen.getByText('@aarav')).toBeInTheDocument();
    expect(screen.queryByText(/iiitnr\.edu\.in/i)).not.toBeInTheDocument();
    expect(screen.getByText('general')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Direct' }));
    expect(screen.getByText('Aarav Rao')).toBeInTheDocument();
    expect(screen.queryByText('general')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Channels' }));
    expect(screen.getByText('general')).toBeInTheDocument();
    expect(screen.queryByText('Aarav Rao')).not.toBeInTheDocument();
  });

  it('renders ChatFeed persistent reactions, bookmark/forward actions, typing indicator, and slim deleted pill', async () => {
    const ch: Channel = { id: 'ch-1', name: 'general', description: 'Campus discussion' };
    const targetCh: Channel = { id: 'ch-2', name: 'study-group' };
    const onToggleReaction = vi.fn();
    const onForwardMessage = vi.fn().mockResolvedValue({});
    const onLoadOlder = vi.fn();

    const msgs: ChatMessage[] = [
      {
        id: 'm1',
        content: 'Exam prep notes ready!',
        channelId: 'ch-1',
        senderId: 'peer-2',
        senderName: 'Aarav Rao',
        createdAt: new Date().toISOString(),
        reactionsSummary: [{ emoji: '🔥', count: 2, reactedByMe: false }],
      },
      {
        id: 'm2',
        content: '',
        isDeleted: true,
        channelId: 'ch-1',
        senderId: 'peer-2',
        senderName: 'Aarav Rao',
        createdAt: new Date().toISOString(),
      },
    ];

    render(
      <ChatFeed
        currentChannel={ch}
        messages={msgs}
        isLoadingMessages={false}
        hasMoreMessages={true}
        onLoadOlder={onLoadOlder}
        typingUsers={[{ userId: 'peer-2', name: 'Aarav Rao' }]}
        currentUserId="user-1"
        currentUserName="Ananya Verma"
        onSendMessage={vi.fn()}
        onToggleReaction={onToggleReaction}
        onTogglePin={vi.fn()}
        onToggleSave={vi.fn()}
        onForwardMessage={onForwardMessage}
        forwardTargets={[targetCh]}
        onUploadFile={vi.fn()}
        onStartCall={vi.fn()}
        getInitials={(n) => (n ? n[0] : 'U')}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('Load older messages')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Exam prep notes ready!')).toBeInTheDocument();
    expect(screen.getByText('This message was deleted')).toBeInTheDocument();
    expect(screen.getByText('Aarav Rao is typing…')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load older messages' }));
    expect(onLoadOlder).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /🔥\s*2/ }));
    expect(onToggleReaction).toHaveBeenCalledWith('m1', '🔥');

    fireEvent.click(screen.getByRole('button', { name: 'Forward message' }));
    expect(screen.getByText('Forward message to…')).toBeInTheDocument();
    fireEvent.click(screen.getByText('#study-group'));
    await waitFor(() => {
      expect(onForwardMessage).toHaveBeenCalledWith('m1', 'ch-2');
    });
  });

  it('renders Phase 3 CommunityWorkbench with roles matrix, channel overrides, and invites QR', async () => {
    const onOpenChannel = vi.fn();
    render(
      <CommunityWorkbench
        channels={[{ id: 'ch-1', name: 'general' }]}
        currentUserId="user-1"
        onOpenChannel={onOpenChannel}
        onOpenCreateChannel={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'AI Builders' })).toBeInTheDocument();
      expect(screen.getByText('15s')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Roles & Overrides' }));
    await waitFor(() => {
      expect(screen.getByText('Channel Override & Conflict Matrix')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Override' }));
    await waitFor(() => {
      expect(screen.getByText(/Effective on channel: View Yes/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Invites & QR' }));
    await waitFor(() => {
      expect(screen.getByText('NSAI2026')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'QR preview for invite NORTHSTAR:NSAI2026' })).toBeInTheDocument();
    });
  });

  it('renders ChatFeed FORUM view with topic creation and slide-over ThreadDrawer', async () => {
    const forumChannel: Channel = {
      id: 'ch-forum',
      name: 'papers',
      type: 'FORUM',
      communityId: 'comm-1',
    };

    const { rerender } = render(
      <ChatFeed
        currentChannel={forumChannel}
        messages={[]}
        isLoadingMessages={false}
        currentUserId="user-1"
        currentUserName="Ananya Verma"
        onSendMessage={vi.fn()}
        onUploadFile={vi.fn()}
        onStartCall={vi.fn()}
        getInitials={(n) => (n ? n[0] : 'U')}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Benchmarks for distributed KV')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open Discussion' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Thread drawer')).toBeInTheDocument();
      expect(screen.getByText('p99 latency dropped to 4ms.')).toBeInTheDocument();
    });

    const lockedChannel: Channel = {
      id: 'ch-locked',
      name: 'announcements',
      type: 'ANNOUNCEMENT',
      isLocked: true,
      slowModeSeconds: 15,
    };
    rerender(
      <ChatFeed
        currentChannel={lockedChannel}
        messages={[]}
        isLoadingMessages={false}
        currentUserId="user-1"
        currentUserName="Ananya Verma"
        onSendMessage={vi.fn()}
        onUploadFile={vi.fn()}
        onStartCall={vi.fn()}
        getInitials={(n) => (n ? n[0] : 'U')}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(screen.getByText('Channel is locked — only moderators can post.')).toBeInTheDocument();
  });

  it('opens searchable categorized WhatsApp-style EmojiPicker and wires empty-state quick actions', async () => {
    const onSendMessage = vi.fn();
    const onOpenAddFriend = vi.fn();
    const onStartCall = vi.fn();
    const channel: Channel = { id: 'ch-empty', name: 'study-room', type: 'TEXT' };

    render(
      <ChatFeed
        currentChannel={channel}
        messages={[]}
        isLoadingMessages={false}
        currentUserId="user-1"
        currentUserName="Ananya Verma"
        onSendMessage={onSendMessage}
        onUploadFile={vi.fn()}
        onStartCall={onStartCall}
        getInitials={(n) => (n ? n[0] : 'U')}
        theme="light"
        onToggleTheme={vi.fn()}
        onOpenAddFriend={onOpenAddFriend}
      />,
    );

    // Quick-action empty state tiles
    fireEvent.click(screen.getByRole('button', { name: 'Add contact' }));
    expect(onOpenAddFriend).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Video call' }));
    expect(onStartCall).toHaveBeenCalledWith(true);

    // Open searchable multi-category EmojiPicker
    fireEvent.click(screen.getByRole('button', { name: 'Insert emoji' }));
    expect(screen.getByRole('dialog', { name: 'Emoji picker' })).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search emoji');
    fireEvent.change(searchInput, { target: { value: 'rocket' } });
    fireEvent.click(screen.getByRole('button', { name: 'Emoji 🚀' }));

    const msgInput = screen.getByPlaceholderText('Message #study-room') as HTMLInputElement;
    expect(msgInput.value).toContain('🚀');
  });

  it('CirclePanels promotes stale OFFLINE presence to ONLINE when live socket is connected', () => {
    const staleMe: CircleMeResponse = {
      user: {
        id: 'user-1',
        email: 'rohan@iiitnr.edu.in',
        username: 'rohan',
        fullName: 'Rohan Singh Bhandari',
        bio: null,
        avatarUrl: null,
        branch: 'CSE',
        batch: 2026,
        role: 'STUDENT',
        status: 'ACTIVE',
        universityId: 'uni-1',
        institutionalEmail: 'rohan@iiitnr.edu.in',
        university: { id: 'uni-1', name: 'IIIT NR', shortCode: 'IIITNR' },
      },
      presence: {
        userId: 'user-1',
        status: 'OFFLINE',
        customText: null,
        customEmoji: null,
        activeSocketCount: 0,
        lastSeenAt: null,
      },
      preferences: {
        userId: 'user-1',
        lastSeenVisibility: 'EVERYONE',
        onlineStatusVisibility: 'EVERYONE',
        readReceiptsEnabled: true,
        typingIndicatorsEnabled: true,
        allowDmFromNonCampus: true,
        aiAssistEnabled: false,
        voiceTranscriptionEnabled: false,
        privateNotificationPreview: false,
        quietHoursStart: null,
        quietHoursEnd: null,
      },
      stats: { activeDeviceCount: 1, blockedUserCount: 0 },
    };

    render(
      <CirclePanels
        section="profile"
        userName="Rohan Singh Bhandari"
        circleMe={staleMe}
        circleLoading={false}
        channels={[]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="win-1"
        onNavigate={vi.fn()}
        onOpenChannel={vi.fn()}
        onOpenChannelId={vi.fn()}
        onStartDirectByEmail={vi.fn()}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={vi.fn()}
        onUpdatePreferences={vi.fn()}
        onRevokeDevice={vi.fn()}
        onBlockUser={vi.fn()}
        onUnblockUser={vi.fn()}
      />,
    );

    const onlineBtn = screen.getByRole('button', { name: 'Online' });
    expect(onlineBtn.className).toContain('border-emerald-500');
  });

  it('renders CommunitySidebar with Space switcher, grouped channels, and zero DM contacts', () => {
    const onSelectCommunity = vi.fn();
    const onOpenChannel = vi.fn();
    const onShowOverview = vi.fn();

    render(
      <CommunitySidebar
        communities={[
          {
            id: 'comm-1',
            name: 'AI Builders',
            slug: 'ai-builders',
            visibility: 'CAMPUS_ONLY',
            ownerId: 'user-1',
            isMember: true,
            memberCount: 14,
            channelCount: 2,
            createdAt: '2026-12-02T10:00:00.000Z',
          },
          {
            id: 'comm-2',
            name: 'Robotics Lab',
            slug: 'robotics-lab',
            visibility: 'PUBLIC',
            ownerId: 'user-1',
            isMember: true,
            memberCount: 8,
            channelCount: 1,
            createdAt: '2026-12-02T10:00:00.000Z',
          },
        ]}
        selectedCommunityId="comm-1"
        communityDetail={{
          id: 'comm-1',
          name: 'AI Builders',
          slug: 'ai-builders',
          visibility: 'CAMPUS_ONLY',
          ownerId: 'user-1',
          isMember: true,
          memberCount: 14,
          channelCount: 2,
          createdAt: '2026-12-02T10:00:00.000Z',
          myPermissions: null,
          categories: [{ id: 'cat-1', communityId: 'comm-1', name: 'Start Here', position: 0 }],
          roles: [],
          channels: [
            {
              id: 'ch-welcome',
              name: 'welcome',
              type: 'ANNOUNCEMENT',
              communityId: 'comm-1',
              categoryId: 'cat-1',
            },
          ],
          members: [],
        }}
        loadingCommunities={false}
        loadingDetail={false}
        currentChannelId="ch-welcome"
        viewMode="channel"
        onSelectCommunity={onSelectCommunity}
        onOpenChannel={onOpenChannel}
        onShowOverview={onShowOverview}
        isConnected={true}
        userName="Ananya Verma"
        userInitials="AV"
      />,
    );

    const sidebar = screen.getByTestId('community-sidebar');
    expect(sidebar).toHaveTextContent('AI Builders');
    expect(sidebar).toHaveTextContent('Start Here');
    expect(sidebar).toHaveTextContent('welcome');
    expect(sidebar).toHaveTextContent('Space: AI Builders');
    expect(screen.queryByText(/Direct messages/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Robotics Lab/i }));
    expect(onSelectCommunity).toHaveBeenCalledWith('comm-2');

    fireEvent.click(screen.getByRole('button', { name: /welcome/i }));
    expect(onOpenChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'ch-welcome', communityId: 'comm-1' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Hub' }));
    expect(onShowOverview).toHaveBeenCalledTimes(1);
  });

  it('Discover opens DM via targetUserId without exposing email and ChatFeed DM header omits email', async () => {
    const onStartDirect = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <CirclePanels
        section="discover"
        userName="Ananya Verma"
        circleMe={null}
        circleLoading={false}
        channels={[]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-key"
        onNavigate={vi.fn()}
        onOpenChannel={vi.fn()}
        onOpenChannelId={vi.fn()}
        onStartDirect={onStartDirect}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={vi.fn()}
        onUpdatePreferences={vi.fn()}
        onRevokeDevice={vi.fn()}
        onBlockUser={vi.fn()}
        onUnblockUser={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Aarav Rao')).toBeInTheDocument();
    });
    expect(screen.getByText('@aarav')).toBeInTheDocument();
    expect(screen.queryByText(/iiitnr\.edu\.in/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Message' }));
    expect(onStartDirect).toHaveBeenCalledWith({ targetUserId: 'peer-2' });

    rerender(
      <ChatFeed
        currentChannel={{
          id: 'dm-1',
          name: 'dm',
          isDirect: true,
          friend: { id: 'peer-2', name: 'Aarav Rao', username: 'aarav' },
        }}
        messages={[]}
        isLoadingMessages={false}
        onSendMessage={vi.fn()}
        onUploadFile={vi.fn()}
        onStartCall={vi.fn()}
        getInitials={() => 'AR'}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('@aarav · Direct message')).toBeInTheDocument();
  });

  it('switches between Emoji, GIF, and Stickers tabs and invokes callbacks cleanly', async () => {
    const onSelect = vi.fn();
    const onSelectGif = vi.fn();
    const onSelectSticker = vi.fn();
    const onOpenCreateSticker = vi.fn();

    render(
      <EmojiPickerPopover
        showRichTabs
        onSelect={onSelect}
        onSelectGif={onSelectGif}
        onSelectSticker={onSelectSticker}
        onOpenCreateSticker={onOpenCreateSticker}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: 'Emoji' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'GIF' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Stickers' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'GIF' }));
    await waitFor(() => {
      expect(screen.getByAltText('Celebration dance')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByAltText('Celebration dance'));
    expect(onSelectGif).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'gif-1', title: 'Celebration dance' }),
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Stickers' }));
    await waitFor(() => {
      expect(screen.getByText('Namaste Campus')).toBeInTheDocument();
      expect(screen.getByText('Team Noted')).toBeInTheDocument();
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Create sticker/i })[0]);
    expect(onOpenCreateSticker).toHaveBeenCalledTimes(1);
  });

  it('renders Phase 2 attachment tray and rich Poll, Location, and email-free Contact cards', async () => {
    const onVotePoll = vi.fn().mockResolvedValue(undefined);
    const onStartDirect = vi.fn().mockResolvedValue(undefined);

    const richMessages: ChatMessage[] = [
      {
        id: 'm-poll',
        channelId: 'ch-1',
        senderId: 'peer-2',
        senderName: 'Aarav Rao',
        content: 'Where should we hold sprint review?',
        messageType: 'POLL',
        createdAt: '2026-12-03T10:00:00.000Z',
        poll: {
          id: 'poll-1',
          channelId: 'ch-1',
          messageId: 'm-poll',
          createdById: 'peer-2',
          question: 'Where should we hold sprint review?',
          allowMultiple: false,
          isClosed: false,
          totalVotes: 3,
          options: [
            { id: 'opt-1', text: 'SAC Auditorium', position: 0, voteCount: 2, votedByMe: true },
            { id: 'opt-2', text: 'AI Lab 302', position: 1, voteCount: 1, votedByMe: false },
          ],
        },
      },
      {
        id: 'm-loc',
        channelId: 'ch-1',
        senderId: 'peer-2',
        senderName: 'Aarav Rao',
        content: 'Academic Block C',
        messageType: 'LOCATION',
        createdAt: '2026-12-03T10:01:00.000Z',
        metadata: {
          label: 'Academic Block C',
          address: 'IIIT Naya Raipur',
          lat: 21.1285,
          lng: 81.7662,
        },
      },
      {
        id: 'm-contact',
        channelId: 'ch-1',
        senderId: 'peer-2',
        senderName: 'Aarav Rao',
        content: 'Priya Nair',
        messageType: 'CONTACT',
        createdAt: '2026-01-03T10:02:00.000Z',
        metadata: {
          userId: 'peer-3',
          fullName: 'Priya Nair',
          username: 'priya',
          branch: 'CSE',
          universityShortCode: 'IIITNR',
        },
      },
    ];

    render(
      <ChatFeed
        currentChannel={{ id: 'ch-1', name: 'general', isDirect: false }}
        messages={richMessages}
        isLoadingMessages={false}
        currentUserId="user-1"
        onSendMessage={vi.fn()}
        onCreatePoll={vi.fn()}
        onVotePoll={onVotePoll}
        onStartDirect={onStartDirect}
        onUploadFile={vi.fn()}
        onStartCall={vi.fn()}
        getInitials={(name) => (name || 'U').slice(0, 2).toUpperCase()}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('Where should we hold sprint review?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /AI Lab 302/i }));
    await waitFor(() => {
      expect(onVotePoll).toHaveBeenCalledWith('m-poll', 'poll-1', 'opt-2');
    });

    expect(screen.getByText('Academic Block C')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open in Maps/i })).toBeInTheDocument();

    expect(screen.getByText('Priya Nair')).toBeInTheDocument();
    expect(screen.queryByText(/@iiitnr\.edu\.in/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Message Peer/i }));
    expect(onStartDirect).toHaveBeenCalledWith('peer-3');

    fireEvent.click(screen.getByRole('button', { name: 'Attach a file' }));
    expect(screen.getByRole('button', { name: 'Gallery' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Camera' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Document' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Location' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contact' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Poll' })).toBeInTheDocument();
  });

  it('renders Phase 3 Community unread badges, Mark Space Read, Voice/Stage lounge, and sender role badges', () => {
    const onMarkCommunityRead = vi.fn();
    const onStartCall = vi.fn();

    render(
      <div>
        <CommunitySidebar
          communities={[
            {
              id: 'comm-1',
              name: 'AI Builders',
              slug: 'ai-builders',
              visibility: 'CAMPUS_ONLY',
              ownerId: 'user-owner',
              isMember: true,
              memberCount: 12,
              channelCount: 2,
              unreadCount: 5,
              createdAt: '2026-12-04T10:00:00.000Z',
            },
          ]}
          selectedCommunityId="comm-1"
          communityDetail={{
            id: 'comm-1',
            name: 'AI Builders',
            slug: 'ai-builders',
            visibility: 'CAMPUS_ONLY',
            ownerId: 'user-owner',
            isMember: true,
            memberCount: 12,
            channelCount: 2,
            unreadCount: 5,
            myPermissions: null,
            categories: [{ id: 'cat-1', communityId: 'comm-1', name: 'General', position: 0 }],
            roles: [],
            channels: [
              {
                id: 'ch-gen',
                name: 'general',
                type: 'TEXT',
                communityId: 'comm-1',
                categoryId: 'cat-1',
                unreadCount: 4,
              },
              {
                id: 'ch-stage',
                name: 'townhall',
                type: 'STAGE',
                communityId: 'comm-1',
                categoryId: 'cat-1',
                unreadCount: 1,
                activeVoiceCount: 3,
              },
            ],
            members: [],
            createdAt: '2026-12-04T10:00:00.000Z',
          }}
          loadingCommunities={false}
          loadingDetail={false}
          currentChannelId="ch-stage"
          viewMode="channel"
          onSelectCommunity={vi.fn()}
          onOpenChannel={vi.fn()}
          onShowOverview={vi.fn()}
          onMarkCommunityRead={onMarkCommunityRead}
          isConnected={true}
          userName="Ananya Verma"
          userInitials="AV"
        />

        <ChatFeed
          currentChannel={{
            id: 'ch-stage',
            name: 'townhall',
            type: 'STAGE',
            topic: 'Weekly ML demos',
            communityId: 'comm-1',
            activeVoiceCount: 3,
          }}
          messages={[
            {
              id: 'm-1',
              channelId: 'ch-stage',
              senderId: 'user-owner',
              senderName: 'Vikash Lead',
              content: 'Welcome to Demo Day!',
              createdAt: '2026-12-04T10:05:00.000Z',
            },
          ]}
          isLoadingMessages={false}
          currentUserId="user-1"
          currentCommunityName="AI Builders"
          communityMembers={[
            {
              id: 'mem-1',
              communityId: 'comm-1',
              userId: 'user-owner',
              fullName: 'Vikash Lead',
              joinedAt: '2026-12-04T09:00:00.000Z',
              roleIds: [],
              primaryRole: {
                id: 'owner',
                name: 'Owner',
                color: '#D97706',
                position: 999,
              },
            },
          ]}
          onSendMessage={vi.fn()}
          onUploadFile={vi.fn()}
          onStartCall={onStartCall}
          getInitials={() => 'VL'}
          theme="light"
          onToggleTheme={vi.fn()}
        />
      </div>,
    );

    expect(screen.getByTestId('channel-unread-ch-gen')).toHaveTextContent('4');
    fireEvent.click(screen.getByRole('button', { name: 'Mark space read' }));
    expect(onMarkCommunityRead).toHaveBeenCalledWith('comm-1');

    expect(screen.getByTestId('voice-stage-lounge')).toHaveTextContent('Live Stage Room');
    expect(screen.getByTestId('voice-stage-lounge')).toHaveTextContent('3 live now');
    expect(screen.getByTestId('sender-role-badge-user-owner')).toHaveTextContent('Owner');

    fireEvent.click(screen.getByRole('button', { name: /Join Stage Audio/i }));
    expect(onStartCall).toHaveBeenCalledWith(false);
  });

  it('renders Phase 4 Call History filters & Call Links and Phase 5 24h Status Updates & DP privacy', async () => {
    const { rerender } = render(
      <CirclePanels
        section="calls"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[{ id: 'ch-1', name: 'general', isDirect: false }]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-key"
        onNavigate={vi.fn()}
        onOpenChannel={vi.fn()}
        onOpenChannelId={vi.fn()}
        onStartDirect={vi.fn()}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={vi.fn()}
        onUpdatePreferences={vi.fn()}
        onRevokeDevice={vi.fn()}
        onBlockUser={vi.fn()}
        onUnblockUser={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('NS-SPRINT')).toBeInTheDocument();
      expect(screen.getByText('Aarav Rao')).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: 'missed' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'incoming' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'outgoing' })).toBeInTheDocument();

    rerender(
      <CirclePanels
        section="updates"
        userName="Ananya Verma"
        circleMe={sampleMe}
        circleLoading={false}
        channels={[]}
        directChats={[]}
        onlineMembers={[]}
        activeMessages={[]}
        activeChannel={null}
        isConnected={true}
        activeLiveKitRoom={null}
        devices={[]}
        blockedUsers={[]}
        currentDeviceKey="web-key"
        onNavigate={vi.fn()}
        onOpenChannel={vi.fn()}
        onOpenChannelId={vi.fn()}
        onStartDirect={vi.fn()}
        onOpenAddFriend={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onStartCall={vi.fn()}
        onEndCall={vi.fn()}
        onUpdateProfile={vi.fn()}
        onUpdatePreferences={vi.fn()}
        onRevokeDevice={vi.fn()}
        onBlockUser={vi.fn()}
        onUnblockUser={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('status-updates-panel')).toBeInTheDocument();
      expect(screen.getByText('My Status')).toBeInTheDocument();
      expect(screen.getByText('Aarav Rao')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Aarav Rao'));
    await waitFor(() => {
      expect(screen.getByText('Lab demo at 4 PM')).toBeInTheDocument();
    });
  });

  it('renders Phase 6 UPI Payment & Event RSVP cards, Phase 7 org filters/themes, and universal DPs across sidebar, header, and messages', async () => {
    const onSubmitPaymentUtr = vi.fn().mockResolvedValue({});
    const onMarkPaymentPaid = vi.fn().mockResolvedValue({});
    const onRsvpChatEvent = vi.fn().mockResolvedValue({});
    const onChangeChatWallpaper = vi.fn().mockResolvedValue({});
    const onUpdateConversationState = vi.fn().mockResolvedValue({});

    const dmChannel: Channel = {
      id: 'dm-dp-1',
      name: 'dm:u1:u2',
      isDirect: true,
      unreadCount: 3,
      userState: {
        isPinned: true,
        isFavorite: true,
        isArchived: false,
        isMuted: false,
        chatTheme: 'emerald',
      },
      friend: {
        id: 'u2',
        name: 'Priya Nair',
        username: 'priya',
        avatarUrl: 'https://cdn.example.com/priya-dp.png',
      },
    };

    const archivedChannel: Channel = {
      id: 'ch-arch-1',
      name: 'old-semester',
      isDirect: false,
      userState: {
        isPinned: false,
        isFavorite: false,
        isArchived: true,
        isMuted: true,
        chatTheme: 'default',
      },
    };

    const messagesWithCards: ChatMessage[] = [
      {
        id: 'msg-pay-1',
        channelId: 'dm-dp-1',
        senderId: 'u2',
        senderName: 'Priya Nair',
        senderAvatarUrl: 'https://cdn.example.com/priya-dp.png',
        content: '₹499.00 UPI payment request',
        messageType: 'PAYMENT_REQUEST',
        createdAt: new Date().toISOString(),
        paymentRequest: {
          id: 'pay-1',
          channelId: 'dm-dp-1',
          messageId: 'msg-pay-1',
          requesterId: 'u2',
          upiId: 'priya@okaxis',
          payeeName: 'Priya Nair',
          amountPaise: 49900,
          amountRupees: '499.00',
          currency: 'INR',
          note: 'Lab Kit Split',
          escrowContractId: 'escrow-88',
          status: 'PENDING',
          upiUri: 'upi://pay?pa=priya%40okaxis&pn=Priya+Nair&am=499.00&cu=INR',
          createdAt: new Date().toISOString(),
        },
      },
      {
        id: 'msg-evt-1',
        channelId: 'dm-dp-1',
        senderId: 'u1',
        senderName: 'Ananya Verma',
        senderAvatarUrl: 'https://cdn.example.com/ananya-dp.png',
        content: '📅 Event: Pitch Night',
        messageType: 'EVENT',
        createdAt: new Date().toISOString(),
        eventCard: {
          id: 'evt-1',
          channelId: 'dm-dp-1',
          messageId: 'msg-evt-1',
          creatorId: 'u1',
          title: 'Hackathon Pitch Night',
          location: 'Main Auditorium',
          startsAt: '2026-12-10T18:00:00.000Z',
          goingCount: 2,
          maybeCount: 1,
          declinedCount: 0,
          totalRsvps: 3,
          myResponse: 'GOING',
          createdAt: new Date().toISOString(),
        },
      },
    ];

    render(
      <div>
        <ChatSidebar
          channels={[archivedChannel]}
          directChats={[dmChannel]}
          currentChannel={null}
          onlineMembers={[]}
          onSelectChannel={vi.fn()}
          onUpdateConversationState={onUpdateConversationState}
          onOpenAddFriend={vi.fn()}
          isLoadingChannels={false}
          isConnected={true}
          userName="Ananya Verma"
          userInitials="AV"
          userAvatarUrl="https://cdn.example.com/ananya-dp.png"
        />
        <ChatFeed
          currentChannel={dmChannel}
          messages={messagesWithCards}
          isLoadingMessages={false}
          currentUserId="u1"
          currentUserName="Ananya Verma"
          currentUserAvatarUrl="https://cdn.example.com/ananya-dp.png"
          onSendMessage={vi.fn()}
          onSubmitPaymentUtr={onSubmitPaymentUtr}
          onMarkPaymentPaid={onMarkPaymentPaid}
          onRsvpChatEvent={onRsvpChatEvent}
          onChangeChatWallpaper={onChangeChatWallpaper}
          onUploadFile={vi.fn()}
          onStartCall={vi.fn()}
          getInitials={(n) => (n ? n[0] : 'U')}
          theme="light"
          onToggleTheme={vi.fn()}
        />
      </div>,
    );

    // Universal DP rendering in sidebar, header, peer message, and own message
    const priyaDps = screen.getAllByRole('img', { name: 'Priya Nair' });
    expect(priyaDps.length).toBeGreaterThanOrEqual(3);
    const ananyaDps = screen.getAllByRole('img', { name: 'Ananya Verma' });
    expect(ananyaDps.length).toBeGreaterThanOrEqual(2);

    // Phase 6 Payment & Event cards (2-step UTR verification + Voice Studio)
    expect(screen.getByText('₹499.00')).toBeInTheDocument();
    expect(screen.getByText('Escrow Ref: escrow-88')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Enter 12-digit UPI UTR'), {
      target: { value: '428910445566' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit UTR' }));
    await waitFor(() => {
      expect(onSubmitPaymentUtr).toHaveBeenCalledWith('pay-1', '428910445566');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Record voice note' }));
    expect(screen.getByTestId('voice-recorder-bar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mic + System Audio' })).toBeInTheDocument();

    expect(screen.getByText('Hackathon Pitch Night')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Maybe \(1\)/ }));
    await waitFor(() => {
      expect(onRsvpChatEvent).toHaveBeenCalledWith('evt-1', 'MAYBE');
    });

    // Phase 7 Archived filter & Chat Wallpaper switcher
    expect(screen.queryByText('old-semester')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Archived/ }));
    expect(screen.getByText('old-semester')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Chat wallpaper theme' }));
    fireEvent.click(screen.getByRole('button', { name: 'Midnight Slate' }));
    await waitFor(() => {
      expect(onChangeChatWallpaper).toHaveBeenCalledWith('dm-dp-1', 'midnight');
    });
  });

  it('normalizes protected /api/chat/files URLs without double /api and renders persistent data-URL DPs directly', () => {
    const resolved = resolveChatAssetUrl(
      'https://workspace-campus-api-s0d3.onrender.com/api/chat/files/dp-123.jpg',
      'https://workspace-campus-api-s0d3.onrender.com',
    );
    expect(resolved).toBe('/api/chat/files/dp-123.jpg');
    expect(toAxiosAssetPath(resolved)).toBe('/chat/files/dp-123.jpg');
    expect(toAxiosAssetPath('https://cdn.example.com/a.png')).toBe(
      'https://cdn.example.com/a.png',
    );

    const dataUri =
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
    render(<CircleAvatar src={dataUri} name="Alan Soul" />);
    const img = screen.getByRole('img', { name: 'Alan Soul' });
    expect(img).toHaveAttribute('src', dataUri);
  });
});
