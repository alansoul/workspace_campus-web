'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import '@livekit/components-styles';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  isTrackReference,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTracks,
  type TrackReference,
} from '@livekit/components-react';
import {
  AudioPresets,
  ConnectionQuality,
  RoomEvent,
  Track,
  VideoPresets,
  type RoomOptions,
} from 'livekit-client';
import {
  Activity,
  ArrowLeftRight,
  Columns2,
  LayoutGrid,
  Minimize2,
  Mic,
  MicOff,
  Monitor,
  Pause,
  PhoneOff,
  Play,
  Signal,
  Smartphone,
  Users,
  Video,
  VideoOff,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { axiosInstance } from '@/lib/api';
import {
  classifyDiagnosticsQuality,
  createRtcProviderAdapter,
  type RtcCallDiagnosticsSnapshot,
} from '@/lib/rtc/rtc-provider';
import { circleApi, getOrCreateWebDeviceKey } from '../../services/circle.api';
import type {
  ActiveWebCallEntry,
  CallMode,
  CallNetworkProfile,
} from '../../types/chat.types';

export interface LiveKitVideoCallProps {
  roomName: string;
  channelId?: string;
  sessionId?: string;
  callTitle?: string;
  mode?: CallMode;
  isVideo?: boolean;
  initialNetworkProfile?: CallNetworkProfile;
  isOnHold?: boolean;
  activeCalls?: ActiveWebCallEntry[];
  currentUser?: { id?: string; fullName?: string; email?: string };
  onSwitchCall?: (sessionId: string) => void;
  onToggleHold?: () => void;
  onChangeNetworkProfile?: (profile: CallNetworkProfile) => void;
  onTransferHere?: () => void;
  onMinimize?: () => void;
  onLeaveDevice?: () => void;
  onEndForAll?: () => void;
  onDisconnect: () => void;
}

const NETWORK_PROFILE_OPTIONS: Array<{
  value: CallNetworkProfile;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  {
    value: 'AUTO',
    label: 'Auto Adaptive (Recommended)',
    shortLabel: 'Auto',
    hint: 'Adapts dynamically with Simulcast + Dynacast',
  },
  {
    value: 'HIGH_HD',
    label: 'High HD (1080p / 30fps)',
    shortLabel: '1080p HD',
    hint: 'Up to 2.5 Mbps clear video & wide stereo',
  },
  {
    value: 'BALANCED',
    label: 'Balanced (720p / 24fps)',
    shortLabel: '720p',
    hint: 'Up to 1.2 Mbps smooth daily video',
  },
  {
    value: 'LOW_BANDWIDTH',
    label: 'Low Bandwidth Safe (240p / 15fps)',
    shortLabel: '240p Safe',
    hint: '220 kbps video + RED/DTX audio recovery',
  },
  {
    value: 'AUDIO_ONLY',
    label: 'Audio Priority (No Video)',
    shortLabel: 'Audio Only',
    hint: 'Minimal data usage with Opus DTX/RED',
  },
];

function buildAdaptiveRoomOptions(profile: CallNetworkProfile): RoomOptions {
  if (profile === 'HIGH_HD') {
    return {
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      videoCaptureDefaults: {
        resolution: VideoPresets.h1080.resolution,
      },
      publishDefaults: {
        simulcast: true,
        videoEncoding: { maxBitrate: 2_500_000, maxFramerate: 30 },
        videoSimulcastLayers: [VideoPresets.h540, VideoPresets.h180],
        audioPreset: AudioPresets.music,
        dtx: true,
        red: true,
        degradationPreference: 'balanced',
      },
    };
  }

  if (profile === 'LOW_BANDWIDTH') {
    return {
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      videoCaptureDefaults: {
        resolution: { width: 426, height: 240, frameRate: 15 },
      },
      publishDefaults: {
        simulcast: true,
        videoEncoding: { maxBitrate: 220_000, maxFramerate: 15 },
        videoSimulcastLayers: [VideoPresets.h180],
        audioPreset: AudioPresets.speech,
        dtx: true,
        red: true,
        degradationPreference: 'maintain-framerate',
      },
    };
  }

  if (profile === 'AUDIO_ONLY') {
    return {
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      publishDefaults: {
        simulcast: false,
        audioPreset: AudioPresets.speech,
        dtx: true,
        red: true,
      },
    };
  }

  // AUTO or BALANCED (Simulcast + Dynacast)
  return {
    adaptiveStream: true,
    dynacast: true,
    audioCaptureDefaults: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    videoCaptureDefaults: {
      resolution: VideoPresets.h720.resolution,
    },
    publishDefaults: {
      simulcast: true,
      videoEncoding: { maxBitrate: 1_200_000, maxFramerate: 24 },
      videoSimulcastLayers: [VideoPresets.h360, VideoPresets.h180],
      audioPreset: AudioPresets.speech,
      dtx: true,
      red: true,
      degradationPreference: 'maintain-framerate',
    },
  };
}

function getInitials(name?: string) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function AdaptiveCallStage({
  callTitle,
  mode,
  networkProfile,
  onSelectNetworkProfile,
  isOnHold,
  activeCalls = [],
  currentSessionId,
  onSwitchCall,
  onToggleHold,
  onMinimize,
  onLeaveDevice,
  onEndForAll,
}: {
  callTitle: string;
  mode: CallMode;
  networkProfile: CallNetworkProfile;
  onSelectNetworkProfile: (profile: CallNetworkProfile) => void;
  isOnHold: boolean;
  activeCalls?: ActiveWebCallEntry[];
  currentSessionId?: string;
  onSwitchCall?: (sessionId: string) => void;
  onToggleHold?: () => void;
  onMinimize?: () => void;
  onLeaveDevice: () => void;
  onEndForAll?: () => void;
}) {
  const room = useRoomContext();
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } =
    useLocalParticipant();

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: false },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  const [quality, setQuality] = useState<ConnectionQuality>(ConnectionQuality.Excellent);
  const [swapped, setSwapped] = useState(false);
  const [forceGrid, setForceGrid] = useState(false);
  const [pinnedFeedId, setPinnedFeedId] = useState<string | null>(null);
  const [showParticipantsDrawer, setShowParticipantsDrawer] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagnostics, setDiagnostics] = useState<RtcCallDiagnosticsSnapshot>({
    provider: 'LIVEKIT',
    connectionState: 'connected',
    qualityLabel: 'Excellent',
    rttMs: null,
    jitterMs: null,
    packetLossPct: null,
    bitrateKbps: null,
    fps: null,
    resolution: null,
    candidateType: null,
    updatedAt: 0,
  });
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [activeAudioOutputId, setActiveAudioOutputId] = useState<string>('');
  const poorSamplesRef = useRef(0);
  const prevBytesRef = useRef<{ bytes: number; ts: number } | null>(null);
  const rtcAdapter = useMemo(() => createRtcProviderAdapter('LIVEKIT'), []);
  const prevHoldRef = useRef(isOnHold);

  // Reflect hold / resume state into local mic/cam hardware immediately without tearing down room
  useEffect(() => {
    if (!localParticipant) return;
    const wasOnHold = prevHoldRef.current;
    prevHoldRef.current = isOnHold;

    if (isOnHold) {
      void localParticipant.setMicrophoneEnabled(false).catch(() => null);
      void localParticipant.setCameraEnabled(false).catch(() => null);
    } else if (wasOnHold && !isOnHold) {
      void localParticipant.setMicrophoneEnabled(true).catch(() => null);
      if (networkProfile !== 'AUDIO_ONLY') {
        void localParticipant.setCameraEnabled(true).catch(() => null);
      }
    }
  }, [isOnHold, localParticipant, networkProfile]);

  // Apply AUDIO_ONLY camera cut smoothly without disconnecting room
  useEffect(() => {
    if (!localParticipant || isOnHold) return;
    if (networkProfile === 'AUDIO_ONLY' && isCameraEnabled) {
      void localParticipant.setCameraEnabled(false).catch(() => null);
    }
  }, [networkProfile, localParticipant, isOnHold, isCameraEnabled]);

  // Enumerate hardware audio output devices where supported
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    const loadOutputs = async () => {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        setAudioOutputs(list.filter((d) => d.kind === 'audiooutput'));
      } catch {
        // Ignore browser permission restrictions before call connect
      }
    };
    void loadOutputs();
  }, [participants.length]);

  // Monitor real-time connection quality, reconnection events & automatic step-down
  useEffect(() => {
    const onQualityChanged = (q: ConnectionQuality, participant: { identity: string }) => {
      if (participant.identity === localParticipant.identity) {
        setQuality(q);
        if (q === ConnectionQuality.Poor && networkProfile === 'AUTO') {
          poorSamplesRef.current += 1;
          if (poorSamplesRef.current >= 3) {
            onSelectNetworkProfile('LOW_BANDWIDTH');
            poorSamplesRef.current = 0;
          }
        } else {
          poorSamplesRef.current = 0;
        }
      }
    };
    const onReconnecting = () => setIsReconnecting(true);
    const onReconnected = () => setIsReconnecting(false);
    room.on(RoomEvent.ConnectionQualityChanged, onQualityChanged);
    room.on(RoomEvent.Reconnecting, onReconnecting);
    room.on(RoomEvent.Reconnected, onReconnected);
    return () => {
      room.off(RoomEvent.ConnectionQualityChanged, onQualityChanged);
      room.off(RoomEvent.Reconnecting, onReconnecting);
      room.off(RoomEvent.Reconnected, onReconnected);
    };
  }, [room, localParticipant.identity, networkProfile, onSelectNetworkProfile]);

  // Poll WebRTC getStats() for live RTT, Jitter, Packet Loss, Bitrate, FPS, Resolution
  useEffect(() => {
    let active = true;
    const pollStats = async () => {
      if (!active || !localParticipant) return;
      try {
        const videoPub = localParticipant.getTrackPublication(Track.Source.Camera);
        const audioPub = localParticipant.getTrackPublication(Track.Source.Microphone);
        const statsReport =
          (await videoPub?.track?.getRTCStatsReport?.()) ||
          (await audioPub?.track?.getRTCStatsReport?.());
        if (!statsReport) return;

        let rttMs: number | null = null;
        let jitterMs: number | null = null;
        let packetLossPct: number | null = null;
        let fps: number | null = null;
        let resolution: string | null = null;
        let bitrateKbps: number | null = null;
        let candidateType: string | null = null;
        let totalBytes = 0;

        statsReport.forEach((rawStat: unknown) => {
          const stat = rawStat as {
            type?: string;
            state?: string;
            currentRoundTripTime?: number;
            roundTripTime?: number;
            jitter?: number;
            fractionLost?: number;
            bytesSent?: number;
            kind?: string;
            framesPerSecond?: number;
            frameWidth?: number;
            frameHeight?: number;
            candidateType?: string;
          };
          if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
            if (typeof stat.currentRoundTripTime === 'number') {
              rttMs = Math.round(stat.currentRoundTripTime * 1000);
            }
          } else if (stat.type === 'remote-inbound-rtp') {
            if (typeof stat.roundTripTime === 'number' && rttMs === null) {
              rttMs = Math.round(stat.roundTripTime * 1000);
            }
            if (typeof stat.jitter === 'number') {
              jitterMs = Math.round(stat.jitter * 1000);
            }
            if (typeof stat.fractionLost === 'number') {
              packetLossPct = Number((stat.fractionLost * 100).toFixed(1));
            }
          } else if (stat.type === 'outbound-rtp') {
            if (typeof stat.bytesSent === 'number') totalBytes += stat.bytesSent;
            if (stat.kind === 'video') {
              if (typeof stat.framesPerSecond === 'number') fps = Math.round(stat.framesPerSecond);
              if (stat.frameWidth && stat.frameHeight) {
                resolution = `${stat.frameWidth}x${stat.frameHeight}`;
              }
            }
          } else if (stat.type === 'local-candidate' && stat.candidateType) {
            candidateType = String(stat.candidateType);
          }
        });

        const now = Date.now();
        if (prevBytesRef.current && totalBytes >= prevBytesRef.current.bytes) {
          const dtSec = Math.max(0.5, (now - prevBytesRef.current.ts) / 1000);
          bitrateKbps = Math.round(((totalBytes - prevBytesRef.current.bytes) * 8) / dtSec / 1000);
        }
        prevBytesRef.current = { bytes: totalBytes, ts: now };

        if (!active) return;
        setDiagnostics({
          provider: rtcAdapter.kind,
          connectionState: String(room.state),
          qualityLabel: classifyDiagnosticsQuality({
            rttMs,
            packetLossPct,
            isReconnecting,
          }),
          rttMs,
          jitterMs,
          packetLossPct,
          bitrateKbps,
          fps,
          resolution,
          candidateType,
          updatedAt: now,
        });
      } catch {
        // Ignore transient WebRTC stats read failures
      }
    };

    const timer = window.setInterval(() => void pollStats(), 2500);
    void pollStats();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [localParticipant, room, isReconnecting, rtcAdapter]);

  interface WebCallFeed {
    id: string;
    participantSid: string;
    participantIdentity: string;
    displayName: string;
    label: string;
    isScreenShare: boolean;
    isLocal: boolean;
    isMicEnabled: boolean;
    isCamEnabled: boolean;
    isSpeaking: boolean;
    trackRef?: TrackReference;
  }

  const allFeeds: WebCallFeed[] = useMemo(() => {
    const screenFeeds: WebCallFeed[] = [];
    const cameraFeeds: WebCallFeed[] = [];

    for (const p of participants) {
      const isLocal = p.identity === localParticipant.identity;
      const pKey = p.sid || p.identity;
      const displayName = p.name?.trim() || (isLocal ? 'You' : p.identity || 'Campus Member');

      // 1. Collect EVERY active screen share from this participant
      const pScreens = tracks.filter(
        (t): t is TrackReference =>
          isTrackReference(t) &&
          (t.participant.sid === p.sid || t.participant.identity === p.identity) &&
          t.source === Track.Source.ScreenShare &&
          !t.publication.isMuted,
      );
      for (const scr of pScreens) {
        screenFeeds.push({
          id: `${pKey}::screen::${scr.publication.trackSid || scr.source}`,
          participantSid: pKey,
          participantIdentity: p.identity,
          displayName,
          label: isLocal ? 'Your Screen' : `${displayName}'s Screen`,
          isScreenShare: true,
          isLocal,
          isMicEnabled: p.isMicrophoneEnabled,
          isCamEnabled: true,
          isSpeaking: p.isSpeaking,
          trackRef: scr,
        });
      }

      // 2. Collect Camera tile for EVERY participant (shows avatar if camera is muted/off)
      const pCam = tracks.find(
        (t): t is TrackReference =>
          isTrackReference(t) &&
          (t.participant.sid === p.sid || t.participant.identity === p.identity) &&
          t.source === Track.Source.Camera &&
          !t.publication.isMuted,
      );
      cameraFeeds.push({
        id: `${pKey}::cam`,
        participantSid: pKey,
        participantIdentity: p.identity,
        displayName,
        label: isLocal ? `${displayName} (You)` : displayName,
        isScreenShare: false,
        isLocal,
        isMicEnabled: p.isMicrophoneEnabled,
        isCamEnabled: Boolean(pCam),
        isSpeaking: p.isSpeaking,
        trackRef: pCam,
      });
    }

    return [
      ...screenFeeds.filter((f) => !f.isLocal),
      ...screenFeeds.filter((f) => f.isLocal),
      ...cameraFeeds.filter((f) => !f.isLocal),
      ...cameraFeeds.filter((f) => f.isLocal),
    ];
  }, [participants, tracks, localParticipant.identity]);

  const activeScreenShareCount = allFeeds.filter((f) => f.isScreenShare).length;
  const hasAnyScreenShare = activeScreenShareCount > 0;
  const showGrid =
    forceGrid || (mode !== 'DIRECT_ONE_TO_ONE' && !hasAnyScreenShare && !pinnedFeedId && allFeeds.length > 1);

  const remoteParticipant = participants.find(
    (p) => p.identity !== localParticipant.identity,
  );

  const spotlightFeed = useMemo(() => {
    if (allFeeds.length === 0) return undefined;
    if (pinnedFeedId) {
      const match = allFeeds.find((f) => f.id === pinnedFeedId);
      if (match) return match;
    }
    if (!hasAnyScreenShare && swapped && allFeeds.length <= 2) {
      const localCam = allFeeds.find((f) => f.isLocal);
      if (localCam) return localCam;
    }
    return (
      allFeeds.find((f) => f.isScreenShare && !f.isLocal) ||
      allFeeds.find((f) => f.isScreenShare) ||
      allFeeds.find((f) => !f.isLocal && Boolean(f.trackRef)) ||
      allFeeds.find((f) => !f.isLocal) ||
      allFeeds[0]
    );
  }, [allFeeds, pinnedFeedId, hasAnyScreenShare, swapped]);

  const secondaryPipFeed =
    !hasAnyScreenShare && allFeeds.length <= 2 && spotlightFeed
      ? allFeeds.find((f) => f.id !== spotlightFeed.id)
      : undefined;

  const qualityBadge =
    quality === ConnectionQuality.Excellent
      ? { label: 'HD Signal', color: 'text-emerald-400', bg: 'bg-emerald-500/15' }
      : quality === ConnectionQuality.Good
        ? { label: 'Good Signal', color: 'text-teal-300', bg: 'bg-teal-500/15' }
        : { label: 'Weak Network', color: 'text-amber-300', bg: 'bg-amber-500/20' };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950 text-white">
      {/* Top Adaptive Telemetry & Multi-Call Switcher Bar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 px-3 py-2 backdrop-blur-md sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="max-w-44 truncate text-xs font-bold sm:text-sm">
              {callTitle}
            </span>
          </div>

          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#D9FDD3]">
            {mode === 'DIRECT_ONE_TO_ONE' ? '1-on-1 Cinema' : `Group (${participants.length})`}
          </span>

          <button
            type="button"
            onClick={() => setShowParticipantsDrawer((v) => !v)}
            title="Show participants and shared screens in this session"
            aria-label={`Session participants (${participants.length})`}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
              showParticipantsDrawer || hasAnyScreenShare
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Users className="h-3 w-3" />
            <span>{participants.length} in session</span>
            {hasAnyScreenShare && (
              <span className="rounded bg-emerald-500 px-1 py-0.2 text-[9px] font-bold text-slate-950">
                {activeScreenShareCount} screen{activeScreenShareCount === 1 ? '' : 's'}
              </span>
            )}
          </button>

          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${qualityBadge.bg} ${qualityBadge.color}`}
          >
            <Signal className="h-3 w-3" />
            <span>{qualityBadge.label}</span>
          </span>

          {quality === ConnectionQuality.Poor &&
            networkProfile !== 'LOW_BANDWIDTH' &&
            networkProfile !== 'AUDIO_ONLY' && (
              <button
                type="button"
                onClick={() => onSelectNetworkProfile('LOW_BANDWIDTH')}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
              >
                <Wifi className="h-3 w-3" />
                <span>Switch to Low Data Mode</span>
              </button>
            )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Simultaneous multi-call tabs */}
          {activeCalls.length > 1 && onSwitchCall && (
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-0.5">
              {activeCalls.map((call) => {
                const active = call.sessionId === currentSessionId;
                return (
                  <button
                    key={call.sessionId}
                    type="button"
                    onClick={() => onSwitchCall(call.sessionId)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      active
                        ? 'bg-[#008069] text-white'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {call.title} {call.isOnHold && !active ? '(Hold)' : ''}
                  </button>
                );
              })}
            </div>
          )}

          {/* Audio Output Device Selector (Desktop/Web) */}
          {audioOutputs.length > 0 && (
            <label className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-800 px-2 py-1 text-[11px] text-slate-100">
              <Volume2 className="h-3 w-3 text-[#00A884]" />
              <select
                aria-label="Audio output device"
                value={activeAudioOutputId}
                onChange={async (e) => {
                  const id = e.target.value;
                  setActiveAudioOutputId(id);
                  await room.switchActiveDevice('audiooutput', id).catch(() => null);
                }}
                className="bg-transparent text-[11px] outline-none max-w-28"
              >
                <option value="">Default Speaker</option>
                {audioOutputs.map((dev, i) => (
                  <option key={dev.deviceId || i} value={dev.deviceId} className="bg-slate-900">
                    {dev.label || `Speaker ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Call Diagnostics Toggle */}
          <button
            type="button"
            onClick={() => setShowDiagnostics((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
              showDiagnostics
                ? 'border-[#D4FF52] bg-[#D4FF52]/15 text-[#D4FF52]'
                : 'border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Activity className="h-3 w-3" />
            <span className="hidden sm:inline">Stats</span>
          </button>

          {/* Bandwidth Quality Selector */}
          <label className="sr-only" htmlFor="circle-call-network-profile">
            Call Network Quality
          </label>
          <select
            id="circle-call-network-profile"
            value={networkProfile}
            onChange={(e) => onSelectNetworkProfile(e.target.value as CallNetworkProfile)}
            className="rounded-lg border border-white/15 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-100 outline-none focus:border-[#00A884]"
          >
            {NETWORK_PROFILE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setForceGrid((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10"
          >
            {showGrid ? <Columns2 className="h-3 w-3" /> : <LayoutGrid className="h-3 w-3" />}
            <span>{showGrid ? 'Stage' : 'Grid'}</span>
          </button>

          {onToggleHold && (
            <button
              type="button"
              onClick={onToggleHold}
              title={isOnHold ? 'Resume call' : 'Put call on hold'}
              aria-label={isOnHold ? 'Resume call' : 'Put call on hold'}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                isOnHold
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-white/15 text-slate-200 hover:bg-white/10'
              }`}
            >
              {isOnHold ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span className="hidden sm:inline">{isOnHold ? 'Resume' : 'Hold'}</span>
            </button>
          )}

          {onMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              title="Minimize to corner"
              aria-label="Minimize call"
              className="rounded-lg border border-white/15 p-1.5 text-slate-200 hover:bg-white/10"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onLeaveDevice}
            title="Leave call on this device"
            className="rounded-lg bg-rose-600/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-600"
          >
            Leave
          </button>

          {onEndForAll && (
            <button
              type="button"
              onClick={onEndForAll}
              title="End call for everyone"
              className="rounded-lg border border-rose-400/40 bg-rose-950/60 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-900"
            >
              End All
            </button>
          )}
        </div>
      </div>

      {/* Reconnecting Network Banner */}
      {isReconnecting && (
        <div className="z-20 flex items-center justify-between bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white">
          <span>Connection unstable — reconnecting LiveKit ICE stream smoothly...</span>
          <button
            type="button"
            onClick={() => onSelectNetworkProfile('LOW_BANDWIDTH')}
            className="rounded-md bg-slate-950/70 px-2.5 py-0.5 text-[11px]"
          >
            Drop to 240p Safe
          </button>
        </div>
      )}

      {/* Live WebRTC Call Diagnostics Overlay */}
      {showDiagnostics && (
        <div className="z-20 border-b border-white/10 bg-slate-900/95 px-4 py-2 text-[11px] text-slate-200 flex flex-wrap items-center gap-4">
          <span className="font-semibold text-[#D4FF52]">
            {diagnostics.provider} · {diagnostics.qualityLabel}
          </span>
          <span>RTT: {diagnostics.rttMs !== null ? `${diagnostics.rttMs} ms` : '—'}</span>
          <span>Jitter: {diagnostics.jitterMs !== null ? `${diagnostics.jitterMs} ms` : '—'}</span>
          <span>Packet Loss: {diagnostics.packetLossPct !== null ? `${diagnostics.packetLossPct}%` : '0%'}</span>
          <span>Bitrate: {diagnostics.bitrateKbps !== null ? `${diagnostics.bitrateKbps} kbps` : '—'}</span>
          <span>FPS: {diagnostics.fps !== null ? `${diagnostics.fps}` : '—'}</span>
          <span>Res: {diagnostics.resolution || 'Adaptive'}</span>
          <span>ICE: {diagnostics.candidateType || 'Auto'}</span>
          <span className="text-emerald-300">AEC/NS/AGC Active</span>
        </div>
      )}

      {/* On-Hold Overlay Banner */}
      {isOnHold && (
        <div className="z-20 flex items-center justify-between bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950">
          <span>This call is currently on hold (microphone &amp; camera paused).</span>
          {onToggleHold && (
            <button
              type="button"
              onClick={onToggleHold}
              className="rounded-md bg-slate-950 px-2.5 py-0.5 text-[11px] text-white"
            >
              Resume Call
            </button>
          )}
        </div>
      )}

      {/* Participants & Shared Screens Slide-Over Drawer */}
      {showParticipantsDrawer && (
        <div className="absolute right-3 top-14 z-30 w-80 max-w-[calc(100%-1.5rem)] rounded-2xl border border-white/15 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">
                In This Session ({participants.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowParticipantsDrawer(false)}
              aria-label="Close participants drawer"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {participants.map((p) => {
              const isLocal = p.identity === localParticipant.identity;
              const pKey = p.sid || p.identity;
              const name = p.name?.trim() || (isLocal ? 'You' : p.identity || 'Member');
              const screenFeed = allFeeds.find(
                (f) => f.participantSid === pKey && f.isScreenShare,
              );
              const camFeed = allFeeds.find(
                (f) => f.participantSid === pKey && !f.isScreenShare,
              );
              return (
                <div
                  key={pKey}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                    p.isSpeaking
                      ? 'border-emerald-400/60 bg-emerald-500/10'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#008069] text-xs font-bold text-white">
                      {getInitials(name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {isLocal ? `${name} (You)` : name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                        <span className={p.isMicrophoneEnabled ? 'text-emerald-300' : 'text-rose-400'}>
                          {p.isMicrophoneEnabled ? 'Mic On' : 'Muted'}
                        </span>
                        <span>·</span>
                        <span>{camFeed?.isCamEnabled ? 'Cam On' : 'Cam Off'}</span>
                        {screenFeed && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-emerald-300">Sharing</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {screenFeed && (
                      <button
                        type="button"
                        onClick={() => {
                          setPinnedFeedId(screenFeed.id);
                          setForceGrid(false);
                          setShowParticipantsDrawer(false);
                        }}
                        className="rounded-lg bg-emerald-500 px-2 py-1 text-[10px] font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        Screen
                      </button>
                    )}
                    {camFeed && (
                      <button
                        type="button"
                        onClick={() => {
                          setPinnedFeedId(camFeed.id);
                          setForceGrid(false);
                          setShowParticipantsDrawer(false);
                        }}
                        className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Cam
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stage Area: Unified Spotlight + Multi-Feed Filmstrip OR Responsive Grid */}
      <div className="relative flex min-h-0 flex-1 flex-col bg-slate-950 p-3 sm:p-4">
        {showGrid ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {allFeeds.map((feed) => (
              <button
                key={feed.id}
                type="button"
                onClick={() => {
                  setPinnedFeedId(feed.id);
                  setForceGrid(false);
                }}
                className={`group relative flex min-h-44 items-center justify-center overflow-hidden rounded-2xl border bg-[#0F171E] text-left transition hover:border-emerald-400/70 ${
                  feed.isScreenShare
                    ? 'border-emerald-500/60'
                    : feed.isSpeaking
                      ? 'border-[#D4FF52]'
                      : 'border-white/10'
                }`}
              >
                {feed.trackRef ? (
                  <VideoTrack
                    trackRef={feed.trackRef}
                    className={`h-full w-full ${feed.isScreenShare ? 'object-contain bg-black' : 'object-cover'}`}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#008069] text-xl font-bold text-white">
                      {getInitials(feed.displayName)}
                    </div>
                    <span className="text-xs text-slate-300">Camera off</span>
                  </div>
                )}
                {feed.isScreenShare && (
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    SCREEN SHARE
                  </span>
                )}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 truncate rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {feed.isMicEnabled ? (
                      <Mic className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <MicOff className="h-3 w-3 text-rose-400" />
                    )}
                    <span className="truncate">{feed.label}</span>
                  </span>
                  <span className="rounded-lg bg-slate-950/75 px-2 py-1 text-[10px] font-medium text-emerald-300 opacity-0 transition group-hover:opacity-100">
                    Spotlight
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5">
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-linear-to-br from-[#0B141A] via-[#111B21] to-[#0B141A]">
              {spotlightFeed?.trackRef ? (
                <VideoTrack
                  trackRef={spotlightFeed.trackRef}
                  className={`h-full w-full ${spotlightFeed.isScreenShare ? 'object-contain bg-black' : 'object-cover'}`}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#008069] text-3xl font-bold text-white shadow-xl ring-4 ring-white/10 dark:bg-[#00A884]">
                    {getInitials(
                      spotlightFeed?.displayName || remoteParticipant?.name || callTitle,
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {spotlightFeed?.isLocal
                      ? 'Your camera is off'
                      : remoteParticipant
                        ? `${spotlightFeed?.displayName || remoteParticipant.name} · Audio active`
                        : `Waiting for ${callTitle} to join…`}
                  </p>
                </div>
              )}

              {spotlightFeed && (
                <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                    {spotlightFeed.isScreenShare ? (
                      <Monitor className="h-3.5 w-3.5 text-emerald-400" />
                    ) : spotlightFeed.isMicEnabled ? (
                      <Mic className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <MicOff className="h-3.5 w-3.5 text-rose-400" />
                    )}
                    <span>{spotlightFeed.label}</span>
                  </span>
                  {pinnedFeedId && (
                    <button
                      type="button"
                      onClick={() => setPinnedFeedId(null)}
                      className="rounded-full border border-white/20 bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-slate-900"
                    >
                      Auto
                    </button>
                  )}
                </div>
              )}

              {/* Swappable Self PiP Window in simple 2-party 1-on-1 calls */}
              {secondaryPipFeed && (
                <button
                  type="button"
                  onClick={() => {
                    setPinnedFeedId(null);
                    setSwapped((v) => !v);
                  }}
                  title="Swap main and PiP view"
                  aria-label="Swap 1-on-1 video view"
                  className="group absolute bottom-4 right-4 z-10 h-28 w-40 overflow-hidden rounded-2xl border-2 border-white/40 bg-slate-900 shadow-2xl transition hover:scale-[1.03] hover:border-[#00A884] sm:h-36 sm:w-52"
                >
                  {secondaryPipFeed.trackRef ? (
                    <VideoTrack
                      trackRef={secondaryPipFeed.trackRef}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-800 text-[11px] font-medium text-slate-300">
                      <span>{secondaryPipFeed.displayName}</span>
                      <span className="text-[10px] text-slate-400">Camera off</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-950/70 px-2 py-1 text-[10px]">
                    <span className="truncate">{secondaryPipFeed.label}</span>
                    <ArrowLeftRight className="h-3 w-3 shrink-0 text-[#00A884]" />
                  </div>
                </button>
              )}
            </div>

            {/* Horizontal Multi-Feed Filmstrip whenever Screen Shares are active or >2 feeds */}
            {(hasAnyScreenShare || allFeeds.length > 2) && (
              <div className="flex h-28 shrink-0 gap-2.5 overflow-x-auto pb-1">
                {allFeeds.map((feed) => {
                  const selected = spotlightFeed?.id === feed.id;
                  return (
                    <button
                      key={feed.id}
                      type="button"
                      onClick={() => setPinnedFeedId(feed.id)}
                      className={`relative h-full shrink-0 overflow-hidden rounded-xl border bg-[#0F171E] transition ${
                        feed.isScreenShare ? 'w-44' : 'w-36'
                      } ${
                        selected
                          ? 'border-2 border-emerald-400 ring-2 ring-emerald-400/25'
                          : feed.isSpeaking
                            ? 'border-[#D4FF52]'
                            : 'border-white/15 hover:border-white/40'
                      }`}
                    >
                      {feed.trackRef ? (
                        <VideoTrack
                          trackRef={feed.trackRef}
                          className={`h-full w-full ${feed.isScreenShare ? 'object-contain bg-black' : 'object-cover'}`}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#008069] text-xs font-bold text-white">
                            {getInitials(feed.displayName)}
                          </div>
                        </div>
                      )}
                      {feed.isScreenShare && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
                          SCREEN
                        </span>
                      )}
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {feed.isMicEnabled ? (
                          <Mic className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
                        ) : (
                          <MicOff className="h-2.5 w-2.5 shrink-0 text-rose-400" />
                        )}
                        <span className="truncate">{feed.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Unified Bottom Control Dock */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
            aria-label={isMicrophoneEnabled ? 'Mute microphone' : 'Unmute microphone'}
            className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
              isMicrophoneEnabled
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {isMicrophoneEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => void localParticipant.setCameraEnabled(!isCameraEnabled)}
            aria-label={isCameraEnabled ? 'Turn off camera' : 'Turn on camera'}
            className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
              isCameraEnabled
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {isCameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => void localParticipant.setScreenShareEnabled(!isScreenShareEnabled)}
            aria-label={isScreenShareEnabled ? 'Stop screen share' : 'Share screen'}
            className={`flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold transition ${
              isScreenShareEnabled
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-white hover:bg-slate-700'
            }`}
          >
            <Monitor className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isScreenShareEnabled ? 'Stop screen share' : 'Share screen'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowParticipantsDrawer((v) => !v)}
            aria-label="Toggle participants list"
            className={`flex h-11 items-center gap-1.5 rounded-2xl px-3.5 text-xs font-semibold transition ${
              showParticipantsDrawer
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-white hover:bg-slate-700'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>{participants.length}</span>
          </button>

          <button
            type="button"
            onClick={onLeaveDevice}
            aria-label="Leave call"
            className="flex h-11 items-center gap-2 rounded-2xl bg-rose-600 px-5 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function LiveKitVideoCall({
  roomName,
  channelId,
  sessionId,
  callTitle = 'Campus Call',
  mode = 'GROUP_CALL',
  isVideo = true,
  initialNetworkProfile = 'AUTO',
  isOnHold = false,
  activeCalls = [],
  currentUser,
  onSwitchCall,
  onToggleHold,
  onChangeNetworkProfile,
  onTransferHere,
  onMinimize,
  onLeaveDevice,
  onEndForAll,
  onDisconnect,
}: LiveKitVideoCallProps) {
  const [token, setToken] = useState<string>('');
  const [serverUrl, setServerUrl] = useState<string>(
    process.env.NEXT_PUBLIC_LIVEKIT_URL ||
      'wss://northstar-workspace-1d4bpd9g.livekit.cloud',
  );
  const [tokenError, setTokenError] = useState(false);
  const [mediaPermissionBlocked, setMediaPermissionBlocked] = useState(false);
  const [localNetworkProfile, setLocalNetworkProfile] = useState<CallNetworkProfile>(
    initialNetworkProfile,
  );
  const networkProfile = onChangeNetworkProfile
    ? initialNetworkProfile
    : localNetworkProfile;
  const initialProfileRef = useRef<CallNetworkProfile>(initialNetworkProfile);
  const [retryNonce, setRetryNonce] = useState(0);

  const deviceKey = useMemo(() => getOrCreateWebDeviceKey(), []);
  const roomOptions = useMemo(
    () => buildAdaptiveRoomOptions(networkProfile),
    [networkProfile],
  );
  const canEnableVideo = isVideo && networkProfile !== 'AUDIO_ONLY' && !mediaPermissionBlocked;

  useEffect(() => {
    let isMounted = true;

    async function initCall() {
      setTokenError(false);
      setToken('');

      const targetLookupId = channelId || sessionId;
      try {
        // Prefer Circle Phase 2 adaptive cross-device call token endpoint
        if (targetLookupId) {
          const res = await circleApi.getCallToken(targetLookupId, {
            deviceKey,
            platform: 'WEB',
            networkProfile: initialProfileRef.current,
          });
          if (isMounted && res?.token) {
            if (res.serverUrl) setServerUrl(res.serverUrl);
            setToken(res.token);
            return;
          }
        }
      } catch {
        // Fall through cleanly to legacy token endpoint if needed
      }

      const fallbackIdentity = currentUser?.id
        ? `${currentUser.id}::${deviceKey}`
        : deviceKey;
      const username =
        currentUser?.fullName ||
        currentUser?.email?.split('@')[0] ||
        'Campus Member';

      try {
        const { data: res } = await axiosInstance.get<{ token: string }>(
          '/chat/livekit/token',
          {
            params: {
              room: roomName,
              userId: currentUser?.id || fallbackIdentity,
              deviceKey,
              username,
            },
          },
        );

        if (isMounted) {
          if (res?.token) {
            setToken(res.token);
          } else {
            setTokenError(true);
          }
        }
      } catch (err) {
        console.error('Failed to obtain LiveKit token:', err);
        if (isMounted) setTokenError(true);
      }
    }

    initCall();

    return () => {
      isMounted = false;
    };
  }, [
    roomName,
    channelId,
    sessionId,
    deviceKey,
    currentUser?.id,
    currentUser?.fullName,
    currentUser?.email,
    retryNonce,
  ]);

  const handleSelectProfile = (next: CallNetworkProfile) => {
    setLocalNetworkProfile(next);
    onChangeNetworkProfile?.(next);
  };

  if (tokenError) {
    return (
      <div className="flex h-full min-h-64 w-full items-center justify-center rounded-3xl border border-rose-100 bg-[#FAF9F6] p-6">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <span className="text-2xl font-bold">!</span>
          </div>
          <h3 className="font-semibold text-[#111B21]">Unable to connect to the call</h3>
          <p className="mt-2 text-sm text-[#54656F]">
            We couldn’t obtain the media connection token. Please try joining the call again.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="cursor-pointer rounded-xl bg-[#008069] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#017561]"
            >
              Try again
            </button>
            {onTransferHere && (
              <button
                type="button"
                onClick={onTransferHere}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DFDBD2] px-3 py-2 text-xs font-medium text-[#3B4A54] hover:bg-[#F0F2F5]"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Transfer here</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex h-full min-h-64 w-full items-center justify-center overflow-hidden rounded-3xl border border-[#DFDBD2] bg-[#FAF9F6] p-6 dark:border-[#2A3942] dark:bg-[#111B21]">
        <div className="text-center">
          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#008069] text-white shadow-lg dark:bg-[#00A884] dark:text-[#0B141A]">
            <span className="absolute inset-0 animate-ping rounded-2xl bg-[#00A884]/25" />
            <Video className="relative h-7 w-7" />
          </div>

          <h3 className="font-semibold text-[#111B21] dark:text-[#E9EDEF]">Connecting {callTitle}</h3>
          <p className="mt-2 text-xs text-[#54656F] dark:text-[#8696A0]">
            Negotiating adaptive LiveKit profile ({networkProfile})…
          </p>
        </div>
      </div>
    );
  }

  const leaveHandler = onLeaveDevice || onDisconnect;

  return (
    <div className="relative h-full min-h-64 w-full overflow-hidden rounded-3xl border border-[#2A3942] bg-[#0B141A] shadow-xl">
      {mediaPermissionBlocked && (
        <div className="absolute inset-x-3 top-14 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-950/90 px-3 py-2 text-xs text-amber-100 shadow-lg">
          <span>
            Mic/camera access blocked — connected in listen-only mode. Allow permissions in your browser and tap Retry.
          </span>
          <button
            type="button"
            onClick={() => {
              setMediaPermissionBlocked(false);
              setRetryNonce((n) => n + 1);
            }}
            className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
          >
            Retry Mic/Cam
          </button>
        </div>
      )}
      <LiveKitRoom
        video={canEnableVideo && !isOnHold}
        audio={!isOnHold && !mediaPermissionBlocked}
        token={token}
        serverUrl={serverUrl}
        connect={true}
        options={roomOptions}
        onError={(err) => {
          if (
            err.name === 'NotReadableError' ||
            err.name === 'NotAllowedError' ||
            err.name === 'PermissionDeniedError' ||
            err.name === 'NotFoundError' ||
            err.name === 'OverconstrainedError' ||
            err.message?.includes('Device in use') ||
            err.message?.includes('Permission denied') ||
            err.message?.includes('NotAllowedError') ||
            err.message?.includes('Client initiated disconnect')
          ) {
            console.warn(
              '[LiveKit] Media permission denied or hardware busy. Connected in listen-only mode.',
            );
            setMediaPermissionBlocked(true);
            return;
          }
          console.error('[LiveKit Room Error]', err);
          setTokenError(true);
        }}
        onDisconnected={() => {
          if (!tokenError) {
            onDisconnect();
          }
        }}
        data-lk-theme="default"
        style={{ height: '100%' }}
      >
        <AdaptiveCallStage
          callTitle={callTitle}
          mode={mode}
          networkProfile={networkProfile}
          onSelectNetworkProfile={handleSelectProfile}
          isOnHold={isOnHold}
          activeCalls={activeCalls}
          currentSessionId={sessionId}
          onSwitchCall={onSwitchCall}
          onToggleHold={onToggleHold}
          onMinimize={onMinimize}
          onLeaveDevice={leaveHandler}
          onEndForAll={onEndForAll}
        />
        {!isOnHold && <RoomAudioRenderer />}
      </LiveKitRoom>
    </div>
  );
}
