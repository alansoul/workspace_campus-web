export type RtcProviderKind = 'LIVEKIT' | 'AGORA';

export interface RtcCallDiagnosticsSnapshot {
  provider: RtcProviderKind;
  connectionState: string;
  qualityLabel: 'Excellent' | 'Good' | 'Weak' | 'Reconnecting';
  rttMs: number | null;
  jitterMs: number | null;
  packetLossPct: number | null;
  bitrateKbps: number | null;
  fps: number | null;
  resolution: string | null;
  candidateType: string | null;
  updatedAt: number;
}

export interface RtcAudioCaptureConfig {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  voiceIsolation?: boolean;
}

export interface AgoraFallbackConfig {
  appId?: string;
  channelName: string;
  token?: string | null;
  uid?: string | number;
  enableDualStream: boolean;
}

export interface RtcProviderCapabilities {
  provider: RtcProviderKind;
  supportsSimulcast: boolean;
  supportsDynacast: boolean;
  supportsScreenShareAudio: boolean;
  supportsHardwareDeviceSwitch: boolean;
  audioCapture: RtcAudioCaptureConfig;
}

export const DEFAULT_RTC_AUDIO_CAPTURE: RtcAudioCaptureConfig = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  voiceIsolation: true,
};

export interface RtcProviderAdapter {
  readonly kind: RtcProviderKind;
  getCapabilities(): RtcProviderCapabilities;
}

export class LiveKitRtcProviderAdapter implements RtcProviderAdapter {
  readonly kind = 'LIVEKIT' as const;
  getCapabilities(): RtcProviderCapabilities {
    return {
      provider: 'LIVEKIT',
      supportsSimulcast: true,
      supportsDynacast: true,
      supportsScreenShareAudio: true,
      supportsHardwareDeviceSwitch: true,
      audioCapture: DEFAULT_RTC_AUDIO_CAPTURE,
    };
  }
}

export class AgoraRtcProviderConfigAdapter implements RtcProviderAdapter {
  readonly kind = 'AGORA' as const;
  getCapabilities(): RtcProviderCapabilities {
    return {
      provider: 'AGORA',
      supportsSimulcast: true,
      supportsDynacast: false,
      supportsScreenShareAudio: true,
      supportsHardwareDeviceSwitch: true,
      audioCapture: DEFAULT_RTC_AUDIO_CAPTURE,
    };
  }
}

export function createRtcProviderAdapter(kind: RtcProviderKind = 'LIVEKIT'): RtcProviderAdapter {
  return kind === 'AGORA' ? new AgoraRtcProviderConfigAdapter() : new LiveKitRtcProviderAdapter();
}

export function classifyDiagnosticsQuality(params: {
  rttMs: number | null;
  packetLossPct: number | null;
  isReconnecting: boolean;
}): RtcCallDiagnosticsSnapshot['qualityLabel'] {
  if (params.isReconnecting) return 'Reconnecting';
  const rtt = params.rttMs ?? 0;
  const loss = params.packetLossPct ?? 0;
  if (loss >= 5 || rtt >= 320) return 'Weak';
  if (loss >= 1.5 || rtt >= 160) return 'Good';
  return 'Excellent';
}
