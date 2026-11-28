import { describe, it, expect } from 'vitest';
import {
  formatReplyPayload,
  isAudioAttachment,
  parseReplyPayload,
} from '@/features/chat/utils/messageFormat';

describe('Chat message reply & media formatting helpers', () => {
  it('encodes and parses WhatsApp-style quoted replies cleanly', () => {
    const encoded = formatReplyPayload(
      'Rohan',
      'Can we meet in Lab 2 at 4 PM?',
      'Yes, I will be there!',
    );
    const parsed = parseReplyPayload(encoded);
    expect(parsed.replySender).toBe('Rohan');
    expect(parsed.replySnippet).toBe('Can we meet in Lab 2 at 4 PM?');
    expect(parsed.body).toBe('Yes, I will be there!');
  });

  it('passes through regular messages and detects audio voice notes', () => {
    expect(parseReplyPayload('Plain message')).toEqual({ body: 'Plain message' });
    expect(isAudioAttachment('AUDIO', 'voice-note.webm')).toBe(true);
    expect(isAudioAttachment('DOCUMENT', 'voice-123.ogg')).toBe(true);
    expect(isAudioAttachment('IMAGE', 'photo.png')).toBe(false);
  });
});
