export interface ParsedReplyMessage {
  replySender?: string;
  replySnippet?: string;
  body: string;
}

const REPLY_PREFIX_RE = /^\[\[reply:([^\]]+)\|([^\]]*)\]\]\n([\s\S]*)$/;

export function formatReplyPayload(
  senderName: string,
  originalSnippet: string,
  body: string,
): string {
  const safeSender = senderName.replace(/[\[\]|]/g, '').trim() || 'Peer';
  const cleanSnippet = originalSnippet
    .replace(/\s+/g, ' ')
    .replace(/[\[\]|]/g, '')
    .trim()
    .slice(0, 90);
  return `[[reply:${safeSender}|${cleanSnippet || 'Attachment'}]]\n${body}`;
}

export function parseReplyPayload(content: string): ParsedReplyMessage {
  if (!content) return { body: '' };
  const match = content.match(REPLY_PREFIX_RE);
  if (!match) {
    return { body: content };
  }
  return {
    replySender: match[1],
    replySnippet: match[2],
    body: match[3],
  };
}

export function isAudioAttachment(fileType?: string | null, fileName?: string | null): boolean {
  if (fileType === 'AUDIO') return true;
  if (!fileName) return false;
  return /\.(webm|ogg|mp3|wav|m4a)$/i.test(fileName);
}
