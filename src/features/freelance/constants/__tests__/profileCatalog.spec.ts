import { describe, expect, it } from 'vitest';
import {
  BANNER_PRESET_OPTIONS,
  SOCIAL_PLATFORM_OPTIONS,
  isValidExternalProfileUrl,
  sanitizeExternalProfileUrl,
} from '../profileCatalog';
import { isPlaceholderDeliverableUrl } from '../../ui/northstar/DeliverableMediaGallery';
import {
  classifyDiagnosticsQuality,
  createRtcProviderAdapter,
} from '@/lib/rtc/rtc-provider';

describe('Northstar Web Profile Catalog, External Link Safety & RTC Diagnostics', () => {
  it('includes 24+ social platforms and studio banner presets', () => {
    expect(SOCIAL_PLATFORM_OPTIONS.length).toBeGreaterThanOrEqual(24);
    expect(BANNER_PRESET_OPTIONS.length).toBeGreaterThanOrEqual(6);
  });

  it('guards against broken example/placeholder URLs and unsafe protocols', () => {
    expect(isValidExternalProfileUrl('https://github.com/northstar')).toBe(true);
    expect(isValidExternalProfileUrl('/api/chat/files/avatar.png')).toBe(true);
    expect(isValidExternalProfileUrl('javascript:alert(1)')).toBe(false);
    expect(isValidExternalProfileUrl('https://example.com/demo')).toBe(false);
    expect(isValidExternalProfileUrl('https://sub.example.org/demo')).toBe(false);
    expect(isValidExternalProfileUrl('https://notexample.com/portfolio')).toBe(true);
    expect(sanitizeExternalProfileUrl('https://github.com/northstar')).toBe(
      'https://github.com/northstar',
    );
    expect(sanitizeExternalProfileUrl('javascript:alert(1)')).toBeNull();
    expect(isValidExternalProfileUrl('https://drive.google.com/example-service-delivery')).toBe(
      false,
    );
    expect(isPlaceholderDeliverableUrl('https://drive.google.com/example-service-delivery')).toBe(
      true,
    );
    expect(isPlaceholderDeliverableUrl('https://drive.google.com/file/d/123abc/view')).toBe(false);
  });

  it('provides LiveKit & Agora adapters plus diagnostics quality classification', () => {
    const lk = createRtcProviderAdapter('LIVEKIT');
    const ag = createRtcProviderAdapter('AGORA');
    expect(lk.getCapabilities().audioCapture.echoCancellation).toBe(true);
    expect(ag.kind).toBe('AGORA');
    expect(
      classifyDiagnosticsQuality({ rttMs: 42, packetLossPct: 0.1, isReconnecting: false }),
    ).toBe('Excellent');
    expect(
      classifyDiagnosticsQuality({ rttMs: 400, packetLossPct: 6, isReconnecting: false }),
    ).toBe('Weak');
    expect(
      classifyDiagnosticsQuality({ rttMs: 20, packetLossPct: 0, isReconnecting: true }),
    ).toBe('Reconnecting');
  });
});
