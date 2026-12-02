import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CircleAppShell } from '../../src/features/chat/ui/CircleAppShell';
import { CirclePanels } from '../../src/features/chat/ui/CirclePanels';
import type { CircleMeResponse } from '../../src/features/chat/types/chat.types';

vi.mock('../../src/features/chat/services/circle.api', () => ({
  getOrCreateWebDeviceKey: () => 'web-test-key',
  getWebDeviceLabel: () => 'Chrome Web Client',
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

describe('Northstar Circle Web Phase 1 Shell & Panels', () => {
  it('renders CircleAppShell navigation rail and triggers section switches', () => {
    const onSelectSection = vi.fn();
    render(
      <CircleAppShell
        activeSection="messages"
        onSelectSection={onSelectSection}
        presenceStatus="DND"
        userInitials="AV"
      >
        <div>Stage Content</div>
      </CircleAppShell>,
    );

    expect(screen.getByText('Stage Content')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Discover' })[0]);
    expect(onSelectSection).toHaveBeenCalledWith('discover');

    fireEvent.click(screen.getByRole('button', { name: 'Profile and Presence' }));
    expect(onSelectSection).toHaveBeenCalledWith('profile');
  });

  it('renders CirclePanels Home and Settings controls with Opt-in AI off by default and real actions', () => {
    const onNavigate = vi.fn();
    const onUpdateProfile = vi.fn().mockResolvedValue(undefined);
    const onUpdatePreferences = vi.fn().mockResolvedValue(undefined);
    const onRevokeDevice = vi.fn().mockResolvedValue(undefined);
    const onUnblockUser = vi.fn().mockResolvedValue(undefined);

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
        onOpenChannelId={vi.fn()}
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
        onOpenChannelId={vi.fn()}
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
  });
});
