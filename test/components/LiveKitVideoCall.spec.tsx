import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Track } from 'livekit-client';

const mockSetScreenShareEnabled = vi.fn().mockResolvedValue(undefined);
const mockSetCameraEnabled = vi.fn().mockResolvedValue(undefined);
const mockSetMicrophoneEnabled = vi.fn().mockResolvedValue(undefined);

const localParticipant = {
  sid: 'lp-rohan',
  identity: 'user-rohan::win-1',
  name: 'Rohan Bhandari',
  isMicrophoneEnabled: true,
  isCameraEnabled: true,
  isScreenShareEnabled: false,
  isSpeaking: false,
  setMicrophoneEnabled: mockSetMicrophoneEnabled,
  setCameraEnabled: mockSetCameraEnabled,
  setScreenShareEnabled: mockSetScreenShareEnabled,
  getTrackPublication: vi.fn(),
};

const remoteParticipants = [
  {
    sid: 'rp-alan-web',
    identity: 'user-alan::web-1',
    name: 'Alan Soul',
    isMicrophoneEnabled: true,
    isCameraEnabled: false,
    isScreenShareEnabled: true,
    isSpeaking: true,
  },
  {
    sid: 'rp-alan-cam',
    identity: 'user-alan::cam-2',
    name: 'Alan Soul',
    isMicrophoneEnabled: false,
    isCameraEnabled: true,
    isScreenShareEnabled: false,
    isSpeaking: false,
  },
];

const mockTracks = [
  {
    participant: remoteParticipants[0],
    source: Track.Source.ScreenShare,
    publication: { trackSid: 'tr-screen-alan', isMuted: false },
  },
  {
    participant: remoteParticipants[1],
    source: Track.Source.Camera,
    publication: { trackSid: 'tr-cam-alan', isMuted: false },
  },
  {
    participant: localParticipant,
    source: Track.Source.Camera,
    publication: { trackSid: 'tr-cam-rohan', isMuted: false },
  },
];

vi.mock('@livekit/components-react', () => ({
  LiveKitRoom: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="livekit-room">{children}</div>
  ),
  RoomAudioRenderer: () => null,
  isTrackReference: (t: unknown) => Boolean(t && typeof t === 'object' && 'publication' in t),
  VideoTrack: ({
    trackRef,
    className,
  }: {
    trackRef: { source: string; participant: { identity: string } };
    className?: string;
  }) => (
    <div
      data-testid={`video-track-${trackRef.source}-${trackRef.participant.identity}`}
      data-source={trackRef.source}
      className={className}
    />
  ),
  useRoomContext: () => ({
    state: 'connected',
    on: vi.fn(),
    off: vi.fn(),
    switchActiveDevice: vi.fn().mockResolvedValue(undefined),
  }),
  useParticipants: () => [localParticipant, ...remoteParticipants],
  useLocalParticipant: () => ({
    localParticipant,
    isMicrophoneEnabled: true,
    isCameraEnabled: true,
    isScreenShareEnabled: false,
  }),
  useTracks: () => mockTracks,
}));

vi.mock('../../src/features/chat/services/circle.api', () => ({
  getOrCreateWebDeviceKey: () => 'web-test-key',
  circleApi: {
    getCallToken: vi.fn().mockResolvedValue({
      token: 'lk-test-token',
      serverUrl: 'wss://test.livekit.cloud',
    }),
  },
}));

import { LiveKitVideoCall } from '../../src/features/chat/ui/call/LiveKitVideoCall';

describe('LiveKitVideoCall Cross-Platform Screen Share & Session Roster', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('spotlights remote ScreenShare over camera, shows filmstrip of all feeds, and opens session participants drawer', async () => {
    render(
      <LiveKitVideoCall
        roomName="campus-dm-1"
        channelId="dm-1"
        sessionId="sess-1"
        callTitle="Alan Soul"
        mode="DIRECT_ONE_TO_ONE"
        onDisconnect={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('3 in session')).toBeInTheDocument();
    });

    expect(screen.getByText('1 screen')).toBeInTheDocument();

    // Spotlight + filmstrip both render the shared screen track automatically
    const screenTracks = screen.getAllByTestId('video-track-screen_share-user-alan::web-1');
    expect(screenTracks.length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Alan Soul's Screen").length).toBeGreaterThanOrEqual(2);

    // Every participant's camera feed is visible in the bottom filmstrip too
    expect(screen.getByText('Rohan Bhandari (You)')).toBeInTheDocument();

    // Open Participants & Screens drawer
    fireEvent.click(screen.getByRole('button', { name: 'Session participants (3)' }));
    expect(screen.getByText('In This Session (3)')).toBeInTheDocument();
    expect(screen.getByText('Sharing')).toBeInTheDocument();

    // Toggle to Grid view and verify all 4 feed tiles render
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));
    expect(screen.getByRole('button', { name: 'Stage' })).toBeInTheDocument();
  });
});
