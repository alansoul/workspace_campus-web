import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CircleAppShell } from '../../src/features/chat/ui/CircleAppShell';
import { CirclePanels } from '../../src/features/chat/ui/CirclePanels';
import { ChatSidebar } from '../../src/features/chat/ui/ChatSidebar';
import { ChatFeed } from '../../src/features/chat/ui/ChatFeed';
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
        email: 'aarav@iiitnr.edu.in',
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
              email: 'spam9@campus.edu',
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
      friend: { id: 'peer-2', name: 'Aarav Rao', email: 'aarav@iiitnr.edu.in' },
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
});
